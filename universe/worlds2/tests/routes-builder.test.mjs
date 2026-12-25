import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { after, before, describe, it } from 'node:test';
import { HttpServices } from '../src/http/HttpServices.mjs';
import { Security } from '../src/http/Security.mjs';
import { HttpMethod } from '../src/http/enums/HttpMethod.mjs';
import { HttpStatus } from '../src/http/enums/HttpStatus.mjs';
import { BuilderDraftRoutes } from '../src/http/routes/BuilderDraftRoutes.mjs';
import { WorldsServer } from '../src/server.mjs';
import { createFakeModelCatalog } from './support/createFakeModelCatalog.mjs';
import { OptionsContract } from './support/OptionsContract.mjs';
import { RecordingRateLimiter } from './support/RecordingRateLimiter.mjs';

const ROUTES_SUITE = Object.freeze({
  CollectionPath: '/api/builder/drafts',
  DuplicateSuffix: '/duplicate',
  BogusId: 'missing-draft-id',
  JsonMime: 'application/json',
  TextMime: 'text/plain',
  ValidBody: '{"title":"Routed draft"}',
  PatchedTitle: 'Routed draft revised',
  MalformedBody: '{"title":',
  ArrayBody: '[]',
  EmptyObjectBody: '{}',
  EmptyBody: '',
  PaddingCharacter: ' ',
  UnknownKey: 'routesUnknownKey',
  UnknownKeyBody: '{"routesUnknownKey":true}',
  UnknownDraftKeyPrefix: 'Unsupported builderDraft field: ',
  UnknownDuplicateKeyPrefix: 'Unsupported builderDraftDuplicate field: ',
  MalformedMessage: 'Malformed JSON request body.',
  NotObjectMessage: 'Request body must be a JSON object.',
  EmptyBodyMessage: 'Request body must not be empty.',
  TooLargeMessage: 'Request body exceeds maximum allowed size.',
  LimitMessage: 'limit must be an integer between 1 and 50.',
  CursorMessage: 'after cursor must not be empty.',
  DraftNotFoundPrefix: 'Builder draft not found: ',
  MethodNotAllowedMessage: 'Method not allowed.',
  ZeroLimitQuery: '?limit=0',
  EmptyCursorQuery: '?after=',
  FailingListQuery: '?limit=5',
  ListFailurePrefix: 'Listing failed for ',
  Redacted: '[REDACTED]',
  ErrorLevel: 'error',
  InfoLevel: 'info',
  WarnLevel: 'warn',
  ErrorScope: 'http.error',
  ConnectionHeader: 'Connection',
  ConnectionClose: 'close',
  ContentTypeHeader: 'Content-Type',
  OriginHeader: 'Origin',
  CsrfHeader: 'X-Worlds-CSRF',
  EncodedIdCases: Object.freeze([Object.freeze(['a%20b', 'a b']), Object.freeze(['a%2Fb', 'a/b'])]),
  NonServices: Object.freeze([
    undefined,
    null,
    'text',
    Object.freeze({}),
    Object.freeze({ store: Object.freeze({}) }),
  ]),
  BodyLimitBytes: 1024 * 1024,
  SecurityHeaderCount: 5,
  Zero: 0,
  One: 1,
  TempPrefix: 'worlds-routes-builder-test-',
  LocalDirName: 'local',
  DbFileName: 'worlds.sqlite',
  SecretsFileName: 'secrets.json',
  SyncStateFileName: 'sync-state.json',
  ConflictsDirName: 'conflicts',
  EnvApiKey: 'sk-routes-builder-env-secret',
  NoNetworkMessage: 'The routes suite never reaches the network.',
});

/**
 * @returns {Promise<never>}
 * @throws {Error}
 */
async function rejectNetworkCall() {
  throw new Error(ROUTES_SUITE.NoNetworkMessage);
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
  info: recordLevel(ROUTES_SUITE.InfoLevel),
  warn: recordLevel(ROUTES_SUITE.WarnLevel),
  error: recordLevel(ROUTES_SUITE.ErrorLevel),
});

