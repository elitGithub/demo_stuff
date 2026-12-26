import assert from 'node:assert/strict';
import diagnosticsChannel from 'node:diagnostics_channel';
import { once } from 'node:events';
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { Readable } from 'node:stream';
import consumers from 'node:stream/consumers';
import { TurnEngine } from '../../src/engine/TurnEngine.mjs';
import { ErrorAnswer } from '../../src/http/ErrorAnswer.mjs';
import { HttpServices } from '../../src/http/HttpServices.mjs';
import { OptionsCheck } from '../../src/http/OptionsCheck.mjs';
import { RequestContext } from '../../src/http/RequestContext.mjs';
import { RouteApp } from '../../src/http/RouteApp.mjs';
import { RouteTable } from '../../src/http/RouteTable.mjs';
import { SecretRedactor } from '../../src/http/SecretRedactor.mjs';
import { Security } from '../../src/http/Security.mjs';
import { HttpMethod } from '../../src/http/enums/HttpMethod.mjs';
import { HttpStatus } from '../../src/http/enums/HttpStatus.mjs';
import { RouteBucket } from '../../src/http/enums/RouteBucket.mjs';
import { WorldsServer } from '../../src/server.mjs';
import { CampaignModelSettings } from '../../src/store/CampaignModelSettings.mjs';
import { WorldStateStore } from '../../src/store/WorldStateStore.mjs';
import { CampaignType } from '../../src/store/enums/CampaignType.mjs';
import { CharacterTier } from '../../src/store/enums/CharacterTier.mjs';
import { EntityRefKind } from '../../src/store/enums/EntityRefKind.mjs';
import { SpeakerType } from '../../src/store/enums/SpeakerType.mjs';
import { TurnMode } from '../../src/store/enums/TurnMode.mjs';
import { createFakeModelCatalog } from './createFakeModelCatalog.mjs';
import { HeldModelClient } from './HeldModelClient.mjs';
import { OptionsContract } from './OptionsContract.mjs';
import { RecordingRateLimiter } from './RecordingRateLimiter.mjs';

export class RouteTestServer {
  static Level = Object.freeze({ Info: 'info', Warn: 'warn', Error: 'error' });

  static ErrorScope = 'http.error';

  static CampaignsPath = '/api/campaigns';

  static EncodedIdCases = Object.freeze([Object.freeze(['a%20b', 'a b']), Object.freeze(['a%2Fb', 'a/b'])]);

  static ResponseCloseEvent = 'close';

  static Text = Object.freeze({
    Malformed: 'Malformed JSON request body.',
    NotObject: 'Request body must be a JSON object.',
    EmptyBody: 'Request body must not be empty.',
    TooLarge: 'Request body exceeds maximum allowed size.',
    MethodNotAllowed: 'Method not allowed.',
    Limit: 'limit must be an integer between 1 and 50.',
    Cursor: 'after cursor must not be empty.',
    Redacted: '[REDACTED]',
    UnsupportedPrefix: 'Unsupported ',
    UnsupportedFieldJoin: ' field: ',
    NotAvailableForSolo: 'Not available for solo campaigns.',
    CampaignNotFoundPrefix: 'Campaign not found: ',
    Busy: 'Something else is running for this campaign. Try again when it has finished.',
    PinnedStyle: 'sceneState.pinnedStyle must be null or a valid SceneStyle.',
    SceneStyle: 'sceneState.style must be a valid SceneStyle.',
    ModelsNotObject: 'models must be an object.',
    TextType: 'text must be a string.',
    ModelBlocked: 'The availability stand-in blocked the model.',
    KnowerEntry: 'Each knower must be a non-empty string or a valid knower object.',
    MissingFrom: 'Missing required endpoint: from',
    MissingTo: 'Missing required endpoint: to',
    FromTuple: 'from requires non-empty kind, ref, and label.',
    ToConflict: 'Specify either to or toKind/toRef/toLabel, not both.',
    EmptyPatch: 'At least one field must be provided.',
    Page: 'page must be an integer between 1 and 9007199254740991.',
    PageSize: 'pageSize must be an integer between 1 and 200.',
    UnsupportedRelationshipParam: 'Unsupported relationships query parameter: bogus',
    RateLimited: 'Rate limit exceeded. Try again shortly.',
  });

  static #TextMime = 'text/plain';

  static Sample = Object.freeze({
    JsonMime: 'application/json',
    TextMime: RouteTestServer.#TextMime,
    ContentTypesWithoutJson: Object.freeze([undefined, RouteTestServer.#TextMime]),
    BogusCampaignId: 'missing-campaign-id',
    ContentTypeHeader: 'Content-Type',
    OriginHeader: 'Origin',
    CsrfHeader: 'X-Worlds-CSRF',
    MalformedBody: '{"name":',
    ArrayBody: '[]',
    EmptyObjectBody: '{}',
    EmptyBody: '',
    UnknownKey: 'routesUnknownKey',
    QueryPrefix: '?q=',
    ZeroLimitQuery: '?limit=0',
    EmptyCursorQuery: '?after=',
    FailingListQuery: '?limit=5',
    ListFailurePrefix: 'Listing failed for ',
    DuplicateSuffix: '/duplicate',
    UnknownStyle: 'opera',
    NarratorSlug: 'narrator',
    Zero: 0,
    One: 1,
    PngMime: 'image/png',
    AvatarSuffix: '/avatar',
    GenerateSuffix: '/generate',
    AvatarLabel: 'avatar',
    AvatarBodyLimitBytes: 384 * 1024,
    FlakyModel: 'flaky/model',
    FlakyWarningSuffix: ' could not be checked: HTTP 500.',
    EventStreamMime: 'text/event-stream; charset=utf-8',
    ErrorEvent: 'error',
    StreamErrorScope: 'sse.error',
    PageQuery: '?limit=1',
    LimitPastMaximumQuery: '?limit=51',
    LimitNotNumberQuery: '?limit=many',
    AfterQueryPrefix: '&after=',
    BlankText: '   ',
    FillCharacter: 'a',
    EncodedBlank: '%20%20',
    StatusQueryPrefix: '?status=',
    BogusWord: 'bogus',
    PlayerName: 'Gamel',
    OtherName: 'Lize',
    RelationshipsSegment: 'relationships',
    UnknownParamQuery: '?bogus=1',
    ControlQuery: '%07',
    ZeroPageAndSizeQuery: '?page=0&pageSize=0',
    ZeroPageSizeQuery: '?pageSize=0',
    PastPageSizeQuery: '?pageSize=201',
    PageSizeLimitQuery: '?page=1&pageSize=200',
    SecondOfOneQuery: '?page=2&pageSize=1',
    RetryAfterHeader: 'Retry-After',
    RetryAfterSeconds: 7,
  });

  static #Settings = Object.freeze({
    NonServices: Object.freeze([
      undefined,
      null,
      'text',
      Object.freeze({}),
      Object.freeze({ store: Object.freeze({}) }),
    ]),
    SecurityHeaderCount: 5,
    SingleCall: 1,
    PartKeys: Object.freeze(['server', 'config', 'tempRoot', 'rateLimiter', 'logCalls']),
    PartLabel: 'RouteTestServer',
    StartKeys: Object.freeze(['tempPrefix', 'envApiKey', 'serverOptions']),
    StartLabel: 'RouteTestServer.start',
    RequestKeys: Object.freeze(['method', 'path', 'body', 'contentType', 'headers', 'signal']),
    RequestLabel: 'RouteTestServer request',
    AsWrittenKeys: Object.freeze(['method', 'path', 'headers']),
    AnyPort: 0,
    LoopbackHost: '127.0.0.1',
    HttpPrefix: 'http://',
    ListeningEvent: 'listening',
    ResponseEvent: 'response',
    EmptyLength: 0,
    BytesPastLimit: 1,
    LocalDirName: 'local',
    DbFileName: 'worlds.sqlite',
    SecretsFileName: 'secrets.json',
    SyncStateFileName: 'sync-state.json',
    ConflictsDirName: 'conflicts',
    NoNetworkMessage: 'The route test server never reaches the network.',
    ConnectionHeader: 'Connection',
    ConnectionClose: 'close',
    PaddingCharacter: ' ',
    NarratorName: 'Narrator',
    UserText: 'Hello.',
    AssistantText: 'Hi.',
    TurnsSegment: 'turns',
    SharedOperationSegment: 'muse/replies',
    HeldModels: Object.freeze(Object.fromEntries([
      CampaignModelSettings.Settings.SlotNames.Director,
      CampaignModelSettings.Settings.SlotNames.Composer,
      CampaignModelSettings.Settings.SlotNames.Muse,
    ].map((slotName) => [slotName, 'fake/held']))),
    EndedEarlyPrefix: 'The held request ended before any model call arrived: ',
    AnswerJoin: ' ',
    PngHeaderBytes: Object.freeze([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0x00]),
    PngPaddingBytes: 12,
    PngFillByte: 0x41,
    Base64: 'base64',
    VersionQueryPrefix: '?v=',
    CacheControlHeader: 'Cache-Control',
    NoStore: 'no-store',
    Immutable: 'private, max-age=31536000, immutable',
    ContentLengthHeader: 'Content-Length',
    ETagHeader: 'ETag',
    IfNoneMatchHeader: 'If-None-Match',
    ImageModel: 'fake/image-model',
    GeneratePrompt: 'Painterly portrait of a wandering scholar.',
    GeneratedData: 'Z2VuZXJhdGVk',
    GeneratedUsage: Object.freeze({ promptTokens: 3 }),
    StandInMessage: 'The client stand-in only generates images.',
    EventSeparator: '\n\n',
    LineSeparator: '\n',
    EventPrefix: 'event: ',
    DataPrefix: 'data: ',
    RequestStartChannel: 'http.server.request.start',
  });

