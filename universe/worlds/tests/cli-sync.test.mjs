import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { describe, it } from 'node:test';
import { fileURLToPath } from 'node:url';
import { ZetaPlotCli } from '../scripts/import-zeta-plot.mjs';
import { R2SyncCli } from '../scripts/sync-r2.mjs';
import { ZetaPlotImporter } from '../src/import/ZetaPlotImporter.mjs';
import { SqliteStore } from '../src/store/SqliteStore.mjs';
import { R2CliSync } from '../src/sync/R2CliSync.mjs';
import { SyncStatus } from '../src/sync/SyncStatus.mjs';
import { WorldSync } from '../src/sync/WorldSync.mjs';

const Fixture = Object.freeze({
  TempPrefix: 'worlds-cli-sync-test-',
  EncodingUtf8: 'utf8',
  EmptyString: '',
  DbFileName: 'worlds.sqlite',
  CustomDbFileName: 'custom.sqlite',
  MissingNestedDir: 'missing-nested',
  SecretsFileName: 'secrets.json',
  SyncStateFileName: 'sync-state.json',
  ConflictsDirName: 'conflicts',
  ReplyLogDirName: 'reply-logs',
  ModelCacheFileName: 'models-cache.json',
  ExportFileName: 'plot.json',
  WalSuffix: '-wal',
  ShmSuffix: '-shm',
  DefaultPort: 8768,
  Zero: 0,
  One: 1,
  InvalidNumber: 42,
  InvalidString: 'not-valid',
  SyncScriptRelativePath: '../scripts/sync-r2.mjs',
  R2Credentials: Object.freeze({
    account: 'acc123456',
    accessKey: 'AKIAEXAMPLE123',
    secret: 'super-secret-r2-key-value',
    bucket: 'worlds-cli-sync-bucket',
  }),
  HttpMethods: Object.freeze({
    Get: 'GET',
    Put: 'PUT',
    Delete: 'DELETE',
  }),
  Headers: Object.freeze({
    Date: 'date',
    Etag: 'etag',
    LastModified: 'last-modified',
    ContentType: 'content-type',
    ContentLength: 'content-length',
    IfMatch: 'if-match',
    IfNoneMatch: 'if-none-match',
  }),
  QueryParams: Object.freeze({
    ListType: 'list-type',
    ListTypeTwo: '2',
    Prefix: 'prefix',
  }),
  ContentTypes: Object.freeze({
    Xml: 'application/xml',
    OctetStream: 'application/octet-stream',
  }),
  HttpStatus: Object.freeze({
    Ok: 200,
    NoContent: 204,
    NotFound: 404,
    PreconditionFailed: 412,
  }),
  FailMode: Object.freeze({
    Network: 'network',
  }),
  ErrorCodes: Object.freeze({
    Econnrefused: 'ECONNREFUSED',
    AbortError: 'AbortError',
  }),
  ErrorMessages: Object.freeze({
    Aborted: 'Aborted',
    FetchFailed: 'fetch failed',
    ConnectRefused: 'connect ECONNREFUSED',
  }),
  EtagQuote: '"',
  EtagPrefix: 'etag-',
  IfNoneMatchWildcard: '*',
  KeyStripPattern: /^\/[^/]+\/?/,
  XmlEscape: Object.freeze({
    Amp: '&',
    AmpEntity: '&amp;',
    Lt: '<',
    LtEntity: '&lt;',
    Gt: '>',
    GtEntity: '&gt;',
    Quot: '"',
    QuotEntity: '&quot;',
    Apos: "'",
    AposEntity: '&apos;',
  }),
  XmlTags: Object.freeze({
    ListOpen: '<ListBucketResult><IsTruncated>false</IsTruncated>',
    ListClose: '</ListBucketResult>',
    ContentsOpen: '<Contents>',
    ContentsClose: '</Contents>',
    KeyOpen: '<Key>',
    KeyClose: '</Key>',
    LastModifiedOpen: '<LastModified>',
    LastModifiedClose: '</LastModified>',
    EtagOpen: '<ETag>',
    EtagClose: '</ETag>',
    SizeOpen: '<Size>',
    SizeClose: '</Size>',
  }),
  BaseNowMs: Date.UTC(2026, 11, 12, 12, 0, 0),
  StepNowMs: 5_000,
  PartialDbSql: 'CREATE TABLE notes (id INTEGER PRIMARY KEY);',
  SampleHeadUuid: '11111111-1111-4111-8111-111111111111',
  PendingHeadUuid: '22222222-2222-4222-8222-222222222222',
  BucketTokenUuid: '33333333-3333-4333-8333-333333333333',
  InvalidJsonText: '{broken-json',
  ArrayJsonText: '[]',
  SyncStateVersion: 1,
  SampleTimestampIso: '2026-12-12T12:00:00.000Z',
  CampaignAlphaTitle: 'Alpha Campaign',
  CampaignBetaTitle: 'Beta Campaign',
  CampaignLocalConflictTitle: 'Unpushed Local Campaign',
  CampaignZetaTitle: 'The Unchained Princess',
  DeviceADir: 'device-a',
  DeviceBDir: 'device-b',
  DeviceCDir: 'device-c',
  PageLimit: 50,
  UnknownFlag: '--unknown',
  DbFlag: '--db',
  UnknownCommand: 'rebase',
  ExtraPositional: 'extra-arg',
  SampleExportPath: 'local/sample-plot.json',
  SyncKeyName: 'sync',
  NotConfiguredFragment: 'R2 sync is not configured',
  CorruptStateFragment: 'Corrupt local sync state',
  InvalidSchemaFragment: 'Invalid local sync state schema',
  ConflictPullHintFragment: 'node scripts/sync-r2.mjs pull',
  UsageFragment: 'Usage: node scripts/sync-r2.mjs',
  SyncFailedPrefix: 'R2 sync failed:',
  DryRunGuardFragment: '--dry-run',
  DbGuardFragment: '--db',
  OfflineGuardFragment: 'offline',
  BackupPathSample: '/tmp/fake-conflict-backup/worlds.sqlite',
  OfflineWarningSample: 'R2 unreachable during startup',
  ConflictWarningSample: 'Local unpushed changes backed up',
  ConflictMessageSample: 'Remote snapshot has changed',
  PlotFormat: 'zeta-scribe-plot',
  PlotVersion: 1,
  PlayerName: 'Frost',
  PlayerDesc: 'Quiet courier.',
  MirraName: 'Mirra',
  MirraDesc: 'Former knight.',
  NarratorName: 'Narrator',
  OpeningLine: 'Rain falls across the cobbled square.',
  FakeLlmReply: '<personality_summary>Unused</personality_summary>',
  EventNames: Object.freeze({
    Pull: 'pull',
    StoreClose: 'store.close',
    Push: 'push',
  }),
  StatusOutputFragments: Object.freeze({
    ConfiguredYes: 'R2 configured: yes',
    UnsavedYes: 'Unsaved local changes: yes',
    UnsavedNo: 'Unsaved local changes: no',
    ConflictBackupLabel: 'Conflict backup:',
  }),
  TypeNames: Object.freeze({
    String: 'string',
  }),
  MissingExportFileName: 'does-not-exist-plot.json',
  InvalidExportFileName: 'broken-plot.json',
  PushRejectMessage: 'Simulated R2 push failure',
  SamplePrunedCount: 3,
  PrunedPushMessage: 'Saved snapshot and pruned old snapshots.',
  PrunedPushWarning: 'Old snapshot pruning partial warning.',
  ExtraPullSuccessStatuses: Object.freeze([
    SyncStatus.InSync,
    SyncStatus.Ready,
    SyncStatus.Recovered,
  ]),
});

