import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { DatabaseSync } from 'node:sqlite';
import { SqliteStore } from '../src/store/SqliteStore.mjs';
import { AutoSyncScheduler } from '../src/sync/AutoSyncScheduler.mjs';
import { R2Transport } from '../src/sync/R2Transport.mjs';
import { SyncPushReason } from '../src/sync/SyncPushReason.mjs';
import { SyncStatus } from '../src/sync/SyncStatus.mjs';
import { WorldSync } from '../src/sync/WorldSync.mjs';

const SyncTestSuite = Object.freeze({
  ControlKey: '_worlds/v1/control.json',
  SnapshotsPrefix: '_worlds/v1/snapshots/',
  DbFile: 'worlds.sqlite',
  SyncStateFile: 'sync-state.json',
  ConflictsDir: 'conflicts',
  Utf8: 'utf8',
  JsonContentType: 'application/json',
  SqliteContentType: 'application/x-sqlite3',
  SqliteMagic: 'SQLite format 3\0old',
  HttpGet: 'GET',
  HttpPut: 'PUT',
  ListTypeParam: 'list-type=2',
  FailModeNetwork: 'network',
  FailMode503: '503',
  FailMode403: '403',
  InvalidEnumValues: Object.freeze(['invalid_case', 'toString', '__proto__', null]),
  Zero: 0,
  One: 1,
  Two: 2,
  Three: 3,
  Five: 5,
  SnapshotPadLength: 12,
  SnapshotPadChar: '0',
  SnapshotIdPrefix: '00000000-0000-4000-8000-',
  SqliteExt: '.sqlite',
  AbortEvent: 'abort',
  CampaignTitlePrefix: 'Campaign Step ',
  MicrotaskFlushRounds: 12,
  HourMs: 60 * 60 * 1000,
  TwentyFiveHoursMs: 25 * 60 * 60 * 1000,
  OneSecondMs: 1_000,
  DebounceMs: 120_000,
  MaxWaitMs: 600_000,
  RetryDelaysMs: Object.freeze([15_000, 30_000, 60_000]),
  ShutdownTimeoutMs: 5_000,
  ShortTimeoutMs: 250,
  ShortPullTimeoutMs: 80,
  IdlePollIntervalMs: 5,
  MaxIdlePollAttempts: 200,
  PruneIntervalMs: 24 * 60 * 60 * 1000,
  BaseNowMs: Date.UTC(2026, 11, 10, 12, 0, 0),
  InitialPrunedAt: '2026-12-09T12:00:00.000Z',
  RemoteOtherHead: '99999999-9999-4999-8999-999999999999',
  RemoteOtherChange: '88888888-8888-4888-8888-888888888888',
  RemoteOtherEtag: '"etag-other-device-2"',
  OfflineWarningText: 'Offline temporarily',
  ErrorWarningText: 'Permanent failure',
  ConflictWarningText: 'Conflict remains',
  PostParallelTitle: 'Post Parallel Edit',
  LogLevelInfo: 'info',
  LogLevelWarn: 'warn',
  LogLevelError: 'error',
  ScopeStartup: 'sync.startup',
  ScopeShutdown: 'sync.shutdown',
  StringType: 'string',
  Http503Pattern: /HTTP 503/,
  Http403Pattern: /HTTP 403/,
  TimedOutPattern: /timed out/,
  PermanentFailurePattern: /Permanent failure/,
});

const TEST_CREDS = {
  account: 'acc123456',
  accessKey: 'AKIAEXAMPLE123',
  secret: 'super-secret-r2-key-value',
  bucket: 'worlds-test-bucket',
};

/**
 * @param {string} raw
 * @returns {string}
 */
function escapeXml(raw) {
  return raw
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&apos;');
}

/**
 * @param {{clock?: Function, maxListKeys?: number, onBeforeControlPut?: Function, failMode?: string}} options
 * @returns {{bucket: Map<string, {body: Buffer, etag: string, lastModified: number, contentType: string}>, fetchImpl: Function, calls: Array<object>, setFailMode: Function}}
 */
function createMockR2({ clock = () => Date.now(), maxListKeys = 100, onBeforeControlPut = null, failMode = null } = {}) {
  const bucket = new Map();
  const calls = [];
  let etagCounter = 1;
  let currentFailMode = failMode;

  /**
   * @param {string} urlString
   * @param {object} init
   * @returns {Promise<Response>}
   */
  const fetchImpl = async (urlString, init = {}) => {
    const parsedUrl = new URL(urlString);
    const method = init.method ?? 'GET';
    const keyPath = parsedUrl.pathname.replace(/^\/[^/]+\/?/, '');
    const key = decodeURIComponent(keyPath);
    const headers = init.headers ?? {};
    calls.push({ method, key, query: parsedUrl.search, headers });

    if (init.signal?.aborted) {
      throw init.signal.reason instanceof Error ? init.signal.reason : new DOMException('Aborted', 'AbortError');
    }

    if (currentFailMode === 'network') {
      const netErr = new TypeError('fetch failed');
      netErr.cause = Object.assign(new Error('connect ECONNREFUSED'), { code: 'ECONNREFUSED' });
      throw netErr;
    }
    if (currentFailMode === 'hang') {
      await new Promise((resolve, reject) => {
        if (init.signal?.aborted) {
          reject(init.signal.reason ?? new DOMException('Aborted', 'AbortError'));
          return;
        }
        init.signal?.addEventListener('abort', () => {
          reject(init.signal.reason ?? new DOMException('Aborted', 'AbortError'));
        }, { once: true });
      });
    }
    if (currentFailMode === '503') {
      return new Response('Service Unavailable', { status: 503, headers: { date: new Date(clock()).toUTCString() } });
    }
    if (currentFailMode === '403') {
      return new Response('Forbidden', { status: 403, headers: { date: new Date(clock()).toUTCString() } });
    }

    const nowDateHeader = new Date(clock()).toUTCString();

    if (method === 'GET' && key === '' && parsedUrl.searchParams.get('list-type') === '2') {
      const delimiter = parsedUrl.searchParams.get('delimiter');
      const prefix = parsedUrl.searchParams.get('prefix') ?? '';
      const maxKeysParam = Number(parsedUrl.searchParams.get('max-keys') ?? maxListKeys);
      const token = parsedUrl.searchParams.get('continuation-token');

      if (delimiter === '/') {
        const rootFiles = [];
        const commonFolders = new Set();
        for (const entryKey of [...bucket.keys()].sort()) {
          const slashIndex = entryKey.indexOf('/');
          if (slashIndex === -1) {
            rootFiles.push(bucket.get(entryKey) ? { key: entryKey, ...bucket.get(entryKey) } : null);
          } else {
            commonFolders.add(entryKey.slice(0, slashIndex + 1));
          }
        }
        const prefixesXml = [...commonFolders].sort().slice(0, maxKeysParam)
          .map((folder) => `<CommonPrefixes><Prefix>${escapeXml(folder)}</Prefix></CommonPrefixes>`)
          .join('');
        const contentsXml = rootFiles.slice(0, maxKeysParam)
          .map((entry) => `<Contents><Key>${escapeXml(entry.key)}</Key><LastModified>${new Date(entry.lastModified).toISOString()}</LastModified><Size>${entry.body.length}</Size><ETag>${escapeXml(entry.etag)}</ETag></Contents>`)
          .join('');
        const isTruncated = commonFolders.size + rootFiles.length > maxKeysParam;
        const xml = `<?xml version="1.0" encoding="UTF-8"?><ListBucketResult><Name>${TEST_CREDS.bucket}</Name><IsTruncated>${isTruncated}</IsTruncated>${contentsXml}${prefixesXml}</ListBucketResult>`;
        return new Response(xml, { status: 200, headers: { 'content-type': 'application/xml', date: nowDateHeader } });
      }

      const matchingKeys = [...bucket.keys()].filter((entryKey) => entryKey.startsWith(prefix)).sort();
      const offset = token ? Number.parseInt(token, 10) : 0;
      const slice = matchingKeys.slice(offset, offset + maxKeysParam);
      const isTruncated = offset + maxKeysParam < matchingKeys.length;
      const nextToken = isTruncated ? String(offset + maxKeysParam) : null;
      const contentsXml = slice.map((entryKey) => {
        const obj = bucket.get(entryKey);
        return `<Contents><Key>${escapeXml(entryKey)}</Key><LastModified>${new Date(obj.lastModified).toISOString()}</LastModified><Size>${obj.body.length}</Size><ETag>${escapeXml(obj.etag)}</ETag></Contents>`;
      }).join('');
      const tokenXml = nextToken ? `<NextContinuationToken>${escapeXml(nextToken)}</NextContinuationToken>` : '';
      const xml = `<?xml version="1.0" encoding="UTF-8"?><ListBucketResult><Name>${TEST_CREDS.bucket}</Name><Prefix>${escapeXml(prefix)}</Prefix><IsTruncated>${isTruncated}</IsTruncated>${tokenXml}${contentsXml}</ListBucketResult>`;
      return new Response(xml, { status: 200, headers: { 'content-type': 'application/xml', date: nowDateHeader } });
    }

    if (method === 'GET') {
      const existing = bucket.get(key);
      if (!existing) {
        return new Response('', { status: 404, headers: { date: nowDateHeader } });
      }
      return new Response(existing.body, {
        status: 200,
        headers: {
          etag: existing.etag,
          'last-modified': new Date(existing.lastModified).toUTCString(),
          'content-length': String(existing.body.length),
          'content-type': existing.contentType,
          date: nowDateHeader,
        },
      });
    }

    if (method === 'PUT') {
      if (key.endsWith('/control.json') && typeof onBeforeControlPut === 'function') {
        await onBeforeControlPut({ bucket, clock });
      }
      const existing = bucket.get(key);
      const ifMatch = headers['if-match'];
      const ifNoneMatch = headers['if-none-match'];
      if (ifNoneMatch === '*' && existing !== undefined) {
        return new Response('', { status: 412, headers: { date: nowDateHeader } });
      }
      if (ifMatch !== undefined && (!existing || existing.etag !== ifMatch)) {
        return new Response('', { status: 412, headers: { date: nowDateHeader } });
      }
      const buffer = Buffer.isBuffer(init.body) ? Buffer.from(init.body) : Buffer.from(String(init.body ?? ''), 'utf8');
      etagCounter += 1;
      const newEtag = `"etag-${etagCounter}"`;
      bucket.set(key, {
        body: buffer,
        etag: newEtag,
        lastModified: clock(),
        contentType: headers['content-type'] ?? 'application/octet-stream',
      });
      return new Response('', {
        status: 200,
        headers: { etag: newEtag, date: nowDateHeader },
      });
    }

    if (method === 'DELETE') {
      const existed = bucket.delete(key);
      return new Response(null, { status: existed ? 204 : 404, headers: { date: nowDateHeader } });
    }

    return new Response('', { status: 405, headers: { date: nowDateHeader } });
  };

  return {
    bucket,
    fetchImpl,
    calls,
    setFailMode(nextMode) {
      currentFailMode = nextMode;
    },
  };
}

