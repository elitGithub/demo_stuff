import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { OptionsCheck } from '../../src/http/OptionsCheck.mjs';
import { Security } from '../../src/http/Security.mjs';
import { HttpMethod } from '../../src/http/enums/HttpMethod.mjs';
import { HttpStatus } from '../../src/http/enums/HttpStatus.mjs';
import { WorldsServer } from '../../src/server.mjs';
import { createFakeModelCatalog } from './createFakeModelCatalog.mjs';
import { RecordingRateLimiter } from './RecordingRateLimiter.mjs';

export class RouteTestServer {
  static Level = Object.freeze({ Info: 'info', Warn: 'warn', Error: 'error' });

  static ErrorScope = 'http.error';

  static CampaignsPath = '/api/campaigns';

  static EncodedIdCases = Object.freeze([Object.freeze(['a%20b', 'a b']), Object.freeze(['a%2Fb', 'a/b'])]);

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
  });

  static Sample = Object.freeze({
    JsonMime: 'application/json',
    TextMime: 'text/plain',
    ContentTypeHeader: 'Content-Type',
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
    Zero: 0,
    One: 1,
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
    RequestKeys: Object.freeze(['method', 'path', 'body', 'contentType', 'headers']),
    RequestLabel: 'RouteTestServer request',
    AnyPort: 0,
    EmptyLength: 0,
    BytesPastLimit: 1,
    LocalDirName: 'local',
    DbFileName: 'worlds.sqlite',
    SecretsFileName: 'secrets.json',
    SyncStateFileName: 'sync-state.json',
    ConflictsDirName: 'conflicts',
    NoNetworkMessage: 'The route test server never reaches the network.',
    OriginHeader: 'Origin',
    CsrfHeader: 'X-Worlds-CSRF',
    ConnectionHeader: 'Connection',
    ConnectionClose: 'close',
    PaddingCharacter: ' ',
    PageQuery: '?limit=1',
    AfterQueryPrefix: '&after=',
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
   * @param {{tempPrefix: string, envApiKey: string, serverOptions?: object}} options
   * @returns {Promise<RouteTestServer>}
   * @throws {Error}
   */
  static async start(options) {
    const settings = RouteTestServer.#Settings;
    OptionsCheck.assert(options, settings.StartKeys, settings.StartLabel);
    const { tempPrefix, envApiKey, serverOptions = {} } = options;
    const tempRoot = fs.mkdtempSync(path.join(os.tmpdir(), tempPrefix));
    const localDir = path.join(tempRoot, settings.LocalDirName);
    const rateLimiter = new RecordingRateLimiter();
    const logCalls = [];
    const serverLog = Object.freeze({
      info: RouteTestServer.#recordLevel(logCalls, RouteTestServer.Level.Info),
      warn: RouteTestServer.#recordLevel(logCalls, RouteTestServer.Level.Warn),
      error: RouteTestServer.#recordLevel(logCalls, RouteTestServer.Level.Error),
    });
    const createOptions = {
      config: Object.freeze({
        port: settings.AnyPort,
        rootDir: tempRoot,
        localDir,
        dbPath: path.join(localDir, settings.DbFileName),
        secretsPath: path.join(localDir, settings.SecretsFileName),
        syncStatePath: path.join(localDir, settings.SyncStateFileName),
        conflictsDir: path.join(localDir, settings.ConflictsDirName),
        envApiKey,
        r2: null,
      }),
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
   * @param {number} byteLength
   * @returns {string}
   */
  static paddedBody(byteLength) {
    const settings = RouteTestServer.#Settings;
    return RouteTestServer.Sample.EmptyObjectBody.padEnd(byteLength, settings.PaddingCharacter);
  }

  /**
   * @param {Headers} headers
   * @param {string[]} [skippedNames]
   * @returns {void}
   * @throws {assert.AssertionError}
   */
  static assertSecurityHeaders(headers, skippedNames = []) {
    const expected = Object.entries(Security.SecurityHeaders);
    assert.equal(expected.length, RouteTestServer.#Settings.SecurityHeaderCount);
    for (const [name, value] of expected) {
      if (!skippedNames.includes(name)) {
        assert.equal(headers.get(name), value, name);
      }
    }
  }

  /**
   * @param {(services: unknown) => object} construct
   * @returns {void}
   * @throws {assert.AssertionError}
   */
  static assertRequiresServices(construct) {
    for (const services of RouteTestServer.#Settings.NonServices) {
      assert.throws(() => construct(services), TypeError);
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
   * @param {{method: string, path: string, body?: string, contentType?: string, headers?: Record<string, string>}} request
   * @returns {Promise<Response>}
   * @throws {Error}
   */
  async fetchResponse(request) {
    const settings = RouteTestServer.#Settings;
    OptionsCheck.assert(request, settings.RequestKeys, settings.RequestLabel);
    const { method, path: requestPath, body, contentType, headers: extraHeaders = {} } = request;
    const { url, csrfToken } = this.server;
    const headers = {
      ...extraHeaders,
      [settings.OriginHeader]: url,
      [settings.CsrfHeader]: csrfToken,
    };
    if (contentType !== undefined) {
      headers[RouteTestServer.Sample.ContentTypeHeader] = contentType;
    }
    return await fetch(`${url}${requestPath}`, {
      method,
      headers,
      body: body === undefined ? undefined : Buffer.from(body),
    });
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
   * @param {object} body
   * @returns {Promise<object>}
   * @throws {Error}
   */
  async createCampaign(body) {
    return await this.createItem(RouteTestServer.CampaignsPath, body);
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
    return await this.sendExpecting(
      { method: HttpMethod.Post, path: requestPath, body: JSON.stringify(fields) },
      HttpStatus.Created,
    );
  }

  /**
   * @param {string} requestPath
   * @param {object} fields
   * @returns {Promise<object>}
   * @throws {Error}
   */
  async patchItem(requestPath, fields) {
    return await this.sendExpecting(
      { method: HttpMethod.Patch, path: requestPath, body: JSON.stringify(fields) },
      HttpStatus.Ok,
    );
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
   * @param {string} requestPath
   * @returns {Promise<void>}
   * @throws {Error}
   */
  async assertRejectsBadBodies(method, requestPath) {
    const rejected = [
      [RouteTestServer.Sample.MalformedBody, RouteTestServer.Text.Malformed],
      [RouteTestServer.Sample.ArrayBody, RouteTestServer.Text.NotObject],
      [RouteTestServer.Sample.EmptyBody, RouteTestServer.Text.EmptyBody],
    ];
    for (const [body, message] of rejected) {
      await this.assertErrorAnswer({ method, path: requestPath, body }, HttpStatus.BadRequest, message);
    }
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
    const text = RouteTestServer.Text;
    await this.assertErrorAnswer(
      { method, path: requestPath, body: JSON.stringify({ [key]: true }) },
      HttpStatus.BadRequest,
      `${text.UnsupportedPrefix}${label}${text.UnsupportedFieldJoin}${key}`,
    );
  }

  /**
   * @param {string} listPath
   * @returns {Promise<{firstPage: object, secondPage: object}>}
   * @throws {Error}
   */
  async readTwoPages(listPath) {
    const settings = RouteTestServer.#Settings;
    const pagePath = `${listPath}${settings.PageQuery}`;
    const firstPage = await this.readOk(pagePath);
    assert.notEqual(firstPage.nextCursor, null);
    const secondPage = await this.readOk(
      `${pagePath}${settings.AfterQueryPrefix}${encodeURIComponent(firstPage.nextCursor)}`,
    );
    return { firstPage, secondPage };
  }

  /**
   * @param {string} listPath
   * @returns {Promise<void>}
   * @throws {Error}
   */
  async assertRejectsBadListQuery(listPath) {
    const rejected = [
      [RouteTestServer.Sample.ZeroLimitQuery, RouteTestServer.Text.Limit],
      [RouteTestServer.Sample.EmptyCursorQuery, RouteTestServer.Text.Cursor],
    ];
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
    const sample = RouteTestServer.Sample;
    testContext.mock.method(this.server.store, storeMethodName, () => {
      throw new Error(`${sample.ListFailurePrefix}${this.config.envApiKey}`);
    });
    this.clearLog();
    await this.assertErrorAnswer(
      { method: HttpMethod.Get, path: `${listPath}${sample.FailingListQuery}` },
      HttpStatus.ServerError,
      `${sample.ListFailurePrefix}${RouteTestServer.Text.Redacted}`,
    );
    this.assertSingleHttpError({ method: HttpMethod.Get, path: listPath, statusCode: HttpStatus.ServerError });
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
   * @param {{method: string, path: string, statusCode: number}} fields
   * @returns {unknown[]}
   * @throws {assert.AssertionError}
   */
  assertSingleHttpError(fields) {
    const errorCalls = this.callsFor(RouteTestServer.Level.Error, RouteTestServer.ErrorScope);
    assert.equal(errorCalls.length, RouteTestServer.#Settings.SingleCall);
    const [errorCall] = errorCalls;
    const [, , loggedFields] = errorCall;
    assert.deepEqual(loggedFields, fields);
    return errorCall;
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