let server = null;
let tempRoot = null;

/**
 * @param {{method: string, path: string, body?: string, contentType?: string}} options
 * @returns {Promise<{status: number, body: object, headers: Headers}>}
 * @throws {Error}
 */
async function sendRequest({ method, path: requestPath, body, contentType }) {
  const headers = {
    [ROUTES_SUITE.OriginHeader]: server.url,
    [ROUTES_SUITE.CsrfHeader]: server.csrfToken,
  };
  if (contentType !== undefined) {
    headers[ROUTES_SUITE.ContentTypeHeader] = contentType;
  }
  const response = await fetch(`${server.url}${requestPath}`, {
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
  const label = `${options.method} ${options.path}`;
  assert.equal(answer.status, status, label);
  assert.deepEqual(answer.body, { error: message }, label);
  return answer.headers;
}

/**
 * @param {string} draftId
 * @returns {string}
 */
function itemPath(draftId) {
  return `${ROUTES_SUITE.CollectionPath}/${draftId}`;
}

/**
 * @param {string} draftId
 * @returns {string}
 */
function duplicatePath(draftId) {
  return `${itemPath(draftId)}${ROUTES_SUITE.DuplicateSuffix}`;
}

/**
 * @param {number} byteLength
 * @returns {string}
 */
function paddedBody(byteLength) {
  return ROUTES_SUITE.EmptyObjectBody.padEnd(byteLength, ROUTES_SUITE.PaddingCharacter);
}

/**
 * @param {string} requestPath
 * @param {number} limitBytes
 * @returns {Promise<void>}
 * @throws {Error}
 */
async function assertAtLimitAccepted(requestPath, limitBytes) {
  const answer = await sendRequest({ method: HttpMethod.Post, path: requestPath, body: paddedBody(limitBytes) });
  assert.notEqual(answer.status, HttpStatus.PayloadTooLarge, requestPath);
}

/**
 * @param {string} method
 * @param {string} requestPath
 * @param {number} limitBytes
 * @returns {Promise<void>}
 * @throws {Error}
 */
async function assertPastLimitCloses(method, requestPath, limitBytes) {
  const headers = await assertErrorAnswer(
    { method, path: requestPath, body: paddedBody(limitBytes + ROUTES_SUITE.One) },
    HttpStatus.PayloadTooLarge,
    ROUTES_SUITE.TooLargeMessage,
  );
  assert.equal(headers.get(ROUTES_SUITE.ConnectionHeader), ROUTES_SUITE.ConnectionClose, requestPath);
}

describe('Builder draft routes on Fastify', () => {
  before(async () => {
    tempRoot = fs.mkdtempSync(path.join(os.tmpdir(), ROUTES_SUITE.TempPrefix));
    const localDir = path.join(tempRoot, ROUTES_SUITE.LocalDirName);
    server = await WorldsServer.create({
      config: Object.freeze({
        port: ROUTES_SUITE.Zero,
        rootDir: tempRoot,
        localDir,
        dbPath: path.join(localDir, ROUTES_SUITE.DbFileName),
        secretsPath: path.join(localDir, ROUTES_SUITE.SecretsFileName),
        syncStatePath: path.join(localDir, ROUTES_SUITE.SyncStateFileName),
        conflictsDir: path.join(localDir, ROUTES_SUITE.ConflictsDirName),
        envApiKey: ROUTES_SUITE.EnvApiKey,
        r2: null,
      }),
      client: offlineClient,
      modelCatalog: createFakeModelCatalog().catalog,
      rateLimiter: new RecordingRateLimiter(),
      serverLog,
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

  it('reads create bodies whatever the content type', async () => {
    const accepted = [
      { body: ROUTES_SUITE.ValidBody },
      { body: ROUTES_SUITE.ValidBody, contentType: ROUTES_SUITE.TextMime },
      { body: ROUTES_SUITE.EmptyBody },
    ];
    for (const options of accepted) {
      const answer = await sendRequest({ method: HttpMethod.Post, path: ROUTES_SUITE.CollectionPath, ...options });
      assert.equal(answer.status, HttpStatus.Created, JSON.stringify(options));
    }
  });

  it('rejects malformed and non-object create bodies', async () => {
    const rejected = [
      [ROUTES_SUITE.MalformedBody, ROUTES_SUITE.MalformedMessage],
      [ROUTES_SUITE.ArrayBody, ROUTES_SUITE.NotObjectMessage],
    ];
    for (const [body, message] of rejected) {
      await assertErrorAnswer(
        { method: HttpMethod.Post, path: ROUTES_SUITE.CollectionPath, body, contentType: ROUTES_SUITE.JsonMime },
        HttpStatus.BadRequest,
        message,
      );
    }
  });

  it('holds the create body to the limit and closes the connection past it', async () => {
    await assertAtLimitAccepted(ROUTES_SUITE.CollectionPath, ROUTES_SUITE.BodyLimitBytes);
    await assertPastLimitCloses(HttpMethod.Post, ROUTES_SUITE.CollectionPath, ROUTES_SUITE.BodyLimitBytes);
  });

  it('holds the patch body to the limit and closes the connection past it', async () => {
    await assertPastLimitCloses(HttpMethod.Patch, itemPath(ROUTES_SUITE.BogusId), ROUTES_SUITE.BodyLimitBytes);
  });

  it('holds the duplicate body to the default limit and closes the connection past it', async () => {
    const requestPath = duplicatePath(ROUTES_SUITE.BogusId);
    await assertAtLimitAccepted(requestPath, Security.MaxBodyBytes);
    await assertPastLimitCloses(HttpMethod.Post, requestPath, Security.MaxBodyBytes);
  });

  it('rejects an empty patch body', async () => {
    await assertErrorAnswer(
      { method: HttpMethod.Patch, path: itemPath(ROUTES_SUITE.BogusId), body: ROUTES_SUITE.EmptyBody },
      HttpStatus.BadRequest,
      ROUTES_SUITE.EmptyBodyMessage,
    );
  });

  it('rejects unknown body keys on create and duplicate', async () => {
    const rejected = [
      [ROUTES_SUITE.CollectionPath, ROUTES_SUITE.UnknownDraftKeyPrefix],
      [duplicatePath(ROUTES_SUITE.BogusId), ROUTES_SUITE.UnknownDuplicateKeyPrefix],
    ];
    for (const [requestPath, prefix] of rejected) {
      await assertErrorAnswer(
        { method: HttpMethod.Post, path: requestPath, body: ROUTES_SUITE.UnknownKeyBody },
        HttpStatus.BadRequest,
        `${prefix}${ROUTES_SUITE.UnknownKey}`,
      );
    }
  });

  it('creates, reads, lists, patches, duplicates and deletes a draft', async () => {
    const created = await sendRequest({
      method: HttpMethod.Post,
      path: ROUTES_SUITE.CollectionPath,
      body: ROUTES_SUITE.ValidBody,
    });
    assert.equal(created.status, HttpStatus.Created);
    const { id } = created.body.draft;

    const read = await sendRequest({ method: HttpMethod.Get, path: itemPath(id) });
    assert.equal(read.status, HttpStatus.Ok);
    assert.deepEqual(read.body, created.body);

    const listed = await sendRequest({ method: HttpMethod.Get, path: ROUTES_SUITE.CollectionPath });
    assert.equal(listed.status, HttpStatus.Ok);
    assert.ok(listed.body.items.some((item) => item.id === id));

    const patched = await sendRequest({
      method: HttpMethod.Patch,
      path: itemPath(id),
      body: JSON.stringify({ title: ROUTES_SUITE.PatchedTitle }),
    });
    assert.equal(patched.status, HttpStatus.Ok);
    assert.equal(patched.body.draft.title, ROUTES_SUITE.PatchedTitle);

    const duplicated = await sendRequest({ method: HttpMethod.Post, path: duplicatePath(id) });
    assert.equal(duplicated.status, HttpStatus.Created);
    assert.notEqual(duplicated.body.draft.id, id);

    const deleted = await sendRequest({ method: HttpMethod.Delete, path: itemPath(id) });
    assert.equal(deleted.status, HttpStatus.Ok);
    assert.deepEqual(deleted.body, { deleted: true, id });

    await assertErrorAnswer(
      { method: HttpMethod.Get, path: itemPath(id) },
      HttpStatus.NotFound,
      `${ROUTES_SUITE.DraftNotFoundPrefix}${id}`,
    );
  });

  it('validates the list query', async () => {
    const rejected = [
      [ROUTES_SUITE.ZeroLimitQuery, ROUTES_SUITE.LimitMessage],
      [ROUTES_SUITE.EmptyCursorQuery, ROUTES_SUITE.CursorMessage],
    ];
    for (const [query, message] of rejected) {
      await assertErrorAnswer(
        { method: HttpMethod.Get, path: `${ROUTES_SUITE.CollectionPath}${query}` },
        HttpStatus.BadRequest,
        message,
      );
    }
  });

  it('decodes encoded ids on every item route', async () => {
    for (const [encodedId, decodedId] of ROUTES_SUITE.EncodedIdCases) {
      const requests = [
        { method: HttpMethod.Patch, path: itemPath(encodedId), body: ROUTES_SUITE.ValidBody },
        { method: HttpMethod.Delete, path: itemPath(encodedId) },
        { method: HttpMethod.Post, path: duplicatePath(encodedId) },
      ];
      for (const options of requests) {
        await assertErrorAnswer(options, HttpStatus.NotFound, `${ROUTES_SUITE.DraftNotFoundPrefix}${decodedId}`);
      }
    }
  });

  it('redacts and logs a failing handler once', async (testContext) => {
    testContext.mock.method(server.store, server.store.listBuilderDrafts.name, () => {
      throw new Error(`${ROUTES_SUITE.ListFailurePrefix}${ROUTES_SUITE.EnvApiKey}`);
    });
    logCalls.length = ROUTES_SUITE.Zero;
    await assertErrorAnswer(
      { method: HttpMethod.Get, path: `${ROUTES_SUITE.CollectionPath}${ROUTES_SUITE.FailingListQuery}` },
      HttpStatus.ServerError,
      `${ROUTES_SUITE.ListFailurePrefix}${ROUTES_SUITE.Redacted}`,
    );
    const errorCalls = logCalls.filter(
      ([level, scope]) => level === ROUTES_SUITE.ErrorLevel && scope === ROUTES_SUITE.ErrorScope,
    );
    assert.equal(errorCalls.length, ROUTES_SUITE.One);
    const [[, , fields]] = errorCalls;
    assert.deepEqual(fields, {
      method: HttpMethod.Get,
      path: ROUTES_SUITE.CollectionPath,
      statusCode: HttpStatus.ServerError,
    });
  });

  it('answers 405 with the security headers to a wrong method', async () => {
    const paths = [ROUTES_SUITE.CollectionPath, itemPath(ROUTES_SUITE.BogusId), duplicatePath(ROUTES_SUITE.BogusId)];
    const expected = Object.entries(Security.SecurityHeaders);
    assert.equal(expected.length, ROUTES_SUITE.SecurityHeaderCount);
    for (const requestPath of paths) {
      const headers = await assertErrorAnswer(
        { method: HttpMethod.Put, path: requestPath, body: ROUTES_SUITE.EmptyObjectBody },
        HttpStatus.MethodNotAllowed,
        ROUTES_SUITE.MethodNotAllowedMessage,
      );
      for (const [name, value] of expected) {
        assert.equal(headers.get(name), value, `${requestPath}: ${name}`);
      }
    }
  });

  it('rejects bad constructor arguments', () => {
    OptionsContract.assertRejectsBadOptions((options) => new HttpServices(options), { store: server.store });
    assert.doesNotThrow(() => new BuilderDraftRoutes(new HttpServices({ store: server.store })));
    for (const services of ROUTES_SUITE.NonServices) {
      assert.throws(() => new BuilderDraftRoutes(services), TypeError);
    }
  });
});
