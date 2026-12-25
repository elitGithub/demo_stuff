import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { after, before, describe, it } from 'node:test';
import { HttpServices } from '../src/http/HttpServices.mjs';
import { Security } from '../src/http/Security.mjs';
import { HttpMethod } from '../src/http/enums/HttpMethod.mjs';
import { HttpStatus } from '../src/http/enums/HttpStatus.mjs';
import { CoreRoutes } from '../src/http/routes/CoreRoutes.mjs';
import { WorldsServer } from '../src/server.mjs';
import { SqliteStore } from '../src/store/SqliteStore.mjs';
import { ImageModeration } from '../src/store/enums/ImageModeration.mjs';
import { ImageSafetyTolerance } from '../src/store/enums/ImageSafetyTolerance.mjs';
import { SceneStyle } from '../src/store/enums/SceneStyle.mjs';
import { SyncPushReason } from '../src/sync/SyncPushReason.mjs';
import { SyncStatus } from '../src/sync/SyncStatus.mjs';
import { createFakeModelCatalog } from './support/createFakeModelCatalog.mjs';
import { OptionsContract } from './support/OptionsContract.mjs';
import { RecordingRateLimiter } from './support/RecordingRateLimiter.mjs';

const CORE_SUITE = Object.freeze({
  HealthPath: '/api/health',
  HealthQueryPath: '/api/health?x=1',
  SettingsPath: '/api/settings',
  ProtocolDefaultsPath: '/api/protocol/defaults',
  WorldDefaultsPath: '/api/protocol/world-defaults',
  ModelsPath: '/api/models',
  ModelsRefreshPath: '/api/models/refresh',
  SyncSavePath: '/api/sync/save',
  TextMime: 'text/plain',
  MalformedBody: '{"dailyWarnUsd":',
  ArrayBody: '[]',
  EmptyBody: '',
  PaddingCharacter: ' ',
  ValidChange: Object.freeze({ dailyWarnUsd: 7.5 }),
  SecondChange: Object.freeze({ dailyWarnUsd: 8.5 }),
  ThirdChange: Object.freeze({ dailyWarnUsd: 9.5 }),
  UnknownKey: 'coreUnknownKey',
  UnknownKeyPrefix: 'Unsupported settings field: ',
  ApiKeyTypeMessage: 'openRouterApiKey must be a string or null.',
  ApiKeyCharactersMessage: 'openRouterApiKey contains invalid control or non-ByteString characters.',
  ApiKeyWhitespaceMessage: 'openRouterApiKey must not contain whitespace.',
  SceneStylesTypeMessage: 'sceneStyles must be an object.',
  UnknownStyle: 'coreUnknownStyle',
  UnknownStyleMessage: 'sceneStyles.coreUnknownStyle is not an editable scene style.',
  StylePrefix: 'sceneStyles.',
  StyleNotStringSuffix: ' must be a string.',
  StyleText: 'Core style text.',
  AvatarModelTypeMessage: 'avatarImageModel must be a string.',
  AvatarModelCharactersMessage: 'avatarImageModel must not contain CR, LF, or NUL characters.',
  AvatarModelIdMessage: 'avatarImageModel is not a valid OpenRouter model ID: not a model',
  SceneModelTypeMessage: 'sceneImageModel must be a string.',
  InvalidModelId: 'not a model',
  LineBreakModelId: 'fake/model\nnext',
  ControlKey: 'core\u0001key',
  SpacedKey: 'core key',
  CandidateKey: 'core-candidate-key-value',
  UpdateFailurePrefix: 'Update failed for ',
  SpendFailureMessage: 'Spend lookup failed.',
  PushFailureMessage: 'Push failed.',
  Redacted: '[REDACTED]',
  EnvApiKey: 'sk-routes-core-env-secret',
  EnvKeySource: 'env',
  MalformedMessage: 'Malformed JSON request body.',
  NotObjectMessage: 'Request body must be a JSON object.',
  EmptyBodyMessage: 'Request body must not be empty.',
  TooLargeMessage: 'Request body exceeds maximum allowed size.',
  MethodNotAllowedMessage: 'Method not allowed.',
  HealthStatus: 'ok',
  LocalOnlyMessage: 'Cloud sync is not configured.',
  ConflictMessage: 'Another copy saved first.',
  Head: 'core-head',
  ModelsAnswer: Object.freeze({ marker: 'core-catalog-answer' }),
  ErrorLevel: 'error',
  InfoLevel: 'info',
  WarnLevel: 'warn',
  ErrorScope: 'http.error',
  SyncScope: 'sync.manual',
  ConnectionHeader: 'Connection',
  ConnectionClose: 'close',
  ContentTypeHeader: 'Content-Type',
  OriginHeader: 'Origin',
  CsrfHeader: 'X-Worlds-CSRF',
  NonServices: Object.freeze([
    undefined,
    null,
    'text',
    Object.freeze({}),
    Object.freeze({ store: Object.freeze({}) }),
  ]),
  SecurityHeaderCount: 5,
  Zero: 0,
  One: 1,
  TempPrefix: 'worlds-routes-core-test-',
  LocalDirName: 'local',
  DbFileName: 'worlds.sqlite',
  SecretsFileName: 'secrets.json',
  SyncStateFileName: 'sync-state.json',
  ConflictsDirName: 'conflicts',
  NoNetworkMessage: 'The core routes suite never reaches the network.',
});

