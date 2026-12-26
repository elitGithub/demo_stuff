import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { after, describe, it } from 'node:test';
import { setTimeout as delay } from 'node:timers/promises';
import { TurnEngine } from '../src/engine/TurnEngine.mjs';
import { OpenRouterClient } from '../src/openrouter/OpenRouterClient.mjs';
import { ScribeAnswer } from '../src/scribe/ScribeAnswer.mjs';
import { ScribeCategory } from '../src/scribe/ScribeCategory.mjs';
import { ScribeLogCore } from '../src/scribe/ScribeLogCore.mjs';
import { ScribeReplay } from '../src/scribe/ScribeReplay.mjs';
import { ScribeService } from '../src/scribe/ScribeService.mjs';
import { CharacterCard } from '../src/store/CharacterCard.mjs';
import { ConflictError } from '../src/store/ConflictError.mjs';
import { CampaignType } from '../src/store/enums/CampaignType.mjs';
import { EncounterNpcPresence } from '../src/store/enums/EncounterNpcPresence.mjs';
import { EntityRefKind } from '../src/store/enums/EntityRefKind.mjs';
import { EntryAuthor } from '../src/store/enums/EntryAuthor.mjs';
import { EntryKind } from '../src/store/enums/EntryKind.mjs';
import { EntryState } from '../src/store/enums/EntryState.mjs';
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
  Newcomer: Object.freeze({ slug: 'ada', name: 'Ada' }),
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
  LaterReadFromSeq: 3,
  OneReset: 1,
  TwoResets: 2,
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
  ResultNothing: Object.freeze({
    removedTurnCount: 0,
    keptOpening: true,
    rewrittenRelationshipCharacters: Object.freeze([]),
  }),
  NoNames: Object.freeze([]),
  RoundWant: 'Wants the toll waived.',
  SecondRoundWant: 'Wants the bridge closed.',
  RoundBelief: 'Believes the river listens.',
  EditedWant: 'Wants the deed burned.',
  FirstStatus: 'Is soaked through.',
  SecondStatus: 'Is warm again.',
  FilledEyes: 'green',
  OperatorEyes: 'grey',
  NoFieldText: '',
  SummaryText: 'Lize kept to the pier.',
  EntryPauseMs: 5,
  TempPrefix: 'worlds-campaign-reset-test-',
  DbName: 'reset.sqlite',
  CountHistorySql: 'SELECT COUNT(*) AS total FROM card_entries WHERE character_id = ? AND (state = ? OR author = ?)',
  FlashbackLocation: 'Old Landing',
  BridgeText: 'The memory fades.',
  KnowledgeText: 'Frost once rowed the night ferry.',
  UnknownId: 'missing',
  EmptyId: '',
  NoConsequence: '',
  OneImage: 1,
  SecondIndex: 1,
  BookCast: Object.freeze([
    Object.freeze({
      slug: 'lize',
      name: 'Lize',
      card: Object.freeze({ hair: 'black', features: 'A notched ear.' }),
    }),
    Object.freeze({ slug: 'frost', name: 'Frost' }),
  ]),
  BareCast: Object.freeze([Object.freeze({ slug: 'lize', name: 'Lize' })]),
  AddedHeight: 'tall',
  BookFailure: 'The book cannot be renewed.',
  Models: Object.freeze({
    director: 'vendor/reset-director',
    composer: 'vendor/reset-composer',
    main: 'vendor/reset-main',
    recurring: 'vendor/reset-recurring',
    scribe: 'vendor/reset-scribe',
  }),
  ApiKey: 'sk-reset-test-key',
  DirectorReply: [
    '<scene changed="no">Old Landing | day 1 | Morning | public</scene>',
    '<situation>Fog lies on the water.</situation>',
    '<input>player_tag</input>',
    '<walkons enter="" leave=""/>',
    '<encounter accepted="no"></encounter>',
    '<pacing>narrator_only</pacing>',
    '<narrator>Describe the ferry.</narrator>',
    '<style>none</style>',
  ].join('\n'),
  SoloDirectorReply: [
    '<scene changed="no">Old Landing | day 1 | Morning | public</scene>',
    '<situation>Fog lies on the water.</situation>',
    '<input>player_tag</input>',
    '<pacing>narrator_only</pacing>',
    '<narrator>Describe the ferry.</narrator>',
    '<style>none</style>',
  ].join('\n'),
  NarratorReply: '<narration>Mist lifts from the planks.</narration>',
  SoloNarratorReply: 'Mist lifts from the planks.',
  ScribeReply: '=== FACTS\n(none)',
  TurnText: 'I look upriver.',
  UnexpectedCall: 'Unexpected model call.',
  StreamMime: 'text/event-stream',
  JsonMime: 'application/json',
  ContentTypeHeader: 'content-type',
  StatusOk: 200,
  FinishStop: 'stop',
  DoneFrame: 'data: [DONE]\n\n',
  FramePrefix: 'data: ',
  FrameTerminator: '\n\n',
  FunctionType: 'function',
  KeptSubject: 'Ferry Guild',
  LaterSubject: 'Night Watch',
  KeptBond: 'Indebted',
  InFlightPrefix: 'A turn operation is already in flight for campaign ',
  InFlightSuffix: '.',
  PlayedSeqs: Object.freeze([1, 2, 3, 4, 5]),
  FreshTurnSeqs: Object.freeze([1, 2, 3]),
});

const tempDirs = [];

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
 * @param {SqliteStore} store
 * @param {string} campaignId
 * @param {{id: string, name: string}} pov
 * @returns {{flashback: {id: string, mode: string}}}
 * @throws {Error}
 */
function startToldFlashback(store, campaignId, pov) {
  return store.startFlashback({
    campaignId,
    mode: FlashbackMode.Told,
    povCharacterId: pov.id,
    povName: pov.name,
    location: ResetSuite.FlashbackLocation,
    castIds: [pov.id],
    initialNpcs: [{ name: ResetSuite.FlashbackWalkOn }],
  }).campaign.sceneState;
}

/**
 * @param {SqliteStore} store
 * @param {string} campaignId
 * @param {string} speakerId
 * @param {{flashback: {id: string, mode: string}}} sceneState
 * @param {Record<string, unknown>} [extra]
 * @returns {void}
 * @throws {Error}
 */
