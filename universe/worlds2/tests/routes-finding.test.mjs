import assert from 'node:assert/strict';
import { after, before, describe, it } from 'node:test';
import { HttpServices } from '../src/http/HttpServices.mjs';
import { Security } from '../src/http/Security.mjs';
import { HttpMethod } from '../src/http/enums/HttpMethod.mjs';
import { HttpStatus } from '../src/http/enums/HttpStatus.mjs';
import { FindingRoutes } from '../src/http/routes/FindingRoutes.mjs';
import { CampaignType } from '../src/store/enums/CampaignType.mjs';
import { EntityRefKind } from '../src/store/enums/EntityRefKind.mjs';
import { FindingKind } from '../src/store/enums/FindingKind.mjs';
import { FindingStatus } from '../src/store/enums/FindingStatus.mjs';
import { ItemHolderKind } from '../src/store/enums/ItemHolderKind.mjs';
import { OptionsContract } from './support/OptionsContract.mjs';
import { RouteTestServer } from './support/RouteTestServer.mjs';

const FINDING_SUITE = Object.freeze({
  Segment: Object.freeze({
    Findings: 'findings',
    DismissAll: 'dismiss-all',
    Resolve: 'resolve',
  }),
  CampaignTitle: 'Finding routes campaign',
  SoloTitle: 'Finding routes solo campaign',
  BogusId: 'missing-finding-id',
  FirstSummary: 'The eye colour changed.',
  SecondSummary: 'The name is spelled two ways.',
  ItemName: 'Brass key',
  ItemDescription: 'A brass key with a bent tooth.',
  HolderRef: 'mara',
  HolderLabel: 'Mara',
  StatusQueryPrefix: '?status=',
  UnknownStatus: 'bogus',
  UnknownStatusMessage: 'Unknown FindingStatus: bogus',
  UnknownStatusAndLimitQuery: '?status=bogus&limit=0',
  UnknownAction: 'bogus',
  InvalidReplacementText: 5,
  InvalidActionMessage: 'Invalid finding resolution action: bogus',
  ReplacementTextMessage: 'replacementText must be null or a string.',
  NotFoundPrefix: 'Finding not found: ',
  AlreadyDismissedPrefix: 'Finding is already resolved (dismissed): ',
  RuledWithoutTargetMessage: 'Cannot resolve finding as Ruled without factId or replacementText.',
  Label: Object.freeze({
    DismissAll: 'dismissAllFindings',
    Resolve: 'resolveFinding',
  }),
  TempPrefix: 'worlds-routes-finding-test-',
  EnvApiKey: 'sk-routes-finding-env-secret',
});

const DISMISS_BODY = JSON.stringify({ action: FindingStatus.Dismissed });

const START_OPTIONS = Object.freeze({ tempPrefix: FINDING_SUITE.TempPrefix, envApiKey: FINDING_SUITE.EnvApiKey });

let shared = null;

/**
 * @param {string} campaignId
 * @returns {string}
 */
function findingsPath(campaignId) {
  return RouteTestServer.collectionPath(campaignId, FINDING_SUITE.Segment.Findings);
}

/**
 * @param {string} campaignId
 * @returns {string}
 */
function dismissAllPath(campaignId) {
  const { Segment } = FINDING_SUITE;
  return RouteTestServer.itemPath(campaignId, Segment.Findings, Segment.DismissAll);
}

/**
 * @param {string} campaignId
 * @param {string} findingId
 * @returns {string}
 */
function resolvePath(campaignId, findingId) {
  const { Segment } = FINDING_SUITE;
  return `${RouteTestServer.itemPath(campaignId, Segment.Findings, findingId)}/${Segment.Resolve}`;
}

/**
 * @param {string} campaignId
 * @param {Array<object>} items
 * @returns {Array<object>}
 * @throws {Error}
 */
function seedFindings(campaignId, items) {
  const { store } = shared.server;
  const pair = RouteTestServer.commitNarratorTurnPair(store, campaignId);
  return store.insertFindings(campaignId, pair.assistantTurn.id, items);
}

/**
 * @param {string} campaignId
 * @returns {Array<object>}
 * @throws {Error}
 */
function seedTwoFindings(campaignId) {
  return seedFindings(campaignId, [
    { kind: FindingKind.Contradiction, summary: FINDING_SUITE.FirstSummary },
    { kind: FindingKind.NameMismatch, summary: FINDING_SUITE.SecondSummary },
  ]);
}

