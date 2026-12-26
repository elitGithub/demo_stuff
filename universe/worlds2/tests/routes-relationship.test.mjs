import assert from 'node:assert/strict';
import { after, before, describe, it } from 'node:test';
import { RequestChecks } from '../src/http/RequestChecks.mjs';
import { HttpMethod } from '../src/http/enums/HttpMethod.mjs';
import { HttpStatus } from '../src/http/enums/HttpStatus.mjs';
import { RouteBucket } from '../src/http/enums/RouteBucket.mjs';
import { RelationshipRoutes } from '../src/http/routes/RelationshipRoutes.mjs';
import { WorldStateMigrationService } from '../src/scribe/WorldStateMigrationService.mjs';
import { StorePagination } from '../src/store/StorePagination.mjs';
import { WorldStateStore } from '../src/store/WorldStateStore.mjs';
import { EntityRefKind } from '../src/store/enums/EntityRefKind.mjs';
import { PactStatus } from '../src/store/enums/PactStatus.mjs';
import { RelationshipFacetKind } from '../src/store/enums/RelationshipFacetKind.mjs';
import { RelationshipFacetStatus } from '../src/store/enums/RelationshipFacetStatus.mjs';
import { RelationshipFacetStrength } from '../src/store/enums/RelationshipFacetStrength.mjs';
import { RelationshipMilestoneWeight } from '../src/store/enums/RelationshipMilestoneWeight.mjs';
import { WorldStateVisibility } from '../src/store/enums/WorldStateVisibility.mjs';
import { RouteTestServer } from './support/RouteTestServer.mjs';

const RELATIONSHIP_SUITE = Object.freeze({
  Segment: Object.freeze({
    Facets: 'facets',
    Milestones: 'milestones',
    Unknown: 'unknown',
    Pacts: 'pacts',
  }),
  Label: Object.freeze({
    Relationship: 'relationship',
    RelationshipPatch: 'relationshipPatch',
    FacetCreate: 'relationshipFacet',
    FacetPatch: 'relationshipFacetPatch',
    MilestoneCreate: 'relationshipMilestone',
    MilestonePatch: 'relationshipMilestonePatch',
  }),
  Messages: Object.freeze({
    PinnedBoolean: 'pinned must be a boolean.',
    NeedsReviewBoolean: 'needsReview must be a boolean.',
    FromKindParam: 'fromKind must be a valid EntityRefKind.',
    FromRefParam: 'fromRef must be a non-empty string.',
    IncludeFadedParam: 'includeFaded must be true or false.',
    FacetId: 'facetId must be null or a non-empty string.',
    PactStatusFilter: 'pactStatus must be active, history, all, fulfilled, broken, or ended.',
    RelationshipNotFoundPrefix: 'Relationship not found: ',
    FacetNotFoundPrefix: 'Relationship facet not found: ',
    MilestoneNotFoundPrefix: 'Relationship milestone not found: ',
  }),
  Query: Object.freeze({
    PactStatus: '?pactStatus=',
    FromKind: '?fromKind=',
    FromRef: '?fromRef=',
    IncludeFaded: '?includeFaded=',
    PactPage: '?pactPage=',
    AndPactStatus: '&pactStatus=',
    AndFromKind: '&fromKind=',
    AndFromRef: '&fromRef=',
    AndIncludeFaded: '&includeFaded=',
    AndSearch: '&q=',
    AndZeroPage: '&page=0',
    AndZeroPactPage: '&pactPage=0',
    AndZeroPageSize: '&pageSize=0',
    SecondPactPage: '?pactPage=2',
  }),
  CampaignTitle: 'Relationship routes campaign',
  SoloTitle: 'Relationship routes solo campaign',
  StrangerName: 'Harbour warden',
  Bond: 'Sworn friends',
  ChangedBond: 'Uneasy allies',
  SearchBond: 'amber oath',
  SearchText: 'amber',
  Temperature: 'warm',
  ChangedTemperature: 'cold',
  FacetText: 'Trusts them with the keys.',
  ChangedFacetText: 'Keeps the keys back.',
  Summary: 'Shared a boat at night.',
  ChangedSummary: 'Lost the boat.',
  RestructuredAt: '2026-01-01T00:00:00.000Z',
  Day: 3,
  SceneNumber: 4,
  TurnSeq: 5,
  WrongType: 7,
  Two: 2,
  FacetWrites: 3,
  MilestoneWrites: 4,
  BogusId: 'missing-relationship-id',
  TempPrefix: 'worlds-routes-relationship-test-',
  EnvApiKey: 'sk-routes-relationship-env-secret',
});

const {
  BogusCampaignId,
  EmptyObjectBody,
  MalformedBody,
  Zero,
  One,
  BlankText,
  EncodedBlank,
  FillCharacter,
  BogusWord,
  PlayerName,
  OtherName,
  RelationshipsSegment,
  QueryPrefix,
} = RouteTestServer.Sample;

const START_OPTIONS = Object.freeze({ tempPrefix: RELATIONSHIP_SUITE.TempPrefix, envApiKey: RELATIONSHIP_SUITE.EnvApiKey });

const { postRequest, patchRequest, knowerOf, unknownValueMessage } = RouteTestServer;

let shared = null;

/**
 * @param {string} campaignId
 * @returns {string}
 */
function relationshipsPath(campaignId) {
  return RouteTestServer.collectionPath(campaignId, RelationshipsSegment);
}

