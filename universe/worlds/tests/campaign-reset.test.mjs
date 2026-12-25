import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { setTimeout as delay } from 'node:timers/promises';
import { ConflictError } from '../src/store/ConflictError.mjs';
import { CampaignType } from '../src/store/enums/CampaignType.mjs';
import { EntityRefKind } from '../src/store/enums/EntityRefKind.mjs';
import { EntryKind } from '../src/store/enums/EntryKind.mjs';
import { FindingKind } from '../src/store/enums/FindingKind.mjs';
import { FlashbackMode } from '../src/store/enums/FlashbackMode.mjs';
import { HookStatus } from '../src/store/enums/HookStatus.mjs';
import { ItemHolderKind } from '../src/store/enums/ItemHolderKind.mjs';
import { ProposalAction } from '../src/store/enums/ProposalAction.mjs';
import { RelationshipFacetKind } from '../src/store/enums/RelationshipFacetKind.mjs';
import { RelationshipFacetStrength } from '../src/store/enums/RelationshipFacetStrength.mjs';
import { RoundState } from '../src/store/enums/RoundState.mjs';
import { SpeakerType } from '../src/store/enums/SpeakerType.mjs';
import { TurnMode } from '../src/store/enums/TurnMode.mjs';
import { TurnRole } from '../src/store/enums/TurnRole.mjs';
import { SqliteStore } from '../src/store/SqliteStore.mjs';
import { WorldStateStore } from '../src/store/WorldStateStore.mjs';

const ResetSuite = Object.freeze({
  MemoryDb: ':memory:',
  EnsembleTitle: 'Echoes of the Fen',
  PlainTitle: 'Quiet Marsh',
  SoloTitle: 'Lone Heron',
  Player: Object.freeze({ slug: 'rowan', name: 'Rowan' }),
  Lize: Object.freeze({ slug: 'lize', name: 'Lize', card: Object.freeze({ hair: 'black' }) }),
  Frost: Object.freeze({ slug: 'frost', name: 'Frost' }),
  OpeningMessage: 'The ferry horn sounds.',
  HookTexts: Object.freeze(['A sealed letter arrives.', 'The toll doubles.']),
  LaterHookText: 'A bell rings under the water.',
  TollKeeper: 'Toll Keeper',
  Bargeman: 'Bargeman',
  BargemanId: 'npc-late',
  BargemanHandle: 'bargeman',
  FlashbackWalkOn: 'Young Ferryman',
  Want: 'Wants the ferry deed.',
  Trait: 'Counts coins twice.',
  UserText: 'I step onto the pier.',
  ReplyText: 'The boards creak.',
  SecondLocation: 'Salt Stairs',
  SecondScene: 2,
  FirstScene: 1,
  FirstSeq: 1,
  FirstReplySeq: 3,
  ReadSeq: 5,
  EarlyMilestoneSeq: 1,
  LateMilestoneSeq: 4,
  ImportLocation: 'Kept Quay',
  PlayLocation: 'Drowned Gate',
  ImportScene: 1,
  ImageMime: 'image/webp',
  ImageBase64: Buffer.from([0x52, 0x49, 0x46, 0x46, 0x24, 0x00, 0x00, 0x00, 0x57, 0x45, 0x42, 0x50, 0x56, 0x50, 0x38, 0x20])
    .toString('base64'),
  ImagePrompt: 'A ferry in fog.',
  ImageModel: 'vendor/image-model',
  FindingSummary: 'The toll was already paid.',
  AuthoredItem: 'Brass Token',
  PlayedItem: 'Wet Ledger',
  AuthoredBond: 'Wary',
  RewrittenBond: 'Sworn',
  CreatedBond: 'Curious',
  ExtractedBond: 'Grateful',
  AuthoredFacet: 'Likes her quiet.',
  BrainFacet: 'Trusts her with the oar.',
  EarlyMilestone: 'Met at the landing.',
  LateMilestone: 'Shared the last boat.',
  PactSummary: 'Ferry passage for silence.',
  BrainModel: 'vendor/brain-model',
  ReadFromSeq: 1,
  ReadTurns: 5,
  None: 0,
  PlayPauseMs: 5,
  RemovedPlayed: 4,
  RemovedPair: 2,
  ResultNothing: Object.freeze({ removedTurnCount: 0, keptOpening: true }),
  FlashbackLocation: 'Old Landing',
  BridgeText: 'The memory fades.',
  KnowledgeText: 'Frost once rowed the night ferry.',
  UnknownId: 'missing',
  EmptyId: '',
  NoConsequence: '',
  OneImage: 1,
  SecondIndex: 1,
});