function playFlashbackExchange(store, campaignId, speakerId, sceneState, extra = {}) {
  commitExchange(store, campaignId, speakerId, { ...sceneState }, {
    flashbackId: sceneState.flashback.id,
    flashbackMode: sceneState.flashback.mode,
    encounterNpcsBefore: store.listAllEncounterNpcs(campaignId),
    ...extra,
  });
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
 * @param {Array<{character: {id: string}, proposals: Array<Record<string, unknown>>, summary?: Record<string, unknown>}>} plans
 * @param {{accept?: boolean, readFromSeq?: number}} [options]
 * @returns {void}
 * @throws {Error}
 */
function runBrainRound(store, campaignId, plans, { accept = true, readFromSeq = ResetSuite.ReadFromSeq } = {}) {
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
    if (plan.summary !== undefined) {
      store.saveBrainSummary(row.id, { ...plan.summary });
    }
    store.finishBrainRoundCharacter(row.id, {
      proposals: plan.proposals,
      readFromSeq,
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
  if (accept) {
    for (const proposal of store.listPendingBrainProposals(campaignId).items) {
      store.acceptBrainProposal(campaignId, proposal.id);
    }
  }
}

/**
 * @param {SqliteStore} store
 * @returns {{campaign: object, characters: Array<object>, rowan: object, lize: object, frost: object, openingLocation: string}}
 * @throws {Error}
 */
function buildPlayedCampaign(store) {
  const fen = createFenCampaign(store);
  playFenExchanges(store, fen);
  return fen;
}

/**
 * @param {SqliteStore} store
 * @returns {{fen: object, campaignId: string, newcomer: object, openingTurnId: string}}
 * @throws {Error}
 */
function createMergeCampaign(store) {
  const fen = createFenCampaign(store);
  const campaignId = fen.campaign.id;
  return {
    fen,
    campaignId,
    newcomer: store.createCharacter(campaignId, { ...ResetSuite.Newcomer }),
    openingTurnId: store.listTurns(campaignId).items[ResetSuite.None].id,
  };
}

/**
 * @param {SqliteStore} store
 * @param {{fen: object, campaignId: string, newcomer: {id: string}, openingTurnId: string}} merge
 * @returns {void}
 * @throws {Error}
 */
function commitMergingExchange(store, { fen, campaignId, newcomer, openingTurnId }) {
  const walkOns = store.listAllEncounterNpcs(campaignId);
  commitExchange(store, campaignId, fen.lize.id, { ...readScene(store, campaignId), location: ResetSuite.PlayLocation }, {
    encounterNpcsBefore: walkOns,
    nextEncounterNpcs: walkOns.map((npc) => ({
      ...npc,
      presence: EncounterNpcPresence.Departed,
      active: false,
      leftTurnSeq: ResetSuite.FirstReplySeq,
      mergedIntoCharacterId: newcomer.id,
    })),
    assistantTurn: {
      mode: TurnMode.Normal,
      rawText: ResetSuite.ReplyText,
      witnessIds: [fen.lize.id],
      directorPlan: {
        mergedWalkOns: [{
          handle: walkOns[ResetSuite.None].handle,
          characterId: newcomer.id,
          witnessBeatIds: store.getTurn(campaignId, openingTurnId).beats.map((beat) => beat.id),
        }],
      },
    },
  });
}

/**
 * @param {string} action
 * @param {{entryId?: string, kind?: string, field?: string, text?: string}} fields
 * @returns {Record<string, unknown>}
 */
function buildEntryProposal(action, { entryId = null, kind = null, field = null, text = null }) {
  return { action, entryId, kind, aboutName: null, field, text };
}

/**
 * @param {SqliteStore} store
 * @param {string} campaignId
 * @param {string} characterId
 * @param {string} kind
 * @returns {Array<{id: string, text: string}>}
 * @throws {Error}
 */
function listCurrentOfKind(store, campaignId, characterId, kind) {
  return store.listCardEntries(campaignId, characterId).items.filter((entry) => entry.kind === kind);
}

/**
 * @param {SqliteStore} store
 * @param {string} campaignId
 * @param {string} characterId
 * @param {string} kind
 * @returns {Array<string>}
 * @throws {Error}
 */
function listCurrentTextsOfKind(store, campaignId, characterId, kind) {
  return listCurrentOfKind(store, campaignId, characterId, kind).map((entry) => entry.text);
}

/**
 * @param {SqliteStore} store
 * @param {{campaign: {id: string}, lize: {id: string}}} fen
 * @returns {{id: string, text: string}}
 * @throws {Error}
 */
function replaceWantByRound(store, fen) {
  const campaignId = fen.campaign.id;
  const [want] = listCurrentOfKind(store, campaignId, fen.lize.id, EntryKind.Want);
  runBrainRound(store, campaignId, [
    {
      character: fen.lize,
      proposals: [buildEntryProposal(ProposalAction.Replace, { entryId: want.id, text: ResetSuite.RoundWant })],
    },
  ]);
  return listCurrentOfKind(store, campaignId, fen.lize.id, EntryKind.Want)[ResetSuite.None];
}

/**
 * @param {SqliteStore} store
 * @param {string} campaignId
 * @param {{id: string}} character
 * @param {string} entryId
 * @param {{readFromSeq?: number}} [options]
 * @returns {void}
 * @throws {Error}
 */
function retireByRound(store, campaignId, character, entryId, options = {}) {
  runBrainRound(store, campaignId, [
    { character, proposals: [buildEntryProposal(ProposalAction.Retire, { entryId })] },
  ], options);
}

/**
 * @param {SqliteStore} store
 * @param {{campaign: {id: string}, lize: {id: string}}} fen
 * @param {{readFromSeq?: number}} [secondRoundOptions]
 * @returns {Promise<{id: string}>}
 * @throws {Error}
 */
async function retireTwoStatuses(store, fen, secondRoundOptions = {}) {
  const campaignId = fen.campaign.id;
  const older = store.createCardEntry(campaignId, fen.lize.id, {
    kind: EntryKind.Status,
    text: ResetSuite.FirstStatus,
  });
  retireByRound(store, campaignId, fen.lize, older.id);
  await delay(ResetSuite.EntryPauseMs);
  const newer = store.createCardEntry(campaignId, fen.lize.id, {
    kind: EntryKind.Status,
    text: ResetSuite.SecondStatus,
  });
  await delay(ResetSuite.EntryPauseMs);
  retireByRound(store, campaignId, fen.lize, newer.id, secondRoundOptions);
  return older;
}

/**
 * @param {SqliteStore} store
 * @param {{campaign: {id: string}, lize: {id: string}}} fen
 * @returns {void}
 * @throws {Error}
 */
function reportEditedOpening(store, fen) {
  store.reportChangedTurns(fen.campaign.id, {
    turns: [{ seq: ResetSuite.FirstSeq, witnessIds: [fen.lize.id] }],
    removed: false,
  });
}

/**
 * @param {SqliteStore} store
 * @param {string} campaignId
 * @param {string} turnId
 * @returns {void}
 * @throws {Error}
 */
function addFinding(store, campaignId, turnId) {
  store.insertFindings(campaignId, turnId, [
    { kind: FindingKind.Contradiction, summary: ResetSuite.FindingSummary },
  ]);
}

/**
 * @param {number} resetCount
 * @returns {void}
 * @throws {Error}
 */
function assertEditedWantSurvivesResets(resetCount) {
  const store = new SqliteStore(ResetSuite.MemoryDb);
  try {
    const fen = createFenCampaign(store);
    const campaignId = fen.campaign.id;
    const roundWant = replaceWantByRound(store, fen);
    store.editCardEntry(campaignId, fen.lize.id, roundWant.id, { text: ResetSuite.EditedWant });

    for (let resetIndex = ResetSuite.None; resetIndex < resetCount; resetIndex += 1) {
      store.resetCampaignToTurnOne(campaignId);
    }

    assert.deepEqual(
      listCurrentTextsOfKind(store, campaignId, fen.lize.id, EntryKind.Want),
      [ResetSuite.EditedWant],
    );
  } finally {
    store.close();
  }
}

/**
 * @param {SqliteStore} store
 * @param {{campaign: {id: string}, lize: {id: string}}} fen
 * @returns {void}
 * @throws {Error}
 */
function fillEyesByRound(store, fen) {
  runBrainRound(store, fen.campaign.id, [
    {
      character: fen.lize,
      proposals: [
        buildEntryProposal(ProposalAction.Field, { field: CharacterCard.Field.Eyes, text: ResetSuite.FilledEyes }),
      ],
    },
  ]);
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

/**
 * @param {SqliteStore} store
 * @param {string} campaignId
 * @returns {Array<number>}
 * @throws {Error}
 */
function listSeqs(store, campaignId) {
  return store.listTurns(campaignId).items.map((turn) => turn.seq).toSorted((left, right) => left - right);
}

/**
 * @param {string} text
 * @returns {{started: Promise<void>, release: () => void, answer: () => Promise<string>}}
 */
function holdAnswer(text) {
  const started = Promise.withResolvers();
  const released = Promise.withResolvers();
  return {
    started: started.promise,
    release: released.resolve,
    /**
     * @returns {Promise<string>}
     */
    answer: async () => {
      started.resolve();
      await released.promise;
      return text;
    },
  };
}

/**
 * @param {SqliteStore} store
 * @param {{answers?: ReadonlyArray<string | (() => Promise<string>)>, scribeInterval?: number, scribeService?: object | null}} [options]
 * @returns {{engine: TurnEngine, scribeService: object, calls: Array<{messages: Array<{content: string}>}>}}
 * @throws {Error}
 */
function buildResetEngine(store, { answers = [], scribeInterval = ResetSuite.None, scribeService = null } = {}) {
  store.updateSettings({
    models: { ...ResetSuite.Models },
    publicOdds: ResetSuite.None,
    privateOdds: ResetSuite.None,
    scribeInterval,
    pedantEnabled: false,
  });
  const queue = [...answers];
  const calls = [];
  const client = new OpenRouterClient({
    apiKeyProvider: () => ResetSuite.ApiKey,
    retryOptions: {
      delaysMs: [ResetSuite.None],
      wait: async () => {},
    },
    /**
     * @param {string} requestUrl
     * @param {{body: string}} requestInit
     * @returns {Promise<Response>}
     * @throws {Error}
     */
    fetchImpl: async (requestUrl, requestInit) => {
      const payload = JSON.parse(requestInit.body);
      calls.push(payload);
      const answer = queue.shift();
      if (answer === undefined) {
        throw new Error(ResetSuite.UnexpectedCall);
      }
      const text = typeof answer === ResetSuite.FunctionType ? await answer() : answer;
      if (payload.stream === true) {
        const frames = [
          { choices: [{ delta: { content: text } }] },
          { choices: [{ delta: {}, finish_reason: ResetSuite.FinishStop }] },
        ].map((frame) => `${ResetSuite.FramePrefix}${JSON.stringify(frame)}${ResetSuite.FrameTerminator}`);
        return new Response(`${frames.join(ResetSuite.NoFieldText)}${ResetSuite.DoneFrame}`, {
          status: ResetSuite.StatusOk,
          headers: { [ResetSuite.ContentTypeHeader]: ResetSuite.StreamMime },
        });
      }
      return new Response(
        JSON.stringify({ choices: [{ message: { content: text }, finish_reason: ResetSuite.FinishStop }] }),
        { status: ResetSuite.StatusOk, headers: { [ResetSuite.ContentTypeHeader]: ResetSuite.JsonMime } },
      );
    },
  });
  const usedScribe = scribeService === null ? new ScribeService({ store, client }) : scribeService;
  const engine = new TurnEngine({
    store,
    client,
    scribeService: usedScribe,
    modelCatalog: { contextLength: () => null },
  });
  return { engine, scribeService: usedScribe, calls };
}

/**
 * @param {SqliteStore} store
 * @param {ScribeService} scribeService
 * @param {ReadonlyArray<{slug: string, name: string, card?: Record<string, string>}>} cast
 * @returns {object}
 * @throws {Error}
 */
function createBookCampaign(store, scribeService, cast) {
  const { campaign, characters } = store.createCampaignFromWizard({
    campaignType: CampaignType.Ensemble,
    title: ResetSuite.EnsembleTitle,
    player: { ...ResetSuite.Player },
    cast: cast.map((member) => ({ ...member, card: { ...member.card } })),
    openingMessage: ResetSuite.OpeningMessage,
  });
  store.runTransaction(() => scribeService.openCampaignBook(campaign.id, characters));
  return campaign;
}

/**
 * @param {SqliteStore} store
 * @returns {{campaign: object, player: object}}
 * @throws {Error}
 */
function createSoloCampaign(store) {
  const { campaign, characters } = store.createCampaignFromWizard({
    campaignType: CampaignType.Solo,
    title: ResetSuite.SoloTitle,
    player: { ...ResetSuite.Player },
    openingMessage: ResetSuite.OpeningMessage,
  });
  return { campaign, player: characters[ResetSuite.None] };
}

/**
 * @param {SqliteStore} store
 * @param {ScribeService} scribeService
 * @param {string} campaignId
 * @param {string} name
 * @returns {string}
 * @throws {Error}
 */
function addBookSubject(store, scribeService, campaignId, name) {
  const { log, state, lastTurnSeq, dirty } = scribeService.loadState(campaignId);
  const { subjectId } = ScribeLogCore.syncCharacterSubject(log, state, {
    name,
    kind: ScribeCategory.SubjectKinds.Group,
  });
  store.saveScribeBook(campaignId, { bookJson: JSON.stringify(log), lastTurnSeq, dirty });
  return subjectId;
}

/**
 * @param {ScribeService} scribeService
 * @param {string} campaignId
 * @returns {Array<{label: string, category: string, text: string, hidden: boolean}>}
 * @throws {Error}
 */
function listBookFacts(scribeService, campaignId) {
  const { state } = scribeService.loadState(campaignId);
  const labels = new Map(state.subjects.map((subject) => [subject.id, subject.label]));
  return state.facts
    .filter((fact) => fact.status === ScribeReplay.Status.InForce)
    .map((fact) => ({
      label: labels.get(fact.subject),
      category: fact.category,
      text: fact.text,
      hidden: fact.hidden,
    }))
    .toSorted((left, right) => JSON.stringify(left).localeCompare(JSON.stringify(right)));
}

/**
 * @param {ScribeService} scribeService
 * @param {string} campaignId
 * @returns {Array<string | null>}
 * @throws {Error}
 */
function listSubjectIds(scribeService, campaignId) {
  return scribeService.listAllCharacters(campaignId).map((character) => character.scribeSubjectId);
}

/**
 * @param {SqliteStore} store
 * @param {string} campaignId
 * @returns {void}
 * @throws {Error}
 * @throws {assert.AssertionError}
 */
function assertBookUnread(store, campaignId) {
  const book = store.getScribeBook(campaignId);
  assert.equal(book.lastTurnSeq, ResetSuite.None);
  assert.equal(book.dirty, false);
}

/**
 * @param {TurnEngine} engine
 * @param {SqliteStore} store
 * @param {string} campaignId
 * @param {string} message
 * @returns {void}
 * @throws {Error}
 */
function assertResetRefused(engine, store, campaignId, message) {
  const seqsBefore = listSeqs(store, campaignId);
  assert.throws(() => engine.resetCampaignToTurnOne({ campaignId }), new ConflictError(message));
  assert.deepEqual(listSeqs(store, campaignId), seqsBefore);
}

describe('TurnEngine resetCampaignToTurnOne', () => {
  it('renews the book the way a new campaign gets one', () => {
    const store = new SqliteStore(ResetSuite.MemoryDb);
    try {
      const { engine, scribeService } = buildResetEngine(store);
      const campaign = createBookCampaign(store, scribeService, ResetSuite.BookCast);
      const lizeSlug = ResetSuite.Lize.slug;
      const lize = scribeService.listAllCharacters(campaign.id).find((character) => character.slug === lizeSlug);
      const filedCard = scribeService.fileCardAppearance({
        campaignId: campaign.id,
        subjectId: lize.scribeSubjectId,
        before: lize.card,
        after: CharacterCard.fromObject({ ...lize.card.toObject(), height: ResetSuite.AddedHeight }),
      });
      store.setCardFiledFactIds(campaign.id, lize.id, filedCard.filedFactIds);
      const oldFiledIds = Object.values(filedCard.filedFactIds);
      assert.notEqual(oldFiledIds.length, ResetSuite.None);
      assert.equal(listBookFacts(scribeService, campaign.id).some((fact) => fact.text === ResetSuite.AddedHeight), true);

      engine.resetCampaignToTurnOne({ campaignId: campaign.id });

      const fresh = createBookCampaign(store, scribeService, ResetSuite.BookCast);
      const renewedFacts = listBookFacts(scribeService, campaign.id);
      assert.deepEqual(renewedFacts, listBookFacts(scribeService, fresh.id));
      assert.equal(renewedFacts.some((fact) => fact.text === ResetSuite.AddedHeight), false);
      const characters = scribeService.listAllCharacters(campaign.id);
      assert.equal(characters.every((character) => character.scribeSubjectId !== null), true);
      const filedIds = Object.values(characters.find((character) => character.slug === lizeSlug).card.filedFactIds);
      const bookIds = new Set(scribeService.loadState(campaign.id).state.facts.map((fact) => fact.id));
      assert.notEqual(filedIds.length, ResetSuite.None);
      assert.equal(filedIds.every((factId) => bookIds.has(factId)), true);
      assert.equal(oldFiledIds.some((factId) => filedIds.includes(factId)), false);
      assertBookUnread(store, campaign.id);
    } finally {
      store.close();
    }
  });

  it('empties the book without renumbering it', () => {
    const store = new SqliteStore(ResetSuite.MemoryDb);
    try {
      const { engine, scribeService } = buildResetEngine(store);
      const campaign = createBookCampaign(store, scribeService, ResetSuite.BareCast);
      scribeService.ensureCharacterSubjects(
        campaign.id,
        scribeService.listAllCharacters(campaign.id).map((character) => character.id),
      );
      const notedIds = listSubjectIds(scribeService, campaign.id);
      const notedNextSubject = scribeService.loadState(campaign.id).log.nextSubject;

      engine.resetCampaignToTurnOne({ campaignId: campaign.id });

      const book = store.getScribeBook(campaign.id);
      assert.notEqual(book, null);
      const log = JSON.parse(book.bookJson);
      const newIds = listSubjectIds(scribeService, campaign.id);
      const operations = log.entries.flatMap((entry) => entry.operations);
      assert.equal(operations.every((operation) => operation.type === ScribeAnswer.Type.Subject), true);
      assert.deepEqual(operations.map((operation) => operation.subject).toSorted(), newIds.toSorted());
      assert.equal(log.nextSubject >= notedNextSubject, true);
      assert.equal(newIds.every((subjectId) => subjectId !== null && !notedIds.includes(subjectId)), true);
      assertBookUnread(store, campaign.id);
    } finally {
      store.close();
    }
  });

  it('a kept world-state row is not taken over by a new subject', () => {
    const store = new SqliteStore(ResetSuite.MemoryDb);
    try {
      const { engine, scribeService } = buildResetEngine(store);
      const campaign = createBookCampaign(store, scribeService, ResetSuite.BookCast);
      const frost = scribeService.listAllCharacters(campaign.id)
        .find((character) => character.slug === ResetSuite.Frost.slug);
      const keptId = addBookSubject(store, scribeService, campaign.id, ResetSuite.KeptSubject);
      store.worldState.upsertRelationship(campaign.id, {
        fromKind: EntityRefKind.Character,
        fromRef: frost.id,
        fromLabel: frost.name,
        toKind: EntityRefKind.Subject,
        toRef: keptId,
        toLabel: ResetSuite.KeptSubject,
        bond: ResetSuite.KeptBond,
      });

      engine.resetCampaignToTurnOne({ campaignId: campaign.id });
      const laterId = addBookSubject(store, scribeService, campaign.id, ResetSuite.LaterSubject);

      assert.notEqual(laterId, keptId);
      assert.deepEqual(
        store.worldState.listRelationships(campaign.id).relationships.map(
          (relationship) => [relationship.toRef, relationship.toLabel, relationship.bond],
        ),
        [[keptId, ResetSuite.KeptSubject, ResetSuite.KeptBond]],
      );
    } finally {
      store.close();
    }
  });

  it('leaves a Solo campaign without a book', () => {
    const store = new SqliteStore(ResetSuite.MemoryDb);
    try {
      const { engine } = buildResetEngine(store);
      const { campaign, player } = createSoloCampaign(store);
      store.updateCharacter(campaign.id, player.id, { card: { ...ResetSuite.Lize.card } });

      engine.resetCampaignToTurnOne({ campaignId: campaign.id });

      assert.equal(store.getScribeBook(campaign.id), null);
    } finally {
      store.close();
    }
  });

  it('rolls everything back when the book cannot be renewed', () => {
    const store = new SqliteStore(ResetSuite.MemoryDb);
    try {
      const realScribe = new ScribeService({ store });
      const { engine } = buildResetEngine(store, {
        scribeService: {
          loadState: realScribe.loadState.bind(realScribe),
          updateMemory: realScribe.updateMemory.bind(realScribe),
          /**
           * @returns {void}
           * @throws {Error}
           */
          renewCampaignBook: () => {
            throw new Error(ResetSuite.BookFailure);
          },
        },
      });
      const fen = buildPlayedCampaign(store);
      const campaignId = fen.campaign.id;

      assert.throws(() => engine.resetCampaignToTurnOne({ campaignId }), { message: ResetSuite.BookFailure });

      assert.deepEqual(listSeqs(store, campaignId), ResetSuite.PlayedSeqs);
      assert.equal(store.listCampaignHooks(campaignId)[ResetSuite.None].status, HookStatus.Active);
    } finally {
      store.close();
    }
  });

  it('refuses while a turn is in flight', async () => {
    const store = new SqliteStore(ResetSuite.MemoryDb);
    try {
      const held = holdAnswer(ResetSuite.DirectorReply);
      const { engine } = buildResetEngine(store, { answers: [held.answer, ResetSuite.NarratorReply] });
      const campaignId = createFenCampaign(store).campaign.id;
      const turn = engine.runTurn({ campaignId, text: ResetSuite.TurnText });
      await held.started;

      assertResetRefused(
        engine,
        store,
        campaignId,
        `${ResetSuite.InFlightPrefix}${campaignId}${ResetSuite.InFlightSuffix}`,
      );

      held.release();
      await turn;
    } finally {
      store.close();
    }
  });

  it('refuses while the after-turn job runs', async () => {
    const store = new SqliteStore(ResetSuite.MemoryDb);
    try {
      const held = holdAnswer(ResetSuite.ScribeReply);
      const { engine } = buildResetEngine(store, {
        answers: [ResetSuite.DirectorReply, ResetSuite.NarratorReply, held.answer],
        scribeInterval: ResetSuite.FirstSeq,
      });
      const campaignId = createFenCampaign(store).campaign.id;
      await engine.runTurn({ campaignId, text: ResetSuite.TurnText });
      await held.started;

      assertResetRefused(engine, store, campaignId, TurnEngine.Settings.BookkeepingConflictMessage);

      held.release();
      await engine.awaitBookkeeping(campaignId);
    } finally {
      store.close();
    }
  });

  it('refuses while a brain round runs', () => {
    const store = new SqliteStore(ResetSuite.MemoryDb);
    try {
      const { engine } = buildResetEngine(store);
      const fen = buildPlayedCampaign(store);
      const campaignId = fen.campaign.id;
      store.createBrainRound(campaignId, {
        model: ResetSuite.BrainModel,
        toSeq: ResetSuite.ReadSeq,
        characters: [{ characterId: fen.lize.id, fromSeq: ResetSuite.ReadFromSeq, draft: false }],
      });

      assertResetRefused(engine, store, campaignId, TurnEngine.Settings.ResetBrainRunningMessage);
    } finally {
      store.close();
    }
  });

  it('rejects unknown options', () => {
    const store = new SqliteStore(ResetSuite.MemoryDb);
    try {
      const { engine } = buildResetEngine(store);
      const campaignId = createFenCampaign(store).campaign.id;

      assert.throws(() => engine.resetCampaignToTurnOne({ campaignId, force: true }), TypeError);
    } finally {
      store.close();
    }
  });

  it('plays a turn after a reset', async () => {
    const store = new SqliteStore(ResetSuite.MemoryDb);
    try {
      const { engine, calls } = buildResetEngine(store, {
        answers: [
          ResetSuite.DirectorReply,
          ResetSuite.NarratorReply,
          ResetSuite.SoloDirectorReply,
          ResetSuite.SoloNarratorReply,
        ],
      });
      const fen = createFenCampaign(store);
      const solo = createSoloCampaign(store);
      const plays = [
        { campaignId: fen.campaign.id, speakerId: fen.rowan.id },
        { campaignId: solo.campaign.id, speakerId: solo.player.id },
      ];
      for (const { campaignId, speakerId } of plays) {
        commitExchange(store, campaignId, speakerId, { ...readScene(store, campaignId) });
        engine.resetCampaignToTurnOne({ campaignId });
        const directorCall = calls.length;

        await engine.runTurn({ campaignId, text: ResetSuite.TurnText });

        assert.deepEqual(listSeqs(store, campaignId), ResetSuite.FreshTurnSeqs);
        const directorRequest = JSON.stringify(calls[directorCall].messages);
        assert.equal(directorRequest.includes(ResetSuite.TurnText), true);
        assert.equal(directorRequest.includes(ResetSuite.UserText), false);
        assert.equal(directorRequest.includes(ResetSuite.ReplyText), false);
      }
    } finally {
      store.close();
    }
  });
});

describe('SqliteStore resetCampaignToTurnOne', () => {
  after(() => {
    for (const tempDir of tempDirs) {
      fs.rmSync(tempDir, { recursive: true, force: true });
    }
  });

  it('keeps the opening turn and removes the rest', () => {
    const store = new SqliteStore(ResetSuite.MemoryDb);
    try {
      const fen = createFenCampaign(store);
      const campaignId = fen.campaign.id;
      const openingTurnId = store.listTurns(campaignId).items[ResetSuite.None].id;
      addSceneImage(store, campaignId, { turnId: openingTurnId });
      const { first } = playFenExchanges(store, fen);
      store.setCampaignWorldStateLastTurnSeq(campaignId, ResetSuite.ReadSeq);
      addFinding(store, campaignId, first.assistantTurn.id);
      addFinding(store, campaignId, openingTurnId);
      addSceneImage(store, campaignId, { turnId: first.assistantTurn.id });

      const result = store.resetCampaignToTurnOne(campaignId);

      assert.deepEqual(result, {
        removedTurnCount: ResetSuite.RemovedPlayed,
        keptOpening: true,
        rewrittenRelationshipCharacters: ResetSuite.NoNames,
      });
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

      assert.deepEqual(result, {
        removedTurnCount: ResetSuite.RemovedPair,
        keptOpening: false,
        rewrittenRelationshipCharacters: ResetSuite.NoNames,
      });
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
      assert.deepEqual(store.resetCampaignToTurnOne(restorable.id), {
        removedTurnCount: ResetSuite.RemovedPair,
        keptOpening: true,
        rewrittenRelationshipCharacters: ResetSuite.NoNames,
      });
      assert.equal(readScene(store, restorable.id).location, ResetSuite.ImportLocation);

      const stuck = store.createCampaign({ title: ResetSuite.SoloTitle });
      const imported = store.importTurns(stuck.id, [
        buildImportTurn(TurnRole.Assistant),
        buildImportTurn(TurnRole.User),
      ]);
      store.createCampaignHook(stuck.id, { text: ResetSuite.LaterHookText, status: HookStatus.Active });
      addFinding(store, stuck.id, imported[ResetSuite.SecondIndex].id);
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

  it('a reset takes a merged witness off the kept opening', () => {
    const store = new SqliteStore(ResetSuite.MemoryDb);
    try {
      const merge = createMergeCampaign(store);
      const { campaignId, newcomer, openingTurnId } = merge;

      /**
       * @returns {{beatWitnesses: Array<Array<string>>, walkOns: Array<object>, sceneState: object}}
       * @throws {Error}
       */
      const readKeptState = () => ({
        beatWitnesses: store.getTurn(campaignId, openingTurnId).beats.map((beat) => beat.witnessIds),
        walkOns: store.listAllEncounterNpcs(campaignId).map((npc) => ({ ...npc, updatedAt: null })),
        sceneState: readScene(store, campaignId),
      });

      const before = readKeptState();
      commitMergingExchange(store, merge);
      assert.ok(readKeptState().beatWitnesses[ResetSuite.None].includes(newcomer.id));

      store.resetCampaignToTurnOne(campaignId);

      assert.deepEqual(readKeptState(), before);
    } finally {
      store.close();
    }
  });

  it('a reset after a merge leaves a kept relationship unflagged', async () => {
    const store = new SqliteStore(ResetSuite.MemoryDb);
    try {
      const merge = createMergeCampaign(store);
      const { fen, campaignId, newcomer } = merge;
      store.worldState.upsertRelationship(
        campaignId,
        buildPair(newcomer, fen.frost, { bond: ResetSuite.AuthoredBond }),
      );

      /**
       * @returns {Array<Array<string | boolean>>}
       * @throws {Error}
       */
      const readRelationships = () => store.worldState.listRelationships(campaignId).relationships.map(
        (relationship) => [relationship.bond, relationship.needsReview],
      );

      await delay(ResetSuite.PlayPauseMs);
      commitExchange(store, campaignId, fen.lize.id, { ...readScene(store, campaignId) }, {
        hooksBefore: store.listCampaignHooks(campaignId),
      });
      runBrainRound(store, campaignId, [
        { character: newcomer, proposals: [buildRootProposal(fen.frost, ResetSuite.RewrittenBond)] },
      ]);
      commitMergingExchange(store, merge);
      assert.deepEqual(readRelationships(), [[ResetSuite.RewrittenBond, true]]);

      store.resetCampaignToTurnOne(campaignId);

      assert.deepEqual(readRelationships(), [[ResetSuite.RewrittenBond, false]]);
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
      store.worldState.upsertRelationship(
        campaignId,
        buildPair(frost, lize, { bond: ResetSuite.AuthoredBond, needsReview: true }),
      );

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

      const result = store.resetCampaignToTurnOne(campaignId);

      assert.deepEqual(result.rewrittenRelationshipCharacters, [ResetSuite.Lize.name]);
      assert.deepEqual(
        store.worldState.listItems(campaignId).items.map((item) => item.name),
        [ResetSuite.AuthoredItem],
      );
      const { relationships } = store.worldState.listRelationships(campaignId);
      assert.equal(relationships[ResetSuite.None].roundCharacterId, null);
      assert.deepEqual(
        relationships.map((relationship) => [
          relationship.fromRef,
          relationship.toRef,
          relationship.bond,
          relationship.needsReview,
        ]),
        [
          [lize.id, frost.id, ResetSuite.RewrittenBond, false],
          [frost.id, lize.id, ResetSuite.AuthoredBond, false],
        ],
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
      const sceneState = startToldFlashback(store, campaignId, fen.frost);
      playFlashbackExchange(store, campaignId, fen.frost.id, sceneState, {
        hooksBefore: store.listCampaignHooks(campaignId),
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
      const sceneState = startToldFlashback(store, campaign.id, frost);
      playFlashbackExchange(store, campaign.id, frost.id, sceneState);

      store.resetCampaignToTurnOne(campaign.id);

      assert.deepEqual(listWalkOnNames(store, campaign.id), [ResetSuite.TollKeeper]);
      assert.equal(readScene(store, campaign.id).flashback, null);
    } finally {
      store.close();
    }
  });

  it('unwinds an open flashback when no removed turn carries a walk-on snapshot', () => {
    const store = new SqliteStore(ResetSuite.MemoryDb);
    try {
      const campaign = store.createCampaign({ title: ResetSuite.PlainTitle });
      const frost = store.createCharacter(campaign.id, { ...ResetSuite.Frost });
      const sceneBefore = { ...campaign.sceneState, location: ResetSuite.ImportLocation };
      store.importTurns(campaign.id, [
        buildImportTurn(TurnRole.Assistant, { sceneStateAfter: campaign.sceneState }),
        buildImportTurn(TurnRole.User, { sceneStateBefore: sceneBefore }),
        buildImportTurn(TurnRole.Assistant, { sceneStateAfter: campaign.sceneState }),
      ]);
      store.createEncounterNpc(campaign.id, { name: ResetSuite.TollKeeper });
      startToldFlashback(store, campaign.id, frost);

      store.resetCampaignToTurnOne(campaign.id);

      assert.equal(readScene(store, campaign.id).flashback, null);
      assert.equal(readScene(store, campaign.id).location, ResetSuite.ImportLocation);
      assert.deepEqual(listWalkOnNames(store, campaign.id), [ResetSuite.TollKeeper]);
      assert.deepEqual(store.listTurns(campaign.id).items.map((turn) => turn.seq), [ResetSuite.FirstSeq]);
    } finally {
      store.close();
    }
  });

  it('unwinds an open flashback when there is nothing to remove', () => {
    const store = new SqliteStore(ResetSuite.MemoryDb);
    try {
      const fen = createFenCampaign(store);
      const campaignId = fen.campaign.id;
      startToldFlashback(store, campaignId, fen.frost);

      assert.deepEqual(store.resetCampaignToTurnOne(campaignId), ResetSuite.ResultNothing);
      const sceneAfter = readScene(store, campaignId);
      assert.equal(sceneAfter.flashback, null);
      assert.equal(sceneAfter.location, fen.openingLocation);
      assert.deepEqual(listWalkOnNames(store, campaignId), [ResetSuite.TollKeeper]);

      assert.deepEqual(store.resetCampaignToTurnOne(campaignId), ResetSuite.ResultNothing);
      assert.deepEqual(readScene(store, campaignId), sceneAfter);
      assert.deepEqual(listWalkOnNames(store, campaignId), [ResetSuite.TollKeeper]);
    } finally {
      store.close();
    }
  });

  it('resets a Solo campaign', () => {
    const store = new SqliteStore(ResetSuite.MemoryDb);
    try {
      const { campaign } = createSoloCampaign(store);
      commitExchange(store, campaign.id, campaign.playerCharacterId, { ...readScene(store, campaign.id) });

      const result = store.resetCampaignToTurnOne(campaign.id);

      assert.deepEqual(result, {
        removedTurnCount: ResetSuite.RemovedPair,
        keptOpening: true,
        rewrittenRelationshipCharacters: ResetSuite.NoNames,
      });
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

  it('puts the operator\'s card entries back', () => {
    const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), ResetSuite.TempPrefix));
    tempDirs.push(tempDir);
    const dbPath = path.join(tempDir, ResetSuite.DbName);
    const store = new SqliteStore(dbPath);
    try {
      const fen = buildPlayedCampaign(store);
      const campaignId = fen.campaign.id;
      const lizeId = fen.lize.id;
      const [want] = listCurrentOfKind(store, campaignId, lizeId, EntryKind.Want);
      const [trait] = listCurrentOfKind(store, campaignId, lizeId, EntryKind.Trait);
      runBrainRound(store, campaignId, [
        {
          character: fen.lize,
          proposals: [
            buildEntryProposal(ProposalAction.Replace, { entryId: want.id, text: ResetSuite.RoundWant }),
            buildEntryProposal(ProposalAction.Retire, { entryId: trait.id }),
            buildEntryProposal(ProposalAction.Add, { kind: EntryKind.Belief, text: ResetSuite.RoundBelief }),
          ],
        },
      ]);
      const [roundWant] = listCurrentOfKind(store, campaignId, lizeId, EntryKind.Want);
      runBrainRound(store, campaignId, [
        {
          character: fen.lize,
          proposals: [
            buildEntryProposal(ProposalAction.Replace, { entryId: roundWant.id, text: ResetSuite.SecondRoundWant }),
          ],
        },
      ]);

      store.resetCampaignToTurnOne(campaignId);

      assert.deepEqual(
        store.listCardEntries(campaignId, lizeId).items.map((entry) => entry.text),
        [ResetSuite.Want, ResetSuite.Trait],
      );
      assert.equal(store.listCardEntries(campaignId, lizeId, { state: EntryState.Retired }).total, ResetSuite.None);
      const rawDb = new DatabaseSync(dbPath, { readOnly: true });
      try {
        const history = rawDb.prepare(ResetSuite.CountHistorySql)
          .get(lizeId, EntryState.Replaced, EntryAuthor.Round);
        assert.equal(Number(history.total), ResetSuite.None);
      } finally {
        rawDb.close();
      }
    } finally {
      store.close();
    }
  });

  it('empties a card field the brain filled', () => {
    const store = new SqliteStore(ResetSuite.MemoryDb);
    try {
      const fen = createFenCampaign(store);
      const campaignId = fen.campaign.id;
      fillEyesByRound(store, fen);
      assert.equal(store.getCharacter(campaignId, fen.lize.id).card.eyes, ResetSuite.FilledEyes);

      store.resetCampaignToTurnOne(campaignId);

      const { card } = store.getCharacter(campaignId, fen.lize.id);
      assert.equal(card.eyes, ResetSuite.NoFieldText);
      assert.equal(card.hair, ResetSuite.Lize.card.hair);
    } finally {
      store.close();
    }
  });

  it('keeps the operator\'s edit of a field the brain filled', () => {
    const store = new SqliteStore(ResetSuite.MemoryDb);
    try {
      const fen = createFenCampaign(store);
      const campaignId = fen.campaign.id;
      fillEyesByRound(store, fen);
      store.updateCharacter(campaignId, fen.lize.id, { card: { eyes: ResetSuite.OperatorEyes } });

      store.resetCampaignToTurnOne(campaignId);

      assert.equal(store.getCharacter(campaignId, fen.lize.id).card.eyes, ResetSuite.OperatorEyes);
    } finally {
      store.close();
    }
  });

  it('an operator\'s later edit wins over the entry a round replaced', () => {
    assertEditedWantSurvivesResets(ResetSuite.OneReset);
  });

  it('a second reset does not bring back a superseded entry', () => {
    assertEditedWantSurvivesResets(ResetSuite.TwoResets);
  });

  it('one status stays current', async () => {
    const store = new SqliteStore(ResetSuite.MemoryDb);
    try {
      const fen = createFenCampaign(store);
      const campaignId = fen.campaign.id;
      await retireTwoStatuses(store, fen);

      store.resetCampaignToTurnOne(campaignId);

      assert.deepEqual(
        listCurrentTextsOfKind(store, campaignId, fen.lize.id, EntryKind.Status),
        [ResetSuite.SecondStatus],
      );
    } finally {
      store.close();
    }
  });

  it('a kept retirement does not outrank a later one', async () => {
    const store = new SqliteStore(ResetSuite.MemoryDb);
    try {
      const fen = createFenCampaign(store);
      const campaignId = fen.campaign.id;
      const older = await retireTwoStatuses(store, fen, { readFromSeq: ResetSuite.LaterReadFromSeq });
      await delay(ResetSuite.EntryPauseMs);
      reportEditedOpening(store, fen);
      const kept = store.keepCardEntry(campaignId, fen.lize.id, older.id);
      const retired = store.listCardEntries(campaignId, fen.lize.id, { state: EntryState.Retired }).items;
      const newer = retired.find((entry) => entry.text === ResetSuite.SecondStatus);
      assert.ok(kept.updatedAt > newer.updatedAt);

      store.resetCampaignToTurnOne(campaignId);

      assert.deepEqual(
        listCurrentTextsOfKind(store, campaignId, fen.lize.id, EntryKind.Status),
        [ResetSuite.SecondStatus],
      );
    } finally {
      store.close();
    }
  });

  it('clears the review flag of an entry it restores', () => {
    const store = new SqliteStore(ResetSuite.MemoryDb);
    try {
      const fen = createFenCampaign(store);
      const campaignId = fen.campaign.id;
      const [trait] = listCurrentOfKind(store, campaignId, fen.lize.id, EntryKind.Trait);
      retireByRound(store, campaignId, fen.lize, trait.id);
      reportEditedOpening(store, fen);
      const [flagged] = store.listCardEntries(campaignId, fen.lize.id, { state: EntryState.Retired }).items;
      assert.equal(flagged.needsReview, true);

      store.resetCampaignToTurnOne(campaignId);

      const [restored] = listCurrentOfKind(store, campaignId, fen.lize.id, EntryKind.Trait);
      assert.equal(restored.id, trait.id);
      assert.equal(restored.needsReview, false);
    } finally {
      store.close();
    }
  });

  it('an entry the operator retired by hand is not undone', () => {
    const store = new SqliteStore(ResetSuite.MemoryDb);
    try {
      const fen = createFenCampaign(store);
      const campaignId = fen.campaign.id;
      const roundWant = replaceWantByRound(store, fen);
      store.retireCardEntry(campaignId, fen.lize.id, roundWant.id);

      store.resetCampaignToTurnOne(campaignId);

      assert.deepEqual(listCurrentTextsOfKind(store, campaignId, fen.lize.id, EntryKind.Want), []);
    } finally {
      store.close();
    }
  });

  it('clears the brain', () => {
    const store = new SqliteStore(ResetSuite.MemoryDb);
    try {
      const fen = buildPlayedCampaign(store);
      const campaignId = fen.campaign.id;
      runBrainRound(store, campaignId, [
        {
          character: fen.lize,
          proposals: [
            buildEntryProposal(ProposalAction.Add, { kind: EntryKind.Belief, text: ResetSuite.RoundBelief }),
          ],
          summary: {
            fromSeq: ResetSuite.ReadFromSeq,
            toSeq: ResetSuite.ReadSeq,
            turnCount: ResetSuite.ReadTurns,
            text: ResetSuite.SummaryText,
          },
        },
      ], { accept: false });
      store.createBrainRound(campaignId, {
        model: ResetSuite.BrainModel,
        toSeq: ResetSuite.ReadSeq,
        characters: [{ characterId: fen.lize.id, fromSeq: ResetSuite.ReadFromSeq, draft: false }],
      });
      assert.equal(store.getBrainReadSeq(fen.lize.id), ResetSuite.ReadSeq);

      store.resetCampaignToTurnOne(campaignId);

      assert.equal(store.getLastBrainRound(campaignId), null);
      assert.equal(store.listPendingBrainProposals(campaignId).total, ResetSuite.None);
      assert.equal(store.listBrainSummaries(campaignId, fen.lize.id).total, ResetSuite.None);
      assert.equal(store.getBrainReadSeq(fen.lize.id), ResetSuite.None);
      assert.equal(store.getRunningBrainRound(campaignId), null);
    } finally {
      store.close();
    }
  });

  it('restores Turn 1 placeType and ambience deck fields on reset', () => {
    const suite = Object.freeze({
      OpeningPlace: 'Office',
      LaterPlace: 'Transit',
      OpeningDealt: Object.freeze(['keyboards clacking', 'espresso hissing']),
      OpeningDeck: Object.freeze(['copier humming', 'desk phone ringing']),
      OpeningLastTurn: Object.freeze(['keyboards clacking']),
      LaterDealt: Object.freeze(['doors hissing shut']),
      LaterDeck: Object.freeze(['turnstiles clicking']),
      LaterLastTurn: Object.freeze(['doors hissing shut']),
    });
    const store = new SqliteStore(ResetSuite.MemoryDb);
    try {
      const fen = createFenCampaign(store);
      const campaignId = fen.campaign.id;
      const openingScene = {
        ...readScene(store, campaignId),
        placeType: suite.OpeningPlace,
        dealtStreetLife: [...suite.OpeningDealt],
        ambienceDeck: [...suite.OpeningDeck],
        lastTurnAmbience: [...suite.OpeningLastTurn],
      };
      store.updateCampaign(campaignId, { sceneState: openingScene });
      commitExchange(store, campaignId, fen.lize.id, {
        ...openingScene,
        sceneNumber: ResetSuite.SecondScene,
        location: ResetSuite.SecondLocation,
        placeType: suite.LaterPlace,
        dealtStreetLife: [...suite.LaterDealt],
        ambienceDeck: [...suite.LaterDeck],
        lastTurnAmbience: [...suite.LaterLastTurn],
      });
      assert.equal(readScene(store, campaignId).placeType, suite.LaterPlace);

      store.resetCampaignToTurnOne(campaignId);

      const restoredScene = readScene(store, campaignId);
      assert.equal(restoredScene.placeType, suite.OpeningPlace);
      assert.deepEqual(restoredScene.dealtStreetLife, [...suite.OpeningDealt]);
      assert.deepEqual(restoredScene.ambienceDeck, [...suite.OpeningDeck]);
      assert.deepEqual(restoredScene.lastTurnAmbience, [...suite.OpeningLastTurn]);
    } finally {
      store.close();
    }
  });
});
