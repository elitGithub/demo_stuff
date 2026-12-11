import { randomUUID } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { SqliteStore } from '../store/SqliteStore.mjs';
import { SyncPushReason } from './SyncPushReason.mjs';
import { SyncStatus } from './SyncStatus.mjs';

export class WorldSync {
  static #UuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
  static #BucketNameRegex = /^[a-z0-9][a-z0-9-]*$/;
  static #SqliteHeaderMagic = Buffer.from('SQLite format 3\0', 'utf8');
  static #StrongEtagRegex = /^"[\x21\x23-\x7e\x80-\xff]*"$/;

  static Settings = Object.freeze({
    ModeR2: 'r2',
    DefaultPrefix: '_worlds/v1',
    AllowedRootSegment: '_worlds',
    Slash: '/',
    DefaultPullTimeoutMs: 15_000,
    DefaultMaxSnapshots: 30,
    DefaultMaxAgeMs: 24 * 60 * 60 * 1000,
    DefaultPruneIntervalMs: 24 * 60 * 60 * 1000,
    TransientHttpStatusFloor: 500,
    TransientRateLimitStatus: 429,
    TransientErrorNames: Object.freeze(['TimeoutError', 'TypeError']),
    AbortErrorName: 'AbortError',
    TransientNetworkCodes: Object.freeze([
      'ECONNREFUSED',
      'ECONNRESET',
      'ENOTFOUND',
      'EAI_AGAIN',
      'ETIMEDOUT',
      'EHOSTUNREACH',
      'ENETUNREACH',
      'UND_ERR_CONNECT_TIMEOUT',
      'UND_ERR_SOCKET',
      'EPIPE',
      'ECONNABORTED',
    ]),
    ControlKeySuffix: '/control.json',
    SnapshotsSegment: '/snapshots/',
    SqliteExtension: '.sqlite',
    JsonContentType: 'application/json',
    SqliteContentType: 'application/x-sqlite3',
    IfNoneMatchAny: '*',
    StateVersion: 1,
    Zero: 0,
    One: 1,
    SnapshotTempPrefix: '.worlds-push-',
    SnapshotTempSuffix: '.sqlite.tmp',
    StateTempSuffix: '.tmp-',
    EnoentCode: 'ENOENT',
    JsonIndent: 2,
    Utf8Encoding: 'utf8',
    EmptyString: '',
    TypeNames: Object.freeze({
      Object: 'object',
      String: 'string',
      Function: 'function',
      Number: 'number',
    }),
    Messages: Object.freeze({
      RemoteConflict: 'Remote snapshot conflict.',
      NoLocalChanges: 'No local changes to sync.',
      AlreadyUpToDate: 'Already up to date with cloud.',
      RecoveredUpToDate: 'Recovered previously committed snapshot; already up to date.',
      RemoteChangedConflict: 'Remote snapshot has changed since the last sync; restart to pull and resolve conflict.',
      RemoteChangedWarning: 'Remote snapshot advanced while local state points to an older head.',
      RemoteUnpulledConflict: 'Remote bucket already holds a snapshot that has not been pulled locally.',
      RemoteUnpulledWarning: 'Remote bucket already holds an unpulled snapshot.',
      ConcurrentConflictMessage: 'Concurrent update conflict on R2 control.json (HTTP 412).',
      ConcurrentConflictWarning: 'Concurrent update conflict detected while committing control.json.',
      InvalidTransport: 'WorldSync requires a transport implementing R2Transport methods.',
      InvalidBucket: 'WorldSync requires a valid bucket name.',
      InvalidPrefix: 'WorldSync prefix must be a non-empty relative key prefix without leading/trailing slashes.',
      InvalidPrefixRoot: 'WorldSync prefix must live under _worlds/.',
      InvalidPullTimeoutMs: 'WorldSync pullTimeoutMs must be a positive finite number.',
      InvalidMaxSnapshots: 'WorldSync maxSnapshots must be a positive integer.',
      InvalidMaxAgeMs: 'WorldSync maxAgeMs must be a non-negative finite number.',
      InvalidPruneIntervalMs: 'WorldSync pruneIntervalMs must be a non-negative finite number.',
      InvalidCallbacks: 'WorldSync clock, uuidGenerator, and storeFactory must be functions.',
      InvalidStore: 'pushSnapshot requires a store with vacuumInto and getLocalChangeSeq.',
      InvalidHasUnsavedStore: 'hasUnsavedChanges requires a store with getLocalChangeSeq.',
      InvalidSyncStatePath: 'syncStatePath must be a non-empty string.',
      InvalidWarning: 'warning must be a non-empty string.',
      AbortedMessage: 'Aborted',
    }),
  });

  #transport;
  #bucket;
  #prefix;
  #allowedRootFolder;
  #pullTimeoutMs;
  #maxSnapshots;
  #maxAgeMs;
  #pruneIntervalMs;
  #clock;
  #uuidGenerator;
  #storeFactory;
  #pushQueue = Promise.resolve();
  #status;
  #stateKnown = false;
  #syncedChangeSeq = null;
  #hasPendingHead = false;
  #lastSavedAt = null;
  #pushing = false;

