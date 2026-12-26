import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { RouteApp } from '../src/http/RouteApp.mjs';
import { HttpMethod } from '../src/http/enums/HttpMethod.mjs';
import { HttpStatus } from '../src/http/enums/HttpStatus.mjs';
import { RouteBucket } from '../src/http/enums/RouteBucket.mjs';
import { RouteTestServer } from './support/RouteTestServer.mjs';

const ROUTE_APP_SUITE = Object.freeze({
  TempPrefix: 'worlds-route-app-test-',
  FirstEnvApiKey: 'sk-route-app-first-secret',
  SecondEnvApiKey: 'sk-route-app-second-secret',
  CampaignTitle: 'Route app campaign',
  ItemsSegment: 'items',
  EmptyCampaignId: '',
  FindingsSegment: 'findings',
  UnknownPath: '/api/route-app-unknown',
  NotFoundText: 'Not found.',
  OwnPath: '/api/things',
  ParameterPath: '/api/things/:thingId/parts',
  EmptyParameterUrl: '/api/things//parts',
  OtherOnlyPath: '/api/other-things',
  NoCalls: 0,
});

const FIRST_OPTIONS = Object.freeze({
  tempPrefix: ROUTE_APP_SUITE.TempPrefix,
  envApiKey: ROUTE_APP_SUITE.FirstEnvApiKey,
});

const SECOND_OPTIONS = Object.freeze({
  tempPrefix: ROUTE_APP_SUITE.TempPrefix,
  envApiKey: ROUTE_APP_SUITE.SecondEnvApiKey,
});

/**
 * @param {import('node:test').TestContext} testContext
 * @returns {Promise<{first: RouteTestServer, second: RouteTestServer}>}
 * @throws {Error}
 */
async function startPair(testContext) {
  const first = await RouteTestServer.startForTest(testContext, FIRST_OPTIONS);
  const second = await RouteTestServer.startForTest(testContext, SECOND_OPTIONS);
  return { first, second };
}

/**
 * @param {import('node:test').TestContext} testContext
 * @param {RouteTestServer} running
 * @returns {Promise<void>}
 * @throws {Error}
 */
async function assertOwnListFailure(testContext, running) {
  await running.assertRedactedListFailure(
    testContext,
    running.server.store.listCampaigns.name,
    RouteTestServer.CampaignsPath,
  );
}

/**
 * @param {RouteTestServer} running
 * @returns {Promise<string[]>}
 * @throws {Error}
 */
async function readCampaignIds(running) {
  return RouteTestServer.listedIds(await running.readOk(RouteTestServer.CampaignsPath));
}

describe('RouteApp shared by two servers', () => {
  it('answers each server from its own store and logs a failure in its own log', async (testContext) => {
    const { first, second } = await startPair(testContext);
    const campaignId = await first.createCampaignId(ROUTE_APP_SUITE.CampaignTitle);

    assert.equal((await readCampaignIds(first)).includes(campaignId), true);
    assert.equal((await readCampaignIds(second)).includes(campaignId), false);
    await assertOwnListFailure(testContext, first);
    assert.deepEqual(second.callsFor(RouteTestServer.Level.Error, RouteTestServer.ErrorScope), []);
    await assertOwnListFailure(testContext, second);
  });

  it('answers the second server with its own handler on a route the first registered', async (testContext) => {
    const { first, second } = await startPair(testContext);

    await assertOwnListFailure(testContext, second);
    await first.readOk(RouteTestServer.CampaignsPath);
  });

  it('is one object and takes nothing new from a server started after it is ready', async (testContext) => {
    assert.equal(RouteApp.shared(), RouteApp.shared());
    const first = await RouteTestServer.startForTest(testContext, FIRST_OPTIONS);
    await first.readOk(RouteTestServer.CampaignsPath);

    const second = await RouteTestServer.startForTest(testContext, SECOND_OPTIONS);

    await second.readOk(RouteTestServer.CampaignsPath);
  });

  it('serves each server its own items and answers 404 to an unknown path and an empty parameter', async (testContext) => {
    const suite = ROUTE_APP_SUITE;
    const { first, second } = await startPair(testContext);
    const campaignId = await second.createCampaignId(suite.CampaignTitle);
    const itemsPath = RouteTestServer.collectionPath(campaignId, suite.ItemsSegment);

    await second.readOk(itemsPath);
    await first.assertCampaignNotFound([{ method: HttpMethod.Get, path: itemsPath }], campaignId);
    const plainPaths = [
      suite.UnknownPath,
      RouteTestServer.collectionPath(suite.EmptyCampaignId, suite.FindingsSegment),
    ];
    for (const path of plainPaths) {
      await second.assertErrorAnswer({ method: HttpMethod.Get, path }, HttpStatus.NotFound, suite.NotFoundText);
    }
  });
});