/**
 * @param {import('node:test').TestContext} testContext
 * @returns {string}
 * @throws {Error}
 */
function createTempDir(testContext) {
  const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), Fixture.TempPrefix));
  testContext.after(() => {
    fs.rmSync(tempDir, { recursive: true, force: true });
  });
  return tempDir;
}

/**
 * @param {string} baseDir
 * @param {{r2?: object | null}} [options]
 * @returns {Readonly<{port: number, rootDir: string, localDir: string, dbPath: string, secretsPath: string, syncStatePath: string, conflictsDir: string, envApiKey: null, r2: object | null, logReplies: boolean, logRequests: boolean, replyLogDir: string, modelCachePath: string}>}
 */
function buildConfig(baseDir, options = {}) {
  const { r2 = Fixture.R2Credentials } = options;
  return Object.freeze({
    port: Fixture.DefaultPort,
    rootDir: baseDir,
    localDir: baseDir,
    dbPath: path.join(baseDir, Fixture.DbFileName),
    secretsPath: path.join(baseDir, Fixture.SecretsFileName),
    syncStatePath: path.join(baseDir, Fixture.SyncStateFileName),
    conflictsDir: path.join(baseDir, Fixture.ConflictsDirName),
    envApiKey: null,
    r2,
    logReplies: false,
    logRequests: false,
    replyLogDir: path.join(baseDir, Fixture.ReplyLogDirName),
    modelCachePath: path.join(baseDir, Fixture.ModelCacheFileName),
  });
}

/**
 * @returns {{stream: {write: (chunk: string) => boolean}, text: () => string}}
 */
function createBufferStream() {
  let content = Fixture.EmptyString;
  return {
    stream: {
      /**
       * @param {string} chunk
       * @returns {boolean}
       */
      write(chunk) {
        content += chunk;
        return true;
      },
    },
    /**
     * @returns {string}
     */
    text() {
      return content;
    },
  };
}

/**
 * @param {string} raw
 * @returns {string}
 */
function escapeXml(raw) {
  const xml = Fixture.XmlEscape;
  return raw
    .replaceAll(xml.Amp, xml.AmpEntity)
    .replaceAll(xml.Lt, xml.LtEntity)
    .replaceAll(xml.Gt, xml.GtEntity)
    .replaceAll(xml.Quot, xml.QuotEntity)
    .replaceAll(xml.Apos, xml.AposEntity);
}

/**
 * @returns {{bucket: Map<string, {body: Buffer, etag: string, lastModified: number, contentType: string}>, fetchImpl: Function, setFailMode: (mode: string | null) => void}}
 * @throws {Error}
 */
function createFakeR2() {
  const bucket = new Map();
  let etagCounter = Fixture.Zero;
  let nowMs = Fixture.BaseNowMs;
  let currentFailMode = null;

  /**
   * @param {string} urlString
   * @param {object} [init]
   * @returns {Promise<Response>}
   * @throws {Error}
   */
  const fetchImpl = async (urlString, init = {}) => {
    const parsedUrl = new URL(urlString);
    const method = init.method ?? Fixture.HttpMethods.Get;
    const keyPath = parsedUrl.pathname.replace(Fixture.KeyStripPattern, Fixture.EmptyString);
    const key = decodeURIComponent(keyPath);
    const headers = init.headers ?? {};

    if (init.signal?.aborted) {
      throw init.signal.reason instanceof Error
        ? init.signal.reason
        : new DOMException(Fixture.ErrorMessages.Aborted, Fixture.ErrorCodes.AbortError);
    }
    if (currentFailMode === Fixture.FailMode.Network) {
      const networkError = new TypeError(Fixture.ErrorMessages.FetchFailed);
      networkError.cause = Object.assign(
        new Error(Fixture.ErrorMessages.ConnectRefused),
        { code: Fixture.ErrorCodes.Econnrefused },
      );
      throw networkError;
    }

    nowMs += Fixture.StepNowMs;
    const dateHeader = new Date(nowMs).toUTCString();

    if (
      method === Fixture.HttpMethods.Get
      && key === Fixture.EmptyString
      && parsedUrl.searchParams.get(Fixture.QueryParams.ListType) === Fixture.QueryParams.ListTypeTwo
    ) {
      const prefix = parsedUrl.searchParams.get(Fixture.QueryParams.Prefix) ?? Fixture.EmptyString;
      const matchedEntries = [...bucket.entries()]
        .filter(([entryKey]) => entryKey.startsWith(prefix))
        .sort(([leftKey], [rightKey]) => leftKey.localeCompare(rightKey));
      const xmlTags = Fixture.XmlTags;
      const contentsXml = matchedEntries
        .map(([entryKey, entry]) => [
          xmlTags.ContentsOpen,
          `${xmlTags.KeyOpen}${escapeXml(entryKey)}${xmlTags.KeyClose}`,
          `${xmlTags.LastModifiedOpen}${new Date(entry.lastModified).toISOString()}${xmlTags.LastModifiedClose}`,
          `${xmlTags.EtagOpen}${escapeXml(entry.etag)}${xmlTags.EtagClose}`,
          `${xmlTags.SizeOpen}${entry.body.length}${xmlTags.SizeClose}`,
          xmlTags.ContentsClose,
        ].join(Fixture.EmptyString))
        .join(Fixture.EmptyString);
      const xmlBody = `${xmlTags.ListOpen}${contentsXml}${xmlTags.ListClose}`;
      return new Response(xmlBody, {
        status: Fixture.HttpStatus.Ok,
        headers: {
          [Fixture.Headers.ContentType]: Fixture.ContentTypes.Xml,
          [Fixture.Headers.Date]: dateHeader,
        },
      });
    }

    if (method === Fixture.HttpMethods.Get) {
      const found = bucket.get(key);
      if (found === undefined) {
        return new Response(Fixture.EmptyString, {
          status: Fixture.HttpStatus.NotFound,
          headers: { [Fixture.Headers.Date]: dateHeader },
        });
      }
      return new Response(found.body, {
        status: Fixture.HttpStatus.Ok,
        headers: {
          [Fixture.Headers.ContentType]: found.contentType,
          [Fixture.Headers.ContentLength]: String(found.body.length),
          [Fixture.Headers.Etag]: found.etag,
          [Fixture.Headers.LastModified]: new Date(found.lastModified).toUTCString(),
          [Fixture.Headers.Date]: dateHeader,
        },
      });
    }

    if (method === Fixture.HttpMethods.Put) {
      const existing = bucket.get(key);
      const ifNoneMatch = headers[Fixture.Headers.IfNoneMatch];
      const ifMatch = headers[Fixture.Headers.IfMatch];
      if (ifNoneMatch === Fixture.IfNoneMatchWildcard && existing !== undefined) {
        return new Response(Fixture.EmptyString, {
          status: Fixture.HttpStatus.PreconditionFailed,
          headers: { [Fixture.Headers.Date]: dateHeader },
        });
      }
      if (ifMatch !== undefined && (existing === undefined || existing.etag !== ifMatch)) {
        return new Response(Fixture.EmptyString, {
          status: Fixture.HttpStatus.PreconditionFailed,
          headers: { [Fixture.Headers.Date]: dateHeader },
        });
      }
      etagCounter += Fixture.One;
      const bodyBuffer = Buffer.isBuffer(init.body)
        ? Buffer.from(init.body)
        : Buffer.from(String(init.body ?? Fixture.EmptyString), Fixture.EncodingUtf8);
      const etag = `${Fixture.EtagQuote}${Fixture.EtagPrefix}${etagCounter}${Fixture.EtagQuote}`;
      bucket.set(key, {
        body: bodyBuffer,
        etag,
        lastModified: nowMs,
        contentType: headers[Fixture.Headers.ContentType] ?? Fixture.ContentTypes.OctetStream,
      });
      return new Response(Fixture.EmptyString, {
        status: Fixture.HttpStatus.Ok,
        headers: {
          [Fixture.Headers.Etag]: etag,
          [Fixture.Headers.Date]: dateHeader,
        },
      });
    }

    if (method === Fixture.HttpMethods.Delete) {
      const existed = bucket.delete(key);
      return new Response(Fixture.EmptyString, {
        status: existed ? Fixture.HttpStatus.NoContent : Fixture.HttpStatus.NotFound,
        headers: { [Fixture.Headers.Date]: dateHeader },
      });
    }

    return new Response(Fixture.EmptyString, { status: Fixture.HttpStatus.NotFound });
  };

  return {
    bucket,
    fetchImpl,
    /**
     * @param {string | null} mode
     * @returns {void}
     */
    setFailMode(mode) {
      currentFailMode = mode;
    },
  };
}