/**
 * @param {string} campaignId
 * @returns {object}
 * @throws {Error}
 */
function createItem(campaignId) {
  return shared.server.store.worldState.createItem(campaignId, {
    name: FINDING_SUITE.ItemName,
    holderKind: ItemHolderKind.Npc,
    holderRef: FINDING_SUITE.HolderRef,
    holderLabel: FINDING_SUITE.HolderLabel,
  });
}

/**
 * @param {string} campaignId
 * @param {string} findingId
 * @param {object} fields
 * @returns {Promise<object>}
 * @throws {Error}
 */
async function resolveOk(campaignId, findingId, fields) {
  return await shared.sendExpecting(
    { method: HttpMethod.Post, path: resolvePath(campaignId, findingId), body: JSON.stringify(fields) },
    HttpStatus.Ok,
  );
}

/**
 * @param {string} campaignId
 * @param {string} findingId
 * @param {string} [reportedId]
 * @returns {Promise<void>}
 * @throws {Error}
 */
async function assertFindingNotFound(campaignId, findingId, reportedId = findingId) {
  await shared.assertErrorAnswer(
    { method: HttpMethod.Post, path: resolvePath(campaignId, findingId), body: DISMISS_BODY },
    HttpStatus.NotFound,
    `${FINDING_SUITE.NotFoundPrefix}${reportedId}`,
  );
}

/**
 * @param {string} campaignId
 * @returns {object}
 * @throws {Error}
 */
function readOpenFindings(campaignId) {
  return shared.server.store.listFindings(campaignId, { status: FindingStatus.Open });
}

/**
 * @param {string} campaignId
 * @returns {Array<{method: string, path: string, body?: string}>}
 */
function findingRequests(campaignId) {
  return [
    { method: HttpMethod.Get, path: findingsPath(campaignId) },
    { method: HttpMethod.Post, path: dismissAllPath(campaignId), body: RouteTestServer.Sample.MalformedBody },
    {
      method: HttpMethod.Post,
      path: resolvePath(campaignId, FINDING_SUITE.BogusId),
      body: RouteTestServer.Sample.MalformedBody,
    },
  ];
}

