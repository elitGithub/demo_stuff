import assert from 'node:assert/strict';
import { after, before, describe, it } from 'node:test';
import { HttpMethod } from '../src/http/enums/HttpMethod.mjs';
import { HttpStatus } from '../src/http/enums/HttpStatus.mjs';
import { RouteBucket } from '../src/http/enums/RouteBucket.mjs';
import { EndpointTable } from './support/EndpointTable.mjs';
import { RouteTestServer } from './support/RouteTestServer.mjs';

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
  MalformedContentType: 'nonsense',
  StringType: 'string',
  ErrorField: 'error',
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
  Zero: 0,
  One: 1,
  TempPrefix: 'worlds-parity-test-',
  EnvApiKey: 'sk-parity-env-secret',
  ClientAddress: '127.0.0.1',
  GeneratorSegment: 'generator',
  UnknownName: 'unknown',
  UnknownGeneratorPath: '/api/generator/unknown',
  BookkeepingSegment: 'bookkeeping',
  FindingsSegment: 'findings',
  EmptyCampaignId: '',
  RefusedTitle: 'Refused campaign',
  StaticPaths: Object.freeze(['/', '/styles.css']),
  ForeignHost: 'parity.example',
  ForeignOrigin: 'http://parity.example',
  WrongCsrfToken: 'parity-wrong-token',
  HostHeader: 'Host',
  MalformedEncodingPath: '/api/%zz',
  NulSegmentPath: '/api/%00',
  InvalidHostMessage: 'Forbidden: invalid Host header.',
  InvalidOriginMessage: 'Forbidden: invalid Origin or CSRF token.',
  MalformedEncodingMessage: 'Malformed URL path encoding.',
  NulSegmentMessage: 'Invalid URL path segment.',
});

let shared = null;

/**
 * @param {{method: string, path: string, body?: string, contentType?: string}} options
 * @returns {Promise<{status: number, body: unknown, headers: Headers}>}
 * @throws {Error}
 */
async function sendRequest({
  method,
  path: requestPath,
  body = PARITY_SUITE.EmptyJsonBody,
  contentType = RouteTestServer.Sample.JsonMime,
}) {
  const request = { method, path: requestPath };
  if (PARITY_SUITE.BodyMethods.includes(method)) {
    request.contentType = contentType;
    request.body = body;
  }
  const response = await shared.fetchResponse(request);
  const text = await response.text();
  const isJson =
    response.headers.get(RouteTestServer.Sample.ContentTypeHeader)?.startsWith(RouteTestServer.Sample.JsonMime) === true;
  return {
    status: response.status,
    body: isJson && text.length > PARITY_SUITE.Zero ? JSON.parse(text) : null,
    headers: response.headers,
  };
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
      RouteTestServer.assertSecurityHeaders(answer.headers, [], label);
      sent += PARITY_SUITE.One;
    }
  }
  return sent;
}