/**
 * @param {import('node:test').TestContext} testContext
 * @returns {string}
 */
function makeTempDir(testContext) {
  const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'worlds-sync-test-'));
  testContext.after(() => {
    fs.rmSync(tempDir, { recursive: true, force: true });
  });
  return tempDir;
}

test('R2Transport rejects malformed credentials and invalid XML/continuation loops', async () => {
  assert.throws(() => new R2Transport(null), /credentials object/);
  assert.throws(() => new R2Transport({ ...TEST_CREDS, secret: 'bad secret' }), /without whitespace/);
  assert.throws(() => new R2Transport({ ...TEST_CREDS, bucket: 'Bad_Bucket' }), /valid bucket name/);
  assert.throws(() => new R2Transport(TEST_CREDS, { fetchImpl: 'not-a-fn' }), /fetchImpl/);

  const badXmlTransport = new R2Transport(TEST_CREDS, {
    fetchImpl: async () => new Response('<ListBucketResult><IsTruncated>false</IsTruncated><Contents><Key>bad&entity;.txt</Key><LastModified>2026-11-24T00:00:00Z</LastModified></Contents></ListBucketResult>', {
      status: 200,
      headers: { date: new Date().toUTCString() },
    }),
  });
  await assert.rejects(() => badXmlTransport.listObjects({ prefix: '_worlds/v1/' }), /malformed XML/);

  let pageCalls = 0;
  const loopTransport = new R2Transport(TEST_CREDS, {
    fetchImpl: async () => {
      pageCalls += 1;
      return new Response(
        '<?xml version="1.0"?><ListBucketResult><IsTruncated>true</IsTruncated><NextContinuationToken>same-tok</NextContinuationToken><Contents><Key>_worlds/v1/snapshots/a.sqlite</Key><LastModified>2026-11-24T00:00:00Z</LastModified></Contents></ListBucketResult>',
        { status: 200, headers: { date: new Date().toUTCString() } },
      );
    },
  });
  await assert.rejects(() => loopTransport.listObjects({ prefix: '_worlds/v1/' }), /repeated continuation token/);
  assert.equal(pageCalls, 2);
});

test('R2Transport signs SigV4 headers and cleans up AbortSignal listeners', async () => {
  const mockR2 = createMockR2();
  const transport = new R2Transport(TEST_CREDS, { fetchImpl: mockR2.fetchImpl });
  const controller = new AbortController();

  const origAdd = controller.signal.addEventListener.bind(controller.signal);
  const origRemove = controller.signal.removeEventListener.bind(controller.signal);
  let activeListeners = 0;
  controller.signal.addEventListener = (type, listener, options) => {
    activeListeners += 1;
    return origAdd(type, listener, options);
  };
  controller.signal.removeEventListener = (type, listener, options) => {
    activeListeners = Math.max(0, activeListeners - 1);
    return origRemove(type, listener, options);
  };

  await transport.putObject('_worlds/v1/control.json', JSON.stringify({ hello: 'world' }), {
    contentType: 'application/json',
    ifNoneMatch: '*',
    signal: controller.signal,
  });
  assert.equal(activeListeners, 0);
  const putHeaders = mockR2.calls[0].headers;
  assert.match(putHeaders.authorization, /^AWS4-HMAC-SHA256 Credential=AKIAEXAMPLE123\/\d{8}\/auto\/s3\/aws4_request, SignedHeaders=.*;x-amz-date, Signature=[0-9a-f]{64}$/);
  assert.equal(putHeaders['if-none-match'], '*');

  const fetched = await transport.getObject('_worlds/v1/control.json', { signal: controller.signal });
  assert.equal(fetched.exists, true);
  assert.equal(activeListeners, 0);
});

test('WorldSync detects bucket swap via bucketToken, bucket name, and wiped control mismatch', async (testContext) => {
  const workDir = makeTempDir(testContext);
  const dbPath = path.join(workDir, 'worlds.sqlite');
  const syncStatePath = path.join(workDir, 'sync-state.json');
  const conflictsDir = path.join(workDir, 'conflicts');

  const bucketA = createMockR2();
  const syncA = new WorldSync({
    transport: new R2Transport(TEST_CREDS, { fetchImpl: bucketA.fetchImpl }),
    bucket: TEST_CREDS.bucket,
  });
  await syncA.pullOnStartup({ dbPath, syncStatePath, conflictsDir });
  const storeA = new SqliteStore(dbPath);
  try {
    storeA.createCampaign({ title: 'Campaign Alpha' });
    await syncA.pushSnapshot({ store: storeA, syncStatePath });
  } finally {
    storeA.close();
  }

  const bucketB = createMockR2();
  const syncOnEmptyB = new WorldSync({
    transport: new R2Transport(TEST_CREDS, { fetchImpl: bucketB.fetchImpl }),
    bucket: TEST_CREDS.bucket,
  });
  await assert.rejects(
    () => syncOnEmptyB.pullOnStartup({ dbPath, syncStatePath, conflictsDir }),
    /bucket swap or wipe detected/,
  );

  bucketB.bucket.set('_worlds/v1/control.json', {
    body: Buffer.from(JSON.stringify({
      version: 1,
      bucketToken: 'different-bucket-token-999',
      change: '11111111-1111-4111-8111-111111111111',
      head: null,
      updatedAt: new Date().toISOString(),
    })),
    etag: '"b1"',
    lastModified: Date.now(),
    contentType: 'application/json',
  });
  await assert.rejects(
    () => syncOnEmptyB.pullOnStartup({ dbPath, syncStatePath, conflictsDir }),
    /bucket swap detected/,
  );

  const differentNameSync = new WorldSync({
    transport: new R2Transport({ ...TEST_CREDS, bucket: 'other-bucket' }, { fetchImpl: bucketA.fetchImpl }),
    bucket: 'other-bucket',
  });
  await assert.rejects(
    () => differentNameSync.pullOnStartup({ dbPath, syncStatePath, conflictsDir }),
    /belongs to "worlds-test-bucket"/,
  );
});

