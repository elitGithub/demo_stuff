import assert from 'node:assert/strict';
import { after, before, describe, it } from 'node:test';
import { HttpServices } from '../src/http/HttpServices.mjs';
import { Security } from '../src/http/Security.mjs';
import { HttpMethod } from '../src/http/enums/HttpMethod.mjs';
import { HttpStatus } from '../src/http/enums/HttpStatus.mjs';
import { CoreRoutes } from '../src/http/routes/CoreRoutes.mjs';
import { SqliteStore } from '../src/store/SqliteStore.mjs';
import { ImageModeration } from '../src/store/enums/ImageModeration.mjs';
import { ImageSafetyTolerance } from '../src/store/enums/ImageSafetyTolerance.mjs';
import { SceneStyle } from '../src/store/enums/SceneStyle.mjs';
import { SyncPushReason } from '../src/sync/SyncPushReason.mjs';
import { SyncStatus } from '../src/sync/SyncStatus.mjs';
import { OptionsContract } from './support/OptionsContract.mjs';
import { RouteTestServer } from './support/RouteTestServer.mjs';

const CORE_SUITE = Object.freeze({
  HealthPath: '/api/health',
  HealthQueryPath: '/api/health?x=1',
  SettingsPath: '/api/settings',
  ProtocolDefaultsPath: '/api/protocol/defaults',
  WorldDefaultsPath: '/api/protocol/world-defaults',
  ModelsPath: '/api/models',
  ModelsRefreshPath: '/api/models/refresh',
  SyncSavePath: '/api/sync/save',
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
  EnvApiKey: 'sk-routes-core-env-secret',
  EnvKeySource: 'env',
  HealthStatus: 'ok',
  LocalOnlyMessage: 'Cloud sync is not configured.',
  ConflictMessage: 'Another copy saved first.',
  Head: 'core-head',
  ModelsAnswer: Object.freeze({ marker: 'core-catalog-answer' }),
  SyncScope: 'sync.manual',
  TempPrefix: 'worlds-routes-core-test-',
});

let shared = null;

/**
 * @param {import('node:test').TestContext} testContext
 * @param {() => Promise<object>} answerManualPush
 * @returns {Promise<RouteTestServer>}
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
  return await RouteTestServer.startForTest(testContext, {
    tempPrefix: CORE_SUITE.TempPrefix,
    envApiKey: CORE_SUITE.EnvApiKey,
    serverOptions: { syncService },
  });
}

/**
 * @param {string} requestPath
 * @returns {Promise<object>}
 * @throws {Error}
 */