/**
 * @param {SqliteStore} store
 * @param {string} campaignId
 * @returns {{sceneNumber: number, location: string}}
 * @throws {Error}
 */
function readScene(store, campaignId) {
  return store.getCampaign(campaignId).sceneState;
}

/**
 * @param {SqliteStore} store
 * @param {string} campaignId
 * @param {string} speakerId
 * @param {Record<string, unknown>} nextSceneState
 * @param {Record<string, unknown>} [extra]
 * @returns {{userTurn: object, assistantTurn: object}}
 * @throws {Error}
 */
function commitExchange(store, campaignId, speakerId, nextSceneState, extra = {}) {
  return store.commitTurnPair({
    campaignId,
    userTurn: { mode: TurnMode.Normal, rawText: ResetSuite.UserText, witnessIds: [speakerId] },
    userBeat: {
      speakerType: SpeakerType.Player,
      characterId: speakerId,
      speakerName: ResetSuite.Player.name,
      text: ResetSuite.UserText,
    },
    assistantTurn: { mode: TurnMode.Normal, rawText: ResetSuite.ReplyText, witnessIds: [speakerId] },
    assistantBeats: [
      {
        speakerType: SpeakerType.Narrator,
        characterId: null,
        speakerName: SpeakerType.label(SpeakerType.Narrator),
        text: ResetSuite.ReplyText,
      },
    ],
    nextSceneState,
    ...extra,
  });
}

/**
 * @param {string} role
 * @param {Record<string, unknown>} [states]
 * @returns {Record<string, unknown>}
 * @throws {RangeError}
 */
function buildImportTurn(role, states = {}) {
  return {
    role,
    rawText: ResetSuite.ReplyText,
    sceneNumber: ResetSuite.ImportScene,
    beats: [
      {
        speakerType: SpeakerType.Narrator,
        speakerName: SpeakerType.label(SpeakerType.Narrator),
        text: ResetSuite.ReplyText,
      },
    ],
    ...states,
  };
}

/**
 * @param {SqliteStore} store
 * @param {string} campaignId
 * @param {Record<string, unknown>} payload
 * @returns {object}
 * @throws {Error}
 */
function addSceneImage(store, campaignId, payload) {
  return store.createSceneImage(campaignId, {
    mimeType: ResetSuite.ImageMime,
    dataBase64: ResetSuite.ImageBase64,
    prompt: ResetSuite.ImagePrompt,
    model: ResetSuite.ImageModel,
    ...payload,
  });
}

/**
 * @param {SqliteStore} store
 * @returns {{campaign: object, characters: Array<object>, rowan: object, lize: object, frost: object, openingLocation: string}}
 * @throws {Error}
 */