/**
 * @param {string} campaignId
 * @param {string} relationshipId
 * @returns {string}
 */
function relationshipPath(campaignId, relationshipId) {
  return RouteTestServer.itemPath(campaignId, RelationshipsSegment, relationshipId);
}

/**
 * @param {string} campaignId
 * @param {string} relationshipId
 * @returns {string}
 */
function facetsPath(campaignId, relationshipId) {
  return `${relationshipPath(campaignId, relationshipId)}/${RELATIONSHIP_SUITE.Segment.Facets}`;
}

/**
 * @param {string} campaignId
 * @param {string} relationshipId
 * @param {string} facetId
 * @returns {string}
 */
function facetPath(campaignId, relationshipId, facetId) {
  return `${facetsPath(campaignId, relationshipId)}/${facetId}`;
}

/**
 * @param {string} campaignId
 * @param {string} relationshipId
 * @returns {string}
 */
function milestonesPath(campaignId, relationshipId) {
  return `${relationshipPath(campaignId, relationshipId)}/${RELATIONSHIP_SUITE.Segment.Milestones}`;
}

/**
 * @param {string} campaignId
 * @param {string} relationshipId
 * @param {string} milestoneId
 * @returns {string}
 */
function milestonePath(campaignId, relationshipId, milestoneId) {
  return `${milestonesPath(campaignId, relationshipId)}/${milestoneId}`;
}

/**
 * @param {string} requestPath
 * @param {object} fields
 * @returns {{method: string, path: string, body: string}}
 */
function putRequest(requestPath, fields) {
  return { method: HttpMethod.Put, path: requestPath, body: JSON.stringify(fields) };
}

/**
 * @param {string} campaignId
 * @param {object} [fields]
 * @returns {Promise<object>}
 * @throws {Error}
 */
async function upsert(campaignId, fields = {}) {
  const { relationship } = await shared.sendExpecting(
    putRequest(relationshipsPath(campaignId), {
      from: PlayerName,
      to: OtherName,
      bond: RELATIONSHIP_SUITE.Bond,
      ...fields,
    }),
    HttpStatus.Ok,
  );
  return relationship;
}

/**
 * @param {string} campaignId
 * @param {string} relationshipId
 * @returns {Promise<object>}
 * @throws {Error}
 */
async function createFacet(campaignId, relationshipId) {
  const { facet } = await shared.createItem(facetsPath(campaignId, relationshipId), {
    kind: RelationshipFacetKind.Trusts,
    text: RELATIONSHIP_SUITE.FacetText,
  });
  return facet;
}

/**
 * @param {string} campaignId
 * @param {string} relationshipId
 * @returns {Promise<object>}
 * @throws {Error}
 */
async function createMilestone(campaignId, relationshipId) {
  const { milestone } = await shared.createItem(milestonesPath(campaignId, relationshipId), {
    summary: RELATIONSHIP_SUITE.Summary,
  });
  return milestone;
}

/**
 * @param {string} campaignId
 * @param {string} body
 * @returns {Array<{method: string, path: string, body?: string}>}
 */
function everyRequest(campaignId, body) {
  const { BogusId } = RELATIONSHIP_SUITE;
  return [
    { method: HttpMethod.Get, path: relationshipsPath(campaignId) },
    { method: HttpMethod.Put, path: relationshipsPath(campaignId), body },
    { method: HttpMethod.Patch, path: relationshipPath(campaignId, BogusId), body },
    { method: HttpMethod.Delete, path: relationshipPath(campaignId, BogusId) },
    { method: HttpMethod.Post, path: facetsPath(campaignId, BogusId), body },
    { method: HttpMethod.Patch, path: facetPath(campaignId, BogusId, BogusId), body },
    { method: HttpMethod.Delete, path: facetPath(campaignId, BogusId, BogusId) },
    { method: HttpMethod.Post, path: milestonesPath(campaignId, BogusId), body },
    { method: HttpMethod.Patch, path: milestonePath(campaignId, BogusId, BogusId), body },
    { method: HttpMethod.Delete, path: milestonePath(campaignId, BogusId, BogusId) },
  ];
}

