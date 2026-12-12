import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { pathToFileURL } from 'node:url';
import { SqliteStore } from '../store/SqliteStore.mjs';
import { R2Transport } from './R2Transport.mjs';
import { SyncPushReason } from './SyncPushReason.mjs';
import { SyncStatus } from './SyncStatus.mjs';
import { WorldSync } from './WorldSync.mjs';

export class R2CliSync {
  static Settings = Object.freeze({
    EncodingUtf8: 'utf8',
    EnoentCode: 'ENOENT',
    NulCharacter: '\0',
    WalSuffix: '-wal',
    ShmSuffix: '-shm',
    ImmutableParam: 'immutable',
    ImmutableTrue: '1',
    Zero: 0,
    TypeNames: Object.freeze({
      Object: 'object',
      String: 'string',
      Function: 'function',
    }),
    Sql: Object.freeze({
      HasSyncMetaTable: "SELECT 1 AS found FROM sqlite_master WHERE type = 'table' AND name = 'sync_meta' LIMIT 1",
      SelectLocalChangeSeq: 'SELECT local_change_seq FROM sync_meta WHERE id = 1',
    }),
    Messages: Object.freeze({
      OptionsMustBeObject: 'options must be a plain object.',
      ConfigMustBeObject: 'options.config must be a plain object.',
      FetchImplInvalid: 'options.fetchImpl must be null or a function.',
      SyncServiceInvalid: 'options.syncService must be null or provide pullOnStartup() and pushSnapshot() functions.',
      DbPathInvalid: 'config.dbPath must be a non-empty valid path string.',
      SyncStatePathInvalid: 'config.syncStatePath must be a non-empty valid path string.',
      ConflictsDirInvalid: 'config.conflictsDir must be a non-empty valid path string.',
      R2ConfigInvalid: 'config.r2 must be null or a plain credentials object with a bucket name.',
      NotConfigured: 'R2 sync is not configured. Set R2_ACCOUNT_ID, R2_ACCESS_KEY_ID, R2_SECRET_ACCESS_KEY, and R2_BUCKET.',
      CorruptSyncStatePrefix: 'Corrupt local sync state at ',
      CorruptSyncStateSeparator: ': ',
      InvalidSyncStateSchemaPrefix: 'Invalid local sync state schema at ',
      InvalidSyncStateSchemaSuffix: '.',
      MissingDbPrefix: 'Cannot push to R2 because local database does not exist at ',
      MissingDbSuffix: '.',
    }),
  });