test('WorldSync syncs between two devices, handles WAL conflict backup & cleanup, and clears sidecars', async (testContext) => {
  const workDir = makeTempDir(testContext);
  const sharedR2 = createMockR2();

  const dev1Db = path.join(workDir, 'dev1', 'worlds.sqlite');
  const dev1State = path.join(workDir, 'dev1', 'sync-state.json');
  const dev1Conflicts = path.join(workDir, 'dev1', 'conflicts');
  const sync1 = new WorldSync({
    transport: new R2Transport(TEST_CREDS, { fetchImpl: sharedR2.fetchImpl }),
    bucket: TEST_CREDS.bucket,
  });

  const initStatus = await sync1.pullOnStartup({ dbPath: dev1Db, syncStatePath: dev1State, conflictsDir: dev1Conflicts });
  assert.equal(initStatus.status, 'initialized');

  const store1 = new SqliteStore(dev1Db);
  const campaign1 = store1.createCampaign({ title: 'First Realm', premise: 'Floating docks' });
  store1.createCharacter(campaign1.id, { slug: 'mara', name: 'Mara' });
  await sync1.pushSnapshot({ store: store1, syncStatePath: dev1State });
  store1.close();

  const dev2Db = path.join(workDir, 'dev2', 'worlds.sqlite');
  const dev2State = path.join(workDir, 'dev2', 'sync-state.json');
  const dev2Conflicts = path.join(workDir, 'dev2', 'conflicts');
  const sync2 = new WorldSync({
    transport: new R2Transport(TEST_CREDS, { fetchImpl: sharedR2.fetchImpl }),
    bucket: TEST_CREDS.bucket,
  });
  const pullDev2 = await sync2.pullOnStartup({ dbPath: dev2Db, syncStatePath: dev2State, conflictsDir: dev2Conflicts });
  assert.equal(pullDev2.status, 'pulled');

  const store2 = new SqliteStore(dev2Db);
  assert.equal(store2.listCampaigns().items[0].title, 'First Realm');
  store2.createCampaign({ title: 'Remote Realm Update' });
  await sync2.pushSnapshot({ store: store2, syncStatePath: dev2State });
  store2.close();

  const dev1Reopen = new SqliteStore(dev1Db);
  dev1Reopen.createCampaign({ title: 'Device1 Offline Exclusive' });
  dev1Reopen.createCampaign({ title: 'Device1 Offline Second' });
  dev1Reopen.close();

  const holdWalConn = new DatabaseSync(dev1Db);
  holdWalConn.exec('PRAGMA wal_autocheckpoint = 0;');
  holdWalConn.exec("UPDATE campaigns SET premise = 'WAL Uncheckpointed Premise' WHERE title = 'Device1 Offline Second';");
  assert.equal(fs.existsSync(`${dev1Db}-wal`), true);
  holdWalConn.close();

  const conflictStatus = await sync1.pullOnStartup({ dbPath: dev1Db, syncStatePath: dev1State, conflictsDir: dev1Conflicts });
  assert.equal(conflictStatus.status, 'conflict_backed_up');
  assert.ok(conflictStatus.conflictBackupPath);
  assert.equal(fs.existsSync(conflictStatus.conflictBackupPath), true);
  assert.equal(fs.existsSync(`${dev1Db}-wal`), false);
  assert.equal(fs.existsSync(`${dev1Db}-shm`), false);

  const backupStore = new SqliteStore(conflictStatus.conflictBackupPath);
  try {
    const backupCampaigns = backupStore.listCampaigns().items;
    const backupTitles = backupCampaigns.map((item) => item.title);
    assert.ok(backupTitles.includes('Device1 Offline Second'));
    const walSecond = backupCampaigns.find((item) => item.title === 'Device1 Offline Second');
    assert.equal(walSecond.premise, 'WAL Uncheckpointed Premise');
  } finally {
    backupStore.close();
  }

  const updatedStore1 = new SqliteStore(dev1Db);
  try {
    const liveTitles = updatedStore1.listCampaigns().items.map((item) => item.title);
    assert.ok(liveTitles.includes('Remote Realm Update'));
    assert.equal(liveTitles.includes('Device1 Offline Second'), false);
  } finally {
    updatedStore1.close();
  }
});

test('WorldSync recovers cleanly from pendingHead crash after R2 commit', async (testContext) => {
  const workDir = makeTempDir(testContext);
  const dbPath = path.join(workDir, 'worlds.sqlite');
  const syncStatePath = path.join(workDir, 'sync-state.json');
  const conflictsDir = path.join(workDir, 'conflicts');

  const mockR2 = createMockR2();
  const sync = new WorldSync({
    transport: new R2Transport(TEST_CREDS, { fetchImpl: mockR2.fetchImpl }),
    bucket: TEST_CREDS.bucket,
  });
  await sync.pullOnStartup({ dbPath, syncStatePath, conflictsDir });

  const store = new SqliteStore(dbPath);
  store.createCampaign({ title: 'Crash Recovery World' });
  const pushResult = await sync.pushSnapshot({ store, syncStatePath });
  const seqAfterPush = store.getLocalChangeSeq();
  store.close();

  const committedState = JSON.parse(fs.readFileSync(syncStatePath, 'utf8'));
  const previousFakeHead = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
  fs.writeFileSync(syncStatePath, JSON.stringify({
    ...committedState,
    head: previousFakeHead,
    syncedChangeSeq: 0,
    pendingHead: pushResult.head,
    pendingSeq: seqAfterPush,
  }));

  const recoverySync = new WorldSync({
    transport: new R2Transport(TEST_CREDS, { fetchImpl: mockR2.fetchImpl }),
    bucket: TEST_CREDS.bucket,
  });
  const recoveryStatus = await recoverySync.pullOnStartup({ dbPath, syncStatePath, conflictsDir });
  assert.equal(recoveryStatus.status, 'recovered');
  assert.equal(recoveryStatus.head, pushResult.head);

  const repairedState = JSON.parse(fs.readFileSync(syncStatePath, 'utf8'));
  assert.equal(repairedState.head, pushResult.head);
  assert.equal(repairedState.pendingHead, null);
  assert.equal(repairedState.pendingSeq, null);
  assert.equal(repairedState.syncedChangeSeq, seqAfterPush);
  assert.equal(fs.existsSync(conflictsDir), false);
});

test('WorldSync refuses 412 concurrent modification conflict and cleans orphan snapshot + serializes concurrent pushes', async (testContext) => {
  const workDir = makeTempDir(testContext);
  const dbPath = path.join(workDir, 'worlds.sqlite');
  const syncStatePath = path.join(workDir, 'sync-state.json');
  const conflictsDir = path.join(workDir, 'conflicts');

  let injectConcurrentRace = false;
  const mockR2 = createMockR2({
    onBeforeControlPut: async ({ bucket }) => {
      if (injectConcurrentRace) {
        injectConcurrentRace = false;
        const current = JSON.parse(bucket.get('_worlds/v1/control.json').body.toString('utf8'));
        bucket.set('_worlds/v1/control.json', {
          body: Buffer.from(JSON.stringify({
            ...current,
            head: '99999999-9999-4999-8999-999999999999',
            change: '88888888-8888-4888-8888-888888888888',
          })),
          etag: '"etag-other-device"',
          lastModified: Date.now(),
          contentType: 'application/json',
        });
      }
    },
  });

  const sync = new WorldSync({
    transport: new R2Transport(TEST_CREDS, { fetchImpl: mockR2.fetchImpl }),
    bucket: TEST_CREDS.bucket,
  });
  await sync.pullOnStartup({ dbPath, syncStatePath, conflictsDir });

  const store = new SqliteStore(dbPath);
  try {
    store.createCampaign({ title: 'Base' });
    const firstSave = await sync.pushSnapshot({ store, syncStatePath });
    assert.equal(firstSave.status, 'saved');

    injectConcurrentRace = true;
    store.createCampaign({ title: 'Raced Edit' });
    const snapshotKeysBefore = [...mockR2.bucket.keys()].filter((key) => key.startsWith('_worlds/v1/snapshots/'));
    const conflictResult = await sync.pushSnapshot({ store, syncStatePath });
    assert.equal(conflictResult.status, 'conflict');
    assert.equal(conflictResult.saved, false);

    const snapshotKeysAfter = [...mockR2.bucket.keys()].filter((key) => key.startsWith('_worlds/v1/snapshots/'));
    assert.deepEqual(snapshotKeysAfter, snapshotKeysBefore);
    const savedState = JSON.parse(fs.readFileSync(syncStatePath, 'utf8'));
    assert.equal(savedState.head, firstSave.head);
    assert.equal(savedState.pendingHead, null);

    mockR2.bucket.set('_worlds/v1/control.json', {
      body: Buffer.from(JSON.stringify({
        version: 1,
        bucketToken: savedState.bucketToken,
        change: '77777777-7777-4777-8777-777777777777',
        head: firstSave.head,
        updatedAt: new Date().toISOString(),
      })),
      etag: '"etag-reset"',
      lastModified: Date.now(),
      contentType: 'application/json',
    });

    const [parallelOne, parallelTwo] = await Promise.all([
      sync.pushSnapshot({ store, syncStatePath }),
      sync.pushSnapshot({ store, syncStatePath }),
    ]);
    assert.equal(parallelOne.status, SyncStatus.Saved);
    assert.equal(parallelOne.saved, true);
    assert.equal(parallelTwo.status, SyncStatus.Unchanged);
    assert.equal(parallelTwo.saved, false);
    assert.equal(parallelTwo.head, parallelOne.head);

    store.createCampaign({ title: SyncTestSuite.PostParallelTitle });
    const postParallel = await sync.pushSnapshot({ store, syncStatePath });
    assert.equal(postParallel.status, SyncStatus.Saved);
    assert.equal(postParallel.saved, true);
    assert.notEqual(postParallel.head, parallelOne.head);
  } finally {
    store.close();
  }
});

