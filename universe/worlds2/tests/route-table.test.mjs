import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import Fastify from 'fastify';
import { RateLimiter } from '../src/http/RateLimiter.mjs';
import { RouteTable } from '../src/http/RouteTable.mjs';
import { HttpMethod } from '../src/http/enums/HttpMethod.mjs';
import { HttpStatus } from '../src/http/enums/HttpStatus.mjs';
import { RouteBucket } from '../src/http/enums/RouteBucket.mjs';
import { OptionsContract } from './support/OptionsContract.mjs';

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
  RequestHook: 'onRequest',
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
      bucket: request.routeOptions.config.bucket,
      value: request.routeOptions.config.value ?? null,
      params: request.params,
    });
  };
}

/**
 * @param {import('node:test').TestContext} testContext
 * @returns {{app: import('fastify').FastifyInstance, table: RouteTable}}
 * @throws {TypeError}
 */
function createTable(testContext) {
  const app = Fastify({ exposeHeadRoutes: false });
  testContext.after(() => app.close());
  return { app, table: new RouteTable({ app }) };
}

/**
 * @param {import('fastify').FastifyInstance} app
 * @param {string} url
 * @param {ReadonlyArray<string>} methods
 * @returns {Promise<void>}
 * @throws {assert.AssertionError}
 */
async function assertNotAllowed(app, url, methods) {
  const suite = ROUTE_TABLE_SUITE;
  for (const method of methods) {
    const response = await app.inject({ method, url });
    assert.equal(response.statusCode, HttpStatus.MethodNotAllowed);
    assert.deepEqual(response.json(), suite.NotAllowedBody);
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
    const { app, table } = createTable(testContext);
    table.add(suite.Path, {
      [HttpMethod.Get]: { bucket: RouteBucket.Api, handler: answering(suite.GetAnswer) },
    });

    const response = await app.inject({ method: HttpMethod.Get, url: suite.Path });

    assert.equal(response.statusCode, HttpStatus.Ok);
    assert.equal(response.json().answer, suite.GetAnswer);
    await assertNotAllowed(app, suite.Path, HttpMethod.Values.filter((method) => method !== HttpMethod.Get));
  });

  it('reaches both handlers of a path with two methods and answers 405 for the other three', async (testContext) => {
    const suite = ROUTE_TABLE_SUITE;
    const { app, table } = createTable(testContext);
    table.add(suite.Path, {
      [HttpMethod.Get]: { bucket: RouteBucket.Api, handler: answering(suite.GetAnswer) },
      [HttpMethod.Post]: { bucket: RouteBucket.Llm, handler: answering(suite.PostAnswer) },
    });

    const read = await app.inject({ method: HttpMethod.Get, url: suite.Path });
    const write = await app.inject({ method: HttpMethod.Post, url: suite.Path });

    assert.equal(read.json().answer, suite.GetAnswer);
    assert.equal(write.json().answer, suite.PostAnswer);
    await assertNotAllowed(
      app,
      suite.Path,
      HttpMethod.Values.filter((method) => method !== HttpMethod.Get && method !== HttpMethod.Post),
    );
  });

  it('exposes the bucket and value in the route config and gives a 405 route the api bucket', async (testContext) => {
    const suite = ROUTE_TABLE_SUITE;
    const { app, table } = createTable(testContext);
    const buckets = new Map();
    app.addHook(
      suite.RequestHook,
      /**
       * @param {import('fastify').FastifyRequest} request
       * @returns {Promise<void>}
       */
      async (request) => {
        buckets.set(request.method, request.routeOptions.config.bucket);
      },
    );
    table.add(suite.Path, {
      [HttpMethod.Post]: {
        bucket: RouteBucket.Llm,
        handler: answering(suite.PostAnswer),
        value: suite.FirstValue,
      },
    });

    const response = await app.inject({ method: HttpMethod.Post, url: suite.Path });
    await app.inject({ method: HttpMethod.Put, url: suite.Path });

    assert.equal(response.json().bucket, RouteBucket.Llm);
    assert.equal(response.json().value, suite.FirstValue);
    assert.equal(buckets.get(HttpMethod.Put), RouteBucket.Api);
  });

  it('delivers its own value to each of two paths sharing a handler', async (testContext) => {
    const suite = ROUTE_TABLE_SUITE;
    const { app, table } = createTable(testContext);
    const handler = answering(suite.GetAnswer);
    table.add(suite.FirstStaticPath, {
      [HttpMethod.Get]: { bucket: RouteBucket.Api, handler, value: suite.FirstValue },
    });
    table.add(suite.SecondStaticPath, {
      [HttpMethod.Get]: { bucket: RouteBucket.Api, handler, value: suite.SecondValue },
    });

    const first = await app.inject({ method: HttpMethod.Get, url: suite.FirstStaticPath });
    const second = await app.inject({ method: HttpMethod.Get, url: suite.SecondStaticPath });

    assert.equal(first.json().value, suite.FirstValue);
    assert.equal(second.json().value, suite.SecondValue);
  });

  it('delivers a path parameter and lets a static sibling win on every method', async (testContext) => {
    const suite = ROUTE_TABLE_SUITE;
    const { app, table } = createTable(testContext);
    const parameterRoutes = Object.fromEntries(
      HttpMethod.Values.map((method) => [method, { bucket: RouteBucket.Api, handler: answering(suite.PostAnswer) }]),
    );
    table.add(suite.ParameterPath, parameterRoutes);
    table.add(suite.StaticSiblingPath, {
      [HttpMethod.Get]: { bucket: RouteBucket.Api, handler: answering(suite.GetAnswer) },
    });

    const parameter = await app.inject({ method: HttpMethod.Get, url: suite.ParameterUrl });
    const sibling = await app.inject({ method: HttpMethod.Get, url: suite.StaticSiblingPath });

    assert.equal(parameter.json().params.itemId, suite.ParameterValue);
    assert.equal(sibling.json().answer, suite.GetAnswer);
    await assertNotAllowed(app, suite.StaticSiblingPath, HttpMethod.Values.filter((method) => method !== HttpMethod.Get));
  });

  it('throws TypeError for each invalid argument', (testContext) => {
    const suite = ROUTE_TABLE_SUITE;
    const { table } = createTable(testContext);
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
      Object.freeze({ app: Object.freeze({}) }),
    );
  });
});