  /**
   * @param {{transport: object, bucket?: string, prefix?: string, pullTimeoutMs?: number, maxSnapshots?: number, maxAgeMs?: number, pruneIntervalMs?: number, clock?: Function, uuidGenerator?: Function, storeFactory?: Function}} [options]
   * @throws {Error}
   */
  constructor(options = {}) {
    const {
      transport,
      bucket,
      prefix = WorldSync.Settings.DefaultPrefix,
      pullTimeoutMs = WorldSync.Settings.DefaultPullTimeoutMs,
      maxSnapshots = WorldSync.Settings.DefaultMaxSnapshots,
      maxAgeMs = WorldSync.Settings.DefaultMaxAgeMs,
      pruneIntervalMs = WorldSync.Settings.DefaultPruneIntervalMs,
      clock = () => Date.now(),
      uuidGenerator = () => randomUUID(),
      storeFactory = (filePath) => new SqliteStore(filePath),
    } = options;
    if (
      transport === null
      || typeof transport !== WorldSync.Settings.TypeNames.Object
      || typeof transport.hasForeignObjects !== WorldSync.Settings.TypeNames.Function
      || typeof transport.listObjects !== WorldSync.Settings.TypeNames.Function
      || typeof transport.getObject !== WorldSync.Settings.TypeNames.Function
      || typeof transport.putObject !== WorldSync.Settings.TypeNames.Function
      || typeof transport.deleteObject !== WorldSync.Settings.TypeNames.Function
    ) {
      throw new Error(WorldSync.Settings.Messages.InvalidTransport);
    }
    const resolvedBucket = bucket ?? transport.bucket;
    if (typeof resolvedBucket !== WorldSync.Settings.TypeNames.String || !WorldSync.#BucketNameRegex.test(resolvedBucket)) {
      throw new Error(WorldSync.Settings.Messages.InvalidBucket);
    }
    if (
      typeof prefix !== WorldSync.Settings.TypeNames.String
      || prefix.length === WorldSync.Settings.Zero
      || prefix.startsWith(WorldSync.Settings.Slash)
      || prefix.endsWith(WorldSync.Settings.Slash)
    ) {
      throw new Error(WorldSync.Settings.Messages.InvalidPrefix);
    }
    const rootSegment = prefix.split(WorldSync.Settings.Slash)[WorldSync.Settings.Zero];
    if (rootSegment !== WorldSync.Settings.AllowedRootSegment) {
      throw new Error(WorldSync.Settings.Messages.InvalidPrefixRoot);
    }
    if (!Number.isFinite(pullTimeoutMs) || pullTimeoutMs <= WorldSync.Settings.Zero) {
      throw new Error(WorldSync.Settings.Messages.InvalidPullTimeoutMs);
    }
    if (!Number.isSafeInteger(maxSnapshots) || maxSnapshots < WorldSync.Settings.One) {
      throw new Error(WorldSync.Settings.Messages.InvalidMaxSnapshots);
    }
    if (!Number.isFinite(maxAgeMs) || maxAgeMs < WorldSync.Settings.Zero) {
      throw new Error(WorldSync.Settings.Messages.InvalidMaxAgeMs);
    }
    if (!Number.isFinite(pruneIntervalMs) || pruneIntervalMs < WorldSync.Settings.Zero) {
      throw new RangeError(WorldSync.Settings.Messages.InvalidPruneIntervalMs);
    }
    if (
      typeof clock !== WorldSync.Settings.TypeNames.Function
      || typeof uuidGenerator !== WorldSync.Settings.TypeNames.Function
      || typeof storeFactory !== WorldSync.Settings.TypeNames.Function
    ) {
      throw new Error(WorldSync.Settings.Messages.InvalidCallbacks);
    }
    this.#transport = transport;
    this.#bucket = resolvedBucket;
    this.#prefix = prefix;
    this.#allowedRootFolder = `${rootSegment}${WorldSync.Settings.Slash}`;
    this.#pullTimeoutMs = Math.ceil(pullTimeoutMs);
    this.#maxSnapshots = maxSnapshots;
    this.#maxAgeMs = maxAgeMs;
    this.#pruneIntervalMs = pruneIntervalMs;
    this.#clock = clock;
    this.#uuidGenerator = uuidGenerator;
    this.#storeFactory = storeFactory;
    this.#status = {
      mode: WorldSync.Settings.ModeR2,
      status: SyncStatus.Pending,
      bucket: this.#bucket,
      head: null,
      offline: false,
      warning: null,
      conflictBackupPath: null,
    };
  }

  /**
   * @param {unknown} error
   * @param {{timedOut?: boolean}} [options]
   * @returns {boolean}
   */
  static isTransientError(error, options = {}) {
    const { timedOut = false } = options ?? {};
    if (error?.isSyncDomainError === true) {
      return false;
    }
    if (error?.name === WorldSync.Settings.AbortErrorName && !timedOut) {
      return false;
    }
    if (timedOut || WorldSync.Settings.TransientErrorNames.includes(error?.name)) {
      return true;
    }
    const statusCode = typeof error?.statusCode === WorldSync.Settings.TypeNames.Number ? error.statusCode : null;
    if (
      statusCode !== null
      && (
        statusCode >= WorldSync.Settings.TransientHttpStatusFloor
        || statusCode === WorldSync.Settings.TransientRateLimitStatus
      )
    ) {
      return true;
    }
    const networkCode = error?.code ?? error?.cause?.code ?? null;
    return typeof networkCode === WorldSync.Settings.TypeNames.String
      && WorldSync.Settings.TransientNetworkCodes.includes(networkCode);
  }

  /**
   * @param {{localChangeSeq?: ?number}} [options]
   * @returns {{mode: string, status: string, bucket: string, head: ?string, offline: boolean, warning: ?string, conflictBackupPath: ?string, saving: boolean, unsavedChanges: boolean, lastSavedAt: ?string}}
   */
  getStatus(options = {}) {
    const { localChangeSeq = null } = options ?? {};
    const unsavedChanges = this.#hasPendingHead
      || (
        Number.isSafeInteger(localChangeSeq) && this.#stateKnown
          ? (this.#syncedChangeSeq === null || localChangeSeq > this.#syncedChangeSeq)
          : false
      );
    let effectiveStatus = this.#status.status;
    if (this.#status.status === SyncStatus.Conflict) {
      effectiveStatus = SyncStatus.Conflict;
    } else if (this.#pushing) {
      effectiveStatus = SyncStatus.Saving;
    } else if (this.#status.status === SyncStatus.Offline) {
      effectiveStatus = SyncStatus.Offline;
    } else if (this.#status.status === SyncStatus.Error) {
      effectiveStatus = SyncStatus.Error;
    } else if (unsavedChanges) {
      effectiveStatus = SyncStatus.Unsaved;
    }
    return {
      ...this.#status,
      status: effectiveStatus,
      saving: this.#pushing,
      unsavedChanges,
      lastSavedAt: this.#lastSavedAt,
    };
  }

  /**
   * @param {{getLocalChangeSeq: () => number}} store
   * @param {string} syncStatePath
   * @returns {boolean}
   * @throws {Error}
   */
  hasUnsavedChanges(store, syncStatePath) {
    if (
      store === null
      || typeof store !== WorldSync.Settings.TypeNames.Object
      || typeof store.getLocalChangeSeq !== WorldSync.Settings.TypeNames.Function
    ) {
      throw new TypeError(WorldSync.Settings.Messages.InvalidHasUnsavedStore);
    }
    if (typeof syncStatePath !== WorldSync.Settings.TypeNames.String || syncStatePath.trim().length === WorldSync.Settings.Zero) {
      throw new RangeError(WorldSync.Settings.Messages.InvalidSyncStatePath);
    }
    const localState = this.#readLocalState(syncStatePath);
    if (localState === null || localState.pendingHead !== null) {
      return true;
    }
    return store.getLocalChangeSeq() > localState.syncedChangeSeq;
  }

  /**
   * @param {string} warning
   * @returns {void}
   * @throws {RangeError}
   */
  markOffline(warning) {
    if (typeof warning !== WorldSync.Settings.TypeNames.String || warning.trim().length === WorldSync.Settings.Zero) {
      throw new RangeError(WorldSync.Settings.Messages.InvalidWarning);
    }
    if (this.#status.status === SyncStatus.Conflict) {
      return;
    }
    this.#status = {
      ...this.#status,
      status: SyncStatus.Offline,
      offline: true,
      warning,
    };
  }

  /**
   * @param {string} warning
   * @returns {void}
   * @throws {RangeError}
   */
  markError(warning) {
    if (typeof warning !== WorldSync.Settings.TypeNames.String || warning.trim().length === WorldSync.Settings.Zero) {
      throw new RangeError(WorldSync.Settings.Messages.InvalidWarning);
    }
    if (this.#status.status === SyncStatus.Conflict) {
      return;
    }
    this.#status = {
      ...this.#status,
      status: SyncStatus.Error,
      offline: false,
      warning,
    };
  }

  /**
   * @param {{signal?: AbortSignal}} options
   * @returns {Promise<boolean>}
   * @throws {Error}
   */
  async hasForeignObjects({ signal } = {}) {
    return this.#transport.hasForeignObjects({
      allowedPrefix: this.#allowedRootFolder,
      timeoutMs: this.#pullTimeoutMs,
      signal,
    });
  }

  /**
   * @param {{dbPath: string, syncStatePath: string, conflictsDir: string, signal?: AbortSignal}} options
   * @returns {Promise<{mode: string, status: string, bucket: string, head: ?string, offline: boolean, warning: ?string, conflictBackupPath: ?string}>}
   * @throws {Error}
   */
  async pullOnStartup({ dbPath, syncStatePath, conflictsDir, signal } = {}) {
    if (typeof dbPath !== 'string' || dbPath.trim().length === 0) {
      throw new Error('pullOnStartup requires a non-empty dbPath.');
    }
    if (typeof syncStatePath !== 'string' || syncStatePath.trim().length === 0) {
      throw new Error('pullOnStartup requires a non-empty syncStatePath.');
    }
    if (typeof conflictsDir !== 'string' || conflictsDir.trim().length === 0) {
      throw new Error('pullOnStartup requires a non-empty conflictsDir.');
    }
    if (signal?.aborted) {
      throw signal.reason instanceof Error ? signal.reason : new DOMException('Aborted', 'AbortError');
    }

    const localState = this.#readLocalState(syncStatePath);
    const localDbExists = fs.existsSync(dbPath);

    const startupController = new AbortController();
    let timedOut = false;
    const timeoutSignal = AbortSignal.timeout(this.#pullTimeoutMs);
    const onTimeout = () => {
      timedOut = true;
      startupController.abort(timeoutSignal.reason ?? new Error(`R2 startup pull timed out after ${this.#pullTimeoutMs}ms.`));
    };
    timeoutSignal.addEventListener('abort', onTimeout, { once: true });
    let onParentAbort = null;
    if (signal !== undefined) {
      onParentAbort = () => {
        startupController.abort(signal.reason);
      };
      signal.addEventListener('abort', onParentAbort, { once: true });
    }

    let remoteControl = null;
    try {
      try {
        remoteControl = await this.#readRemoteControl(startupController.signal);
      } catch (error) {
        if (signal?.aborted) {
          throw error;
        }
        if (WorldSync.isTransientError(error, { timedOut })) {
          if (localDbExists) {
            this.#status = {
              mode: WorldSync.Settings.ModeR2,
              status: SyncStatus.Offline,
              bucket: this.#bucket,
              head: localState?.head ?? null,
              offline: true,
              warning: `R2 unreachable during startup (${error.message}); continuing in local mode.`,
              conflictBackupPath: null,
            };
            return this.getStatus();
          }
          throw new Error(`R2 unreachable during startup and no local database exists at ${dbPath}: ${error.message}`, { cause: error });
        }
        throw error;
      }
    } finally {
      timeoutSignal.removeEventListener('abort', onTimeout);
      if (onParentAbort !== null && signal !== undefined) {
        signal.removeEventListener('abort', onParentAbort);
      }
    }

    this.#assertSameBucketAndLineage(localState, remoteControl);

    if (!remoteControl.exists) {
      const bucketToken = this.#uuidGenerator();
      const nowIso = new Date(this.#clock()).toISOString();
      const initialBody = JSON.stringify({
        version: 1,
        bucketToken,
        change: this.#uuidGenerator(),
        head: null,
        updatedAt: nowIso,
      });
      const initResult = await this.#transport.putObject(`${this.#prefix}/control.json`, initialBody, {
        contentType: 'application/json',
        ifNoneMatch: '*',
        timeoutMs: this.#pullTimeoutMs,
        signal,
      });
      if (initResult.preconditionFailed) {
        remoteControl = await this.#readRemoteControl(signal);
        if (!remoteControl.exists) {
          throw this.#domainError('Concurrent control.json conflict could not be resolved because control.json is still missing.');
        }
        this.#assertSameBucketAndLineage(localState, remoteControl);
      } else {
        this.#writeLocalState(syncStatePath, {
          version: WorldSync.Settings.StateVersion,
          bucket: this.#bucket,
          bucketToken,
          head: null,
          etag: initResult.etag ?? null,
          syncedChangeSeq: WorldSync.Settings.Zero,
          pendingHead: null,
          pendingSeq: null,
          lastPrunedAt: localState?.lastPrunedAt ?? null,
          updatedAt: nowIso,
        });
        this.#status = {
          mode: WorldSync.Settings.ModeR2,
          status: SyncStatus.Initialized,
          bucket: this.#bucket,
          head: null,
          offline: false,
          warning: null,
          conflictBackupPath: null,
        };
        return this.getStatus();
      }
    }

    if (localState !== null && localState.pendingHead !== null && remoteControl.data.head === localState.pendingHead) {
      const recoveredSeq = localState.pendingSeq !== null ? localState.pendingSeq : localState.syncedChangeSeq;
      const nowIso = new Date(this.#clock()).toISOString();
      this.#writeLocalState(syncStatePath, {
        version: WorldSync.Settings.StateVersion,
        bucket: this.#bucket,
        bucketToken: remoteControl.data.bucketToken,
        head: remoteControl.data.head,
        etag: remoteControl.etag,
        syncedChangeSeq: recoveredSeq,
        pendingHead: null,
        pendingSeq: null,
        lastPrunedAt: localState.lastPrunedAt ?? null,
        updatedAt: nowIso,
      });
      this.#status = {
        mode: WorldSync.Settings.ModeR2,
        status: SyncStatus.Recovered,
        bucket: this.#bucket,
        head: remoteControl.data.head,
        offline: false,
        warning: null,
        conflictBackupPath: null,
      };
      return this.getStatus();
    }

    if (remoteControl.data.head === null) {
      const nowIso = new Date(this.#clock()).toISOString();
      this.#writeLocalState(syncStatePath, {
        version: WorldSync.Settings.StateVersion,
        bucket: this.#bucket,
        bucketToken: remoteControl.data.bucketToken,
        head: null,
        etag: remoteControl.etag,
        syncedChangeSeq: localState?.syncedChangeSeq ?? WorldSync.Settings.Zero,
        pendingHead: null,
        pendingSeq: null,
        lastPrunedAt: localState?.lastPrunedAt ?? null,
        updatedAt: nowIso,
      });
      this.#status = {
        mode: WorldSync.Settings.ModeR2,
        status: SyncStatus.Ready,
        bucket: this.#bucket,
        head: null,
        offline: false,
        warning: null,
        conflictBackupPath: null,
      };
      return this.getStatus();
    }

    const remoteHead = remoteControl.data.head;
    if (localDbExists && localState !== null && localState.head === remoteHead) {
      const nowIso = new Date(this.#clock()).toISOString();
      if (localState.pendingHead !== null || localState.etag !== remoteControl.etag) {
        this.#writeLocalState(syncStatePath, {
          version: WorldSync.Settings.StateVersion,
          bucket: this.#bucket,
          bucketToken: remoteControl.data.bucketToken,
          head: remoteHead,
          etag: remoteControl.etag,
          syncedChangeSeq: localState.syncedChangeSeq,
          pendingHead: null,
          pendingSeq: null,
          lastPrunedAt: localState.lastPrunedAt ?? null,
          updatedAt: nowIso,
        });
      }
      this.#status = {
        mode: WorldSync.Settings.ModeR2,
        status: SyncStatus.InSync,
        bucket: this.#bucket,
        head: remoteHead,
        offline: false,
        warning: null,
        conflictBackupPath: null,
      };
      return this.getStatus();
    }

    const snapshotObject = await this.#transport.getObject(`${this.#prefix}/snapshots/${remoteHead}.sqlite`, {
      timeoutMs: this.#pullTimeoutMs,
      signal,
    });
    if (!snapshotObject.exists || snapshotObject.body === null) {
      throw this.#domainError(`Remote control head snapshot missing from R2: ${remoteHead}.sqlite`);
    }
    if (snapshotObject.body.length < WorldSync.#SqliteHeaderMagic.length
      || !snapshotObject.body.subarray(0, WorldSync.#SqliteHeaderMagic.length).equals(WorldSync.#SqliteHeaderMagic)) {
      throw this.#domainError(`Downloaded snapshot ${remoteHead}.sqlite is not a valid SQLite database file.`);
    }

    const dbDir = path.dirname(dbPath);
    fs.mkdirSync(dbDir, { recursive: true });
    const tempSnapshotPath = path.join(dbDir, `.worlds-pull-${this.#uuidGenerator()}.sqlite.tmp`);
    let pulledChangeSeq = 0;
    let conflictBackupPath = null;

    try {
      fs.writeFileSync(tempSnapshotPath, snapshotObject.body);
      const stagedStore = this.#storeFactory(tempSnapshotPath);
      try {
        pulledChangeSeq = stagedStore.getLocalChangeSeq();
      } finally {
        stagedStore.close();
      }
      this.#removeSqliteSidecars(tempSnapshotPath);

      if (localDbExists) {
        const existingStore = this.#storeFactory(dbPath);
        let localChangeSeq = 0;
        let hasUnsyncedLocal = localState === null;
        try {
          localChangeSeq = existingStore.getLocalChangeSeq();
          if (localState !== null && localChangeSeq > localState.syncedChangeSeq) {
            hasUnsyncedLocal = true;
          }
          if (hasUnsyncedLocal) {
            const utcFolderName = new Date(this.#clock()).toISOString().replace(/[:.]/g, '-');
            let conflictDir = path.join(conflictsDir, utcFolderName);
            if (fs.existsSync(conflictDir)) {
              conflictDir = path.join(conflictsDir, `${utcFolderName}-${this.#uuidGenerator().slice(0, 8)}`);
            }
            fs.mkdirSync(conflictDir, { recursive: true });
            const candidateBackupPath = path.join(conflictDir, 'worlds.sqlite');
            existingStore.vacuumInto(candidateBackupPath);
            conflictBackupPath = candidateBackupPath;
          }
        } finally {
          existingStore.close();
        }
        this.#removeSqliteSidecars(dbPath);
      }

      fs.renameSync(tempSnapshotPath, dbPath);
      this.#removeSqliteSidecars(dbPath);
    } catch (error) {
      fs.rmSync(tempSnapshotPath, { force: true });
      this.#removeSqliteSidecars(tempSnapshotPath);
      throw error;
    }

    const nowIso = new Date(this.#clock()).toISOString();
    this.#writeLocalState(syncStatePath, {
      version: WorldSync.Settings.StateVersion,
      bucket: this.#bucket,
      bucketToken: remoteControl.data.bucketToken,
      head: remoteHead,
      etag: remoteControl.etag,
      syncedChangeSeq: pulledChangeSeq,
      pendingHead: null,
      pendingSeq: null,
      lastPrunedAt: localState?.lastPrunedAt ?? null,
      updatedAt: nowIso,
    });
    this.#status = {
      mode: WorldSync.Settings.ModeR2,
      status: conflictBackupPath !== null ? SyncStatus.ConflictBackedUp : SyncStatus.Pulled,
      bucket: this.#bucket,
      head: remoteHead,
      offline: false,
      warning: conflictBackupPath !== null
        ? `Local unpushed changes backed up to ${conflictBackupPath} before pulling remote snapshot.`
        : null,
      conflictBackupPath,
    };
    return this.getStatus();
  }

  /**
   * @param {{store: object, syncStatePath: string, signal?: AbortSignal, reason?: string}} [options]
   * @returns {Promise<{status: string, saved: boolean, head: ?string, prunedCount?: number, message: string}>}
   * @throws {Error}
   */
  async pushSnapshot(options = {}) {
    const {
      store,
      syncStatePath,
      signal,
      reason = SyncPushReason.Manual,
    } = options;
    if (
      store === null
      || typeof store !== WorldSync.Settings.TypeNames.Object
      || typeof store.vacuumInto !== WorldSync.Settings.TypeNames.Function
      || typeof store.getLocalChangeSeq !== WorldSync.Settings.TypeNames.Function
    ) {
      throw new Error(WorldSync.Settings.Messages.InvalidStore);
    }
    if (typeof syncStatePath !== WorldSync.Settings.TypeNames.String || syncStatePath.trim().length === WorldSync.Settings.Zero) {
      throw new Error(WorldSync.Settings.Messages.InvalidSyncStatePath);
    }
    SyncPushReason.label(reason);
    if (signal?.aborted) {
      throw signal.reason instanceof Error
        ? signal.reason
        : new DOMException(WorldSync.Settings.Messages.AbortedMessage, WorldSync.Settings.AbortErrorName);
    }

    const queuedWork = this.#pushQueue.then(async () => {
      if (signal?.aborted) {
        throw signal.reason instanceof Error
          ? signal.reason
          : new DOMException(WorldSync.Settings.Messages.AbortedMessage, WorldSync.Settings.AbortErrorName);
      }

      let localState = this.#readLocalState(syncStatePath);
      const localChangeSeq = store.getLocalChangeSeq();
      const hasUnsavedLocal = localState === null
        || localState.pendingHead !== null
        || localChangeSeq > localState.syncedChangeSeq;

      if (!hasUnsavedLocal) {
        if (reason !== SyncPushReason.Manual) {
          if (this.#status.status === SyncStatus.Conflict) {
            return {
              status: SyncStatus.Conflict,
              saved: false,
              head: this.#status.head,
              message: this.#status.warning ?? WorldSync.Settings.Messages.RemoteConflict,
            };
          }
          return {
            status: SyncStatus.Unchanged,
            saved: false,
            head: localState.head,
            message: WorldSync.Settings.Messages.NoLocalChanges,
          };
        }

        this.#pushing = true;
        try {
          const remoteControl = await this.#readRemoteControl(signal);
          this.#assertSameBucketAndLineage(localState, remoteControl);
          if (remoteControl.exists && remoteControl.data.head !== localState.head) {
            this.#status = {
              ...this.#status,
              status: SyncStatus.Conflict,
              head: remoteControl.data.head,
              warning: WorldSync.Settings.Messages.RemoteChangedWarning,
            };
            return {
              status: SyncStatus.Conflict,
              saved: false,
              head: remoteControl.data.head,
              message: WorldSync.Settings.Messages.RemoteChangedConflict,
            };
          }
          if (remoteControl.exists && remoteControl.etag !== localState.etag) {
            const refreshedIso = new Date(this.#clock()).toISOString();
            this.#writeLocalState(syncStatePath, {
              version: WorldSync.Settings.StateVersion,
              bucket: this.#bucket,
              bucketToken: remoteControl.data.bucketToken,
              head: localState.head,
              etag: remoteControl.etag,
              syncedChangeSeq: localState.syncedChangeSeq,
              pendingHead: null,
              pendingSeq: null,
              lastPrunedAt: localState.lastPrunedAt ?? null,
              updatedAt: refreshedIso,
            });
          }
          this.#status = {
            mode: WorldSync.Settings.ModeR2,
            status: SyncStatus.InSync,
            bucket: this.#bucket,
            head: localState.head,
            offline: false,
            warning: null,
            conflictBackupPath: null,
          };
          return {
            status: SyncStatus.Unchanged,
            saved: false,
            head: localState.head,
            message: WorldSync.Settings.Messages.AlreadyUpToDate,
          };
        } finally {
          this.#pushing = false;
        }
      }

      this.#pushing = true;
      try {
        const remoteControl = await this.#readRemoteControl(signal);
        this.#assertSameBucketAndLineage(localState, remoteControl);

        if (localState !== null && localState.pendingHead !== null && remoteControl.exists && remoteControl.data.head === localState.pendingHead) {
          const recoveredSeq = localState.pendingSeq !== null ? localState.pendingSeq : localState.syncedChangeSeq;
          const recoveredIso = new Date(this.#clock()).toISOString();
          const recoveredState = {
            version: WorldSync.Settings.StateVersion,
            bucket: this.#bucket,
            bucketToken: remoteControl.data.bucketToken,
            head: remoteControl.data.head,
            etag: remoteControl.etag,
            syncedChangeSeq: recoveredSeq,
            pendingHead: null,
            pendingSeq: null,
            lastPrunedAt: localState.lastPrunedAt ?? null,
            updatedAt: recoveredIso,
          };
          this.#writeLocalState(syncStatePath, recoveredState);
          localState = recoveredState;
          if (localChangeSeq <= recoveredSeq) {
            this.#status = {
              mode: WorldSync.Settings.ModeR2,
              status: SyncStatus.InSync,
              bucket: this.#bucket,
              head: remoteControl.data.head,
              offline: false,
              warning: null,
              conflictBackupPath: null,
            };
            return {
              status: SyncStatus.Unchanged,
              saved: false,
              head: remoteControl.data.head,
              message: WorldSync.Settings.Messages.RecoveredUpToDate,
            };
          }
        }

        if (remoteControl.exists) {
          if (localState === null && remoteControl.data.head !== null) {
            this.#status = {
              ...this.#status,
              status: SyncStatus.Conflict,
              head: remoteControl.data.head,
              warning: WorldSync.Settings.Messages.RemoteUnpulledWarning,
            };
            return {
              status: SyncStatus.Conflict,
              saved: false,
              head: remoteControl.data.head,
              message: WorldSync.Settings.Messages.RemoteUnpulledConflict,
            };
          }
          if (localState !== null && remoteControl.data.head !== localState.head) {
            this.#status = {
              ...this.#status,
              status: SyncStatus.Conflict,
              head: remoteControl.data.head,
              warning: WorldSync.Settings.Messages.RemoteChangedWarning,
            };
            return {
              status: SyncStatus.Conflict,
              saved: false,
              head: remoteControl.data.head,
              message: WorldSync.Settings.Messages.RemoteChangedConflict,
            };
          }
        }

        const newHead = this.#uuidGenerator();
        const bucketToken = remoteControl.data?.bucketToken ?? localState?.bucketToken ?? this.#uuidGenerator();
        const snapshotKey = `${this.#prefix}${WorldSync.Settings.SnapshotsSegment}${newHead}${WorldSync.Settings.SqliteExtension}`;
        const stateDir = path.dirname(syncStatePath);
        fs.mkdirSync(stateDir, { recursive: true });
        const tempSnapshotPath = path.join(
          stateDir,
          `${WorldSync.Settings.SnapshotTempPrefix}${this.#uuidGenerator()}${WorldSync.Settings.SnapshotTempSuffix}`,
        );

        let snapshotBytes;
        try {
          store.vacuumInto(tempSnapshotPath);
          snapshotBytes = await fs.promises.readFile(tempSnapshotPath);
        } finally {
          fs.rmSync(tempSnapshotPath, { force: true });
          this.#removeSqliteSidecars(tempSnapshotPath);
        }

        const pendingIso = new Date(this.#clock()).toISOString();
        const preservedLastPrunedAt = localState?.lastPrunedAt ?? null;
        this.#writeLocalState(syncStatePath, {
          version: WorldSync.Settings.StateVersion,
          bucket: this.#bucket,
          bucketToken,
          head: localState?.head ?? null,
          etag: remoteControl.etag ?? localState?.etag ?? null,
          syncedChangeSeq: localState?.syncedChangeSeq ?? WorldSync.Settings.Zero,
          pendingHead: newHead,
          pendingSeq: localChangeSeq,
          lastPrunedAt: preservedLastPrunedAt,
          updatedAt: pendingIso,
        });

        const snapshotPut = await this.#transport.putObject(snapshotKey, snapshotBytes, {
          contentType: WorldSync.Settings.SqliteContentType,
          ifNoneMatch: WorldSync.Settings.IfNoneMatchAny,
          signal,
        });
        if (snapshotPut.preconditionFailed) {
          this.#writeLocalState(syncStatePath, {
            version: WorldSync.Settings.StateVersion,
            bucket: this.#bucket,
            bucketToken,
            head: localState?.head ?? null,
            etag: remoteControl.etag ?? localState?.etag ?? null,
            syncedChangeSeq: localState?.syncedChangeSeq ?? WorldSync.Settings.Zero,
            pendingHead: null,
            pendingSeq: null,
            lastPrunedAt: preservedLastPrunedAt,
            updatedAt: pendingIso,
          });
          throw this.#domainError(`Snapshot key collision for ${newHead}${WorldSync.Settings.SqliteExtension}.`);
        }

        const commitIso = new Date(this.#clock()).toISOString();
        const controlPayload = JSON.stringify({
          version: WorldSync.Settings.StateVersion,
          bucketToken,
          change: this.#uuidGenerator(),
          head: newHead,
          updatedAt: commitIso,
          localSeq: localChangeSeq,
        });
        const controlPut = await this.#transport.putObject(`${this.#prefix}${WorldSync.Settings.ControlKeySuffix}`, controlPayload, {
          contentType: WorldSync.Settings.JsonContentType,
          ifMatch: remoteControl.exists ? remoteControl.etag : undefined,
          ifNoneMatch: remoteControl.exists ? undefined : WorldSync.Settings.IfNoneMatchAny,
          timeoutMs: this.#pullTimeoutMs,
          signal,
        });

        if (controlPut.preconditionFailed) {
          this.#writeLocalState(syncStatePath, {
            version: WorldSync.Settings.StateVersion,
            bucket: this.#bucket,
            bucketToken,
            head: localState?.head ?? null,
            etag: remoteControl.etag ?? localState?.etag ?? null,
            syncedChangeSeq: localState?.syncedChangeSeq ?? WorldSync.Settings.Zero,
            pendingHead: null,
            pendingSeq: null,
            lastPrunedAt: preservedLastPrunedAt,
            updatedAt: commitIso,
          });
          try {
            await this.#transport.deleteObject(snapshotKey, { signal });
          } catch {
          }
          this.#status = {
            ...this.#status,
            status: SyncStatus.Conflict,
            warning: WorldSync.Settings.Messages.ConcurrentConflictWarning,
          };
          return {
            status: SyncStatus.Conflict,
            saved: false,
            head: remoteControl.data?.head ?? null,
            message: WorldSync.Settings.Messages.ConcurrentConflictMessage,
          };
        }

        const finalEtag = controlPut.etag !== null && WorldSync.#StrongEtagRegex.test(controlPut.etag)
          ? controlPut.etag
          : null;
        const committedState = {
          version: WorldSync.Settings.StateVersion,
          bucket: this.#bucket,
          bucketToken,
          head: newHead,
          etag: finalEtag,
          syncedChangeSeq: localChangeSeq,
          pendingHead: null,
          pendingSeq: null,
          lastPrunedAt: preservedLastPrunedAt,
          updatedAt: commitIso,
        };
        this.#writeLocalState(syncStatePath, committedState);

        let prunedCount = WorldSync.Settings.Zero;
        let pruneWarning = null;
        const referenceNowMs = controlPut.date ?? remoteControl.serverNowMs ?? this.#clock();
        const previousPrunedMs = preservedLastPrunedAt !== null ? Date.parse(preservedLastPrunedAt) : Number.NaN;
        const shouldPrune = !Number.isFinite(previousPrunedMs)
          || referenceNowMs < previousPrunedMs
          || (referenceNowMs - previousPrunedMs) >= this.#pruneIntervalMs;

        if (shouldPrune) {
          try {
            const snapshotPrefix = `${this.#prefix}${WorldSync.Settings.SnapshotsSegment}`;
            const allSnapshots = await this.#transport.listObjects({
              prefix: snapshotPrefix,
              signal,
            });
            const headKey = snapshotKey;
            const ordered = [...allSnapshots]
              .filter((entry) => entry.key.endsWith(WorldSync.Settings.SqliteExtension))
              .sort((first, second) => {
                if (second.lastModified !== first.lastModified) {
                  return second.lastModified - first.lastModified;
                }
                return second.key.localeCompare(first.key);
              });
            const candidates = ordered.slice(this.#maxSnapshots).filter(
              (entry) => entry.key !== headKey && referenceNowMs - entry.lastModified > this.#maxAgeMs,
            );
            for (const candidate of candidates) {
              await this.#transport.deleteObject(candidate.key, { signal });
              prunedCount += WorldSync.Settings.One;
            }
            this.#writeLocalState(syncStatePath, {
              ...committedState,
              lastPrunedAt: new Date(referenceNowMs).toISOString(),
            });
          } catch (pruneError) {
            if (signal?.aborted) {
              throw pruneError;
            }
            pruneWarning = `Snapshot saved, but old snapshot pruning failed: ${pruneError.message}`;
          }
        }

        this.#status = {
          mode: WorldSync.Settings.ModeR2,
          status: SyncStatus.Saved,
          bucket: this.#bucket,
          head: newHead,
          offline: false,
          warning: pruneWarning,
          conflictBackupPath: null,
        };
        return {
          status: SyncStatus.Saved,
          saved: true,
          head: newHead,
          prunedCount,
          message: pruneWarning ?? `Saved snapshot ${newHead} to R2.`,
        };
      } finally {
        this.#pushing = false;
      }
    });

    this.#pushQueue = queuedWork.catch(() => {});
    return queuedWork;
  }

  /**
   * @param {string} message
   * @returns {Error}
   */
  #domainError(message) {
    const error = new Error(message);
    error.isSyncDomainError = true;
    return error;
  }

  /**
   * @param {string} syncStatePath
   * @returns {?{version: number, bucket: string, bucketToken: ?string, head: ?string, etag: ?string, syncedChangeSeq: number, pendingHead: ?string, pendingSeq: ?number, lastPrunedAt: ?string, updatedAt: string}}
   * @throws {Error}
   */
  #readLocalState(syncStatePath) {
    let rawText;
    try {
      rawText = fs.readFileSync(syncStatePath, WorldSync.Settings.Utf8Encoding);
    } catch (error) {
      if (error?.code === WorldSync.Settings.EnoentCode) {
        this.#stateKnown = true;
        this.#syncedChangeSeq = null;
        this.#hasPendingHead = false;
        this.#lastSavedAt = null;
        return null;
      }
      throw error;
    }
    let parsed;
    try {
      parsed = JSON.parse(rawText);
    } catch (error) {
      throw this.#domainError(`Corrupt local sync state at ${syncStatePath}: ${error.message}`);
    }
    const hasValidLastPrunedAt = parsed?.lastPrunedAt === undefined
      || parsed?.lastPrunedAt === null
      || (
        typeof parsed.lastPrunedAt === WorldSync.Settings.TypeNames.String
        && parsed.lastPrunedAt.trim().length > WorldSync.Settings.Zero
        && Number.isFinite(Date.parse(parsed.lastPrunedAt))
      );
    if (
      parsed === null
      || typeof parsed !== WorldSync.Settings.TypeNames.Object
      || Array.isArray(parsed)
      || parsed.version !== WorldSync.Settings.StateVersion
      || (parsed.bucket !== undefined && (typeof parsed.bucket !== WorldSync.Settings.TypeNames.String || !WorldSync.#BucketNameRegex.test(parsed.bucket)))
      || (parsed.bucketToken !== null && parsed.bucketToken !== undefined && (typeof parsed.bucketToken !== WorldSync.Settings.TypeNames.String || parsed.bucketToken.trim().length === WorldSync.Settings.Zero))
      || (parsed.head !== null && (typeof parsed.head !== WorldSync.Settings.TypeNames.String || !WorldSync.#UuidRegex.test(parsed.head)))
      || (parsed.pendingHead !== null && parsed.pendingHead !== undefined && (typeof parsed.pendingHead !== WorldSync.Settings.TypeNames.String || !WorldSync.#UuidRegex.test(parsed.pendingHead)))
      || !Number.isSafeInteger(parsed.syncedChangeSeq)
      || parsed.syncedChangeSeq < WorldSync.Settings.Zero
      || (parsed.pendingSeq !== null && parsed.pendingSeq !== undefined && (!Number.isSafeInteger(parsed.pendingSeq) || parsed.pendingSeq < WorldSync.Settings.Zero))
      || !hasValidLastPrunedAt
    ) {
      throw this.#domainError(`Invalid local sync state schema at ${syncStatePath}.`);
    }
    const normalized = {
      version: WorldSync.Settings.StateVersion,
      bucket: parsed.bucket,
      bucketToken: parsed.bucketToken ?? null,
      head: parsed.head,
      etag: typeof parsed.etag === WorldSync.Settings.TypeNames.String ? parsed.etag : null,
      syncedChangeSeq: parsed.syncedChangeSeq,
      pendingHead: parsed.pendingHead ?? null,
      pendingSeq: parsed.pendingSeq ?? null,
      lastPrunedAt: parsed.lastPrunedAt ?? null,
      updatedAt: typeof parsed.updatedAt === WorldSync.Settings.TypeNames.String ? parsed.updatedAt : WorldSync.Settings.EmptyString,
    };
    this.#stateKnown = true;
    this.#syncedChangeSeq = normalized.syncedChangeSeq;
    this.#hasPendingHead = normalized.pendingHead !== null;
    this.#lastSavedAt = normalized.head !== null && normalized.updatedAt.length > WorldSync.Settings.Zero
      ? normalized.updatedAt
      : null;
    return normalized;
  }

  /**
   * @param {string} syncStatePath
   * @param {object} state
   * @returns {void}
   * @throws {Error}
   */
  #writeLocalState(syncStatePath, state) {
    const stateToWrite = {
      ...state,
      lastPrunedAt: state.lastPrunedAt ?? null,
    };
    const directory = path.dirname(syncStatePath);
    fs.mkdirSync(directory, { recursive: true });
    const tempPath = `${syncStatePath}${WorldSync.Settings.StateTempSuffix}${this.#uuidGenerator()}`;
    try {
      fs.writeFileSync(
        tempPath,
        `${JSON.stringify(stateToWrite, null, WorldSync.Settings.JsonIndent)}\n`,
        WorldSync.Settings.Utf8Encoding,
      );
      fs.renameSync(tempPath, syncStatePath);
    } catch (error) {
      fs.rmSync(tempPath, { force: true });
      throw error;
    }
    this.#stateKnown = true;
    this.#syncedChangeSeq = stateToWrite.syncedChangeSeq;
    this.#hasPendingHead = stateToWrite.pendingHead !== null && stateToWrite.pendingHead !== undefined;
    this.#lastSavedAt = stateToWrite.head !== null
      && typeof stateToWrite.updatedAt === WorldSync.Settings.TypeNames.String
      && stateToWrite.updatedAt.length > WorldSync.Settings.Zero
      ? stateToWrite.updatedAt
      : this.#lastSavedAt;
  }

  /**
   * @param {AbortSignal | undefined} signal
   * @returns {Promise<{exists: boolean, data: ?{version: number, bucketToken: string, change: string, head: ?string}, etag: ?string, serverNowMs: number}>}
   * @throws {Error}
   */
  async #readRemoteControl(signal) {
    const response = await this.#transport.getObject(`${this.#prefix}/control.json`, {
      timeoutMs: this.#pullTimeoutMs,
      signal,
    });
    const serverNowMs = response.date ?? this.#clock();
    if (!response.exists) {
      return {
        exists: false,
        data: null,
        etag: null,
        serverNowMs,
      };
    }
    if (response.etag === null || !WorldSync.#StrongEtagRegex.test(response.etag)) {
      throw this.#domainError('R2 control.json requires a strong ETag validator.');
    }
    let parsed;
    try {
      parsed = JSON.parse(response.body.toString('utf8'));
    } catch (error) {
      throw this.#domainError(`R2 control.json contains invalid JSON: ${error.message}`);
    }
    if (
      parsed === null
      || typeof parsed !== 'object'
      || Array.isArray(parsed)
      || parsed.version !== 1
      || typeof parsed.bucketToken !== 'string'
      || parsed.bucketToken.trim().length === 0
      || typeof parsed.change !== 'string'
      || !WorldSync.#UuidRegex.test(parsed.change)
      || (parsed.head !== null && (typeof parsed.head !== 'string' || !WorldSync.#UuidRegex.test(parsed.head)))
    ) {
      throw this.#domainError('Invalid R2 control.json payload schema.');
    }
    return {
      exists: true,
      data: parsed,
      etag: response.etag,
      serverNowMs,
    };
  }

  /**
   * @param {?{bucket?: string, bucketToken: ?string, head: ?string}} localState
   * @param {{exists: boolean, data: ?{bucketToken: string, head: ?string}}} remoteControl
   * @returns {void}
   * @throws {Error}
   */
  #assertSameBucketAndLineage(localState, remoteControl) {
    if (localState === null) {
      return;
    }
    if (localState.bucket !== undefined && localState.bucket !== this.#bucket) {
      throw this.#domainError(
        `R2 bucket swap detected: local sync state belongs to "${localState.bucket}", configured bucket is "${this.#bucket}".`,
      );
    }
    if (!remoteControl.exists) {
      if (localState.bucketToken !== null || localState.head !== null) {
        throw this.#domainError(
          'R2 bucket swap or wipe detected: remote control.json is missing while local sync state expects an initialized bucket.',
        );
      }
      return;
    }
    if (localState.bucketToken !== null && remoteControl.data.bucketToken !== localState.bucketToken) {
      throw this.#domainError(
        `R2 bucket swap detected: remote bucketToken "${remoteControl.data.bucketToken}" does not match local "${localState.bucketToken}".`,
      );
    }
    if (localState.head !== null && remoteControl.data.head === null) {
      throw this.#domainError(
        `R2 head mismatch detected: local expects snapshot "${localState.head}", remote control head is null.`,
      );
    }
  }

  /**
   * @param {string} sqlitePath
   * @returns {void}
   */
  #removeSqliteSidecars(sqlitePath) {
    fs.rmSync(`${sqlitePath}-wal`, { force: true });
    fs.rmSync(`${sqlitePath}-shm`, { force: true });
  }
}