test('WorldSync paginated IsTruncated pruning removes snapshots beyond newest 30 and older than 24h while keeping control.head', async (testContext) => {
  const workDir = makeTempDir(testContext);
  const dbPath = path.join(workDir, 'worlds.sqlite');
  const syncStatePath = path.join(workDir, 'sync-state.json');
  const conflictsDir = path.join(workDir, 'conflicts');

  const nowMs = Date.UTC(2026, 10, 24, 18, 0, 0);
  const mockR2 = createMockR2({
    clock: () => nowMs,
    maxListKeys: 12,
  });

  const sync = new WorldSync({
    transport: new R2Transport(TEST_CREDS, { fetchImpl: mockR2.fetchImpl }),
    bucket: TEST_CREDS.bucket,
    clock: () => nowMs,
  });
  await sync.pullOnStartup({ dbPath, syncStatePath, conflictsDir });

  for (let index = 0; index < 36; index += 1) {
    const isRecent = index < 4;
    const ageHours = isRecent ? index + 1 : 30 + index;
    const key = `_worlds/v1/snapshots/00000000-0000-4000-8000-${String(index).padStart(12, '0')}.sqlite`;
    mockR2.bucket.set(key, {
      body: Buffer.from('SQLite format 3\0old'),
      etag: `"snap-${index}"`,
      lastModified: nowMs - ageHours * 60 * 60 * 1000,
      contentType: 'application/x-sqlite3',
    });
  }

  const store = new SqliteStore(dbPath);
  try {
    store.createCampaign({ title: 'Prune Test' });
    const pushResult = await sync.pushSnapshot({ store, syncStatePath });
    assert.equal(pushResult.status, 'saved');
    assert.match(pushResult.message, /^Saved snapshot /);
    assert.equal(pushResult.prunedCount, 7);

    const remainingSnapshots = [...mockR2.bucket.keys()].filter((key) => key.startsWith('_worlds/v1/snapshots/'));
    assert.equal(remainingSnapshots.length, 30);
    assert.equal(remainingSnapshots.includes(`_worlds/v1/snapshots/${pushResult.head}.sqlite`), true);

    const skewedMockR2 = createMockR2({
      clock: () => nowMs,
      onBeforeControlPut: async ({ bucket }) => {
        for (const [entryKey, entryVal] of bucket.entries()) {
          if (entryKey.startsWith('_worlds/v1/snapshots/') && !entryKey.includes('11111111-1111-4111-8111-')) {
            entryVal.lastModified = nowMs - 48 * 60 * 60 * 1000;
          }
        }
      },
    });
    const skewedSync = new WorldSync({
      transport: new R2Transport(TEST_CREDS, { fetchImpl: skewedMockR2.fetchImpl }),
      bucket: TEST_CREDS.bucket,
      maxSnapshots: 1,
      maxAgeMs: 1000,
      clock: () => nowMs,
    });
    const skewedState = path.join(workDir, 'skewed-sync.json');
    const skewedConflicts = path.join(workDir, 'skewed-conflicts');
    const skewedDb = path.join(workDir, 'skewed.sqlite');
    await skewedSync.pullOnStartup({ dbPath: skewedDb, syncStatePath: skewedState, conflictsDir: skewedConflicts });
    for (let idx = 0; idx < 3; idx += 1) {
      skewedMockR2.bucket.set(`_worlds/v1/snapshots/11111111-1111-4111-8111-${String(idx).padStart(12, '0')}.sqlite`, {
        body: Buffer.from('SQLite format 3\0newer-old'),
        etag: `"n-${idx}"`,
        lastModified: nowMs - 5_000 - idx * 1000,
        contentType: 'application/x-sqlite3',
      });
    }
    const skewedStore = new SqliteStore(skewedDb);
    try {
      skewedStore.createCampaign({ title: 'Preserve Control Head' });
      const preservedPush = await skewedSync.pushSnapshot({ store: skewedStore, syncStatePath: skewedState });
      assert.equal(preservedPush.prunedCount, 2);
      assert.equal(skewedMockR2.bucket.has(`_worlds/v1/snapshots/${preservedPush.head}.sqlite`), true);
      const remainingSkewed = [...skewedMockR2.bucket.keys()].filter((entryKey) => entryKey.startsWith('_worlds/v1/snapshots/'));
      assert.equal(remainingSkewed.length, 2);
    } finally {
      skewedStore.close();
    }
  } finally {
    store.close();
  }
});

test('WorldSync handles offline/timeout fallback when local DB exists and fails loudly when missing or auth errors', async (testContext) => {
  const workDir = makeTempDir(testContext);
  const dbPath = path.join(workDir, 'worlds.sqlite');
  const syncStatePath = path.join(workDir, 'sync-state.json');
  const conflictsDir = path.join(workDir, 'conflicts');

  const mockR2 = createMockR2({ failMode: 'network' });
  const sync = new WorldSync({
    transport: new R2Transport(TEST_CREDS, { fetchImpl: mockR2.fetchImpl }),
    bucket: TEST_CREDS.bucket,
    pullTimeoutMs: 80,
  });

  await assert.rejects(
    () => sync.pullOnStartup({ dbPath, syncStatePath, conflictsDir }),
    /no local database exists/,
  );

  const localStore = new SqliteStore(dbPath);
  localStore.createCampaign({ title: 'Offline Local' });
  localStore.close();

  const offlineStatus = await sync.pullOnStartup({ dbPath, syncStatePath, conflictsDir });
  assert.equal(offlineStatus.status, 'offline');
  assert.equal(offlineStatus.offline, true);
  assert.match(offlineStatus.warning, /continuing in local mode/);

  mockR2.setFailMode('hang');
  const timeoutStatus = await sync.pullOnStartup({ dbPath, syncStatePath, conflictsDir });
  assert.equal(timeoutStatus.status, 'offline');
  assert.equal(timeoutStatus.offline, true);

  mockR2.setFailMode('403');
  await assert.rejects(
    () => sync.pullOnStartup({ dbPath, syncStatePath, conflictsDir }),
    /HTTP 403/,
  );

  mockR2.setFailMode(null);
  mockR2.bucket.set('_worlds/v1/control.json', {
    body: Buffer.from(JSON.stringify({
      version: 1,
      bucketToken: 'tok-corrupt',
      change: '11111111-1111-4111-8111-111111111111',
      head: '22222222-2222-4222-8222-222222222222',
      updatedAt: new Date().toISOString(),
    })),
    etag: '"c-bad"',
    lastModified: Date.now(),
    contentType: 'application/json',
  });
  mockR2.bucket.set('_worlds/v1/snapshots/22222222-2222-4222-8222-222222222222.sqlite', {
    body: Buffer.from('NOT A SQLITE DATABASE AT ALL'),
    etag: '"s-bad"',
    lastModified: Date.now(),
    contentType: 'application/x-sqlite3',
  });

  await assert.rejects(
    () => sync.pullOnStartup({ dbPath, syncStatePath, conflictsDir }),
    /not a valid SQLite database/,
  );
  const untouchedStore = new SqliteStore(dbPath);
  try {
    assert.equal(untouchedStore.listCampaigns().items[0].title, 'Offline Local');
  } finally {
    untouchedStore.close();
  }
});

/**
 * @param {number} initialNowMs
 * @returns {{clock: () => number, setTimer: (callback: () => void, delayMs: number) => object, clearTimer: (handle: object) => void, advanceBy: (deltaMs: number) => Promise<void>, getActiveCount: () => number, getScheduledDelays: () => Array<number>, allUnreffed: () => boolean}}
 */
function createFakeTimerHarness(initialNowMs) {
  let nowMs = initialNowMs;
  let nextTimerId = SyncTestSuite.One;
  const activeTimers = new Map();
  const scheduledDelays = [];
  let sawNonUnreffed = false;

  /**
   * @returns {Promise<void>}
   */
  const flushMicrotasks = async () => {
    for (let round = SyncTestSuite.Zero; round < SyncTestSuite.MicrotaskFlushRounds; round += SyncTestSuite.One) {
      await Promise.resolve();
    }
  };

  return {
    clock() {
      return nowMs;
    },
    setTimer(callback, delayMs) {
      const timerId = nextTimerId;
      nextTimerId += SyncTestSuite.One;
      const handle = {
        id: timerId,
        callback,
        fireAtMs: nowMs + delayMs,
        unreffed: false,
        unref() {
          this.unreffed = true;
          return this;
        },
      };
      scheduledDelays.push(delayMs);
      activeTimers.set(timerId, handle);
      return handle;
    },
    clearTimer(handle) {
      if (handle && activeTimers.has(handle.id)) {
        if (!handle.unreffed) {
          sawNonUnreffed = true;
        }
        activeTimers.delete(handle.id);
      }
    },
    async advanceBy(deltaMs) {
      const targetMs = nowMs + deltaMs;
      while (true) {
        const dueEntries = [...activeTimers.values()]
          .filter((entry) => entry.fireAtMs <= targetMs)
          .sort((first, second) => first.fireAtMs - second.fireAtMs || first.id - second.id);
        if (dueEntries.length === SyncTestSuite.Zero) {
          break;
        }
        const nextTimer = dueEntries[SyncTestSuite.Zero];
        if (!nextTimer.unreffed) {
          sawNonUnreffed = true;
        }
        activeTimers.delete(nextTimer.id);
        nowMs = nextTimer.fireAtMs;
        nextTimer.callback();
        await flushMicrotasks();
      }
      nowMs = targetMs;
      await flushMicrotasks();
    },
    getActiveCount() {
      return activeTimers.size;
    },
    getScheduledDelays() {
      return [...scheduledDelays];
    },
    allUnreffed() {
      for (const handle of activeTimers.values()) {
        if (!handle.unreffed) {
          return false;
        }
      }
      return !sawNonUnreffed;
    },
  };
}

/**
 * @returns {{entries: Array<{level: string, scope: string, fields: object, error: unknown}>, info: (scope: string, fields?: object, error?: unknown) => void, warn: (scope: string, fields?: object, error?: unknown) => void, error: (scope: string, fields?: object, error?: unknown) => void}}
 */
function createMockServerLog() {
  const entries = [];
  return {
    entries,
    info(scope, fields = {}, error = null) {
      entries.push({ level: SyncTestSuite.LogLevelInfo, scope, fields, error });
    },
    warn(scope, fields = {}, error = null) {
      entries.push({ level: SyncTestSuite.LogLevelWarn, scope, fields, error });
    },
    error(scope, fields = {}, error = null) {
      entries.push({ level: SyncTestSuite.LogLevelError, scope, fields, error });
    },
  };
}

/**
 * @param {string} filePath
 * @returns {object}
 * @throws {Error}
 */
function readJsonFileSync(filePath) {
  return JSON.parse(fs.readFileSync(filePath, SyncTestSuite.Utf8));
}

/**
 * @param {AutoSyncScheduler} scheduler
 * @returns {Promise<void>}
 * @throws {Error}
 */
