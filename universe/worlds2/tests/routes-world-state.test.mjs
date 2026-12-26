import assert from 'node:assert/strict';
import { after, before, describe, it } from 'node:test';
import { TurnEngine } from '../src/engine/TurnEngine.mjs';
import { CampaignGate } from '../src/http/CampaignGate.mjs';
import { RequestChecks } from '../src/http/RequestChecks.mjs';
import { Security } from '../src/http/Security.mjs';
import { StreamRunner } from '../src/http/StreamRunner.mjs';
import { HttpMethod } from '../src/http/enums/HttpMethod.mjs';
import { HttpStatus } from '../src/http/enums/HttpStatus.mjs';
import { RouteBucket } from '../src/http/enums/RouteBucket.mjs';
import { WorldStateRoutes } from '../src/http/routes/WorldStateRoutes.mjs';
import { RelationshipRestructureService } from '../src/scribe/RelationshipRestructureService.mjs';
import { WorldStateMigrationService } from '../src/scribe/WorldStateMigrationService.mjs';
import { StorePagination } from '../src/store/StorePagination.mjs';
import { EntityRefKind } from '../src/store/enums/EntityRefKind.mjs';
import { ItemHolderKind } from '../src/store/enums/ItemHolderKind.mjs';
import { ItemStatus } from '../src/store/enums/ItemStatus.mjs';
import { PactStatus } from '../src/store/enums/PactStatus.mjs';
import { WorldStateVisibility } from '../src/store/enums/WorldStateVisibility.mjs';
import { WorldStateStore } from '../src/store/WorldStateStore.mjs';
import { RouteTestServer } from './support/RouteTestServer.mjs';

const WORLD_STATE_SUITE = Object.freeze({
  Segment: Object.freeze({
    Items: 'items',
    Pacts: 'pacts',
    WorldState: 'world-state',
    Relationships: 'relationships',
  }),
  Kind: Object.freeze({
    Migrate: 'migrate',
    Restructure: 'restructure-relationships',
  }),
  Action: Object.freeze({
    Preview: 'preview',
    Apply: 'apply',
    Dismiss: 'dismiss',
  }),
  Label: Object.freeze({
    ItemCreate: 'item',
    ItemPatch: 'itemPatch',
    ItemSplit: 'itemSplit',
    ItemSplitBranch: 'itemSplitBranch',
    PactCreate: 'pact',
    PactPatch: 'pactPatch',
    MigrationPreview: 'worldStateMigrationPreview',
    MigrationApply: 'worldStateMigrationApply',
    MigrationDismiss: 'worldStateMigrationDismiss',
    RestructurePreview: 'relationshipRestructurePreview',
    RestructureApply: 'relationshipRestructureApply',
    RestructureDismiss: 'relationshipRestructureDismiss',
  }),
  Messages: Object.freeze({
    MigrationUnavailable: 'World-state migration service is not available.',
    RestructureUnavailable: 'Relationship restructure service is not available.',
    EmptyPatch: 'At least one field must be provided.',
    SplitConflict: 'split cannot be combined with other item update fields.',
    SplitBranchesRequired: 'split.branches must be a non-empty array.',
    SplitNotesConflict: 'split branch cannot specify both notes and description.',
    SplitNotObject: 'itemSplit must be a plain object.',
    HolderConflict: 'Specify either holder or holderKind/holderRef/holderLabel, not both.',
    HolderRequired: 'holder or holderKind, holderRef, and holderLabel are required.',
    HolderTupleIncomplete: 'holderKind, holderRef, and holderLabel must all be non-empty strings.',
    HolderParam: 'holder query parameter must be a non-empty string.',
    HolderParamConflict: 'Cannot filter items by both holder and holderKind/holderRef.',
    HolderKindParam: 'holderKind must be a valid ItemHolderKind.',
    HolderRefParam: 'holderRef must be a non-empty string.',
    StatusFilter: 'status must be active, history, all, consumed, destroyed, or lost.',
    Page: 'page must be an integer between 1 and 9007199254740991.',
    PageSize: 'pageSize must be an integer between 1 and 200.',
    UnsupportedItemParam: 'Unsupported items query parameter: bogus',
    UnsupportedRelationshipParam: 'Unsupported relationships query parameter: bogus',
    ItemNotFoundPrefix: 'Item not found: ',
    PactNotFoundPrefix: 'Pact not found: ',
    KnowerEntry: 'Each knower must be a non-empty string or a valid knower object.',
    MissingFrom: 'Missing required endpoint: from',
    MissingTo: 'Missing required endpoint: to',
    FromTuple: 'from requires non-empty kind, ref, and label.',
    ToConflict: 'Specify either to or toKind/toRef/toLabel, not both.',
  }),
  Query: Object.freeze({
    Bogus: '?bogus=1',
    Status: '?status=',
    Holder: '?holder=',
    HolderKind: '?holderKind=',
    HolderRef: '?holderRef=',
    AndStatus: '&status=',
    AndHolderKind: '&holderKind=',
    AndHolderRef: '&holderRef=',
    AndSearch: '&q=',
    ZeroPage: '&page=0',
    ZeroPageAndSize: '?page=0&pageSize=0',
    ZeroPageSize: '?pageSize=0',
    PastPageSize: '?pageSize=201',
    PageSizeLimit: '?page=1&pageSize=200',
    SecondOfOne: '?page=2&pageSize=1',
  }),
  Mark: Object.freeze({
    Migrated: 'worldStateMigratedAt',
    Restructured: 'relationshipsRestructuredAt',
  }),
  CampaignTitle: 'World state routes campaign',
  SoloTitle: 'World state routes solo campaign',
  ChangedTitle: 'Changed by the apply stand-in',
  PlayerName: 'Gamel',
  OtherName: 'Lize',
  ItemName: 'Brass compass',
  SecondItemName: 'Silver coins',
  RenamedName: 'Cracked compass',
  Description: 'A compass that points home.',
  Quantity: '10 coins',
  Remaining: '4 coins',
  BranchQuantity: '6 coins',
  Notes: 'Handed over at the door.',
  EndReason: 'Dropped in the river.',
  Summary: 'Swore to guard the bridge.',
  ChangedSummary: 'Swore to hold the gate.',
  VaultName: 'vault',
  PlaceHolder: 'place:vault',
  SearchText: 'compass',
  BogusId: 'missing-world-state-id',
  BogusWord: 'bogus',
  BlankText: '   ',
  EncodedBlank: '%20%20',
  ControlQuery: '%07',
  FillCharacter: 'a',
  AcceptHeader: 'Accept',
  EventStreamAccept: 'TEXT/EVENT-STREAM',
  ProgressEvent: 'progress',
  Progress: Object.freeze({ phase: 'world-state-routes-phase' }),
  Preview: Object.freeze({ warnings: Object.freeze(['world-state-routes-preview']) }),
  Result: Object.freeze({ applied: 3 }),
  FailurePrefix: 'World state failed for ',
  ThirdCall: 2,
  TempPrefix: 'worlds-routes-world-state-test-',
  EnvApiKey: 'sk-routes-world-state-env-secret',
});