describe('Relationship routes on Fastify', () => {
  before(async () => {
    shared = await RouteTestServer.start(START_OPTIONS);
  });

  after(async () => {
    if (shared !== null) {
      await shared.stop();
    }
  });

  it('upserts one relationship per pair and answers 200 both times', async (testContext) => {
    const { campaignId, player, other } = await shared.createCastCampaign(RELATIONSHIP_SUITE.CampaignTitle);
    const suite = RELATIONSHIP_SUITE;
    const { store } = shared.server;
    const clearing = testContext.mock.method(WorldStateStore.prototype, WorldStateStore.prototype.clearTurnSnapshots.name);
    const assertWaitedFirst = RouteTestServer.watchBookkeepingWait(
      testContext,
      WorldStateStore.prototype.upsertRelationship.name,
    );

    const first = await upsert(campaignId, {
      temperature: suite.Temperature,
      visibility: WorldStateVisibility.Hidden,
      knowers: [OtherName],
      pinned: true,
    });
    assertWaitedFirst(campaignId);
    const second = await upsert(campaignId, { bond: suite.ChangedBond });

    assert.equal(second.id, first.id);
    assert.equal(store.worldState.listRelationships(campaignId).total, One);
    assert.equal(clearing.mock.callCount(), suite.Two);
    assert.deepEqual(
      [first.fromRef, first.toRef, first.bond, first.temperature, first.visibility, first.knowers, first.pinned],
      [player.id, other.id, suite.Bond, suite.Temperature, WorldStateVisibility.Hidden, [knowerOf(other)], true],
    );
    assert.equal(first.needsReview, false);
    assert.deepEqual(second, RouteTestServer.asJson(store.worldState.getRelationship(campaignId, second.id)));
    assert.deepEqual([second.bond, second.temperature, second.pinned], [suite.ChangedBond, suite.Temperature, true]);
  });

  it('takes an unknown name as a subject and refuses missing or doubled endpoints', async () => {
    const { campaignId } = await shared.createCastCampaign(RELATIONSHIP_SUITE.CampaignTitle);
    const { StrangerName, Bond: bond } = RELATIONSHIP_SUITE;
    const { Text } = RouteTestServer;

    const stranger = await upsert(campaignId, { to: StrangerName });

    assert.deepEqual([stranger.toKind, stranger.toLabel], [EntityRefKind.Subject, StrangerName]);
    await shared.assertRejectsFields(HttpMethod.Put, relationshipsPath(campaignId), [
      [{ visibility: BogusWord }, unknownValueMessage(WorldStateVisibility)],
      [{ to: OtherName, bond }, Text.MissingFrom],
      [{ from: PlayerName, bond }, Text.MissingTo],
      [{ fromKind: BogusWord, fromRef: BogusWord, fromLabel: BogusWord, bond }, Text.FromTuple],
      [{ from: PlayerName, to: OtherName, toRef: BogusWord, bond }, Text.ToConflict],
      [
        { from: PlayerName, to: OtherName, bond, knowers: PlayerName },
        WorldStateMigrationService.Settings.Messages.InvalidKnowersArray,
      ],
    ]);
  });

  it('patches the named fields of a relationship, keeps the others and deletes it once', async (testContext) => {
    const { campaignId, player, other } = await shared.createCastCampaign(RELATIONSHIP_SUITE.CampaignTitle);
    const suite = RELATIONSHIP_SUITE;
    const { store } = shared.server;
    const relationship = await upsert(campaignId, { temperature: suite.Temperature, knowers: [OtherName] });
    const clearing = testContext.mock.method(WorldStateStore.prototype, WorldStateStore.prototype.clearTurnSnapshots.name);
    const itemPath = relationshipPath(campaignId, relationship.id);
    const assertPatchWaited = RouteTestServer.watchBookkeepingWait(
      testContext,
      WorldStateStore.prototype.upsertRelationship.name,
    );

    const kept = await shared.patchItem(itemPath, { temperature: suite.ChangedTemperature });

    assertPatchWaited(campaignId);
    assert.deepEqual(
      [kept.relationship.bond, kept.relationship.temperature, kept.relationship.knowers],
      [suite.Bond, suite.ChangedTemperature, [knowerOf(other)]],
    );

    const changed = await shared.patchItem(itemPath, {
      bond: suite.ChangedBond,
      visibility: WorldStateVisibility.Hidden,
      knowers: [PlayerName],
      pinned: true,
      needsReview: true,
    });

    assert.deepEqual(changed, {
      relationship: RouteTestServer.asJson(store.worldState.getRelationship(campaignId, relationship.id)),
    });
    const { bond, temperature, visibility, knowers, pinned, needsReview } = changed.relationship;
    assert.deepEqual(
      [bond, temperature, visibility, knowers, pinned, needsReview],
      [
        suite.ChangedBond,
        suite.ChangedTemperature,
        WorldStateVisibility.Hidden,
        [knowerOf(player)],
        true,
        true,
      ],
    );
    assert.equal(clearing.mock.callCount(), suite.Two);
    assert.deepEqual([changed.relationship.fromLabel, changed.relationship.toLabel], [PlayerName, OtherName]);

    const upsertedAgain = await upsert(campaignId);

    assert.equal(upsertedAgain.needsReview, false);

    clearing.mock.resetCalls();
    await shared.assertRemovedOnceAfterBookkeeping(testContext, {
      methodName: WorldStateStore.prototype.deleteRelationship.name,
      campaignId,
      requestPath: itemPath,
      notFoundMessage: `${suite.Messages.RelationshipNotFoundPrefix}${relationship.id}`,
    });

    assert.equal(clearing.mock.callCount(), One);
    assert.equal(store.worldState.getRelationship(campaignId, relationship.id), null);
  });

  it('creates, patches and deletes a facet of a relationship', async (testContext) => {
    const { campaignId, other } = await shared.createCastCampaign(RELATIONSHIP_SUITE.CampaignTitle);
    const suite = RELATIONSHIP_SUITE;
    const { store } = shared.server;
    const relationship = await upsert(campaignId);
    const clearing = testContext.mock.method(WorldStateStore.prototype, WorldStateStore.prototype.clearTurnSnapshots.name);
    const assertWaitedFirst = RouteTestServer.watchBookkeepingWait(
      testContext,
      WorldStateStore.prototype.createFacet.name,
    );

    const { facet } = await shared.createItem(facetsPath(campaignId, relationship.id), {
      kind: RelationshipFacetKind.Trusts,
      text: suite.FacetText,
      strength: RelationshipFacetStrength.Deep,
      visibility: WorldStateVisibility.Public,
      knowers: [OtherName],
      pinned: true,
    });

    assertWaitedFirst(campaignId);
    assert.deepEqual(facet, RouteTestServer.asJson(store.worldState.getFacet(campaignId, facet.id)));
    assert.deepEqual(
      [facet.strength, facet.visibility, facet.knowers, facet.pinned, facet.needsReview],
      [RelationshipFacetStrength.Deep, WorldStateVisibility.Public, [knowerOf(other)], true, false],
    );

    const itemPath = facetPath(campaignId, relationship.id, facet.id);
    const assertPatchWaited = RouteTestServer.watchBookkeepingWait(
      testContext,
      WorldStateStore.prototype.updateFacet.name,
    );
    const patched = await shared.patchItem(itemPath, {
      kind: RelationshipFacetKind.Resents,
      strength: RelationshipFacetStrength.Faint,
      text: suite.ChangedFacetText,
      status: RelationshipFacetStatus.Faded,
      visibility: WorldStateVisibility.Hidden,
      knowers: [],
      pinned: false,
      needsReview: true,
    });

    assertPatchWaited(campaignId);
    assert.deepEqual(patched, { facet: RouteTestServer.asJson(store.worldState.getFacet(campaignId, facet.id)) });
    const { kind, strength, text, status, visibility, knowers, pinned, needsReview } = patched.facet;
    assert.deepEqual(
      [kind, strength, text, status, visibility, knowers, pinned, needsReview],
      [
        RelationshipFacetKind.Resents,
        RelationshipFacetStrength.Faint,
        suite.ChangedFacetText,
        RelationshipFacetStatus.Faded,
        WorldStateVisibility.Hidden,
        [],
        false,
        true,
      ],
    );
    await shared.assertRemovedOnceAfterBookkeeping(testContext, {
      methodName: WorldStateStore.prototype.deleteFacet.name,
      campaignId,
      requestPath: itemPath,
      notFoundMessage: `${suite.Messages.FacetNotFoundPrefix}${facet.id}`,
    });
    assert.equal(clearing.mock.callCount(), suite.FacetWrites);
  });

  it('creates, patches and deletes a milestone linked to a facet', async (testContext) => {
    const { campaignId, other } = await shared.createCastCampaign(RELATIONSHIP_SUITE.CampaignTitle);
    const suite = RELATIONSHIP_SUITE;
    const { store } = shared.server;
    const relationship = await upsert(campaignId);
    const facet = await createFacet(campaignId, relationship.id);
    const clearing = testContext.mock.method(WorldStateStore.prototype, WorldStateStore.prototype.clearTurnSnapshots.name);

    const assertCreateWaited = RouteTestServer.watchBookkeepingWait(
      testContext,
      WorldStateStore.prototype.createMilestone.name,
    );

    const { milestone } = await shared.createItem(milestonesPath(campaignId, relationship.id), {
      summary: suite.Summary,
      weight: RelationshipMilestoneWeight.Core,
      facetId: facet.id,
      day: suite.Day,
      sceneNumber: suite.SceneNumber,
      turnSeq: suite.TurnSeq,
      visibility: WorldStateVisibility.Public,
      knowers: [OtherName],
      pinned: true,
    });

    assertCreateWaited(campaignId);
    assert.deepEqual(milestone, RouteTestServer.asJson(store.worldState.getMilestone(campaignId, milestone.id)));
    assert.deepEqual(
      [milestone.weight, milestone.facetId, milestone.day, milestone.sceneNumber, milestone.turnSeq],
      [RelationshipMilestoneWeight.Core, facet.id, suite.Day, suite.SceneNumber, suite.TurnSeq],
    );
    assert.deepEqual(
      [milestone.visibility, milestone.knowers, milestone.pinned, milestone.needsReview],
      [WorldStateVisibility.Public, [knowerOf(other)], true, false],
    );

    const itemPath = milestonePath(campaignId, relationship.id, milestone.id);
    const assertPatchWaited = RouteTestServer.watchBookkeepingWait(
      testContext,
      WorldStateStore.prototype.updateMilestone.name,
    );
    const unlinked = await shared.patchItem(itemPath, { facetId: null });

    assertPatchWaited(campaignId);
    assert.equal(unlinked.milestone.facetId, null);

    const patched = await shared.patchItem(itemPath, {
      summary: suite.ChangedSummary,
      weight: RelationshipMilestoneWeight.Notable,
      facetId: ` ${facet.id} `,
      day: One,
      sceneNumber: One,
      turnSeq: Zero,
      visibility: WorldStateVisibility.Hidden,
      knowers: [],
      pinned: false,
      needsReview: true,
    });

    assert.deepEqual(patched, {
      milestone: RouteTestServer.asJson(store.worldState.getMilestone(campaignId, milestone.id)),
    });
    const { summary, weight, facetId, day, sceneNumber, turnSeq, visibility, knowers, pinned } = patched.milestone;
    assert.deepEqual(
      [summary, weight, facetId, day, sceneNumber, turnSeq, visibility, knowers, pinned],
      [
        suite.ChangedSummary,
        RelationshipMilestoneWeight.Notable,
        facet.id,
        One,
        One,
        Zero,
        WorldStateVisibility.Hidden,
        [],
        false,
      ],
    );
    assert.equal(patched.milestone.needsReview, true);
    await shared.assertRemovedOnceAfterBookkeeping(testContext, {
      methodName: WorldStateStore.prototype.deleteMilestone.name,
      campaignId,
      requestPath: itemPath,
      notFoundMessage: `${suite.Messages.MilestoneNotFoundPrefix}${milestone.id}`,
    });
    assert.equal(clearing.mock.callCount(), suite.MilestoneWrites);
  });

  it('refuses a facet link that is malformed, unknown or from another relationship', async () => {
    const { campaignId } = await shared.createCastCampaign(RELATIONSHIP_SUITE.CampaignTitle);
    const { Messages, Summary: summary, WrongType, BogusId, StrangerName } = RELATIONSHIP_SUITE;
    const relationship = await upsert(campaignId);
    const elsewhere = await upsert(campaignId, { to: StrangerName });
    const foreign = await createFacet(campaignId, elsewhere.id);
    const milestone = await createMilestone(campaignId, relationship.id);
    const { FacetNotOnRelationship } = WorldStateStore.Settings.Messages;
    const rejected = [
      [{ summary, facetId: WrongType }, Messages.FacetId],
      [{ summary, facetId: BlankText }, Messages.FacetId],
      [{ summary, facetId: BogusId }, FacetNotOnRelationship],
      [{ summary, facetId: foreign.id }, FacetNotOnRelationship],
      [{ summary, facetId: BogusId, knowers: WrongType }, FacetNotOnRelationship],
    ];

    await shared.assertRejectsFields(HttpMethod.Post, milestonesPath(campaignId, relationship.id), rejected);
    await shared.assertRejectsFields(HttpMethod.Patch, milestonePath(campaignId, relationship.id, milestone.id), rejected);
  });

  it('answers the parent first and refuses a child of another relationship', async () => {
    const { campaignId } = await shared.createCastCampaign(RELATIONSHIP_SUITE.CampaignTitle);
    const { Messages, BogusId, StrangerName, FacetText: text, Summary: summary } = RELATIONSHIP_SUITE;
    const relationship = await upsert(campaignId);
    const elsewhere = await upsert(campaignId, { to: StrangerName });
    const facet = await createFacet(campaignId, elsewhere.id);
    const milestone = await createMilestone(campaignId, elsewhere.id);
    const missingParent = `${Messages.RelationshipNotFoundPrefix}${BogusId}`;
    const orphaned = [
      patchRequest(relationshipPath(campaignId, BogusId), { bond: text }),
      { method: HttpMethod.Delete, path: relationshipPath(campaignId, BogusId) },
      postRequest(facetsPath(campaignId, BogusId), { kind: RelationshipFacetKind.Likes, text }),
      patchRequest(facetPath(campaignId, BogusId, facet.id), { text }),
      { method: HttpMethod.Delete, path: facetPath(campaignId, BogusId, facet.id) },
      postRequest(milestonesPath(campaignId, BogusId), { summary }),
      patchRequest(milestonePath(campaignId, BogusId, milestone.id), { summary }),
      { method: HttpMethod.Delete, path: milestonePath(campaignId, BogusId, milestone.id) },
    ];

    for (const request of orphaned) {
      await shared.assertErrorAnswer(request, HttpStatus.NotFound, missingParent);
    }
    for (const facetId of [BogusId, facet.id]) {
      const path = facetPath(campaignId, relationship.id, facetId);
      const message = `${Messages.FacetNotFoundPrefix}${facetId}`;
      await shared.assertErrorAnswer(patchRequest(path, { text }), HttpStatus.NotFound, message);
      await shared.assertErrorAnswer({ method: HttpMethod.Delete, path }, HttpStatus.NotFound, message);
    }
    for (const milestoneId of [BogusId, milestone.id]) {
      const path = milestonePath(campaignId, relationship.id, milestoneId);
      const message = `${Messages.MilestoneNotFoundPrefix}${milestoneId}`;
      await shared.assertErrorAnswer(patchRequest(path, { summary }), HttpStatus.NotFound, message);
      await shared.assertErrorAnswer({ method: HttpMethod.Delete, path }, HttpStatus.NotFound, message);
    }
    const { worldState } = shared.server.store;
    assert.notEqual(worldState.getFacet(campaignId, facet.id), null);
    assert.notEqual(worldState.getMilestone(campaignId, milestone.id), null);
  });

  it('checks the shape of every write in the old order, before the relationship is read', async () => {
    const campaignId = await shared.createCampaignId(RELATIONSHIP_SUITE.CampaignTitle);
    const { Messages, BogusId } = RELATIONSHIP_SUITE;
    const { EmptyPatch } = RouteTestServer.Text;
    const kind = RelationshipFacetKind.Likes;
    const badVisibility = unknownValueMessage(WorldStateVisibility);
    const badStrength = unknownValueMessage(RelationshipFacetStrength);
    const badWeight = unknownValueMessage(RelationshipMilestoneWeight);
    const flagCases = [
      [{ visibility: BogusWord, pinned: BogusWord }, badVisibility],
      [{ pinned: BogusWord, needsReview: BogusWord }, Messages.PinnedBoolean],
      [{ needsReview: BogusWord }, Messages.NeedsReviewBoolean],
    ];

    await shared.assertRejectsFields(HttpMethod.Patch, relationshipPath(campaignId, BogusId), [
      [{}, EmptyPatch],
      ...flagCases,
    ]);
    await shared.assertRejectsFields(HttpMethod.Post, facetsPath(campaignId, BogusId), [
      [{}, unknownValueMessage(RelationshipFacetKind, String(undefined))],
      [{ kind: BogusWord, strength: BogusWord }, unknownValueMessage(RelationshipFacetKind)],
      [{ kind, strength: BogusWord, visibility: BogusWord }, badStrength],
      [{ kind, visibility: BogusWord, pinned: BogusWord }, badVisibility],
      [{ kind, pinned: BogusWord }, Messages.PinnedBoolean],
    ]);
    await shared.assertRejectsFields(HttpMethod.Patch, facetPath(campaignId, BogusId, BogusId), [
      [{}, EmptyPatch],
      [{ kind: BogusWord, strength: BogusWord }, unknownValueMessage(RelationshipFacetKind)],
      [{ strength: BogusWord, status: BogusWord }, badStrength],
      [{ status: BogusWord, visibility: BogusWord }, unknownValueMessage(RelationshipFacetStatus)],
      ...flagCases,
    ]);
    await shared.assertRejectsFields(HttpMethod.Post, milestonesPath(campaignId, BogusId), [
      [{ weight: BogusWord, visibility: BogusWord }, badWeight],
      [{ visibility: BogusWord, pinned: BogusWord }, badVisibility],
      [{ pinned: BogusWord }, Messages.PinnedBoolean],
    ]);
    await shared.assertRejectsFields(HttpMethod.Patch, milestonePath(campaignId, BogusId, BogusId), [
      [{}, EmptyPatch],
      [{ weight: BogusWord, visibility: BogusWord }, badWeight],
      ...flagCases,
    ]);
  });

  it('answers the list with nested records, the restructure mark and the pacts', async () => {
    const { campaignId, player } = await shared.createCastCampaign(RELATIONSHIP_SUITE.CampaignTitle);
    const suite = RELATIONSHIP_SUITE;
    const { Query } = suite;
    const { Sample } = RouteTestServer;
    const { store } = shared.server;
    const listPath = relationshipsPath(campaignId);
    const mine = await upsert(campaignId);
    const theirs = await upsert(campaignId, { from: OtherName, to: PlayerName, bond: suite.SearchBond });
    const facet = await createFacet(campaignId, mine.id);
    await shared.patchItem(facetPath(campaignId, mine.id, facet.id), { status: RelationshipFacetStatus.Faded });
    await createMilestone(campaignId, mine.id);
    const pactsPath = RouteTestServer.collectionPath(campaignId, suite.Segment.Pacts);
    const { pact } = await shared.createItem(pactsPath, { from: PlayerName, to: OtherName, summary: suite.Summary });
    await shared.patchItem(`${pactsPath}/${pact.id}`, { status: PactStatus.Broken });
    store.setCampaignRelationshipsRestructuredAt(campaignId, null);

    const listed = await shared.readOk(listPath);

    const relationships = store.worldState.listRelationships(campaignId);
    const pacts = store.worldState.listPacts(campaignId);
    assert.deepEqual(listed, RouteTestServer.asJson({
      relationships: relationships.relationships,
      relationshipsTotal: relationships.total,
      relationshipsRestructuredAt: null,
      pacts: pacts.pacts,
      pactsTotal: pacts.total,
      page: relationships.page,
      pactPage: pacts.page,
      pageSize: relationships.pageSize,
    }));
    const nested = listed.relationships.find((entry) => entry.id === mine.id);
    assert.deepEqual([nested.facets.length, nested.milestones.length], [One, One]);

    store.setCampaignRelationshipsRestructuredAt(campaignId, suite.RestructuredAt);
    const marked = await shared.readOk(listPath);
    assert.equal(marked.relationshipsRestructuredAt, suite.RestructuredAt);

    const fromMine = `${Query.FromKind}${EntityRefKind.Character}${Query.AndFromRef}${player.id}`;
    const unfaded = await shared.readOk(`${listPath}${fromMine}${Query.AndIncludeFaded}${RequestChecks.FalseText}`);
    assert.deepEqual(
      [unfaded.relationshipsTotal, unfaded.relationships[Zero].id, unfaded.relationships[Zero].facets],
      [One, mine.id, []],
    );
    const faded = await shared.readOk(`${listPath}${fromMine}${Query.AndIncludeFaded}${RequestChecks.TrueText}`);
    assert.equal(faded.relationships[Zero].facets.length, One);
    const padded = await shared.readOk(`${listPath}${Query.FromRef}${EncodedBlank}${player.id}${EncodedBlank}`);
    assert.equal(padded.relationshipsTotal, One);
    const subjects = await shared.readOk(`${listPath}${Query.FromKind}${EntityRefKind.Subject}`);
    assert.equal(subjects.relationshipsTotal, Zero);

    const searched = await shared.readOk(`${listPath}${QueryPrefix}${suite.SearchText}`);
    assert.deepEqual(
      [searched.relationships.map((entry) => entry.id), searched.pactsTotal],
      [[theirs.id], Zero],
    );

    const { HistoryStatusFilter, AllStatusFilter, MaxPageSize, DefaultPageSize } = WorldStateStore.Settings;
    const pactCases = [
      [PactStatus.Active, Zero],
      [PactStatus.Broken, One],
      [HistoryStatusFilter, One],
      [AllStatusFilter, One],
    ];
    for (const [filter, total] of pactCases) {
      const filtered = await shared.readOk(`${listPath}${Query.PactStatus}${filter}`);
      assert.equal(filtered.pactsTotal, total, filter);
    }

    assert.equal(listed.pageSize, DefaultPageSize);
    const second = await shared.readOk(`${listPath}${Sample.SecondOfOneQuery}`);
    assert.deepEqual(
      [second.page, second.pactPage, second.pageSize, second.relationships.length, second.pacts.length],
      [suite.Two, One, One, One, One],
    );
    const secondPacts = await shared.readOk(`${listPath}${Query.SecondPactPage}`);
    assert.deepEqual([secondPacts.page, secondPacts.pactPage, secondPacts.pacts], [One, suite.Two, []]);
    const atLimit = await shared.readOk(`${listPath}${Sample.PageSizeLimitQuery}`);
    assert.equal(atLimit.pageSize, MaxPageSize);
  });

  it('refuses the list queries in the order it checks them', async () => {
    const campaignId = await shared.createCampaignId(RELATIONSHIP_SUITE.CampaignTitle);
    const { Messages, Query } = RELATIONSHIP_SUITE;
    const { Sample, Text } = RouteTestServer;
    const { MaxQueryLength } = StorePagination.Settings;
    const queryMessage = RequestChecks.queryTooLongMessage(MaxQueryLength);
    const tooLong = FillCharacter.repeat(MaxQueryLength + One);

    await shared.assertRejectsQueries(relationshipsPath(campaignId), [
      [`${Sample.UnknownParamQuery}${Query.AndPactStatus}${BogusWord}`, Text.UnsupportedRelationshipParam],
      [`${Query.PactStatus}${BogusWord}${Query.AndFromKind}${BogusWord}`, Messages.PactStatusFilter],
      [`${Query.FromKind}${BogusWord}${Query.AndFromRef}`, Messages.FromKindParam],
      [`${Query.FromRef}${EncodedBlank}${Query.AndIncludeFaded}${BogusWord}`, Messages.FromRefParam],
      [`${Query.IncludeFaded}${BogusWord}${Query.AndSearch}${Sample.ControlQuery}`, Messages.IncludeFadedParam],
      [`${QueryPrefix}${tooLong}${Query.AndZeroPage}`, queryMessage],
      [`${QueryPrefix}${Sample.ControlQuery}`, queryMessage],
      [Sample.ZeroPageAndSizeQuery, Text.Page],
      [`${Query.PactPage}${Zero}${Query.AndZeroPageSize}`, Text.Page],
      [`${Sample.ZeroPageSizeQuery}${Query.AndZeroPactPage}`, Text.Page],
      [Sample.ZeroPageSizeQuery, Text.PageSize],
      [Sample.PastPageSizeQuery, Text.PageSize],
    ]);
  });

  it('refuses every write while a turn is in flight, after its shape checks', async (testContext) => {
    const running = await RouteTestServer.startHeldForTest(testContext, START_OPTIONS);
    const campaignId = await running.createCampaignId(RELATIONSHIP_SUITE.CampaignTitle);
    const { BogusId, Bond: bond, FacetText: text, Summary: summary } = RELATIONSHIP_SUITE;
    const { EmptyPatch } = RouteTestServer.Text;
    await running.holdTurn(campaignId);

    await running.assertBusy([
      putRequest(relationshipsPath(campaignId), { bond }),
      patchRequest(relationshipPath(campaignId, BogusId), { bond }),
      { method: HttpMethod.Delete, path: relationshipPath(campaignId, BogusId) },
      postRequest(facetsPath(campaignId, BogusId), { kind: RelationshipFacetKind.Likes, text }),
      patchRequest(facetPath(campaignId, BogusId, BogusId), { text }),
      { method: HttpMethod.Delete, path: facetPath(campaignId, BogusId, BogusId) },
      postRequest(milestonesPath(campaignId, BogusId), { summary }),
      patchRequest(milestonePath(campaignId, BogusId, BogusId), { summary }),
      { method: HttpMethod.Delete, path: milestonePath(campaignId, BogusId, BogusId) },
    ]);
    const badVisibility = unknownValueMessage(WorldStateVisibility);
    await running.assertRejectsFields(HttpMethod.Put, relationshipsPath(campaignId), [
      [{ visibility: BogusWord }, badVisibility],
    ]);
    await running.assertRejectsFields(HttpMethod.Patch, relationshipPath(campaignId, BogusId), [[{}, EmptyPatch]]);
    await running.assertRejectsFields(HttpMethod.Post, facetsPath(campaignId, BogusId), [
      [{ kind: BogusWord }, unknownValueMessage(RelationshipFacetKind)],
    ]);
    await running.assertRejectsFields(HttpMethod.Patch, facetPath(campaignId, BogusId, BogusId), [[{}, EmptyPatch]]);
    await running.assertRejectsFields(HttpMethod.Post, milestonesPath(campaignId, BogusId), [
      [{ visibility: BogusWord }, badVisibility],
    ]);
    await running.assertRejectsFields(HttpMethod.Patch, milestonePath(campaignId, BogusId, BogusId), [
      [{}, EmptyPatch],
    ]);
    await running.readOk(relationshipsPath(campaignId));
  });

  it('requires an existing ensemble campaign before the body on every route', async () => {
    await shared.assertRequiresEnsembleCampaign(
      (campaignId) => everyRequest(campaignId, MalformedBody),
      RELATIONSHIP_SUITE.SoloTitle,
    );
  });

  it('rejects unknown keys on every body route', async () => {
    const campaignId = await shared.createCampaignId(RELATIONSHIP_SUITE.CampaignTitle);
    const { BogusId, Label } = RELATIONSHIP_SUITE;

    await shared.assertRejectsUnknownKeys([
      [HttpMethod.Put, relationshipsPath(campaignId), Label.Relationship],
      [HttpMethod.Patch, relationshipPath(campaignId, BogusId), Label.RelationshipPatch],
      [HttpMethod.Post, facetsPath(campaignId, BogusId), Label.FacetCreate],
      [HttpMethod.Patch, facetPath(campaignId, BogusId, BogusId), Label.FacetPatch],
      [HttpMethod.Post, milestonesPath(campaignId, BogusId), Label.MilestoneCreate],
      [HttpMethod.Patch, milestonePath(campaignId, BogusId, BogusId), Label.MilestonePatch],
    ]);
  });

  it('reads a body whatever its content type and rejects bad and oversized ones', async () => {
    const { campaignId } = await shared.createCastCampaign(RELATIONSHIP_SUITE.CampaignTitle);
    const { FacetText: text, Summary: summary } = RELATIONSHIP_SUITE;
    const relationship = await upsert(campaignId);

    await shared.assertCreatesWithoutJsonType(
      facetsPath(campaignId, relationship.id),
      JSON.stringify({ kind: RelationshipFacetKind.Likes, text }),
    );
    await shared.assertCreatesWithoutJsonType(
      milestonesPath(campaignId, relationship.id),
      JSON.stringify({ summary }),
    );
    await shared.assertRejectsBadAndOversizedBodies(HttpMethod.Put, relationshipsPath(campaignId));
    await shared.assertRejectsBadAndOversizedBodies(HttpMethod.Post, facetsPath(campaignId, relationship.id));
    await shared.assertRejectsBadAndOversizedBodies(HttpMethod.Post, milestonesPath(campaignId, relationship.id));
  });

  it('keeps the fixed words apart from ids and answers 404 to deeper paths', async () => {
    const campaignId = await shared.createCampaignId(RELATIONSHIP_SUITE.CampaignTitle);
    const { Segment, Messages, BogusId } = RELATIONSHIP_SUITE;

    await shared.assertErrorAnswer(
      { method: HttpMethod.Delete, path: relationshipPath(campaignId, Segment.Facets) },
      HttpStatus.NotFound,
      `${Messages.RelationshipNotFoundPrefix}${Segment.Facets}`,
    );
    const deeper = [
      `${relationshipPath(campaignId, BogusId)}/${Segment.Unknown}`,
      `${facetPath(campaignId, BogusId, BogusId)}/${Segment.Unknown}`,
      `${milestonePath(campaignId, BogusId, BogusId)}/${Segment.Unknown}`,
    ];
    for (const method of HttpMethod.Values) {
      for (const path of deeper) {
        await shared.assertErrorAnswer({ method, path }, HttpStatus.NotFound, RequestChecks.NotFoundMessage);
      }
    }
  });

  it('decodes encoded campaign, relationship, facet and milestone ids', async () => {
    const { campaignId } = await shared.createCastCampaign(RELATIONSHIP_SUITE.CampaignTitle);
    const { Messages } = RELATIONSHIP_SUITE;
    const relationship = await upsert(campaignId);

    for (const [encodedId, decodedId] of RouteTestServer.EncodedIdCases) {
      await shared.assertCampaignNotFound(everyRequest(encodedId, EmptyObjectBody), decodedId);
      const cases = [
        [relationshipPath(campaignId, encodedId), Messages.RelationshipNotFoundPrefix],
        [facetPath(campaignId, relationship.id, encodedId), Messages.FacetNotFoundPrefix],
        [milestonePath(campaignId, relationship.id, encodedId), Messages.MilestoneNotFoundPrefix],
      ];
      for (const [path, prefix] of cases) {
        await shared.assertErrorAnswer(
          { method: HttpMethod.Delete, path },
          HttpStatus.NotFound,
          `${prefix}${decodedId}`,
        );
      }
    }
  });

  it('redacts and logs a failing handler once', async (testContext) => {
    const campaignId = await shared.createCampaignId(RELATIONSHIP_SUITE.CampaignTitle);
    const { worldState } = shared.server.store;

    await shared.assertRedactedFailure(testContext, {
      target: worldState,
      methodName: worldState.listRelationships.name,
      request: { method: HttpMethod.Get, path: relationshipsPath(campaignId) },
    });
  });

  it('counts every route in the api bucket', async () => {
    const requests = everyRequest(BogusCampaignId, EmptyObjectBody);

    const counted = await shared.sendForBuckets(requests);

    assert.deepEqual(counted, requests.map(() => RouteBucket.Api));
  });

  it('answers 405 with the security headers to every method a path does not list', async () => {
    const { Get, Put, Post, Patch, Delete } = HttpMethod;
    const { BogusId } = RELATIONSHIP_SUITE;

    await shared.assertOnlyListedMethods([
      [relationshipsPath(BogusCampaignId), [Get, Put]],
      [relationshipPath(BogusCampaignId, BogusId), [Patch, Delete]],
      [facetsPath(BogusCampaignId, BogusId), [Post]],
      [facetPath(BogusCampaignId, BogusId, BogusId), [Patch, Delete]],
      [milestonesPath(BogusCampaignId, BogusId), [Post]],
      [milestonePath(BogusCampaignId, BogusId, BogusId), [Patch, Delete]],
    ]);
  });

  it('rejects bad constructor arguments', () => {
    RouteTestServer.assertRouteConstructor(RelationshipRoutes, {
      worldStateRequest: Object.freeze({}),
    });
  });
});