async function waitForSchedulerIdle(scheduler) {
  for (let attempt = SyncTestSuite.Zero; attempt < SyncTestSuite.MaxIdlePollAttempts; attempt += SyncTestSuite.One) {
    if (!scheduler.getStatus().saving) {
      return;
    }
    await new Promise((resolve) => setTimeout(resolve, SyncTestSuite.IdlePollIntervalMs));
  }
  throw new Error(SyncTestSuite.ErrorWarningText);
}

test('SyncPushReason and SyncStatus freeze values, label every case, and reject unknown values', () => {
  for (const enumDef of [SyncPushReason, SyncStatus]) {
    assert.equal(Object.isFrozen(enumDef), true);
    assert.equal(Object.isFrozen(enumDef.AllValues), true);
    for (const enumValue of enumDef.AllValues) {
      const labelText = enumDef.label(enumValue);
      assert.equal(typeof labelText, SyncTestSuite.StringType);
      assert.ok(labelText.length > SyncTestSuite.Zero);
    }
    for (const invalidValue of SyncTestSuite.InvalidEnumValues) {
      assert.throws(() => enumDef.label(invalidValue), RangeError);
    }
  }
});

test('WorldSync pushSnapshot skips no-op auto/startup/shutdown with 0 R2 calls and checks conflict on manual no-op', async (testContext) => {
  const workDir = makeTempDir(testContext);
  const dbPath = path.join(workDir, SyncTestSuite.DbFile);
  const syncStatePath = path.join(workDir, SyncTestSuite.SyncStateFile);
  const conflictsDir = path.join(workDir, SyncTestSuite.ConflictsDir);

  const mockR2 = createMockR2({ clock: () => SyncTestSuite.BaseNowMs });
  const sync = new WorldSync({
    transport: new R2Transport(TEST_CREDS, { fetchImpl: mockR2.fetchImpl }),
    bucket: TEST_CREDS.bucket,
    clock: () => SyncTestSuite.BaseNowMs,
  });
  await sync.pullOnStartup({ dbPath, syncStatePath, conflictsDir });

  const store = new SqliteStore(dbPath);
  try {
    store.createCampaign({ title: `${SyncTestSuite.CampaignTitlePrefix}${SyncTestSuite.One}` });
    const firstPush = await sync.pushSnapshot({ store, syncStatePath, reason: SyncPushReason.Manual });
    assert.equal(firstPush.status, SyncStatus.Saved);
    assert.equal(firstPush.saved, true);

    for (const backgroundReason of [SyncPushReason.Auto, SyncPushReason.Startup, SyncPushReason.Shutdown]) {
      const callsBefore = mockR2.calls.length;
      const skipResult = await sync.pushSnapshot({ store, syncStatePath, reason: backgroundReason });
      assert.equal(skipResult.status, SyncStatus.Unchanged);
      assert.equal(skipResult.saved, false);
      assert.equal(skipResult.head, firstPush.head);
      assert.equal(mockR2.calls.length, callsBefore);
    }

    sync.markOffline(SyncTestSuite.OfflineWarningText);
    const offlineNoOp = await sync.pushSnapshot({ store, syncStatePath, reason: SyncPushReason.Auto });
    assert.equal(offlineNoOp.status, SyncStatus.Unchanged);
    assert.equal(sync.getStatus({ localChangeSeq: store.getLocalChangeSeq() }).status, SyncStatus.Offline);

    const callsBeforeManual = mockR2.calls.length;
    const manualNoOp = await sync.pushSnapshot({ store, syncStatePath, reason: SyncPushReason.Manual });
    assert.equal(manualNoOp.status, SyncStatus.Unchanged);
    assert.equal(manualNoOp.saved, false);
    assert.equal(manualNoOp.head, firstPush.head);
    const manualCalls = mockR2.calls.slice(callsBeforeManual);
    assert.equal(manualCalls.length, SyncTestSuite.One);
    assert.equal(manualCalls[SyncTestSuite.Zero].method, SyncTestSuite.HttpGet);
    assert.equal(manualCalls[SyncTestSuite.Zero].key, SyncTestSuite.ControlKey);
    assert.equal(sync.getStatus({ localChangeSeq: store.getLocalChangeSeq() }).status, SyncStatus.InSync);

    const currentControl = JSON.parse(mockR2.bucket.get(SyncTestSuite.ControlKey).body.toString(SyncTestSuite.Utf8));
    mockR2.bucket.set(SyncTestSuite.ControlKey, {
      body: Buffer.from(JSON.stringify({
        ...currentControl,
        head: SyncTestSuite.RemoteOtherHead,
        change: SyncTestSuite.RemoteOtherChange,
      })),
      etag: SyncTestSuite.RemoteOtherEtag,
      lastModified: SyncTestSuite.BaseNowMs,
      contentType: SyncTestSuite.JsonContentType,
    });

    const manualConflict = await sync.pushSnapshot({ store, syncStatePath, reason: SyncPushReason.Manual });
    assert.equal(manualConflict.status, SyncStatus.Conflict);
    assert.equal(manualConflict.saved, false);
    assert.equal(manualConflict.head, SyncTestSuite.RemoteOtherHead);

    const callsBeforeConflictAuto = mockR2.calls.length;
    const conflictAutoSkip = await sync.pushSnapshot({ store, syncStatePath, reason: SyncPushReason.Auto });
    assert.equal(conflictAutoSkip.status, SyncStatus.Conflict);
    assert.equal(mockR2.calls.length, callsBeforeConflictAuto);

    sync.markOffline(SyncTestSuite.ConflictWarningText);
    assert.equal(sync.getStatus({ localChangeSeq: store.getLocalChangeSeq() }).status, SyncStatus.Conflict);
    sync.markError(SyncTestSuite.ErrorWarningText);
    assert.equal(sync.getStatus({ localChangeSeq: store.getLocalChangeSeq() }).status, SyncStatus.Conflict);
  } finally {
    store.close();
  }
});

test('WorldSync recovers pendingHead inside pushSnapshot after offline boot without duplicate snapshot upload', async (testContext) => {
  const workDir = makeTempDir(testContext);
  const dbPath = path.join(workDir, SyncTestSuite.DbFile);
  const syncStatePath = path.join(workDir, SyncTestSuite.SyncStateFile);
  const conflictsDir = path.join(workDir, SyncTestSuite.ConflictsDir);

  const mockR2 = createMockR2({ clock: () => SyncTestSuite.BaseNowMs });
  const initialSync = new WorldSync({
    transport: new R2Transport(TEST_CREDS, { fetchImpl: mockR2.fetchImpl }),
    bucket: TEST_CREDS.bucket,
    clock: () => SyncTestSuite.BaseNowMs,
  });
  await initialSync.pullOnStartup({ dbPath, syncStatePath, conflictsDir });

  const store = new SqliteStore(dbPath);
  let committedPush;
  let seqAtPush;
  try {
    store.createCampaign({ title: `${SyncTestSuite.CampaignTitlePrefix}${SyncTestSuite.One}` });
    committedPush = await initialSync.pushSnapshot({ store, syncStatePath });
    seqAtPush = store.getLocalChangeSeq();
  } finally {
    store.close();
  }

  const savedState = readJsonFileSync(syncStatePath);
  fs.writeFileSync(syncStatePath, JSON.stringify({
    ...savedState,
    head: null,
    syncedChangeSeq: SyncTestSuite.Zero,
    pendingHead: committedPush.head,
    pendingSeq: seqAtPush,
    lastPrunedAt: SyncTestSuite.InitialPrunedAt,
  }));

  mockR2.setFailMode(SyncTestSuite.FailModeNetwork);
  const offlineSync = new WorldSync({
    transport: new R2Transport(TEST_CREDS, { fetchImpl: mockR2.fetchImpl }),
    bucket: TEST_CREDS.bucket,
    clock: () => SyncTestSuite.BaseNowMs,
  });
  const startupOffline = await offlineSync.pullOnStartup({ dbPath, syncStatePath, conflictsDir });
  assert.equal(startupOffline.status, SyncStatus.Offline);

  mockR2.setFailMode(null);
  const callsBeforeRecover = mockR2.calls.length;
  const reopenedStore = new SqliteStore(dbPath);
  try {
    assert.equal(offlineSync.hasUnsavedChanges(reopenedStore, syncStatePath), true);
    const recoverResult = await offlineSync.pushSnapshot({
      store: reopenedStore,
      syncStatePath,
      reason: SyncPushReason.Auto,
    });
    assert.equal(recoverResult.status, SyncStatus.Unchanged);
    assert.equal(recoverResult.saved, false);
    assert.equal(recoverResult.head, committedPush.head);

    const putCalls = mockR2.calls.slice(callsBeforeRecover).filter((call) => call.method === SyncTestSuite.HttpPut);
    assert.equal(putCalls.length, SyncTestSuite.Zero);

    const recoveredState = readJsonFileSync(syncStatePath);
    assert.equal(recoveredState.pendingHead, null);
    assert.equal(recoveredState.pendingSeq, null);
    assert.equal(recoveredState.head, committedPush.head);
    assert.equal(recoveredState.syncedChangeSeq, seqAtPush);
    assert.equal(recoveredState.lastPrunedAt, SyncTestSuite.InitialPrunedAt);

    const postStatus = offlineSync.getStatus({ localChangeSeq: reopenedStore.getLocalChangeSeq() });
    assert.equal(postStatus.status, SyncStatus.InSync);
    assert.equal(postStatus.offline, false);
    assert.equal(postStatus.unsavedChanges, false);
  } finally {
    reopenedStore.close();
  }
});

