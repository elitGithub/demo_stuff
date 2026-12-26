import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { RateLimiter } from '../src/http/RateLimiter.mjs';
import { RouteApp } from '../src/http/RouteApp.mjs';
import { RouteTable } from '../src/http/RouteTable.mjs';
import { HttpMethod } from '../src/http/enums/HttpMethod.mjs';
import { HttpStatus } from '../src/http/enums/HttpStatus.mjs';
import { RouteBucket } from '../src/http/enums/RouteBucket.mjs';
import { OptionsContract } from './support/OptionsContract.mjs';
import { RouteTestServer } from './support/RouteTestServer.mjs';

const ROUTE_TABLE_SUITE = Object.freeze({
  NotAllowedBody: Object.freeze({ error: 'Method not allowed.' }),
  MethodLabels: Object.freeze([
    Object.freeze([HttpMethod.Get, 'GET']),
    Object.freeze([HttpMethod.Post, 'POST']),
    Object.freeze([HttpMethod.Put, 'PUT']),
    Object.freeze([HttpMethod.Patch, 'PATCH']),
    Object.freeze([HttpMethod.Delete, 'DELETE']),
  ]),
  BucketLabels: Object.freeze([
    Object.freeze([RouteBucket.Llm, 'LLM']),
    Object.freeze([RouteBucket.Api, 'API']),
    Object.freeze([RouteBucket.Exempt, 'Exempt']),
  ]),
  UnknownValue: 'unknown',
  Path: '/api/things',
  FirstStaticPath: '/api/first',
  SecondStaticPath: '/api/second',
  ParameterPath: '/api/items/:itemId',
  StaticSiblingPath: '/api/items/special',
  ParameterUrl: '/api/items/abc',
  ParameterValue: 'abc',
  FirstValue: 'first-value',
  SecondValue: 'second-value',
  GetAnswer: 'get-answer',
  PostAnswer: 'post-answer',
  EmptyText: '',
  NumberValue: 5,
  ExtraKeyValue: true,
});

/**
 * @param {string} answer
 * @returns {(request: import('fastify').FastifyRequest, reply: import('fastify').FastifyReply) => void}
 */
function answering(answer) {
  /**
   * @param {import('fastify').FastifyRequest} request
   * @param {import('fastify').FastifyReply} reply
   * @returns {void}
   */
  return (request, reply) => {
    reply.send({
      answer,
      value: request.routeOptions.config.value ?? null,
      params: request.params,
    });
  };
}

/**
 * @returns {{app: RouteApp, table: RouteTable}}
 * @throws {TypeError | RangeError}
 */
function createTable() {
  const app = new RouteApp();
  return { app, table: RouteTestServer.createBareTable(app) };
}

/**
 * @param {string} serverUrl
 * @param {string} method
 * @param {string} requestPath
 * @returns {Promise<{status: number, body: object}>}
 * @throws {Error}
 */
async function send(serverUrl, method, requestPath) {
  const response = await fetch(`${serverUrl}${requestPath}`, { method });
  return { status: response.status, body: await response.json() };
}

/**
 * @param {string} serverUrl
 * @param {string} requestPath
 * @param {ReadonlyArray<string>} methods
 * @returns {Promise<void>}
 * @throws {assert.AssertionError}
 */
async function assertNotAllowed(serverUrl, requestPath, methods) {
  const suite = ROUTE_TABLE_SUITE;
  for (const method of methods) {
    const answer = await send(serverUrl, method, requestPath);
    assert.equal(answer.status, HttpStatus.MethodNotAllowed);
    assert.deepEqual(answer.body, suite.NotAllowedBody);
  }
}

describe('route enums', () => {
  it('labels each HttpMethod and RouteBucket case and rejects other values', () => {
    const suite = ROUTE_TABLE_SUITE;

    assert.deepEqual(HttpMethod.Values, suite.MethodLabels.map(([method]) => method));
    for (const [method, label] of suite.MethodLabels) {
      assert.equal(HttpMethod.label(method), label);
    }
    for (const [bucket, label] of suite.BucketLabels) {
      assert.equal(RouteBucket.label(bucket), label);
    }
    assert.throws(() => HttpMethod.label(suite.UnknownValue), RangeError);
    assert.throws(() => RouteBucket.label(suite.UnknownValue), RangeError);
    assert.equal(RouteBucket.Llm, RateLimiter.Bucket.Llm);
    assert.equal(RouteBucket.Api, RateLimiter.Bucket.Api);
  });
});

