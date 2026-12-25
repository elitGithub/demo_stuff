import assert from 'node:assert/strict';
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { after, before, describe, it } from 'node:test';
import { HttpMethod } from '../src/http/enums/HttpMethod.mjs';
import { HttpStatus } from '../src/http/enums/HttpStatus.mjs';
import { RouteBucket } from '../src/http/enums/RouteBucket.mjs';
import { Security } from '../src/http/Security.mjs';
import { WorldsServer } from '../src/server.mjs';
import { createFakeModelCatalog } from './support/createFakeModelCatalog.mjs';
import { EndpointTable } from './support/EndpointTable.mjs';
import { RecordingRateLimiter } from './support/RecordingRateLimiter.mjs';

const PARITY_SUITE = Object.freeze({
  BodyMethods: Object.freeze([HttpMethod.Post, HttpMethod.Put, HttpMethod.Patch]),
  OtherMethods: Object.freeze(['HEAD', 'OPTIONS']),
  HealthPath: '/api/health',
  SettingsPath: '/api/settings',
  SyncSavePath: '/api/sync/save',
  MissingPath: '/api/nope',
  DraftsPrefix: '/api/builder/drafts/',
  DotSegmentPaths: Object.freeze(['/api/x/../health', '/api/./health']),
  EmptyJsonBody: '{}',
  UnknownKeyBody: '{"parityUnknownKey":true}',
  JsonMime: 'application/json',
  MalformedContentType: 'nonsense',
  StringType: 'string',
  EndEvent: 'end',
  ErrorEvent: 'error',
  ErrorField: 'error',
  OriginHeader: 'Origin',
  CsrfHeader: 'X-Worlds-CSRF',
  ContentTypeHeader: 'Content-Type',
  MethodNotAllowedBody: Object.freeze({ error: 'Method not allowed.' }),
  NotFoundBody: Object.freeze({ error: 'Not found.' }),
  DraftNotFoundPrefix: 'Builder draft not found: ',
  DraftIdCases: Object.freeze([
    Object.freeze(['a%20b', 'a b']),
    Object.freeze(['a%2Fb', 'a/b']),
    Object.freeze(['%C3%A9', '\u00e9']),
    Object.freeze(['a%25b', 'a%b']),
    Object.freeze(['d'.repeat(200), 'd'.repeat(200)]),
  ]),
  MinimumRouteRequests: 505,
  MinimumUnknownRequests: 40,
  MinimumEmptiedRequests: 580,
  MinimumOtherRequests: 2,
  SecurityHeaderCount: 5,
  Zero: 0,
  One: 1,
  TempPrefix: 'worlds-parity-test-',
  LocalDirName: 'local',
  DbFileName: 'worlds.sqlite',
  SecretsFileName: 'secrets.json',
  SyncStateFileName: 'sync-state.json',
  ConflictsDirName: 'conflicts',
  EnvApiKey: 'sk-parity-env-secret',
  LoopbackHost: '127.0.0.1',
  NoNetworkMessage: 'The parity suite never reaches the network.',
});

/**
 * @returns {Promise<never>}
 * @throws {Error}
 */