const { BogusCampaignId, EmptyObjectBody, EmptyBody, MalformedBody, UnknownKey, Zero, One } = RouteTestServer.Sample;

const START_OPTIONS = Object.freeze({ tempPrefix: WORLD_STATE_SUITE.TempPrefix, envApiKey: WORLD_STATE_SUITE.EnvApiKey });

const { postRequest, knowerOf } = RouteTestServer;

const PREVIEW_SERVICES = Object.freeze([
  Object.freeze({
    kind: WORLD_STATE_SUITE.Kind.Migrate,
    prototype: WorldStateMigrationService.prototype,
    previewMethod: WorldStateMigrationService.prototype.preview.name,
    unavailable: WORLD_STATE_SUITE.Messages.MigrationUnavailable,
    labels: Object.freeze([
      WORLD_STATE_SUITE.Label.MigrationPreview,
      WORLD_STATE_SUITE.Label.MigrationApply,
      WORLD_STATE_SUITE.Label.MigrationDismiss,
    ]),
  }),
  Object.freeze({
    kind: WORLD_STATE_SUITE.Kind.Restructure,
    prototype: RelationshipRestructureService.prototype,
    previewMethod: RelationshipRestructureService.prototype.previewStream.name,
    unavailable: WORLD_STATE_SUITE.Messages.RestructureUnavailable,
    labels: Object.freeze([
      WORLD_STATE_SUITE.Label.RestructurePreview,
      WORLD_STATE_SUITE.Label.RestructureApply,
      WORLD_STATE_SUITE.Label.RestructureDismiss,
    ]),
  }),
]);

let shared = null;

/**
 * @param {string} campaignId
 * @returns {string}
 */
function itemsPath(campaignId) {
  return RouteTestServer.collectionPath(campaignId, WORLD_STATE_SUITE.Segment.Items);
}

/**
 * @param {string} campaignId
 * @param {string} itemId
 * @returns {string}
 */
function itemPath(campaignId, itemId) {
  return RouteTestServer.itemPath(campaignId, WORLD_STATE_SUITE.Segment.Items, itemId);
}

/**
 * @param {string} campaignId
 * @returns {string}
 */
function pactsPath(campaignId) {
  return RouteTestServer.collectionPath(campaignId, WORLD_STATE_SUITE.Segment.Pacts);
}

/**
 * @param {string} campaignId
 * @param {string} pactId
 * @returns {string}
 */
function pactPath(campaignId, pactId) {
  return RouteTestServer.itemPath(campaignId, WORLD_STATE_SUITE.Segment.Pacts, pactId);
}

/**
 * @param {string} campaignId
 * @param {string} kind
 * @param {string} action
 * @returns {string}
 */
function batchPath(campaignId, kind, action) {
  return `${RouteTestServer.itemPath(campaignId, WORLD_STATE_SUITE.Segment.WorldState, kind)}/${action}`;
}

/**
 * @param {string} campaignId
 * @param {string} action
 * @returns {string[]}
 */
function batchPaths(campaignId, action) {
  return PREVIEW_SERVICES.map(({ kind }) => batchPath(campaignId, kind, action));
}

/**
 * @param {string} campaignId
 * @param {string} body
 * @returns {Array<{method: string, path: string, body?: string}>}
 */
function everyRequest(campaignId, body) {
  const { BogusId, Action } = WORLD_STATE_SUITE;
  return [
    { method: HttpMethod.Get, path: itemsPath(campaignId) },
    { method: HttpMethod.Post, path: itemsPath(campaignId), body },
    { method: HttpMethod.Patch, path: itemPath(campaignId, BogusId), body },
    { method: HttpMethod.Delete, path: itemPath(campaignId, BogusId) },
    { method: HttpMethod.Post, path: pactsPath(campaignId), body },
    { method: HttpMethod.Patch, path: pactPath(campaignId, BogusId), body },
    { method: HttpMethod.Delete, path: pactPath(campaignId, BogusId) },
    ...PREVIEW_SERVICES.flatMap(({ kind }) => Object.values(Action).map(
      (action) => ({ method: HttpMethod.Post, path: batchPath(campaignId, kind, action), body }),
    )),
  ];
}

/**
 * @param {string} campaignId
 * @param {string} kind
 * @returns {{method: string, path: string, headers: Record<string, string>}}
 */