  static #offlineClient = new Proxy(
    {},
    {
      /**
       * @returns {() => Promise<never>}
       * @throws {Error}
       */
      get() {
        /**
         * @returns {Promise<never>}
         * @throws {Error}
         */
        return async () => {
          throw new Error(RouteTestServer.#Settings.NoNetworkMessage);
        };
      },
    },
  );

  server;

  config;

  tempRoot;

  rateLimiter;

  #logCalls;

  #heldClient;

  #heldAnswers;

  /**
   * @param {{server: WorldsServer, config: object, tempRoot: string, rateLimiter: RecordingRateLimiter, logCalls: unknown[][]}} parts
   * @throws {TypeError}
   */
  constructor(parts) {
    const settings = RouteTestServer.#Settings;
    OptionsCheck.assert(parts, settings.PartKeys, settings.PartLabel);
    const { server, config, tempRoot, rateLimiter, logCalls } = parts;
    this.server = server;
    this.config = config;
    this.tempRoot = tempRoot;
    this.rateLimiter = rateLimiter;
    this.#logCalls = logCalls;
  }

  /**
   * @param {unknown} value
   * @returns {unknown}
   * @throws {TypeError | SyntaxError}
   */
  static asJson(value) {
    return JSON.parse(JSON.stringify(value));
  }

  /**
   * @param {string} tempRoot
   * @param {string} envApiKey
   * @returns {Readonly<{port: number, rootDir: string, localDir: string, dbPath: string, secretsPath: string, syncStatePath: string, conflictsDir: string, envApiKey: string, r2: null}>}
   */
  static createConfig(tempRoot, envApiKey) {
    const settings = RouteTestServer.#Settings;
    const localDir = path.join(tempRoot, settings.LocalDirName);
    return Object.freeze({
      port: settings.AnyPort,
      rootDir: tempRoot,
      localDir,
      dbPath: path.join(localDir, settings.DbFileName),
      secretsPath: path.join(localDir, settings.SecretsFileName),
      syncStatePath: path.join(localDir, settings.SyncStateFileName),
      conflictsDir: path.join(localDir, settings.ConflictsDirName),
      envApiKey,
      r2: null,
    });
  }

  /**
   * @param {{tempPrefix: string, envApiKey: string, serverOptions?: object}} options
   * @returns {Promise<RouteTestServer>}
   * @throws {Error}
   */
  static async start(options) {
    const settings = RouteTestServer.#Settings;
    OptionsCheck.assert(options, settings.StartKeys, settings.StartLabel);
    const { tempPrefix, envApiKey, serverOptions = {} } = options;
    const tempRoot = fs.mkdtempSync(path.join(os.tmpdir(), tempPrefix));
    const rateLimiter = new RecordingRateLimiter();
    const logCalls = [];
    const serverLog = Object.freeze({
      info: RouteTestServer.#recordLevel(logCalls, RouteTestServer.Level.Info),
      warn: RouteTestServer.#recordLevel(logCalls, RouteTestServer.Level.Warn),
      error: RouteTestServer.#recordLevel(logCalls, RouteTestServer.Level.Error),
    });
    const createOptions = {
      config: RouteTestServer.createConfig(tempRoot, envApiKey),
      client: RouteTestServer.#offlineClient,
      modelCatalog: createFakeModelCatalog().catalog,
      rateLimiter,
      serverLog,
      ...serverOptions,
    };
    let server = null;
    try {
      server = await WorldsServer.create(createOptions);
      await server.start();
    } catch (startError) {
      await RouteTestServer.#stopAndRemove(server, tempRoot);
      throw startError;
    }
    return new RouteTestServer({ server, config: createOptions.config, tempRoot, rateLimiter, logCalls });
  }

  /**
   * @param {import('node:test').TestContext} testContext
   * @param {{tempPrefix: string, envApiKey: string, serverOptions?: object}} options
   * @returns {Promise<RouteTestServer>}
   * @throws {Error}
   */
  static async startForTest(testContext, options) {
    const running = await RouteTestServer.start(options);
    testContext.after(async () => {
      await running.stop();
    });
    return running;
  }

  /**
   * @param {import('node:test').TestContext} testContext
   * @param {{tempPrefix: string, envApiKey: string, serverOptions?: object}} options
   * @returns {Promise<RouteTestServer>}
   * @throws {Error}
   */
  static async startHeldForTest(testContext, options) {
    const heldClient = new HeldModelClient();
    const heldAnswers = [];
    testContext.after(async () => {
      heldClient.release();
      await Promise.all(heldAnswers);
    });
    const running = await RouteTestServer.startForTest(testContext, {
      ...options,
      serverOptions: { ...options.serverOptions, client: heldClient },
    });
    running.#heldClient = heldClient;
    running.#heldAnswers = heldAnswers;
    return running;
  }