describe('Finding routes on Fastify', () => {
  before(async () => {
    shared = await RouteTestServer.start(START_OPTIONS);
  });

  after(async () => {
    if (shared !== null) {
      await shared.stop();
    }
  });

  it('lists the findings of the store and filters them by status', async () => {
    const campaignId = await shared.createCampaignId(FINDING_SUITE.CampaignTitle);
    const listPath = findingsPath(campaignId);
    const [dismissed, open] = seedTwoFindings(campaignId);
    const { store } = shared.server;
    store.resolveFinding(campaignId, dismissed.id, FindingStatus.Dismissed);

    const listed = await shared.readOk(listPath);
    assert.deepEqual(listed, JSON.parse(JSON.stringify(store.listFindings(campaignId))));
    assert.deepEqual(RouteTestServer.listedIds(listed).sort(), [dismissed.id, open.id].sort());
    for (const [status, finding] of [[FindingStatus.Dismissed, dismissed], [FindingStatus.Open, open]]) {
      const filtered = await shared.readOk(`${listPath}${FINDING_SUITE.StatusQueryPrefix}${status}`);
      assert.deepEqual(RouteTestServer.listedIds(filtered), [finding.id], status);
    }
  });

  it('validates the finding list query, the status before the limit', async () => {
    const campaignId = await shared.createCampaignId(FINDING_SUITE.CampaignTitle);
    const listPath = findingsPath(campaignId);

    await shared.assertRejectsBadListQuery(listPath);
    await shared.assertRejectsQueries(listPath, [
      [`${FINDING_SUITE.StatusQueryPrefix}${FINDING_SUITE.UnknownStatus}`, FINDING_SUITE.UnknownStatusMessage],
      [FINDING_SUITE.UnknownStatusAndLimitQuery, FINDING_SUITE.UnknownStatusMessage],
    ]);
  });

  it('pages through the findings once each', async () => {
    const campaignId = await shared.createCampaignId(FINDING_SUITE.CampaignTitle);
    const inserted = seedTwoFindings(campaignId);

    const { ids, nextCursor } = await shared.readTwoPageIds(findingsPath(campaignId));

    assert.deepEqual(ids.sort(), inserted.map((finding) => finding.id).sort());
    assert.equal(nextCursor, null);
  });

  it('dismisses every open finding with an empty body and accepts no key', async () => {
    const campaignId = await shared.createCampaignId(FINDING_SUITE.CampaignTitle);
    const requestPath = dismissAllPath(campaignId);
    const inserted = seedTwoFindings(campaignId);

    await shared.assertRejectsUnknownKey(HttpMethod.Post, requestPath, FINDING_SUITE.Label.DismissAll);
    const result = await shared.sendExpecting({ method: HttpMethod.Post, path: requestPath }, HttpStatus.Ok);

    assert.deepEqual(result, { dismissed: inserted.length });
    assert.deepEqual(readOpenFindings(campaignId).items, []);
  });

  it('dismisses one finding and refuses to resolve it again', async () => {
    const campaignId = await shared.createCampaignId(FINDING_SUITE.CampaignTitle);
    const [finding, other] = seedTwoFindings(campaignId);

    const resolved = await resolveOk(campaignId, finding.id, { action: FindingStatus.Dismissed });

    assert.equal(resolved.id, finding.id);
    assert.equal(resolved.status, FindingStatus.Dismissed);
    assert.deepEqual(RouteTestServer.listedIds(readOpenFindings(campaignId)), [other.id]);
    await shared.assertErrorAnswer(
      { method: HttpMethod.Post, path: resolvePath(campaignId, finding.id), body: DISMISS_BODY },
      HttpStatus.Conflict,
      `${FINDING_SUITE.AlreadyDismissedPrefix}${finding.id}`,
    );
  });

  it('rules on a finding about a world record with the replacement text', async () => {
    const campaignId = await shared.createCampaignId(FINDING_SUITE.CampaignTitle);
    const item = createItem(campaignId);
    const [finding] = seedFindings(campaignId, [
      { kind: FindingKind.Contradiction, factId: item.code, summary: FINDING_SUITE.FirstSummary },
    ]);

    const resolved = await resolveOk(campaignId, finding.id, {
      action: FindingStatus.Ruled,
      replacementText: FINDING_SUITE.ItemDescription,
    });

    assert.equal(resolved.status, FindingStatus.Ruled);
    const updated = shared.server.store.worldState.getItem(campaignId, item.code);
    assert.equal(updated.description, FINDING_SUITE.ItemDescription);
  });

  it('tells the speaker of a leaked world record', async () => {
    const campaignId = await shared.createCampaignId(FINDING_SUITE.CampaignTitle);
    const item = createItem(campaignId);
    const [finding] = seedFindings(campaignId, [
      {
        kind: FindingKind.SecretLeak,
        factId: item.code,
        speakerKind: EntityRefKind.Npc,
        speakerRef: FINDING_SUITE.HolderRef,
        speakerLabel: FINDING_SUITE.HolderLabel,
        summary: FINDING_SUITE.FirstSummary,
      },
    ]);

    const resolved = await resolveOk(campaignId, finding.id, { action: FindingStatus.Told });

    assert.equal(resolved.status, FindingStatus.Told);
    const told = shared.server.store.worldState.getItem(campaignId, item.code);
    assert.deepEqual(told.knowers.map((knower) => knower.knowerRef), [FINDING_SUITE.HolderRef]);
  });

  it('rejects a bad resolution and answers each service error with its status', async () => {
    const campaignId = await shared.createCampaignId(FINDING_SUITE.CampaignTitle);
    const [finding] = seedTwoFindings(campaignId);
    const requestPath = resolvePath(campaignId, finding.id);
    const rejected = [
      [{ action: FINDING_SUITE.UnknownAction }, FINDING_SUITE.InvalidActionMessage],
      [
        { action: FINDING_SUITE.UnknownAction, replacementText: FINDING_SUITE.InvalidReplacementText },
        FINDING_SUITE.InvalidActionMessage,
      ],
      [
        { action: FindingStatus.Dismissed, replacementText: FINDING_SUITE.InvalidReplacementText },
        FINDING_SUITE.ReplacementTextMessage,
      ],
      [{ action: FindingStatus.Ruled }, FINDING_SUITE.RuledWithoutTargetMessage],
    ];

    await shared.assertRejectsFields(HttpMethod.Post, requestPath, rejected);
    await shared.assertRejectsUnknownKey(HttpMethod.Post, requestPath, FINDING_SUITE.Label.Resolve);
    await assertFindingNotFound(campaignId, FINDING_SUITE.BogusId);
    await resolveOk(campaignId, finding.id, { action: FindingStatus.Dismissed, replacementText: null });
  });

  it('refuses the finding writes while a turn is in flight', async (testContext) => {
    const running = await RouteTestServer.startHeldForTest(testContext, START_OPTIONS);
    const campaignId = await running.createCampaignId(FINDING_SUITE.CampaignTitle);
    const requestPath = resolvePath(campaignId, FINDING_SUITE.BogusId);
    await running.holdTurn(campaignId);

    await running.assertBusy([
      { method: HttpMethod.Post, path: dismissAllPath(campaignId) },
      { method: HttpMethod.Post, path: requestPath, body: DISMISS_BODY },
    ]);
    await running.readOk(findingsPath(campaignId));
    await running.assertRejectsFields(HttpMethod.Post, requestPath, [
      [{ action: FINDING_SUITE.UnknownAction }, FINDING_SUITE.InvalidActionMessage],
    ]);
  });

  it('keeps the dismiss-all path apart from a finding id', async () => {
    const campaignId = await shared.createCampaignId(FINDING_SUITE.CampaignTitle);
    const segment = FINDING_SUITE.Segment.DismissAll;

    await shared.assertMethodNotAllowed(HttpMethod.Get, dismissAllPath(campaignId));
    await assertFindingNotFound(campaignId, segment);
  });

  it('requires an existing ensemble campaign before anything else on all three routes', async () => {
    const unknownId = RouteTestServer.Sample.BogusCampaignId;
    const solo = shared.server.store.createCampaign({
      title: FINDING_SUITE.SoloTitle,
      campaignType: CampaignType.Solo,
    });

    await shared.assertCampaignNotFound(findingRequests(unknownId), unknownId);
    for (const request of findingRequests(solo.id)) {
      await shared.assertErrorAnswer(request, HttpStatus.BadRequest, RouteTestServer.Text.NotAvailableForSolo);
    }
  });

  it('reads resolve bodies whatever the content type and rejects bad ones', async () => {
    const campaignId = await shared.createCampaignId(FINDING_SUITE.CampaignTitle);
    const inserted = seedTwoFindings(campaignId);
    for (const [index, contentType] of RouteTestServer.Sample.ContentTypesWithoutJson.entries()) {
      await shared.sendExpecting(
        {
          method: HttpMethod.Post,
          path: resolvePath(campaignId, inserted[index].id),
          body: DISMISS_BODY,
          contentType,
        },
        HttpStatus.Ok,
      );
    }
    const requestPath = resolvePath(campaignId, FINDING_SUITE.BogusId);
    await shared.assertRejectsBadBodies(HttpMethod.Post, requestPath);
    await shared.assertPastLimitCloses(HttpMethod.Post, requestPath, Security.MaxBodyBytes);
  });

  it('decodes encoded campaign and finding ids', async () => {
    const campaignId = await shared.createCampaignId(FINDING_SUITE.CampaignTitle);
    for (const [encodedId, decodedId] of RouteTestServer.EncodedIdCases) {
      await shared.assertCampaignNotFound(findingRequests(encodedId), decodedId);
      await assertFindingNotFound(campaignId, encodedId, decodedId);
    }
  });

  it('redacts and logs a failing handler once', async (testContext) => {
    const campaignId = await shared.createCampaignId(FINDING_SUITE.CampaignTitle);
    await shared.assertRedactedListFailure(
      testContext,
      shared.server.store.listFindings.name,
      findingsPath(campaignId),
    );
  });

  it('answers 405 with the security headers to a wrong method on each path', async () => {
    const { BogusCampaignId } = RouteTestServer.Sample;
    const { BogusId } = FINDING_SUITE;
    const paths = [
      findingsPath(BogusCampaignId),
      dismissAllPath(BogusCampaignId),
      resolvePath(BogusCampaignId, BogusId),
    ];
    await shared.assertMethodNotAllowedOnEach(HttpMethod.Put, paths);
  });

  it('rejects bad constructor arguments', () => {
    const pedantService = Object.freeze({});
    OptionsContract.assertRejectsBadOptions((options) => new HttpServices(options), { pedantService });
    assert.equal(new HttpServices({ pedantService }).pedantService, pedantService);
    assert.doesNotThrow(() => new FindingRoutes(new HttpServices({ pedantService })));
    RouteTestServer.assertRequiresServices((services) => new FindingRoutes(services));
  });
});