/**
 * @param {string} targetDir
 * @param {string} [title]
 * @returns {string}
 * @throws {Error}
 */
function writeSampleZetaExport(targetDir, title = Fixture.CampaignZetaTitle) {
  fs.mkdirSync(targetDir, { recursive: true });
  const exportPath = path.join(targetDir, Fixture.ExportFileName);
  const envelope = {
    format: Fixture.PlotFormat,
    version: Fixture.PlotVersion,
    profile: {
      name: Fixture.PlayerName,
      description: Fixture.PlayerDesc,
    },
    plot: {
      name: title,
      shortDescription: Fixture.OpeningLine,
      longDescription: Fixture.EmptyString,
      about: Fixture.EmptyString,
      creatorComment: Fixture.EmptyString,
      characters: [
        { name: Fixture.MirraName, description: Fixture.MirraDesc },
      ],
      chatProfiles: [],
      opening: [
        { speaker: Fixture.NarratorName, text: Fixture.OpeningLine },
      ],
      lore: [],
    },
    completeHistory: [],
  };
  fs.writeFileSync(exportPath, JSON.stringify(envelope), Fixture.EncodingUtf8);
  return exportPath;
}

describe('R2CliSync', () => {
  it('validates createSyncService inputs and returns null when R2 is unconfigured', (testContext) => {
    const tempDir = createTempDir(testContext);
    assert.throws(() => R2CliSync.createSyncService(Fixture.InvalidString), TypeError);
    assert.throws(() => R2CliSync.createSyncService({ config: Fixture.InvalidString }), TypeError);
    assert.throws(
      () => R2CliSync.createSyncService({ config: buildConfig(tempDir), fetchImpl: Fixture.InvalidNumber }),
      TypeError,
    );

    assert.equal(R2CliSync.createSyncService({ config: buildConfig(tempDir, { r2: null }) }), null);
    assert.equal(R2CliSync.createSyncService({ config: { ...buildConfig(tempDir), r2: undefined } }), null);

    const fakeR2 = createFakeR2();
    const syncService = R2CliSync.createSyncService({
      config: buildConfig(tempDir),
      fetchImpl: fakeR2.fetchImpl,
    });
    assert.equal(syncService instanceof WorldSync, true);
    assert.equal(syncService.getStatus().bucket, Fixture.R2Credentials.bucket);
  });

  it('inspects status strictly read-only without WAL creation or mtime mutation and detects unsaved state', (testContext) => {
    const tempDir = createTempDir(testContext);
    const missingDir = path.join(tempDir, Fixture.MissingNestedDir);
    const unconfiguredMissing = buildConfig(missingDir, { r2: null });

    const initialStatus = R2CliSync.status({ config: unconfiguredMissing });
    assert.equal(Object.isFrozen(initialStatus), true);
    assert.deepEqual(initialStatus, {
      configured: false,
      bucket: null,
      prefix: null,
      dbPath: unconfiguredMissing.dbPath,
      dbExists: false,
      localChangeSeq: null,
      lastSyncedSeq: null,
      lastSyncedHead: null,
      pendingHead: null,
      hasUnsavedChanges: false,
    });
    assert.equal(fs.existsSync(missingDir), false);

    const partialDir = path.join(tempDir, Fixture.DeviceCDir);
    fs.mkdirSync(partialDir, { recursive: true });
    const partialConfig = buildConfig(partialDir);
    const partialDb = new DatabaseSync(partialConfig.dbPath);
    partialDb.exec(Fixture.PartialDbSql);
    partialDb.close();
    const partialStatus = R2CliSync.status({ config: partialConfig });
    assert.equal(partialStatus.configured, true);
    assert.equal(partialStatus.bucket, Fixture.R2Credentials.bucket);
    assert.equal(partialStatus.prefix, WorldSync.Settings.DefaultPrefix);
    assert.equal(partialStatus.dbExists, true);
    assert.equal(partialStatus.localChangeSeq, null);
    assert.equal(partialStatus.hasUnsavedChanges, false);
    assert.equal(fs.existsSync(`${partialConfig.dbPath}${Fixture.WalSuffix}`), false);
    assert.equal(fs.existsSync(`${partialConfig.dbPath}${Fixture.ShmSuffix}`), false);

    const liveDir = path.join(tempDir, Fixture.DeviceADir);
    fs.mkdirSync(liveDir, { recursive: true });
    const config = buildConfig(liveDir);
    const seedStore = new SqliteStore(config.dbPath);
    seedStore.createCampaign({ title: Fixture.CampaignAlphaTitle });
    const expectedSeq = seedStore.getLocalChangeSeq();
    seedStore.close();

    const statsBefore = fs.statSync(config.dbPath);
    const unsyncedStatus = R2CliSync.status({ config });
    const statsAfter = fs.statSync(config.dbPath);
    assert.equal(unsyncedStatus.dbExists, true);
    assert.equal(unsyncedStatus.localChangeSeq, expectedSeq);
    assert.equal(unsyncedStatus.lastSyncedSeq, null);
    assert.equal(unsyncedStatus.hasUnsavedChanges, true);
    assert.equal(statsAfter.mtimeMs, statsBefore.mtimeMs);
    assert.equal(statsAfter.size, statsBefore.size);
    assert.equal(fs.existsSync(`${config.dbPath}${Fixture.WalSuffix}`), false);
    assert.equal(fs.existsSync(`${config.dbPath}${Fixture.ShmSuffix}`), false);

    fs.writeFileSync(
      config.syncStatePath,
      JSON.stringify({
        version: Fixture.SyncStateVersion,
        bucket: Fixture.R2Credentials.bucket,
        bucketToken: Fixture.BucketTokenUuid,
        head: Fixture.SampleHeadUuid,
        syncedChangeSeq: expectedSeq,
        pendingHead: null,
        updatedAt: Fixture.SampleTimestampIso,
      }),
      Fixture.EncodingUtf8,
    );
    const syncedStatus = R2CliSync.status({ config });
    assert.equal(syncedStatus.lastSyncedSeq, expectedSeq);
    assert.equal(syncedStatus.lastSyncedHead, Fixture.SampleHeadUuid);
    assert.equal(syncedStatus.pendingHead, null);
    assert.equal(syncedStatus.hasUnsavedChanges, false);

    fs.writeFileSync(
      config.syncStatePath,
      JSON.stringify({
        version: Fixture.SyncStateVersion,
        bucket: Fixture.R2Credentials.bucket,
        bucketToken: Fixture.BucketTokenUuid,
        head: Fixture.SampleHeadUuid,
        syncedChangeSeq: expectedSeq,
        pendingHead: Fixture.PendingHeadUuid,
        updatedAt: Fixture.SampleTimestampIso,
      }),
      Fixture.EncodingUtf8,
    );
    const pendingStatus = R2CliSync.status({ config });
    assert.equal(pendingStatus.pendingHead, Fixture.PendingHeadUuid);
    assert.equal(pendingStatus.hasUnsavedChanges, true);

    const openStore = new SqliteStore(config.dbPath);
    testContext.after(() => {
      openStore.close();
    });
    openStore.createCampaign({ title: Fixture.CampaignBetaTitle });
    const bumpedSeq = openStore.getLocalChangeSeq();
    fs.writeFileSync(
      config.syncStatePath,
      JSON.stringify({
        version: Fixture.SyncStateVersion,
        bucket: Fixture.R2Credentials.bucket,
        bucketToken: Fixture.BucketTokenUuid,
        head: Fixture.SampleHeadUuid,
        syncedChangeSeq: expectedSeq,
        pendingHead: null,
        updatedAt: Fixture.SampleTimestampIso,
      }),
      Fixture.EncodingUtf8,
    );
    const walReadStatus = R2CliSync.status({ config });
    assert.equal(walReadStatus.localChangeSeq, bumpedSeq);
    assert.equal(walReadStatus.hasUnsavedChanges, true);

    fs.writeFileSync(config.syncStatePath, Fixture.InvalidJsonText, Fixture.EncodingUtf8);
    assert.throws(
      () => R2CliSync.status({ config }),
      (error) => error.message.includes(Fixture.CorruptStateFragment),
    );

    fs.writeFileSync(config.syncStatePath, Fixture.ArrayJsonText, Fixture.EncodingUtf8);
    assert.throws(
      () => R2CliSync.status({ config }),
      (error) => error.message.includes(Fixture.InvalidSchemaFragment),
    );
  });

  it('executes pull and push lifecycle across devices with real WorldSync, handling conflict and offline', async (testContext) => {
    const tempDir = createTempDir(testContext);
    const dirA = path.join(tempDir, Fixture.DeviceADir);
    const dirB = path.join(tempDir, Fixture.DeviceBDir);
    fs.mkdirSync(dirA, { recursive: true });
    fs.mkdirSync(dirB, { recursive: true });

    const unconfiguredConfig = buildConfig(dirA, { r2: null });
    await assert.rejects(
      () => R2CliSync.pull({ config: unconfiguredConfig }),
      (error) => error.message.includes(Fixture.NotConfiguredFragment),
    );
    await assert.rejects(
      () => R2CliSync.push({ config: unconfiguredConfig }),
      (error) => error.message.includes(Fixture.NotConfiguredFragment),
    );

    const fakeR2 = createFakeR2();
    const configA = buildConfig(dirA);
    const configB = buildConfig(dirB);

    await assert.rejects(
      () => R2CliSync.push({ config: configA, fetchImpl: fakeR2.fetchImpl }),
      (error) => error.message.includes(configA.dbPath),
    );

    const initPull = await R2CliSync.pull({ config: configA, fetchImpl: fakeR2.fetchImpl });
    assert.equal(Object.isFrozen(initPull), true);
    assert.equal(initPull.status, SyncStatus.Initialized);
    assert.equal(initPull.head, null);
    assert.equal(initPull.offline, false);
    assert.equal(initPull.conflictBackupPath, null);

    const storeA = new SqliteStore(configA.dbPath);
    storeA.createCampaign({ title: Fixture.CampaignAlphaTitle });
    storeA.close();

    const firstPush = await R2CliSync.push({ config: configA, fetchImpl: fakeR2.fetchImpl });
    assert.equal(Object.isFrozen(firstPush), true);
    assert.equal(firstPush.status, SyncStatus.Saved);
    assert.equal(firstPush.pushed, true);
    assert.equal(firstPush.skipped, false);
    assert.equal(firstPush.conflict, false);
    assert.notEqual(firstPush.head, null);
    assert.equal(typeof firstPush.message, Fixture.TypeNames.String);
    assert.equal(firstPush.message.trim().length > Fixture.Zero, true);
    assert.equal(firstPush.warning, null);
    assert.equal(firstPush.prunedCount, Fixture.Zero);

    const secondPush = await R2CliSync.push({ config: configA, fetchImpl: fakeR2.fetchImpl });
    assert.equal(secondPush.status, SyncStatus.Unchanged);
    assert.equal(secondPush.pushed, false);
    assert.equal(secondPush.skipped, true);
    assert.equal(secondPush.conflict, false);
    assert.equal(secondPush.head, firstPush.head);
    assert.equal(typeof secondPush.message, Fixture.TypeNames.String);
    assert.equal(secondPush.message.trim().length > Fixture.Zero, true);
    assert.equal(secondPush.warning, null);

    const inSyncPull = await R2CliSync.pull({ config: configA, fetchImpl: fakeR2.fetchImpl });
    assert.equal(inSyncPull.status, SyncStatus.InSync);
    assert.equal(inSyncPull.head, firstPush.head);
    assert.equal(inSyncPull.offline, false);

    const pulledB = await R2CliSync.pull({ config: configB, fetchImpl: fakeR2.fetchImpl });
    assert.equal(pulledB.status, SyncStatus.Pulled);
    assert.equal(pulledB.head, firstPush.head);
    assert.equal(pulledB.conflictBackupPath, null);

    const storeA2 = new SqliteStore(configA.dbPath);
    storeA2.createCampaign({ title: Fixture.CampaignBetaTitle });
    storeA2.close();
    const newerPushA = await R2CliSync.push({ config: configA, fetchImpl: fakeR2.fetchImpl });
    assert.equal(newerPushA.status, SyncStatus.Saved);
    assert.notEqual(newerPushA.head, firstPush.head);

    const storeB = new SqliteStore(configB.dbPath);
    storeB.createCampaign({ title: Fixture.CampaignLocalConflictTitle });
    storeB.close();

    const conflictPushB = await R2CliSync.push({ config: configB, fetchImpl: fakeR2.fetchImpl });
    assert.equal(conflictPushB.status, SyncStatus.Conflict);
    assert.equal(conflictPushB.pushed, false);
    assert.equal(conflictPushB.conflict, true);
    assert.equal(conflictPushB.head, newerPushA.head);
    assert.equal(typeof conflictPushB.message, Fixture.TypeNames.String);
    assert.equal(conflictPushB.message.trim().length > Fixture.Zero, true);
    assert.equal(typeof conflictPushB.warning, Fixture.TypeNames.String);
    assert.equal(conflictPushB.warning.trim().length > Fixture.Zero, true);

    const backupPullB = await R2CliSync.pull({ config: configB, fetchImpl: fakeR2.fetchImpl });
    assert.equal(backupPullB.status, SyncStatus.ConflictBackedUp);
    assert.equal(backupPullB.offline, false);
    assert.equal(backupPullB.head, newerPushA.head);
    assert.notEqual(backupPullB.conflictBackupPath, null);
    assert.equal(fs.existsSync(backupPullB.conflictBackupPath), true);
    assert.notEqual(backupPullB.warning, null);

    fakeR2.setFailMode(Fixture.FailMode.Network);
    const offlinePullA = await R2CliSync.pull({ config: configA, fetchImpl: fakeR2.fetchImpl });
    assert.equal(offlinePullA.status, SyncStatus.Offline);
    assert.equal(offlinePullA.offline, true);
    assert.notEqual(offlinePullA.warning, null);
  });

  it('closes SqliteStore in finally when pushSnapshot rejects and propagates prunedCount and warning DTO fields', async (testContext) => {
    const tempDir = createTempDir(testContext);
    const config = buildConfig(tempDir);
    const seedStore = new SqliteStore(config.dbPath);
    seedStore.createCampaign({ title: Fixture.CampaignAlphaTitle });
    seedStore.close();

    const failingPushSync = {
      /**
       * @returns {Promise<object>}
       */
      async pullOnStartup() {
        return {
          status: SyncStatus.InSync,
          head: null,
          offline: false,
          conflictBackupPath: null,
          warning: null,
        };
      },
      /**
       * @returns {Promise<never>}
       * @throws {Error}
       */
      async pushSnapshot() {
        throw new Error(Fixture.PushRejectMessage);
      },
    };

    let closeCalls = Fixture.Zero;
    const originalClose = SqliteStore.prototype.close;
    SqliteStore.prototype.close = function closeSpy() {
      closeCalls += Fixture.One;
      return originalClose.call(this);
    };
    try {
      await assert.rejects(
        () => R2CliSync.push({ config, syncService: failingPushSync }),
        (error) => error.message.includes(Fixture.PushRejectMessage),
      );
    } finally {
      SqliteStore.prototype.close = originalClose;
    }
    assert.equal(closeCalls, Fixture.One);

    const prunedPushSync = {
      /**
       * @returns {Promise<object>}
       */
      async pullOnStartup() {
        return {
          status: SyncStatus.InSync,
          head: null,
          offline: false,
          conflictBackupPath: null,
          warning: null,
        };
      },
      /**
       * @returns {Promise<object>}
       */
      async pushSnapshot() {
        return {
          status: SyncStatus.Saved,
          saved: true,
          head: Fixture.SampleHeadUuid,
          prunedCount: Fixture.SamplePrunedCount,
          message: Fixture.PrunedPushMessage,
        };
      },
      /**
       * @returns {{warning: string}}
       */
      getStatus() {
        return { warning: Fixture.PrunedPushWarning };
      },
    };

    const prunedPushResult = await R2CliSync.push({ config, syncService: prunedPushSync });
    assert.equal(prunedPushResult.status, SyncStatus.Saved);
    assert.equal(prunedPushResult.pushed, true);
    assert.equal(prunedPushResult.prunedCount, Fixture.SamplePrunedCount);
    assert.equal(prunedPushResult.message, Fixture.PrunedPushMessage);
    assert.equal(prunedPushResult.warning, Fixture.PrunedPushWarning);
  });
});