  /**
   * @param {import('node:test').Mock<Function>} standIn
   * @returns {Record<string, unknown>}
   * @throws {assert.AssertionError}
   */
  static lastReceived(standIn) {
    const [options] = standIn.mock.calls.at(-RouteTestServer.Sample.One).arguments;
    const { signal, ...received } = options;
    assert.ok(signal instanceof AbortSignal);
    return received;
  }

  /**
   * @param {import('node:test').TestContext} testContext
   * @param {{tempPrefix: string, envApiKey: string, serverOptions?: object}} options
   * @returns {Promise<RouteTestServer>}
   * @throws {Error}
   */
  static async startFlakyCatalogForTest(testContext, options) {
    const { catalog } = createFakeModelCatalog({
      answerProvider: () => new Response(null, { status: HttpStatus.ServerError }),
    });
    return await RouteTestServer.startForTest(testContext, {
      ...options,
      serverOptions: { ...options.serverOptions, modelCatalog: catalog },
    });
  }

  /**
   * @param {import('node:test').TestContext} testContext
   * @param {import('../../src/http/RouteApp.mjs').RouteApp} app
   * @param {import('../../src/http/RouteTable.mjs').RouteTable} table
   * @returns {Promise<string>}
   * @throws {Error}
   */
  static async serveRouteApp(testContext, app, table) {
    const settings = RouteTestServer.#Settings;
    const origin = `${settings.HttpPrefix}${settings.LoopbackHost}`;
    const server = http.createServer((rawRequest, rawResponse) => {
      const url = new URL(rawRequest.url, origin);
      const context = new RequestContext({
        method: rawRequest.method,
        pathname: url.pathname,
        search: url.search,
        searchParams: url.searchParams,
        table,
      });
      app.dispatch(rawRequest, rawResponse, context).catch(() => {
        rawResponse.destroy();
      });
    });
    testContext.after(() => {
      server.close();
      server.closeAllConnections();
    });
    server.listen(settings.AnyPort, settings.LoopbackHost);
    await once(server, settings.ListeningEvent);
    return `${origin}:${server.address().port}`;
  }