async function rejectNetworkCall() {
  throw new Error(PARITY_SUITE.NoNetworkMessage);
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

const limiter = new RecordingRateLimiter();
let server = null;
let tempRoot = null;

/**
 * @param {{method: string, path: string, body?: string, contentType?: string}} options
 * @returns {Promise<{status: number, body: unknown, headers: Headers}>}
 * @throws {Error}
 */
async function sendRequest({
  method,
  path: requestPath,
  body = PARITY_SUITE.EmptyJsonBody,
  contentType = PARITY_SUITE.JsonMime,
}) {
  const headers = {
    [PARITY_SUITE.OriginHeader]: server.url,
    [PARITY_SUITE.CsrfHeader]: server.csrfToken,
  };
  const init = { method, headers };
  if (PARITY_SUITE.BodyMethods.includes(method)) {
    headers[PARITY_SUITE.ContentTypeHeader] = contentType;
    init.body = body;
  }
  const response = await fetch(`${server.url}${requestPath}`, init);
  const text = await response.text();
  const isJson = response.headers.get(PARITY_SUITE.ContentTypeHeader)?.startsWith(PARITY_SUITE.JsonMime) === true;
  return {
    status: response.status,
    body: isJson && text.length > PARITY_SUITE.Zero ? JSON.parse(text) : null,
    headers: response.headers,
  };
}

/**
 * @param {string} requestPath
 * @returns {Promise<number>}
 * @throws {Error}
 */
function sendPathAsWritten(requestPath) {
  return new Promise((resolve, reject) => {
    const outgoing = http.request(
      { hostname: PARITY_SUITE.LoopbackHost, port: server.port, path: requestPath, method: HttpMethod.Get },
      (incoming) => {
        incoming.resume();
        incoming.on(PARITY_SUITE.EndEvent, () => resolve(incoming.statusCode));
      },
    );
    outgoing.on(PARITY_SUITE.ErrorEvent, reject);
    outgoing.end();
  });
}

/**
 * @param {{paths: ReadonlyArray<string>, methods: ReadonlyArray<string>, status: number, body?: object}} expectation
 * @returns {Promise<number>}
 * @throws {assert.AssertionError}
 */
async function assertEveryAnswer({ paths, methods, status, body }) {
  let sent = PARITY_SUITE.Zero;
  for (const requestPath of paths) {
    for (const method of methods) {
      const label = `${method} ${requestPath}`;
      const answer = await sendRequest({ method, path: requestPath });
      assert.equal(answer.status, status, label);
      if (body !== undefined) {
        assert.deepEqual(answer.body, body, label);
      }
      assertSecurityHeaders(answer.headers, label);
      sent += PARITY_SUITE.One;
    }
  }
  return sent;
}

/**
 * @param {Headers} headers
 * @param {string} label
 * @returns {void}
 * @throws {assert.AssertionError}
 */
function assertSecurityHeaders(headers, label) {
  const expected = Object.entries(Security.SecurityHeaders);
  assert.equal(expected.length, PARITY_SUITE.SecurityHeaderCount, label);
  for (const [name, value] of expected) {
    assert.equal(headers.get(name), value, `${label}: ${name}`);
  }
}

describe('HTTP parity of the API surface', () => {
  before(async () => {
    tempRoot = fs.mkdtempSync(path.join(os.tmpdir(), PARITY_SUITE.TempPrefix));
    const localDir = path.join(tempRoot, PARITY_SUITE.LocalDirName);
    server = await WorldsServer.create({
      config: Object.freeze({
        port: PARITY_SUITE.Zero,
        rootDir: tempRoot,
        localDir,
        dbPath: path.join(localDir, PARITY_SUITE.DbFileName),
        secretsPath: path.join(localDir, PARITY_SUITE.SecretsFileName),
        syncStatePath: path.join(localDir, PARITY_SUITE.SyncStateFileName),
        conflictsDir: path.join(localDir, PARITY_SUITE.ConflictsDirName),
        envApiKey: PARITY_SUITE.EnvApiKey,
        r2: null,
      }),
      client: offlineClient,
      modelCatalog: createFakeModelCatalog().catalog,
      rateLimiter: limiter,
    });
    await server.start();
  });

  after(async () => {
    if (server !== null) {
      await server.stop();
    }
    if (tempRoot !== null) {
      fs.rmSync(tempRoot, { recursive: true, force: true });
    }
  });

  it('answers every method of every endpoint with its support and rate bucket', async () => {
    let sent = PARITY_SUITE.Zero;
    for (const row of EndpointTable.Rows) {
      const requestPath = EndpointTable.samplePath(row.path);
      assert.deepEqual(Object.keys(row.answers).toSorted(), Object.keys(row.routes).toSorted(), row.path);
      for (const method of HttpMethod.Values) {
        const label = `${method} ${requestPath}`;
        limiter.buckets.length = PARITY_SUITE.Zero;
        const answer = await sendRequest({ method, path: requestPath });
        assertSecurityHeaders(answer.headers, label);
        if (Object.hasOwn(row.routes, method)) {
          const bucket = row.routes[method];
          const expected = row.answers[method];
          assert.notEqual(answer.status, HttpStatus.MethodNotAllowed, label);
          assert.deepEqual(limiter.buckets, bucket === RouteBucket.Exempt ? [] : [bucket], label);
          assert.equal(answer.status, expected.status, label);
          if (expected.error === null) {
            assert.equal(Object.hasOwn(answer.body, PARITY_SUITE.ErrorField), false, label);
          } else {
            assert.equal(answer.body.error, expected.error, label);
          }
        } else {
          assert.equal(answer.status, HttpStatus.MethodNotAllowed, label);
          assert.deepEqual(answer.body, PARITY_SUITE.MethodNotAllowedBody, label);
          assert.deepEqual(limiter.buckets, [RouteBucket.Api], label);
        }
        sent += PARITY_SUITE.One;
      }
    }
    assert.ok(sent >= PARITY_SUITE.MinimumRouteRequests);
  });

  it('answers 404 to every method of an unknown path', async () => {
    const sent = await assertEveryAnswer({
      paths: EndpointTable.UnknownPaths.map(EndpointTable.samplePath),
      methods: HttpMethod.Values,
      status: HttpStatus.NotFound,
      body: PARITY_SUITE.NotFoundBody,
    });
    assert.ok(sent >= PARITY_SUITE.MinimumUnknownRequests);
  });

  it('answers 404 to every method when one path parameter is empty', async () => {
    const sent = await assertEveryAnswer({
      paths: EndpointTable.Rows.flatMap((row) => EndpointTable.emptiedPaths(row.path)),
      methods: HttpMethod.Values,
      status: HttpStatus.NotFound,
      body: PARITY_SUITE.NotFoundBody,
    });
    assert.ok(sent >= PARITY_SUITE.MinimumEmptiedRequests);
  });

  it('answers 405 to HEAD and OPTIONS', async () => {
    const sent = await assertEveryAnswer({
      paths: [PARITY_SUITE.HealthPath],
      methods: PARITY_SUITE.OtherMethods,
      status: HttpStatus.MethodNotAllowed,
    });
    assert.ok(sent >= PARITY_SUITE.MinimumOtherRequests);
  });

  it('resolves dot segments before routing', async () => {
    for (const requestPath of PARITY_SUITE.DotSegmentPaths) {
      assert.equal(await sendPathAsWritten(requestPath), HttpStatus.Ok, requestPath);
    }
  });

  it('puts the security headers on 200, 400, 404 and 405 answers', async () => {
    const cases = [
      { method: HttpMethod.Get, path: PARITY_SUITE.HealthPath, status: HttpStatus.Ok },
      {
        method: HttpMethod.Put,
        path: PARITY_SUITE.SettingsPath,
        body: PARITY_SUITE.UnknownKeyBody,
        status: HttpStatus.BadRequest,
      },
      { method: HttpMethod.Get, path: PARITY_SUITE.MissingPath, status: HttpStatus.NotFound },
      { method: HttpMethod.Post, path: PARITY_SUITE.HealthPath, status: HttpStatus.MethodNotAllowed },
    ];
    for (const { status, ...request } of cases) {
      const label = `${request.method} ${request.path}`;
      const answer = await sendRequest(request);
      assert.equal(answer.status, status, label);
      assertSecurityHeaders(answer.headers, label);
    }
  });

  it('answers 415 to a malformed content type', async () => {
    const answer = await sendRequest({
      method: HttpMethod.Post,
      path: PARITY_SUITE.SyncSavePath,
      contentType: PARITY_SUITE.MalformedContentType,
    });
    assert.equal(answer.status, HttpStatus.UnsupportedMediaType);
    assert.equal(typeof answer.body.error, PARITY_SUITE.StringType);
    assert.ok(answer.body.error.length > PARITY_SUITE.Zero);
    assertSecurityHeaders(answer.headers, PARITY_SUITE.SyncSavePath);
  });

  it('passes encoded draft ids to the handler decoded', async () => {
    for (const [encodedId, decodedId] of PARITY_SUITE.DraftIdCases) {
      const requestPath = `${PARITY_SUITE.DraftsPrefix}${encodedId}`;
      const answer = await sendRequest({ method: HttpMethod.Get, path: requestPath });
      assert.equal(answer.status, HttpStatus.NotFound, requestPath);
      assert.deepEqual(answer.body, { error: `${PARITY_SUITE.DraftNotFoundPrefix}${decodedId}` }, requestPath);
    }
  });
});