describe('R2SyncCli', () => {
  it('validates CLI arguments, rejects unknown or duplicate flags, and handles --help and subprocess exits', () => {
    const command = R2SyncCli.Settings.Command;
    const flag = R2SyncCli.Settings.Flag;

    assert.throws(() => R2SyncCli.parseCliArgs(Fixture.InvalidString), TypeError);
    assert.throws(() => R2SyncCli.parseCliArgs([Fixture.InvalidNumber]), TypeError);
    assert.throws(() => R2SyncCli.parseCliArgs([]));
    assert.throws(() => R2SyncCli.parseCliArgs([Fixture.UnknownCommand]));
    assert.throws(() => R2SyncCli.parseCliArgs([command.Status, Fixture.UnknownFlag]));
    assert.throws(() => R2SyncCli.parseCliArgs([command.Status, Fixture.DbFlag]));
    assert.throws(() => R2SyncCli.parseCliArgs([command.Status, flag.Json, flag.Json]));
    assert.throws(() => R2SyncCli.parseCliArgs([flag.Help, flag.HelpShort]));
    assert.throws(() => R2SyncCli.parseCliArgs([command.Status, Fixture.ExtraPositional]));

    const parsedStatus = R2SyncCli.parseCliArgs([command.Status, flag.Json]);
    assert.deepEqual(parsedStatus, { command: command.Status, json: true, help: false });
    const parsedHelp = R2SyncCli.parseCliArgs([flag.HelpShort]);
    assert.deepEqual(parsedHelp, { command: null, json: false, help: true });

    const cliPath = fileURLToPath(new URL(Fixture.SyncScriptRelativePath, import.meta.url));
    const helpProc = spawnSync(process.execPath, [cliPath, flag.Help], { encoding: Fixture.EncodingUtf8 });
    assert.equal(helpProc.status, Fixture.Zero);
    assert.equal(helpProc.stdout.includes(Fixture.UsageFragment), true);

    const dbFlagProc = spawnSync(process.execPath, [cliPath, command.Status, Fixture.DbFlag], { encoding: Fixture.EncodingUtf8 });
    assert.equal(dbFlagProc.status, Fixture.One);
    assert.equal(dbFlagProc.stderr.includes(Fixture.SyncFailedPrefix), true);
  });

  it('runs status, pull, and push with exact exit codes across human and --json modes', async (testContext) => {
    const tempDir = createTempDir(testContext);
    const dirA = path.join(tempDir, Fixture.DeviceADir);
    const dirB = path.join(tempDir, Fixture.DeviceBDir);
    fs.mkdirSync(dirA, { recursive: true });
    fs.mkdirSync(dirB, { recursive: true });

    const command = R2SyncCli.Settings.Command;
    const flag = R2SyncCli.Settings.Flag;
    const fakeR2 = createFakeR2();
    const configA = buildConfig(dirA);
    const configB = buildConfig(dirB);

    await assert.rejects(
      () => R2SyncCli.run([command.Status], Fixture.InvalidString),
      TypeError,
    );
    await assert.rejects(
      () => R2SyncCli.run([command.Status], { stdout: null }),
      TypeError,
    );
    await assert.rejects(
      () => R2SyncCli.run([command.Status], { stderr: null }),
      TypeError,
    );

    const helpOut = createBufferStream();
    const helpErr = createBufferStream();
    const helpCode = await R2SyncCli.run([flag.Help], { stdout: helpOut.stream, stderr: helpErr.stream });
    assert.equal(helpCode, Fixture.Zero);
    assert.equal(helpOut.text().includes(Fixture.UsageFragment), true);
    assert.equal(helpErr.text(), Fixture.EmptyString);

    const statusOut = createBufferStream();
    const statusErr = createBufferStream();
    const statusCode = await R2SyncCli.run([command.Status], {
      config: configA,
      stdout: statusOut.stream,
      stderr: statusErr.stream,
    });
    assert.equal(statusCode, Fixture.Zero);
    assert.equal(statusOut.text().includes(Fixture.StatusOutputFragments.ConfiguredYes), true);
    assert.equal(statusOut.text().includes(Fixture.StatusOutputFragments.UnsavedNo), true);
    assert.equal(statusErr.text(), Fixture.EmptyString);

    const pullInitOut = createBufferStream();
    const pullInitErr = createBufferStream();
    const pullInitCode = await R2SyncCli.run([command.Pull, flag.Json], {
      config: configA,
      fetchImpl: fakeR2.fetchImpl,
      stdout: pullInitOut.stream,
      stderr: pullInitErr.stream,
    });
    assert.equal(pullInitCode, Fixture.Zero);
    assert.equal(JSON.parse(pullInitOut.text()).status, SyncStatus.Initialized);

    const storeA = new SqliteStore(configA.dbPath);
    storeA.createCampaign({ title: Fixture.CampaignAlphaTitle });
    storeA.close();

    const statusUnsavedOut = createBufferStream();
    const statusUnsavedCode = await R2SyncCli.run([command.Status, flag.Json], {
      config: configA,
      stdout: statusUnsavedOut.stream,
      stderr: createBufferStream().stream,
    });
    assert.equal(statusUnsavedCode, Fixture.Zero);
    assert.equal(JSON.parse(statusUnsavedOut.text()).hasUnsavedChanges, true);

    const statusUnsavedHumanOut = createBufferStream();
    const statusUnsavedHumanCode = await R2SyncCli.run([command.Status], {
      config: configA,
      stdout: statusUnsavedHumanOut.stream,
      stderr: createBufferStream().stream,
    });
    assert.equal(statusUnsavedHumanCode, Fixture.Zero);
    assert.equal(statusUnsavedHumanOut.text().includes(Fixture.StatusOutputFragments.UnsavedYes), true);

    const pushSavedOut = createBufferStream();
    const pushSavedCode = await R2SyncCli.run([command.Push], {
      config: configA,
      fetchImpl: fakeR2.fetchImpl,
      stdout: pushSavedOut.stream,
      stderr: createBufferStream().stream,
    });
    assert.equal(pushSavedCode, Fixture.Zero);
    assert.equal(pushSavedOut.text().includes(SyncStatus.Saved), true);

    const pushUnchangedOut = createBufferStream();
    const pushUnchangedCode = await R2SyncCli.run([command.Push, flag.Json], {
      config: configA,
      fetchImpl: fakeR2.fetchImpl,
      stdout: pushUnchangedOut.stream,
      stderr: createBufferStream().stream,
    });
    assert.equal(pushUnchangedCode, Fixture.Zero);
    assert.equal(JSON.parse(pushUnchangedOut.text()).skipped, true);

    const pullBCode = await R2SyncCli.run([command.Pull], {
      config: configB,
      fetchImpl: fakeR2.fetchImpl,
      stdout: createBufferStream().stream,
      stderr: createBufferStream().stream,
    });
    assert.equal(pullBCode, Fixture.Zero);

    const storeA2 = new SqliteStore(configA.dbPath);
    storeA2.createCampaign({ title: Fixture.CampaignBetaTitle });
    storeA2.close();
    const pushA2Code = await R2SyncCli.run([command.Push], {
      config: configA,
      fetchImpl: fakeR2.fetchImpl,
      stdout: createBufferStream().stream,
      stderr: createBufferStream().stream,
    });
    assert.equal(pushA2Code, Fixture.Zero);

    const storeB = new SqliteStore(configB.dbPath);
    storeB.createCampaign({ title: Fixture.CampaignLocalConflictTitle });
    storeB.close();

    const conflictPushOut = createBufferStream();
    const conflictPushCode = await R2SyncCli.run([command.Push], {
      config: configB,
      fetchImpl: fakeR2.fetchImpl,
      stdout: conflictPushOut.stream,
      stderr: createBufferStream().stream,
    });
    assert.equal(conflictPushCode, Fixture.One);
    assert.equal(conflictPushOut.text().includes(Fixture.ConflictPullHintFragment), true);

    const conflictPushJsonOut = createBufferStream();
    const conflictPushJsonCode = await R2SyncCli.run([command.Push, flag.Json], {
      config: configB,
      fetchImpl: fakeR2.fetchImpl,
      stdout: conflictPushJsonOut.stream,
      stderr: createBufferStream().stream,
    });
    assert.equal(conflictPushJsonCode, Fixture.One);
    assert.equal(JSON.parse(conflictPushJsonOut.text()).conflict, true);

    const conflictPullOut = createBufferStream();
    const conflictPullCode = await R2SyncCli.run([command.Pull], {
      config: configB,
      fetchImpl: fakeR2.fetchImpl,
      stdout: conflictPullOut.stream,
      stderr: createBufferStream().stream,
    });
    assert.equal(conflictPullCode, Fixture.Zero);
    assert.equal(conflictPullOut.text().includes(SyncStatus.ConflictBackedUp), true);
    assert.equal(conflictPullOut.text().includes(Fixture.StatusOutputFragments.ConflictBackupLabel), true);

    fakeR2.setFailMode(Fixture.FailMode.Network);
    const offlinePullOut = createBufferStream();
    const offlinePullCode = await R2SyncCli.run([command.Pull, flag.Json], {
      config: configA,
      fetchImpl: fakeR2.fetchImpl,
      stdout: offlinePullOut.stream,
      stderr: createBufferStream().stream,
    });
    assert.equal(offlinePullCode, Fixture.One);
    assert.equal(JSON.parse(offlinePullOut.text()).offline, true);

    const offlineHumanOut = createBufferStream();
    const offlineHumanErr = createBufferStream();
    const offlineHumanCode = await R2SyncCli.run([command.Pull], {
      config: configA,
      fetchImpl: fakeR2.fetchImpl,
      stdout: offlineHumanOut.stream,
      stderr: offlineHumanErr.stream,
    });
    assert.equal(offlineHumanCode, Fixture.One);
    assert.equal(offlineHumanOut.text().includes(R2SyncCli.Settings.Labels.OfflineLine), true);
    assert.equal(offlineHumanOut.text().includes(SyncStatus.Offline), true);
    assert.equal(offlineHumanErr.text(), Fixture.EmptyString);

    const unconfiguredErr = createBufferStream();
    const unconfiguredCode = await R2SyncCli.run([command.Pull], {
      config: buildConfig(dirA, { r2: null }),
      stdout: createBufferStream().stream,
      stderr: unconfiguredErr.stream,
    });
    assert.equal(unconfiguredCode, Fixture.One);
    assert.equal(unconfiguredErr.text().includes(Fixture.NotConfiguredFragment), true);
  });

  it('treats InSync, Ready, and Recovered pulls as exit 0 and writes offline line for human-mode offline pull', async (testContext) => {
    const tempDir = createTempDir(testContext);
    const config = buildConfig(tempDir);
    const command = R2SyncCli.Settings.Command;

    for (const expectedStatus of Fixture.ExtraPullSuccessStatuses) {
      const stubSync = {
        /**
         * @returns {Promise<object>}
         */
        async pullOnStartup() {
          return {
            status: expectedStatus,
            head: Fixture.SampleHeadUuid,
            offline: false,
            conflictBackupPath: null,
            warning: null,
          };
        },
        /**
         * @returns {Promise<object>}
         */
        async pushSnapshot() {
          return {
            status: SyncStatus.Unchanged,
            saved: false,
            head: Fixture.SampleHeadUuid,
            message: Fixture.EmptyString,
          };
        },
      };
      const outBuffer = createBufferStream();
      const errBuffer = createBufferStream();
      const exitCode = await R2SyncCli.run([command.Pull], {
        config,
        syncService: stubSync,
        stdout: outBuffer.stream,
        stderr: errBuffer.stream,
      });
      assert.equal(exitCode, Fixture.Zero);
      assert.equal(outBuffer.text().includes(expectedStatus), true);
      assert.equal(errBuffer.text(), Fixture.EmptyString);
    }

    const offlineStubSync = {
      /**
       * @returns {Promise<object>}
       */
      async pullOnStartup() {
        return {
          status: SyncStatus.Offline,
          head: Fixture.SampleHeadUuid,
          offline: true,
          conflictBackupPath: null,
          warning: Fixture.OfflineWarningSample,
        };
      },
      /**
       * @returns {Promise<object>}
       */
      async pushSnapshot() {
        return {
          status: SyncStatus.Unchanged,
          saved: false,
          head: Fixture.SampleHeadUuid,
          message: Fixture.EmptyString,
        };
      },
    };
    const offlineOut = createBufferStream();
    const offlineErr = createBufferStream();
    const offlineCode = await R2SyncCli.run([command.Pull], {
      config,
      syncService: offlineStubSync,
      stdout: offlineOut.stream,
      stderr: offlineErr.stream,
    });
    assert.equal(offlineCode, Fixture.One);
    assert.equal(offlineOut.text().includes(R2SyncCli.Settings.Labels.OfflineLine), true);
    assert.equal(offlineOut.text().includes(Fixture.OfflineWarningSample), true);
    assert.equal(offlineErr.text(), Fixture.EmptyString);
  });
});