function createFenCampaign(store) {
  const result = store.createCampaignFromWizard({
    campaignType: CampaignType.Ensemble,
    title: ResetSuite.EnsembleTitle,
    player: { ...ResetSuite.Player },
    cast: [{ ...ResetSuite.Lize, card: { ...ResetSuite.Lize.card } }, { ...ResetSuite.Frost }],
    openingMessage: ResetSuite.OpeningMessage,
  });
  const { campaign, characters } = result;
  /**
   * @param {string} slug
   * @returns {object}
   */
  const bySlug = (slug) => characters.find((character) => character.slug === slug);
  const lize = bySlug(ResetSuite.Lize.slug);
  for (const text of ResetSuite.HookTexts) {
    store.createCampaignHook(campaign.id, { text });
  }
  store.createEncounterNpc(campaign.id, { name: ResetSuite.TollKeeper });
  store.createCardEntry(campaign.id, lize.id, { kind: EntryKind.Want, text: ResetSuite.Want });
  store.createCardEntry(campaign.id, lize.id, { kind: EntryKind.Trait, text: ResetSuite.Trait });
  return {
    campaign,
    characters,
    rowan: bySlug(ResetSuite.Player.slug),
    lize,
    frost: bySlug(ResetSuite.Frost.slug),
    openingLocation: readScene(store, campaign.id).location,
  };
}

/**
 * @param {SqliteStore} store
 * @param {{campaign: {id: string}, lize: {id: string}}} fen
 * @returns {{first: {userTurn: object, assistantTurn: object}, second: {userTurn: object, assistantTurn: object}}}
 * @throws {Error}
 */
function playFenExchanges(store, fen) {
  const campaignId = fen.campaign.id;
  const walkOns = store.listAllEncounterNpcs(campaignId);
  const hooks = store.listCampaignHooks(campaignId);
  const first = commitExchange(store, campaignId, fen.lize.id, { ...readScene(store, campaignId) }, {
    encounterNpcsBefore: walkOns,
    nextEncounterNpcs: [
      ...walkOns,
      {
        ...walkOns[ResetSuite.None],
        id: ResetSuite.BargemanId,
        handle: ResetSuite.BargemanHandle,
        name: ResetSuite.Bargeman,
      },
    ],
    hooksBefore: hooks,
    nextHooks: hooks.map((hook, hookIndex) => (hookIndex === ResetSuite.None
      ? { ...hook, status: HookStatus.Active, startedTurnSeq: ResetSuite.FirstReplySeq }
      : hook)),
  });
  const second = commitExchange(
    store,
    campaignId,
    fen.lize.id,
    {
      ...readScene(store, campaignId),
      sceneNumber: ResetSuite.SecondScene,
      location: ResetSuite.SecondLocation,
    },
    { hooksBefore: store.listCampaignHooks(campaignId) },
  );
  store.createCampaignHook(campaignId, { text: ResetSuite.LaterHookText });
  return { first, second };
}

/**
 * @param {{id: string, name: string}} from
 * @param {{id: string, name: string}} to
 * @param {Record<string, unknown>} fields
 * @returns {Record<string, unknown>}
 */
function buildPair(from, to, fields) {
  return {
    fromKind: EntityRefKind.Character,
    fromRef: from.id,
    fromLabel: from.name,
    toKind: EntityRefKind.Character,
    toRef: to.id,
    toLabel: to.name,
    ...fields,
  };
}

/**
 * @param {SqliteStore} store
 * @param {string} campaignId
 * @param {{id: string, name: string}} holder
 * @param {string} name
 * @param {Record<string, unknown>} extra
 * @returns {object}
 * @throws {Error}
 */
function addItem(store, campaignId, holder, name, extra) {
  return store.worldState.createItem(campaignId, {
    name,
    holderKind: ItemHolderKind.Character,
    holderRef: holder.id,
    holderLabel: holder.name,
    ...extra,
  });
}

/**
 * @param {string} action
 * @param {{name: string}} about
 * @param {string} text
 * @param {Record<string, unknown>} payload
 * @returns {Record<string, unknown>}
 */
function buildProposal(action, about, text, payload) {
  return { action, entryId: null, kind: null, aboutName: about.name, field: null, text, payload };
}

/**
 * @param {{name: string, id: string}} target
 * @param {string} bond
 * @returns {Record<string, unknown>}
 */
function buildRootProposal(target, bond) {
  return buildProposal(ProposalAction.RelRoot, target, bond, {
    toKind: EntityRefKind.Character,
    toRef: target.id,
    toLabel: target.name,
    bond,
  });
}