  /**
   * @param {WorldsServer | null} server
   * @param {string} tempRoot
   * @returns {Promise<void>}
   * @throws {Error}
   */
  static async #stopAndRemove(server, tempRoot) {
    try {
      if (server !== null) {
        await server.stop();
      }
    } finally {
      fs.rmSync(tempRoot, { recursive: true, force: true });
    }
  }

  /**
   * @param {{id: string, name: string}} character
   * @returns {{knowerKind: string, knowerRef: string, knowerLabel: string}}
   */
  static knowerOf(character) {
    return { knowerKind: EntityRefKind.Character, knowerRef: character.id, knowerLabel: character.name };
  }

  /**
   * @param {{Settings: {UnknownMessage: string}}} enumeration
   * @param {string} [value]
   * @returns {string}
   */
  static unknownValueMessage(enumeration, value = RouteTestServer.Sample.BogusWord) {
    return `${enumeration.Settings.UnknownMessage}${value}`;
  }

  /**
   * @param {import('node:test').TestContext} testContext
   * @param {string} methodName
   * @returns {(campaignId: string) => void}
   */
  static watchBookkeepingWait(testContext, methodName) {
    const sample = RouteTestServer.Sample;
    const { prototype } = TurnEngine;
    const waiting = testContext.mock.method(prototype, prototype.awaitBookkeeping.name);
    const original = WorldStateStore.prototype[methodName];
    const waitsBeforeWrite = [];

    /**
     * @param {...unknown} received
     * @returns {unknown}
     * @throws {Error}
     */
    function watched(...received) {
      waitsBeforeWrite.push(waiting.mock.callCount());
      return original.apply(this, received);
    }
    const writing = testContext.mock.method(WorldStateStore.prototype, methodName, watched);
    return (campaignId) => {
      assert.deepEqual(waitsBeforeWrite, [sample.One]);
      assert.equal(waiting.mock.callCount(), sample.One);
      assert.equal(waiting.mock.calls.at(-sample.One).arguments[sample.Zero], campaignId);
      writing.mock.restore();
      waiting.mock.restore();
    };
  }

  /**
   * @param {() => unknown} action
   * @param {number} statusCode
   * @param {string} message
   * @returns {void}
   * @throws {assert.AssertionError}
   */
  static assertHttpThrow(action, statusCode, message) {
    assert.throws(action, { name: Error.name, statusCode, message });
  }

  /**
   * @param {string} campaignId
   * @param {string} segment
   * @returns {string}
   */
  static collectionPath(campaignId, segment) {
    return `${RouteTestServer.CampaignsPath}/${campaignId}/${segment}`;
  }

  /**
   * @param {string} campaignId
   * @param {string} segment
   * @param {string} itemId
   * @returns {string}
   */
  static itemPath(campaignId, segment, itemId) {
    return `${RouteTestServer.collectionPath(campaignId, segment)}/${itemId}`;
  }

  /**
   * @param {{items: Array<{id: string}>}} listed
   * @returns {string[]}
   */
  static listedIds(listed) {
    return listed.items.map((item) => item.id);
  }

  /**
   * @param {import('../../src/store/SqliteStore.mjs').SqliteStore} store
   * @param {string} campaignId
   * @param {string} name
   * @param {object} [fields]
   * @returns {object}
   * @throws {Error}
   */
  static createMainCharacter(store, campaignId, name, fields = {}) {
    return store.createCharacter(campaignId, {
      slug: name.toLowerCase(),
      name,
      tier: CharacterTier.Main,
      ...fields,
    });
  }

  /**
   * @param {import('../../src/store/SqliteStore.mjs').SqliteStore} store
   * @param {string} campaignId
   * @param {string} name
   * @returns {object}
   * @throws {Error}
   */
  static createPlayerCharacter(store, campaignId, name) {
    const player = RouteTestServer.createMainCharacter(store, campaignId, name, { isPlayer: true });
    store.updateCampaign(campaignId, { playerCharacterId: player.id });
    return player;
  }

  /**
   * @param {string} requestPath
   * @param {object} [fields]
   * @returns {{method: string, path: string, body: string}}
   */
  static postRequest(requestPath, fields = {}) {
    return { method: HttpMethod.Post, path: requestPath, body: JSON.stringify(fields) };
  }

  /**
   * @param {string} requestPath
   * @param {object} fields
   * @returns {{method: string, path: string, body: string}}
   */
  static patchRequest(requestPath, fields) {
    return { method: HttpMethod.Patch, path: requestPath, body: JSON.stringify(fields) };
  }

  /**
   * @param {import('../../src/store/SqliteStore.mjs').SqliteStore} store
   * @param {string} campaignId
   * @returns {object}
   * @throws {Error}
   */
  static commitNarratorTurnPair(store, campaignId) {
    const settings = RouteTestServer.#Settings;
    const narratorBeat = { speakerType: SpeakerType.Narrator, characterId: null, speakerName: settings.NarratorName };
    return store.commitTurnPair({
      campaignId,
      userTurn: { mode: TurnMode.Normal, rawText: settings.UserText },
      userBeat: { ...narratorBeat, text: settings.UserText },
      assistantTurn: { mode: TurnMode.Normal, rawText: settings.AssistantText },
      assistantBeats: [{ ...narratorBeat, text: settings.AssistantText }],
      nextSceneState: store.getCampaign(campaignId).sceneState,
    });
  }

  /**
   * @param {string} label
   * @param {string} [key]
   * @returns {string}
   */
  static unsupportedMessage(label, key = RouteTestServer.Sample.UnknownKey) {
    const text = RouteTestServer.Text;
    return `${text.UnsupportedPrefix}${label}${text.UnsupportedFieldJoin}${key}`;
  }

  /**
   * @param {...string} bodyTexts
   * @returns {Readable & {headers: Record<string, string>}}
   */
  static bodyRequest(...bodyTexts) {
    const chunks = bodyTexts.map((bodyText) => Buffer.from(bodyText));
    return Object.assign(Readable.from(chunks), { headers: {} });
  }

  /**
   * @param {number} byteLength
   * @param {string} [body]
   * @returns {string}
   */
  static paddedBody(byteLength, body = RouteTestServer.Sample.EmptyObjectBody) {
    const settings = RouteTestServer.#Settings;
    return body.padEnd(byteLength, settings.PaddingCharacter);
  }

  /**
   * @returns {Buffer}
   */
  static avatarBytes() {
    const settings = RouteTestServer.#Settings;
    return Buffer.concat([
      Buffer.from(settings.PngHeaderBytes),
      Buffer.alloc(settings.PngPaddingBytes, settings.PngFillByte),
    ]);
  }

  /**
   * @returns {string}
   */
  static avatarUploadBody() {
    return JSON.stringify({
      mimeType: RouteTestServer.Sample.PngMime,
      dataBase64: RouteTestServer.avatarBytes().toString(RouteTestServer.#Settings.Base64),
    });
  }

  /**
   * @param {Array<Record<string, unknown>>} recordedOptions
   * @returns {object}
   * @throws {Error}
   */
  static imageClient(recordedOptions) {
    const settings = RouteTestServer.#Settings;

    /**
     * @returns {Promise<never>}
     * @throws {Error}
     */
    const refuse = async () => {
      throw new Error(settings.StandInMessage);
    };
    return {
      complete: refuse,
      stream: refuse,
      /**
       * @param {Record<string, unknown>} options
       * @returns {Promise<object>}
       */
      async generateImage(options) {
        recordedOptions.push(options);
        return {
          mimeType: RouteTestServer.Sample.PngMime,
          dataBase64: settings.GeneratedData,
          model: options.model,
          usage: settings.GeneratedUsage,
        };
      },
    };
  }

  /**
   * @param {(options: Record<string, unknown>) => Promise<object>} complete
   * @returns {object}
   */
  static completingClient(complete) {
    return { ...RouteTestServer.imageClient([]), complete };
  }

  /**
   * @param {string} text
   * @returns {{text: string, spendId: null, truncated: boolean}}
   */
  static textCompletion(text) {
    return { text, spendId: null, truncated: false };
  }

  /**
   * @param {import('../../src/store/SqliteStore.mjs').SqliteStore} store
   * @param {string} campaignId
   * @param {{characterId: string, model: string}} options
   * @returns {{round: {id: string}, rows: Array<{id: string}>}}
   * @throws {Error}
   */
  static openBrainRound(store, campaignId, { characterId, model }) {
    return store.createBrainRound(campaignId, {
      model,
      toSeq: RouteTestServer.Sample.Zero,
      characters: [{ characterId, fromSeq: RouteTestServer.Sample.Zero, draft: false }],
    });
  }

  /**
   * @param {Headers} headers
   * @param {string[]} [skippedNames]
   * @param {string} [label]
   * @returns {void}
   * @throws {assert.AssertionError}
   */
  static assertSecurityHeaders(headers, skippedNames = [], label) {
    const expected = Object.entries(Security.SecurityHeaders);
    assert.equal(expected.length, RouteTestServer.#Settings.SecurityHeaderCount, label);
    for (const [name, value] of expected) {
      if (!skippedNames.includes(name)) {
        assert.equal(headers.get(name), value, label === undefined ? name : `${label}: ${name}`);
      }
    }
  }

  /**
   * @param {import('../../src/http/RouteApp.mjs').RouteApp} app
   * @returns {RouteTable}
   * @throws {TypeError | RangeError}
   */
  static createBareTable(app) {
    return new RouteTable({ app, errorAnswer: Object.freeze({}), rateLimiter: new RecordingRateLimiter() });
  }

  /**
   * @param {import('node:test').TestContext} testContext
   * @param {import('../../src/http/RateLimiter.mjs').RateLimiter} rateLimiter
   * @returns {import('node:test').Mock<Function>}
   */
  static refuseEveryRequest(testContext, rateLimiter) {
    const sample = RouteTestServer.Sample;
    return testContext.mock.method(rateLimiter, rateLimiter.consume.name, () => ({
      allowed: false,
      retryAfterSeconds: sample.RetryAfterSeconds,
      remaining: sample.Zero,
    }));
  }

  /**
   * @param {Response} response
   * @returns {Promise<void>}
   * @throws {assert.AssertionError | SyntaxError}
   */
  static async assertRateLimited(response) {
    const sample = RouteTestServer.Sample;
    assert.equal(response.status, HttpStatus.TooManyRequests, response.url);
    assert.deepEqual(await response.json(), { error: RouteTestServer.Text.RateLimited }, response.url);
    assert.equal(response.headers.get(sample.RetryAfterHeader), String(sample.RetryAfterSeconds), response.url);
    RouteTestServer.assertSecurityHeaders(response.headers);
  }

  /**
   * @param {new (services: HttpServices) => object} RouteClass
   * @param {Readonly<Record<string, unknown>>} serviceStandIns
   * @returns {void}
   * @throws {assert.AssertionError}
   */
  static assertRouteConstructor(RouteClass, serviceStandIns) {
    OptionsContract.assertRejectsBadOptions((options) => new HttpServices(options), serviceStandIns);
    const services = new HttpServices(serviceStandIns);
    for (const [name, standIn] of Object.entries(serviceStandIns)) {
      assert.equal(services[name], standIn, name);
    }
    assert.doesNotThrow(() => new RouteClass(services));
    for (const nonServices of RouteTestServer.#Settings.NonServices) {
      assert.throws(() => new RouteClass(nonServices), TypeError);
    }
  }

  /**
   * @param {unknown[][]} logCalls
   * @param {string} level
   * @returns {(...logArguments: unknown[]) => void}
   */
  static #recordLevel(logCalls, level) {
    return (...logArguments) => {
      logCalls.push([level, ...logArguments]);
    };
  }

  /**
   * @returns {Promise<void>}
   * @throws {Error}
   */
  async stop() {
    await RouteTestServer.#stopAndRemove(this.server, this.tempRoot);
  }

  /**
   * @param {import('node:test').TestContext} testContext
   * @param {new (services: HttpServices) => {register: (table: RouteTable) => void}} RouteClass
   * @param {Readonly<Record<string, unknown>>} serviceStandIns
   * @returns {Promise<string>}
   * @throws {Error}
   */
  async serveRouteClass(testContext, RouteClass, serviceStandIns) {
    const app = new RouteApp();
    const table = new RouteTable({
      app,
      errorAnswer: new ErrorAnswer({ serverLog: null, redactor: new SecretRedactor({ config: this.config }) }),
      rateLimiter: this.rateLimiter,
    });
    new RouteClass(new HttpServices(serviceStandIns)).register(table);
    return await RouteTestServer.serveRouteApp(testContext, app, table);
  }

  /**
   * @param {string} url
   * @param {{method: string, path: string, body?: string}} request
   * @param {number} status
   * @param {string} message
   * @returns {Promise<void>}
   * @throws {Error}
   */
  static async assertServedErrorAnswer(url, { method, path: requestPath, body }, status, message) {
    const response = await fetch(`${url}${requestPath}`, { method, body });
    assert.equal(response.status, status, requestPath);
    assert.deepEqual(await response.json(), { error: message }, requestPath);
  }

  /**
   * @param {{method: string, path: string, body?: string, contentType?: string, headers?: Record<string, string>, signal?: AbortSignal}} request
   * @returns {Promise<Response>}
   * @throws {Error}
   */
  async fetchResponse(request) {
    const settings = RouteTestServer.#Settings;
    OptionsCheck.assert(request, settings.RequestKeys, settings.RequestLabel);
    const { method, path: requestPath, body, contentType, headers: extraHeaders = {}, signal } = request;
    const { url, csrfToken } = this.server;
    const headers = {
      ...extraHeaders,
      [RouteTestServer.Sample.OriginHeader]: url,
      [RouteTestServer.Sample.CsrfHeader]: csrfToken,
    };
    if (contentType !== undefined) {
      headers[RouteTestServer.Sample.ContentTypeHeader] = contentType;
    }
    return await fetch(`${url}${requestPath}`, {
      method,
      headers,
      body: body === undefined ? undefined : Buffer.from(body),
      signal,
    });
  }

  /**
   * @param {{method: string, path: string, headers?: Record<string, string>}} request
   * @returns {Promise<{status: number, body: string}>}
   * @throws {Error}
   */
  async requestAsWritten(request) {
    const settings = RouteTestServer.#Settings;
    OptionsCheck.assert(request, settings.AsWrittenKeys, settings.RequestLabel);
    const { method, path: requestPath, headers } = request;
    const outgoing = http.request({
      hostname: settings.LoopbackHost,
      port: this.server.port,
      path: requestPath,
      method,
      headers,
    });
    outgoing.end();
    const [incoming] = await once(outgoing, settings.ResponseEvent);
    return { status: incoming.statusCode, body: await consumers.text(incoming) };
  }

  /**
   * @param {{method: string, path: string, body?: string, contentType?: string, headers?: Record<string, string>}} request
   * @returns {Promise<{status: number, body: object, headers: Headers}>}
   * @throws {Error}
   */
  async send(request) {
    const response = await this.fetchResponse(request);
    return { status: response.status, body: await response.json(), headers: response.headers };
  }

  /**
   * @param {{method: string, path: string, body?: string, contentType?: string}} request
   * @returns {Promise<{status: number, events: Array<{event: string, data: unknown}>, headers: Headers}>}
   * @throws {Error}
   */
  async readStream(request) {
    const settings = RouteTestServer.#Settings;
    const response = await this.fetchResponse(request);
    const text = await response.text();
    const events = text
      .split(settings.EventSeparator)
      .filter((block) => block.length > settings.EmptyLength)
      .map((block) => {
        const [eventLine, dataLine] = block.split(settings.LineSeparator);
        return {
          event: eventLine.slice(settings.EventPrefix.length),
          data: JSON.parse(dataLine.slice(settings.DataPrefix.length)),
        };
      });
    return { status: response.status, events, headers: response.headers };
  }

  /**
   * @param {{method: string, path: string, body?: string, contentType?: string}} request
   * @param {number} status
   * @returns {Promise<object>}
   * @throws {Error}
   */
  async sendExpecting(request, status) {
    const answer = await this.send(request);
    assert.equal(answer.status, status, `${request.method} ${request.path}`);
    return answer.body;
  }

  /**
   * @returns {HeldModelClient}
   */
  get heldClient() {
    return this.#heldClient;
  }

  /**
   * @param {string} campaignId
   * @returns {void}
   * @throws {Error}
   */
  useHeldModels(campaignId) {
    this.server.store.updateCampaign(campaignId, { models: RouteTestServer.#Settings.HeldModels });
  }

  /**
   * @param {{method: string, path: string, body?: string, contentType?: string}} request
   * @returns {Promise<Array<{event: string, data: unknown}>>}
   * @throws {Error}
   */
  async readEventStream(request) {
    const answer = await this.readStream(request);
    assert.equal(answer.status, HttpStatus.Ok, request.path);
    assert.equal(
      answer.headers.get(RouteTestServer.Sample.ContentTypeHeader),
      RouteTestServer.Sample.EventStreamMime,
      request.path,
    );
    RouteTestServer.assertSecurityHeaders(answer.headers);
    return answer.events;
  }

  /**
   * @param {import('node:test').TestContext} testContext
   * @param {{method: string, path: string, body?: string}} request
   * @param {Promise<AbortSignal>} signalReceived
   * @returns {Promise<void>}
   * @throws {Error}
   */
  async assertAbortsOnDisconnect(testContext, request, signalReceived) {
    const channel = RouteTestServer.#Settings.RequestStartChannel;
    const closed = Promise.withResolvers();

    /**
     * @param {{response: import('node:http').ServerResponse}} message
     * @returns {void}
     */
    const onRequestStart = ({ response }) => {
      diagnosticsChannel.unsubscribe(channel, onRequestStart);
      response.once(RouteTestServer.ResponseCloseEvent, closed.resolve);
    };
    diagnosticsChannel.subscribe(channel, onRequestStart);
    testContext.after(() => {
      diagnosticsChannel.unsubscribe(channel, onRequestStart);
    });
    const controller = new AbortController();
    const answered = this.fetchResponse({ ...request, signal: controller.signal })
      .then(async (response) => await response.text());
    const signal = await Promise.race([signalReceived, answered]);
    assert.ok(signal instanceof AbortSignal);
    assert.equal(signal.aborted, false);

    controller.abort();
    await assert.rejects(answered);
    await closed.promise;

    assert.equal(signal.aborted, true);
  }

  /**
   * @param {Array<{event: string, data: unknown}>} events
   * @param {string} message
   * @returns {void}
   * @throws {assert.AssertionError}
   */
  assertStreamFailure(events, message) {
    const sample = RouteTestServer.Sample;
    assert.deepEqual(events.at(-sample.One), {
      event: sample.ErrorEvent,
      data: { statusCode: HttpStatus.ServerError, message },
    });
    assert.equal(
      this.callsFor(RouteTestServer.Level.Error, sample.StreamErrorScope).length,
      RouteTestServer.#Settings.SingleCall,
    );
  }

  /**
   * @param {string} campaignId
   * @returns {Promise<() => Promise<void>>}
   * @throws {Error}
   */
  async holdTurn(campaignId) {
    const settings = RouteTestServer.#Settings;
    return await this.#holdRequest(campaignId, {
      method: HttpMethod.Post,
      path: RouteTestServer.collectionPath(campaignId, settings.TurnsSegment),
      body: JSON.stringify({ text: settings.UserText }),
    });
  }

  /**
   * @param {string} campaignId
   * @returns {Promise<() => Promise<void>>}
   * @throws {Error}
   */
  async holdSharedOperation(campaignId) {
    return await this.#holdRequest(campaignId, {
      method: HttpMethod.Post,
      path: RouteTestServer.collectionPath(campaignId, RouteTestServer.#Settings.SharedOperationSegment),
    });
  }

  /**
   * @param {string} campaignId
   * @param {{method: string, path: string, body?: string}} request
   * @returns {Promise<() => Promise<void>>}
   * @throws {Error}
   */
  async #holdRequest(campaignId, request) {
    const settings = RouteTestServer.#Settings;
    this.#heldClient.claimHold();
    this.useHeldModels(campaignId);
    const answered = this.fetchResponse(request).then(async (response) => {
      return { status: response.status, body: await response.text() };
    });
    this.#heldAnswers.push(answered);
    const endedEarly = answered.then(({ status, body }) => {
      throw new Error(`${settings.EndedEarlyPrefix}${status}${settings.AnswerJoin}${body}`);
    });
    await Promise.race([this.#heldClient.started, endedEarly]);
    return async () => {
      this.#heldClient.release();
      await answered;
    };
  }

  /**
   * @param {Array<{method: string, path: string, body?: string}>} requests
   * @returns {Promise<void>}
   * @throws {Error}
   */
  async assertBusy(requests) {
    for (const request of requests) {
      await this.assertErrorAnswer(request, HttpStatus.Conflict, RouteTestServer.Text.Busy);
    }
  }

  /**
   * @param {Array<{method: string, path: string, body?: string}>} requests
   * @returns {Promise<string[]>}
   * @throws {Error}
   */
  async sendForBuckets(requests) {
    const { buckets } = this.rateLimiter;
    const beforeRequests = buckets.length;
    for (const request of requests) {
      await this.send(request);
    }
    return buckets.slice(beforeRequests);
  }

  /**
   * @param {Array<[string, string[]]>} listedPaths
   * @returns {Promise<void>}
   * @throws {Error}
   */
  async assertOnlyListedMethods(listedPaths) {
    for (const [requestPath, allowed] of listedPaths) {
      for (const method of HttpMethod.Values.filter((candidate) => !allowed.includes(candidate))) {
        await this.assertMethodNotAllowed(method, requestPath);
      }
    }
  }

  /**
   * @param {string} campaignId
   * @param {Array<{id: string}>} characters
   * @returns {boolean[]}
   * @throws {Error}
   */
  playerFlags(campaignId, characters) {
    return characters.map((character) => this.server.store.getCharacter(campaignId, character.id).isPlayer);
  }

  /**
   * @param {object} body
   * @returns {Promise<object>}
   * @throws {Error}
   */
  async createCampaign(body) {
    return await this.createItem(RouteTestServer.CampaignsPath, body);
  }

  /**
   * @param {string} title
   * @returns {Promise<string>}
   * @throws {Error}
   */
  async createCampaignId(title) {
    const campaign = await this.createCampaign({ title });
    return campaign.id;
  }

  /**
   * @param {string} requestPath
   * @returns {Promise<object>}
   * @throws {Error}
   */
  async readOk(requestPath) {
    return await this.sendExpecting({ method: HttpMethod.Get, path: requestPath }, HttpStatus.Ok);
  }

  /**
   * @param {string} requestPath
   * @param {object} fields
   * @returns {Promise<object>}
   * @throws {Error}
   */
  async createItem(requestPath, fields) {
    return await this.sendExpecting(RouteTestServer.postRequest(requestPath, fields), HttpStatus.Created);
  }

  /**
   * @param {string} requestPath
   * @param {object} fields
   * @returns {Promise<object>}
   * @throws {Error}
   */
  async patchItem(requestPath, fields) {
    return await this.sendExpecting(RouteTestServer.patchRequest(requestPath, fields), HttpStatus.Ok);
  }

  /**
   * @param {string} requestPath
   * @param {string} itemId
   * @returns {Promise<void>}
   * @throws {Error}
   */
  async assertDeleted(requestPath, itemId) {
    const deleted = await this.sendExpecting({ method: HttpMethod.Delete, path: requestPath }, HttpStatus.Ok);
    assert.deepEqual(deleted, { deleted: true, id: itemId });
  }

  /**
   * @param {string} method
   * @param {string} requestPath
   * @param {string} [body]
   * @returns {Promise<void>}
   * @throws {Error}
   */
  async assertMethodNotAllowed(method, requestPath, body) {
    const headers = await this.assertErrorAnswer(
      { method, path: requestPath, body },
      HttpStatus.MethodNotAllowed,
      RouteTestServer.Text.MethodNotAllowed,
    );
    RouteTestServer.assertSecurityHeaders(headers);
  }

  /**
   * @param {string} method
   * @param {string[]} requestPaths
   * @param {string} [body]
   * @returns {Promise<void>}
   * @throws {Error}
   */
  async assertMethodNotAllowedOnEach(method, requestPaths, body) {
    for (const requestPath of requestPaths) {
      await this.assertMethodNotAllowed(method, requestPath, body);
    }
  }

  /**
   * @param {string} method
   * @param {string} requestPath
   * @returns {Promise<void>}
   * @throws {Error}
   */
  async assertRejectsBadBodies(method, requestPath) {
    await this.assertRejectsUnparsedBodies(method, requestPath);
    await this.assertRejectsEmptyBody(method, requestPath);
  }

  /**
   * @param {string} method
   * @param {string} requestPath
   * @returns {Promise<void>}
   * @throws {Error}
   */
  async assertRejectsUnparsedBodies(method, requestPath) {
    const rejected = [
      [RouteTestServer.Sample.MalformedBody, RouteTestServer.Text.Malformed],
      [RouteTestServer.Sample.ArrayBody, RouteTestServer.Text.NotObject],
    ];
    for (const [body, message] of rejected) {
      await this.assertErrorAnswer({ method, path: requestPath, body }, HttpStatus.BadRequest, message);
    }
  }

  /**
   * @param {string} method
   * @param {string} requestPath
   * @param {Array<[object, string]>} rejected
   * @returns {Promise<void>}
   * @throws {Error}
   */
  async assertRejectsFields(method, requestPath, rejected) {
    for (const [fields, message] of rejected) {
      await this.assertErrorAnswer(
        { method, path: requestPath, body: JSON.stringify(fields) },
        HttpStatus.BadRequest,
        message,
      );
    }
  }

  /**
   * @param {string} requestPath
   * @param {string} body
   * @param {string} [secondBody]
   * @returns {Promise<void>}
   * @throws {Error}
   */
  async assertCreatesWithoutJsonType(requestPath, body, secondBody = body) {
    await this.#assertPostsWithoutJsonType(
      [[requestPath, body], [requestPath, secondBody]],
      HttpStatus.Created,
    );
  }

  /**
   * @param {string[]} requestPaths
   * @param {string} body
   * @returns {Promise<void>}
   * @throws {Error}
   */
  async assertAcceptsWithoutJsonType(requestPaths, body) {
    await this.#assertPostsWithoutJsonType(
      requestPaths.map((requestPath) => [requestPath, body]),
      HttpStatus.Ok,
    );
  }

  /**
   * @param {Array<[string, string]>} posts
   * @param {number} status
   * @returns {Promise<void>}
   * @throws {Error}
   */
  async #assertPostsWithoutJsonType(posts, status) {
    for (const [index, contentType] of RouteTestServer.Sample.ContentTypesWithoutJson.entries()) {
      const [requestPath, body] = posts[index];
      await this.sendExpecting({ method: HttpMethod.Post, path: requestPath, body, contentType }, status);
    }
  }

  /**
   * @param {string} avatarPath
   * @param {string} avatarUpdatedAt
   * @returns {Promise<void>}
   * @throws {Error}
   */
  async assertServesAvatar(avatarPath, avatarUpdatedAt) {
    const settings = RouteTestServer.#Settings;
    const sample = RouteTestServer.Sample;
    const bytes = RouteTestServer.avatarBytes();

    const read = await this.fetchResponse({ method: HttpMethod.Get, path: avatarPath });
    assert.equal(read.status, HttpStatus.Ok);
    assert.deepEqual(Buffer.from(await read.arrayBuffer()), bytes);
    assert.equal(read.headers.get(sample.ContentTypeHeader), sample.PngMime);
    assert.equal(read.headers.get(settings.ContentLengthHeader), String(bytes.length));
    assert.equal(read.headers.get(settings.CacheControlHeader), settings.NoStore);
    RouteTestServer.assertSecurityHeaders(read.headers);
    const etag = read.headers.get(settings.ETagHeader);
    assert.notEqual(etag, null);

    const versioned = await this.fetchResponse({
      method: HttpMethod.Get,
      path: `${avatarPath}${settings.VersionQueryPrefix}${encodeURIComponent(avatarUpdatedAt)}`,
    });
    assert.equal(versioned.status, HttpStatus.Ok);
    assert.deepEqual(Buffer.from(await versioned.arrayBuffer()), bytes);
    assert.equal(versioned.headers.get(settings.CacheControlHeader), settings.Immutable);
    RouteTestServer.assertSecurityHeaders(versioned.headers, [settings.CacheControlHeader]);

    const revalidated = await this.fetchResponse({
      method: HttpMethod.Get,
      path: avatarPath,
      headers: { [settings.IfNoneMatchHeader]: etag },
    });
    assert.equal(revalidated.status, HttpStatus.NotModified);
    assert.equal((await revalidated.arrayBuffer()).byteLength, sample.Zero);
    assert.equal(revalidated.headers.get(settings.ETagHeader), etag);
    RouteTestServer.assertSecurityHeaders(revalidated.headers);
  }

  /**
   * @param {string} generatePath
   * @param {Array<Record<string, unknown>>} recordedOptions
   * @returns {Promise<Record<string, unknown>>}
   * @throws {Error}
   */
  async assertGeneratesAvatar(generatePath, recordedOptions) {
    const settings = RouteTestServer.#Settings;
    const { buckets } = this.rateLimiter;
    const beforeGenerate = buckets.length;
    const generated = await this.sendExpecting(
      {
        method: HttpMethod.Post,
        path: generatePath,
        body: JSON.stringify({ model: settings.ImageModel, prompt: settings.GeneratePrompt }),
      },
      HttpStatus.Ok,
    );
    assert.deepEqual(buckets.slice(beforeGenerate), [RouteBucket.Llm]);
    assert.deepEqual(generated, {
      mimeType: RouteTestServer.Sample.PngMime,
      dataBase64: settings.GeneratedData,
      model: settings.ImageModel,
      prompt: settings.GeneratePrompt,
      usage: settings.GeneratedUsage,
    });
    assert.equal(recordedOptions.length, RouteTestServer.Sample.One);
    const [options] = recordedOptions;
    return options;
  }

  /**
   * @param {string} method
   * @param {string} requestPath
   * @returns {Promise<void>}
   * @throws {Error}
   */
  async assertRejectsEmptyBody(method, requestPath) {
    await this.assertErrorAnswer(
      { method, path: requestPath, body: RouteTestServer.Sample.EmptyBody },
      HttpStatus.BadRequest,
      RouteTestServer.Text.EmptyBody,
    );
  }

  /**
   * @param {string} method
   * @param {string} requestPath
   * @param {string} label
   * @param {string} [key]
   * @returns {Promise<void>}
   * @throws {Error}
   */
  async assertRejectsUnknownKey(method, requestPath, label, key = RouteTestServer.Sample.UnknownKey) {
    await this.assertErrorAnswer(
      { method, path: requestPath, body: JSON.stringify({ [key]: true }) },
      HttpStatus.BadRequest,
      RouteTestServer.unsupportedMessage(label, key),
    );
  }

  /**
   * @param {Array<[string, string, string]>} rejected
   * @returns {Promise<void>}
   * @throws {Error}
   */
  async assertRejectsUnknownKeys(rejected) {
    for (const [method, requestPath, label] of rejected) {
      await this.assertRejectsUnknownKey(method, requestPath, label);
    }
  }

  /**
   * @param {string} method
   * @param {string} requestPath
   * @returns {Promise<void>}
   * @throws {Error}
   */
  async assertRejectsBadAndOversizedBodies(method, requestPath) {
    await this.assertRejectsBadBodies(method, requestPath);
    await this.assertPastLimitCloses(method, requestPath, Security.MaxBodyBytes);
  }

  /**
   * @param {string} listPath
   * @returns {Promise<{ids: string[], nextCursor: string | null}>}
   * @throws {Error}
   */
  async readTwoPageIds(listPath) {
    const { items, nextCursor } = await this.readTwoPages(listPath);
    return { ids: RouteTestServer.listedIds({ items }), nextCursor };
  }

  /**
   * @param {string} listPath
   * @returns {Promise<{items: object[], nextCursor: string | null}>}
   * @throws {Error}
   */
  async readTwoPages(listPath) {
    const pagePath = `${listPath}${RouteTestServer.Sample.PageQuery}`;
    const firstPage = await this.readOk(pagePath);
    assert.equal(firstPage.items.length, RouteTestServer.Sample.One);
    assert.notEqual(firstPage.nextCursor, null);
    const secondPage = await this.readOk(
      `${pagePath}${RouteTestServer.Sample.AfterQueryPrefix}${encodeURIComponent(firstPage.nextCursor)}`,
    );
    return { items: [...firstPage.items, ...secondPage.items], nextCursor: secondPage.nextCursor };
  }

  /**
   * @param {Array<{method: string, path: string, body?: string}>} requests
   * @param {string} campaignId
   * @returns {Promise<void>}
   * @throws {Error}
   */
  async assertCampaignNotFound(requests, campaignId) {
    for (const request of requests) {
      await this.assertErrorAnswer(
        request,
        HttpStatus.NotFound,
        `${RouteTestServer.Text.CampaignNotFoundPrefix}${campaignId}`,
      );
    }
  }

  /**
   * @param {(campaignId: string) => Array<{method: string, path: string, body?: string}>} requestsFor
   * @param {string} soloTitle
   * @returns {Promise<void>}
   * @throws {Error}
   */
  async assertRequiresEnsembleCampaign(requestsFor, soloTitle) {
    const unknownId = RouteTestServer.Sample.BogusCampaignId;
    const solo = this.server.store.createCampaign({ title: soloTitle, campaignType: CampaignType.Solo });

    await this.assertCampaignNotFound(requestsFor(unknownId), unknownId);
    for (const request of requestsFor(solo.id)) {
      await this.assertErrorAnswer(request, HttpStatus.BadRequest, RouteTestServer.Text.NotAvailableForSolo);
    }
  }

  /**
   * @param {string} listPath
   * @returns {Promise<void>}
   * @throws {Error}
   */
  async assertRejectsBadListQuery(listPath) {
    await this.assertRejectsQueries(listPath, [
      [RouteTestServer.Sample.ZeroLimitQuery, RouteTestServer.Text.Limit],
      [RouteTestServer.Sample.EmptyCursorQuery, RouteTestServer.Text.Cursor],
    ]);
  }

  /**
   * @param {string} listPath
   * @param {Array<[string, string]>} rejected
   * @returns {Promise<void>}
   * @throws {Error}
   */
  async assertRejectsQueries(listPath, rejected) {
    for (const [query, message] of rejected) {
      await this.assertErrorAnswer(
        { method: HttpMethod.Get, path: `${listPath}${query}` },
        HttpStatus.BadRequest,
        message,
      );
    }
  }

  /**
   * @param {import('node:test').TestContext} testContext
   * @param {string} storeMethodName
   * @param {string} listPath
   * @returns {Promise<void>}
   * @throws {Error}
   */
  async assertRedactedListFailure(testContext, storeMethodName, listPath) {
    await this.assertRedactedFailure(testContext, {
      target: this.server.store,
      methodName: storeMethodName,
      request: { method: HttpMethod.Get, path: `${listPath}${RouteTestServer.Sample.FailingListQuery}` },
      loggedPath: listPath,
    });
  }

  /**
   * @param {import('node:test').TestContext} testContext
   * @param {{target: object, methodName: string, request: {method: string, path: string, body?: string}, loggedPath?: string}} failure
   * @returns {Promise<void>}
   * @throws {Error}
   */
  async assertRedactedFailure(testContext, { target, methodName, request, loggedPath = request.path }) {
    const sample = RouteTestServer.Sample;
    testContext.mock.method(target, methodName, () => {
      throw new Error(`${sample.ListFailurePrefix}${this.config.envApiKey}`);
    });
    await this.assertLoggedServerError(
      request,
      `${sample.ListFailurePrefix}${RouteTestServer.Text.Redacted}`,
      loggedPath,
    );
  }

  /**
   * @param {string} title
   * @returns {Promise<{campaignId: string, player: object, other: object}>}
   * @throws {Error}
   */
  async createCastCampaign(title) {
    const campaignId = await this.createCampaignId(title);
    const { store } = this.server;
    const { PlayerName, OtherName } = RouteTestServer.Sample;
    const player = RouteTestServer.createMainCharacter(store, campaignId, PlayerName);
    const other = RouteTestServer.createMainCharacter(store, campaignId, OtherName);
    return { campaignId, player, other };
  }

  /**
   * @param {import('node:test').TestContext} testContext
   * @param {{methodName: string, campaignId: string, requestPath: string, notFoundMessage: string}} removal
   * @returns {Promise<void>}
   * @throws {Error}
   */
  async assertRemovedOnceAfterBookkeeping(testContext, { methodName, campaignId, requestPath, notFoundMessage }) {
    const assertDeleteWaited = RouteTestServer.watchBookkeepingWait(testContext, methodName);
    const request = { method: HttpMethod.Delete, path: requestPath };
    assert.deepEqual(await this.sendExpecting(request, HttpStatus.Ok), { deleted: true });
    assertDeleteWaited(campaignId);
    await this.assertErrorAnswer(request, HttpStatus.NotFound, notFoundMessage);
  }

  /**
   * @param {{method: string, path: string, body?: string, contentType?: string}} request
   * @param {string} message
   * @param {string} [loggedPath]
   * @returns {Promise<unknown[]>}
   * @throws {Error}
   */
  async assertLoggedServerError(request, message, loggedPath = request.path) {
    this.clearLog();
    await this.assertErrorAnswer(request, HttpStatus.ServerError, message);
    const errorCalls = this.callsFor(RouteTestServer.Level.Error, RouteTestServer.ErrorScope);
    assert.equal(errorCalls.length, RouteTestServer.#Settings.SingleCall);
    const [errorCall] = errorCalls;
    const [, , loggedFields] = errorCall;
    assert.deepEqual(loggedFields, { method: request.method, path: loggedPath, statusCode: HttpStatus.ServerError });
    return errorCall;
  }

  /**
   * @param {{method: string, path: string, body?: string, contentType?: string}} request
   * @param {number} status
   * @param {string} message
   * @returns {Promise<Headers>}
   * @throws {Error}
   */
  async assertErrorAnswer(request, status, message) {
    const answer = await this.send(request);
    const label = `${request.method} ${request.path} ${request.body ?? RouteTestServer.Sample.EmptyBody}`;
    assert.equal(answer.status, status, label);
    assert.deepEqual(answer.body, { error: message }, label);
    return answer.headers;
  }

  /**
   * @param {string} method
   * @param {string} requestPath
   * @param {number} limitBytes
   * @returns {Promise<void>}
   * @throws {Error}
   */
  async assertPastLimitCloses(method, requestPath, limitBytes) {
    const settings = RouteTestServer.#Settings;
    const headers = await this.assertErrorAnswer(
      { method, path: requestPath, body: RouteTestServer.paddedBody(limitBytes + settings.BytesPastLimit) },
      HttpStatus.PayloadTooLarge,
      RouteTestServer.Text.TooLarge,
    );
    assert.equal(headers.get(settings.ConnectionHeader), settings.ConnectionClose, requestPath);
  }

  /**
   * @param {string} level
   * @param {string} scope
   * @returns {unknown[][]}
   */
  callsFor(level, scope) {
    return this.#logCalls.filter(([callLevel, callScope]) => callLevel === level && callScope === scope);
  }

  /**
   * @returns {void}
   */
  clearLog() {
    this.#logCalls.length = RouteTestServer.#Settings.EmptyLength;
  }

  static {
    Object.freeze(this);
  }
}