/**
 * @returns {Promise<never>}
 * @throws {Error}
 */
async function rejectNetworkCall() {
  throw new Error(CORE_SUITE.NoNetworkMessage);
}

const offlineClient = new Proxy(
  {},
  {
    /**
     * @returns {() => Promise<never>}
     */
    get() {
      return rejectNetworkCall;
    },
  },
);

const logCalls = [];

/**
 * @param {string} level
 * @returns {(...logArguments: unknown[]) => void}
 */
function recordLevel(level) {
  return (...logArguments) => {
    logCalls.push([level, ...logArguments]);
  };
}

const serverLog = Object.freeze({
  info: recordLevel(CORE_SUITE.InfoLevel),
  warn: recordLevel(CORE_SUITE.WarnLevel),
  error: recordLevel(CORE_SUITE.ErrorLevel),
});

let shared = null;

/**
 * @param {{syncService?: object | null}} [options]
 * @returns {Promise<{server: WorldsServer, config: object, tempRoot: string}>}
 * @throws {Error}
 */
async function startServer({ syncService = null } = {}) {
  const tempRoot = fs.mkdtempSync(path.join(os.tmpdir(), CORE_SUITE.TempPrefix));
  const localDir = path.join(tempRoot, CORE_SUITE.LocalDirName);
  const config = Object.freeze({
    port: CORE_SUITE.Zero,
    rootDir: tempRoot,
    localDir,
    dbPath: path.join(localDir, CORE_SUITE.DbFileName),
    secretsPath: path.join(localDir, CORE_SUITE.SecretsFileName),
    syncStatePath: path.join(localDir, CORE_SUITE.SyncStateFileName),
    conflictsDir: path.join(localDir, CORE_SUITE.ConflictsDirName),
    envApiKey: CORE_SUITE.EnvApiKey,
    r2: null,
  });
  const server = await WorldsServer.create({
    config,
    syncService,
    client: offlineClient,
    modelCatalog: createFakeModelCatalog().catalog,
    rateLimiter: new RecordingRateLimiter(),
    serverLog,
  });
  await server.start();
  return { server, config, tempRoot };
}

/**
 * @param {{server: WorldsServer, tempRoot: string}} running
 * @returns {Promise<void>}
 * @throws {Error}
 */
async function stopServer({ server, tempRoot }) {
  try {
    await server.stop();
  } finally {
    fs.rmSync(tempRoot, { recursive: true, force: true });
  }
}