function streamRequest(campaignId, kind) {
  return {
    method: HttpMethod.Post,
    path: batchPath(campaignId, kind, WORLD_STATE_SUITE.Action.Preview),
    headers: { [WORLD_STATE_SUITE.AcceptHeader]: WORLD_STATE_SUITE.EventStreamAccept },
  };
}

/**
 * @param {RouteTestServer} running
 * @returns {Promise<{campaignId: string, player: object, other: object}>}
 * @throws {Error}
 */
async function createStory(running) {
  const campaignId = await running.createCampaignId(WORLD_STATE_SUITE.CampaignTitle);
  const { store } = running.server;
  const player = RouteTestServer.createMainCharacter(store, campaignId, WORLD_STATE_SUITE.PlayerName);
  const other = RouteTestServer.createMainCharacter(store, campaignId, WORLD_STATE_SUITE.OtherName);
  return { campaignId, player, other };
}

/**
 * @param {string} campaignId
 * @param {object} [fields]
 * @returns {Promise<object>}
 * @throws {Error}
 */
async function createCompass(campaignId, fields = {}) {
  const { item } = await shared.createItem(itemsPath(campaignId), {
    name: WORLD_STATE_SUITE.ItemName,
    holder: WORLD_STATE_SUITE.PlayerName,
    ...fields,
  });
  return item;
}

/**
 * @param {string} campaignId
 * @returns {Promise<object>}
 * @throws {Error}
 */
async function createOath(campaignId) {
  const { pact } = await shared.createItem(pactsPath(campaignId), {
    from: WORLD_STATE_SUITE.PlayerName,
    to: WORLD_STATE_SUITE.OtherName,
    summary: WORLD_STATE_SUITE.Summary,
  });
  return pact;
}

/**
 * @param {string} requestPath
 * @param {string} notFoundMessage
 * @returns {Promise<void>}
 * @throws {Error}
 */
async function assertRemovedOnce(requestPath, notFoundMessage) {
  const request = { method: HttpMethod.Delete, path: requestPath };

  assert.deepEqual(await shared.sendExpecting(request, HttpStatus.Ok), { deleted: true });
  await shared.assertErrorAnswer(request, HttpStatus.NotFound, notFoundMessage);
}

/**
 * @param {import('node:test').TestContext} testContext
 * @param {{prototype: object, previewMethod: string}} service
 * @returns {import('node:test').Mock<Function>}
 */
function standInPreview(testContext, { prototype, previewMethod }) {
  return testContext.mock.method(prototype, previewMethod, async (...received) => {
    const { onProgress } = received.at(-One);
    await onProgress?.(WORLD_STATE_SUITE.Progress);
    return WORLD_STATE_SUITE.Preview;
  });
}

/**
 * @param {import('node:test').Mock<Function>} previewing
 * @param {string} campaignId
 * @returns {void}
 * @throws {assert.AssertionError}
 */
function assertPreviewedCampaign(previewing, campaignId) {
  const received = previewing.mock.calls.at(-One).arguments;
  const options = received.at(-One);
  assert.ok(options.signal instanceof AbortSignal);
  const [first] = received;
  assert.equal(first === options ? options.campaignId : first, campaignId);
}