  /**
   * @param {unknown} value
   * @returns {boolean}
   */
  static #isPlainObject(value) {
    if (value === null || typeof value !== R2CliSync.Settings.TypeNames.Object || Array.isArray(value)) {
      return false;
    }
    const prototype = Object.getPrototypeOf(value);
    return prototype === Object.prototype || prototype === null;
  }

  /**
   * @param {unknown} value
   * @param {string} message
   * @returns {string}
   * @throws {TypeError | RangeError}
   */
  static #assertValidPath(value, message) {
    const settings = R2CliSync.Settings;
    if (typeof value !== settings.TypeNames.String) {
      throw new TypeError(message);
    }
    if (value.trim().length === settings.Zero || value.includes(settings.NulCharacter)) {
      throw new RangeError(message);
    }
    return value;
  }

  /**
   * @param {{config: object, syncService: object | null, fetchImpl: Function | null}} params
   * @returns {WorldSync | object}
   * @throws {TypeError | Error}
   */
  static #resolveSyncService(params) {
    const settings = R2CliSync.Settings;
    const messages = settings.Messages;
    const { config, syncService, fetchImpl } = params;

    if (fetchImpl !== null && typeof fetchImpl !== settings.TypeNames.Function) {
      throw new TypeError(messages.FetchImplInvalid);
    }
    if (syncService !== null) {
      if (
        typeof syncService !== settings.TypeNames.Object
        || typeof syncService.pullOnStartup !== settings.TypeNames.Function
        || typeof syncService.pushSnapshot !== settings.TypeNames.Function
      ) {
        throw new TypeError(messages.SyncServiceInvalid);
      }
      return syncService;
    }

    const created = R2CliSync.createSyncService({ config, fetchImpl });
    if (created === null) {
      throw new Error(messages.NotConfigured);
    }
    return created;
  }

  /**
   * @param {{config: object, fetchImpl?: Function | null}} [options]
   * @returns {WorldSync | null}
   * @throws {TypeError | Error}
   */
  static createSyncService(options = {}) {
    const settings = R2CliSync.Settings;
    const messages = settings.Messages;
    if (!R2CliSync.#isPlainObject(options)) {
      throw new TypeError(messages.OptionsMustBeObject);
    }
    const { config, fetchImpl = null } = options;
    if (!R2CliSync.#isPlainObject(config)) {
      throw new TypeError(messages.ConfigMustBeObject);
    }
    if (fetchImpl !== null && typeof fetchImpl !== settings.TypeNames.Function) {
      throw new TypeError(messages.FetchImplInvalid);
    }
    if (config.r2 === null || config.r2 === undefined) {
      return null;
    }
    const transportOptions = fetchImpl === null ? {} : { fetchImpl };
    return new WorldSync({
      transport: new R2Transport(config.r2, transportOptions),
      bucket: config.r2.bucket,
    });
  }

  /**
   * @param {{config: object}} [options]
   * @returns {Readonly<{configured: boolean, bucket: string | null, prefix: string | null, dbPath: string, dbExists: boolean, localChangeSeq: number | null, lastSyncedSeq: number | null, lastSyncedHead: string | null, pendingHead: string | null, hasUnsavedChanges: boolean}>}
   * @throws {TypeError | RangeError | Error}
   */
  static status(options = {}) {
    const settings = R2CliSync.Settings;
    const messages = settings.Messages;
    if (!R2CliSync.#isPlainObject(options)) {
      throw new TypeError(messages.OptionsMustBeObject);
    }
    const { config } = options;
    if (!R2CliSync.#isPlainObject(config)) {
      throw new TypeError(messages.ConfigMustBeObject);
    }
    const dbPath = R2CliSync.#assertValidPath(config.dbPath, messages.DbPathInvalid);
    const syncStatePath = R2CliSync.#assertValidPath(config.syncStatePath, messages.SyncStatePathInvalid);

    const configured = config.r2 !== null && config.r2 !== undefined;
    if (
      configured
      && (
        !R2CliSync.#isPlainObject(config.r2)
        || typeof config.r2.bucket !== settings.TypeNames.String
        || config.r2.bucket.trim().length === settings.Zero
      )
    ) {
      throw new TypeError(messages.R2ConfigInvalid);
    }

    const dbExists = fs.existsSync(dbPath);
    let localChangeSeq = null;
    if (dbExists) {
      let database = null;
      try {
        const hasLiveWal = fs.existsSync(`${dbPath}${settings.WalSuffix}`)
          || fs.existsSync(`${dbPath}${settings.ShmSuffix}`);
        let readTarget = dbPath;
        if (!hasLiveWal) {
          const dbFileUrl = pathToFileURL(path.resolve(dbPath));
          dbFileUrl.searchParams.set(settings.ImmutableParam, settings.ImmutableTrue);
          readTarget = dbFileUrl.href;
        }
        database = new DatabaseSync(readTarget, { readOnly: true });
        const tableRow = database.prepare(settings.Sql.HasSyncMetaTable).get();
        if (tableRow !== undefined) {
          const seqRow = database.prepare(settings.Sql.SelectLocalChangeSeq).get();
          if (seqRow !== undefined && Number.isSafeInteger(seqRow.local_change_seq)) {
            localChangeSeq = seqRow.local_change_seq;
          }
        }
      } finally {
        if (database !== null) {
          database.close();
        }
      }
    }

    let lastSyncedSeq = null;
    let lastSyncedHead = null;
    let pendingHead = null;
    let rawSyncState = null;
    try {
      rawSyncState = fs.readFileSync(syncStatePath, settings.EncodingUtf8);
    } catch (error) {
      if (error?.code !== settings.EnoentCode) {
        throw error;
      }
    }
    if (rawSyncState !== null) {
      let parsedState;
      try {
        parsedState = JSON.parse(rawSyncState);
      } catch (error) {
        throw new Error(`${messages.CorruptSyncStatePrefix}${syncStatePath}${messages.CorruptSyncStateSeparator}${error.message}`);
      }
      if (!R2CliSync.#isPlainObject(parsedState)) {
        throw new Error(`${messages.InvalidSyncStateSchemaPrefix}${syncStatePath}${messages.InvalidSyncStateSchemaSuffix}`);
      }
      if (Number.isSafeInteger(parsedState.syncedChangeSeq) && parsedState.syncedChangeSeq >= settings.Zero) {
        lastSyncedSeq = parsedState.syncedChangeSeq;
      }
      if (typeof parsedState.head === settings.TypeNames.String && parsedState.head.trim().length > settings.Zero) {
        lastSyncedHead = parsedState.head.trim();
      }
      if (typeof parsedState.pendingHead === settings.TypeNames.String && parsedState.pendingHead.trim().length > settings.Zero) {
        pendingHead = parsedState.pendingHead.trim();
      }
    }

    const hasUnsavedChanges = dbExists
      && localChangeSeq !== null
      && (pendingHead !== null || lastSyncedSeq === null || localChangeSeq > lastSyncedSeq);

    return Object.freeze({
      configured,
      bucket: configured ? config.r2.bucket : null,
      prefix: configured ? WorldSync.Settings.DefaultPrefix : null,
      dbPath,
      dbExists,
      localChangeSeq,
      lastSyncedSeq,
      lastSyncedHead,
      pendingHead,
      hasUnsavedChanges,
    });
  }

  /**
   * @param {{config: object, syncService?: object | null, fetchImpl?: Function | null}} [options]
   * @returns {Promise<Readonly<{status: string, head: string | null, offline: boolean, conflictBackupPath: string | null, warning: string | null}>>}
   * @throws {TypeError | RangeError | Error}
   */
  static async pull(options = {}) {
    const settings = R2CliSync.Settings;
    const messages = settings.Messages;
    if (!R2CliSync.#isPlainObject(options)) {
      throw new TypeError(messages.OptionsMustBeObject);
    }
    const { config, syncService = null, fetchImpl = null } = options;
    if (!R2CliSync.#isPlainObject(config)) {
      throw new TypeError(messages.ConfigMustBeObject);
    }
    const dbPath = R2CliSync.#assertValidPath(config.dbPath, messages.DbPathInvalid);
    const syncStatePath = R2CliSync.#assertValidPath(config.syncStatePath, messages.SyncStatePathInvalid);
    const conflictsDir = R2CliSync.#assertValidPath(config.conflictsDir, messages.ConflictsDirInvalid);

    const activeSync = R2CliSync.#resolveSyncService({ config, syncService, fetchImpl });
    const result = await activeSync.pullOnStartup({
      dbPath,
      syncStatePath,
      conflictsDir,
    });

    return Object.freeze({
      status: result.status,
      head: result.head ?? null,
      offline: result.offline === true,
      conflictBackupPath: result.conflictBackupPath ?? null,
      warning: result.warning ?? null,
    });
  }

  /**
   * @param {{config: object, syncService?: object | null, fetchImpl?: Function | null}} [options]
   * @returns {Promise<Readonly<{status: string, head: string | null, pushed: boolean, skipped: boolean, conflict: boolean, prunedCount: number, message: string | null, warning: string | null}>>}
   * @throws {TypeError | RangeError | Error}
   */
  static async push(options = {}) {
    const settings = R2CliSync.Settings;
    const messages = settings.Messages;
    if (!R2CliSync.#isPlainObject(options)) {
      throw new TypeError(messages.OptionsMustBeObject);
    }
    const { config, syncService = null, fetchImpl = null } = options;
    if (!R2CliSync.#isPlainObject(config)) {
      throw new TypeError(messages.ConfigMustBeObject);
    }
    const dbPath = R2CliSync.#assertValidPath(config.dbPath, messages.DbPathInvalid);
    const syncStatePath = R2CliSync.#assertValidPath(config.syncStatePath, messages.SyncStatePathInvalid);

    const activeSync = R2CliSync.#resolveSyncService({ config, syncService, fetchImpl });
    if (!fs.existsSync(dbPath)) {
      throw new Error(`${messages.MissingDbPrefix}${dbPath}${messages.MissingDbSuffix}`);
    }

    let result;
    const store = new SqliteStore(dbPath);
    try {
      result = await activeSync.pushSnapshot({
        store,
        syncStatePath,
        reason: SyncPushReason.Manual,
      });
    } finally {
      store.close();
    }

    const warning = typeof activeSync.getStatus === settings.TypeNames.Function
      ? (activeSync.getStatus().warning ?? null)
      : null;

    return Object.freeze({
      status: result.status,
      head: result.head ?? null,
      pushed: result.saved === true,
      skipped: result.status === SyncStatus.Unchanged,
      conflict: result.status === SyncStatus.Conflict,
      prunedCount: Number.isSafeInteger(result.prunedCount) ? result.prunedCount : settings.Zero,
      message: result.message ?? null,
      warning,
    });
  }

  static {
    Object.freeze(this);
  }
}