describe('ZetaPlotCli & ZetaPlotImporter --sync', () => {
  it('parses --sync flag, rejects duplicate --sync, and enforces option guardrails before DB or network calls', async (testContext) => {
    const tempDir = createTempDir(testContext);
    const exportPath = writeSampleZetaExport(tempDir);
    const flag = ZetaPlotCli.Settings.Flag;

    assert.equal(ZetaPlotCli.Settings.Usage.includes(flag.Sync), true);
    const defaultParsed = ZetaPlotCli.parseCliArgs([Fixture.SampleExportPath]);
    assert.equal(defaultParsed.sync, false);
    const syncParsed = ZetaPlotCli.parseCliArgs([Fixture.SampleExportPath, flag.Sync]);
    assert.equal(syncParsed.sync, true);
    assert.throws(() => ZetaPlotCli.parseCliArgs([Fixture.SampleExportPath, flag.Sync, flag.Sync]));

    await assert.rejects(
      () => ZetaPlotImporter.run({
        exportPath,
        sync: Fixture.InvalidString,
        allowedRoots: [tempDir],
        config: buildConfig(tempDir),
      }),
      TypeError,
    );
    await assert.rejects(
      () => ZetaPlotImporter.run({
        exportPath,
        sync: true,
        syncService: {},
        allowedRoots: [tempDir],
        config: buildConfig(tempDir),
      }),
      TypeError,
    );

    let syncCalls = Fixture.Zero;
    let llmCalls = Fixture.Zero;
    const trackingSync = {
      /**
       * @returns {Promise<object>}
       */
      async pullOnStartup() {
        syncCalls += Fixture.One;
        return { status: SyncStatus.InSync, head: null, offline: false, conflictBackupPath: null, warning: null };
      },
      /**
       * @returns {Promise<object>}
       */
      async pushSnapshot() {
        syncCalls += Fixture.One;
        return { status: SyncStatus.Saved, saved: true, head: Fixture.SampleHeadUuid, message: Fixture.EmptyString };
      },
    };
    const trackingClient = {
      /**
       * @returns {Promise<{content: string}>}
       */
      async complete() {
        llmCalls += Fixture.One;
        return { content: Fixture.FakeLlmReply };
      },
    };

    await assert.rejects(
      () => ZetaPlotImporter.run({
        exportPath,
        dryRun: true,
        sync: true,
        allowedRoots: [tempDir],
        client: trackingClient,
        syncService: trackingSync,
        config: buildConfig(tempDir),
      }),
      (error) => error.message.includes(Fixture.DryRunGuardFragment),
    );
    await assert.rejects(
      () => ZetaPlotImporter.run({
        exportPath,
        dbPath: path.join(tempDir, Fixture.CustomDbFileName),
        sync: true,
        allowedRoots: [tempDir],
        client: trackingClient,
        syncService: trackingSync,
        config: buildConfig(tempDir),
      }),
      (error) => error.message.includes(Fixture.DbGuardFragment),
    );
    assert.equal(syncCalls, Fixture.Zero);
    assert.equal(llmCalls, Fixture.Zero);

    const noSyncResult = await ZetaPlotImporter.run({
      exportPath,
      noParse: true,
      allowedRoots: [tempDir],
      config: buildConfig(tempDir, { r2: null }),
    });
    assert.equal(Object.hasOwn(noSyncResult, Fixture.SyncKeyName), false);
  });

  it('validates export path and JSON before running R2 pre-pull', async (testContext) => {
    const tempDir = createTempDir(testContext);
    const config = buildConfig(tempDir);
    const missingExportPath = path.join(tempDir, Fixture.MissingExportFileName);
    const invalidExportPath = path.join(tempDir, Fixture.InvalidExportFileName);
    fs.writeFileSync(invalidExportPath, Fixture.InvalidJsonText, Fixture.EncodingUtf8);

    let pullCalls = Fixture.Zero;
    let pushCalls = Fixture.Zero;
    const trackingSync = {
      /**
       * @returns {Promise<object>}
       */
      async pullOnStartup() {
        pullCalls += Fixture.One;
        return {
          status: SyncStatus.InSync,
          head: null,
          offline: false,
          conflictBackupPath: null,
          warning: null,
        };
      },
      /**
       * @returns {Promise<object>}
       */
      async pushSnapshot() {
        pushCalls += Fixture.One;
        return {
          status: SyncStatus.Saved,
          saved: true,
          head: Fixture.SampleHeadUuid,
          message: Fixture.EmptyString,
        };
      },
    };

    await assert.rejects(() => ZetaPlotImporter.run({
      exportPath: missingExportPath,
      sync: true,
      allowedRoots: [tempDir],
      syncService: trackingSync,
      config,
    }));
    await assert.rejects(() => ZetaPlotImporter.run({
      exportPath: invalidExportPath,
      sync: true,
      allowedRoots: [tempDir],
      syncService: trackingSync,
      config,
    }));
    assert.equal(pullCalls, Fixture.Zero);
    assert.equal(pushCalls, Fixture.Zero);
  });

  it('aborts --sync on unconfigured R2, offline pull, or pull conflict BEFORE preflight DB reads or LLM calls', async (testContext) => {
    const tempDir = createTempDir(testContext);
    const exportPath = writeSampleZetaExport(tempDir);
    const config = buildConfig(tempDir);

    const existingStore = new SqliteStore(config.dbPath);
    existingStore.createCampaign({ title: Fixture.CampaignZetaTitle });
    existingStore.close();
    const dbStatsBefore = fs.statSync(config.dbPath);

    let llmCalls = Fixture.Zero;
    const trackingClient = {
      /**
       * @returns {Promise<{content: string}>}
       */
      async complete() {
        llmCalls += Fixture.One;
        return { content: Fixture.FakeLlmReply };
      },
    };

    await assert.rejects(
      () => ZetaPlotImporter.run({
        exportPath,
        sync: true,
        allowedRoots: [tempDir],
        client: trackingClient,
        config: buildConfig(tempDir, { r2: null }),
      }),
      (error) => error.message.includes(Fixture.NotConfiguredFragment),
    );

    const offlineSync = {
      /**
       * @returns {Promise<object>}
       */
      async pullOnStartup() {
        return {
          status: SyncStatus.Offline,
          head: null,
          offline: true,
          conflictBackupPath: null,
          warning: Fixture.OfflineWarningSample,
        };
      },
      /**
       * @returns {Promise<object>}
       */
      async pushSnapshot() {
        return { status: SyncStatus.Saved, saved: true, head: Fixture.SampleHeadUuid, message: Fixture.EmptyString };
      },
    };
    await assert.rejects(
      () => ZetaPlotImporter.run({
        exportPath,
        sync: true,
        allowedRoots: [tempDir],
        client: trackingClient,
        syncService: offlineSync,
        config,
      }),
      (error) => error.message.includes(Fixture.OfflineGuardFragment),
    );

    const conflictPullSync = {
      /**
       * @returns {Promise<object>}
       */
      async pullOnStartup() {
        return {
          status: SyncStatus.ConflictBackedUp,
          head: Fixture.SampleHeadUuid,
          offline: false,
          conflictBackupPath: Fixture.BackupPathSample,
          warning: Fixture.ConflictWarningSample,
        };
      },
      /**
       * @returns {Promise<object>}
       */
      async pushSnapshot() {
        return { status: SyncStatus.Saved, saved: true, head: Fixture.SampleHeadUuid, message: Fixture.EmptyString };
      },
    };
    await assert.rejects(
      () => ZetaPlotImporter.run({
        exportPath,
        sync: true,
        allowedRoots: [tempDir],
        client: trackingClient,
        syncService: conflictPullSync,
        config,
      }),
      (error) => error.message.includes(Fixture.BackupPathSample),
    );

    const dbStatsAfter = fs.statSync(config.dbPath);
    assert.equal(llmCalls, Fixture.Zero);
    assert.equal(dbStatsAfter.mtimeMs, dbStatsBefore.mtimeMs);
    assert.equal(dbStatsAfter.size, dbStatsBefore.size);
  });

  it('closes SqliteStore before post-import push and surfaces push conflict clearly while keeping local import', async (testContext) => {
    const tempDir = createTempDir(testContext);
    const exportPath = writeSampleZetaExport(tempDir);
    const config = buildConfig(tempDir);
    const events = [];

    const originalClose = SqliteStore.prototype.close;
    SqliteStore.prototype.close = function closeSpy() {
      events.push(Fixture.EventNames.StoreClose);
      return originalClose.call(this);
    };
    testContext.after(() => {
      SqliteStore.prototype.close = originalClose;
    });

    const conflictPushSync = {
      /**
       * @returns {Promise<object>}
       */
      async pullOnStartup() {
        events.push(Fixture.EventNames.Pull);
        return {
          status: SyncStatus.Initialized,
          head: null,
          offline: false,
          conflictBackupPath: null,
          warning: null,
        };
      },
      /**
       * @returns {Promise<object>}
       */
      async pushSnapshot() {
        events.push(Fixture.EventNames.Push);
        return {
          status: SyncStatus.Conflict,
          saved: false,
          head: Fixture.SampleHeadUuid,
          message: Fixture.ConflictMessageSample,
        };
      },
      /**
       * @returns {{warning: string}}
       */
      getStatus() {
        return { warning: Fixture.ConflictMessageSample };
      },
    };

    await assert.rejects(
      () => ZetaPlotImporter.run({
        exportPath,
        noParse: true,
        sync: true,
        allowedRoots: [tempDir],
        syncService: conflictPushSync,
        config,
      }),
      (error) => error.message.includes(Fixture.ConflictPullHintFragment),
    );

    const pullIndex = events.indexOf(Fixture.EventNames.Pull);
    const closeBeforePushIndex = events.indexOf(Fixture.EventNames.StoreClose);
    const pushIndex = events.indexOf(Fixture.EventNames.Push);
    assert.equal(pullIndex, Fixture.Zero);
    assert.equal(closeBeforePushIndex > pullIndex, true);
    assert.equal(pushIndex > closeBeforePushIndex, true);

    SqliteStore.prototype.close = originalClose;
    const verifyStore = new SqliteStore(config.dbPath);
    testContext.after(() => {
      verifyStore.close();
    });
    const campaigns = verifyStore.listCampaigns({ limit: Fixture.PageLimit }).items;
    assert.equal(campaigns.length, Fixture.One);
    assert.equal(campaigns[Fixture.Zero].title, Fixture.CampaignZetaTitle);
  });

  it('executes full pull -> import -> push cleanly against real WorldSync with zero subsequent startup conflict', async (testContext) => {
    const tempDir = createTempDir(testContext);
    const dirA = path.join(tempDir, Fixture.DeviceADir);
    const dirB = path.join(tempDir, Fixture.DeviceBDir);
    const dirC = path.join(tempDir, Fixture.DeviceCDir);
    fs.mkdirSync(dirA, { recursive: true });
    fs.mkdirSync(dirB, { recursive: true });
    fs.mkdirSync(dirC, { recursive: true });

    const fakeR2 = createFakeR2();
    const configA = buildConfig(dirA);
    const configB = buildConfig(dirB);
    const configC = buildConfig(dirC);

    await R2CliSync.pull({ config: configA, fetchImpl: fakeR2.fetchImpl });
    const seedStoreA = new SqliteStore(configA.dbPath);
    seedStoreA.createCampaign({ title: Fixture.CampaignAlphaTitle });
    seedStoreA.close();
    const seedPushA = await R2CliSync.push({ config: configA, fetchImpl: fakeR2.fetchImpl });
    assert.equal(seedPushA.status, SyncStatus.Saved);

    const exportPath = writeSampleZetaExport(dirB);
    const importResult = await ZetaPlotImporter.run({
      exportPath,
      noParse: true,
      sync: true,
      allowedRoots: [dirB],
      config: configB,
      fetchImpl: fakeR2.fetchImpl,
    });

    assert.equal(Object.hasOwn(importResult, Fixture.SyncKeyName), true);
    assert.equal(Object.isFrozen(importResult.sync), true);
    assert.equal(importResult.sync.pull.status, SyncStatus.Pulled);
    assert.equal(importResult.sync.pull.head, seedPushA.head);
    assert.equal(importResult.sync.push.status, SyncStatus.Saved);
    assert.equal(importResult.sync.push.pushed, true);
    assert.notEqual(importResult.sync.push.head, seedPushA.head);

    const followUpPullB = await R2CliSync.pull({ config: configB, fetchImpl: fakeR2.fetchImpl });
    assert.equal(followUpPullB.status, SyncStatus.InSync);
    assert.equal(followUpPullB.conflictBackupPath, null);
    assert.equal(followUpPullB.head, importResult.sync.push.head);

    const pullC = await R2CliSync.pull({ config: configC, fetchImpl: fakeR2.fetchImpl });
    assert.equal(pullC.status, SyncStatus.Pulled);
    assert.equal(pullC.conflictBackupPath, null);
    assert.equal(pullC.head, importResult.sync.push.head);

    const storeC = new SqliteStore(configC.dbPath);
    testContext.after(() => {
      storeC.close();
    });
    const titlesC = storeC.listCampaigns({ limit: Fixture.PageLimit }).items.map((item) => item.title).sort();
    assert.deepEqual(titlesC, [Fixture.CampaignAlphaTitle, Fixture.CampaignZetaTitle]);
  });
});