describe('HTTP parity of the API surface', () => {
  before(async () => {
    shared = await RouteTestServer.start({
      tempPrefix: PARITY_SUITE.TempPrefix,
      envApiKey: PARITY_SUITE.EnvApiKey,
    });
  });

  after(async () => {
    if (shared !== null) {
      await shared.stop();
    }
  });

  it('answers every method of every endpoint with its support and rate bucket', async () => {
    const limiter = shared.rateLimiter;
    let sent = PARITY_SUITE.Zero;
    for (const row of EndpointTable.Rows) {
      const requestPath = EndpointTable.samplePath(row.path);
      assert.deepEqual(Object.keys(row.answers).toSorted(), Object.keys(row.routes).toSorted(), row.path);
      for (const method of HttpMethod.Values) {
        const label = `${method} ${requestPath}`;
        limiter.buckets.length = PARITY_SUITE.Zero;
        const answer = await sendRequest({ method, path: requestPath });
        RouteTestServer.assertSecurityHeaders(answer.headers, [], label);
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
      const answer = await shared.requestAsWritten({ method: HttpMethod.Get, path: requestPath });
      assert.equal(answer.status, HttpStatus.Ok, requestPath);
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
      RouteTestServer.assertSecurityHeaders(answer.headers, [], label);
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
    RouteTestServer.assertSecurityHeaders(answer.headers, [], PARITY_SUITE.SyncSavePath);
  });

  it('passes encoded draft ids to the handler decoded', async () => {
    for (const [encodedId, decodedId] of PARITY_SUITE.DraftIdCases) {
      const requestPath = `${PARITY_SUITE.DraftsPrefix}${encodedId}`;
      const answer = await sendRequest({ method: HttpMethod.Get, path: requestPath });
      assert.equal(answer.status, HttpStatus.NotFound, requestPath);
      assert.deepEqual(answer.body, { error: `${PARITY_SUITE.DraftNotFoundPrefix}${decodedId}` }, requestPath);
    }
  });

  it('counts an unknown generator name against the api bucket', async () => {
    const campaignPath = RouteTestServer.itemPath(
      RouteTestServer.Sample.BogusCampaignId,
      PARITY_SUITE.GeneratorSegment,
      PARITY_SUITE.UnknownName,
    );

    const buckets = await shared.sendForBuckets([
      RouteTestServer.postRequest(PARITY_SUITE.UnknownGeneratorPath),
      RouteTestServer.postRequest(campaignPath),
    ]);

    assert.deepEqual(buckets, [RouteBucket.Api, RouteBucket.Api]);
  });

  it('answers 429 to a refused request before any handler runs', async (testContext) => {
    const { store } = shared.server;
    const storedBefore = store.listCampaigns();
    const consume = RouteTestServer.refuseEveryRequest(testContext, shared.rateLimiter);
    const refused = [
      RouteTestServer.postRequest(RouteTestServer.CampaignsPath, { title: PARITY_SUITE.RefusedTitle }),
      { method: HttpMethod.Put, path: RouteTestServer.CampaignsPath },
      { method: HttpMethod.Get, path: PARITY_SUITE.MissingPath },
      {
        method: HttpMethod.Get,
        path: RouteTestServer.collectionPath(PARITY_SUITE.EmptyCampaignId, PARITY_SUITE.FindingsSegment),
      },
    ];

    for (const request of refused) {
      await RouteTestServer.assertRateLimited(await shared.fetchResponse(request));
    }

    assert.deepEqual(
      consume.mock.calls.map((call) => call.arguments),
      refused.map(() => [RouteBucket.Api, PARITY_SUITE.ClientAddress]),
    );
    assert.deepEqual(store.listCampaigns(), storedBefore);
  });

  it('counts the bookkeeping path only for another method or an empty campaign id', async () => {
    const campaignId = await shared.createCampaignId(PARITY_SUITE.RefusedTitle);
    const bookkeepingPath = RouteTestServer.collectionPath(campaignId, PARITY_SUITE.BookkeepingSegment);
    const emptiedPath = RouteTestServer.collectionPath(
      PARITY_SUITE.EmptyCampaignId,
      PARITY_SUITE.BookkeepingSegment,
    );

    assert.deepEqual(await shared.sendForBuckets([{ method: HttpMethod.Get, path: bookkeepingPath }]), []);
    assert.deepEqual(
      await shared.sendForBuckets([
        RouteTestServer.postRequest(bookkeepingPath),
        { method: HttpMethod.Get, path: emptiedPath },
      ]),
      [RouteBucket.Api, RouteBucket.Api],
    );
  });

  it('does not count a static file request', async () => {
    const { buckets } = shared.rateLimiter;
    buckets.length = PARITY_SUITE.Zero;

    for (const requestPath of PARITY_SUITE.StaticPaths) {
      const response = await shared.fetchResponse({ method: HttpMethod.Get, path: requestPath });
      assert.equal(response.status, HttpStatus.Ok, requestPath);
      await response.arrayBuffer();
    }

    assert.deepEqual(buckets, []);
  });

  it('does not count a request refused by a guard before routing', async () => {
    const sample = RouteTestServer.Sample;
    const { url, csrfToken } = shared.server;
    const { buckets } = shared.rateLimiter;
    buckets.length = PARITY_SUITE.Zero;
    const cases = [
      {
        request: {
          method: HttpMethod.Get,
          path: PARITY_SUITE.HealthPath,
          headers: { [PARITY_SUITE.HostHeader]: PARITY_SUITE.ForeignHost },
        },
        status: HttpStatus.Forbidden,
        error: PARITY_SUITE.InvalidHostMessage,
      },
      {
        request: {
          method: HttpMethod.Post,
          path: RouteTestServer.CampaignsPath,
          headers: { [sample.OriginHeader]: PARITY_SUITE.ForeignOrigin, [sample.CsrfHeader]: csrfToken },
        },
        status: HttpStatus.Forbidden,
        error: PARITY_SUITE.InvalidOriginMessage,
      },
      {
        request: {
          method: HttpMethod.Post,
          path: RouteTestServer.CampaignsPath,
          headers: { [sample.OriginHeader]: url, [sample.CsrfHeader]: PARITY_SUITE.WrongCsrfToken },
        },
        status: HttpStatus.Forbidden,
        error: PARITY_SUITE.InvalidOriginMessage,
      },
      {
        request: { method: HttpMethod.Get, path: PARITY_SUITE.MalformedEncodingPath },
        status: HttpStatus.BadRequest,
        error: PARITY_SUITE.MalformedEncodingMessage,
      },
      {
        request: { method: HttpMethod.Get, path: PARITY_SUITE.NulSegmentPath },
        status: HttpStatus.BadRequest,
        error: PARITY_SUITE.NulSegmentMessage,
      },
    ];

    for (const { request, status, error } of cases) {
      const answer = await shared.requestAsWritten(request);
      assert.equal(answer.status, status, error);
      assert.deepEqual(JSON.parse(answer.body), { error }, error);
    }

    assert.deepEqual(buckets, []);
  });
});
