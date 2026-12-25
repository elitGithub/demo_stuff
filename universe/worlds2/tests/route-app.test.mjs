import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { RouteApp } from '../src/http/RouteApp.mjs';
import { RouteTable } from '../src/http/RouteTable.mjs';
import { HttpMethod } from '../src/http/enums/HttpMethod.mjs';
import { HttpStatus } from '../src/http/enums/HttpStatus.mjs';
import { RouteBucket } from '../src/http/enums/RouteBucket.mjs';
import { RouteTestServer } from './support/RouteTestServer.mjs';

const ROUTE_APP_SUITE = Object.freeze({
  TempPrefix: 'worlds-route-app-test-',
  FirstEnvApiKey: 'sk-route-app-first-secret',
  SecondEnvApiKey: 'sk-route-app-second-secret',
  CampaignTitle: 'Route app campaign',
  LegacySegment: 'items',
  EmptyCampaignId: '',
  FindingsSegment: 'findings',
  UnknownPath: '/api/route-app-unknown',
  NotFoundText: 'Not found.',
  OwnPath: '/api/things',
  LegacyAnswer: 'legacy-answer',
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

  it('hands an unknown path and an empty parameter to the old chain of the receiving server', async (testContext) => {
    const suite = ROUTE_APP_SUITE;
    const { first, second } = await startPair(testContext);
    const campaignId = await second.createCampaignId(suite.CampaignTitle);
    const legacyPath = RouteTestServer.collectionPath(campaignId, suite.LegacySegment);

    await second.readOk(legacyPath);
    await first.assertCampaignNotFound([{ method: HttpMethod.Get, path: legacyPath }], campaignId);
    const plainPaths = [
      suite.UnknownPath,
      RouteTestServer.collectionPath(suite.EmptyCampaignId, suite.FindingsSegment),
    ];
    for (const path of plainPaths) {
      await second.assertErrorAnswer({ method: HttpMethod.Get, path }, HttpStatus.NotFound, suite.NotFoundText);
    }
  });
});

describe('RouteApp.ensureRoute', () => {
  it('registers a repeated route once and leaves a table without the path to its old chain', async (testContext) => {
    const suite = ROUTE_APP_SUITE;
    const app = new RouteApp();
    const contexts = [];
    const table = new RouteTable({
      app,
      errorAnswer: Object.freeze({}),
      /**
       * @param {import('node:http').IncomingMessage} rawRequest
       * @param {import('node:http').ServerResponse} rawResponse
       * @param {import('../src/http/RequestContext.mjs').RequestContext} context
       * @returns {Promise<void>}
       */
      runLegacy: async (rawRequest, rawResponse, context) => {
        contexts.push(context);
        rawResponse.end(suite.LegacyAnswer);
      },
    });
    app.ensureRoute(HttpMethod.Get, suite.OwnPath, { bucket: RouteBucket.Api });
    app.ensureRoute(HttpMethod.Get, suite.OwnPath, { bucket: RouteBucket.Api });
    const url = await RouteTestServer.serveRouteApp(testContext, app, table);

    const response = await fetch(`${url}${suite.OwnPath}`);

    assert.equal(table.handlerFor(HttpMethod.Get, suite.OwnPath), null);
    assert.equal(await response.text(), suite.LegacyAnswer);
    assert.deepEqual(contexts.map((context) => context.table), [table]);
  });
});