/**
 * @param {import('node:test').TestContext} testContext
 * @param {() => Promise<object>} answerManualPush
 * @returns {Promise<{server: WorldsServer, config: object, tempRoot: string}>}
 * @throws {Error}
 */
async function startSyncServer(testContext, answerManualPush) {
  const syncService = {
    /**
     * @returns {Promise<{status: string}>}
     */
    async pullOnStartup() {
      return { status: SyncStatus.Ready };
    },
    /**
     * @param {{reason: string}} options
     * @returns {Promise<object>}
     * @throws {Error}
     */
    async pushSnapshot({ reason }) {
      if (reason === SyncPushReason.Manual) {
        return await answerManualPush();
      }
      return { status: SyncStatus.Saved };
    },
  };
  const running = await startServer({ syncService });
  testContext.after(async () => {
    await stopServer(running);
  });
  return running;
}

/**
 * @param {{method: string, path: string, body?: string, contentType?: string, target?: {server: WorldsServer}}} options
 * @returns {Promise<{status: number, body: object, headers: Headers}>}
 * @throws {Error}
 */
async function sendRequest({ method, path: requestPath, body, contentType, target = shared }) {
  const { url, csrfToken } = target.server;
  const headers = {
    [CORE_SUITE.OriginHeader]: url,
    [CORE_SUITE.CsrfHeader]: csrfToken,
  };
  if (contentType !== undefined) {
    headers[CORE_SUITE.ContentTypeHeader] = contentType;
  }
  const response = await fetch(`${url}${requestPath}`, {
    method,
    headers,
    body: body === undefined ? undefined : Buffer.from(body),
  });
  return { status: response.status, body: await response.json(), headers: response.headers };
}

/**
 * @param {{method: string, path: string, body?: string, contentType?: string}} options
 * @param {number} status
 * @param {string} message
 * @returns {Promise<Headers>}
 * @throws {Error}
 */
async function assertErrorAnswer(options, status, message) {
  const answer = await sendRequest(options);
  const label = `${options.method} ${options.path} ${options.body ?? CORE_SUITE.EmptyBody}`;
  assert.equal(answer.status, status, label);
  assert.deepEqual(answer.body, { error: message }, label);
  return answer.headers;
}

/**
 * @param {string} requestPath
 * @returns {Promise<object>}
 * @throws {Error}
 */
async function readOk(requestPath) {
  const answer = await sendRequest({ method: HttpMethod.Get, path: requestPath });
  assert.equal(answer.status, HttpStatus.Ok, requestPath);
  return answer.body;
}

/**
 * @param {string} level
 * @param {string} scope
 * @returns {unknown[][]}
 */
function callsFor(level, scope) {
  return logCalls.filter(([callLevel, callScope]) => callLevel === level && callScope === scope);
}

/**
 * @returns {object}
 * @throws {Error}
 */
function storedSettings() {
  return JSON.parse(JSON.stringify(shared.server.store.getSettings()));
}