describe('RouteTable.add', () => {
  it('reaches the handler for the given method and answers 405 for the other four', async (testContext) => {
    const suite = ROUTE_TABLE_SUITE;
    const { app, table } = createTable();
    table.add(suite.Path, {
      [HttpMethod.Get]: { bucket: RouteBucket.Api, handler: answering(suite.GetAnswer) },
    });
    const url = await RouteTestServer.serveRouteApp(testContext, app, table);

    const response = await send(url, HttpMethod.Get, suite.Path);

    assert.equal(response.status, HttpStatus.Ok);
    assert.equal(response.body.answer, suite.GetAnswer);
    await assertNotAllowed(url, suite.Path, HttpMethod.Values.filter((method) => method !== HttpMethod.Get));
  });

  it('reaches both handlers of a path with two methods and answers 405 for the other three', async (testContext) => {
    const suite = ROUTE_TABLE_SUITE;
    const { app, table } = createTable();
    table.add(suite.Path, {
      [HttpMethod.Get]: { bucket: RouteBucket.Api, handler: answering(suite.GetAnswer) },
      [HttpMethod.Post]: { bucket: RouteBucket.Llm, handler: answering(suite.PostAnswer) },
    });
    const url = await RouteTestServer.serveRouteApp(testContext, app, table);

    const read = await send(url, HttpMethod.Get, suite.Path);
    const write = await send(url, HttpMethod.Post, suite.Path);

    assert.equal(read.body.answer, suite.GetAnswer);
    assert.equal(write.body.answer, suite.PostAnswer);
    await assertNotAllowed(
      url,
      suite.Path,
      HttpMethod.Values.filter((method) => method !== HttpMethod.Get && method !== HttpMethod.Post),
    );
  });

  it('exposes the value alone in the route config and keeps the bucket in the table', async (testContext) => {
    const suite = ROUTE_TABLE_SUITE;
    const { app, table } = createTable();
    const ensured = testContext.mock.method(app, app.ensureRoute.name);
    table.add(suite.Path, {
      [HttpMethod.Post]: {
        bucket: RouteBucket.Llm,
        handler: answering(suite.PostAnswer),
        value: suite.FirstValue,
      },
    });

    const url = await RouteTestServer.serveRouteApp(testContext, app, table);

    const response = await send(url, HttpMethod.Post, suite.Path);
    await assertNotAllowed(url, suite.Path, [HttpMethod.Put]);

    assert.equal(table.bucketFor(HttpMethod.Post, suite.Path), RouteBucket.Llm);
    assert.equal(response.body.value, suite.FirstValue);
    const putCall = ensured.mock.calls.find((call) => call.arguments.includes(HttpMethod.Put));
    assert.deepEqual(putCall.arguments, [HttpMethod.Put, suite.Path, {}]);
    assert.deepEqual(table.rateLimiter.buckets, [RouteBucket.Llm, RouteBucket.Api]);
  });

  it('answers the listed bucket of a method and api for an unlisted method or an unknown path', () => {
    const suite = ROUTE_TABLE_SUITE;
    const { table } = createTable();
    const handler = answering(suite.GetAnswer);
    table.add(suite.Path, {
      [HttpMethod.Get]: { bucket: RouteBucket.Exempt, handler },
      [HttpMethod.Post]: { bucket: RouteBucket.Llm, handler },
    });

    assert.equal(table.bucketFor(HttpMethod.Get, suite.Path), RouteBucket.Exempt);
    assert.equal(table.bucketFor(HttpMethod.Post, suite.Path), RouteBucket.Llm);
    assert.equal(table.bucketFor(HttpMethod.Put, suite.Path), RouteBucket.Api);
    assert.equal(table.bucketFor(HttpMethod.Post, suite.FirstStaticPath), RouteBucket.Api);
  });

  it('delivers its own value to each of two paths sharing a handler', async (testContext) => {
    const suite = ROUTE_TABLE_SUITE;
    const { app, table } = createTable();
    const handler = answering(suite.GetAnswer);
    table.add(suite.FirstStaticPath, {
      [HttpMethod.Get]: { bucket: RouteBucket.Api, handler, value: suite.FirstValue },
    });
    table.add(suite.SecondStaticPath, {
      [HttpMethod.Get]: { bucket: RouteBucket.Api, handler, value: suite.SecondValue },
    });
    const url = await RouteTestServer.serveRouteApp(testContext, app, table);

    const first = await send(url, HttpMethod.Get, suite.FirstStaticPath);
    const second = await send(url, HttpMethod.Get, suite.SecondStaticPath);

    assert.equal(first.body.value, suite.FirstValue);
    assert.equal(second.body.value, suite.SecondValue);
  });

  it('delivers a path parameter and lets a static sibling win on every method', async (testContext) => {
    const suite = ROUTE_TABLE_SUITE;
    const { app, table } = createTable();
    const parameterRoutes = Object.fromEntries(
      HttpMethod.Values.map((method) => [method, { bucket: RouteBucket.Api, handler: answering(suite.PostAnswer) }]),
    );
    table.add(suite.ParameterPath, parameterRoutes);
    table.add(suite.StaticSiblingPath, {
      [HttpMethod.Get]: { bucket: RouteBucket.Api, handler: answering(suite.GetAnswer) },
    });

    const url = await RouteTestServer.serveRouteApp(testContext, app, table);

    const parameter = await send(url, HttpMethod.Get, suite.ParameterUrl);
    const sibling = await send(url, HttpMethod.Get, suite.StaticSiblingPath);

    assert.equal(parameter.body.params.itemId, suite.ParameterValue);
    assert.equal(sibling.body.answer, suite.GetAnswer);
    await assertNotAllowed(url, suite.StaticSiblingPath, HttpMethod.Values.filter((method) => method !== HttpMethod.Get));
  });

  it('throws TypeError for a path added twice to one table and accepts it on a second table', () => {
    const suite = ROUTE_TABLE_SUITE;
    const { app, table } = createTable();
    const firstHandler = answering(suite.GetAnswer);
    const secondHandler = answering(suite.PostAnswer);
    table.add(suite.Path, { [HttpMethod.Get]: { bucket: RouteBucket.Api, handler: firstHandler } });
    const routes = Object.freeze({
      [HttpMethod.Get]: { bucket: RouteBucket.Api, handler: secondHandler },
      [HttpMethod.Post]: { bucket: RouteBucket.Api, handler: secondHandler },
    });

    assert.throws(() => table.add(suite.Path, routes), TypeError);
    assert.equal(table.handlerFor(HttpMethod.Get, suite.Path), firstHandler);
    assert.notEqual(table.handlerFor(HttpMethod.Post, suite.Path), secondHandler);

    const otherTable = RouteTestServer.createBareTable(app);
    assert.doesNotThrow(() => otherTable.add(suite.Path, routes));
    assert.equal(otherTable.handlerFor(HttpMethod.Get, suite.Path), secondHandler);
  });

  it('throws TypeError for each invalid argument', () => {
    const suite = ROUTE_TABLE_SUITE;
    const { table } = createTable();
    const handler = answering(suite.GetAnswer);
    const entry = Object.freeze({ bucket: RouteBucket.Api, handler });
    const validRoutes = Object.freeze({ [HttpMethod.Get]: entry });

    assert.throws(() => table.add(suite.EmptyText, validRoutes), TypeError);
    assert.throws(() => table.add(suite.NumberValue, validRoutes), TypeError);
    assert.throws(() => table.add(suite.Path, null), TypeError);
    assert.throws(() => table.add(suite.Path, new Map()), TypeError);
    assert.throws(() => table.add(suite.Path, {}), TypeError);
    assert.throws(() => table.add(suite.Path, { [suite.UnknownValue]: entry }), TypeError);
    assert.throws(() => table.add(suite.Path, { [HttpMethod.Get]: handler }), TypeError);
    assert.throws(() => table.add(suite.Path, { [HttpMethod.Get]: { handler } }), TypeError);
    assert.throws(
      () => table.add(suite.Path, { [HttpMethod.Get]: { bucket: suite.UnknownValue, handler } }),
      TypeError,
    );
    assert.throws(() => table.add(suite.Path, { [HttpMethod.Get]: { bucket: RouteBucket.Api } }), TypeError);
    assert.throws(
      () => table.add(suite.Path, { [HttpMethod.Get]: { ...entry, value: suite.EmptyText } }),
      TypeError,
    );
    assert.throws(
      () => table.add(suite.Path, { [HttpMethod.Get]: { ...entry, value: suite.NumberValue } }),
      TypeError,
    );
    assert.throws(
      () => table.add(suite.Path, { [HttpMethod.Get]: { ...entry, [suite.UnknownValue]: suite.ExtraKeyValue } }),
      TypeError,
    );
  });
});

describe('RouteTable constructor', () => {
  it('rejects a non-object and an unknown option', () => {
    OptionsContract.assertRejectsBadOptions(
      (options) => new RouteTable(options),
      Object.freeze({ app: Object.freeze({}), errorAnswer: Object.freeze({}), rateLimiter: Object.freeze({}) }),
    );
  });
});