/**
 * @param {SqliteStore} store
 * @param {string} campaignId
 * @param {Array<{character: {id: string}, proposals: Array<Record<string, unknown>>}>} plans
 * @returns {void}
 * @throws {Error}
 */
function runBrainRound(store, campaignId, plans) {
  const { round, rows } = store.createBrainRound(campaignId, {
    model: ResetSuite.BrainModel,
    toSeq: ResetSuite.ReadSeq,
    characters: plans.map((plan) => ({
      characterId: plan.character.id,
      fromSeq: ResetSuite.ReadFromSeq,
      draft: false,
    })),
  });
  for (const plan of plans) {
    const row = rows.find((candidate) => candidate.characterId === plan.character.id);
    store.startBrainRoundCharacter(row.id);
    store.finishBrainRoundCharacter(row.id, {
      proposals: plan.proposals,
      readFromSeq: ResetSuite.ReadFromSeq,
      readToSeq: ResetSuite.ReadSeq,
      readTurns: ResetSuite.ReadTurns,
      summarisedTurns: ResetSuite.None,
      skippedTurns: ResetSuite.None,
      droppedTags: ResetSuite.None,
      truncated: false,
      spendId: null,
    });
  }
  store.endBrainRound(round.id, RoundState.Done);
  for (const proposal of store.listPendingBrainProposals(campaignId).items) {
    store.acceptBrainProposal(campaignId, proposal.id);
  }
}

/**
 * @param {SqliteStore} store
 * @param {string} campaignId
 * @returns {Array<string>}
 * @throws {Error}
 */
function listWalkOnNames(store, campaignId) {
  return store.listAllEncounterNpcs(campaignId).map((npc) => npc.name);
}