describe('Core routes on Fastify', () => {
  before(async () => {
    shared = await startServer();
  });

  after(async () => {
    if (shared !== null) {
      await stopServer(shared);
    }
  });

  it('answers health with the status, the sync state and the daily spend', async () => {
    const body = await readOk(CORE_SUITE.HealthPath);
    assert.equal(body.status, CORE_SUITE.HealthStatus);
    assert.equal(body.sync.status, SyncStatus.LocalOnly);
    assert.notEqual(body.dailySpend, undefined);
  });

  it('reads the stored settings with the key summary', async () => {
    const body = await readOk(CORE_SUITE.SettingsPath);
    assert.deepEqual(body, {
      ...storedSettings(),
      apiKey: { configured: true, source: CORE_SUITE.EnvKeySource },
    });
  });

  it('writes a setting and shows it on the next read', async () => {
    const written = await sendRequest({
      method: HttpMethod.Put,
      path: CORE_SUITE.SettingsPath,
      body: JSON.stringify(CORE_SUITE.ValidChange),
    });
    assert.equal(written.status, HttpStatus.Ok);
    assert.equal(written.body.dailyWarnUsd, CORE_SUITE.ValidChange.dailyWarnUsd);
    assert.deepEqual(written.body.apiKey, { configured: true, source: CORE_SUITE.EnvKeySource });
    assert.ok(Array.isArray(written.body.warnings));
    const read = await readOk(CORE_SUITE.SettingsPath);
    assert.equal(read.dailyWarnUsd, CORE_SUITE.ValidChange.dailyWarnUsd);
  });

  it('rejects every invalid settings value and writes nothing', async () => {
    const [editableStyle] = SceneStyle.EditableValues;
    const rejected = [
      [{ openRouterApiKey: CORE_SUITE.One }, CORE_SUITE.ApiKeyTypeMessage],
      [{ openRouterApiKey: CORE_SUITE.ControlKey }, CORE_SUITE.ApiKeyCharactersMessage],
      [{ openRouterApiKey: CORE_SUITE.SpacedKey }, CORE_SUITE.ApiKeyWhitespaceMessage],
      [{ sceneStyles: null }, CORE_SUITE.SceneStylesTypeMessage],
      [{ sceneStyles: { [CORE_SUITE.UnknownStyle]: CORE_SUITE.StyleText } }, CORE_SUITE.UnknownStyleMessage],
      [
        { sceneStyles: { [editableStyle]: CORE_SUITE.One } },
        `${CORE_SUITE.StylePrefix}${editableStyle}${CORE_SUITE.StyleNotStringSuffix}`,
      ],
      [{ avatarImageModel: CORE_SUITE.One }, CORE_SUITE.AvatarModelTypeMessage],
      [{ avatarImageModel: CORE_SUITE.LineBreakModelId }, CORE_SUITE.AvatarModelCharactersMessage],
      [{ avatarImageModel: CORE_SUITE.InvalidModelId }, CORE_SUITE.AvatarModelIdMessage],
      [{ sceneImageModel: CORE_SUITE.One }, CORE_SUITE.SceneModelTypeMessage],
      [{ imageModeration: CORE_SUITE.One }, SqliteStore.Settings.ImageModerationTypeError],
      [{ imageModeration: CORE_SUITE.UnknownKey }, SqliteStore.Settings.ImageModerationRangeError],
      [{ imageSafetyTolerance: CORE_SUITE.UnknownKey }, SqliteStore.Settings.ImageSafetyToleranceTypeError],
      [
        { imageSafetyTolerance: ImageSafetyTolerance.Max + CORE_SUITE.One },
        SqliteStore.Settings.ImageSafetyToleranceRangeError,
      ],
    ];
    assert.ok(!ImageModeration.AllValues.includes(CORE_SUITE.UnknownKey));
    const before = storedSettings();
    for (const [change, message] of rejected) {
      await assertErrorAnswer(
        {
          method: HttpMethod.Put,
          path: CORE_SUITE.SettingsPath,
          body: JSON.stringify({ ...CORE_SUITE.SecondChange, ...change }),
        },
        HttpStatus.BadRequest,
        message,
      );
    }
    assert.deepEqual(storedSettings(), before);
  });

  it('checks the settings values in a fixed order', async () => {
    const ordered = [
      [
        { openRouterApiKey: CORE_SUITE.One, sceneStyles: null },
        CORE_SUITE.ApiKeyTypeMessage,
      ],
      [
        { sceneStyles: null, avatarImageModel: CORE_SUITE.One },
        CORE_SUITE.SceneStylesTypeMessage,
      ],
      [
        { avatarImageModel: CORE_SUITE.One, sceneImageModel: CORE_SUITE.One },
        CORE_SUITE.AvatarModelTypeMessage,
      ],
      [
        { sceneImageModel: CORE_SUITE.One, imageModeration: CORE_SUITE.One },
        CORE_SUITE.SceneModelTypeMessage,
      ],
      [
        { imageModeration: CORE_SUITE.One, imageSafetyTolerance: CORE_SUITE.UnknownKey },
        SqliteStore.Settings.ImageModerationTypeError,
      ],
    ];
    for (const [change, message] of ordered) {
      await assertErrorAnswer(
        { method: HttpMethod.Put, path: CORE_SUITE.SettingsPath, body: JSON.stringify(change) },
        HttpStatus.BadRequest,
        message,
      );
    }
  });

  it('rejects an unknown settings key', async () => {
    await assertErrorAnswer(
      {
        method: HttpMethod.Put,
        path: CORE_SUITE.SettingsPath,
        body: JSON.stringify({ [CORE_SUITE.UnknownKey]: true }),
      },
      HttpStatus.BadRequest,
      `${CORE_SUITE.UnknownKeyPrefix}${CORE_SUITE.UnknownKey}`,
    );
  });

  it('redacts the candidate key from the answer and hands it to the log', async (testContext) => {
    const { store } = shared.server;
    testContext.mock.method(store, store.updateSettings.name, () => {
      throw new Error(`${CORE_SUITE.UpdateFailurePrefix}${CORE_SUITE.CandidateKey}`);
    });
    logCalls.length = CORE_SUITE.Zero;
    await assertErrorAnswer(
      {
        method: HttpMethod.Put,
        path: CORE_SUITE.SettingsPath,
        body: JSON.stringify({ openRouterApiKey: CORE_SUITE.CandidateKey }),
      },
      HttpStatus.ServerError,
      `${CORE_SUITE.UpdateFailurePrefix}${CORE_SUITE.Redacted}`,
    );
    const errorCalls = callsFor(CORE_SUITE.ErrorLevel, CORE_SUITE.ErrorScope);
    assert.equal(errorCalls.length, CORE_SUITE.One);
    const [[, , , , extraSecrets]] = errorCalls;
    assert.ok(extraSecrets.includes(CORE_SUITE.CandidateKey));
  });

  it('holds the settings body to the JSON rules', async () => {
    const rejected = [
      [CORE_SUITE.EmptyBody, CORE_SUITE.EmptyBodyMessage],
      [CORE_SUITE.MalformedBody, CORE_SUITE.MalformedMessage],
      [CORE_SUITE.ArrayBody, CORE_SUITE.NotObjectMessage],
    ];
    for (const [body, message] of rejected) {
      await assertErrorAnswer(
        { method: HttpMethod.Put, path: CORE_SUITE.SettingsPath, body },
        HttpStatus.BadRequest,
        message,
      );
    }
    const accepted = [
      { change: CORE_SUITE.ThirdChange },
      { change: CORE_SUITE.SecondChange, contentType: CORE_SUITE.TextMime },
    ];
    for (const { change, contentType } of accepted) {
      const answer = await sendRequest({
        method: HttpMethod.Put,
        path: CORE_SUITE.SettingsPath,
        body: JSON.stringify(change),
        contentType,
      });
      assert.equal(answer.status, HttpStatus.Ok, JSON.stringify(change));
      assert.equal(answer.body.dailyWarnUsd, change.dailyWarnUsd);
    }
  });

  it('closes the connection on a settings body past the limit', async () => {
    const headers = await assertErrorAnswer(
      {
        method: HttpMethod.Put,
        path: CORE_SUITE.SettingsPath,
        body: JSON.stringify(CORE_SUITE.ValidChange).padEnd(
          Security.MaxBodyBytes + CORE_SUITE.One,
          CORE_SUITE.PaddingCharacter,
        ),
      },
      HttpStatus.PayloadTooLarge,
      CORE_SUITE.TooLargeMessage,
    );
    assert.equal(headers.get(CORE_SUITE.ConnectionHeader), CORE_SUITE.ConnectionClose);
  });

  it('accepts an empty body and rejects a malformed one on refresh and sync save', async () => {
    for (const requestPath of [CORE_SUITE.ModelsRefreshPath, CORE_SUITE.SyncSavePath]) {
      const answer = await sendRequest({ method: HttpMethod.Post, path: requestPath, body: CORE_SUITE.EmptyBody });
      assert.equal(answer.status, HttpStatus.Ok, requestPath);
      await assertErrorAnswer(
        { method: HttpMethod.Post, path: requestPath, body: CORE_SUITE.MalformedBody },
        HttpStatus.BadRequest,
        CORE_SUITE.MalformedMessage,
      );
    }
  });

  it('answers the protocol defaults and the world defaults', async () => {
    const protocol = await readOk(CORE_SUITE.ProtocolDefaultsPath);
    assert.notEqual(protocol.groups, undefined);
    assert.notEqual(protocol.sceneStyles, undefined);
    assert.notEqual(protocol.timeRollOdds, undefined);
    const worlds = await readOk(CORE_SUITE.WorldDefaultsPath);
    assert.notEqual(worlds.sets, undefined);
  });

  it('lists and refreshes the models through the catalog', async (testContext) => {
    const { modelCatalog } = shared.server;
    const listModels = testContext.mock.method(
      modelCatalog,
      modelCatalog.listModels.name,
      async () => CORE_SUITE.ModelsAnswer,
    );
    const listed = await readOk(CORE_SUITE.ModelsPath);
    assert.deepEqual(listed, CORE_SUITE.ModelsAnswer);
    const refreshed = await sendRequest({ method: HttpMethod.Post, path: CORE_SUITE.ModelsRefreshPath });
    assert.equal(refreshed.status, HttpStatus.Ok);
    assert.deepEqual(refreshed.body, CORE_SUITE.ModelsAnswer);
    assert.deepEqual(
      listModels.mock.calls.map((call) => call.arguments[CORE_SUITE.Zero].refresh),
      [false, true],
    );
  });

  it('answers local only to a sync save without a sync service', async () => {
    logCalls.length = CORE_SUITE.Zero;
    const answer = await sendRequest({ method: HttpMethod.Post, path: CORE_SUITE.SyncSavePath });
    assert.equal(answer.status, HttpStatus.Ok);
    assert.deepEqual(answer.body, {
      status: SyncStatus.LocalOnly,
      saved: false,
      message: CORE_SUITE.LocalOnlyMessage,
    });
    assert.equal(callsFor(CORE_SUITE.InfoLevel, CORE_SUITE.SyncScope).length, CORE_SUITE.One);
  });

  it('answers a saved sync push', async (testContext) => {
    const target = await startSyncServer(testContext, async () => ({
      status: SyncStatus.Saved,
      head: CORE_SUITE.Head,
    }));
    logCalls.length = CORE_SUITE.Zero;
    const answer = await sendRequest({ method: HttpMethod.Post, path: CORE_SUITE.SyncSavePath, target });
    assert.equal(answer.status, HttpStatus.Ok);
    assert.deepEqual(answer.body, { saved: true, status: SyncStatus.Saved, head: CORE_SUITE.Head });
    assert.equal(callsFor(CORE_SUITE.InfoLevel, CORE_SUITE.SyncScope).length, CORE_SUITE.One);
  });

  it('answers a conflicting sync push', async (testContext) => {
    const target = await startSyncServer(testContext, async () => ({
      status: SyncStatus.Conflict,
      message: CORE_SUITE.ConflictMessage,
    }));
    logCalls.length = CORE_SUITE.Zero;
    const answer = await sendRequest({ method: HttpMethod.Post, path: CORE_SUITE.SyncSavePath, target });
    assert.equal(answer.status, HttpStatus.Conflict);
    assert.deepEqual(answer.body, {
      status: SyncStatus.Conflict,
      saved: false,
      error: CORE_SUITE.ConflictMessage,
      message: CORE_SUITE.ConflictMessage,
    });
    assert.equal(callsFor(CORE_SUITE.WarnLevel, CORE_SUITE.SyncScope).length, CORE_SUITE.One);
  });

  it('logs a failing sync push once', async (testContext) => {
    const target = await startSyncServer(testContext, async () => {
      throw new Error(CORE_SUITE.PushFailureMessage);
    });
    logCalls.length = CORE_SUITE.Zero;
    const answer = await sendRequest({ method: HttpMethod.Post, path: CORE_SUITE.SyncSavePath, target });
    assert.equal(answer.status, HttpStatus.ServerError);
    assert.deepEqual(answer.body, { error: CORE_SUITE.PushFailureMessage });
    const syncCalls = callsFor(CORE_SUITE.ErrorLevel, CORE_SUITE.SyncScope);
    assert.equal(syncCalls.length, CORE_SUITE.One);
    const [[, , fields]] = syncCalls;
    assert.deepEqual(fields, { method: HttpMethod.Post, path: CORE_SUITE.SyncSavePath });
    assert.equal(callsFor(CORE_SUITE.ErrorLevel, CORE_SUITE.ErrorScope).length, CORE_SUITE.Zero);
  });

  it('logs a failing handler once without the query string', async (testContext) => {
    const { store } = shared.server;
    testContext.mock.method(store, store.getDailySpend.name, () => {
      throw new Error(CORE_SUITE.SpendFailureMessage);
    });
    logCalls.length = CORE_SUITE.Zero;
    await assertErrorAnswer(
      { method: HttpMethod.Get, path: CORE_SUITE.HealthQueryPath },
      HttpStatus.ServerError,
      CORE_SUITE.SpendFailureMessage,
    );
    const errorCalls = callsFor(CORE_SUITE.ErrorLevel, CORE_SUITE.ErrorScope);
    assert.equal(errorCalls.length, CORE_SUITE.One);
    const [[, , fields]] = errorCalls;
    assert.deepEqual(fields, {
      method: HttpMethod.Get,
      path: CORE_SUITE.HealthPath,
      statusCode: HttpStatus.ServerError,
    });
  });

  it('answers 405 with the security headers to a wrong method', async () => {
    const paths = [
      CORE_SUITE.HealthPath,
      CORE_SUITE.SettingsPath,
      CORE_SUITE.ProtocolDefaultsPath,
      CORE_SUITE.WorldDefaultsPath,
      CORE_SUITE.ModelsPath,
      CORE_SUITE.ModelsRefreshPath,
      CORE_SUITE.SyncSavePath,
    ];
    const expected = Object.entries(Security.SecurityHeaders);
    assert.equal(expected.length, CORE_SUITE.SecurityHeaderCount);
    for (const requestPath of paths) {
      const headers = await assertErrorAnswer(
        { method: HttpMethod.Delete, path: requestPath },
        HttpStatus.MethodNotAllowed,
        CORE_SUITE.MethodNotAllowedMessage,
      );
      for (const [name, value] of expected) {
        assert.equal(headers.get(name), value, `${requestPath}: ${name}`);
      }
    }
  });

  it('rejects bad constructor arguments', () => {
    const options = {
      store: shared.server.store,
      config: shared.config,
      serverLog: null,
      syncService: null,
      autoSync: null,
      getSyncStatus: null,
      modelCatalog: shared.server.modelCatalog,
      ruleDefaults: null,
      worldDefaults: null,
      streamRunner: null,
      modelChecks: null,
    };
    OptionsContract.assertRejectsBadOptions((candidate) => new HttpServices(candidate), options);
    assert.doesNotThrow(() => new CoreRoutes(new HttpServices(options)));
    for (const services of CORE_SUITE.NonServices) {
      assert.throws(() => new CoreRoutes(services), TypeError);
    }
  });
});