/**
 * @param {string} url
 * @param {string} requestPath
 * @returns {Promise<void>}
 * @throws {Error}
 */
async function assertNotFound(url, requestPath) {
  const response = await fetch(`${url}${requestPath}`);
  assert.equal(response.status, HttpStatus.NotFound, requestPath);
  assert.deepEqual(await response.json(), { error: ROUTE_APP_SUITE.NotFoundText }, requestPath);
  RouteTestServer.assertSecurityHeaders(response.headers);
}

/**
 * @param {import('node:test').TestContext} testContext
 * @returns {import('node:test').Mock<Function>}
 */
function answeringStandIn(testContext) {
  return testContext.mock.fn((request, reply) => reply.send({}));
}

describe('RouteApp.ensureRoute', () => {
  it('registers a repeated route once and answers 404 for a table without the path', async (testContext) => {
    const suite = ROUTE_APP_SUITE;
    const app = new RouteApp();
    const table = RouteTestServer.createBareTable(app);
    app.ensureRoute(HttpMethod.Get, suite.OwnPath, {});
    app.ensureRoute(HttpMethod.Get, suite.OwnPath, {});
    const url = await RouteTestServer.serveRouteApp(testContext, app, table);

    await assertNotFound(url, suite.OwnPath);

    assert.equal(table.handlerFor(HttpMethod.Get, suite.OwnPath), null);
    assert.deepEqual(table.rateLimiter.buckets, [RouteBucket.Api]);
  });
});

describe('RouteApp rate limit', () => {
  it('counts the same path against the bucket of the table that receives it', async (testContext) => {
    const suite = ROUTE_APP_SUITE;
    const app = new RouteApp();
    const first = RouteTestServer.createBareTable(app);
    const second = RouteTestServer.createBareTable(app);
    const handler = answeringStandIn(testContext);
    first.add(suite.OwnPath, { [HttpMethod.Get]: { bucket: RouteBucket.Llm, handler } });
    second.add(suite.OwnPath, { [HttpMethod.Get]: { bucket: RouteBucket.Api, handler } });
    const firstUrl = await RouteTestServer.serveRouteApp(testContext, app, first);
    const secondUrl = await RouteTestServer.serveRouteApp(testContext, app, second);

    for (const url of [firstUrl, secondUrl]) {
      const response = await fetch(`${url}${suite.OwnPath}`);
      assert.equal(response.status, HttpStatus.Ok, url);
    }

    assert.deepEqual(first.rateLimiter.buckets, [RouteBucket.Llm]);
    assert.deepEqual(second.rateLimiter.buckets, [RouteBucket.Api]);
  });

  it('counts an unknown path, an empty parameter and a path of another table against api', async (testContext) => {
    const suite = ROUTE_APP_SUITE;
    const app = new RouteApp();
    const owner = RouteTestServer.createBareTable(app);
    const receiver = RouteTestServer.createBareTable(app);
    const handler = answeringStandIn(testContext);
    owner.add(suite.OtherOnlyPath, { [HttpMethod.Get]: { bucket: RouteBucket.Llm, handler } });
    receiver.add(suite.ParameterPath, { [HttpMethod.Get]: { bucket: RouteBucket.Llm, handler } });
    const url = await RouteTestServer.serveRouteApp(testContext, app, receiver);
    const paths = [suite.UnknownPath, suite.EmptyParameterUrl, suite.OtherOnlyPath];

    for (const requestPath of paths) {
      await assertNotFound(url, requestPath);
    }

    assert.deepEqual(receiver.rateLimiter.buckets, paths.map(() => RouteBucket.Api));
    assert.deepEqual(owner.rateLimiter.buckets, []);
    assert.equal(handler.mock.callCount(), suite.NoCalls);
  });

  it('keeps a refused request from the handler', async (testContext) => {
    const suite = ROUTE_APP_SUITE;
    const app = new RouteApp();
    const table = RouteTestServer.createBareTable(app);
    const handler = answeringStandIn(testContext);
    table.add(suite.OwnPath, { [HttpMethod.Get]: { bucket: RouteBucket.Api, handler } });
    RouteTestServer.refuseEveryRequest(testContext, table.rateLimiter);
    const url = await RouteTestServer.serveRouteApp(testContext, app, table);

    await RouteTestServer.assertRateLimited(await fetch(`${url}${suite.OwnPath}`));

    assert.equal(handler.mock.callCount(), suite.NoCalls);
  });
});