test('WorldSync throttles snapshot pruning to 24h and handles clock skew', async (testContext) => {
  const workDir = makeTempDir(testContext);
  const dbPath = path.join(workDir, SyncTestSuite.DbFile);
  const syncStatePath = path.join(workDir, SyncTestSuite.SyncStateFile);
  const conflictsDir = path.join(workDir, SyncTestSuite.ConflictsDir);

  let clockNowMs = SyncTestSuite.BaseNowMs;
  const mockR2 = createMockR2({ clock: () => clockNowMs });
  const sync = new WorldSync({
    transport: new R2Transport(TEST_CREDS, { fetchImpl: mockR2.fetchImpl }),
    bucket: TEST_CREDS.bucket,
    maxSnapshots: SyncTestSuite.One,
    maxAgeMs: SyncTestSuite.OneSecondMs,
    pruneIntervalMs: SyncTestSuite.PruneIntervalMs,
    clock: () => clockNowMs,
  });
  await sync.pullOnStartup({ dbPath, syncStatePath, conflictsDir });

  for (let index = SyncTestSuite.Zero; index < SyncTestSuite.Three; index += SyncTestSuite.One) {
    const paddedIndex = String(index).padStart(SyncTestSuite.SnapshotPadLength, SyncTestSuite.SnapshotPadChar);
    mockR2.bucket.set(`${SyncTestSuite.SnapshotsPrefix}${SyncTestSuite.SnapshotIdPrefix}${paddedIndex}${SyncTestSuite.SqliteExt}`, {
      body: Buffer.from(SyncTestSuite.SqliteMagic),
      etag: `"${SyncTestSuite.SnapshotIdPrefix}${paddedIndex}"`,
      lastModified: clockNowMs - SyncTestSuite.TwentyFiveHoursMs,
      contentType: SyncTestSuite.SqliteContentType,
    });
  }

  const store = new SqliteStore(dbPath);
  try {
    store.createCampaign({ title: `${SyncTestSuite.CampaignTitlePrefix}${SyncTestSuite.One}` });
    const firstSave = await sync.pushSnapshot({ store, syncStatePath });
    assert.equal(firstSave.prunedCount, SyncTestSuite.Three);
    assert.equal(
      mockR2.calls.filter((call) => call.query.includes(SyncTestSuite.ListTypeParam)).length,
      SyncTestSuite.One,
    );
    const stateAfterFirst = readJsonFileSync(syncStatePath);
    assert.equal(stateAfterFirst.lastPrunedAt, new Date(clockNowMs).toISOString());

    clockNowMs += SyncTestSuite.HourMs;
    store.createCampaign({ title: `${SyncTestSuite.CampaignTitlePrefix}${SyncTestSuite.Two}` });
    const listCallsBeforeSecond = mockR2.calls.filter((call) => call.query.includes(SyncTestSuite.ListTypeParam)).length;
    const secondSave = await sync.pushSnapshot({ store, syncStatePath });
    assert.equal(secondSave.prunedCount, SyncTestSuite.Zero);
    assert.equal(
      mockR2.calls.filter((call) => call.query.includes(SyncTestSuite.ListTypeParam)).length,
      listCallsBeforeSecond,
    );

    clockNowMs += SyncTestSuite.TwentyFiveHoursMs;
    store.createCampaign({ title: `${SyncTestSuite.CampaignTitlePrefix}${SyncTestSuite.Three}` });
    const thirdSave = await sync.pushSnapshot({ store, syncStatePath });
    assert.equal(thirdSave.prunedCount, SyncTestSuite.Two);
    assert.equal(
      mockR2.calls.filter((call) => call.query.includes(SyncTestSuite.ListTypeParam)).length,
      listCallsBeforeSecond + SyncTestSuite.One,
    );

    clockNowMs -= SyncTestSuite.HourMs;
    store.createCampaign({ title: `${SyncTestSuite.CampaignTitlePrefix}${SyncTestSuite.Five}` });
    await sync.pushSnapshot({ store, syncStatePath });
    assert.equal(
      mockR2.calls.filter((call) => call.query.includes(SyncTestSuite.ListTypeParam)).length,
      listCallsBeforeSecond + SyncTestSuite.Two,
    );
  } finally {
    store.close();
  }
});

test('WorldSync getStatus agrees with hasUnsavedChanges when sync-state.json is missing after offline startup', async (testContext) => {
  const workDir = makeTempDir(testContext);
  const dbPath = path.join(workDir, SyncTestSuite.DbFile);
  const syncStatePath = path.join(workDir, SyncTestSuite.SyncStateFile);
  const conflictsDir = path.join(workDir, SyncTestSuite.ConflictsDir);

  const localStore = new SqliteStore(dbPath);
  localStore.close();

  const mockR2 = createMockR2({ failMode: SyncTestSuite.FailModeNetwork });
  const sync = new WorldSync({
    transport: new R2Transport(TEST_CREDS, { fetchImpl: mockR2.fetchImpl }),
    bucket: TEST_CREDS.bucket,
    pullTimeoutMs: SyncTestSuite.ShortPullTimeoutMs,
  });

  const startupStatus = await sync.pullOnStartup({ dbPath, syncStatePath, conflictsDir });
  assert.equal(startupStatus.status, SyncStatus.Offline);

  const reopened = new SqliteStore(dbPath);
  try {
    assert.equal(sync.hasUnsavedChanges(reopened, syncStatePath), true);
    const detailed = sync.getStatus({ localChangeSeq: reopened.getLocalChangeSeq() });
    assert.equal(detailed.status, SyncStatus.Offline);
    assert.equal(detailed.unsavedChanges, true);
  } finally {
    reopened.close();
  }
});

test('AutoSyncScheduler debounces edits, enforces maxWaitMs, handles startup/backoff/offline/conflict/permanent errors, manual race, and shutdown', async (testContext) => {
  const workDir = makeTempDir(testContext);
  const dbPath = path.join(workDir, SyncTestSuite.DbFile);
  const syncStatePath = path.join(workDir, SyncTestSuite.SyncStateFile);
  const conflictsDir = path.join(workDir, SyncTestSuite.ConflictsDir);

  const harness = createFakeTimerHarness(SyncTestSuite.BaseNowMs);
  const mockR2 = createMockR2({ clock: harness.clock });
  const sync = new WorldSync({
    transport: new R2Transport(TEST_CREDS, { fetchImpl: mockR2.fetchImpl }),
    bucket: TEST_CREDS.bucket,
    clock: harness.clock,
  });
  await sync.pullOnStartup({ dbPath, syncStatePath, conflictsDir });

  const store = new SqliteStore(dbPath);
  const mockLog = createMockServerLog();
  const scheduler = new AutoSyncScheduler({
    syncService: sync,
    store,
    syncStatePath,
    debounceMs: SyncTestSuite.DebounceMs,
    maxWaitMs: SyncTestSuite.MaxWaitMs,
    retryDelaysMs: SyncTestSuite.RetryDelaysMs,
    clock: harness.clock,
    setTimer: harness.setTimer,
    clearTimer: harness.clearTimer,
    serverLog: mockLog,
  });

  try {
    store.setOnChange(() => scheduler.notifyDirty());
    scheduler.start();
    assert.equal(harness.getActiveCount(), SyncTestSuite.Zero);

    store.createCampaign({ title: `${SyncTestSuite.CampaignTitlePrefix}${SyncTestSuite.One}` });
    assert.equal(scheduler.getStatus().status, SyncStatus.Unsaved);
    assert.equal(scheduler.getStatus().unsavedChanges, true);
    assert.ok(scheduler.getStatus().nextAutoSaveAt);
    assert.equal(harness.allUnreffed(), true);

    await harness.advanceBy(SyncTestSuite.DebounceMs - SyncTestSuite.OneSecondMs);
    store.createCampaign({ title: `${SyncTestSuite.CampaignTitlePrefix}${SyncTestSuite.Two}` });
    assert.equal(scheduler.getStatus().unsavedChanges, true);

    await harness.advanceBy(SyncTestSuite.DebounceMs - SyncTestSuite.OneSecondMs);
    assert.equal(scheduler.getStatus().unsavedChanges, true);

    await harness.advanceBy(SyncTestSuite.OneSecondMs);
    await waitForSchedulerIdle(scheduler);
    assert.equal(scheduler.getStatus().status, SyncStatus.Saved);
    assert.equal(scheduler.getStatus().unsavedChanges, false);
    assert.equal(scheduler.getStatus().nextAutoSaveAt, null);
    assert.equal(harness.getActiveCount(), SyncTestSuite.Zero);

    for (let step = SyncTestSuite.Zero; step < SyncTestSuite.Five; step += SyncTestSuite.One) {
      store.createCampaign({ title: `${SyncTestSuite.CampaignTitlePrefix}${step}` });
      await harness.advanceBy(SyncTestSuite.DebounceMs - SyncTestSuite.OneSecondMs);
    }
    await harness.advanceBy(SyncTestSuite.OneSecondMs * SyncTestSuite.Five);
    await waitForSchedulerIdle(scheduler);
    assert.equal(scheduler.getStatus().status, SyncStatus.Saved);
    assert.equal(scheduler.getStatus().unsavedChanges, false);
    assert.equal(harness.getActiveCount(), SyncTestSuite.Zero);

    mockR2.setFailMode(SyncTestSuite.FailMode503);
    store.createCampaign({ title: `${SyncTestSuite.CampaignTitlePrefix}${SyncTestSuite.Three}` });
    await harness.advanceBy(SyncTestSuite.DebounceMs);
    await waitForSchedulerIdle(scheduler);
    assert.equal(scheduler.getStatus().status, SyncStatus.Offline);
    assert.equal(scheduler.getStatus().offline, true);
    assert.equal(
      harness.getScheduledDelays().at(-SyncTestSuite.One),
      SyncTestSuite.RetryDelaysMs[SyncTestSuite.Zero],
    );

    await harness.advanceBy(SyncTestSuite.RetryDelaysMs[SyncTestSuite.Zero]);
    await waitForSchedulerIdle(scheduler);
    assert.equal(
      harness.getScheduledDelays().at(-SyncTestSuite.One),
      SyncTestSuite.RetryDelaysMs[SyncTestSuite.One],
    );

    await harness.advanceBy(SyncTestSuite.MaxWaitMs * SyncTestSuite.Two);
    await waitForSchedulerIdle(scheduler);
    store.createCampaign({ title: `${SyncTestSuite.CampaignTitlePrefix}${SyncTestSuite.Five}` });
    assert.equal(
      scheduler.getStatus().nextAutoSaveAt,
      new Date(harness.clock() + SyncTestSuite.DebounceMs).toISOString(),
    );

    mockR2.setFailMode(null);
    await harness.advanceBy(SyncTestSuite.DebounceMs);
    await waitForSchedulerIdle(scheduler);
    assert.equal(scheduler.getStatus().status, SyncStatus.Saved);
    assert.equal(scheduler.getStatus().offline, false);

    mockR2.setFailMode(SyncTestSuite.FailMode503);
    await assert.rejects(() => scheduler.runManualPush(), SyncTestSuite.Http503Pattern);
    assert.equal(scheduler.getStatus().status, SyncStatus.Offline);
    assert.equal(
      harness.getScheduledDelays().at(-SyncTestSuite.One),
      SyncTestSuite.RetryDelaysMs[SyncTestSuite.Zero],
    );

    mockR2.setFailMode(SyncTestSuite.FailMode403);
    await assert.rejects(() => scheduler.runManualPush(), SyncTestSuite.Http403Pattern);
    assert.equal(scheduler.getStatus().status, SyncStatus.Error);
    assert.equal(harness.getActiveCount(), SyncTestSuite.Zero);
    store.createCampaign({ title: `${SyncTestSuite.CampaignTitlePrefix}${SyncTestSuite.One}` });
    assert.equal(harness.getActiveCount(), SyncTestSuite.Zero);

    mockR2.setFailMode(null);
    const recoveredManual = await scheduler.runManualPush();
    assert.equal(recoveredManual.status, SyncStatus.Saved);
    assert.equal(scheduler.getStatus().status, SyncStatus.Saved);
    assert.equal(harness.getActiveCount(), SyncTestSuite.Zero);

    const stopCallsBefore = mockR2.calls.length;
    const stopResult = await scheduler.stopAndFlush({ timeoutMs: SyncTestSuite.ShutdownTimeoutMs });
    assert.equal(stopResult.status, SyncStatus.Unchanged);
    assert.equal(mockR2.calls.length, stopCallsBefore);
    const idempotentStop = await scheduler.stopAndFlush({ timeoutMs: SyncTestSuite.ShutdownTimeoutMs });
    assert.deepEqual(idempotentStop, stopResult);
    assert.ok(
      mockLog.entries.some((entry) => entry.scope === SyncTestSuite.ScopeShutdown && entry.level === SyncTestSuite.LogLevelInfo),
    );
  } finally {
    store.setOnChange(null);
    await scheduler.stopAndFlush({ timeoutMs: SyncTestSuite.ShutdownTimeoutMs });
    store.close();
  }
});