describe('SqliteStore resetCampaignToTurnOne', () => {
  it('keeps the opening turn and removes the rest', () => {
    const store = new SqliteStore(ResetSuite.MemoryDb);
    try {
      const fen = createFenCampaign(store);
      const campaignId = fen.campaign.id;
      const openingTurnId = store.listTurns(campaignId).items[ResetSuite.None].id;
      addSceneImage(store, campaignId, { turnId: openingTurnId });
      const { first } = playFenExchanges(store, fen);
      store.setCampaignWorldStateLastTurnSeq(campaignId, ResetSuite.ReadSeq);
      store.insertFindings(campaignId, first.assistantTurn.id, [
        { kind: FindingKind.Contradiction, summary: ResetSuite.FindingSummary },
      ]);
      addSceneImage(store, campaignId, { turnId: first.assistantTurn.id });

      const result = store.resetCampaignToTurnOne(campaignId);

      assert.deepEqual(result, { removedTurnCount: ResetSuite.RemovedPlayed, keptOpening: true });
      assert.deepEqual(store.listTurns(campaignId).items.map((turn) => turn.seq), [ResetSuite.FirstSeq]);
      assert.equal(readScene(store, campaignId).sceneNumber, ResetSuite.FirstScene);
      assert.equal(readScene(store, campaignId).location, fen.openingLocation);
      assert.equal(store.getCampaign(campaignId).worldStateLastTurnSeq, ResetSuite.None);
      assert.deepEqual(listWalkOnNames(store, campaignId), [ResetSuite.TollKeeper]);
      assert.deepEqual(
        store.listCampaignHooks(campaignId).map(
          (hook) => [hook.status, hook.consequence, hook.startedTurnSeq, hook.resolvedTurnSeq],
        ),
        [...ResetSuite.HookTexts, ResetSuite.LaterHookText].map(
          () => [HookStatus.Unused, ResetSuite.NoConsequence, null, null],
        ),
      );
      assert.equal(store.listFindings(campaignId).total, ResetSuite.None);
      const images = store.listSceneImages(campaignId);
      assert.equal(images.total, ResetSuite.OneImage);
      assert.equal(images.items[ResetSuite.None].turnId, openingTurnId);
    } finally {
      store.close();
    }
  });

  it('keeps no turns when the player wrote the first one', () => {
    const store = new SqliteStore(ResetSuite.MemoryDb);
    try {
      const campaign = store.createCampaign({ title: ResetSuite.PlainTitle });
      const rowan = store.createCharacter(campaign.id, { ...ResetSuite.Player, isPlayer: true });
      const image = addSceneImage(store, campaign.id, {});
      const sceneBefore = readScene(store, campaign.id);
      commitExchange(store, campaign.id, rowan.id, { ...sceneBefore, location: ResetSuite.PlayLocation });

      const result = store.resetCampaignToTurnOne(campaign.id);

      assert.deepEqual(result, { removedTurnCount: ResetSuite.RemovedPair, keptOpening: false });
      assert.deepEqual(store.listTurns(campaign.id).items, []);
      assert.deepEqual(readScene(store, campaign.id), sceneBefore);
      assert.deepEqual(store.listSceneImages(campaign.id).items.map((item) => item.id), [image.id]);
    } finally {
      store.close();
    }
  });

  it('takes the kept turn\'s after state, and refuses when there is neither', () => {
    const store = new SqliteStore(ResetSuite.MemoryDb);
    try {
      const restorable = store.createCampaign({ title: ResetSuite.PlainTitle });
      store.importTurns(restorable.id, [
        buildImportTurn(TurnRole.Assistant, {
          sceneStateAfter: { ...restorable.sceneState, location: ResetSuite.ImportLocation },
        }),
        buildImportTurn(TurnRole.User),
        buildImportTurn(TurnRole.Assistant),
      ]);
      assert.deepEqual(
        store.resetCampaignToTurnOne(restorable.id),
        { removedTurnCount: ResetSuite.RemovedPair, keptOpening: true },
      );
      assert.equal(readScene(store, restorable.id).location, ResetSuite.ImportLocation);

      const stuck = store.createCampaign({ title: ResetSuite.SoloTitle });
      const imported = store.importTurns(stuck.id, [
        buildImportTurn(TurnRole.Assistant),
        buildImportTurn(TurnRole.User),
      ]);
      store.createCampaignHook(stuck.id, { text: ResetSuite.LaterHookText, status: HookStatus.Active });
      store.insertFindings(stuck.id, imported[ResetSuite.SecondIndex].id, [
        { kind: FindingKind.Contradiction, summary: ResetSuite.FindingSummary },
      ]);
      const turnsBefore = store.listTurns(stuck.id).items;
      const hooksBefore = store.listCampaignHooks(stuck.id);
      const findingsBefore = store.listFindings(stuck.id).items;

      assert.throws(
        () => store.resetCampaignToTurnOne(stuck.id),
        (error) => error instanceof ConflictError && error.message === SqliteStore.Settings.ResetMessages.NoSceneState,
      );
      assert.deepEqual(store.listTurns(stuck.id).items, turnsBefore);
      assert.deepEqual(store.listCampaignHooks(stuck.id), hooksBefore);
      assert.deepEqual(store.listFindings(stuck.id).items, findingsBefore);
    } finally {
      store.close();
    }
  });

  it('leaves walk-ons alone when no removed turn carries a snapshot', () => {
    const store = new SqliteStore(ResetSuite.MemoryDb);
    try {
      const fen = createFenCampaign(store);
      const campaignId = fen.campaign.id;
      commitExchange(store, campaignId, fen.lize.id, { ...readScene(store, campaignId) });
      store.createEncounterNpc(campaignId, { name: ResetSuite.Bargeman });

      store.resetCampaignToTurnOne(campaignId);

      assert.deepEqual(listWalkOnNames(store, campaignId), [ResetSuite.TollKeeper, ResetSuite.Bargeman]);
    } finally {
      store.close();
    }
  });

  it('removes play-made world state and keeps authored rows', async () => {
    const store = new SqliteStore(ResetSuite.MemoryDb);
    try {
      const fen = createFenCampaign(store);
      const { rowan, lize, frost } = fen;
      const campaignId = fen.campaign.id;
      addItem(store, campaignId, lize, ResetSuite.AuthoredItem, { pinned: true });
      const authored = store.worldState.upsertRelationship(
        campaignId,
        buildPair(lize, frost, { bond: ResetSuite.AuthoredBond }),
      );
      store.worldState.createFacet(campaignId, authored.id, {
        kind: RelationshipFacetKind.Likes,
        text: ResetSuite.AuthoredFacet,
      });
      store.worldState.createMilestone(campaignId, authored.id, {
        summary: ResetSuite.EarlyMilestone,
        turnSeq: ResetSuite.EarlyMilestoneSeq,
      });
      store.worldState.createMilestone(campaignId, authored.id, {
        summary: ResetSuite.LateMilestone,
        turnSeq: ResetSuite.LateMilestoneSeq,
      });

      await delay(ResetSuite.PlayPauseMs);
      const { first } = playFenExchanges(store, fen);
      const playedTurnId = first.assistantTurn.id;
      addItem(store, campaignId, lize, ResetSuite.PlayedItem, { sourceTurnId: playedTurnId });
      store.worldState.applyStructuredDeltas(campaignId, {
        context: { characters: fen.characters },
        snapshotTurnId: playedTurnId,
        deltas: [
          {
            type: WorldStateStore.DeltaType.RelationRoot,
            from: rowan.name,
            to: lize.name,
            bond: ResetSuite.ExtractedBond,
          },
        ],
      });
      store.worldState.createPact(
        campaignId,
        buildPair(lize, frost, { summary: ResetSuite.PactSummary, sourceTurnId: playedTurnId }),
      );
      runBrainRound(store, campaignId, [
        {
          character: lize,
          proposals: [
            buildRootProposal(frost, ResetSuite.RewrittenBond),
            buildProposal(ProposalAction.RelFacetAdd, frost, ResetSuite.BrainFacet, {
              relationshipId: authored.id,
              facetKind: RelationshipFacetKind.Trusts,
              strength: RelationshipFacetStrength.Steady,
              text: ResetSuite.BrainFacet,
            }),
          ],
        },
        { character: frost, proposals: [buildRootProposal(rowan, ResetSuite.CreatedBond)] },
      ]);

      store.resetCampaignToTurnOne(campaignId);

      assert.deepEqual(
        store.worldState.listItems(campaignId).items.map((item) => item.name),
        [ResetSuite.AuthoredItem],
      );
      const { relationships } = store.worldState.listRelationships(campaignId);
      assert.deepEqual(
        relationships.map((relationship) => [
          relationship.fromRef,
          relationship.toRef,
          relationship.bond,
          relationship.needsReview,
        ]),
        [[lize.id, frost.id, ResetSuite.RewrittenBond, false]],
      );
      assert.deepEqual(
        relationships[ResetSuite.None].facets.map((facet) => facet.text),
        [ResetSuite.AuthoredFacet],
      );
      assert.deepEqual(
        relationships[ResetSuite.None].milestones.map((milestone) => milestone.turnSeq),
        [ResetSuite.EarlyMilestoneSeq],
      );
      assert.deepEqual(store.worldState.listPacts(campaignId).pacts, []);
    } finally {
      store.close();
    }
  });

  it('leaves world state alone when no removed turn was played by the engine', () => {
    const store = new SqliteStore(ResetSuite.MemoryDb);
    try {
      const campaign = store.createCampaign({ title: ResetSuite.PlainTitle });
      const lize = store.createCharacter(campaign.id, { slug: ResetSuite.Lize.slug, name: ResetSuite.Lize.name });
      const frost = store.createCharacter(campaign.id, { ...ResetSuite.Frost });
      const imported = store.importTurns(campaign.id, [
        buildImportTurn(TurnRole.Assistant, { sceneStateAfter: campaign.sceneState }),
        buildImportTurn(TurnRole.User),
        buildImportTurn(TurnRole.Assistant),
      ]);
      const [, userTurn, assistantTurn] = imported;
      addItem(store, campaign.id, lize, ResetSuite.PlayedItem, { sourceTurnId: userTurn.id });
      store.worldState.applyStructuredDeltas(campaign.id, {
        context: { characters: [lize, frost] },
        snapshotTurnId: assistantTurn.id,
        deltas: [
          {
            type: WorldStateStore.DeltaType.RelationRoot,
            from: lize.name,
            to: frost.name,
            bond: ResetSuite.ExtractedBond,
          },
        ],
      });
      const [extracted] = store.worldState.listRelationships(campaign.id).relationships;
      store.worldState.createMilestone(campaign.id, extracted.id, {
        summary: ResetSuite.LateMilestone,
        turnSeq: ResetSuite.LateMilestoneSeq,
      });
      store.worldState.upsertRelationship(
        campaign.id,
        buildPair(frost, lize, { bond: ResetSuite.CreatedBond, needsReview: true }),
      );

      store.resetCampaignToTurnOne(campaign.id);

      assert.deepEqual(
        store.worldState.listItems(campaign.id).items.map((item) => item.name),
        [ResetSuite.PlayedItem],
      );
      const { relationships } = store.worldState.listRelationships(campaign.id);
      assert.deepEqual(
        relationships.map((relationship) => relationship.bond).sort(),
        [ResetSuite.CreatedBond, ResetSuite.ExtractedBond],
      );
      assert.equal(relationships.find((relationship) => relationship.fromRef === frost.id).needsReview, true);
      assert.deepEqual(
        relationships.flatMap((relationship) => relationship.milestones.map((milestone) => milestone.summary)),
        [ResetSuite.LateMilestone],
      );
    } finally {
      store.close();
    }
  });

  it('removes what a flashback exit wrote', () => {
    const store = new SqliteStore(ResetSuite.MemoryDb);
    try {
      const fen = createFenCampaign(store);
      const campaignId = fen.campaign.id;
      store.startFlashback({
        campaignId,
        mode: FlashbackMode.Told,
        povCharacterId: fen.frost.id,
        povName: fen.frost.name,
        location: ResetSuite.FlashbackLocation,
        castIds: [fen.frost.id],
        listenerIds: [fen.lize.id],
      });
      store.commitFlashbackExit({
        campaignId,
        bridgeText: ResetSuite.BridgeText,
        knowledgeText: ResetSuite.KnowledgeText,
      });
      /**
       * @returns {Array<object>}
       * @throws {Error}
       */
      const readKnowledge = () => store
        .loadCurrentCardEntries(campaignId, [fen.lize.id])
        .get(fen.lize.id)
        .filter((entry) => entry.kind === EntryKind.Knowledge);
      assert.deepEqual(readKnowledge().map((entry) => entry.text), [ResetSuite.KnowledgeText]);

      store.resetCampaignToTurnOne(campaignId);

      assert.deepEqual(readKnowledge(), []);
      assert.equal(readScene(store, campaignId).flashback, null);
    } finally {
      store.close();
    }
  });

  it('a flashback begun right after the opening is unwound', () => {
    const store = new SqliteStore(ResetSuite.MemoryDb);
    try {
      const fen = createFenCampaign(store);
      const campaignId = fen.campaign.id;
      const flashback = store.startFlashback({
        campaignId,
        mode: FlashbackMode.Told,
        povCharacterId: fen.frost.id,
        povName: fen.frost.name,
        location: ResetSuite.FlashbackLocation,
        castIds: [fen.frost.id],
        initialNpcs: [{ name: ResetSuite.FlashbackWalkOn }],
      });
      const { sceneState } = flashback.campaign;
      commitExchange(store, campaignId, fen.frost.id, { ...sceneState }, {
        flashbackId: sceneState.flashback.id,
        flashbackMode: sceneState.flashback.mode,
        hooksBefore: store.listCampaignHooks(campaignId),
        encounterNpcsBefore: store.listAllEncounterNpcs(campaignId),
      });

      store.resetCampaignToTurnOne(campaignId);

      assert.equal(readScene(store, campaignId).flashback, null);
      assert.equal(readScene(store, campaignId).location, fen.openingLocation);
      assert.deepEqual(listWalkOnNames(store, campaignId), [ResetSuite.TollKeeper]);
      assert.deepEqual(store.listTurns(campaignId).items.map((turn) => turn.seq), [ResetSuite.FirstSeq]);
    } finally {
      store.close();
    }
  });

  it('restores the walk-ons a flashback set aside', () => {
    const store = new SqliteStore(ResetSuite.MemoryDb);
    try {
      const campaign = store.createCampaign({ title: ResetSuite.PlainTitle });
      const frost = store.createCharacter(campaign.id, { ...ResetSuite.Frost });
      store.createEncounterNpc(campaign.id, { name: ResetSuite.TollKeeper });
      store.importTurns(campaign.id, [
        buildImportTurn(TurnRole.Assistant, { sceneStateAfter: campaign.sceneState }),
        buildImportTurn(TurnRole.User, { sceneStateBefore: campaign.sceneState }),
      ]);
      const flashback = store.startFlashback({
        campaignId: campaign.id,
        mode: FlashbackMode.Told,
        povCharacterId: frost.id,
        povName: frost.name,
        location: ResetSuite.FlashbackLocation,
        castIds: [frost.id],
        initialNpcs: [{ name: ResetSuite.FlashbackWalkOn }],
      });
      const { sceneState } = flashback.campaign;
      commitExchange(store, campaign.id, frost.id, { ...sceneState }, {
        flashbackId: sceneState.flashback.id,
        flashbackMode: sceneState.flashback.mode,
        encounterNpcsBefore: store.listAllEncounterNpcs(campaign.id),
      });

      store.resetCampaignToTurnOne(campaign.id);

      assert.deepEqual(listWalkOnNames(store, campaign.id), [ResetSuite.TollKeeper]);
      assert.equal(readScene(store, campaign.id).flashback, null);
    } finally {
      store.close();
    }
  });

  it('resets a Solo campaign', () => {
    const store = new SqliteStore(ResetSuite.MemoryDb);
    try {
      const { campaign } = store.createCampaignFromWizard({
        campaignType: CampaignType.Solo,
        title: ResetSuite.SoloTitle,
        player: { ...ResetSuite.Player },
        openingMessage: ResetSuite.OpeningMessage,
      });
      commitExchange(store, campaign.id, campaign.playerCharacterId, { ...readScene(store, campaign.id) });

      const result = store.resetCampaignToTurnOne(campaign.id);

      assert.deepEqual(result, { removedTurnCount: ResetSuite.RemovedPair, keptOpening: true });
      assert.deepEqual(store.listTurns(campaign.id).items.map((turn) => turn.seq), [ResetSuite.FirstSeq]);
      assert.equal(store.getScribeBook(campaign.id), null);
    } finally {
      store.close();
    }
  });

  it('is harmless with nothing to remove, and unknown campaigns return null', () => {
    const store = new SqliteStore(ResetSuite.MemoryDb);
    try {
      const fen = createFenCampaign(store);
      const campaignId = fen.campaign.id;
      const sceneBefore = readScene(store, campaignId);
      store.setCampaignWorldStateLastTurnSeq(campaignId, ResetSuite.FirstSeq);

      assert.deepEqual(store.resetCampaignToTurnOne(campaignId), ResetSuite.ResultNothing);
      assert.deepEqual(readScene(store, campaignId), sceneBefore);
      assert.equal(store.getCampaign(campaignId).worldStateLastTurnSeq, ResetSuite.FirstSeq);
      assert.deepEqual(store.resetCampaignToTurnOne(campaignId), ResetSuite.ResultNothing);
      assert.equal(store.resetCampaignToTurnOne(ResetSuite.UnknownId), null);
      assert.throws(() => store.resetCampaignToTurnOne(ResetSuite.EmptyId), RangeError);
    } finally {
      store.close();
    }
  });
});