describe('World state routes on Fastify', () => {
  before(async () => {
    shared = await RouteTestServer.start(START_OPTIONS);
  });

  after(async () => {
    if (shared !== null) {
      await shared.stop();
    }
  });

  it('creates, lists, patches and deletes an item with and without knowers', async () => {
    const { campaignId, player, other } = await createStory(shared);
    const { store } = shared.server;
    const suite = WORLD_STATE_SUITE;

    const known = await createCompass(campaignId, {
      description: suite.Description,
      quantityText: suite.Quantity,
      visibility: WorldStateVisibility.Hidden,
      knowers: [suite.OtherName],
      pinned: true,
    });
    const plain = await shared.createItem(itemsPath(campaignId), {
      name: suite.SecondItemName,
      holderKind: ItemHolderKind.Place,
      holderRef: suite.VaultName,
      holderLabel: suite.VaultName,
    });

    assert.deepEqual(known, RouteTestServer.asJson(store.worldState.getItem(campaignId, known.id)));
    assert.deepEqual(
      [known.holderKind, known.holderRef, known.holderLabel, known.pinned],
      [ItemHolderKind.Character, player.id, player.name, true],
    );
    assert.deepEqual(
      [known.description, known.quantityText, known.visibility],
      [suite.Description, suite.Quantity, WorldStateVisibility.Hidden],
    );
    assert.deepEqual(known.knowers, [knowerOf(other)]);
    assert.deepEqual([plain.item.holderRef, plain.item.knowers], [suite.VaultName, []]);

    const listed = await shared.readOk(itemsPath(campaignId));

    assert.deepEqual(listed, RouteTestServer.asJson(store.worldState.listItems(campaignId)));
    assert.equal(listed.total, RouteTestServer.listedIds(listed).length);

    await assertRemovedOnce(itemPath(campaignId, known.id), `${suite.Messages.ItemNotFoundPrefix}${known.id}`);
    assert.equal(store.worldState.getItem(campaignId, known.id), null);
  });

  it('patches every field of an item', async () => {
    const { campaignId, other } = await createStory(shared);
    const item = await createCompass(campaignId);
    const suite = WORLD_STATE_SUITE;

    const patched = await shared.patchItem(itemPath(campaignId, item.id), {
      name: suite.RenamedName,
      description: suite.Description,
      quantityText: suite.Quantity,
      holder: suite.OtherName,
      status: ItemStatus.Lost,
      endReason: suite.EndReason,
      visibility: WorldStateVisibility.Hidden,
      knowers: [suite.OtherName],
      pinned: true,
    });

    assert.deepEqual(patched, { item: RouteTestServer.asJson(shared.server.store.worldState.getItem(campaignId, item.id)) });
    const { name, description, quantityText, holderRef, status, endReason, visibility, knowers, pinned } = patched.item;
    assert.deepEqual(
      [name, description, quantityText, holderRef, status, endReason, visibility, knowers, pinned],
      [
        suite.RenamedName,
        suite.Description,
        suite.Quantity,
        other.id,
        ItemStatus.Lost,
        suite.EndReason,
        WorldStateVisibility.Hidden,
        [knowerOf(other)],
        true,
      ],
    );
  });

  it('splits an item into branches that take their notes as a description', async () => {
    const { campaignId, other } = await createStory(shared);
    const suite = WORLD_STATE_SUITE;
    const item = await createCompass(campaignId, { quantityText: suite.Quantity });

    const split = await shared.patchItem(itemPath(campaignId, item.id), {
      split: {
        remainingQuantityText: suite.Remaining,
        branches: [
          {
            holder: suite.OtherName,
            quantityText: suite.BranchQuantity,
            notes: suite.Notes,
            name: suite.SecondItemName,
            visibility: WorldStateVisibility.Hidden,
            knowers: [suite.OtherName],
          },
          { holder: suite.PlaceHolder, description: suite.Description },
        ],
      },
    });

    assert.deepEqual([split.item.id, split.item.quantityText], [item.id, suite.Remaining]);
    const [handed, stored] = split.createdItems;
    assert.deepEqual(
      [handed.holderRef, handed.quantityText, handed.description, handed.name, handed.visibility, handed.knowers],
      [
        other.id,
        suite.BranchQuantity,
        suite.Notes,
        suite.SecondItemName,
        WorldStateVisibility.Hidden,
        [knowerOf(other)],
      ],
    );
    assert.deepEqual(
      [stored.holderKind, stored.description, stored.name],
      [ItemHolderKind.Place, suite.Description, suite.ItemName],
    );
  });

  it('filters and pages the item list', async () => {
    const { campaignId, player } = await createStory(shared);
    const suite = WORLD_STATE_SUITE;
    const compass = await createCompass(campaignId);
    const coins = await createCompass(campaignId, { name: suite.SecondItemName, holder: suite.PlaceHolder });
    await shared.patchItem(itemPath(campaignId, coins.id), { status: ItemStatus.Consumed });
    const { Query } = suite;
    const { HistoryStatusFilter, AllStatusFilter, MaxPageSize } = WorldStateStore.Settings;
    const cases = [
      [`${Query.Status}${ItemStatus.Active}`, [compass.id]],
      [`${Query.Status}${ItemStatus.Consumed}`, [coins.id]],
      [`${Query.Status}${HistoryStatusFilter}`, [coins.id]],
      [`${Query.Holder}${suite.PlayerName}`, [compass.id]],
      [`${Query.HolderKind}${ItemHolderKind.Place}`, [coins.id]],
      [`${Query.HolderRef}${player.id}`, [compass.id]],
      [`${Query.HolderKind}${ItemHolderKind.Character}${Query.AndHolderRef}${suite.VaultName}`, []],
      [`${RouteTestServer.Sample.QueryPrefix}${suite.SearchText}`, [compass.id]],
    ];

    for (const [query, ids] of cases) {
      const listed = await shared.readOk(`${itemsPath(campaignId)}${query}`);
      assert.deepEqual(RouteTestServer.listedIds(listed), ids, query);
    }
    const everything = await shared.readOk(`${itemsPath(campaignId)}${Query.Status}${AllStatusFilter}`);
    assert.equal(everything.total, [compass, coins].length);
    const atLimit = await shared.readOk(`${itemsPath(campaignId)}${Query.PageSizeLimit}`);
    assert.deepEqual([atLimit.page, atLimit.pageSize], [One, MaxPageSize]);
    const second = await shared.readOk(`${itemsPath(campaignId)}${Query.SecondOfOne}`);
    assert.deepEqual([second.items.length, second.total], [One, everything.total]);
  });

  it('refuses the item list queries in the order it checks them', async () => {
    const campaignId = await shared.createCampaignId(WORLD_STATE_SUITE.CampaignTitle);
    const { Messages, BogusWord, EncodedBlank, ControlQuery, FillCharacter, Query } = WORLD_STATE_SUITE;
    const { MaxQueryLength } = StorePagination.Settings;
    const queryMessage = RequestChecks.queryTooLongMessage(MaxQueryLength);
    const tooLong = FillCharacter.repeat(MaxQueryLength + One);

    await shared.assertRejectsQueries(itemsPath(campaignId), [
      [`${Query.Bogus}${Query.AndStatus}${BogusWord}`, Messages.UnsupportedItemParam],
      [`${Query.Status}${BogusWord}${Query.AndHolderRef}`, Messages.StatusFilter],
      [`${Query.Holder}${Query.AndHolderKind}`, Messages.HolderParamConflict],
      [`${Query.Holder}${Query.AndHolderRef}`, Messages.HolderParamConflict],
      [`${Query.Holder}${EncodedBlank}${Query.ZeroPage}`, Messages.HolderParam],
      [`${Query.HolderKind}${BogusWord}${Query.AndHolderRef}`, Messages.HolderKindParam],
      [`${Query.HolderRef}${EncodedBlank}${Query.AndSearch}${ControlQuery}`, Messages.HolderRefParam],
      [`${RouteTestServer.Sample.QueryPrefix}${tooLong}${Query.ZeroPage}`, queryMessage],
      [`${RouteTestServer.Sample.QueryPrefix}${ControlQuery}`, queryMessage],
      [Query.ZeroPageAndSize, Messages.Page],
      [Query.ZeroPageSize, Messages.PageSize],
      [Query.PastPageSize, Messages.PageSize],
    ]);
  });

  it('refuses a bad item create and a bad holder or knower', async () => {
    const { campaignId } = await createStory(shared);
    const suite = WORLD_STATE_SUITE;
    const { Messages, ItemName: name, PlayerName: holder, BogusWord, BlankText } = suite;

    await shared.assertRejectsFields(HttpMethod.Post, itemsPath(campaignId), [
      [{ name, visibility: BogusWord }, `${WorldStateVisibility.Settings.UnknownMessage}${BogusWord}`],
      [{ name }, Messages.HolderRequired],
      [{ name, holder, holderRef: BogusWord }, Messages.HolderConflict],
      [{ name, holderKind: BogusWord, holderRef: BogusWord, holderLabel: BogusWord }, Messages.HolderTupleIncomplete],
      [{ name, holderKind: ItemHolderKind.Place, holderRef: BlankText }, Messages.HolderTupleIncomplete],
      [{ name, holder, knowers: [BlankText] }, Messages.KnowerEntry],
      [{ name, holder, knowers: holder }, WorldStateMigrationService.Settings.Messages.InvalidKnowersArray],
    ]);
    assert.equal(shared.server.store.worldState.listItems(campaignId).total, Zero);
  });

  it('refuses an empty, unknown or badly split item patch', async () => {
    const { campaignId } = await createStory(shared);
    const item = await createCompass(campaignId);
    const suite = WORLD_STATE_SUITE;
    const { Messages, Label, BogusWord, BogusId, PlayerName: holder, RenamedName: name } = suite;
    const branches = [{ holder }];
    const unknown = { [UnknownKey]: true };

    await shared.assertRejectsFields(HttpMethod.Patch, itemPath(campaignId, item.id), [
      [{}, Messages.EmptyPatch],
      [{ visibility: BogusWord }, `${WorldStateVisibility.Settings.UnknownMessage}${BogusWord}`],
      [{ split: { branches }, name }, Messages.SplitConflict],
      [{ split: BogusWord }, Messages.SplitNotObject],
      [{ split: unknown }, RouteTestServer.unsupportedMessage(Label.ItemSplit)],
      [{ split: {} }, Messages.SplitBranchesRequired],
      [{ split: { branches: [] } }, Messages.SplitBranchesRequired],
      [{ split: { branches: [unknown] } }, RouteTestServer.unsupportedMessage(Label.ItemSplitBranch)],
      [{ split: { branches: [{ notes: BogusWord, description: BogusWord }] } }, Messages.SplitNotesConflict],
      [
        { split: { branches: [{ visibility: BogusWord }] } },
        `${WorldStateVisibility.Settings.UnknownMessage}${BogusWord}`,
      ],
      [{ split: { branches: [{}] } }, Messages.HolderRequired],
    ]);
    const missing = itemPath(campaignId, BogusId);
    const message = `${Messages.ItemNotFoundPrefix}${BogusId}`;
    for (const fields of [{ name }, { split: { branches } }]) {
      await shared.assertErrorAnswer(
        { method: HttpMethod.Patch, path: missing, body: JSON.stringify(fields) },
        HttpStatus.NotFound,
        message,
      );
    }
  });

  it('creates, patches and deletes a pact between two entities', async () => {
    const { campaignId, player, other } = await createStory(shared);
    const suite = WORLD_STATE_SUITE;
    const { store } = shared.server;

    const { pact } = await shared.createItem(pactsPath(campaignId), {
      from: suite.PlayerName,
      toKind: EntityRefKind.Character,
      toRef: other.id,
      toLabel: other.name,
      summary: suite.Summary,
      visibility: WorldStateVisibility.Hidden,
      knowers: [suite.OtherName],
      pinned: true,
    });

    assert.deepEqual(pact, RouteTestServer.asJson(store.worldState.getPact(campaignId, pact.id)));
    assert.deepEqual(
      [pact.fromRef, pact.toRef, pact.summary, pact.visibility, pact.knowers, pact.pinned],
      [player.id, other.id, suite.Summary, WorldStateVisibility.Hidden, [knowerOf(other)], true],
    );

    const patched = await shared.patchItem(pactPath(campaignId, pact.id), {
      summary: suite.ChangedSummary,
      status: PactStatus.Broken,
      endReason: suite.EndReason,
      visibility: WorldStateVisibility.Public,
      knowers: [suite.PlayerName],
      pinned: false,
    });

    assert.deepEqual(patched, { pact: RouteTestServer.asJson(store.worldState.getPact(campaignId, pact.id)) });
    const { summary, status, endReason, visibility, knowers, pinned } = patched.pact;
    assert.deepEqual(
      [summary, status, endReason, visibility, knowers, pinned],
      [
        suite.ChangedSummary,
        PactStatus.Broken,
        suite.EndReason,
        WorldStateVisibility.Public,
        [knowerOf(player)],
        false,
      ],
    );
    await assertRemovedOnce(pactPath(campaignId, pact.id), `${suite.Messages.PactNotFoundPrefix}${pact.id}`);
  });

  it('refuses unknown endpoints, an empty pact patch and an unknown pact', async () => {
    const { campaignId } = await createStory(shared);
    const suite = WORLD_STATE_SUITE;
    const { Messages, BogusWord, BogusId, PlayerName, OtherName, Summary: summary } = suite;

    await shared.assertRejectsFields(HttpMethod.Post, pactsPath(campaignId), [
      [{ visibility: BogusWord }, `${WorldStateVisibility.Settings.UnknownMessage}${BogusWord}`],
      [{ to: OtherName, summary }, Messages.MissingFrom],
      [{ from: PlayerName, summary }, Messages.MissingTo],
      [{ fromKind: BogusWord, fromRef: BogusWord, fromLabel: BogusWord, summary }, Messages.FromTuple],
      [{ from: PlayerName, to: OtherName, toRef: BogusWord, summary }, Messages.ToConflict],
    ]);
    await shared.assertRejectsFields(HttpMethod.Patch, pactPath(campaignId, BogusId), [
      [{}, Messages.EmptyPatch],
      [{ visibility: BogusWord }, `${WorldStateVisibility.Settings.UnknownMessage}${BogusWord}`],
    ]);
    await shared.assertErrorAnswer(
      { method: HttpMethod.Patch, path: pactPath(campaignId, BogusId), body: JSON.stringify({ summary }) },
      HttpStatus.NotFound,
      `${Messages.PactNotFoundPrefix}${BogusId}`,
    );
  });

  it('streams a preview with its progress and answers it as JSON without the accept header', async (testContext) => {
    const campaignId = await shared.createCampaignId(WORLD_STATE_SUITE.CampaignTitle);
    const { ProgressEvent, Progress, Preview, Action } = WORLD_STATE_SUITE;

    for (const service of PREVIEW_SERVICES) {
      const previewing = standInPreview(testContext, service);

      const events = await shared.readEventStream(streamRequest(campaignId, service.kind));

      assert.deepEqual(events, [
        { event: ProgressEvent, data: Progress },
        { event: StreamRunner.DoneEvent, data: { preview: Preview } },
      ], service.kind);
      assertPreviewedCampaign(previewing, campaignId);

      const answered = await shared.sendExpecting(
        { method: HttpMethod.Post, path: batchPath(campaignId, service.kind, Action.Preview) },
        HttpStatus.Ok,
      );

      assert.deepEqual(answered, { preview: Preview }, service.kind);
      assertPreviewedCampaign(previewing, campaignId);
      assert.equal(previewing.mock.calls.at(-One).arguments.at(-One).onProgress, undefined);
      previewing.mock.restore();
    }
  });

  it('refuses a preview when a turn starts between the lock and the model call', async (testContext) => {
    const campaignId = await shared.createCampaignId(WORLD_STATE_SUITE.CampaignTitle);
    const { Action, ThirdCall } = WORLD_STATE_SUITE;
    const { prototype } = TurnEngine;

    for (const service of PREVIEW_SERVICES) {
      const previewing = standInPreview(testContext, service);
      const inFlight = testContext.mock.method(prototype, prototype.isInFlight.name, () => false);
      inFlight.mock.mockImplementationOnce(() => true, ThirdCall);

      const events = await shared.readEventStream(streamRequest(campaignId, service.kind));

      assert.deepEqual(events, [{
        event: RouteTestServer.Sample.ErrorEvent,
        data: { statusCode: HttpStatus.Conflict, message: CampaignGate.BusyMessage },
      }], service.kind);

      inFlight.mock.resetCalls();
      inFlight.mock.mockImplementationOnce(() => true, ThirdCall);
      await shared.assertBusy([{ method: HttpMethod.Post, path: batchPath(campaignId, service.kind, Action.Preview) }]);

      assert.equal(previewing.mock.callCount(), Zero);
      inFlight.mock.restore();
      previewing.mock.restore();
    }
  });

  it('reports a failed preview as a redacted error event and as a logged 500', async (testContext) => {
    const campaignId = await shared.createCampaignId(WORLD_STATE_SUITE.CampaignTitle);
    const { FailurePrefix, EnvApiKey, Action } = WORLD_STATE_SUITE;
    const redacted = `${FailurePrefix}${RouteTestServer.Text.Redacted}`;

    for (const { kind, prototype, previewMethod } of PREVIEW_SERVICES) {
      const failing = testContext.mock.method(prototype, previewMethod, async () => {
        throw new Error(`${FailurePrefix}${EnvApiKey}`);
      });
      shared.clearLog();

      shared.assertStreamFailure(await shared.readEventStream(streamRequest(campaignId, kind)), redacted);
      await shared.assertLoggedServerError(
        { method: HttpMethod.Post, path: batchPath(campaignId, kind, Action.Preview) },
        redacted,
      );
      failing.mock.restore();
    }
  });

  it('applies a batch and answers the result with the campaign read afterwards', async (testContext) => {
    const campaignId = await shared.createCampaignId(WORLD_STATE_SUITE.CampaignTitle);
    const { store } = shared.server;
    const { Action, Result, ChangedTitle } = WORLD_STATE_SUITE;

    for (const { kind, prototype } of PREVIEW_SERVICES) {
      const applying = testContext.mock.method(prototype, prototype.apply.name, () => {
        store.updateCampaign(campaignId, { title: ChangedTitle });
        return Result;
      });
      const fields = {};

      const answered = await shared.sendExpecting(
        postRequest(batchPath(campaignId, kind, Action.Apply), fields),
        HttpStatus.Ok,
      );

      assert.deepEqual(answered, { result: Result, campaign: RouteTestServer.asJson(store.getCampaign(campaignId)) });
      assert.equal(answered.campaign.title, ChangedTitle);
      assert.deepEqual(applying.mock.calls.at(-One).arguments, [campaignId, fields], kind);
      applying.mock.restore();
    }
  });

  it('dismisses a batch and answers the campaign it marked', async () => {
    const campaignId = await shared.createCampaignId(WORLD_STATE_SUITE.CampaignTitle);
    const { store } = shared.server;
    const { Action, Kind } = WORLD_STATE_SUITE;
    store.setCampaignWorldStateMigratedAt(campaignId, null);
    store.setCampaignRelationshipsRestructuredAt(campaignId, null);
    const marks = [
      [Kind.Migrate, WORLD_STATE_SUITE.Mark.Migrated],
      [Kind.Restructure, WORLD_STATE_SUITE.Mark.Restructured],
    ];

    for (const [kind, mark] of marks) {
      const answered = await shared.sendExpecting(
        { method: HttpMethod.Post, path: batchPath(campaignId, kind, Action.Dismiss) },
        HttpStatus.Ok,
      );

      assert.deepEqual(answered, { dismissed: true, campaign: RouteTestServer.asJson(store.getCampaign(campaignId)) });
      assert.notEqual(answered.campaign[mark], null, kind);
    }
  });

  it('answers a missing service for every batch route before the body', async (testContext) => {
    const campaignId = await shared.createCampaignId(WORLD_STATE_SUITE.CampaignTitle);
    const url = await shared.serveRouteClass(testContext, WorldStateRoutes, {
      campaignGate: new CampaignGate({ store: shared.server.store, turnEngine: Object.freeze({}) }),
      worldStateMigrationService: null,
      relationshipRestructureService: null,
    });

    for (const { kind, unavailable } of PREVIEW_SERVICES) {
      for (const action of Object.values(WORLD_STATE_SUITE.Action)) {
        await RouteTestServer.assertServedErrorAnswer(
          url,
          { method: HttpMethod.Post, path: batchPath(campaignId, kind, action), body: MalformedBody },
          HttpStatus.ServiceUnavailable,
          unavailable,
        );
      }
    }
  });

  it('answers not found to an unknown action on every method before any campaign check', async () => {
    const campaignId = await shared.createCampaignId(WORLD_STATE_SUITE.CampaignTitle);
    const { BogusWord, Action } = WORLD_STATE_SUITE;
    const paths = [campaignId, BogusCampaignId].flatMap((id) => [
      ...batchPaths(id, BogusWord),
      batchPath(id, BogusWord, Action.Preview),
    ]);

    for (const method of HttpMethod.Values) {
      for (const path of paths) {
        await shared.assertErrorAnswer({ method, path }, HttpStatus.NotFound, RequestChecks.NotFoundMessage);
      }
    }
  });

  it('requires an existing ensemble campaign before the body on every route', async () => {
    await shared.assertRequiresEnsembleCampaign(
      (campaignId) => everyRequest(campaignId, MalformedBody),
      WORLD_STATE_SUITE.SoloTitle,
    );
  });

  it('refuses every write while a turn is in flight, after its shape checks', async (testContext) => {
    const running = await RouteTestServer.startHeldForTest(testContext, START_OPTIONS);
    const campaignId = await running.createCampaignId(WORLD_STATE_SUITE.CampaignTitle);
    const suite = WORLD_STATE_SUITE;
    const { Messages, BogusId, BogusWord, Label, Action, ItemName: name, Summary: summary } = suite;
    await running.holdTurn(campaignId);

    await running.assertBusy([
      postRequest(itemsPath(campaignId), { name }),
      { method: HttpMethod.Patch, path: itemPath(campaignId, BogusId), body: JSON.stringify({ name }) },
      { method: HttpMethod.Delete, path: itemPath(campaignId, BogusId) },
      postRequest(pactsPath(campaignId), { summary }),
      { method: HttpMethod.Patch, path: pactPath(campaignId, BogusId), body: JSON.stringify({ summary }) },
      { method: HttpMethod.Delete, path: pactPath(campaignId, BogusId) },
      ...PREVIEW_SERVICES.flatMap(({ kind }) => [
        { method: HttpMethod.Post, path: batchPath(campaignId, kind, Action.Preview) },
        streamRequest(campaignId, kind),
        postRequest(batchPath(campaignId, kind, Action.Apply)),
        { method: HttpMethod.Post, path: batchPath(campaignId, kind, Action.Dismiss) },
      ]),
    ]);
    const badVisibility = `${WorldStateVisibility.Settings.UnknownMessage}${BogusWord}`;
    await running.assertRejectsFields(HttpMethod.Post, itemsPath(campaignId), [
      [{ visibility: BogusWord }, badVisibility],
    ]);
    await running.assertRejectsFields(HttpMethod.Patch, itemPath(campaignId, BogusId), [
      [{}, Messages.EmptyPatch],
      [{ split: {}, name }, Messages.SplitConflict],
    ]);
    await running.assertRejectsFields(HttpMethod.Post, pactsPath(campaignId), [
      [{ visibility: BogusWord }, badVisibility],
    ]);
    await running.assertRejectsFields(HttpMethod.Patch, pactPath(campaignId, BogusId), [[{}, Messages.EmptyPatch]]);
    await running.assertRejectsUnknownKeys([
      [HttpMethod.Post, batchPath(campaignId, suite.Kind.Migrate, Action.Apply), Label.MigrationApply],
      [HttpMethod.Post, batchPath(campaignId, suite.Kind.Restructure, Action.Preview), Label.RestructurePreview],
    ]);
    await running.readOk(itemsPath(campaignId));
  });

  it('rejects unknown keys on every body route', async () => {
    const campaignId = await shared.createCampaignId(WORLD_STATE_SUITE.CampaignTitle);
    const { BogusId, Label, Action } = WORLD_STATE_SUITE;

    await shared.assertRejectsUnknownKeys([
      [HttpMethod.Post, itemsPath(campaignId), Label.ItemCreate],
      [HttpMethod.Patch, itemPath(campaignId, BogusId), Label.ItemPatch],
      [HttpMethod.Post, pactsPath(campaignId), Label.PactCreate],
      [HttpMethod.Patch, pactPath(campaignId, BogusId), Label.PactPatch],
      ...PREVIEW_SERVICES.flatMap(({ kind, labels }) => Object.values(Action).map(
        (action, index) => [HttpMethod.Post, batchPath(campaignId, kind, action), labels[index]],
      )),
    ]);
  });

  it('accepts empty bodies where allowed, whatever the content type, and rejects bad ones', async () => {
    const campaignId = await shared.createCampaignId(WORLD_STATE_SUITE.CampaignTitle);
    const { Action, ItemName: name, VaultName } = WORLD_STATE_SUITE;

    await shared.assertCreatesWithoutJsonType(
      itemsPath(campaignId),
      JSON.stringify({ name, holder: VaultName }),
    );
    for (const path of [...batchPaths(campaignId, Action.Preview), ...batchPaths(campaignId, Action.Dismiss)]) {
      await shared.assertAcceptsWithoutJsonType([path, path], EmptyBody);
      await shared.assertRejectsUnparsedBodies(HttpMethod.Post, path);
    }
    for (const path of batchPaths(campaignId, Action.Apply)) {
      await shared.assertRejectsBadBodies(HttpMethod.Post, path);
    }
    await shared.assertRejectsBadAndOversizedBodies(HttpMethod.Post, itemsPath(campaignId));
    await shared.assertPastLimitCloses(HttpMethod.Post, pactsPath(campaignId), Security.MaxBodyBytes);
  });

  it('keeps the fixed words apart from ids', async () => {
    const campaignId = await shared.createCampaignId(WORLD_STATE_SUITE.CampaignTitle);
    const { Segment, Kind, Messages } = WORLD_STATE_SUITE;

    await shared.assertErrorAnswer(
      { method: HttpMethod.Delete, path: itemPath(campaignId, Segment.Items) },
      HttpStatus.NotFound,
      `${Messages.ItemNotFoundPrefix}${Segment.Items}`,
    );
    await shared.assertErrorAnswer(
      { method: HttpMethod.Delete, path: pactPath(campaignId, Kind.Migrate) },
      HttpStatus.NotFound,
      `${Messages.PactNotFoundPrefix}${Kind.Migrate}`,
    );
  });

  it('decodes encoded campaign, item and pact ids', async () => {
    const campaignId = await shared.createCampaignId(WORLD_STATE_SUITE.CampaignTitle);
    const { Messages } = WORLD_STATE_SUITE;

    for (const [encodedId, decodedId] of RouteTestServer.EncodedIdCases) {
      await shared.assertCampaignNotFound(everyRequest(encodedId, EmptyObjectBody), decodedId);
      await shared.assertErrorAnswer(
        { method: HttpMethod.Delete, path: itemPath(campaignId, encodedId) },
        HttpStatus.NotFound,
        `${Messages.ItemNotFoundPrefix}${decodedId}`,
      );
      await shared.assertErrorAnswer(
        { method: HttpMethod.Delete, path: pactPath(campaignId, encodedId) },
        HttpStatus.NotFound,
        `${Messages.PactNotFoundPrefix}${decodedId}`,
      );
    }
  });

  it('redacts and logs a failing handler once', async (testContext) => {
    const campaignId = await shared.createCampaignId(WORLD_STATE_SUITE.CampaignTitle);
    const { worldState } = shared.server.store;
    const { FailurePrefix, EnvApiKey } = WORLD_STATE_SUITE;
    testContext.mock.method(worldState, worldState.listItems.name, () => {
      throw new Error(`${FailurePrefix}${EnvApiKey}`);
    });

    await shared.assertLoggedServerError(
      { method: HttpMethod.Get, path: itemsPath(campaignId) },
      `${FailurePrefix}${RouteTestServer.Text.Redacted}`,
    );
  });

  it('still answers the relationship routes through the shared checks', async () => {
    const campaignId = await shared.createCampaignId(WORLD_STATE_SUITE.CampaignTitle);
    const requestPath = RouteTestServer.collectionPath(campaignId, WORLD_STATE_SUITE.Segment.Relationships);
    await createOath(campaignId);

    const listed = await shared.readOk(requestPath);

    assert.equal(listed.pactsTotal, One);
    await shared.assertRejectsQueries(requestPath, [
      [WORLD_STATE_SUITE.Query.Bogus, WORLD_STATE_SUITE.Messages.UnsupportedRelationshipParam],
    ]);
  });

  it('counts the previews in the llm bucket and the rest in the api bucket', async () => {
    const { buckets } = shared.rateLimiter;
    const { Llm, Api } = RouteBucket;
    const beforeRequests = buckets.length;
    const requests = everyRequest(BogusCampaignId, EmptyObjectBody);

    for (const request of requests) {
      await shared.send(request);
    }

    assert.deepEqual(
      buckets.slice(beforeRequests),
      requests.map(({ path }) => (path.endsWith(WORLD_STATE_SUITE.Action.Preview) ? Llm : Api)),
    );
    assert.equal(buckets.slice(beforeRequests).filter((bucket) => bucket === Llm).length, PREVIEW_SERVICES.length);
  });

  it('answers 405 with the security headers to every method a path does not list', async () => {
    const { Get, Post, Patch, Delete } = HttpMethod;
    const { BogusId, Action } = WORLD_STATE_SUITE;
    const paths = [
      [itemsPath(BogusCampaignId), [Get, Post]],
      [itemPath(BogusCampaignId, BogusId), [Patch, Delete]],
      [pactsPath(BogusCampaignId), [Post]],
      [pactPath(BogusCampaignId, BogusId), [Patch, Delete]],
      ...Object.values(Action).flatMap((action) => batchPaths(BogusCampaignId, action)).map((path) => [path, [Post]]),
    ];

    for (const [requestPath, allowed] of paths) {
      for (const method of HttpMethod.Values.filter((candidate) => !allowed.includes(candidate))) {
        await shared.assertMethodNotAllowed(method, requestPath);
      }
    }
  });

  it('rejects bad constructor arguments', () => {
    RouteTestServer.assertRouteConstructor(WorldStateRoutes, {
      worldStateRequest: Object.freeze({}),
      worldStateMigrationService: Object.freeze({}),
      relationshipRestructureService: Object.freeze({}),
    });
  });
});