async function readOk(requestPath) {
  const answer = await shared.send({ method: HttpMethod.Get, path: requestPath });
  assert.equal(answer.status, HttpStatus.Ok, requestPath);
  return answer.body;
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
    shared = await RouteTestServer.start({ tempPrefix: CORE_SUITE.TempPrefix, envApiKey: CORE_SUITE.EnvApiKey });
  });

  after(async () => {
    if (shared !== null) {
      await shared.stop();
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
    const written = await shared.send({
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
      [{ openRouterApiKey: RouteTestServer.Sample.One }, CORE_SUITE.ApiKeyTypeMessage],
      [{ openRouterApiKey: CORE_SUITE.ControlKey }, CORE_SUITE.ApiKeyCharactersMessage],
      [{ openRouterApiKey: CORE_SUITE.SpacedKey }, CORE_SUITE.ApiKeyWhitespaceMessage],
      [{ sceneStyles: null }, CORE_SUITE.SceneStylesTypeMessage],
      [{ sceneStyles: { [CORE_SUITE.UnknownStyle]: CORE_SUITE.StyleText } }, CORE_SUITE.UnknownStyleMessage],
      [
        { sceneStyles: { [editableStyle]: RouteTestServer.Sample.One } },
        `${CORE_SUITE.StylePrefix}${editableStyle}${CORE_SUITE.StyleNotStringSuffix}`,
      ],
      [{ avatarImageModel: RouteTestServer.Sample.One }, CORE_SUITE.AvatarModelTypeMessage],
      [{ avatarImageModel: CORE_SUITE.LineBreakModelId }, CORE_SUITE.AvatarModelCharactersMessage],
      [{ avatarImageModel: CORE_SUITE.InvalidModelId }, CORE_SUITE.AvatarModelIdMessage],
      [{ sceneImageModel: RouteTestServer.Sample.One }, CORE_SUITE.SceneModelTypeMessage],
      [{ imageModeration: RouteTestServer.Sample.One }, SqliteStore.Settings.ImageModerationTypeError],
      [{ imageModeration: CORE_SUITE.UnknownKey }, SqliteStore.Settings.ImageModerationRangeError],
      [{ imageSafetyTolerance: CORE_SUITE.UnknownKey }, SqliteStore.Settings.ImageSafetyToleranceTypeError],
      [
        { imageSafetyTolerance: ImageSafetyTolerance.Max + RouteTestServer.Sample.One },
        SqliteStore.Settings.ImageSafetyToleranceRangeError,
      ],
    ];
    assert.ok(!ImageModeration.AllValues.includes(CORE_SUITE.UnknownKey));
    const before = storedSettings();
    for (const [change, message] of rejected) {
      await shared.assertErrorAnswer(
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
        { openRouterApiKey: RouteTestServer.Sample.One, sceneStyles: null },
        CORE_SUITE.ApiKeyTypeMessage,
      ],
      [
        { sceneStyles: null, avatarImageModel: RouteTestServer.Sample.One },
        CORE_SUITE.SceneStylesTypeMessage,
      ],
      [
        { avatarImageModel: RouteTestServer.Sample.One, sceneImageModel: RouteTestServer.Sample.One },
        CORE_SUITE.AvatarModelTypeMessage,
      ],
      [
        { sceneImageModel: RouteTestServer.Sample.One, imageModeration: RouteTestServer.Sample.One },
        CORE_SUITE.SceneModelTypeMessage,
      ],
      [
        { imageModeration: RouteTestServer.Sample.One, imageSafetyTolerance: CORE_SUITE.UnknownKey },
        SqliteStore.Settings.ImageModerationTypeError,
      ],
    ];
    for (const [change, message] of ordered) {
      await shared.assertErrorAnswer(
        { method: HttpMethod.Put, path: CORE_SUITE.SettingsPath, body: JSON.stringify(change) },
        HttpStatus.BadRequest,
        message,
      );
    }
  });

  it('rejects an unknown settings key', async () => {
    await shared.assertErrorAnswer(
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
    shared.clearLog();
    await shared.assertErrorAnswer(
      {
        method: HttpMethod.Put,
        path: CORE_SUITE.SettingsPath,
        body: JSON.stringify({ openRouterApiKey: CORE_SUITE.CandidateKey }),
      },
      HttpStatus.ServerError,
      `${CORE_SUITE.UpdateFailurePrefix}${RouteTestServer.Text.Redacted}`,
    );
    const [, , , , extraSecrets] = shared.assertSingleHttpError({
      method: HttpMethod.Put,
      path: CORE_SUITE.SettingsPath,
      statusCode: HttpStatus.ServerError,
    });
    assert.ok(extraSecrets.includes(CORE_SUITE.CandidateKey));
  });

  it('holds the settings body to the JSON rules', async () => {
    const rejected = [
      [RouteTestServer.Sample.EmptyBody, RouteTestServer.Text.EmptyBody],
      [RouteTestServer.Sample.MalformedBody, RouteTestServer.Text.Malformed],
      [RouteTestServer.Sample.ArrayBody, RouteTestServer.Text.NotObject],
    ];
    for (const [body, message] of rejected) {
      await shared.assertErrorAnswer(
        { method: HttpMethod.Put, path: CORE_SUITE.SettingsPath, body },
        HttpStatus.BadRequest,
        message,
      );
    }
    const accepted = [
      { change: CORE_SUITE.ThirdChange },
      { change: CORE_SUITE.SecondChange, contentType: RouteTestServer.Sample.TextMime },
    ];
    for (const { change, contentType } of accepted) {
      const answer = await shared.send({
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
    await shared.assertPastLimitCloses(HttpMethod.Put, CORE_SUITE.SettingsPath, Security.MaxBodyBytes);
  });

  it('accepts an empty body and rejects a malformed one on refresh and sync save', async () => {
    for (const requestPath of [CORE_SUITE.ModelsRefreshPath, CORE_SUITE.SyncSavePath]) {
      const answer = await shared.send({ method: HttpMethod.Post, path: requestPath, body: RouteTestServer.Sample.EmptyBody });
      assert.equal(answer.status, HttpStatus.Ok, requestPath);
      await shared.assertErrorAnswer(
        { method: HttpMethod.Post, path: requestPath, body: RouteTestServer.Sample.MalformedBody },
        HttpStatus.BadRequest,
        RouteTestServer.Text.Malformed,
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
    const refreshed = await shared.send({ method: HttpMethod.Post, path: CORE_SUITE.ModelsRefreshPath });
    assert.equal(refreshed.status, HttpStatus.Ok);
    assert.deepEqual(refreshed.body, CORE_SUITE.ModelsAnswer);
    assert.deepEqual(
      listModels.mock.calls.map((call) => call.arguments[RouteTestServer.Sample.Zero].refresh),
      [false, true],
    );
  });

  it('answers local only to a sync save without a sync service', async () => {
    shared.clearLog();
    const answer = await shared.send({ method: HttpMethod.Post, path: CORE_SUITE.SyncSavePath });
    assert.equal(answer.status, HttpStatus.Ok);
    assert.deepEqual(answer.body, {
      status: SyncStatus.LocalOnly,
      saved: false,
      message: CORE_SUITE.LocalOnlyMessage,
    });
    assert.equal(shared.callsFor(RouteTestServer.Level.Info, CORE_SUITE.SyncScope).length, RouteTestServer.Sample.One);
  });

  it('answers a saved sync push', async (testContext) => {
    const target = await startSyncServer(testContext, async () => ({
      status: SyncStatus.Saved,
      head: CORE_SUITE.Head,
    }));
    target.clearLog();
    const answer = await target.send({ method: HttpMethod.Post, path: CORE_SUITE.SyncSavePath });
    assert.equal(answer.status, HttpStatus.Ok);
    assert.deepEqual(answer.body, { saved: true, status: SyncStatus.Saved, head: CORE_SUITE.Head });
    assert.equal(target.callsFor(RouteTestServer.Level.Info, CORE_SUITE.SyncScope).length, RouteTestServer.Sample.One);
  });

  it('answers a conflicting sync push', async (testContext) => {
    const target = await startSyncServer(testContext, async () => ({
      status: SyncStatus.Conflict,
      message: CORE_SUITE.ConflictMessage,
    }));
    target.clearLog();
    const answer = await target.send({ method: HttpMethod.Post, path: CORE_SUITE.SyncSavePath });
    assert.equal(answer.status, HttpStatus.Conflict);
    assert.deepEqual(answer.body, {
      status: SyncStatus.Conflict,
      saved: false,
      error: CORE_SUITE.ConflictMessage,
      message: CORE_SUITE.ConflictMessage,
    });
    assert.equal(target.callsFor(RouteTestServer.Level.Warn, CORE_SUITE.SyncScope).length, RouteTestServer.Sample.One);
  });

  it('logs a failing sync push once', async (testContext) => {
    const target = await startSyncServer(testContext, async () => {
      throw new Error(CORE_SUITE.PushFailureMessage);
    });
    target.clearLog();
    const answer = await target.send({ method: HttpMethod.Post, path: CORE_SUITE.SyncSavePath });
    assert.equal(answer.status, HttpStatus.ServerError);
    assert.deepEqual(answer.body, { error: CORE_SUITE.PushFailureMessage });
    const syncCalls = target.callsFor(RouteTestServer.Level.Error, CORE_SUITE.SyncScope);
    assert.equal(syncCalls.length, RouteTestServer.Sample.One);
    const [[, , fields]] = syncCalls;
    assert.deepEqual(fields, { method: HttpMethod.Post, path: CORE_SUITE.SyncSavePath });
    assert.equal(target.callsFor(RouteTestServer.Level.Error, RouteTestServer.ErrorScope).length, RouteTestServer.Sample.Zero);
  });

  it('logs a failing handler once without the query string', async (testContext) => {
    const { store } = shared.server;
    testContext.mock.method(store, store.getDailySpend.name, () => {
      throw new Error(CORE_SUITE.SpendFailureMessage);
    });
    shared.clearLog();
    await shared.assertErrorAnswer(
      { method: HttpMethod.Get, path: CORE_SUITE.HealthQueryPath },
      HttpStatus.ServerError,
      CORE_SUITE.SpendFailureMessage,
    );
    shared.assertSingleHttpError({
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
    for (const requestPath of paths) {
      const headers = await shared.assertErrorAnswer(
        { method: HttpMethod.Delete, path: requestPath },
        HttpStatus.MethodNotAllowed,
        RouteTestServer.Text.MethodNotAllowed,
      );
      RouteTestServer.assertSecurityHeaders(headers);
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
    RouteTestServer.assertRequiresServices((services) => new CoreRoutes(services));
  });
});