test('AutoSyncScheduler coordinates startup catch-up, offline retry ladder, manual/background race, and shutdown in-flight drain', async (testContext) => {
  const workDir = makeTempDir(testContext);
  const dbPath = path.join(workDir, SyncTestSuite.DbFile);
  const syncStatePath = path.join(workDir, SyncTestSuite.SyncStateFile);
  const conflictsDir = path.join(workDir, SyncTestSuite.ConflictsDir);

  const harness = createFakeTimerHarness(SyncTestSuite.BaseNowMs);
  const mockR2 = createMockR2({ clock: harness.clock });
  const bootSync = new WorldSync({
    transport: new R2Transport(TEST_CREDS, { fetchImpl: mockR2.fetchImpl }),
    bucket: TEST_CREDS.bucket,
    clock: harness.clock,
  });
  await bootSync.pullOnStartup({ dbPath, syncStatePath, conflictsDir });

  const seedStore = new SqliteStore(dbPath);
  seedStore.createCampaign({ title: `${SyncTestSuite.CampaignTitlePrefix}${SyncTestSuite.One}` });
  seedStore.close();

  const restartSync = new WorldSync({
    transport: new R2Transport(TEST_CREDS, { fetchImpl: mockR2.fetchImpl }),
    bucket: TEST_CREDS.bucket,
    clock: harness.clock,
  });
  await restartSync.pullOnStartup({ dbPath, syncStatePath, conflictsDir });
  const store = new SqliteStore(dbPath);
  const startupLog = createMockServerLog();
  const startupScheduler = new AutoSyncScheduler({
    syncService: restartSync,
    store,
    syncStatePath,
    debounceMs: SyncTestSuite.DebounceMs,
    maxWaitMs: SyncTestSuite.MaxWaitMs,
    retryDelaysMs: SyncTestSuite.RetryDelaysMs,
    clock: harness.clock,
    setTimer: harness.setTimer,
    clearTimer: harness.clearTimer,
    serverLog: startupLog,
  });
  try {
    startupScheduler.start();
    await harness.advanceBy(SyncTestSuite.Zero);
    await waitForSchedulerIdle(startupScheduler);
    assert.equal(startupScheduler.getStatus().status, SyncStatus.Saved);
    assert.ok(
      startupLog.entries.some((entry) => entry.scope === SyncTestSuite.ScopeStartup && entry.level === SyncTestSuite.LogLevelInfo),
    );
  } finally {
    await startupScheduler.stopAndFlush();
  }

  store.createCampaign({ title: `${SyncTestSuite.CampaignTitlePrefix}${SyncTestSuite.Two}` });
  mockR2.setFailMode(SyncTestSuite.FailModeNetwork);
  const offlineBootSync = new WorldSync({
    transport: new R2Transport(TEST_CREDS, { fetchImpl: mockR2.fetchImpl }),
    bucket: TEST_CREDS.bucket,
    clock: harness.clock,
  });
  await offlineBootSync.pullOnStartup({ dbPath, syncStatePath, conflictsDir });
  const offlineScheduler = new AutoSyncScheduler({
    syncService: offlineBootSync,
    store,
    syncStatePath,
    debounceMs: SyncTestSuite.DebounceMs,
    maxWaitMs: SyncTestSuite.MaxWaitMs,
    retryDelaysMs: SyncTestSuite.RetryDelaysMs,
    clock: harness.clock,
    setTimer: harness.setTimer,
    clearTimer: harness.clearTimer,
  });
  try {
    offlineScheduler.start();
    assert.equal(
      harness.getScheduledDelays().at(-SyncTestSuite.One),
      SyncTestSuite.RetryDelaysMs[SyncTestSuite.Zero],
    );
    await harness.advanceBy(SyncTestSuite.RetryDelaysMs[SyncTestSuite.Zero]);
    await waitForSchedulerIdle(offlineScheduler);
    assert.equal(
      harness.getScheduledDelays().at(-SyncTestSuite.One),
      SyncTestSuite.RetryDelaysMs[SyncTestSuite.One],
    );
  } finally {
    mockR2.setFailMode(null);
    await offlineScheduler.stopAndFlush();
  }

  let releaseBackgroundPush;
  let notifyRaceCommitted;
  const raceCommittedPromise = new Promise((resolve) => {
    notifyRaceCommitted = resolve;
  });
  const backgroundGate = new Promise((resolve) => {
    releaseBackgroundPush = resolve;
  });
  let pushCallCount = SyncTestSuite.Zero;
  const raceStore = store;
  const raceScheduler = new AutoSyncScheduler({
    syncService: {
      hasUnsavedChanges(targetStore, targetPath) {
        return offlineBootSync.hasUnsavedChanges(targetStore, targetPath);
      },
      getStatus(statusOptions) {
        return offlineBootSync.getStatus(statusOptions);
      },
      async pushSnapshot(pushOptions) {
        pushCallCount += SyncTestSuite.One;
        const result = await offlineBootSync.pushSnapshot(pushOptions);
        if (pushCallCount === SyncTestSuite.One) {
          notifyRaceCommitted();
          await backgroundGate;
        }
        return result;
      },
    },
    store: raceStore,
    syncStatePath,
    debounceMs: SyncTestSuite.DebounceMs,
    maxWaitMs: SyncTestSuite.MaxWaitMs,
    retryDelaysMs: SyncTestSuite.RetryDelaysMs,
    clock: harness.clock,
    setTimer: harness.setTimer,
    clearTimer: harness.clearTimer,
  });
  try {
    raceStore.setOnChange(() => raceScheduler.notifyDirty());
    raceStore.createCampaign({ title: `${SyncTestSuite.CampaignTitlePrefix}${SyncTestSuite.Three}` });
    raceScheduler.start();
    await raceCommittedPromise;

    const manualPromise = raceScheduler.runManualPush();
    raceStore.createCampaign({ title: `${SyncTestSuite.CampaignTitlePrefix}${SyncTestSuite.Five}` });
    releaseBackgroundPush();
    const manualResult = await manualPromise;
    assert.equal(manualResult.status, SyncStatus.Saved);
    assert.equal(raceScheduler.getStatus().unsavedChanges, false);
    assert.equal(raceScheduler.getStatus().nextAutoSaveAt, null);
    assert.equal(harness.getActiveCount(), SyncTestSuite.Zero);

    raceStore.createCampaign({ title: `${SyncTestSuite.CampaignTitlePrefix}${SyncTestSuite.One}` });
  } finally {
    raceStore.setOnChange(null);
    await raceScheduler.stopAndFlush();
  }

  let releaseWriteDuringBg;
  let notifyUploadCommitted;
  const uploadCommittedPromise = new Promise((resolve) => {
    notifyUploadCommitted = resolve;
  });
  const writeDuringBgGate = new Promise((resolve) => {
    releaseWriteDuringBg = resolve;
  });
  let bgPushCalls = SyncTestSuite.Zero;
  const bgRearmScheduler = new AutoSyncScheduler({
    syncService: {
      hasUnsavedChanges(targetStore, targetPath) {
        return offlineBootSync.hasUnsavedChanges(targetStore, targetPath);
      },
      getStatus(statusOptions) {
        return offlineBootSync.getStatus(statusOptions);
      },
      async pushSnapshot(pushOptions) {
        bgPushCalls += SyncTestSuite.One;
        const result = await offlineBootSync.pushSnapshot(pushOptions);
        if (bgPushCalls === SyncTestSuite.One) {
          notifyUploadCommitted();
          await writeDuringBgGate;
        }
        return result;
      },
    },
    store,
    syncStatePath,
    debounceMs: SyncTestSuite.DebounceMs,
    maxWaitMs: SyncTestSuite.MaxWaitMs,
    retryDelaysMs: SyncTestSuite.RetryDelaysMs,
    clock: harness.clock,
    setTimer: harness.setTimer,
    clearTimer: harness.clearTimer,
  });
  try {
    store.setOnChange(() => bgRearmScheduler.notifyDirty());
    store.createCampaign({ title: `${SyncTestSuite.CampaignTitlePrefix}${SyncTestSuite.Two}` });
    bgRearmScheduler.start();
    await uploadCommittedPromise;
    store.createCampaign({ title: `${SyncTestSuite.CampaignTitlePrefix}${SyncTestSuite.Three}` });
    releaseWriteDuringBg();
    await harness.advanceBy(SyncTestSuite.Zero);
    assert.ok(bgRearmScheduler.getStatus().nextAutoSaveAt);
    await harness.advanceBy(SyncTestSuite.DebounceMs);
    await waitForSchedulerIdle(bgRearmScheduler);
    assert.equal(bgRearmScheduler.getStatus().unsavedChanges, false);
    assert.equal(bgRearmScheduler.getStatus().nextAutoSaveAt, null);
  } finally {
    store.setOnChange(null);
    await bgRearmScheduler.stopAndFlush();
  }

  let releaseInFlightPush;
  let observedInFlightAborted = false;
  const inFlightGate = new Promise((resolve) => {
    releaseInFlightPush = resolve;
  });
  let shutdownStep = SyncTestSuite.Zero;
  const drainScheduler = new AutoSyncScheduler({
    syncService: {
      hasUnsavedChanges() {
        return true;
      },
      getStatus() {
        return { mode: SyncStatus.Ready, status: SyncStatus.Unsaved, head: null, offline: false, warning: null };
      },
      async pushSnapshot({ signal, reason }) {
        shutdownStep += SyncTestSuite.One;
        if (reason === SyncPushReason.Startup) {
          signal.addEventListener(SyncTestSuite.AbortEvent, () => {
            observedInFlightAborted = true;
          }, { once: true });
          await inFlightGate;
          return { status: SyncStatus.Saved, saved: true, head: SyncTestSuite.RemoteOtherHead, prunedCount: SyncTestSuite.Zero, message: SyncTestSuite.ScopeStartup };
        }
        return { status: SyncStatus.Unchanged, saved: false, head: SyncTestSuite.RemoteOtherHead, message: SyncTestSuite.ScopeShutdown };
      },
    },
    store,
    syncStatePath,
    debounceMs: SyncTestSuite.DebounceMs,
    maxWaitMs: SyncTestSuite.MaxWaitMs,
    retryDelaysMs: SyncTestSuite.RetryDelaysMs,
    clock: harness.clock,
    setTimer: harness.setTimer,
    clearTimer: harness.clearTimer,
  });

  drainScheduler.start();
  const stopDrainPromise = drainScheduler.stopAndFlush({ timeoutMs: SyncTestSuite.ShutdownTimeoutMs });
  assert.equal(observedInFlightAborted, false);
  releaseInFlightPush();
  const drainedResult = await stopDrainPromise;
  assert.equal(drainedResult.status, SyncStatus.Unchanged);
  assert.equal(shutdownStep, SyncTestSuite.Two);

  let timeoutAborted = false;
  const timeoutScheduler = new AutoSyncScheduler({
    syncService: {
      hasUnsavedChanges() {
        return true;
      },
      getStatus() {
        return { mode: SyncStatus.Ready, status: SyncStatus.Unsaved, head: null, offline: false, warning: null };
      },
      /**
       * @param {{signal: AbortSignal}} options
       * @returns {Promise<object>}
       * @throws {Error}
       */
      async pushSnapshot({ signal }) {
        if (signal.aborted) {
          throw signal.reason;
        }
        return new Promise((resolve, reject) => {
          signal.addEventListener(SyncTestSuite.AbortEvent, () => {
            timeoutAborted = true;
            reject(signal.reason);
          }, { once: true });
        });
      },
    },
    store,
    syncStatePath,
    debounceMs: SyncTestSuite.DebounceMs,
    maxWaitMs: SyncTestSuite.MaxWaitMs,
    retryDelaysMs: SyncTestSuite.RetryDelaysMs,
    clock: harness.clock,
    setTimer: harness.setTimer,
    clearTimer: harness.clearTimer,
  });
  timeoutScheduler.start();
  const timeoutStopPromise = timeoutScheduler.stopAndFlush({ timeoutMs: SyncTestSuite.ShortTimeoutMs });
  await harness.advanceBy(SyncTestSuite.ShortTimeoutMs);
  await assert.rejects(() => timeoutStopPromise, SyncTestSuite.TimedOutPattern);
  assert.equal(timeoutAborted, true);

  const conflictLog = createMockServerLog();
  let conflictShutdownPushes = SyncTestSuite.Zero;
  const conflictScheduler = new AutoSyncScheduler({
    syncService: {
      hasUnsavedChanges() {
        return true;
      },
      getStatus() {
        return {
          mode: SyncStatus.Ready,
          status: SyncStatus.Conflict,
          head: SyncTestSuite.RemoteOtherHead,
          offline: false,
          warning: SyncTestSuite.ConflictWarningText,
        };
      },
      async pushSnapshot() {
        conflictShutdownPushes += SyncTestSuite.One;
        return {
          status: SyncStatus.Conflict,
          saved: false,
          head: SyncTestSuite.RemoteOtherHead,
          message: SyncTestSuite.ConflictWarningText,
        };
      },
    },
    store,
    syncStatePath,
    debounceMs: SyncTestSuite.DebounceMs,
    maxWaitMs: SyncTestSuite.MaxWaitMs,
    retryDelaysMs: SyncTestSuite.RetryDelaysMs,
    clock: harness.clock,
    setTimer: harness.setTimer,
    clearTimer: harness.clearTimer,
    serverLog: conflictLog,
  });
  conflictScheduler.start();
  conflictScheduler.notifyDirty();
  assert.equal(harness.getActiveCount(), SyncTestSuite.Zero);
  const conflictStop = await conflictScheduler.stopAndFlush();
  assert.equal(conflictStop.status, SyncStatus.Conflict);
  assert.equal(conflictShutdownPushes, SyncTestSuite.Zero);
  assert.ok(
    conflictLog.entries.some((entry) => entry.scope === SyncTestSuite.ScopeShutdown && entry.level === SyncTestSuite.LogLevelWarn),
  );

  const failLog = createMockServerLog();
  const failingScheduler = new AutoSyncScheduler({
    syncService: {
      hasUnsavedChanges() {
        return false;
      },
      getStatus() {
        return { mode: SyncStatus.Ready, status: SyncStatus.Ready, head: null, offline: false, warning: null };
      },
      /**
       * @returns {Promise<void>}
       * @throws {Error}
       */
      async pushSnapshot() {
        throw new Error(SyncTestSuite.ErrorWarningText);
      },
    },
    store,
    syncStatePath,
    debounceMs: SyncTestSuite.DebounceMs,
    maxWaitMs: SyncTestSuite.MaxWaitMs,
    retryDelaysMs: SyncTestSuite.RetryDelaysMs,
    clock: harness.clock,
    setTimer: harness.setTimer,
    clearTimer: harness.clearTimer,
    serverLog: failLog,
  });
  await assert.rejects(() => failingScheduler.stopAndFlush(), SyncTestSuite.PermanentFailurePattern);
  assert.ok(
    failLog.entries.some((entry) => entry.scope === SyncTestSuite.ScopeShutdown && entry.level === SyncTestSuite.LogLevelError),
  );
  store.close();
});
