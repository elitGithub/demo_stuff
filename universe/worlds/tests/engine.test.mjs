import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { describe, it } from 'node:test';
import { BrainRoundAnswer } from '../src/brain/BrainRoundAnswer.mjs';
import { BrainRoundEvent } from '../src/brain/BrainRoundEvent.mjs';
import { BrainRoundRequest } from '../src/brain/BrainRoundRequest.mjs';
import { BrainRoundService } from '../src/brain/BrainRoundService.mjs';
import { BrainStretches } from '../src/brain/BrainStretches.mjs';
import { BrainSummaryRequest } from '../src/brain/BrainSummaryRequest.mjs';
import { ArgumentCheck } from '../src/engine/ArgumentCheck.mjs';
import { CampaignLines } from '../src/engine/CampaignLines.mjs';
import { CharacterBrain } from '../src/engine/CharacterBrain.mjs';
import { Director } from '../src/engine/Director.mjs';
import { EncounterRoller } from '../src/engine/EncounterRoller.mjs';
import { PlayerBeatKind } from '../src/engine/enums/PlayerBeatKind.mjs';
import { GlossaryMatcher } from '../src/engine/GlossaryMatcher.mjs';
import { HistoryMessages } from '../src/engine/HistoryMessages.mjs';
import { HistoryWindow } from '../src/engine/HistoryWindow.mjs';
import { Narrator } from '../src/engine/Narrator.mjs';
import { NarratorBeatSplitter } from '../src/engine/NarratorBeatSplitter.mjs';
import { PlayerMessageReader } from '../src/engine/PlayerMessageReader.mjs';
import { PlayerOverrules } from '../src/engine/PlayerOverrules.mjs';
import { ReplyStream } from '../src/engine/ReplyStream.mjs';
import { ReplyStreamSplitter } from '../src/engine/ReplyStreamSplitter.mjs';
import { RequestBudget } from '../src/engine/RequestBudget.mjs';
import { RuleLines } from '../src/engine/RuleLines.mjs';
import { SceneWants } from '../src/engine/SceneWants.mjs';
import { SpeakerLabel } from '../src/engine/SpeakerLabel.mjs';
import { StorySlice } from '../src/engine/StorySlice.mjs';
import { TagBlock } from '../src/engine/TagBlock.mjs';
import { TagReader } from '../src/engine/TagReader.mjs';
import { ToneBlock } from '../src/engine/ToneBlock.mjs';
import { TurnEngine } from '../src/engine/TurnEngine.mjs';
import { WitnessFilter } from '../src/engine/WitnessFilter.mjs';
import { OpenRouterClient } from '../src/openrouter/OpenRouterClient.mjs';
import { PedantService } from '../src/scribe/PedantService.mjs';
import { ScribeAnswer } from '../src/scribe/ScribeAnswer.mjs';
import { ScribeCategory } from '../src/scribe/ScribeCategory.mjs';
import { ScribeIntakeAdapter } from '../src/scribe/ScribeIntakeAdapter.mjs';
import { ScribeKnowledge } from '../src/scribe/ScribeKnowledge.mjs';
import { ScribeLogCore } from '../src/scribe/ScribeLogCore.mjs';
import { ScribeReplay } from '../src/scribe/ScribeReplay.mjs';
import { ScribeService } from '../src/scribe/ScribeService.mjs';
import { AbortError } from '../src/store/AbortError.mjs';
import { CampaignRule } from '../src/store/CampaignRule.mjs';
import { CharacterCard } from '../src/store/CharacterCard.mjs';
import { ConflictError } from '../src/store/ConflictError.mjs';
import { EncounterConfig } from '../src/store/EncounterConfig.mjs';
import { AvatarToken } from '../src/store/enums/AvatarToken.mjs';
import { CampaignType } from '../src/store/enums/CampaignType.mjs';
import { CharacterTier } from '../src/store/enums/CharacterTier.mjs';
import { EntryAuthor } from '../src/store/enums/EntryAuthor.mjs';
import { EntryKind } from '../src/store/enums/EntryKind.mjs';
import { EntryState } from '../src/store/enums/EntryState.mjs';
import { FindingKind } from '../src/store/enums/FindingKind.mjs';
import { ProposalAction } from '../src/store/enums/ProposalAction.mjs';
import { ReasoningEffort } from '../src/store/enums/ReasoningEffort.mjs';
import { RoundCharacterState } from '../src/store/enums/RoundCharacterState.mjs';
import { RoundState } from '../src/store/enums/RoundState.mjs';
import { RuleStage } from '../src/store/enums/RuleStage.mjs';
import { SceneStyle } from '../src/store/enums/SceneStyle.mjs';
import { SceneType } from '../src/store/enums/SceneType.mjs';
import { SpeakerType } from '../src/store/enums/SpeakerType.mjs';
import { SpendStage } from '../src/store/enums/SpendStage.mjs';
import { TimeCause } from '../src/store/enums/TimeCause.mjs';
import { TimeOfDay } from '../src/store/enums/TimeOfDay.mjs';
import { TurnMode } from '../src/store/enums/TurnMode.mjs';
import { TurnRole } from '../src/store/enums/TurnRole.mjs';
import { SqliteStore } from '../src/store/SqliteStore.mjs';
import { createFakeModelCatalog } from './support/createFakeModelCatalog.mjs';
import { AuthorityLine } from './support/AuthorityLine.mjs';
import { CampaignRuleText } from './support/CampaignRuleText.mjs';
import { ClockPromptText } from './support/ClockPromptText.mjs';
import { HistoryMessageText } from './support/HistoryMessageText.mjs';
import { NarratorMessageShape } from './support/NarratorMessageShape.mjs';
import { RandomSequence } from './support/RandomSequence.mjs';

const CLIENT_STREAM_ENTRY = 'stream';
const CLIENT_ERROR_ENTRY = 'error';
const CLIENT_FINISH_LENGTH = 'length';
const DEFAULT_REPLY_RESERVE = 3000;
const NO_TIME_ROLL_ODDS = 0;
const PEDANT_FIXTURE_MODEL = 'openai/gpt-4.1-mini';
const PEDANT_TINY_INPUT_TOKENS = 20;
const PEDANT_OVERFLOW_PATTERN = /Pedant mandatory prompt exceeds/;
const ENCOUNTER_CAST_SLUG_SAMPLE = 'viola';
const FORCED_RELATION_HOSTILE = EncounterConfig.Settings.ForcedRelationPresets[0];
const FORCED_RELATION_ATTRACTED = EncounterConfig.Settings.ForcedRelationPresets[2];
const FORCED_RELATION_BAD_TAG = 'Bad<tag>';
const OVERFLOW_LEAD = 'Mandatory prompt exceeds context budget for ';
const OVERFLOW_MIDDLE = ' on model ';
const OVERFLOW_END = '.';
const SSE_HEADERS = Object.freeze({ 'content-type': 'text/event-stream' });

/**
 * @param {Record<string, number | null>} [contextLengths]
 * @returns {{contextLength: (modelId: string) => number | null}}
 */
function createContextCatalog(contextLengths = {}) {
  return {
    /**
     * @param {string} modelId
     * @returns {number | null}
     */
    contextLength(modelId) {
      return Object.hasOwn(contextLengths, modelId) ? contextLengths[modelId] : null;
    },
  };
}

/**
 * @param {string} narrationText
 * @param {{finishReason?: string, midStreamError?: string | null, usage?: object}} [options]
 * @returns {{type: string, text: string, finishReason?: string, midStreamError?: string | null, usage?: object}}
 */
function buildNarratorStreamEntry(narrationText, options = {}) {
  const narrationTag = Narrator.Settings.Tag.Narration;
  return {
    type: CLIENT_STREAM_ENTRY,
    text: `<${narrationTag}>${narrationText}</${narrationTag}>`,
    ...options,
  };
}

/**
 * @param {{thoughts?: string, reply: string, next?: string | null, finishReason?: string, midStreamError?: string | null, usage?: object}} options
 * @returns {{type: string, text: string, finishReason?: string, midStreamError?: string | null, usage?: object}}
 */
function buildBrainStreamEntry({ thoughts = '', reply, next = CharacterBrain.Settings.NextNone, ...extra }) {
  const tagSettings = CharacterBrain.Settings.Tag;
  const parts = [];
  if (thoughts.length > 0) {
    parts.push(`<${tagSettings.Thoughts}>${thoughts}</${tagSettings.Thoughts}>`);
  }
  parts.push(`<${tagSettings.Reply}>${reply}</${tagSettings.Reply}>`);
  if (next !== null) {
    parts.push(`<${tagSettings.Next}>${next}</${tagSettings.Next}>`);
  }
  return {
    type: CLIENT_STREAM_ENTRY,
    text: parts.join('\n'),
    ...extra,
  };
}

/**
 * @param {string} text
 * @param {{chunkSize?: number, finishReason?: string, usage?: object, midStreamError?: string | null}} [options]
 * @returns {ReadableStream<Uint8Array>}
 */
function buildSseStream(
  text,
  {
    chunkSize = 12,
    finishReason = 'stop',
    usage = { prompt_tokens: 90, completion_tokens: 40, cost: 0.0015 },
    midStreamError = null,
  } = {},
) {
  const encoder = new TextEncoder();
  const frames = [];
  for (let offset = 0; offset < text.length; offset += chunkSize) {
    const slice = text.slice(offset, offset + chunkSize);
    frames.push(`data: ${JSON.stringify({ choices: [{ delta: { content: slice } }] })}\n\n`);
  }
  if (midStreamError !== null) {
    frames.push(`data: ${JSON.stringify({ error: { message: midStreamError } })}\n\n`);
  } else {
    frames.push(`data: ${JSON.stringify({ choices: [{ delta: {}, finish_reason: finishReason }], usage })}\n\n`);
    frames.push('data: [DONE]\n\n');
  }

  return new ReadableStream({
    start(controller) {
      for (const frame of frames) {
        controller.enqueue(encoder.encode(frame));
      }
      controller.close();
    },
  });
}

/**
 * @param {Array<{usage?: object | ((payload: object) => object)} | ((context: {payload: object, url: string, init: object, callIndex: number}) => Promise<Response> | Response)>} handlers
 * @param {{store?: SqliteStore | null}} [options]
 * @returns {{client: OpenRouterClient, calls: Array<{payload: object, signal: AbortSignal | undefined}>}}
 */
function createScriptedClient(handlers, { store = null } = {}) {
  const queue = [...handlers];
  const calls = [];
  const client = new OpenRouterClient({
    apiKeyProvider: () => 'sk-test-engine-fake-key',
    retryOptions: {
      delaysMs: [0],
      wait: async () => {},
    },
    onSpend: store === null ? null : (spendDto) => store.recordSpend(spendDto),
    fetchImpl: async (url, init) => {
      const payload = JSON.parse(init.body);
      const callIndex = calls.length;
      calls.push({ payload, signal: init.signal });
      const entry = queue.shift();
      if (entry === undefined) {
        throw new Error(`Unexpected OpenRouter call #${callIndex} with empty queue.`);
      }
      if (typeof entry === 'function') {
        return await entry({ payload, url, init, callIndex });
      }
      if (entry.type === 'stream') {
        return new Response(
          buildSseStream(entry.text, entry),
          { status: 200, headers: { 'content-type': 'text/event-stream' } },
        );
      }
      if (entry.type === 'error') {
        return new Response(
          JSON.stringify({ error: { message: entry.message ?? 'Provider failure' } }),
          { status: entry.status ?? 400, headers: { 'content-type': 'application/json' } },
        );
      }
      const responseText = typeof entry.json === 'object' ? JSON.stringify(entry.json) : String(entry.text ?? '');
      return new Response(
        JSON.stringify({
          choices: [{ message: { content: responseText }, finish_reason: entry.finishReason ?? 'stop' }],
          usage: typeof entry.usage === 'function'
            ? entry.usage(payload)
            : entry.usage ?? { prompt_tokens: 110, completion_tokens: 35, cost: 0.0011 },
        }),
        { status: 200, headers: { 'content-type': 'application/json' } },
      );
    },
  });
  return { client, calls };
}

/**
 * @param {{publicOdds?: number, privateOdds?: number, timeRollOdds?: number, scribeInterval?: number, pedantEnabled?: boolean, models?: Partial<{director: string, composer: string, main: string, recurring: string, scribe: string}>, dbPath?: string}} [options]
 * @returns {{store: SqliteStore, campaign: object, frost: object, lize: object, viola: object, collette: object, mirra: object, kira: object, maya: object}}
 * @throws {Error}
 */
function createWorldFixture({
  publicOdds = 0,
  privateOdds = 0,
  timeRollOdds = NO_TIME_ROLL_ODDS,
  scribeInterval = 10,
  pedantEnabled = true,
  models = {},
  dbPath = ':memory:',
} = {}) {
  const store = new SqliteStore(dbPath);
  store.updateSettings({
    pedantEnabled,
    models: {
      director: 'openai/gpt-4.1-mini',
      composer: 'openai/gpt-4.1',
      main: 'openai/gpt-4.1',
      recurring: 'openai/gpt-4.1-mini',
      scribe: 'openai/gpt-4.1-mini',
      ...models,
    },
  });

  const campaign = store.createCampaign({
    title: 'Ashen Vale',
    premise: 'A low-fantasy borderlands caravan campaign.',
    styleNotes: 'Close third-person grounded prose.',
    encounterPublicOdds: publicOdds,
    encounterPrivateOdds: privateOdds,
    timeRollOdds,
    scribeInterval,
    sceneState: {
      sceneNumber: 1,
      day: 1,
      timeLabel: 'Evening',
      location: 'Oak Bedroom',
      sceneType: SceneType.Private,
      presentIds: [],
      remoteIds: [],
      offscreenNotes: {},
      activeWalkOns: [],
    },
  });

  const frost = store.createCharacter(campaign.id, {
    slug: 'frost',
    scribeSubjectId: 'S1',
    name: 'Frost',
    aliases: ['Scout Frost'],
    isPlayer: true,
    tier: CharacterTier.Main,
    card: { personalitySummary: 'Wary caravan scout.', speakingStyle: 'Terse and observant.' },
    avatarToken: AvatarToken.Slate,
  });
  const lize = store.createCharacter(campaign.id, {
    slug: 'lize',
    scribeSubjectId: 'S2',
    name: 'Lize',
    aliases: ['Lady Lize'],
    isPlayer: false,
    tier: CharacterTier.Main,
    card: { personalitySummary: 'Sharp-eyed quartermaster.', speakingStyle: 'Measured and wry.' },
    avatarToken: AvatarToken.Rose,
  });
  const viola = store.createCharacter(campaign.id, {
    slug: 'viola',
    scribeSubjectId: 'S3',
    name: 'Viola',
    aliases: [],
    isPlayer: false,
    tier: CharacterTier.Main,
    card: { personalitySummary: 'Apothecary keeping secret ledgers.', speakingStyle: 'Quiet and precise.' },
    avatarToken: AvatarToken.Plum,
  });
  const collette = store.createCharacter(campaign.id, {
    slug: 'collette',
    scribeSubjectId: 'S4',
    name: 'Collette',
    aliases: ['Cook Collette'],
    isPlayer: false,
    tier: CharacterTier.Recurring,
    card: { personalitySummary: 'Cheerful camp cook.', speakingStyle: 'Warm and blunt.' },
    avatarToken: AvatarToken.Amber,
  });
  const mirra = store.createCharacter(campaign.id, {
    slug: 'mirra',
    scribeSubjectId: 'S5',
    name: 'Mirra',
    aliases: [],
    isPlayer: false,
    tier: CharacterTier.Main,
    card: { personalitySummary: 'Cart driver.', speakingStyle: 'Steady.' },
    avatarToken: AvatarToken.Teal,
  });
  const kira = store.createCharacter(campaign.id, {
    slug: 'kira',
    scribeSubjectId: 'S6',
    name: 'Kira',
    aliases: [],
    isPlayer: false,
    tier: CharacterTier.Recurring,
    card: { personalitySummary: 'Outrider.', speakingStyle: 'Brisk.' },
    avatarToken: AvatarToken.Indigo,
  });
  const maya = store.createCharacter(campaign.id, {
    slug: 'maya',
    scribeSubjectId: 'S7',
    name: 'Maya',
    aliases: [],
    isPlayer: false,
    tier: CharacterTier.Recurring,
    card: { personalitySummary: 'Messenger.', speakingStyle: 'Urgent.' },
    avatarToken: AvatarToken.Coral,
  });

  const updatedCampaign = store.updateCampaign(campaign.id, {
    playerCharacterId: frost.id,
    sceneState: {
      sceneNumber: 1,
      day: 1,
      timeLabel: 'Evening',
      location: 'Oak Bedroom',
      sceneType: SceneType.Private,
      presentIds: [frost.id, lize.id],
      remoteIds: [],
      offscreenNotes: {
        viola: 'At the apothecary stall',
        collette: 'Tending soup in the tavern kitchen',
      },
      activeWalkOns: [],
    },
  });

  return { store, campaign: updatedCampaign, frost, lize, viola, collette, mirra, kira, maya };
}

/**
 * @param {{sceneChanged?: boolean, location?: string, day?: number, timeLabel?: string, sceneType?: string, userInputKind?: string, presentSlugs?: readonly string[] | null, remoteSlugs?: readonly string[] | null, offscreenNotes?: Record<string, string>, walkOnsEnter?: readonly string[], walkOnsLeave?: readonly string[], encounterAccepted?: boolean, encounterBrief?: string, pacing?: string, situation?: string, responders?: ReadonlyArray<{slug: string, beatGoal: string, reacting?: string}>, narratorDirective?: string, style?: string}} [options]
 * @returns {string}
 */
function buildTaggedDirectorPlan({
  sceneChanged = false,
  location = 'Oak Bedroom',
  day = 1,
  timeLabel = 'Evening',
  sceneType = SceneType.Private,
  userInputKind = Director.Settings.InputKind.PlayerInScene,
  presentSlugs = [],
  remoteSlugs = [],
  offscreenNotes = {},
  walkOnsEnter = [],
  walkOnsLeave = [],
  encounterAccepted = false,
  encounterBrief = Director.Settings.EmptyText,
  pacing = Director.Settings.Pacing.FocusedOne,
  situation = 'Scene in progress.',
  responders = [],
  narratorDirective = Director.Settings.EmptyText,
  style = SceneStyle.None,
} = {}) {
  const settings = Director.Settings;
  const changedFlag = sceneChanged ? settings.Bool.Yes : settings.Bool.No;
  const inputTagValue = userInputKind === settings.InputKind.NarratorDirection
    ? settings.InputKind.NarratorTag
    : settings.InputKind.PlayerTag;
  const acceptedFlag = encounterAccepted ? settings.Bool.Yes : settings.Bool.No;
  const lines = [
    `<scene changed="${changedFlag}">${location} | day ${day} | ${timeLabel} | ${sceneType}</scene>`,
    `<situation>${situation}</situation>`,
    `<input>${inputTagValue}</input>`,
  ];
  if (presentSlugs !== null) {
    lines.push(`<present>${presentSlugs.join(', ')}</present>`);
  }
  if (remoteSlugs !== null) {
    lines.push(`<remote>${remoteSlugs.join(', ')}</remote>`);
  }
  for (const [slug, note] of Object.entries(offscreenNotes)) {
    lines.push(`<offscreen to="${slug}">${note}</offscreen>`);
  }
  lines.push(`<walkons enter="${walkOnsEnter.join(', ')}" leave="${walkOnsLeave.join(', ')}"/>`);
  lines.push(`<encounter accepted="${acceptedFlag}">${encounterBrief}</encounter>`);
  lines.push(`<pacing>${pacing}</pacing>`);
  lines.push(`<narrator>${narratorDirective}</narrator>`);
  for (const responder of responders) {
    const reactingSlug = responder.reacting ?? settings.ReactingPlayer;
    lines.push(
      `<direction to="${responder.slug}" reacting="${reactingSlug}">${responder.beatGoal}</direction>`,
    );
  }
  lines.push(`<style>${style}</style>`);
  return lines.join('\n');
}

describe('EncounterRoller', () => {
  it('guards zero odds without division by zero and distinguishes public vs private odds', () => {
    let rollCalled = false;
    const zeroPublic = EncounterRoller.rollEncounter({
      mode: TurnMode.Normal,
      sceneType: SceneType.Public,
      publicOdds: 0,
      privateOdds: 5,
      absentCast: ['viola'],
      random: () => {
        rollCalled = true;
        return 0;
      },
    });
    assert.equal(rollCalled, false);
    assert.deepEqual(zeroPublic, {
      triggered: false,
      forced: false,
      plausibilityRequired: false,
      targetKind: null,
      stance: null,
    });

    const zeroPrivate = EncounterRoller.rollEncounter({
      mode: TurnMode.Normal,
      sceneType: SceneType.Private,
      publicOdds: 5,
      privateOdds: 0,
      absentCast: ['viola'],
      random: () => {
        rollCalled = true;
        return 0;
      },
    });
    assert.equal(rollCalled, false);
    assert.equal(zeroPrivate.triggered, false);

    const publicHit = EncounterRoller.rollEncounter({
      mode: TurnMode.Normal,
      sceneType: SceneType.Public,
      publicOdds: 4,
      privateOdds: 100,
      absentCast: ['viola'],
      random: () => 0.2,
    });
    assert.deepEqual(publicHit, {
      triggered: true,
      forced: false,
      plausibilityRequired: true,
      targetKind: 'cast',
      stance: 'enemy',
    });

    const privateMiss = EncounterRoller.rollEncounter({
      mode: TurnMode.Normal,
      sceneType: SceneType.Private,
      publicOdds: 4,
      privateOdds: 100,
      absentCast: ['viola'],
      random: () => 0.2,
    });
    assert.equal(privateMiss.triggered, false);
  });

  it('never triggers in Narrator mode, forces hits in Encounter mode, falls back to stranger when absentCast is empty, and rejects invalid random values', () => {
    const narratorResult = EncounterRoller.rollEncounter({
      mode: TurnMode.Narrator,
      sceneType: SceneType.Public,
      publicOdds: 1,
      privateOdds: 1,
      absentCast: ['viola'],
      random: () => 0,
    });
    assert.deepEqual(narratorResult, {
      triggered: false,
      forced: false,
      plausibilityRequired: false,
      targetKind: null,
      stance: null,
    });

    const sequence = [0.05, 0.75];
    let seqIndex = 0;
    const encounterResult = EncounterRoller.rollEncounter({
      mode: TurnMode.Encounter,
      sceneType: SceneType.Private,
      publicOdds: 0,
      privateOdds: 0,
      absentCast: [],
      random: () => {
        const value = sequence[seqIndex];
        seqIndex += 1;
        return value;
      },
    });
    assert.deepEqual(encounterResult, {
      triggered: true,
      forced: true,
      plausibilityRequired: false,
      targetKind: 'stranger',
      stance: 'chatter',
    });

    for (const badValue of [-0.01, 1, Number.NaN, Number.POSITIVE_INFINITY, '0.2']) {
      assert.throws(() => {
        EncounterRoller.rollEncounter({
          mode: TurnMode.Encounter,
          sceneType: SceneType.Public,
          publicOdds: 8,
          privateOdds: 30,
          random: () => badValue,
        });
      }, RangeError);
    }
  });

  it('overrides ensemble stance with encounterConfig.forcedRelation when non-empty and rejects invalid encounterConfig', () => {
    const normalForced = EncounterRoller.rollEncounter({
      mode: TurnMode.Normal,
      sceneType: SceneType.Public,
      publicOdds: 2,
      privateOdds: 10,
      absentCast: [],
      encounterConfig: { forcedRelation: FORCED_RELATION_ATTRACTED },
      random: () => 0.1,
    });
    assert.deepEqual(normalForced, {
      triggered: true,
      forced: false,
      plausibilityRequired: true,
      targetKind: EncounterRoller.Settings.TargetKindStranger,
      stance: FORCED_RELATION_ATTRACTED,
    });

    const encounterForced = EncounterRoller.rollEncounter({
      mode: TurnMode.Encounter,
      sceneType: SceneType.Private,
      publicOdds: 0,
      privateOdds: 0,
      absentCast: [ENCOUNTER_CAST_SLUG_SAMPLE],
      encounterConfig: { forcedRelation: FORCED_RELATION_HOSTILE },
      random: () => 0.1,
    });
    assert.deepEqual(encounterForced, {
      triggered: true,
      forced: true,
      plausibilityRequired: false,
      targetKind: EncounterRoller.Settings.TargetKindCast,
      stance: FORCED_RELATION_HOSTILE,
    });

    assert.throws(
      () => EncounterRoller.rollEncounter({
        mode: TurnMode.Normal,
        sceneType: SceneType.Public,
        publicOdds: 2,
        privateOdds: 10,
        encounterConfig: { forcedRelation: FORCED_RELATION_BAD_TAG },
      }),
      RangeError,
    );
  });
});

describe('WitnessFilter', () => {
  it('filters strictly to witnessed beats, omits mindPacket/oocNudge/directorPlan, sorts ascending, and slices last maxTurns', () => {
    const rawTurns = [
      {
        id: 't3',
        seq: 3,
        role: TurnRole.Assistant,
        mode: TurnMode.Normal,
        sceneNumber: 2,
        oocNudge: 'PRIVATE_NUDGE',
        directorPlan: { secret: 'PLAN_HIDDEN' },
        beats: [
          {
            id: 'b3a',
            seq: 1,
            speakerType: SpeakerType.Character,
            characterId: 'c-lize',
            speakerName: 'Lize',
            text: 'Scene 2 Lize beat.',
            witnessIds: ['c-collette', 'c-lize'],
            mindPacket: { internalThought: 'SECRET_THOUGHT' },
          },
        ],
      },
      {
        id: 't1',
        seq: 1,
        role: TurnRole.User,
        mode: TurnMode.Normal,
        sceneNumber: 1,
        oocNudge: 'SECRET_USER_NUDGE',
        beats: [
          {
            id: 'b1a',
            seq: 1,
            speakerType: SpeakerType.Player,
            characterId: 'c-frost',
            speakerName: 'Frost',
            text: 'First witnessed beat.',
            witnessIds: ['c-collette', 'c-frost'],
            mindPacket: null,
          },
        ],
      },
      {
        id: 't2',
        seq: 2,
        role: TurnRole.Assistant,
        mode: TurnMode.Normal,
        sceneNumber: 1,
        beats: [
          {
            id: 'b2a',
            seq: 1,
            speakerType: SpeakerType.Character,
            characterId: 'c-viola',
            speakerName: 'Viola',
            text: 'Private pre-arrival bedroom secret.',
            witnessIds: ['c-frost', 'c-viola'],
            mindPacket: { internalThought: 'NEVER_SEEN' },
          },
          {
            id: 'b2b',
            seq: 2,
            speakerType: SpeakerType.Character,
            characterId: 'c-collette',
            speakerName: 'Collette',
            text: 'Collette walks into the hall.',
            witnessIds: ['c-collette', 'c-frost'],
            mindPacket: { internalThought: 'HIDDEN_SELF_THOUGHT' },
          },
        ],
      },
    ];

    const originalOrder = rawTurns.map((turn) => turn.id);
    const filtered = WitnessFilter.selectWitnessedBeats({
      turns: rawTurns,
      characterId: 'c-collette',
      maxTurns: 2,
    });

    assert.deepEqual(rawTurns.map((turn) => turn.id), originalOrder);
    assert.equal(filtered.length, 2);
    assert.equal(filtered[0].turnId, 't2');
    assert.equal(filtered[1].turnId, 't3');
    assert.equal(filtered[0].beats.length, 1);
    assert.equal(filtered[0].beats[0].text, 'Collette walks into the hall.');
    assert.equal(Object.hasOwn(filtered[0], 'directorPlan'), false);
    assert.equal(Object.hasOwn(filtered[0], 'oocNudge'), false);
    assert.equal(Object.hasOwn(filtered[0].beats[0], 'mindPacket'), false);
    assert.equal(JSON.stringify(filtered).includes('SECRET_THOUGHT'), false);
    assert.equal(JSON.stringify(filtered).includes('Private pre-arrival'), false);
    assert.equal(JSON.stringify(filtered).includes('HIDDEN_SELF_THOUGHT'), false);
  });
});

describe('Director tagged invariants and full-miss fallback', () => {
  it('enforces disjoint slugs, player/absent responder exclusion, walk-on resets, offscreen rules, single call, and no targetChars', async () => {
    const fixture = createWorldFixture();
    const { store, campaign, frost, lize, viola, collette } = fixture;
    const preState = {
      ...campaign.sceneState,
      activeWalkOns: ['Innkeeper Bram', 'Guard'],
    };

    const taggedReply = [
      '<scene changed="yes">  Market Square  | day 0 |   | invalid_type</scene>',
      '<situation>  Dawn crowds gather around the spice carts.  </situation>',
      '<input>player</input>',
      '<present>FROST, lize, unknown_ghost, lize</present>',
      '<remote>lize, collette</remote>',
      '<offscreen to="__proto__">polluted</offscreen>',
      '<offscreen to="constructor">polluted</offscreen>',
      '<offscreen to="frost">Should be cleared because frost is present</offscreen>',
      '<offscreen to="viola">  Sorting dried herbs  </offscreen>',
      '<offscreen to="collette"></offscreen>',
      '<offscreen to="unknown_slug">Should be dropped</offscreen>',
      '<walkons enter="Guard, guard, Peddler" leave="Guard"/>',
      '<walkons enter=\'SingleQuotedIgnored\'/>',
      '<encounter accepted="yes">A wild wolf appears</encounter>',
      '<pacing>group_banter</pacing>',
      '<direction to="frost" length="short">Never player</direction>',
      '<direction to="viola" length="long">Absent char cannot respond</direction>',
      '<direction to="lize" reacting="collette" length="short">Check prices</direction>',
      '<direction to="lize" length="long">Duplicate dropped</direction>',
      '<direction to="collette" reacting="ghost" length="weird">Call over the stall</direction>',
      '<narrator>  Keep banter brisk.  </narrator>',
      '<style>Banter</style>',
    ].join('\n');

    const { client, calls } = createScriptedClient([{ text: taggedReply }], { store });

    const result = await Director.planTurn({
      campaign,
      characters: [frost, lize, viola, collette],
      preState,
      recentTurns: [],
      turnInput: 'We head downstairs to the market.',
      mode: TurnMode.Normal,
      encounterRoll: {
        triggered: false,
        forced: false,
        plausibilityRequired: false,
        targetKind: null,
        stance: null,
      },
      model: 'openai/gpt-4.1-mini',
      client,
    });

    assert.equal(calls.length, 1);
    assert.equal(result.spendIds.length, 1);
    assert.equal(result.plan.directorMissed, false);
    assert.equal(result.nextState.sceneNumber, 2);
    assert.equal(result.nextState.day, 1);
    assert.equal(result.nextState.timeLabel, 'Evening');
    assert.equal(result.nextState.location, 'Market Square');
    assert.equal(result.nextState.sceneType, SceneType.Private);
    assert.equal(result.plan.situation, 'Dawn crowds gather around the spice carts.');
    assert.equal(result.plan.narratorDirective, 'Keep banter brisk.');
    assert.equal(result.plan.style, SceneStyle.Banter);
    assert.deepEqual(result.nextState.presentIds, [frost.id, lize.id]);
    assert.deepEqual(result.nextState.remoteIds, [collette.id]);
    assert.deepEqual(result.nextState.activeWalkOns, ['Peddler']);
    assert.deepEqual(result.nextState.offscreenNotes, { viola: 'Sorting dried herbs' });
    assert.equal(Object.hasOwn(result.nextState.offscreenNotes, 'frost'), false);
    assert.equal(Object.hasOwn(result.nextState.offscreenNotes, 'collette'), false);
    assert.equal(Object.hasOwn(result.nextState.offscreenNotes, '__proto__'), false);
    assert.equal(result.plan.encounterAccepted, false);
    assert.equal(result.plan.encounterBrief, '');
    assert.equal(Object.hasOwn(result.plan, 'targetChars'), false);
    assert.equal('targetChars' in result.plan, false);
    assert.equal(result.plan.responders.length, 2);
    assert.deepEqual(result.plan.responders[0], {
      characterId: lize.id,
      slug: 'lize',
      name: 'Lize',
      beatGoal: 'Check prices',
      reacting: 'collette',
    });
    assert.deepEqual(result.plan.responders[1], {
      characterId: collette.id,
      slug: 'collette',
      name: 'Collette',
      beatGoal: 'Call over the stall',
      reacting: Director.Settings.ReactingPlayer,
    });
  });

  it('falls back cleanly on full miss without a repair call and preserves preState and preState.style', async () => {
    const fixture = createWorldFixture();
    const { store, campaign, frost, lize, viola } = fixture;
    const preState = {
      ...campaign.sceneState,
      presentIds: [frost.id, lize.id, viola.id],
      offscreenNotes: { collette: 'In the kitchen' },
      activeWalkOns: ['Gate Guard'],
      style: SceneStyle.Tension,
    };

    for (const missText of [
      'Just some prose without any tags.',
      '<unknown>not a recognised tag</unknown>',
      '<scene changed="yes">unclosed scene tag',
      '',
    ]) {
      const { client, calls } = createScriptedClient([{ text: missText }], { store });
      const missResult = await Director.planTurn({
        campaign,
        characters: [frost, lize, viola],
        preState,
        turnInput: 'Hello',
        mode: TurnMode.Normal,
        encounterRoll: {
          triggered: false,
          forced: false,
          plausibilityRequired: false,
          targetKind: null,
          stance: null,
        },
        model: 'openai/gpt-4.1-mini',
        client,
      });

      assert.equal(calls.length, 1);
      assert.equal(missResult.plan.directorMissed, true);
      assert.equal(missResult.plan.sceneChanged, false);
      assert.equal(missResult.nextState.sceneNumber, preState.sceneNumber);
      assert.equal(missResult.nextState.location, preState.location);
      assert.deepEqual(missResult.nextState.presentIds, preState.presentIds);
      assert.deepEqual(missResult.nextState.remoteIds, preState.remoteIds);
      assert.deepEqual(missResult.nextState.offscreenNotes, { collette: 'In the kitchen' });
      assert.deepEqual(missResult.nextState.activeWalkOns, ['Gate Guard']);
      assert.equal(missResult.plan.style, SceneStyle.Tension);
      assert.equal(missResult.plan.situation, '');
      assert.equal(missResult.plan.narratorDirective, '');
      assert.equal(missResult.plan.pacing, Director.Settings.Pacing.FocusedOne);
      assert.deepEqual(missResult.plan.responders, [
        {
          characterId: lize.id,
          slug: 'lize',
          name: 'Lize',
          beatGoal: '',
          reacting: Director.Settings.ReactingPlayer,
        },
        {
          characterId: viola.id,
          slug: 'viola',
          name: 'Viola',
          beatGoal: '',
          reacting: Director.Settings.ReactingPlayer,
        },
      ]);
    }
  });
});

describe('TurnEngine end-to-end regressions and adversarial invariants', () => {
  it('keeps Viola absent on mention ("I need to get vegetables to Viola") and never invokes Viola Brain', async () => {
    const fixture = createWorldFixture();
    const { store, campaign, frost, lize, viola } = fixture;
    const scribeService = new ScribeService({ store });

    const { client, calls } = createScriptedClient([
      {
        text: buildTaggedDirectorPlan({
          presentSlugs: ['frost', 'lize'],
          offscreenNotes: { viola: 'At the apothecary stall' },
          pacing: Director.Settings.Pacing.FocusedOne,
          responders: [{ slug: 'lize', beatGoal: 'Offer to check the pantry' }],
          narratorDirective: 'Keep Viola offscreen.',
        }),
      },
      buildNarratorStreamEntry('A cellar draft cools the floorboards.'),
      buildBrainStreamEntry({
        thoughts: 'Frost is thinking of Viola again.',
        reply: '*Lize ties her apron strings.*\n"There are turnips in the cellar crate if you hurry."',
      }),
    ], { store });

    const engine = new TurnEngine({ store, client, scribeService, modelCatalog: createContextCatalog() });
    const result = await engine.runTurn({
      campaignId: campaign.id,
      text: 'I need to get vegetables to Viola.',
      mode: TurnMode.Normal,
    });

    assert.equal(calls.length, 3);
    assert.deepEqual(result.sceneState.presentIds, [frost.id, lize.id]);
    assert.equal(result.sceneState.presentIds.includes(viola.id), false);
    assert.equal(result.assistantTurn.beats.some((beat) => beat.characterId === viola.id), false);
    assert.equal(calls[2].payload.messages[0].content.includes('Lize'), true);
    assert.equal(calls[2].payload.messages[0].content.includes('Viola'), false);
  });

  it('isolates absent Collette from private bedroom scene facts and sibling thoughts', async () => {
    const fixture = createWorldFixture({ scribeInterval: 1, pedantEnabled: false });
    const { store, campaign } = fixture;

    const { client, calls } = createScriptedClient([
      {
        text: buildTaggedDirectorPlan({
          presentSlugs: ['frost', 'lize'],
          offscreenNotes: { collette: 'In the tavern kitchen' },
          pacing: Director.Settings.Pacing.IntimateDeep,
          responders: [{ slug: 'lize', beatGoal: 'Confess the cipher location' }],
          narratorDirective: Director.Settings.EmptyText,
        }),
      },
      buildBrainStreamEntry({
        thoughts: 'SECRET_LIZE_THOUGHT_999',
        reply: '*Lize leans close to the hearth.*\n"I hid the silver cipher key inside the ash drawer."',
      }),
      {
        text: [
          '=== FACTS',
          'Lize | belonging | keeps the silver cipher key hidden in the ash drawer | #2',
        ].join('\n'),
      },
      {
        text: buildTaggedDirectorPlan({
          sceneChanged: true,
          location: 'Tavern Kitchen',
          timeLabel: 'Late Evening',
          sceneType: SceneType.Public,
          userInputKind: Director.Settings.InputKind.NarratorDirection,
          presentSlugs: ['collette'],
          offscreenNotes: { frost: 'Upstairs in Oak Bedroom', lize: 'Upstairs in Oak Bedroom' },
          pacing: Director.Settings.Pacing.FocusedOne,
          responders: [{ slug: 'collette', beatGoal: 'Taste the stew' }],
          narratorDirective: 'Show Collette alone.',
        }),
      },
      buildNarratorStreamEntry('Steam rises over the cast-iron kettle.'),
      buildBrainStreamEntry({
        thoughts: 'Needs more salt.',
        reply: '*Collette stirs the kettle.*\n"Almost ready for supper."',
      }),
    ], { store });

    const scribeService = new ScribeService({ store, client });
    const engine = new TurnEngine({ store, client, scribeService, modelCatalog: createContextCatalog() });

    await engine.runTurn({
      campaignId: campaign.id,
      text: 'Where did you hide the cipher key, Lize?',
      mode: TurnMode.Normal,
    });

    await engine.runTurn({
      campaignId: campaign.id,
      text: '@: Meanwhile downstairs in the tavern kitchen, Collette tends the stew.',
      mode: TurnMode.Normal,
    });

    const colletteBrainCall = calls[5];
    const collettePrompt = JSON.stringify(colletteBrainCall.payload.messages);
    assert.equal(collettePrompt.includes('Collette'), true);
    assert.equal(collettePrompt.includes('SECRET_LIZE_THOUGHT_999'), false);
    assert.equal(collettePrompt.includes('ash drawer'), false);
    assert.equal(collettePrompt.includes('cipher key'), false);
    assert.equal(collettePrompt.includes('Where did you hide'), false);
  });

  it('handles cut-away scene without misattributing Narrator beat to Frost and enforces absent-player invariant when player acts in-scene', async () => {
    const fixture = createWorldFixture({ pedantEnabled: false });
    const { store, campaign, frost, mirra, kira, maya } = fixture;
    const scribeService = new ScribeService({ store });

    const { client } = createScriptedClient([
      {
        text: buildTaggedDirectorPlan({
          sceneChanged: true,
          location: 'Party Wagon',
          timeLabel: 'Night',
          sceneType: SceneType.Public,
          userInputKind: Director.Settings.InputKind.NarratorDirection,
          presentSlugs: ['mirra', 'kira', 'maya'],
          offscreenNotes: { frost: 'doing his rounds' },
          pacing: Director.Settings.Pacing.NarratorOnly,
          narratorDirective: 'Set the wagon scene without Frost.',
        }),
      },
      buildNarratorStreamEntry('Maya raps sharply on the wagon door while Mirra and Kira trade glances.'),
      {
        text: buildTaggedDirectorPlan({
          location: 'Party Wagon',
          timeLabel: 'Night',
          sceneType: SceneType.Public,
          presentSlugs: ['mirra', 'kira', 'maya'],
          offscreenNotes: { frost: 'doing his rounds' },
          pacing: Director.Settings.Pacing.FocusedOne,
          responders: [{ slug: 'mirra', beatGoal: 'Greet Frost' }],
          narratorDirective: Director.Settings.EmptyText,
        }),
      },
      buildBrainStreamEntry({
        thoughts: 'Back already.',
        reply: '*Mirra unlatches the shutter.*\n"Quiet rounds tonight, Frost?"',
      }),
      {
        text: buildTaggedDirectorPlan({
          sceneChanged: true,
          location: 'Watchtower Gate',
          timeLabel: 'Midnight',
          sceneType: SceneType.Public,
          presentSlugs: ['mirra'],
          remoteSlugs: ['kira'],
          offscreenNotes: { frost: 'At the gatehouse' },
          pacing: Director.Settings.Pacing.FocusedOne,
          responders: [{ slug: 'mirra', beatGoal: 'Should be dropped' }],
          narratorDirective: 'Cut back.',
        }),
      },
      buildNarratorStreamEntry('Frost stands alone beneath the watchtower lantern.'),
    ], { store });

    const engine = new TurnEngine({ store, client, scribeService, modelCatalog: createContextCatalog() });

    const cutAwayResult = await engine.runTurn({
      campaignId: campaign.id,
      text: '*Two hours later, Frost is doing his rounds, Mirra and Kira are in the party wagon. Maya knocks*',
      mode: TurnMode.Normal,
    });
    assert.equal(cutAwayResult.sceneState.presentIds.includes(frost.id), false);
    assert.deepEqual(cutAwayResult.sceneState.presentIds, [mirra.id, kira.id, maya.id]);
    assert.equal(cutAwayResult.userTurn.beats[0].speakerType, SpeakerType.Narrator);
    assert.equal(cutAwayResult.userTurn.beats[0].characterId, null);
    assert.equal(cutAwayResult.userTurn.witnessIds.includes(frost.id), false);
    assert.equal(cutAwayResult.assistantTurn.witnessIds.includes(frost.id), false);

    const playerRejoinResult = await engine.runTurn({
      campaignId: campaign.id,
      text: 'I step up to the wagon door and knock.',
      mode: TurnMode.Normal,
    });
    assert.equal(playerRejoinResult.sceneState.presentIds.includes(frost.id), true);
    assert.equal(Object.hasOwn(playerRejoinResult.sceneState.offscreenNotes, 'frost'), false);
    assert.equal(playerRejoinResult.userTurn.beats[0].speakerType, SpeakerType.Player);
    assert.equal(playerRejoinResult.userTurn.witnessIds.includes(frost.id), true);

    store.updateCampaign(campaign.id, {
      sceneState: {
        ...playerRejoinResult.sceneState,
        presentIds: [mirra.id],
        remoteIds: [],
        offscreenNotes: { frost: 'At the gatehouse' },
      },
    });
    const cutBackResult = await engine.runTurn({
      campaignId: campaign.id,
      text: 'I check the gatehouse logbook.',
      mode: TurnMode.Normal,
    });
    assert.deepEqual(cutBackResult.sceneState.presentIds, [frost.id]);
    assert.deepEqual(cutBackResult.sceneState.remoteIds, []);
    assert.deepEqual(cutBackResult.plan.responders, []);
  });

  it('isolates mid-turn encounter arrival from private pre-arrival user dialogue and witnessIds', async () => {
    const fixture = createWorldFixture({ publicOdds: 1, privateOdds: 1, pedantEnabled: false });
    const { store, campaign, frost, lize, collette } = fixture;
    store.updateCampaign(campaign.id, {
      sceneState: {
        ...campaign.sceneState,
        sceneType: SceneType.Public,
      },
    });
    const scribeService = new ScribeService({ store });

    const { client, calls } = createScriptedClient([
      {
        text: buildTaggedDirectorPlan({
          sceneType: SceneType.Public,
          presentSlugs: ['frost', 'lize', 'collette'],
          encounterAccepted: true,
          encounterBrief: 'Collette knocks and steps inside carrying fresh bread.',
          pacing: Director.Settings.Pacing.GroupBanter,
          responders: [
            { slug: 'lize', beatGoal: 'Respond to Frost' },
            { slug: 'collette', beatGoal: 'Offer the bread upon entering' },
          ],
          narratorDirective: Director.Settings.EmptyText,
        }),
      },
      buildNarratorStreamEntry('Collette knocks and steps inside carrying fresh bread.'),
      buildBrainStreamEntry({
        thoughts: 'Keep Ember secret.',
        reply: '*Lize whispers quickly.*\n"Got it."',
      }),
      buildBrainStreamEntry({
        thoughts: 'Smells warm in here.',
        reply: '*Collette holds out the loaf.*\n"Brought fresh bread for you two."',
      }),
    ], { store });

    const engine = new TurnEngine({
      store,
      client,
      scribeService,
      random: () => 0.1,
      modelCatalog: createContextCatalog(),
    });

    const result = await engine.runTurn({
      campaignId: campaign.id,
      text: 'Lize, the secret passphrase is Ember.',
      mode: TurnMode.Normal,
    });

    const lizeBrainPrompt = JSON.stringify(calls[2].payload.messages);
    const colletteBrainPrompt = JSON.stringify(calls[3].payload.messages);
    assert.equal(lizeBrainPrompt.includes('Ember'), true);
    assert.equal(colletteBrainPrompt.includes('Collette knocks and steps inside carrying fresh bread.'), true);
    assert.equal(colletteBrainPrompt.includes('Ember'), false);

    assert.equal(result.userTurn.witnessIds.includes(collette.id), false);
    assert.deepEqual(result.userTurn.witnessIds.sort(), [frost.id, lize.id].sort());
    assert.equal(result.assistantTurn.beats.length, 3);
    for (const beat of result.assistantTurn.beats) {
      assert.equal(beat.witnessIds.includes(collette.id), true);
    }
  });

  it('continues on first brain failure with warning, fails with zero DB mutations on zero boxes, and keeps spend_log unlinked', async () => {
    const fixture = createWorldFixture({ pedantEnabled: false });
    const { store, campaign, frost, lize, collette } = fixture;
    store.updateCampaign(campaign.id, {
      sceneState: {
        ...campaign.sceneState,
        presentIds: [frost.id, lize.id, collette.id],
        offscreenNotes: {},
      },
    });
    const scribeService = new ScribeService({ store });

    const { client: partialFailClient } = createScriptedClient([
      {
        text: buildTaggedDirectorPlan({
          presentSlugs: ['frost', 'lize', 'collette'],
          pacing: Director.Settings.Pacing.GroupBanter,
          responders: [
            { slug: 'lize', beatGoal: 'Fail quickly' },
            { slug: 'collette', beatGoal: 'Pick up the slack' },
          ],
          narratorDirective: Director.Settings.EmptyText,
        }),
      },
      { type: CLIENT_ERROR_ENTRY, status: 401, message: 'Bad key' },
      buildBrainStreamEntry({
        thoughts: 'My turn then.',
        reply: '*Collette steps forward.*\n"Everyone still awake?"',
      }),
    ], { store });

    const partialEvents = [];
    const partialEngine = new TurnEngine({
      store,
      client: partialFailClient,
      scribeService,
      modelCatalog: createContextCatalog(),
    });
    const partialResult = await partialEngine.runTurn({
      campaignId: campaign.id,
      text: 'Everyone ready?',
      emit: (eventItem) => {
        partialEvents.push(eventItem);
      },
    });
    const partialWarnings = partialEvents.filter((item) => item.event === TurnEngine.Settings.Event.Warning);
    assert.equal(partialWarnings.length, 1);
    assert.equal(partialWarnings[0].data.stage, SpendStage.Mind);
    assert.equal(partialWarnings[0].data.message.includes('Lize'), true);
    assert.equal(partialResult.assistantTurn.beats.length, 1);
    assert.equal(partialResult.assistantTurn.beats[0].speakerName, 'Collette');
    assert.equal(store.listTurns(campaign.id).total, 2);

    partialEngine.deleteLastTurnPair({ campaignId: campaign.id });
    const utcDay = new Date().toISOString().slice(0, 10);
    const callsBeforeZero = store.getDailySpend(utcDay).callCount;

    const { client: streamFailClient } = createScriptedClient([
      {
        text: buildTaggedDirectorPlan({
          location: 'Tavern',
          sceneType: SceneType.Public,
          presentSlugs: ['frost', 'lize'],
          pacing: Director.Settings.Pacing.NarratorOnly,
          narratorDirective: 'Stream fails mid-flight.',
        }),
      },
      {
        type: CLIENT_STREAM_ENTRY,
        text: buildNarratorStreamEntry('Partial line before crash').text,
        midStreamError: 'Upstream dropped',
      },
    ], { store });

    const zeroEvents = [];
    const engineTwo = new TurnEngine({
      store,
      client: streamFailClient,
      scribeService,
      modelCatalog: createContextCatalog(),
    });
    await assert.rejects(
      () => engineTwo.runTurn({
        campaignId: campaign.id,
        text: 'Let us go.',
        emit: (eventItem) => {
          zeroEvents.push(eventItem);
        },
      }),
      /zero non-empty boxes/,
    );
    assert.equal(zeroEvents.some((item) => item.event === TurnEngine.Settings.Event.Warning), true);
    assert.equal(store.listTurns(campaign.id).total, 0);
    assert.equal(store.getCampaign(campaign.id).sceneState.location, 'Oak Bedroom');
    assert.equal(store.getDailySpend(utcDay).callCount, callsBeforeZero + 1);
  });

  it('rejects overlapping campaign mutations with ConflictError (409) and always releases mutex in finally', async () => {
    const fixture = createWorldFixture({ pedantEnabled: false });
    const { store, campaign } = fixture;
    const scribeService = new ScribeService({ store });

    let releaseDirector = null;
    const directorGate = new Promise((resolve) => {
      releaseDirector = resolve;
    });

    const { client } = createScriptedClient([
      async () => {
        await directorGate;
        return new Response(
          JSON.stringify({
            choices: [{
              message: {
                content: buildTaggedDirectorPlan({
                  presentSlugs: ['frost', 'lize'],
                  pacing: Director.Settings.Pacing.NarratorOnly,
                  narratorDirective: 'Done.',
                }),
              },
              finish_reason: 'stop',
            }],
            usage: { prompt_tokens: 50, completion_tokens: 30, cost: 0.001 },
          }),
          { status: 200, headers: { 'content-type': 'application/json' } },
        );
      },
      buildNarratorStreamEntry('Quiet settles.'),
    ], { store });

    const engine = new TurnEngine({ store, client, scribeService, modelCatalog: createContextCatalog() });
    const firstTurnPromise = engine.runTurn({ campaignId: campaign.id, text: 'Wait here.' });

    await assert.rejects(
      () => engine.runTurn({ campaignId: campaign.id, text: 'Overlapping call.' }),
      (error) => error.name === ConflictError.Settings.Name && error.statusCode === ConflictError.Settings.StatusCode,
    );
    assert.throws(
      () => engine.deleteLastTurnPair({ campaignId: campaign.id }),
      (error) => error.name === ConflictError.Settings.Name && error.statusCode === ConflictError.Settings.StatusCode,
    );

    releaseDirector();
    await firstTurnPromise;

    const deleted = engine.deleteLastTurnPair({ campaignId: campaign.id });
    assert.deepEqual(deleted.deletedSeqs, [1, 2]);
  });

  it('withdraws discarded Scribe facts before Brain calls during regenerateLastTurn and preserves prior pair on regenerate failure', async () => {
    const fixture = createWorldFixture({ scribeInterval: 1, pedantEnabled: false });
    const { store, campaign } = fixture;

    const { client, calls } = createScriptedClient([
      {
        text: buildTaggedDirectorPlan({
          presentSlugs: ['frost', 'lize'],
          pacing: Director.Settings.Pacing.FocusedOne,
          responders: [{ slug: 'lize', beatGoal: 'Answer' }],
          narratorDirective: Director.Settings.EmptyText,
        }),
      },
      buildBrainStreamEntry({
        thoughts: 'First attempt.',
        reply: '"My brother went to Redwall."',
      }),
      {
        text: '=== FACTS\nLize | trait | DISCARDED_SECRET_FACT_42 | #2',
      },
      {
        text: buildTaggedDirectorPlan({
          presentSlugs: ['frost', 'lize'],
          pacing: Director.Settings.Pacing.FocusedOne,
          responders: [{ slug: 'lize', beatGoal: 'Answer differently' }],
          narratorDirective: Director.Settings.EmptyText,
        }),
      },
      {
        type: CLIENT_STREAM_ENTRY,
        text: buildBrainStreamEntry({ thoughts: 'Fresh take.', reply: 'Partial fail' }).text,
        midStreamError: 'Dropped mid regen',
      },
      {
        text: buildTaggedDirectorPlan({
          presentSlugs: ['frost', 'lize'],
          pacing: Director.Settings.Pacing.FocusedOne,
          responders: [{ slug: 'lize', beatGoal: 'Answer differently' }],
          narratorDirective: Director.Settings.EmptyText,
        }),
      },
      buildBrainStreamEntry({
        thoughts: 'Clean state.',
        reply: '"He took the northern road."',
      }),
      {
        text: '=== FACTS\nLize | trait | CLEAN_REGEN_FACT_88 | #2',
      },
    ], { store });

    const scribeService = new ScribeService({ store, client });
    const engine = new TurnEngine({ store, client, scribeService, modelCatalog: createContextCatalog() });

    const initialTurn = await engine.runTurn({
      campaignId: campaign.id,
      text: 'Where is your brother?',
      mode: TurnMode.Normal,
    });
    assert.equal(store.listTurns(campaign.id).total, 2);

    await assert.rejects(
      () => engine.regenerateLastTurn({ campaignId: campaign.id }),
      /zero non-empty boxes/,
    );
    const afterFailedRegen = store.getLatestTurnPair(campaign.id);
    assert.equal(afterFailedRegen.assistantTurn.id, initialTurn.assistantTurn.id);
    assert.equal(afterFailedRegen.assistantTurn.beats[0].text, '"My brother went to Redwall."');

    const regenResult = await engine.regenerateLastTurn({ campaignId: campaign.id });
    assert.equal(regenResult.assistantTurn.beats[0].text, '"He took the northern road."');

    const secondRegenBrainPrompt = JSON.stringify(calls[6].payload.messages);
    assert.equal(secondRegenBrainPrompt.includes('DISCARDED_SECRET_FACT_42'), false);
    assert.equal(secondRegenBrainPrompt.includes('Redwall'), false);

    const finalState = scribeService.loadState(campaign.id).state;
    const activeTexts = finalState.facts
      .filter((fact) => fact.status === 'InForce')
      .map((fact) => fact.text);
    assert.equal(activeTexts.includes('DISCARDED_SECRET_FACT_42'), false);
    assert.equal(activeTexts.includes('CLEAN_REGEN_FACT_88'), true);
  });

  it('handles deleteLastTurnPair rollback, editTurn dirty marking, sceneChanged prior-scene-only Scribe trigger, and Step 4 warning isolation', async () => {
    const fixture = createWorldFixture({ scribeInterval: 10, pedantEnabled: true });
    const { store, campaign } = fixture;

    const { client, calls } = createScriptedClient([
      {
        text: buildTaggedDirectorPlan({
          presentSlugs: ['frost', 'lize'],
          pacing: Director.Settings.Pacing.NarratorOnly,
          narratorDirective: 'Scene 1 turn.',
        }),
      },
      buildNarratorStreamEntry('Scene 1 candle flickers.'),
      {
        text: buildTaggedDirectorPlan({
          sceneChanged: true,
          location: 'Courtyard',
          timeLabel: 'Night',
          sceneType: SceneType.Public,
          presentSlugs: ['frost', 'lize'],
          walkOnsEnter: ['Night Watchman'],
          pacing: Director.Settings.Pacing.NarratorOnly,
          narratorDirective: 'Scene 2 courtyard.',
        }),
      },
      buildNarratorStreamEntry('Scene 2 cold mist drifts across the courtyard.'),
      {
        text: '=== FACTS\nFrost | condition | Scene 1 candle noted | #2',
      },
    ], { store });

    const scribeService = new ScribeService({ store, client });
    const pedantService = new PedantService({ store, client, scribeService });
    const engine = new TurnEngine({
      store,
      client,
      scribeService,
      pedantService,
      modelCatalog: createContextCatalog(),
    });

    await engine.runTurn({ campaignId: campaign.id, text: 'Frost lights the candle.' });
    await engine.runTurn({ campaignId: campaign.id, text: 'We step out into the courtyard.' });

    const scribePrompt = JSON.stringify(calls[4].payload.messages);
    assert.equal(scribePrompt.includes('Scene 1 candle flickers'), true);
    assert.equal(scribePrompt.includes('Scene 2 cold mist'), false);
    assert.equal(store.countTurnsSinceScribe(campaign.id), 1);

    const turnsList = store.listTurns(campaign.id).items;
    const sceneOneAssistantTurn = turnsList.find((turn) => turn.seq === 2);
    const edited = engine.editTurn({
      campaignId: campaign.id,
      turnId: sceneOneAssistantTurn.id,
      text: 'Scene 1 lantern glows brightly.',
    });
    assert.equal(edited.beats[0].text, 'Scene 1 lantern glows brightly.');
    assert.equal(store.getScribeBook(campaign.id).dirty, true);

    const deletedPair = engine.deleteLastTurnPair({ campaignId: campaign.id });
    assert.equal(deletedPair.restoredSceneState.location, 'Oak Bedroom');
    assert.equal(deletedPair.restoredSceneState.sceneNumber, 1);

    const failingStep4Engine = new TurnEngine({
      store,
      client: createScriptedClient([
        {
          text: buildTaggedDirectorPlan({
            presentSlugs: ['frost', 'lize'],
            pacing: Director.Settings.Pacing.NarratorOnly,
            narratorDirective: 'Check Step 4 resilience.',
          }),
        },
        buildNarratorStreamEntry('Committed despite Step 4 error.'),
      ], { store }).client,
      scribeService: {
        loadState: () => scribeService.loadState(campaign.id),
        updateMemory: async () => {
          throw new Error('Scribe offline');
        },
      },
      pedantService: {
        checkTurn: async () => {
          throw new Error('Pedant offline');
        },
      },
      modelCatalog: createContextCatalog(),
    });

    const events = [];
    const committedTurn = await failingStep4Engine.runTurn({
      campaignId: campaign.id,
      text: '@: *The wind rattles the shutter.*',
      emit: (eventItem) => {
        events.push(eventItem);
      },
    });
    assert.equal(committedTurn.userTurn.mode, TurnMode.Narrator);
    assert.equal(committedTurn.userTurn.rawText, '@: *The wind rattles the shutter.*');
    assert.equal(events.some((item) => item.event === TurnEngine.Settings.Event.Committed), true);
    const warnings = events.filter((item) => item.event === TurnEngine.Settings.Event.Warning);
    assert.equal(warnings.length, 1);
    assert.equal(warnings[0].data.stage, SpendStage.Pedant);

    await assert.rejects(
      () => engine.runTurn({ campaignId: campaign.id, text: '   ', mode: TurnMode.Normal }),
      RangeError,
    );
    await assert.rejects(
      () => engine.runTurn({ campaignId: campaign.id, text: '@:   ', mode: TurnMode.Normal }),
      RangeError,
    );
  });

  it('commits the turn and warns on [pedant] when the Pedant mandatory prompt overflows the context, without calling the model', async () => {
    const fixture = createWorldFixture({ scribeInterval: 10, pedantEnabled: true });
    const { store, campaign, frost, lize } = fixture;
    try {
      const log = ScribeLogCore.create();
      let state = ScribeReplay.run(log, []);
      for (const participant of [frost, lize]) {
        ScribeLogCore.syncCharacterSubject(log, state, {
          subjectId: participant.scribeSubjectId,
          name: participant.name,
          aliases: participant.aliases,
        });
        state = ScribeReplay.run(log, []);
      }
      store.saveScribeBook(campaign.id, { bookJson: JSON.stringify(log), lastTurnSeq: 0, dirty: false });

      const { client, calls } = createScriptedClient([
        {
          text: buildTaggedDirectorPlan({
            presentSlugs: ['frost', 'lize'],
            pacing: Director.Settings.Pacing.NarratorOnly,
            narratorDirective: 'Pedant overflow check.',
          }),
        },
        buildNarratorStreamEntry('Committed despite the Pedant overflow.'),
      ], { store });

      const scribeService = new ScribeService({ store, client });
      const pedantService = new PedantService({
        store,
        client,
        scribeService,
        modelCatalog: createContextCatalog({ [PEDANT_FIXTURE_MODEL]: DEFAULT_REPLY_RESERVE + PEDANT_TINY_INPUT_TOKENS }),
      });
      const engine = new TurnEngine({
        store,
        client,
        scribeService,
        pedantService,
        modelCatalog: createContextCatalog(),
      });

      const events = [];
      const committedTurn = await engine.runTurn({
        campaignId: campaign.id,
        text: '@: *The wind rattles the shutter.*',
        emit: (eventItem) => {
          events.push(eventItem);
        },
      });

      assert.equal(store.listTurns(campaign.id).total, 2);
      assert.equal(committedTurn.userTurn.mode, TurnMode.Narrator);
      assert.equal(events.some((item) => item.event === TurnEngine.Settings.Event.Committed), true);
      assert.equal(calls.length, 2);
      const warnings = events.filter((item) => item.event === TurnEngine.Settings.Event.Warning);
      assert.equal(warnings.length, 1);
      assert.equal(warnings[0].data.stage, SpendStage.Pedant);
      assert.match(warnings[0].data.message, PEDANT_OVERFLOW_PATTERN);
    } finally {
      store.close();
    }
  });

  it('covers Director Encounter override, parent abort cleanup during brain stream, multi-beat editTurn, and deleteLastTurnPair Scribe withdrawal', async () => {
    const fixture = createWorldFixture({ scribeInterval: 1, pedantEnabled: false });
    const { store, campaign, frost, lize } = fixture;

    const { client: encDirClient } = createScriptedClient([
      {
        text: buildTaggedDirectorPlan({
          presentSlugs: ['frost', 'lize'],
          encounterAccepted: false,
          pacing: Director.Settings.Pacing.NarratorOnly,
          responders: [{ slug: 'lize', beatGoal: 'Should be cleared' }],
          narratorDirective: 'Check overrides.',
        }),
      },
    ], { store });
    const forcedEncPlan = await Director.planTurn({
      campaign,
      characters: [frost, lize],
      preState: campaign.sceneState,
      turnInput: TurnEngine.Settings.EncounterFallbackText,
      mode: TurnMode.Encounter,
      encounterRoll: {
        triggered: true,
        forced: true,
        plausibilityRequired: false,
        targetKind: 'stranger',
        stance: 'enemy',
      },
      model: 'openai/gpt-4.1-mini',
      client: encDirClient,
    });
    assert.equal(forcedEncPlan.plan.encounterAccepted, true);
    assert.ok(forcedEncPlan.plan.encounterBrief.length > 0);
    assert.deepEqual(forcedEncPlan.plan.responders, []);

    const parentController = new AbortController();
    const { client: abortBrainClient } = createScriptedClient([
      {
        text: buildTaggedDirectorPlan({
          presentSlugs: ['frost', 'lize'],
          pacing: Director.Settings.Pacing.FocusedOne,
          responders: [{ slug: 'lize', beatGoal: 'Wait for abort' }],
          narratorDirective: Director.Settings.EmptyText,
        }),
      },
      ({ init }) => new Promise((resolve, reject) => {
        init.signal.addEventListener('abort', () => {
          reject(new AbortError(AbortError.Settings.TurnMessage));
        }, { once: true });
        parentController.abort('user_cancelled');
      }),
    ], { store });
    const abortEngine = new TurnEngine({
      store,
      client: abortBrainClient,
      scribeService: new ScribeService({ store }),
      modelCatalog: createContextCatalog(),
    });
    await assert.rejects(
      () => abortEngine.runTurn({
        campaignId: campaign.id,
        text: 'Wait.',
        signal: parentController.signal,
      }),
      (error) => error.name === AbortError.Settings.Name,
    );

    const { client: fullCycleClient } = createScriptedClient([
      {
        text: buildTaggedDirectorPlan({
          presentSlugs: ['frost', 'lize', 'collette'],
          encounterAccepted: true,
          encounterBrief: 'Collette arrives at the bedroom door.',
          pacing: Director.Settings.Pacing.GroupBanter,
          responders: [
            { slug: 'lize', beatGoal: 'Answer' },
            { slug: 'collette', beatGoal: 'Speak' },
          ],
          narratorDirective: 'Narrator introduces encounter first.',
        }),
      },
      buildNarratorStreamEntry('A knock breaks the silence.'),
      buildBrainStreamEntry({ thoughts: 'Fine.', reply: 'Come in.' }),
      buildBrainStreamEntry({ thoughts: 'Phew.', reply: 'Dinner is hot.' }),
      {
        text: '=== FACTS\nCollette | trait | TEMP_BOOK_FACT_TO_WITHDRAW | #2',
      },
      {
        text: buildTaggedDirectorPlan({
          presentSlugs: ['frost', 'lize', 'collette'],
          encounterAccepted: true,
          encounterBrief: 'Collette arrives at the bedroom door.',
          pacing: Director.Settings.Pacing.GroupBanter,
          responders: [
            { slug: 'lize', beatGoal: 'Answer' },
            { slug: 'collette', beatGoal: 'Speak' },
          ],
          narratorDirective: 'Narrator introduces encounter first.',
        }),
      },
      buildNarratorStreamEntry('A knock breaks the silence.'),
      buildBrainStreamEntry({ thoughts: 'Fine.', reply: 'Come in.' }),
      buildBrainStreamEntry({ thoughts: 'Phew.', reply: 'Dinner is hot.' }),
      {
        text: '=== FACTS\nCollette | trait | EDIT_TURN_FACT_TO_WITHDRAW | #2',
      },
    ], { store });
    const scribeForCycle = new ScribeService({ store, client: fullCycleClient });
    const cycleEngine = new TurnEngine({
      store,
      client: fullCycleClient,
      scribeService: scribeForCycle,
      modelCatalog: createContextCatalog(),
    });

    const firstMultiBeatTurn = await cycleEngine.runTurn({
      campaignId: campaign.id,
      text: 'Hold on, Lize.',
      mode: TurnMode.Encounter,
    });
    assert.equal(firstMultiBeatTurn.userTurn.witnessIds.includes(fixture.collette.id), false);
    assert.equal(firstMultiBeatTurn.assistantTurn.beats[0].witnessIds.includes(fixture.collette.id), true);
    assert.equal(firstMultiBeatTurn.assistantTurn.beats[1].witnessIds.includes(fixture.collette.id), true);
    assert.equal(firstMultiBeatTurn.assistantTurn.beats[2].witnessIds.includes(fixture.collette.id), true);

    cycleEngine.deleteLastTurnPair({ campaignId: campaign.id });
    const afterDeleteState = scribeForCycle.loadState(campaign.id);
    assert.equal(afterDeleteState.lastTurnSeq, 0);
    assert.equal(
      afterDeleteState.state.facts.some((fact) => fact.text === 'TEMP_BOOK_FACT_TO_WITHDRAW' && fact.status === 'InForce'),
      false,
    );

    const secondMultiBeatTurn = await cycleEngine.runTurn({
      campaignId: campaign.id,
      text: 'Hold on, Lize.',
      mode: TurnMode.Encounter,
    });
    assert.throws(
      () => cycleEngine.editTurn({
        campaignId: campaign.id,
        turnId: secondMultiBeatTurn.assistantTurn.id,
        text: 'Missing beatId',
      }),
      RangeError,
    );
    const editedSpecificBeat = cycleEngine.editTurn({
      campaignId: campaign.id,
      turnId: secondMultiBeatTurn.assistantTurn.id,
      beatId: secondMultiBeatTurn.assistantTurn.beats[1].id,
      text: 'Please come in.',
    });
    assert.equal(editedSpecificBeat.beats[1].text, 'Please come in.');
    assert.equal(store.getScribeBook(campaign.id).dirty, true);
    const afterEditState = scribeForCycle.loadState(campaign.id);
    assert.equal(
      afterEditState.state.facts.some((fact) => fact.text === 'EDIT_TURN_FACT_TO_WITHDRAW' && fact.status === 'InForce'),
      false,
    );
  });

  it('validates constructor modelCatalog, checks models before OpenRouter, and handles Encounter blank text fallback', async () => {
    const noDirectorFixture = createWorldFixture({ models: { director: '' } });
    const { client: unusedClient, calls: unusedCalls } = createScriptedClient([], { store: noDirectorFixture.store });
    assert.throws(
      () => new TurnEngine({
        store: noDirectorFixture.store,
        client: unusedClient,
        scribeService: new ScribeService({ store: noDirectorFixture.store }),
        modelCatalog: null,
      }),
      TypeError,
    );
    assert.throws(
      () => new TurnEngine({
        store: noDirectorFixture.store,
        client: unusedClient,
        scribeService: new ScribeService({ store: noDirectorFixture.store }),
        modelCatalog: {},
      }),
      TypeError,
    );

    const noDirectorEngine = new TurnEngine({
      store: noDirectorFixture.store,
      client: unusedClient,
      scribeService: new ScribeService({ store: noDirectorFixture.store }),
      modelCatalog: createContextCatalog(),
    });
    await assert.rejects(
      () => noDirectorEngine.runTurn({ campaignId: noDirectorFixture.campaign.id, text: 'Hello' }),
      /Director model/,
    );
    assert.equal(unusedCalls.length, 0);

    const noMainFixture = createWorldFixture({ models: { main: '' } });
    const { client: step2FailClient, calls: step2Calls } = createScriptedClient([
      {
        text: buildTaggedDirectorPlan({
          presentSlugs: ['frost', 'lize'],
          encounterAccepted: true,
          encounterBrief: 'A stray hound wanders past.',
          pacing: Director.Settings.Pacing.FocusedOne,
          responders: [{ slug: 'lize', beatGoal: 'React' }],
          narratorDirective: 'Check model before Step 2.',
        }),
      },
    ], { store: noMainFixture.store });
    const noMainEngine = new TurnEngine({
      store: noMainFixture.store,
      client: step2FailClient,
      scribeService: new ScribeService({ store: noMainFixture.store }),
      random: () => 0.5,
      modelCatalog: createContextCatalog(),
    });
    await assert.rejects(
      () => noMainEngine.runTurn({
        campaignId: noMainFixture.campaign.id,
        text: '   ',
        mode: TurnMode.Encounter,
      }),
      /Model is not configured for Lize/,
    );
    assert.equal(step2Calls.length, 1);
    assert.equal(step2Calls[0].payload.messages[1].content.includes(TurnEngine.Settings.EncounterFallbackText), true);
    assert.equal(noMainFixture.store.listTurns(noMainFixture.campaign.id).total, 0);
  });

  it('rolls back regenerateLastTurn, deleteLastTurnPair, and editTurn atomically when a compound write fails', async () => {
    const fixture = createWorldFixture({ scribeInterval: 1, pedantEnabled: false });
    const { store, campaign } = fixture;
    const { client } = createScriptedClient([
      {
        text: buildTaggedDirectorPlan({
          presentSlugs: ['frost', 'lize'],
          pacing: Director.Settings.Pacing.NarratorOnly,
          narratorDirective: 'Turn 1.',
        }),
      },
      buildNarratorStreamEntry('Original candle glow.'),
      { text: '=== FACTS\nLize | condition | holding brass key | #2' },
      {
        text: buildTaggedDirectorPlan({
          presentSlugs: ['frost', 'lize'],
          pacing: Director.Settings.Pacing.NarratorOnly,
          narratorDirective: 'Regenerate.',
        }),
      },
      buildNarratorStreamEntry('Regenerated reply.'),
    ], { store });

    const scribeService = new ScribeService({ store, client });
    const engine = new TurnEngine({ store, client, scribeService, modelCatalog: createContextCatalog() });
    const initial = await engine.runTurn({ campaignId: campaign.id, text: 'Look at the candle.' });
    store.insertFindings(campaign.id, initial.assistantTurn.id, [
      { kind: FindingKind.Contradiction, summary: 'Key check' },
    ]);
    const bookBeforeFail = store.getScribeBook(campaign.id);

    const originalCommitAssistantTurn = store.commitAssistantTurn.bind(store);
    store.commitAssistantTurn = () => {
      throw new Error('Simulated commitAssistantTurn crash');
    };
    await assert.rejects(
      () => engine.regenerateLastTurn({ campaignId: campaign.id }),
      /Simulated commitAssistantTurn crash/,
    );
    store.commitAssistantTurn = originalCommitAssistantTurn;

    const latestAfterRegenFail = store.getLatestTurnPair(campaign.id);
    assert.equal(latestAfterRegenFail.assistantTurn.id, initial.assistantTurn.id);
    assert.equal(latestAfterRegenFail.assistantTurn.beats[0].text, 'Original candle glow.');
    assert.equal(store.listFindings(campaign.id).total, 1);
    assert.equal(store.getScribeBook(campaign.id).bookJson, bookBeforeFail.bookJson);
    assert.equal(store.getScribeBook(campaign.id).lastTurnSeq, 2);

    const originalSaveScribeBook = store.saveScribeBook.bind(store);
    store.saveScribeBook = () => {
      throw new Error('Simulated book write crash');
    };
    assert.throws(
      () => engine.deleteLastTurnPair({ campaignId: campaign.id }),
      /Simulated book write crash/,
    );
    assert.equal(store.listTurns(campaign.id).total, 2);
    assert.equal(store.getLatestTurnPair(campaign.id).assistantTurn.id, initial.assistantTurn.id);

    assert.throws(
      () => engine.editTurn({
        campaignId: campaign.id,
        turnId: initial.assistantTurn.id,
        text: 'Should rollback',
      }),
      /Simulated book write crash/,
    );
    store.saveScribeBook = originalSaveScribeBook;
    assert.equal(store.getTurn(campaign.id, initial.assistantTurn.id).beats[0].text, 'Original candle glow.');
    assert.equal(store.getScribeBook(campaign.id).dirty, false);
  });

  it('re-synthesizes surviving private scenes on withdrawSources during regenerateLastTurn and deleteLastTurnPair', async () => {
    const fixture = createWorldFixture({ scribeInterval: 1, pedantEnabled: false });
    const { store, campaign, lize, collette } = fixture;

    const { client, calls } = createScriptedClient([
      {
        text: buildTaggedDirectorPlan({
          presentSlugs: ['frost', 'lize'],
          offscreenNotes: { collette: 'In kitchen' },
          pacing: Director.Settings.Pacing.FocusedOne,
          responders: [{ slug: 'lize', beatGoal: 'Hide cipher' }],
          narratorDirective: Director.Settings.EmptyText,
        }),
      },
      buildBrainStreamEntry({ thoughts: 'Safe here.', reply: 'The cipher sits under the loose oak plank.' }),
      { text: '=== FACTS\nLize | belonging | PRIVATE_CIPHER_IN_FLOOR | #2' },
      {
        text: buildTaggedDirectorPlan({
          presentSlugs: ['frost', 'lize'],
          offscreenNotes: { collette: 'In kitchen' },
          pacing: Director.Settings.Pacing.FocusedOne,
          responders: [{ slug: 'lize', beatGoal: 'React' }],
          narratorDirective: Director.Settings.EmptyText,
        }),
      },
      buildBrainStreamEntry({ thoughts: 'Wait.', reply: 'Someone is outside.' }),
      { text: '=== FACTS\nLize | condition | DISCARDED_TURN2_FACT | #4' },
      {
        text: buildTaggedDirectorPlan({
          presentSlugs: ['frost', 'lize'],
          offscreenNotes: { collette: 'In kitchen' },
          pacing: Director.Settings.Pacing.FocusedOne,
          responders: [{ slug: 'lize', beatGoal: 'React again' }],
          narratorDirective: Director.Settings.EmptyText,
        }),
      },
      buildBrainStreamEntry({ thoughts: 'Still safe.', reply: 'All quiet in the hall.' }),
      { text: '=== FACTS\nLize | condition | REGENERATED_TURN2_FACT | #4' },
    ], { store });

    const scribeService = new ScribeService({ store, client });
    const engine = new TurnEngine({ store, client, scribeService, modelCatalog: createContextCatalog() });

    await engine.runTurn({ campaignId: campaign.id, text: 'Where is the cipher?' });
    await engine.runTurn({ campaignId: campaign.id, text: 'Did you hear footsteps?' });

    await engine.regenerateLastTurn({ campaignId: campaign.id });

    const regenBrainCall = calls[7];
    const regenBrainPrompt = JSON.stringify(regenBrainCall.payload.messages);
    assert.equal(regenBrainPrompt.includes('PRIVATE_CIPHER_IN_FLOOR'), true);
    assert.equal(regenBrainPrompt.includes('DISCARDED_TURN2_FACT'), false);

    engine.deleteLastTurnPair({ campaignId: campaign.id });
    const afterDelete = scribeService.loadState(campaign.id);
    assert.equal(afterDelete.lastTurnSeq, 2);
    const recoveredScene = ScribeKnowledge.sceneAt(afterDelete.state, 2);
    assert.notEqual(recoveredScene, null);
    assert.equal(recoveredScene.reach, 'Private');
    const survivingFact = afterDelete.state.facts.find(
      (fact) => fact.text === 'PRIVATE_CIPHER_IN_FLOOR' && fact.status === 'InForce',
    );
    assert.notEqual(survivingFact, undefined);
    assert.equal(ScribeKnowledge.knows(afterDelete.state, lize.scribeSubjectId, survivingFact), true);
    assert.equal(ScribeKnowledge.knows(afterDelete.state, collette.scribeSubjectId, survivingFact), false);
  });

  it('enforces Case A and Case B mid-turn arrival witnessIds and this_turn isolation', async () => {
    const fixture = createWorldFixture({ publicOdds: 1, privateOdds: 1, pedantEnabled: false });
    const { store, campaign, frost, lize, collette, mirra, maya } = fixture;
    store.updateCampaign(campaign.id, {
      sceneState: {
        ...campaign.sceneState,
        sceneType: SceneType.Public,
      },
    });
    const scribeService = new ScribeService({ store });

    const { client, calls } = createScriptedClient([
      {
        text: buildTaggedDirectorPlan({
          sceneType: SceneType.Public,
          presentSlugs: ['frost', 'lize', 'collette'],
          encounterAccepted: true,
          encounterBrief: 'Collette walks up to the door.',
          pacing: Director.Settings.Pacing.FocusedOne,
          responders: [
            { slug: 'lize', beatGoal: 'Hide Ember' },
            { slug: 'collette', beatGoal: 'Step in' },
          ],
          narratorDirective: Director.Settings.EmptyText,
        }),
      },
      buildNarratorStreamEntry('Collette shuts the door behind her.'),
      buildBrainStreamEntry({ thoughts: 'Close.', reply: 'Got it, Ember is safe.' }),
      buildBrainStreamEntry({ thoughts: 'Cold outside.', reply: 'Evening, you two.' }),
      {
        text: buildTaggedDirectorPlan({
          sceneType: SceneType.Public,
          presentSlugs: ['frost', 'lize'],
          offscreenNotes: { collette: 'Downstairs' },
          pacing: Director.Settings.Pacing.FocusedOne,
          responders: [{ slug: 'lize', beatGoal: 'Whisper' }],
          narratorDirective: 'Rain taps the glass.',
        }),
      },
      buildNarratorStreamEntry('Rain taps the glass.'),
      buildBrainStreamEntry({ thoughts: 'Safe.', reply: 'Still secret.' }),
      {
        text: buildTaggedDirectorPlan({
          location: 'Party Wagon',
          timeLabel: 'Night',
          sceneType: SceneType.Public,
          presentSlugs: ['mirra', 'frost', 'maya'],
          encounterAccepted: true,
          encounterBrief: 'Maya dashes up to the wagon.',
          pacing: Director.Settings.Pacing.GroupBanter,
          responders: [
            { slug: 'mirra', beatGoal: 'Welcome Frost' },
            { slug: 'maya', beatGoal: 'Deliver message' },
          ],
          narratorDirective: Director.Settings.EmptyText,
        }),
      },
      buildNarratorStreamEntry('Maya dashes up to the wagon door.'),
      buildBrainStreamEntry({ thoughts: 'Glad Frost is here.', reply: 'Glad you are back, Frost.' }),
      buildBrainStreamEntry({ thoughts: 'Out of breath.', reply: 'Message!' }),
    ], { store });

    const engine = new TurnEngine({
      store,
      client,
      scribeService,
      random: () => 0.1,
      modelCatalog: createContextCatalog(),
    });

    const caseA1 = await engine.runTurn({
      campaignId: campaign.id,
      text: 'Keep Ember secret.',
      mode: TurnMode.Normal,
    });
    assert.equal(caseA1.userTurn.witnessIds.includes(collette.id), false);
    assert.equal(calls[3].payload.messages[1].content.includes('Keep Ember secret.'), false);
    assert.equal(calls[3].payload.messages[1].content.includes('Collette shuts the door behind her.'), true);
    for (const beat of caseA1.assistantTurn.beats) {
      assert.equal(beat.witnessIds.includes(collette.id), true);
    }

    store.updateCampaign(campaign.id, {
      sceneState: {
        ...caseA1.sceneState,
        presentIds: [frost.id, lize.id],
        offscreenNotes: { collette: 'Downstairs' },
      },
    });
    const caseA2 = await engine.runTurn({
      campaignId: campaign.id,
      text: 'Still safe?',
      mode: TurnMode.Normal,
    });
    assert.equal(caseA2.assistantTurn.beats[0].witnessIds.includes(collette.id), false);
    assert.equal(caseA2.assistantTurn.beats[1].witnessIds.includes(collette.id), false);

    store.updateCampaign(campaign.id, {
      sceneState: {
        sceneNumber: 2,
        day: 1,
        timeLabel: 'Night',
        location: 'Party Wagon',
        sceneType: SceneType.Public,
        presentIds: [mirra.id],
        remoteIds: [],
        offscreenNotes: { frost: 'Rounding the camp', maya: 'At the gate' },
        activeWalkOns: [],
        style: SceneStyle.None,
        pinnedStyle: null,
      },
    });
    const caseB = await engine.runTurn({
      campaignId: campaign.id,
      text: 'I climb back into the wagon.',
      mode: TurnMode.Normal,
    });
    assert.deepEqual(caseB.userTurn.witnessIds.sort(), [frost.id, mirra.id].sort());
    assert.equal(calls[9].payload.messages[1].content.includes('I climb back into the wagon.'), true);
    assert.equal(calls[10].payload.messages[1].content.includes('I climb back into the wagon.'), false);
    assert.equal(calls[10].payload.messages[1].content.includes('Maya dashes up to the wagon door.'), true);
    for (const beat of caseB.assistantTurn.beats) {
      assert.deepEqual(beat.witnessIds.sort(), [frost.id, maya.id, mirra.id].sort());
    }
  });

  it('parses Director boolean flags strictly and runs unlimited responders in ensemble turns', async () => {
    const fixture = createWorldFixture({ pedantEnabled: false });
    const { store, campaign, frost, lize, collette, viola, mirra } = fixture;
    store.updateCampaign(campaign.id, {
      sceneState: {
        ...campaign.sceneState,
        presentIds: [frost.id, lize.id, collette.id, viola.id, mirra.id],
        offscreenNotes: {},
      },
    });
    const scribeService = new ScribeService({ store });

    const { client } = createScriptedClient([
      {
        text: [
          '<scene changed="false">Oak Bedroom | day 1 | Evening | private</scene>',
          '<input>player</input>',
          '<present>frost, lize, collette, viola, mirra</present>',
          '<remote></remote>',
          '<walkons enter="" leave=""/>',
          '<encounter accepted="false">Should be ignored</encounter>',
          `<pacing>${Director.Settings.Pacing.GroupBanter}</pacing>`,
          '<narrator>All four respond.</narrator>',
          '<direction to="lize" length="short">Speak 1</direction>',
          '<direction to="collette" length="short">Speak 2</direction>',
          '<direction to="viola" length="short">Speak 3</direction>',
          '<direction to="mirra" length="short">Speak 4</direction>',
        ].join('\n'),
      },
    ], { store });

    const strictPlanResult = await Director.planTurn({
      campaign,
      characters: [frost, lize, collette, viola, mirra],
      preState: store.getCampaign(campaign.id).sceneState,
      turnInput: 'Everyone chime in.',
      mode: TurnMode.Normal,
      encounterRoll: {
        triggered: true,
        forced: false,
        plausibilityRequired: true,
        targetKind: 'stranger',
        stance: 'chatter',
      },
      model: 'openai/gpt-4.1-mini',
      client,
    });
    assert.equal(strictPlanResult.plan.sceneChanged, false);
    assert.equal(strictPlanResult.nextState.sceneNumber, 1);
    assert.equal(strictPlanResult.plan.encounterAccepted, false);
    assert.equal(strictPlanResult.plan.encounterBrief, '');
    assert.equal(strictPlanResult.plan.responders.length, 4);

    const { client: ensembleClient, calls: ensembleCalls } = createScriptedClient([
      {
        text: buildTaggedDirectorPlan({
          presentSlugs: ['frost', 'lize', 'collette', 'viola', 'mirra'],
          pacing: Director.Settings.Pacing.GroupBanter,
          responders: [
            { slug: 'lize', beatGoal: '1' },
            { slug: 'collette', beatGoal: '2' },
            { slug: 'viola', beatGoal: '3' },
            { slug: 'mirra', beatGoal: '4' },
          ],
          narratorDirective: Director.Settings.EmptyText,
        }),
      },
      buildBrainStreamEntry({ thoughts: 'T1', reply: 'Lize here.' }),
      buildBrainStreamEntry({ thoughts: 'T2', reply: 'Collette here.' }),
      buildBrainStreamEntry({ thoughts: 'T3', reply: 'Viola here.' }),
      buildBrainStreamEntry({ thoughts: 'T4', reply: 'Mirra here.' }),
    ], { store });

    const ensembleEngine = new TurnEngine({
      store,
      client: ensembleClient,
      scribeService,
      modelCatalog: createContextCatalog(),
    });
    const ensembleTurn = await ensembleEngine.runTurn({
      campaignId: campaign.id,
      text: 'All four of you, sound off.',
      mode: TurnMode.Normal,
    });
    assert.equal(ensembleCalls.length, 5);
    assert.equal(ensembleTurn.plan.responders.length, 4);
    assert.equal(ensembleTurn.assistantTurn.beats.length, 4);
  });
});

describe('Unknown card values reach requests as unknown', () => {
  const directorReply = buildTaggedDirectorPlan({
    presentSlugs: ['frost', 'lize'],
    pacing: Director.Settings.Pacing.FocusedOne,
  });

  /**
   * @param {object} fixture
   * @returns {object}
   * @throws {Error}
   */
  const unknownLize = ({ store, campaign, lize }) => {
    return store.updateCharacter(campaign.id, lize.id, {
      card: { personalitySummary: '...', speakingStyle: '-' },
    });
  };

  /**
   * @param {Array<{payload: {messages: Array<{content: string}>}}>} calls
   * @returns {string}
   */
  const requestText = (calls) => calls.flatMap((call) => call.payload.messages.map((message) => message.content)).join('\n');

  it('shows the Director roster summary as unknown', async () => {
    const fixture = createWorldFixture();
    const lize = unknownLize(fixture);
    assert.equal(lize.card.personalitySummary, '?');
    const { client, calls } = createScriptedClient([{ text: directorReply }], { store: fixture.store });

    await Director.planTurn({
      campaign: fixture.campaign,
      characters: [fixture.frost, lize],
      preState: fixture.campaign.sceneState,
      recentTurns: [],
      turnInput: 'Hello.',
      mode: TurnMode.Normal,
      encounterRoll: { triggered: false, forced: false, plausibilityRequired: false, targetKind: null, stance: null },
      model: 'openai/gpt-4.1-mini',
      client,
    });

    const text = requestText(calls);
    assert.match(text, /slug: lize .*summary: unknown/);
    assert.doesNotMatch(text, /summary: \?/);
  });

  /**
   * @param {{campaign: object, frost: object, lize: object}} fixture
   * @param {boolean} omniscient
   * @returns {string}
   * @throws {TypeError | RangeError | Error}
   */
  const buildUnknownStoryState = (fixture, omniscient) => {
    const log = ScribeLogCore.create();
    let state = ScribeReplay.run(log, []);
    for (const character of [fixture.frost, fixture.lize]) {
      ScribeLogCore.syncCharacterSubject(log, state, {
        subjectId: null,
        name: character.name,
        aliases: [],
      });
      state = ScribeReplay.run(log, []);
    }
    const lizeSubject = state.subjects.find((subject) => subject.name === fixture.lize.name);
    const frostSubject = state.subjects.find((subject) => subject.name === fixture.frost.name);
    for (const category of [ScribeCategory.Names.Age, ScribeCategory.Names.Hair]) {
      ScribeLogCore.rule(log, state, {
        type: ScribeLogCore.Ruling.AddFact,
        subject: lizeSubject.id,
        category,
        target: null,
        text: CharacterCard.Unknown,
        hidden: false,
        cite: null,
        position: 0,
        decided: true,
      });
      state = ScribeReplay.run(log, []);
    }
    const budget = RequestBudget.create({
      contextLength: null,
      replyReserve: DEFAULT_REPLY_RESERVE,
      charsPerToken: RequestBudget.StartingCharsPerToken,
    });
    const slice = StorySlice.build({
      state,
      viewer: omniscient
        ? { omniscient: true, subjectId: null }
        : { omniscient: false, subjectId: lizeSubject.id, characterId: fixture.lize.id },
      scene: {
        location: fixture.campaign.sceneState.location,
        day: fixture.campaign.sceneState.day,
        timeLabel: fixture.campaign.sceneState.timeLabel,
        sceneType: fixture.campaign.sceneState.sceneType,
        situation: 'Calm.',
      },
      presentSubjectIds: [frostSubject.id, lizeSubject.id],
      budget,
    });
    return slice.text;
  };

  it('shows the CharacterBrain identity and StorySlice facts as unknown', async () => {
    const fixture = createWorldFixture();
    const lize = unknownLize(fixture);
    const settings = fixture.store.getSettings();
    const storyState = buildUnknownStoryState({ ...fixture, lize }, false);
    const { client, calls } = createScriptedClient([
      buildBrainStreamEntry({ thoughts: 'Hm.', reply: '*Waits.* Well.' }),
    ], { store: fixture.store });

    await CharacterBrain.reply({
      campaign: fixture.campaign,
      character: lize,
      card: lize.card,
      playerName: fixture.frost.name,
      storyState,
      history: '',
      thisTurn: `${fixture.frost.name}: Hello.`,
      styleText: '',
      direction: {
        reacting: fixture.frost.name,
        beatGoal: 'Respond.',
      },
      model: settings.models.main,
      replyReserve: DEFAULT_REPLY_RESERVE,
      client,
    });

    const text = requestText(calls);
    assert.match(text, new RegExp(`Personality: ${CharacterCard.UnknownLabel}`));
    assert.match(text, new RegExp(`Speaking style: ${CharacterCard.UnknownLabel}`));
    assert.match(text, new RegExp(`${ScribeCategory.Names.Age}:${CharacterCard.UnknownLabel}|${ScribeCategory.Names.Age}: ${CharacterCard.UnknownLabel}`));
    assert.match(text, new RegExp(`${ScribeCategory.Names.Hair}: ${CharacterCard.UnknownLabel}`));
    assert.doesNotMatch(text, /: \?(?=[\n|;]|$)/);
    fixture.store.close();
  });

  it('shows Narrator StorySlice facts as unknown', async () => {
    const fixture = createWorldFixture();
    const lize = unknownLize(fixture);
    const settings = fixture.store.getSettings();
    const storyState = buildUnknownStoryState({ ...fixture, lize }, true);
    const { client, calls } = createScriptedClient([
      buildNarratorStreamEntry('A cold gust.'),
    ], { store: fixture.store });

    await Narrator.narrate({
      campaign: fixture.campaign,
      storyState,
      thisTurn: `${fixture.frost.name}: Look.`,
      styleText: '',
      direction: 'Brief.',
      model: settings.models.composer,
      replyReserve: DEFAULT_REPLY_RESERVE,
      client,
    });

    const text = requestText(calls);
    assert.match(text, new RegExp(`${ScribeCategory.Names.Age}: ${CharacterCard.UnknownLabel}`));
    assert.match(text, new RegExp(`${ScribeCategory.Names.Hair}: ${CharacterCard.UnknownLabel}`));
    assert.doesNotMatch(text, /: \?(?=[\n|;]|$)/);
    fixture.store.close();
  });
});

describe('Player @ lines, multi-beat turns, and per-beat witnesses', () => {
  const AT_SUITE = Object.freeze({
    LineSeparator: '\n',
    ParagraphSeparator: '\n\n',
    EmptyText: '',
    BlankSpaces: '   ',
    NarratorName: SpeakerType.label(SpeakerType.Narrator),
    FrostName: 'Frost',
    FrostSlug: 'frost',
    LizeName: 'Lize',
    LizeSlug: 'lize',
    ViolaName: 'Viola',
    ViolaSlug: 'viola',
    WalkOnSword: 'Bad Guy With Big Sword',
    SpecOne: '*They fought for hours, with no one gaining the upper hand*',
    SpecTwo: "Damn, I thought you'd give up by now, bro... *panting*",
    SpecThree: 'Heh, you wish, you dolt! *swinging*',
    SpecFour: '*The sun is setting slowly*',
    SpecFive: '*she wiped the sweat from her brow, looking at the horizon* Where are you, Frost...?',
    SpecFiveSecretFragment: 'Where are you, Frost...?',
    LookAtHer: 'I look at her.',
    LookAtHerAgain: 'I look at her again.',
    HairBlack: 'Her hair is dyed black.',
    LizeHairBlack: "Lize's hair is dyed black.",
    RainFalls: 'Rain falls.',
    PlainNarratorText: 'Narrator: I speak out loud.',
    LiteralNarrationTagText: '<narration>Rain falls outside.</narration>',
    LegacyNarrationValue: 'Her hair is dyed black.',
    CutAwayUnmarked: 'Cold wind sweeps the yard.',
    CutAwayExplicitFrost: '@Frost: I keep watch from the ridge.\n@Lize: Where is he?',
    CutAwayFrostLine: 'I keep watch from the ridge.',
    CutAwayLizeLine: 'Where is he?',
    CutAwayLocation: 'Courtyard',
    CutAwayTime: 'Night',
    CutAwayOffscreenFrost: 'Away on patrol',
    CutAwayDirective: 'Lize waits in the yard.',
    CutAwayThoughtsOne: 'Cold out.',
    CutAwayThoughtsTwo: 'Where is he?',
    RegenFrostLine: 'Check the gate.',
    RegenViolaLine: 'I count the vials.',
    RegenThoughtsOne: 'Checking.',
    RegenThoughtsTwo: 'Rechecking.',
    AllAbsentText: '@Viola: She seals the ledger in secret.',
    AllAbsentBody: 'She seals the ledger in secret.',
    AllAbsentThoughts: 'Quiet room.',
    EncounterThoughts: 'Watch out.',
    FollowUpText: 'Hold the line.',
    AwaySuffix: ' (away, not in the scene)',
    DirectorRuleOneAway: '(away, not in the scene)',
    DirectorRuleFourText: 'neither CURRENT TURN INPUT nor oocNudge',
    DirectorRuleTenText: `When CURRENT TURN INPUT includes ${SpeakerLabel.PlayerNarratorName}: lines`,
    DirectorGoalReact: 'React',
    DirectorGoalArrive: 'Arrive',
    DirectorDirectiveClose: 'Keep it close.',
    DirectorDirectiveViolaArrives: 'Viola opens the door.',
    ThoughtThinking: 'Thinking.',
    ThoughtReady: 'Ready.',
    ThoughtDuel: 'Focus on the duel.',
    ThoughtRoundTwo: 'Ready for round two.',
    ZetaLineOne: 'She looks up.',
    ZetaLineThree: 'She waits.',
    ZetaAssistantText: 'Hm.',
    ZetaRegenCheck: 'Yes.',
    ScribeFactLine: 'Lize | hair | black, freshly dyed | #1',
    ScribeHeader: '=== FACTS',
    BrainNoneReply: '<none/>',
    BrainModel: 'openai/gpt-4.1-mini',
    ScribeModel: 'openai/gpt-4.1-mini',
    NarratorSettle: 'The rain settles against the glass.',
    NarratorFirelight: 'Steady firelight fills the room.',
    LizeReply: '*Lize looks up.*\nHm.',
    LizeReplyAlt: '*Lize nods.*\nYes.',
    ViolaArrivalReply: '*Viola steps into the room.*\nI heard voices.',
    ThisTurnOpenTag: '<this_turn>',
    HistoryOpenTag: '<history>',
    InputHeader: 'CURRENT TURN INPUT:\n',
    ModePrefix: 'mode: ',
    AtColonPrefix: '@: ',
    AtNarratorPrefix: '@Narrator: ',
    CardHairRed: 'red',
    FactBlackDyed: 'black, freshly dyed',
    BlockRolePlayer: 'Player',
    BlockRoleNarrator: 'Narrator',
    BlockRoleCharacter: 'Character',
    PrivateAwayLine: '*she hides the cipher in her boot*',
    PrivateAwayFragment: 'hides the cipher in her boot',
    PrivateScribeFacts: '=== FACTS\nLize | hair | black, freshly dyed | #1\nViola | belonging | hides the cipher in her boot | #1',
    PrivateSliceSituation: 'Quiet bedroom.',
    GlossaryTermBelladonna: 'Silver Belladonna',
    GlossaryDefBelladonna: 'A rare root stored in Viola satchel.',
    TurnOneShutterLine: 'Check the east shutter.',
    TurnOneAwayBelladonna: '*she inspects the Silver Belladonna vial*',
    TurnTwoShutterQuestion: 'Is the shutter latched?',
    SameTurnFrostLine: 'Hold the door.',
    SameTurnViolaLine: '*she hurries down the stairs toward Oak Bedroom*',
    SameTurnViolaFragment: 'hurries down the stairs toward Oak Bedroom',
    SameTurnViolaThoughts: 'Made it upstairs.',
    SameTurnScribeFacts: '=== FACTS\nLize | posture | stands by the hearth | #1',
    IndexZero: 0,
    IndexOne: 1,
    IndexTwo: 2,
    IndexThree: 3,
    IndexFour: 4,
    IndexFive: 5,
    IndexSix: 6,
    IndexSeven: 7,
    SeqOne: 1,
    SeqTwo: 2,
    SeqThree: 3,
    SeqFour: 4,
    BlockCountFive: 5,
    BeatCountOne: 1,
    BeatCountTwo: 2,
    BeatCountThree: 3,
    BeatCountFour: 4,
    BeatCountFive: 5,
    RoundCountTwo: 2,
    CallCountZero: 0,
    CallCountThree: 3,
    ScribeIntervalOne: 1,
    ScribeIntervalTen: 10,
    HistoryMaxTen: 10,
    DefaultReplyReserve: 3000,
    NewTurnsOne: 1,
    NewTurnsFour: 4,
    SceneBeatIndices: Object.freeze([0, 1, 2, 3]),
    RegenDownstreamIndices: Object.freeze([1, 2, 4, 5]),
    AllCharactersSeedLimit: 50,
  });

  const directorReply = buildTaggedDirectorPlan({
    presentSlugs: [AT_SUITE.FrostSlug, AT_SUITE.LizeSlug],
    pacing: Director.Settings.Pacing.FocusedOne,
    responders: [{ slug: AT_SUITE.LizeSlug, beatGoal: AT_SUITE.DirectorGoalReact }],
    narratorDirective: AT_SUITE.DirectorDirectiveClose,
  });

  /**
   * @param {{text: string, mode?: string, scribeText?: string | null, prepare?: ((fixture: object) => void) | null}} options
   * @returns {Promise<{fixture: object, result: object, calls: Array<{payload: {messages: Array<{content: string}>}}>, events: Array<{event: string, data: unknown}>}>}
   * @throws {TypeError | RangeError | Error}
   */
  const runAtTurn = async ({ text, mode = TurnMode.Normal, scribeText = null, prepare = null }) => {
    const fixture = createWorldFixture({
      scribeInterval: scribeText === null ? AT_SUITE.ScribeIntervalTen : AT_SUITE.ScribeIntervalOne,
      pedantEnabled: false,
    });
    if (prepare !== null) {
      prepare(fixture);
    }
    const script = [
      { text: directorReply },
      buildNarratorStreamEntry(AT_SUITE.NarratorSettle),
      buildBrainStreamEntry({ thoughts: AT_SUITE.ThoughtThinking, reply: AT_SUITE.LizeReply }),
    ];
    if (scribeText !== null) {
      script.push({ text: scribeText });
    }
    const { client, calls } = createScriptedClient(script, { store: fixture.store });
    const engine = new TurnEngine({
      store: fixture.store,
      client,
      scribeService: new ScribeService({ store: fixture.store, client }),
      modelCatalog: createContextCatalog(),
    });
    const events = [];
    const result = await engine.runTurn({
      campaignId: fixture.campaign.id,
      text,
      mode,
      emit: ({ event, data }) => {
        events.push({ event, data });
      },
    });
    return { fixture, result, calls, events };
  };

  /**
   * @param {object} fixture
   * @returns {{engine: TurnEngine, calls: Array<{payload: {messages: Array<{content: string}>}}>}}
   * @throws {TypeError | RangeError | Error}
   */
  const regenerationEngine = (fixture) => {
    const { client, calls } = createScriptedClient([
      { text: directorReply },
      buildNarratorStreamEntry(AT_SUITE.NarratorFirelight),
      buildBrainStreamEntry({ thoughts: AT_SUITE.ThoughtReady, reply: AT_SUITE.LizeReplyAlt }),
    ], { store: fixture.store });
    const engine = new TurnEngine({
      store: fixture.store,
      client,
      scribeService: new ScribeService({ store: fixture.store }),
      modelCatalog: createContextCatalog(),
    });
    return { engine, calls };
  };

  /**
   * @param {Array<{payload: {messages: Array<{content: string}>}}>} calls
   * @param {string} expectedDirectorBlock
   * @param {string} expectedThisTurn
   * @returns {void}
   * @throws {Error}
   */
  const assertTurnPrompts = (calls, expectedDirectorBlock, expectedThisTurn) => {
    assert.equal(calls.length, AT_SUITE.CallCountThree);
    const directorUserContent = calls[AT_SUITE.IndexZero].payload.messages[AT_SUITE.IndexOne].content;
    assert.equal(directorUserContent.includes(expectedDirectorBlock), true);
    for (const downstreamCall of calls.slice(AT_SUITE.IndexOne)) {
      const combined = downstreamCall.payload.messages
        .map((message) => message.content)
        .join(AT_SUITE.LineSeparator);
      assert.equal(combined.includes(expectedThisTurn), true);
    }
  };

  it('rejects non-null legacy narration on runTurn and keeps plain Narrator: and <narration> tags as literal player text', async () => {
    const fixture = createWorldFixture({ pedantEnabled: false });
    try {
      const { client, calls } = createScriptedClient([
        { text: directorReply },
        buildNarratorStreamEntry(AT_SUITE.NarratorSettle),
        buildBrainStreamEntry({ thoughts: AT_SUITE.ThoughtThinking, reply: AT_SUITE.LizeReply }),
        { text: directorReply },
        buildNarratorStreamEntry(AT_SUITE.NarratorSettle),
        buildBrainStreamEntry({ thoughts: AT_SUITE.ThoughtThinking, reply: AT_SUITE.LizeReply }),
      ], { store: fixture.store });
      const engine = new TurnEngine({
        store: fixture.store,
        client,
        scribeService: new ScribeService({ store: fixture.store }),
        modelCatalog: createContextCatalog(),
      });

      await assert.rejects(
        () => engine.runTurn({
          campaignId: fixture.campaign.id,
          text: AT_SUITE.LookAtHer,
          narration: AT_SUITE.LegacyNarrationValue,
        }),
        (error) => error instanceof RangeError && error.message === TurnEngine.Settings.NarrationRemovedMessage,
      );
      await assert.rejects(
        () => engine.runTurn({
          campaignId: fixture.campaign.id,
          text: AT_SUITE.LookAtHer,
          narration: AT_SUITE.EmptyText,
        }),
        RangeError,
      );
      assert.equal(calls.length, AT_SUITE.CallCountZero);

      const plainNarrator = await engine.runTurn({
        campaignId: fixture.campaign.id,
        text: AT_SUITE.PlainNarratorText,
        narration: null,
        mode: TurnMode.Normal,
      });
      assert.equal(plainNarrator.userTurn.mode, TurnMode.Normal);
      assert.equal(plainNarrator.userTurn.rawText, AT_SUITE.PlainNarratorText);
      assert.equal(plainNarrator.userTurn.beats.length, AT_SUITE.BeatCountOne);
      assert.equal(plainNarrator.userTurn.beats[AT_SUITE.IndexZero].speakerType, SpeakerType.Player);
      assert.equal(plainNarrator.userTurn.beats[AT_SUITE.IndexZero].speakerName, AT_SUITE.FrostName);
      assert.equal(plainNarrator.userTurn.beats[AT_SUITE.IndexZero].text, AT_SUITE.PlainNarratorText);

      const literalTag = await engine.runTurn({
        campaignId: fixture.campaign.id,
        text: AT_SUITE.LiteralNarrationTagText,
        mode: TurnMode.Normal,
      });
      assert.equal(literalTag.userTurn.mode, TurnMode.Normal);
      assert.equal(literalTag.userTurn.rawText, AT_SUITE.LiteralNarrationTagText);
      assert.equal(literalTag.userTurn.beats.length, AT_SUITE.BeatCountOne);
      assert.equal(literalTag.userTurn.beats[AT_SUITE.IndexZero].speakerType, SpeakerType.Player);
      assert.equal(literalTag.userTurn.beats[AT_SUITE.IndexZero].text, AT_SUITE.LiteralNarrationTagText);
    } finally {
      fixture.store.close();
    }
  });

  it('stores @: and @Narrator: beats with TurnMode.Narrator and keeps rawText verbatim through edit and regenerate', async () => {
    const rawMixedText = `${AT_SUITE.LookAtHer}${AT_SUITE.LineSeparator}${AT_SUITE.AtColonPrefix}${AT_SUITE.HairBlack}`;
    const { fixture, result } = await runAtTurn({ text: rawMixedText });
    try {
      assert.equal(result.userTurn.mode, TurnMode.Normal);
      assert.equal(result.userTurn.rawText, rawMixedText);
      assert.deepEqual(
        result.userTurn.beats.map((beat) => [beat.speakerType, beat.speakerName, beat.text, beat.seq]),
        [
          [SpeakerType.Player, AT_SUITE.FrostName, AT_SUITE.LookAtHer, AT_SUITE.SeqOne],
          [SpeakerType.Narrator, AT_SUITE.NarratorName, AT_SUITE.HairBlack, AT_SUITE.SeqTwo],
        ],
      );
      assert.deepEqual(
        result.userTurn.beats[AT_SUITE.IndexOne].witnessIds,
        result.userTurn.beats[AT_SUITE.IndexZero].witnessIds,
      );
      assert.equal(result.userTurn.beats[AT_SUITE.IndexOne].mindPacket, null);

      regenerationEngine(fixture).engine.editTurn({
        campaignId: fixture.campaign.id,
        turnId: result.userTurn.id,
        beatId: result.userTurn.beats[AT_SUITE.IndexZero].id,
        text: AT_SUITE.LookAtHerAgain,
      });

      const savedPlayerTurn = fixture.store.getTurn(fixture.campaign.id, result.userTurn.id);
      assert.deepEqual(
        savedPlayerTurn.beats.map((beat) => [beat.speakerType, beat.speakerName, beat.text]),
        [
          [SpeakerType.Player, AT_SUITE.FrostName, AT_SUITE.LookAtHerAgain],
          [SpeakerType.Narrator, AT_SUITE.NarratorName, AT_SUITE.HairBlack],
        ],
      );
      let previousAssistantId = result.assistantTurn.id;
      for (let round = AT_SUITE.IndexZero; round < AT_SUITE.RoundCountTwo; round += 1) {
        const { engine, calls } = regenerationEngine(fixture);
        const regenerated = await engine.regenerateLastTurn({ campaignId: fixture.campaign.id });

        assertTurnPrompts(
          calls,
          `${AT_SUITE.ModePrefix}${TurnMode.Normal}${AT_SUITE.LineSeparator}${AT_SUITE.FrostName}: ${AT_SUITE.LookAtHerAgain}${AT_SUITE.LineSeparator}${HistoryMessageText.speakerLine(SpeakerLabel.PlayerNarratorName, AT_SUITE.HairBlack)}`,
          `${AT_SUITE.FrostName}: ${AT_SUITE.LookAtHerAgain}${AT_SUITE.LineSeparator}${HistoryMessageText.speakerLine(SpeakerLabel.PlayerNarratorName, AT_SUITE.HairBlack)}`,
        );
        assert.deepEqual(fixture.store.getTurn(fixture.campaign.id, result.userTurn.id), savedPlayerTurn);
        assert.deepEqual(regenerated.userTurn, savedPlayerTurn);
        assert.notEqual(regenerated.assistantTurn.id, previousAssistantId);
        previousAssistantId = regenerated.assistantTurn.id;
        assert.equal(fixture.store.getTurn(fixture.campaign.id, result.assistantTurn.id), null);
        assert.equal(regenerated.assistantTurn.seq, result.userTurn.seq + AT_SUITE.SeqOne);
      }

      const narratorOnly = await runAtTurn({
        text: `${AT_SUITE.AtNarratorPrefix}${AT_SUITE.RainFalls}`,
        mode: TurnMode.Normal,
      });
      try {
        assert.equal(narratorOnly.result.userTurn.mode, TurnMode.Narrator);
        assert.equal(narratorOnly.result.userTurn.rawText, `${AT_SUITE.AtNarratorPrefix}${AT_SUITE.RainFalls}`);
        assert.deepEqual(
          narratorOnly.result.userTurn.beats.map((beat) => [beat.speakerType, beat.text]),
          [[SpeakerType.Narrator, AT_SUITE.RainFalls]],
        );
      } finally {
        narratorOnly.fixture.store.close();
      }
    } finally {
      fixture.store.close();
    }
  });

  it('regenerates a Zeta-shaped player turn with several beats and speakers unchanged', async () => {
    const fixture = createWorldFixture({ scribeInterval: AT_SUITE.ScribeIntervalTen, pedantEnabled: false });
    try {
      const { store, campaign, frost, lize } = fixture;
      const witnessIds = [frost.id, lize.id];
      const sceneState = { ...campaign.sceneState, presentIds: witnessIds };
      const zetaRawText = [AT_SUITE.ZetaLineOne, AT_SUITE.RainFalls, AT_SUITE.ZetaLineThree].join(
        AT_SUITE.ParagraphSeparator,
      );
      const imported = store.importTurns(campaign.id, [
        {
          role: TurnRole.User,
          mode: TurnMode.Normal,
          rawText: zetaRawText,
          sceneNumber: AT_SUITE.SeqOne,
          witnessIds,
          sceneStateBefore: sceneState,
          sceneStateAfter: sceneState,
          beats: [
            { speakerType: SpeakerType.Player, characterId: frost.id, speakerName: AT_SUITE.FrostName, text: AT_SUITE.ZetaLineOne },
            { speakerType: SpeakerType.Narrator, characterId: null, speakerName: AT_SUITE.NarratorName, text: AT_SUITE.RainFalls },
            { speakerType: SpeakerType.Player, characterId: frost.id, speakerName: AT_SUITE.FrostName, text: AT_SUITE.ZetaLineThree },
          ],
        },
        {
          role: TurnRole.Assistant,
          mode: TurnMode.Normal,
          rawText: AT_SUITE.ZetaAssistantText,
          sceneNumber: AT_SUITE.SeqOne,
          witnessIds,
          sceneStateBefore: sceneState,
          sceneStateAfter: sceneState,
          beats: [{ speakerType: SpeakerType.Character, characterId: lize.id, speakerName: AT_SUITE.LizeName, text: AT_SUITE.ZetaAssistantText }],
        },
      ]);
      const saved = store.getTurn(campaign.id, imported[AT_SUITE.IndexZero].id);
      const { engine, calls } = regenerationEngine(fixture);
      const regenerated = await engine.regenerateLastTurn({ campaignId: campaign.id });

      const expectedLines = [
        `${AT_SUITE.FrostName}: ${AT_SUITE.ZetaLineOne}`,
        HistoryMessageText.speakerLine(SpeakerLabel.PlayerNarratorName, AT_SUITE.RainFalls),
        `${AT_SUITE.FrostName}: ${AT_SUITE.ZetaLineThree}`,
      ].join(AT_SUITE.LineSeparator);
      assertTurnPrompts(
        calls,
        `${AT_SUITE.ModePrefix}${TurnMode.Normal}${AT_SUITE.LineSeparator}${expectedLines}`,
        expectedLines,
      );
      assert.deepEqual(store.getTurn(campaign.id, imported[AT_SUITE.IndexZero].id), saved);
      assert.equal(saved.beats.length, AT_SUITE.BeatCountThree);
      assert.equal(store.getTurn(campaign.id, imported[AT_SUITE.IndexOne].id), null);
      assert.equal(regenerated.assistantTurn.beats.some((beat) => beat.text.includes(AT_SUITE.ZetaRegenCheck)), true);
    } finally {
      fixture.store.close();
    }
  });

  it('decides a fact the Scribe takes from an @: narration beat: black in force, card red Reported', async () => {
    const { fixture, events } = await runAtTurn({
      text: `${AT_SUITE.LookAtHer}${AT_SUITE.LineSeparator}${AT_SUITE.AtColonPrefix}${AT_SUITE.LizeHairBlack}`,
      scribeText: [AT_SUITE.ScribeHeader, AT_SUITE.ScribeFactLine].join(AT_SUITE.LineSeparator),
      prepare: ({ store, campaign, frost, lize, viola, collette, mirra, kira, maya }) => {
        const log = ScribeLogCore.create();
        let state = ScribeReplay.run(log, []);
        for (const character of [frost, lize, viola, collette, mirra, kira, maya]) {
          ScribeLogCore.syncCharacterSubject(log, state, {
            subjectId: character.scribeSubjectId,
            name: character.name,
            aliases: character.aliases,
          });
          state = ScribeReplay.run(log, []);
        }
        ScribeLogCore.rule(log, state, {
          type: ScribeLogCore.Ruling.AddFact,
          subject: lize.scribeSubjectId,
          category: ScribeCategory.Names.Hair,
          target: null,
          text: AT_SUITE.CardHairRed,
          hidden: false,
          cite: null,
          position: AT_SUITE.IndexZero,
          decided: true,
        });
        store.saveScribeBook(campaign.id, { bookJson: JSON.stringify(log), lastTurnSeq: AT_SUITE.IndexZero, dirty: false });
      },
    });
    try {
      assert.deepEqual(events.filter((entry) => entry.event === TurnEngine.Settings.Event.Warning), []);
      const loaded = new ScribeService({ store: fixture.store }).loadState(fixture.campaign.id);
      const hair = Object.fromEntries(
        loaded.state.facts.filter((fact) => fact.category === ScribeCategory.Names.Hair).map((fact) => [fact.text, fact.status]),
      );

      assert.deepEqual(hair, {
        [AT_SUITE.CardHairRed]: ScribeReplay.Status.Reported,
        [AT_SUITE.FactBlackDyed]: ScribeReplay.Status.InForce,
      });
      const narrationMessage = loaded.messages.find((message) => message.position === AT_SUITE.SeqOne);
      assert.deepEqual(
        narrationMessage.blocks.map((block) => block.role),
        [AT_SUITE.BlockRolePlayer, AT_SUITE.BlockRoleNarrator],
      );
    } finally {
      fixture.store.close();
    }
  });

  it('executes the spec five-line example end-to-end with per-beat witnesses, away isolation, Brain coverage, HistoryWindow, and ScribeIntakeAdapter', async () => {
    const fixture = createWorldFixture({
      scribeInterval: AT_SUITE.ScribeIntervalTen,
      pedantEnabled: false,
      models: { brainRound: AT_SUITE.BrainModel, scribe: AT_SUITE.ScribeModel },
    });
    try {
      const { store, campaign, frost, lize, viola } = fixture;
      const fiveLineText = [
        `${AT_SUITE.AtColonPrefix}${AT_SUITE.SpecOne}`,
        `@${AT_SUITE.FrostName}: ${AT_SUITE.SpecTwo}`,
        `@${AT_SUITE.WalkOnSword}: ${AT_SUITE.SpecThree}`,
        `${AT_SUITE.AtNarratorPrefix}${AT_SUITE.SpecFour}`,
        `@${AT_SUITE.ViolaName}: ${AT_SUITE.SpecFive}`,
      ].join(AT_SUITE.LineSeparator);

      const { client, calls } = createScriptedClient([
        { text: directorReply },
        buildNarratorStreamEntry(AT_SUITE.NarratorSettle),
        buildBrainStreamEntry({ thoughts: AT_SUITE.ThoughtDuel, reply: AT_SUITE.LizeReply }),
        { text: directorReply },
        buildNarratorStreamEntry(AT_SUITE.NarratorFirelight),
        buildBrainStreamEntry({ thoughts: AT_SUITE.ThoughtRoundTwo, reply: AT_SUITE.LizeReplyAlt }),
        { text: AT_SUITE.BrainNoneReply },
        { text: AT_SUITE.BrainNoneReply },
      ], { store });

      const scribeService = new ScribeService({ store, client });
      const engine = new TurnEngine({
        store,
        client,
        scribeService,
        modelCatalog: createContextCatalog(),
      });

      const firstResult = await engine.runTurn({
        campaignId: campaign.id,
        text: fiveLineText,
        mode: TurnMode.Normal,
      });

      assert.equal(firstResult.userTurn.rawText, fiveLineText);
      assert.equal(firstResult.userTurn.mode, TurnMode.Normal);
      assert.equal(firstResult.userTurn.beats.length, AT_SUITE.BeatCountFive);
      assert.deepEqual(
        firstResult.userTurn.beats.map((beat) => ({
          seq: beat.seq,
          speakerType: beat.speakerType,
          characterId: beat.characterId,
          speakerName: beat.speakerName,
          text: beat.text,
        })),
        [
          {
            seq: AT_SUITE.SeqOne,
            speakerType: SpeakerType.Narrator,
            characterId: null,
            speakerName: AT_SUITE.NarratorName,
            text: AT_SUITE.SpecOne,
          },
          {
            seq: AT_SUITE.SeqTwo,
            speakerType: SpeakerType.Player,
            characterId: frost.id,
            speakerName: AT_SUITE.FrostName,
            text: AT_SUITE.SpecTwo,
          },
          {
            seq: AT_SUITE.SeqThree,
            speakerType: SpeakerType.Character,
            characterId: null,
            speakerName: AT_SUITE.WalkOnSword,
            text: AT_SUITE.SpecThree,
          },
          {
            seq: AT_SUITE.SeqFour,
            speakerType: SpeakerType.Narrator,
            characterId: null,
            speakerName: AT_SUITE.NarratorName,
            text: AT_SUITE.SpecFour,
          },
          {
            seq: AT_SUITE.BeatCountFive,
            speakerType: SpeakerType.Character,
            characterId: viola.id,
            speakerName: AT_SUITE.ViolaName,
            text: AT_SUITE.SpecFive,
          },
        ],
      );

      for (const sceneBeatIndex of AT_SUITE.SceneBeatIndices) {
        assert.deepEqual([...firstResult.userTurn.beats[sceneBeatIndex].witnessIds].sort(), [frost.id, lize.id].sort());
      }
      assert.deepEqual(firstResult.userTurn.beats[AT_SUITE.IndexFour].witnessIds, [viola.id]);
      assert.deepEqual([...firstResult.userTurn.witnessIds].sort(), [frost.id, lize.id, viola.id].sort());

      const directorSystem = calls[AT_SUITE.IndexZero].payload.messages[AT_SUITE.IndexZero].content;
      assert.equal(directorSystem.includes(AT_SUITE.DirectorRuleOneAway), true);
      assert.equal(directorSystem.includes(AT_SUITE.DirectorRuleFourText), true);
      assert.equal(directorSystem.includes(AT_SUITE.DirectorRuleTenText), true);

      const directorUser = calls[AT_SUITE.IndexZero].payload.messages[AT_SUITE.IndexOne].content;
      const expectedDirectorInput = [
        `${AT_SUITE.InputHeader}${AT_SUITE.ModePrefix}${TurnMode.Normal}`,
        HistoryMessageText.speakerLine(SpeakerLabel.PlayerNarratorName, AT_SUITE.SpecOne),
        `${AT_SUITE.FrostName}: ${AT_SUITE.SpecTwo}`,
        `${AT_SUITE.WalkOnSword}: ${AT_SUITE.SpecThree}`,
        HistoryMessageText.speakerLine(SpeakerLabel.PlayerNarratorName, AT_SUITE.SpecFour),
        `${AT_SUITE.ViolaName}${AT_SUITE.AwaySuffix}: ${AT_SUITE.SpecFive}`,
      ].join(AT_SUITE.LineSeparator);
      assert.equal(directorUser.includes(expectedDirectorInput), true);

      const narratorUser = calls[AT_SUITE.IndexOne].payload.messages[AT_SUITE.IndexOne].content;
      const lizeBrainUser = calls[AT_SUITE.IndexTwo].payload.messages[AT_SUITE.IndexOne].content;
      for (const inScenePrompt of [narratorUser, lizeBrainUser]) {
        assert.equal(inScenePrompt.includes(AT_SUITE.SpecOne), true);
        assert.equal(inScenePrompt.includes(AT_SUITE.SpecTwo), true);
        assert.equal(inScenePrompt.includes(AT_SUITE.SpecThree), true);
        assert.equal(inScenePrompt.includes(AT_SUITE.SpecFour), true);
        assert.equal(inScenePrompt.includes(AT_SUITE.SpecFiveSecretFragment), false);
        assert.equal(inScenePrompt.includes(`${AT_SUITE.ViolaName}:`), false);
      }

      const secondResult = await engine.runTurn({
        campaignId: campaign.id,
        text: AT_SUITE.FollowUpText,
        mode: TurnMode.Normal,
      });
      assert.equal(secondResult.assistantTurn.seq, AT_SUITE.SeqFour);

      const turnTwoLizePrompt = calls[AT_SUITE.IndexFive].payload.messages[AT_SUITE.IndexOne].content;
      assert.equal(turnTwoLizePrompt.includes(AT_SUITE.SpecTwo), true);
      assert.equal(turnTwoLizePrompt.includes(AT_SUITE.SpecFiveSecretFragment), false);

      const frostHistory = HistoryWindow.build({
        turns: [firstResult.userTurn, firstResult.assistantTurn],
        characterId: frost.id,
        maxTurns: AT_SUITE.HistoryMaxTen,
        budget: RequestBudget.create({
          contextLength: null,
          replyReserve: AT_SUITE.DefaultReplyReserve,
          charsPerToken: RequestBudget.StartingCharsPerToken,
        }),
      });
      assert.equal(frostHistory.text.includes(AT_SUITE.SpecTwo), true);
      assert.equal(frostHistory.text.includes(AT_SUITE.SpecFiveSecretFragment), false);

      const brainPage = store.listBrainCharacters(campaign.id);
      const violaCoverage = brainPage.items.find((item) => item.characterId === viola.id);
      const lizeCoverage = brainPage.items.find((item) => item.characterId === lize.id);
      assert.equal(violaCoverage.newTurns, AT_SUITE.NewTurnsOne);
      assert.equal(violaCoverage.covered, true);
      assert.equal(lizeCoverage.newTurns, AT_SUITE.NewTurnsFour);
      assert.equal(lizeCoverage.covered, true);

      const modelAvailability = {
        /**
         * @returns {null}
         */
        blockingMessage() {
          return null;
        },
      };
      const brainRoundService = new BrainRoundService({
        store,
        client,
        scribeService,
        modelCatalog: createContextCatalog(),
        modelAvailability,
      });
      await brainRoundService.run({ campaignId: campaign.id, characterIds: [lize.id, viola.id] });

      const lizeRoundPrompt = calls[AT_SUITE.IndexSix].payload.messages[AT_SUITE.IndexOne].content;
      const violaRoundPrompt = calls[AT_SUITE.IndexSeven].payload.messages[AT_SUITE.IndexOne].content;
      assert.equal(lizeRoundPrompt.includes(AT_SUITE.SpecTwo), true);
      assert.equal(lizeRoundPrompt.includes(AT_SUITE.SpecFiveSecretFragment), false);
      assert.equal(violaRoundPrompt.includes(AT_SUITE.SpecFiveSecretFragment), true);
      assert.equal(violaRoundPrompt.includes(AT_SUITE.SpecTwo), false);

      const intake = ScribeIntakeAdapter.fromTurns([firstResult.userTurn], {
        playerCharacterId: frost.id,
        playerName: frost.name,
      });
      assert.equal(intake.messages.length, AT_SUITE.BeatCountOne);
      assert.equal(intake.messages[AT_SUITE.IndexZero].blocks.length, AT_SUITE.BlockCountFive);
      for (const sceneBlockIndex of AT_SUITE.SceneBeatIndices) {
        assert.equal(intake.messages[AT_SUITE.IndexZero].blocks[sceneBlockIndex].witnessIds.includes(viola.id), false);
      }
      assert.deepEqual(intake.messages[AT_SUITE.IndexZero].blocks[AT_SUITE.IndexFour].witnessIds, [viola.id]);
    } finally {
      fixture.store.close();
    }
  });

  it('keeps explicit @Frost: as a player beat on Director cut-away while converting unmarked text to TurnMode.Narrator', async () => {
    const fixture = createWorldFixture({ pedantEnabled: false });
    try {
      const { store, campaign, frost, lize } = fixture;
      const cutAwayDirectorReply = buildTaggedDirectorPlan({
        sceneChanged: true,
        location: AT_SUITE.CutAwayLocation,
        timeLabel: AT_SUITE.CutAwayTime,
        sceneType: SceneType.Public,
        userInputKind: Director.Settings.InputKind.NarratorDirection,
        presentSlugs: [AT_SUITE.LizeSlug],
        offscreenNotes: { [AT_SUITE.FrostSlug]: AT_SUITE.CutAwayOffscreenFrost },
        pacing: Director.Settings.Pacing.FocusedOne,
        responders: [{ slug: AT_SUITE.LizeSlug, beatGoal: AT_SUITE.DirectorGoalReact }],
        narratorDirective: AT_SUITE.CutAwayDirective,
      });
      const { client } = createScriptedClient([
        { text: cutAwayDirectorReply },
        buildNarratorStreamEntry(AT_SUITE.NarratorSettle),
        buildBrainStreamEntry({ thoughts: AT_SUITE.CutAwayThoughtsOne, reply: AT_SUITE.LizeReply }),
        { text: cutAwayDirectorReply },
        buildNarratorStreamEntry(AT_SUITE.NarratorFirelight),
        buildBrainStreamEntry({ thoughts: AT_SUITE.CutAwayThoughtsTwo, reply: AT_SUITE.LizeReplyAlt }),
      ], { store });

      const engine = new TurnEngine({
        store,
        client,
        scribeService: new ScribeService({ store }),
        modelCatalog: createContextCatalog(),
      });

      const unmarkedCutAway = await engine.runTurn({
        campaignId: campaign.id,
        text: AT_SUITE.CutAwayUnmarked,
        mode: TurnMode.Normal,
      });
      assert.equal(unmarkedCutAway.userTurn.mode, TurnMode.Narrator);
      assert.equal(unmarkedCutAway.assistantTurn.mode, TurnMode.Narrator);
      assert.equal(unmarkedCutAway.userTurn.beats.length, AT_SUITE.BeatCountOne);
      assert.equal(unmarkedCutAway.userTurn.beats[AT_SUITE.IndexZero].speakerType, SpeakerType.Narrator);
      assert.equal(unmarkedCutAway.userTurn.beats[AT_SUITE.IndexZero].characterId, null);
      assert.equal(unmarkedCutAway.userTurn.beats[AT_SUITE.IndexZero].speakerName, AT_SUITE.NarratorName);
      assert.equal(unmarkedCutAway.userTurn.witnessIds.includes(frost.id), false);
      assert.deepEqual(unmarkedCutAway.userTurn.witnessIds, [lize.id]);

      const explicitCutAway = await engine.runTurn({
        campaignId: campaign.id,
        text: AT_SUITE.CutAwayExplicitFrost,
        mode: TurnMode.Normal,
      });
      assert.equal(explicitCutAway.userTurn.mode, TurnMode.Normal);
      assert.equal(explicitCutAway.assistantTurn.mode, TurnMode.Normal);
      assert.equal(explicitCutAway.userTurn.beats.length, AT_SUITE.BeatCountTwo);
      assert.equal(explicitCutAway.userTurn.beats[AT_SUITE.IndexZero].speakerType, SpeakerType.Player);
      assert.equal(explicitCutAway.userTurn.beats[AT_SUITE.IndexZero].characterId, frost.id);
      assert.equal(explicitCutAway.userTurn.beats[AT_SUITE.IndexZero].speakerName, AT_SUITE.FrostName);
      assert.equal(explicitCutAway.userTurn.beats[AT_SUITE.IndexZero].text, AT_SUITE.CutAwayFrostLine);
      assert.equal(explicitCutAway.userTurn.beats[AT_SUITE.IndexOne].speakerType, SpeakerType.Character);
      assert.equal(explicitCutAway.userTurn.beats[AT_SUITE.IndexOne].characterId, lize.id);
      assert.equal(explicitCutAway.userTurn.beats[AT_SUITE.IndexOne].text, AT_SUITE.CutAwayLizeLine);
    } finally {
      fixture.store.close();
    }
  });

  it('regenerates a multi-beat turn with an absent beat using identical Director turnInput and excluding the absent beat from in-scene prompts', async () => {
    const fixture = createWorldFixture({ pedantEnabled: false });
    try {
      const { store, campaign, frost, lize, viola } = fixture;
      const mixedText = `@${AT_SUITE.FrostName}: ${AT_SUITE.RegenFrostLine}${AT_SUITE.LineSeparator}@${AT_SUITE.ViolaName}: ${AT_SUITE.RegenViolaLine}`;
      const { client, calls } = createScriptedClient([
        { text: directorReply },
        buildNarratorStreamEntry(AT_SUITE.NarratorSettle),
        buildBrainStreamEntry({ thoughts: AT_SUITE.RegenThoughtsOne, reply: AT_SUITE.LizeReply }),
        { text: directorReply },
        buildNarratorStreamEntry(AT_SUITE.NarratorFirelight),
        buildBrainStreamEntry({ thoughts: AT_SUITE.RegenThoughtsTwo, reply: AT_SUITE.LizeReplyAlt }),
      ], { store });

      const engine = new TurnEngine({
        store,
        client,
        scribeService: new ScribeService({ store }),
        modelCatalog: createContextCatalog(),
      });

      const initialResult = await engine.runTurn({
        campaignId: campaign.id,
        text: mixedText,
        mode: TurnMode.Normal,
      });
      const regenResult = await engine.regenerateLastTurn({ campaignId: campaign.id });

      const expectedDirectorBlock = [
        `${AT_SUITE.InputHeader}${AT_SUITE.ModePrefix}${TurnMode.Normal}`,
        `${AT_SUITE.FrostName}: ${AT_SUITE.RegenFrostLine}`,
        `${AT_SUITE.ViolaName}${AT_SUITE.AwaySuffix}: ${AT_SUITE.RegenViolaLine}`,
      ].join(AT_SUITE.LineSeparator);
      assert.equal(calls[AT_SUITE.IndexZero].payload.messages[AT_SUITE.IndexOne].content.includes(expectedDirectorBlock), true);
      assert.equal(calls[AT_SUITE.IndexThree].payload.messages[AT_SUITE.IndexOne].content.includes(expectedDirectorBlock), true);

      for (const downstreamIndex of AT_SUITE.RegenDownstreamIndices) {
        const promptContent = calls[downstreamIndex].payload.messages[AT_SUITE.IndexOne].content;
        assert.equal(promptContent.includes(AT_SUITE.RegenFrostLine), true);
        assert.equal(promptContent.includes(AT_SUITE.RegenViolaLine), false);
      }

      assert.deepEqual(regenResult.userTurn, initialResult.userTurn);
      assert.deepEqual(regenResult.userTurn.beats[AT_SUITE.IndexOne].witnessIds, [viola.id]);
      assert.deepEqual([...regenResult.userTurn.beats[AT_SUITE.IndexZero].witnessIds].sort(), [frost.id, lize.id].sort());
    } finally {
      fixture.store.close();
    }
  });

  it('completes an all-absent-beat turn cleanly without crashing or leaking to in-scene replies', async () => {
    const fixture = createWorldFixture({ pedantEnabled: false });
    try {
      const { store, campaign, viola } = fixture;
      const { client, calls } = createScriptedClient([
        { text: directorReply },
        buildNarratorStreamEntry(AT_SUITE.NarratorSettle),
        buildBrainStreamEntry({ thoughts: AT_SUITE.AllAbsentThoughts, reply: AT_SUITE.LizeReply }),
      ], { store });

      const engine = new TurnEngine({
        store,
        client,
        scribeService: new ScribeService({ store }),
        modelCatalog: createContextCatalog(),
      });

      const result = await engine.runTurn({
        campaignId: campaign.id,
        text: AT_SUITE.AllAbsentText,
        mode: TurnMode.Normal,
      });

      assert.equal(result.userTurn.rawText, AT_SUITE.AllAbsentText);
      assert.equal(result.userTurn.beats.length, AT_SUITE.BeatCountOne);
      assert.equal(result.userTurn.beats[AT_SUITE.IndexZero].speakerType, SpeakerType.Character);
      assert.equal(result.userTurn.beats[AT_SUITE.IndexZero].characterId, viola.id);
      assert.equal(result.userTurn.beats[AT_SUITE.IndexZero].text, AT_SUITE.AllAbsentBody);
      assert.deepEqual(result.userTurn.beats[AT_SUITE.IndexZero].witnessIds, [viola.id]);
      assert.deepEqual(result.userTurn.witnessIds, [viola.id]);

      const expectedDirectorBlock = `${AT_SUITE.InputHeader}${AT_SUITE.ModePrefix}${TurnMode.Normal}${AT_SUITE.LineSeparator}${AT_SUITE.ViolaName}${AT_SUITE.AwaySuffix}: ${AT_SUITE.AllAbsentBody}`;
      assert.equal(calls[AT_SUITE.IndexZero].payload.messages[AT_SUITE.IndexOne].content.includes(expectedDirectorBlock), true);

      const narratorUserPrompt = calls[AT_SUITE.IndexOne].payload.messages[AT_SUITE.IndexOne].content;
      const lizeUserPrompt = calls[AT_SUITE.IndexTwo].payload.messages[AT_SUITE.IndexOne].content;
      assert.equal(narratorUserPrompt.includes(AT_SUITE.ThisTurnOpenTag), false);
      assert.equal(narratorUserPrompt.includes(AT_SUITE.AllAbsentBody), false);
      assert.equal(lizeUserPrompt.includes(AT_SUITE.AllAbsentBody), false);
    } finally {
      fixture.store.close();
    }
  });

  it('synthesizes EncounterFallbackText on blank Encounter mode turns', async () => {
    const fixture = createWorldFixture({ pedantEnabled: false });
    try {
      const { store, campaign, frost } = fixture;
      const { client, calls } = createScriptedClient([
        { text: directorReply },
        buildNarratorStreamEntry(AT_SUITE.NarratorSettle),
        buildBrainStreamEntry({ thoughts: AT_SUITE.EncounterThoughts, reply: AT_SUITE.LizeReply }),
      ], { store });

      const engine = new TurnEngine({
        store,
        client,
        scribeService: new ScribeService({ store }),
        modelCatalog: createContextCatalog(),
      });

      const result = await engine.runTurn({
        campaignId: campaign.id,
        text: AT_SUITE.BlankSpaces,
        mode: TurnMode.Encounter,
      });

      assert.equal(result.userTurn.mode, TurnMode.Encounter);
      assert.equal(result.userTurn.rawText, TurnEngine.Settings.EncounterFallbackText);
      assert.equal(result.userTurn.beats.length, AT_SUITE.BeatCountOne);
      assert.equal(result.userTurn.beats[AT_SUITE.IndexZero].speakerType, SpeakerType.Player);
      assert.equal(result.userTurn.beats[AT_SUITE.IndexZero].characterId, frost.id);
      assert.equal(result.userTurn.beats[AT_SUITE.IndexZero].text, TurnEngine.Settings.EncounterFallbackText);

      const expectedDirectorBlock = `${AT_SUITE.InputHeader}${AT_SUITE.ModePrefix}${TurnMode.Encounter}${AT_SUITE.LineSeparator}${AT_SUITE.FrostName}: ${TurnEngine.Settings.EncounterFallbackText}`;
      assert.equal(calls[AT_SUITE.IndexZero].payload.messages[AT_SUITE.IndexOne].content.includes(expectedDirectorBlock), true);
    } finally {
      fixture.store.close();
    }
  });

  it('isolates private-scene Scribe memory and StorySlice views in both directions for away beats', async () => {
    const fixture = createWorldFixture({ scribeInterval: AT_SUITE.ScribeIntervalOne, pedantEnabled: false });
    try {
      const { store, campaign, frost, lize, viola } = fixture;
      const log = ScribeLogCore.create();
      let initialState = ScribeReplay.run(log, []);
      for (const character of [frost, lize, viola]) {
        ScribeLogCore.syncCharacterSubject(log, initialState, {
          subjectId: character.scribeSubjectId,
          name: character.name,
          aliases: character.aliases,
        });
        initialState = ScribeReplay.run(log, []);
      }
      store.saveScribeBook(campaign.id, { bookJson: JSON.stringify(log), lastTurnSeq: AT_SUITE.IndexZero, dirty: false });

      const { client, calls } = createScriptedClient([
        { text: directorReply },
        buildNarratorStreamEntry(AT_SUITE.NarratorSettle),
        buildBrainStreamEntry({ thoughts: AT_SUITE.ThoughtThinking, reply: AT_SUITE.LizeReply }),
        { text: AT_SUITE.PrivateScribeFacts },
      ], { store });

      const scribeService = new ScribeService({ store, client });
      const engine = new TurnEngine({
        store,
        client,
        scribeService,
        modelCatalog: createContextCatalog(),
      });

      const mixedInput = `${AT_SUITE.AtColonPrefix}${AT_SUITE.LizeHairBlack}${AT_SUITE.LineSeparator}@${AT_SUITE.ViolaName}: ${AT_SUITE.PrivateAwayLine}`;
      await engine.runTurn({
        campaignId: campaign.id,
        text: mixedInput,
        mode: TurnMode.Normal,
      });

      const scribePrompt = calls[AT_SUITE.IndexThree].payload.messages[AT_SUITE.IndexOne].content;
      assert.equal(scribePrompt.includes(AT_SUITE.LizeHairBlack), true);
      assert.equal(scribePrompt.includes(AT_SUITE.PrivateAwayFragment), false);

      const loaded = scribeService.loadState(campaign.id);
      const sceneAtOne = ScribeKnowledge.sceneAt(loaded.state, AT_SUITE.SeqOne);
      assert.notEqual(sceneAtOne, null);
      const presentSubjectsAtOne = sceneAtOne.present
        .filter((entry) => ScribeKnowledge.within(entry, AT_SUITE.SeqOne))
        .map((entry) => entry.subject);
      assert.equal(presentSubjectsAtOne.includes(frost.scribeSubjectId), true);
      assert.equal(presentSubjectsAtOne.includes(lize.scribeSubjectId), true);
      assert.equal(presentSubjectsAtOne.includes(viola.scribeSubjectId), false);

      assert.equal(loaded.messages[AT_SUITE.IndexZero].text.includes(AT_SUITE.LizeHairBlack), true);
      assert.equal(loaded.messages[AT_SUITE.IndexZero].text.includes(AT_SUITE.PrivateAwayFragment), false);

      const sliceBudget = RequestBudget.create({
        contextLength: null,
        replyReserve: AT_SUITE.DefaultReplyReserve,
        charsPerToken: RequestBudget.StartingCharsPerToken,
      });
      const sliceScene = {
        location: campaign.sceneState.location,
        day: campaign.sceneState.day,
        timeLabel: campaign.sceneState.timeLabel,
        sceneType: campaign.sceneState.sceneType,
        situation: AT_SUITE.PrivateSliceSituation,
      };
      const violaSlice = StorySlice.build({
        state: loaded.state,
        viewer: { omniscient: false, subjectId: viola.scribeSubjectId, characterId: viola.id },
        scene: sliceScene,
        presentSubjectIds: [frost.scribeSubjectId, lize.scribeSubjectId],
        budget: sliceBudget,
      });
      const lizeSlice = StorySlice.build({
        state: loaded.state,
        viewer: { omniscient: false, subjectId: lize.scribeSubjectId, characterId: lize.id },
        scene: sliceScene,
        presentSubjectIds: [frost.scribeSubjectId, lize.scribeSubjectId],
        budget: sliceBudget,
      });

      assert.equal(violaSlice.text.includes(AT_SUITE.FactBlackDyed), false);
      assert.equal(lizeSlice.text.includes(AT_SUITE.PrivateAwayFragment), false);
    } finally {
      fixture.store.close();
    }
  });

  it('omits prior away beats from Turn 2 Narrator history messages and Director glossaryHaystack while labeling them in Director RECENT TURNS', async () => {
    const fixture = createWorldFixture({ scribeInterval: AT_SUITE.ScribeIntervalTen, pedantEnabled: false });
    try {
      const { store, campaign } = fixture;
      store.createGlossaryEntry(campaign.id, {
        term: AT_SUITE.GlossaryTermBelladonna,
        aliases: [],
        definition: AT_SUITE.GlossaryDefBelladonna,
        alwaysActive: false,
      });

      const { client, calls } = createScriptedClient([
        { text: directorReply },
        buildNarratorStreamEntry(AT_SUITE.NarratorSettle),
        buildBrainStreamEntry({ thoughts: AT_SUITE.ThoughtThinking, reply: AT_SUITE.LizeReply }),
        { text: directorReply },
        buildNarratorStreamEntry(AT_SUITE.NarratorFirelight),
        buildBrainStreamEntry({ thoughts: AT_SUITE.ThoughtReady, reply: AT_SUITE.LizeReplyAlt }),
      ], { store });

      const engine = new TurnEngine({
        store,
        client,
        scribeService: new ScribeService({ store }),
        modelCatalog: createContextCatalog(),
      });

      await engine.runTurn({
        campaignId: campaign.id,
        text: `@${AT_SUITE.FrostName}: ${AT_SUITE.TurnOneShutterLine}${AT_SUITE.LineSeparator}@${AT_SUITE.ViolaName}: ${AT_SUITE.TurnOneAwayBelladonna}`,
        mode: TurnMode.Normal,
      });
      await engine.runTurn({
        campaignId: campaign.id,
        text: AT_SUITE.TurnTwoShutterQuestion,
        mode: TurnMode.Normal,
      });

      const turnTwoDirectorPrompt = calls[AT_SUITE.IndexThree].payload.messages[AT_SUITE.IndexOne].content;
      assert.equal(
        turnTwoDirectorPrompt.includes(`${AT_SUITE.ViolaName}${AT_SUITE.AwaySuffix}: ${AT_SUITE.TurnOneAwayBelladonna}`),
        true,
      );
      assert.equal(turnTwoDirectorPrompt.includes(AT_SUITE.GlossaryDefBelladonna), false);

      const turnTwoNarratorMessages = calls[AT_SUITE.IndexFour].payload.messages;
      const historyMessages = NarratorMessageShape.history(turnTwoNarratorMessages);
      const turnTwoNarratorFinalUser = NarratorMessageShape.finalUserContent(turnTwoNarratorMessages);
      assert.equal(historyMessages.length >= AT_SUITE.IndexTwo, true);
      assert.equal(historyMessages.some((message) => message.content.includes(AT_SUITE.TurnOneShutterLine)), true);
      assert.equal(
        turnTwoNarratorMessages.every((message) => !message.content.includes(AT_SUITE.TurnOneAwayBelladonna)),
        true,
      );
      assert.equal(turnTwoNarratorFinalUser.includes(AT_SUITE.GlossaryDefBelladonna), false);

      NarratorMessageShape.assertAlternates(turnTwoNarratorMessages);

      const turnOneAssistant = store.listTurns(campaign.id).items.find((turn) => turn.seq === AT_SUITE.SeqTwo);
      const lizeBeat = turnOneAssistant.beats.find((beat) => beat.speakerName === fixture.lize.name);
      const assistantHistoryMessage = historyMessages.find((message) => message.role === TurnRole.Assistant);
      assert.equal(assistantHistoryMessage.content.includes(lizeBeat.text), false);
      assert.equal(assistantHistoryMessage.content.includes(`<${Narrator.Settings.Tag.Narration}>`), false);
      assert.equal(assistantHistoryMessage.content, AT_SUITE.NarratorSettle);
      assert.equal(
        turnTwoNarratorFinalUser.includes(HistoryMessageText.speakerLine(lizeBeat.speakerName, lizeBeat.text)),
        true,
      );

      const turnTwoBrainMessages = calls[AT_SUITE.IndexFive].payload.messages;
      const turnTwoBrainHistory = NarratorMessageShape.history(turnTwoBrainMessages);
      NarratorMessageShape.assertAlternates(turnTwoBrainMessages);
      assert.equal(turnTwoBrainHistory.some((message) => message.content.includes(AT_SUITE.TurnOneShutterLine)), true);
      assert.equal(
        turnTwoBrainMessages.every((message) => !message.content.includes(AT_SUITE.TurnOneAwayBelladonna)),
        true,
      );
      assert.equal(
        turnTwoBrainMessages.every((message) => !message.content.includes(AT_SUITE.HistoryOpenTag)),
        true,
      );
    } finally {
      fixture.store.close();
    }
  });

  it('keeps Viola away beat isolated to [viola.id] even when Director moves Viola into the scene on the same turn', async () => {
    const fixture = createWorldFixture({ scribeInterval: AT_SUITE.ScribeIntervalOne, pedantEnabled: false });
    try {
      const { store, campaign, frost, lize, viola } = fixture;
      const log = ScribeLogCore.create();
      let initialState = ScribeReplay.run(log, []);
      for (const character of [frost, lize, viola]) {
        ScribeLogCore.syncCharacterSubject(log, initialState, {
          subjectId: character.scribeSubjectId,
          name: character.name,
          aliases: character.aliases,
        });
        initialState = ScribeReplay.run(log, []);
      }
      store.saveScribeBook(campaign.id, { bookJson: JSON.stringify(log), lastTurnSeq: AT_SUITE.IndexZero, dirty: false });

      const arrivalDirectorReply = buildTaggedDirectorPlan({
        presentSlugs: [AT_SUITE.FrostSlug, AT_SUITE.LizeSlug, AT_SUITE.ViolaSlug],
        pacing: Director.Settings.Pacing.GroupBanter,
        responders: [
          { slug: AT_SUITE.LizeSlug, beatGoal: AT_SUITE.DirectorGoalReact },
          { slug: AT_SUITE.ViolaSlug, beatGoal: AT_SUITE.DirectorGoalArrive },
        ],
        narratorDirective: AT_SUITE.DirectorDirectiveViolaArrives,
      });
      const { client, calls } = createScriptedClient([
        { text: arrivalDirectorReply },
        buildNarratorStreamEntry(AT_SUITE.NarratorSettle),
        buildBrainStreamEntry({ thoughts: AT_SUITE.ThoughtThinking, reply: AT_SUITE.LizeReply }),
        buildBrainStreamEntry({ thoughts: AT_SUITE.SameTurnViolaThoughts, reply: AT_SUITE.ViolaArrivalReply }),
        { text: AT_SUITE.SameTurnScribeFacts },
      ], { store });

      const scribeService = new ScribeService({ store, client });
      const engine = new TurnEngine({
        store,
        client,
        scribeService,
        modelCatalog: createContextCatalog(),
      });

      const result = await engine.runTurn({
        campaignId: campaign.id,
        text: `@${AT_SUITE.FrostName}: ${AT_SUITE.SameTurnFrostLine}${AT_SUITE.LineSeparator}@${AT_SUITE.ViolaName}: ${AT_SUITE.SameTurnViolaLine}`,
        mode: TurnMode.Normal,
      });

      assert.deepEqual(
        [...result.userTurn.beats[AT_SUITE.IndexZero].witnessIds].sort(),
        [frost.id, lize.id].sort(),
      );
      assert.deepEqual(result.userTurn.beats[AT_SUITE.IndexOne].witnessIds, [viola.id]);

      for (const downstreamIndex of [AT_SUITE.IndexOne, AT_SUITE.IndexTwo, AT_SUITE.IndexThree]) {
        const prompt = calls[downstreamIndex].payload.messages[AT_SUITE.IndexOne].content;
        assert.equal(prompt.includes(AT_SUITE.SameTurnViolaFragment), false);
      }

      const loaded = scribeService.loadState(campaign.id);
      const sceneAtOne = ScribeKnowledge.sceneAt(loaded.state, AT_SUITE.SeqOne);
      const presentAtOne = sceneAtOne.present
        .filter((entry) => ScribeKnowledge.within(entry, AT_SUITE.SeqOne))
        .map((entry) => entry.subject);
      const presentAtTwo = sceneAtOne.present
        .filter((entry) => ScribeKnowledge.within(entry, AT_SUITE.SeqTwo))
        .map((entry) => entry.subject);
      assert.equal(presentAtOne.includes(viola.scribeSubjectId), false);
      assert.equal(presentAtTwo.includes(viola.scribeSubjectId), true);
    } finally {
      fixture.store.close();
    }
  });
});

const BUDGET_USAGE_SUITE = Object.freeze({
  Reserve: 100,
  LimitTokens: 50,
  CharsPerToken: 1,
  NumericText: '5',
  ZeroText: '0',
  NegativeValue: -1,
  FractionValue: 1.5,
});

describe('RequestBudget', () => {
  it('resolves charsPerToken from model ratio, then overall ratio, then StartingCharsPerToken', () => {
    const store = new SqliteStore(':memory:');
    try {
      const emptyRatio = RequestBudget.charsPerToken({ store, model: 'openai/gpt-4.1' });
      assert.equal(emptyRatio, RequestBudget.StartingCharsPerToken);
      assert.equal(emptyRatio, 3);

      store.recordSpend({
        model: 'other/model',
        stage: SpendStage.Mind,
        promptChars: 350,
        promptTokens: 100,
        completionTokens: 20,
        costUsd: 0.001,
      });
      assert.equal(RequestBudget.charsPerToken({ store, model: 'openai/gpt-4.1' }), 3.5);

      store.recordSpend({
        model: 'openai/gpt-4.1',
        stage: SpendStage.Mind,
        promptChars: 600,
        promptTokens: 150,
        completionTokens: 20,
        costUsd: 0.001,
      });
      store.recordSpend({
        model: 'openai/gpt-4.1',
        stage: SpendStage.Mind,
        promptChars: 250,
        promptTokens: 100,
        completionTokens: 20,
        costUsd: 0.001,
      });
      assert.equal(RequestBudget.charsPerToken({ store, model: ' openai/gpt-4.1 ' }), 2.5);

      store.recordSpend({
        model: 'low/model',
        stage: SpendStage.Mind,
        promptChars: 200,
        promptTokens: 100,
        completionTokens: 20,
        costUsd: 0.001,
      });
      store.recordSpend({
        model: 'high/model',
        stage: SpendStage.Mind,
        promptChars: 400,
        promptTokens: 100,
        completionTokens: 20,
        costUsd: 0.001,
      });
      assert.equal(RequestBudget.charsPerToken({ store, model: 'high/model' }), 4);

      const zeroStore = {
        /**
         * @returns {number}
         */
        lowestCharsPerToken() {
          return 0;
        },
        /**
         * @returns {number}
         */
        lowestCharsPerTokenOverall() {
          return -1;
        },
      };
      assert.equal(RequestBudget.charsPerToken({ store: zeroStore, model: 'a/b' }), 3);
    } finally {
      store.close();
    }
  });

  it('computes limitTokens, estimate, and fits including null contextLength and contextLength <= replyReserve', () => {
    const standard = RequestBudget.create({ contextLength: 4000, replyReserve: 3000, charsPerToken: 3 });
    assert.equal(Object.isFrozen(standard), true);
    assert.equal(standard.limitTokens, 1000);
    assert.equal(standard.estimate(''), 0);
    assert.equal(standard.estimate('a'), 1);
    assert.equal(standard.estimate('abc'), 1);
    assert.equal(standard.estimate('abcd'), 2);
    assert.equal(standard.fits(998, 'abcdef'), true);
    assert.equal(standard.fits(998, 'abcdefg'), false);

    const equalLimit = RequestBudget.create({ contextLength: 3000, replyReserve: 3000, charsPerToken: 3 });
    assert.equal(equalLimit.limitTokens, 0);
    assert.equal(equalLimit.fits(0, ''), true);
    assert.equal(equalLimit.fits(0, 'a'), false);

    const smallerLimit = RequestBudget.create({ contextLength: 1500, replyReserve: 3000, charsPerToken: 3 });
    assert.equal(smallerLimit.limitTokens, 0);

    const unbounded = RequestBudget.create({ contextLength: null, replyReserve: 3000, charsPerToken: 3 });
    assert.equal(unbounded.limitTokens, null);
    assert.equal(unbounded.estimate('abcdef'), 2);
    assert.equal(unbounded.fits(999999, 'x'.repeat(10000)), true);
  });

  it('rejects invalid inputs with TypeError or RangeError', () => {
    const validStore = {
      /**
       * @returns {null}
       */
      lowestCharsPerToken() {
        return null;
      },
      /**
       * @returns {null}
       */
      lowestCharsPerTokenOverall() {
        return null;
      },
    };
    assert.throws(() => RequestBudget.charsPerToken(null), TypeError);
    assert.throws(() => RequestBudget.charsPerToken([]), TypeError);
    assert.throws(() => RequestBudget.charsPerToken({ store: null, model: 'a/b' }), TypeError);
    assert.throws(() => RequestBudget.charsPerToken({ store: [], model: 'a/b' }), TypeError);
    assert.throws(() => RequestBudget.charsPerToken({ store: {}, model: 'a/b' }), TypeError);
    assert.throws(() => RequestBudget.charsPerToken({ store: validStore, model: 123 }), TypeError);
    assert.throws(() => RequestBudget.charsPerToken({ store: validStore, model: '' }), RangeError);
    assert.throws(() => RequestBudget.charsPerToken({ store: validStore, model: '   ' }), RangeError);

    assert.throws(() => RequestBudget.create(null), TypeError);
    assert.throws(() => RequestBudget.create([]), TypeError);
    assert.throws(() => RequestBudget.create({ contextLength: '4000', replyReserve: 3000, charsPerToken: 3 }), TypeError);
    assert.throws(() => RequestBudget.create({ contextLength: 0, replyReserve: 3000, charsPerToken: 3 }), RangeError);
    assert.throws(() => RequestBudget.create({ contextLength: -5, replyReserve: 3000, charsPerToken: 3 }), RangeError);
    assert.throws(() => RequestBudget.create({ contextLength: 4000.5, replyReserve: 3000, charsPerToken: 3 }), RangeError);
    assert.throws(() => RequestBudget.create({ contextLength: Number.NaN, replyReserve: 3000, charsPerToken: 3 }), RangeError);
    assert.throws(() => RequestBudget.create({ contextLength: 4000, replyReserve: '3000', charsPerToken: 3 }), TypeError);
    assert.throws(() => RequestBudget.create({ contextLength: 4000, replyReserve: 0, charsPerToken: 3 }), RangeError);
    assert.throws(() => RequestBudget.create({ contextLength: 4000, replyReserve: 1.5, charsPerToken: 3 }), RangeError);
    assert.throws(() => RequestBudget.create({ contextLength: 4000, replyReserve: 3000, charsPerToken: '3' }), TypeError);
    assert.throws(() => RequestBudget.create({ contextLength: 4000, replyReserve: 3000, charsPerToken: 0 }), RangeError);
    assert.throws(() => RequestBudget.create({ contextLength: 4000, replyReserve: 3000, charsPerToken: -3 }), RangeError);
    assert.throws(() => RequestBudget.create({ contextLength: 4000, replyReserve: 3000, charsPerToken: Number.POSITIVE_INFINITY }), RangeError);

    const budget = RequestBudget.create({ contextLength: 4000, replyReserve: 3000, charsPerToken: 3 });
    assert.throws(() => budget.estimate(42), TypeError);
    assert.throws(() => budget.fits('0', 'hi'), TypeError);
    assert.throws(() => budget.fits(0, 42), TypeError);
    assert.throws(() => budget.fits(-1, 'hi'), RangeError);
    assert.throws(() => budget.fits(Number.NaN, 'hi'), RangeError);
    assert.throws(() => budget.fits(Number.POSITIVE_INFINITY, 'hi'), RangeError);
  });

  it('validateUsage accepts real budgets and rejects every malformed budget or usedTokens value', () => {
    const suite = BUDGET_USAGE_SUITE;
    const unlimitedBudget = RequestBudget.create({ contextLength: null, replyReserve: suite.Reserve, charsPerToken: suite.CharsPerToken });
    const limitedBudget = RequestBudget.create({ contextLength: suite.LimitTokens + suite.Reserve, replyReserve: suite.Reserve, charsPerToken: suite.CharsPerToken });
    assert.equal(limitedBudget.limitTokens, suite.LimitTokens);
    assert.doesNotThrow(() => RequestBudget.validateUsage(unlimitedBudget, 0));
    assert.doesNotThrow(() => RequestBudget.validateUsage(limitedBudget, suite.LimitTokens));
    assert.throws(() => RequestBudget.validateUsage(null, 0), TypeError);
    assert.throws(() => RequestBudget.validateUsage({ ...limitedBudget, fits: null }, 0), TypeError);
    assert.throws(() => RequestBudget.validateUsage({ ...limitedBudget, limitTokens: suite.NumericText }, 0), TypeError);
    assert.throws(() => RequestBudget.validateUsage({ ...limitedBudget, limitTokens: suite.NegativeValue }, 0), RangeError);
    assert.throws(() => RequestBudget.validateUsage({ ...limitedBudget, limitTokens: suite.FractionValue }, 0), RangeError);
    assert.throws(() => RequestBudget.validateUsage(limitedBudget, suite.ZeroText), TypeError);
    assert.throws(() => RequestBudget.validateUsage(limitedBudget, suite.NegativeValue), RangeError);
    assert.throws(() => RequestBudget.validateUsage(limitedBudget, Number.POSITIVE_INFINITY), RangeError);
    assert.throws(() => RequestBudget.validateUsage(limitedBudget, Number.NaN), RangeError);
  });
});

describe('HistoryWindow', () => {
  it('bounds 300 Hero-Gone-scale turns plus StorySlice under 1000 tokens with newest turn intact and no partial turn', () => {
    const log = ScribeLogCore.create();
    let state = ScribeReplay.run(log, []);
    for (const character of [
      { id: 'S1', name: 'Frost' },
      { id: 'S2', name: 'Lize' },
    ]) {
      ScribeLogCore.syncCharacterSubject(log, state, {
        subjectId: null,
        name: character.name,
        aliases: [],
      });
      state = ScribeReplay.run(log, []);
    }
    ScribeLogCore.rule(log, state, {
      type: ScribeLogCore.Ruling.AddFact,
      subject: 'S2',
      category: 'hair',
      target: null,
      text: 'red',
      hidden: false,
      cite: null,
      position: 0,
      decided: true,
    });
    state = ScribeReplay.run(log, []);

    const budget = RequestBudget.create({ contextLength: 4000, replyReserve: 3000, charsPerToken: 3 });
    const slice = StorySlice.build({
      state,
      viewer: { omniscient: false, subjectId: 'S2', characterId: 'c-lize' },
      scene: { location: 'Tavern', day: 1, timeLabel: 'Evening', sceneType: SceneType.Public, situation: 'Calm.' },
      presentSubjectIds: ['S1', 'S2'],
      budget,
      usedTokens: 0,
    });

    const turns = Array.from({ length: 300 }, (unusedEntry, index) => {
      const turnNumber = index + 1;
      const prefix = `Turn ${String(turnNumber).padStart(3, '0')}: `;
      const paddedBody = `${prefix}${'a'.repeat(900 - prefix.length)}`;
      return {
        id: `t-${turnNumber}`,
        seq: turnNumber,
        role: TurnRole.Assistant,
        mode: TurnMode.Normal,
        sceneNumber: 1,
        beats: [
          {
            id: `b-${turnNumber}`,
            seq: 1,
            speakerType: SpeakerType.Character,
            characterId: 'c-lize',
            speakerName: 'Lize',
            text: paddedBody,
            witnessIds: ['c-frost', 'c-lize'],
            mindPacket: { internalThought: 'SECRET_MIND_DATA' },
          },
        ],
      };
    });

    const history = HistoryWindow.build({
      turns,
      characterId: 'c-lize',
      maxTurns: 25,
      budget,
      usedTokens: slice.tokens,
    });

    assert.equal(slice.tokens + history.tokens <= 1000, true);
    assert.equal(history.turnCount >= 1 && history.turnCount <= 3, true);
    assert.equal(history.text.includes('Turn 300: '), true);
    assert.equal(history.text.includes('Turn 001: '), false);
    assert.equal(history.text.includes('SECRET_MIND_DATA'), false);

    const lines = history.text.split('\n');
    assert.equal(lines.length, history.turnCount);
    for (const line of lines) {
      assert.equal(line.length, 'Lize: '.length + 900);
    }
  });

  it('drops monotonically when a large turn blocks an older tiny turn', () => {
    const budget = RequestBudget.create({ contextLength: 3100, replyReserve: 3000, charsPerToken: 3 });
    const turns = [
      {
        id: 't1',
        seq: 1,
        beats: [{ seq: 1, speakerName: 'Frost', text: 'tiny one', witnessIds: ['c-lize'] }],
      },
      {
        id: 't2',
        seq: 2,
        beats: [{ seq: 1, speakerName: 'Lize', text: 'x'.repeat(500), witnessIds: ['c-lize'] }],
      },
      {
        id: 't3',
        seq: 3,
        beats: [{ seq: 1, speakerName: 'Frost', text: 'newest one', witnessIds: ['c-lize'] }],
      },
    ];

    const history = HistoryWindow.build({
      turns,
      characterId: 'c-lize',
      maxTurns: 10,
      budget,
      usedTokens: 0,
    });

    assert.equal(history.turnCount, 1);
    assert.equal(history.text, 'Frost: newest one');
    assert.equal(history.text.includes('tiny one'), false);
  });

  it('trims only by maxTurns when contextLength is null', () => {
    const budget = RequestBudget.create({ contextLength: null, replyReserve: 3000, charsPerToken: 3 });
    const turns = Array.from({ length: 40 }, (unusedEntry, index) => {
      const turnNumber = index + 1;
      return {
        id: `t-${turnNumber}`,
        seq: turnNumber,
        beats: [{ seq: 1, speakerName: 'Frost', text: `Line ${turnNumber}`, witnessIds: ['c-lize'] }],
      };
    });

    const history = HistoryWindow.build({
      turns,
      characterId: 'c-lize',
      maxTurns: 25,
      budget,
      usedTokens: 50000,
    });

    assert.equal(history.turnCount, 25);
    const lines = history.text.split('\n');
    assert.equal(lines.length, 25);
    assert.equal(lines[0], 'Frost: Line 16');
    assert.equal(lines[24], 'Frost: Line 40');

    const unfilteredHistory = HistoryWindow.build({
      turns,
      characterId: null,
      maxTurns: 25,
      budget,
      usedTokens: 50000,
    });

    assert.equal(unfilteredHistory.turnCount, 25);
    const unfilteredLines = unfilteredHistory.text.split('\n');
    assert.equal(unfilteredLines.length, 25);
    assert.equal(unfilteredLines[0], 'Frost: Line 16');
    assert.equal(unfilteredLines[24], 'Frost: Line 40');
  });

  it('isolates mid-turn arrival for specific characterId, includes all beats for null characterId, excludes mindPacket, and renders multi-beat player turns in order', () => {
    const budget = RequestBudget.create({ contextLength: null, replyReserve: 3000, charsPerToken: 3 });
    const turns = [
      {
        id: 't2',
        seq: 2,
        role: TurnRole.Assistant,
        mode: TurnMode.Normal,
        sceneNumber: 1,
        beats: [
          {
            id: 'b2a',
            seq: 1,
            speakerType: SpeakerType.Character,
            characterId: 'c-lize',
            speakerName: 'Lize',
            text: 'Before Viola arrives.',
            witnessIds: ['c-frost', 'c-lize'],
            mindPacket: { internalThought: 'LIZE_PRIVATE_THOUGHT' },
          },
          {
            id: 'b2b',
            seq: 2,
            speakerType: SpeakerType.Character,
            characterId: 'c-viola',
            speakerName: 'Viola',
            text: 'Viola knocks and steps in.',
            witnessIds: ['c-frost', 'c-lize', 'c-viola'],
            mindPacket: { internalThought: 'VIOLA_PRIVATE_THOUGHT' },
          },
        ],
      },
      {
        id: 't1',
        seq: 1,
        role: TurnRole.User,
        mode: TurnMode.Normal,
        sceneNumber: 1,
        beats: [
          {
            id: 'b1b',
            seq: 2,
            speakerType: SpeakerType.Narrator,
            characterId: null,
            speakerName: 'Narrator',
            text: 'Her hair is dyed black.',
            witnessIds: ['c-frost', 'c-lize'],
            mindPacket: null,
          },
          {
            id: 'b1a',
            seq: 1,
            speakerType: SpeakerType.Player,
            characterId: 'c-frost',
            speakerName: 'Frost',
            text: 'I look across the table.',
            witnessIds: ['c-frost', 'c-lize'],
            mindPacket: null,
          },
        ],
      },
    ];

    const violaHistory = HistoryWindow.build({
      turns,
      characterId: 'c-viola',
      maxTurns: 10,
      budget,
      usedTokens: 0,
    });
    assert.equal(violaHistory.turnCount, 1);
    assert.equal(violaHistory.text, 'Viola: Viola knocks and steps in.');
    assert.equal(violaHistory.text.includes('Before Viola arrives.'), false);
    assert.equal(violaHistory.text.includes('PRIVATE_THOUGHT'), false);

    const narratorHistory = HistoryWindow.build({
      turns,
      characterId: null,
      maxTurns: 10,
      budget,
      usedTokens: 0,
    });
    assert.equal(narratorHistory.turnCount, 2);
    assert.equal(
      narratorHistory.text,
      [
        'Frost: I look across the table.',
        HistoryMessageText.speakerLine(SpeakerLabel.PlayerNarratorName, 'Her hair is dyed black.'),
        'Lize: Before Viola arrives.',
        'Viola: Viola knocks and steps in.',
      ].join('\n'),
    );
    assert.equal(narratorHistory.text.includes('PRIVATE_THOUGHT'), false);
  });

  it('validates arguments strictly', () => {
    const budget = RequestBudget.create({ contextLength: 4000, replyReserve: 3000, charsPerToken: 3 });
    assert.throws(() => HistoryWindow.build(null), TypeError);
    assert.throws(() => HistoryWindow.build({ turns: 'nope', maxTurns: 5, budget }), TypeError);
    assert.throws(() => HistoryWindow.build({ turns: [], characterId: 5, maxTurns: 5, budget }), TypeError);
    assert.throws(() => HistoryWindow.build({ turns: [], characterId: '  ', maxTurns: 5, budget }), RangeError);
    assert.throws(() => HistoryWindow.build({ turns: [], maxTurns: '5', budget }), TypeError);
    assert.throws(() => HistoryWindow.build({ turns: [], maxTurns: 0, budget }), RangeError);
    assert.throws(() => HistoryWindow.build({ turns: [], maxTurns: 5, budget: null }), TypeError);
    assert.throws(
      () => HistoryWindow.build({ turns: [], maxTurns: 5, budget: { estimate: () => 0, fits: () => true, limitTokens: -1 } }),
      RangeError,
    );
    assert.throws(() => HistoryWindow.build({ turns: [], maxTurns: 5, budget, usedTokens: -1 }), RangeError);
    assert.throws(() => HistoryWindow.build({ turns: [{ seq: 1.5, beats: [] }], maxTurns: 5, budget }), RangeError);
    assert.throws(() => HistoryWindow.build({ turns: [null], maxTurns: 5, budget }), TypeError);
  });

  it('HistoryWindow marks narration of user turns only', () => {
    const suite = Object.freeze({
      NarratorName: SpeakerType.label(SpeakerType.Narrator),
      PlayerName: 'Frost',
      UserNarration: 'Her hair is dyed black.',
      AssistantNarration: 'Rain taps the shutters.',
      PlayerSpeech: 'I look across the table.',
      Reserve: 3000,
      CharsPerToken: 3,
      MaxTurns: 10,
      FirstSeq: 1,
      SecondSeq: 2,
      ThirdSeq: 3,
      BeatSeq: 1,
    });
    const storedTurns = [
      {
        seq: suite.FirstSeq,
        role: TurnRole.User,
        beats: [
          { seq: suite.BeatSeq, speakerType: SpeakerType.Narrator, speakerName: suite.NarratorName, text: suite.UserNarration },
        ],
      },
      {
        seq: suite.SecondSeq,
        role: TurnRole.Assistant,
        beats: [
          { seq: suite.BeatSeq, speakerType: SpeakerType.Narrator, speakerName: suite.NarratorName, text: suite.AssistantNarration },
        ],
      },
      {
        seq: suite.ThirdSeq,
        role: TurnRole.User,
        beats: [
          { seq: suite.BeatSeq, speakerType: SpeakerType.Player, speakerName: suite.PlayerName, text: suite.PlayerSpeech },
        ],
      },
    ];
    const budget = RequestBudget.create({
      contextLength: null,
      replyReserve: suite.Reserve,
      charsPerToken: suite.CharsPerToken,
    });

    const textResult = HistoryWindow.build({ turns: storedTurns, maxTurns: suite.MaxTurns, budget });
    assert.equal(
      textResult.text,
      [
        HistoryMessageText.speakerLine(SpeakerLabel.PlayerNarratorName, suite.UserNarration),
        HistoryMessageText.speakerLine(suite.NarratorName, suite.AssistantNarration),
        HistoryMessageText.speakerLine(suite.PlayerName, suite.PlayerSpeech),
      ].join(HistoryWindow.Settings.LineSeparator),
    );

    const messagesResult = HistoryWindow.buildMessages({ turns: storedTurns, maxTurns: suite.MaxTurns, budget });
    assert.deepEqual(messagesResult.messages, [
      { role: TurnRole.User, content: HistoryMessageText.speakerLine(SpeakerLabel.PlayerNarratorName, suite.UserNarration) },
      { role: TurnRole.Assistant, content: HistoryMessageText.narration(suite.AssistantNarration) },
      { role: TurnRole.User, content: HistoryMessageText.speakerLine(suite.PlayerName, suite.PlayerSpeech) },
    ]);
  });
});

const HISTORY_MESSAGES_SUITE = Object.freeze({
  Reserve: 3000,
  CharsPerToken: 1,
  MaxTurns: 10,
  NarratorName: 'Narrator',
  StepInside: 'I step inside.',
  RainDrums: 'Rain drums on the roof.',
  ShakeCoat: 'I shake off my coat.',
  LizeLooksUp: 'Lize looks up.',
  LizeSoaked: "You're soaked.",
  Grin: 'I grin.',
  WrappedRainStops: '<narration>The rain stops.</narration>',
  RainStops: 'The rain stops.',
  BlankNarration: '<narration>   </narration>',
  BlankText: '   ',
  Finally: 'Finally.',
  HelloLize: 'Hello, Lize.',
  ViolaShouts: 'Viola shouts from the docks.',
  UnknownRole: 'narrator',
  BadFlag: 'yes',
  BadAwayMode: 'loud',
  DoubleWrap: '<narration>\n<narration>',
  EmptyWrap: '<narration>\n\n</narration>',
  NarratorPrefix: 'Narrator: ',
});

/**
 * @param {number | null} limitTokens
 * @returns {object}
 * @throws {TypeError | RangeError}
 */
function createHistoryBudget(limitTokens) {
  if (limitTokens === null) {
    return RequestBudget.create({
      contextLength: null,
      replyReserve: HISTORY_MESSAGES_SUITE.Reserve,
      charsPerToken: HISTORY_MESSAGES_SUITE.CharsPerToken,
    });
  }
  return RequestBudget.create({
    contextLength: limitTokens + HISTORY_MESSAGES_SUITE.Reserve,
    replyReserve: HISTORY_MESSAGES_SUITE.Reserve,
    charsPerToken: HISTORY_MESSAGES_SUITE.CharsPerToken,
  });
}

/**
 * @param {{role: string, beats: Array<{text: string}>, witnessIds: Array<string>, sceneNumber?: number, sceneStateBefore?: object | null}} options
 * @returns {Record<string, unknown>}
 */
function historyTurnRow({ role, beats, witnessIds, sceneNumber = 1, sceneStateBefore = null }) {
  return {
    role,
    mode: TurnMode.Normal,
    rawText: beats.map((beat) => beat.text).join(HistoryWindow.Settings.LineSeparator),
    sceneNumber,
    witnessIds,
    sceneStateBefore,
    beats,
  };
}

/**
 * @param {string} speakerType
 * @param {{id: string, name: string} | null} character
 * @param {string} text
 * @returns {{speakerType: string, characterId: string | null, speakerName: string, text: string}}
 */
function historyBeat(speakerType, character, text) {
  return {
    speakerType,
    characterId: character === null ? null : character.id,
    speakerName: character === null ? HISTORY_MESSAGES_SUITE.NarratorName : character.name,
    text,
  };
}

/**
 * @param {{store: SqliteStore, campaign: {id: string}}} fixture
 * @param {Array<Record<string, unknown>>} rows
 * @returns {Array<object>}
 * @throws {Error}
 */
function seedHistoryTurns(fixture, rows) {
  fixture.store.importTurns(fixture.campaign.id, rows);
  return fixture.store.listTurns(fixture.campaign.id).items;
}

describe('HistoryWindow.buildMessages', () => {
  it('renders stored turns as alternating frozen messages with Narrator prose wrapped and cast beats outside narration', () => {
    const fixture = createWorldFixture();
    try {
      const suite = HISTORY_MESSAGES_SUITE;
      const settings = HistoryWindow.Settings;
      const witnessIds = [fixture.frost.id];
      const storedTurns = seedHistoryTurns(fixture, [
        historyTurnRow({
          role: TurnRole.User,
          beats: [historyBeat(SpeakerType.Player, fixture.frost, suite.StepInside)],
          witnessIds,
        }),
        historyTurnRow({
          role: TurnRole.Assistant,
          beats: [
            historyBeat(SpeakerType.Narrator, null, suite.RainDrums),
            historyBeat(SpeakerType.Character, fixture.lize, suite.LizeSoaked),
          ],
          witnessIds,
        }),
        historyTurnRow({
          role: TurnRole.User,
          beats: [historyBeat(SpeakerType.Player, fixture.frost, suite.Grin)],
          witnessIds,
        }),
      ]);
      const beforeCall = structuredClone(storedTurns);
      const budget = createHistoryBudget(null);

      const result = HistoryWindow.buildMessages({ turns: storedTurns, maxTurns: suite.MaxTurns, budget });

      assert.deepEqual(result.messages, [
        { role: TurnRole.User, content: HistoryMessageText.speakerLine(fixture.frost.name, suite.StepInside) },
        {
          role: TurnRole.Assistant,
          content: HistoryMessageText.narration(suite.RainDrums) +
            settings.ParagraphSeparator +
            HistoryMessageText.speakerLine(fixture.lize.name, suite.LizeSoaked),
        },
        { role: TurnRole.User, content: HistoryMessageText.speakerLine(fixture.frost.name, suite.Grin) },
      ]);
      assert.equal(Object.isFrozen(result), true);
      assert.equal(Object.isFrozen(result.messages), true);
      for (const entry of result.messages) {
        assert.equal(Object.isFrozen(entry), true);
        assert.equal(entry.content.includes(suite.NarratorPrefix), false);
      }
      assert.equal(result.turnCount, 3);
      assert.equal(
        result.tokens,
        result.messages.reduce((total, entry) => total + budget.estimate(entry.content), 0),
      );
      assert.deepEqual(storedTurns, beforeCall);
    } finally {
      fixture.store.close();
    }
  });

  it('emits Narrator prose without the narration wrapper or a prefix when wrapAssistantNarration is false', () => {
    const fixture = createWorldFixture();
    try {
      const suite = HISTORY_MESSAGES_SUITE;
      const settings = HistoryWindow.Settings;
      const witnessIds = [fixture.frost.id];
      const storedTurns = seedHistoryTurns(fixture, [
        historyTurnRow({
          role: TurnRole.User,
          beats: [historyBeat(SpeakerType.Player, fixture.frost, suite.StepInside)],
          witnessIds,
        }),
        historyTurnRow({
          role: TurnRole.Assistant,
          beats: [
            historyBeat(SpeakerType.Narrator, null, suite.RainDrums),
            historyBeat(SpeakerType.Character, fixture.lize, suite.LizeSoaked),
          ],
          witnessIds,
        }),
        historyTurnRow({
          role: TurnRole.User,
          beats: [historyBeat(SpeakerType.Player, fixture.frost, suite.Grin)],
          witnessIds,
        }),
      ]);

      const result = HistoryWindow.buildMessages({
        turns: storedTurns,
        maxTurns: suite.MaxTurns,
        budget: createHistoryBudget(null),
        wrapAssistantNarration: false,
      });

      assert.equal(
        result.messages[1].content,
        suite.RainDrums + settings.ParagraphSeparator + HistoryMessageText.speakerLine(fixture.lize.name, suite.LizeSoaked),
      );
      for (const entry of result.messages) {
        assert.equal(entry.content.includes(settings.NarrationTag), false);
        assert.equal(entry.content.includes(suite.NarratorPrefix), false);
      }
    } finally {
      fixture.store.close();
    }
  });

  it('unwraps a stored narration-tagged beat once and omits a whitespace-only narration beat', () => {
    const fixture = createWorldFixture();
    try {
      const suite = HISTORY_MESSAGES_SUITE;
      const settings = HistoryWindow.Settings;
      const witnessIds = [fixture.frost.id];
      const storedTurns = seedHistoryTurns(fixture, [
        historyTurnRow({
          role: TurnRole.User,
          beats: [historyBeat(SpeakerType.Player, fixture.frost, suite.StepInside)],
          witnessIds,
        }),
        historyTurnRow({
          role: TurnRole.Assistant,
          beats: [
            historyBeat(SpeakerType.Narrator, null, suite.WrappedRainStops),
            historyBeat(SpeakerType.Narrator, null, suite.BlankNarration),
            historyBeat(SpeakerType.Character, fixture.lize, suite.Finally),
          ],
          witnessIds,
        }),
      ]);

      const result = HistoryWindow.buildMessages({
        turns: storedTurns,
        maxTurns: suite.MaxTurns,
        budget: createHistoryBudget(null),
      });

      assert.equal(
        result.messages[1].content,
        HistoryMessageText.narration(suite.RainStops) +
          settings.ParagraphSeparator +
          HistoryMessageText.speakerLine(fixture.lize.name, suite.Finally),
      );
      for (const entry of result.messages) {
        assert.equal(entry.content.includes(suite.DoubleWrap), false);
        assert.equal(entry.content.includes(suite.EmptyWrap), false);
      }
    } finally {
      fixture.store.close();
    }
  });

  it('merges consecutive same-role turns with a blank line', () => {
    const fixture = createWorldFixture();
    try {
      const suite = HISTORY_MESSAGES_SUITE;
      const settings = HistoryWindow.Settings;
      const witnessIds = [fixture.frost.id];
      const storedTurns = seedHistoryTurns(fixture, [
        historyTurnRow({
          role: TurnRole.User,
          beats: [historyBeat(SpeakerType.Player, fixture.frost, suite.StepInside)],
          witnessIds,
        }),
        historyTurnRow({
          role: TurnRole.User,
          beats: [historyBeat(SpeakerType.Player, fixture.frost, suite.ShakeCoat)],
          witnessIds,
        }),
        historyTurnRow({
          role: TurnRole.Assistant,
          beats: [historyBeat(SpeakerType.Narrator, null, suite.RainDrums)],
          witnessIds,
        }),
        historyTurnRow({
          role: TurnRole.Assistant,
          beats: [historyBeat(SpeakerType.Narrator, null, suite.LizeLooksUp)],
          witnessIds,
        }),
      ]);

      const result = HistoryWindow.buildMessages({
        turns: storedTurns,
        maxTurns: suite.MaxTurns,
        budget: createHistoryBudget(null),
      });

      assert.deepEqual(result.messages, [
        {
          role: TurnRole.User,
          content: HistoryMessageText.speakerLine(fixture.frost.name, suite.StepInside) +
            settings.ParagraphSeparator +
            HistoryMessageText.speakerLine(fixture.frost.name, suite.ShakeCoat),
        },
        {
          role: TurnRole.Assistant,
          content: HistoryMessageText.narration(suite.RainDrums) +
            settings.ParagraphSeparator +
            HistoryMessageText.narration(suite.LizeLooksUp),
        },
      ]);
      assert.equal(result.turnCount, 4);
    } finally {
      fixture.store.close();
    }
  });

  it('prepends the [Scene opens.] lead-in when the oldest kept turn is an assistant turn', () => {
    const fixture = createWorldFixture();
    try {
      const suite = HISTORY_MESSAGES_SUITE;
      const settings = HistoryWindow.Settings;
      const witnessIds = [fixture.frost.id];
      const storedTurns = seedHistoryTurns(fixture, [
        historyTurnRow({
          role: TurnRole.Assistant,
          beats: [historyBeat(SpeakerType.Narrator, null, suite.RainDrums)],
          witnessIds,
        }),
        historyTurnRow({
          role: TurnRole.User,
          beats: [historyBeat(SpeakerType.Player, fixture.frost, suite.StepInside)],
          witnessIds,
        }),
        historyTurnRow({
          role: TurnRole.Assistant,
          beats: [historyBeat(SpeakerType.Narrator, null, suite.LizeLooksUp)],
          witnessIds,
        }),
      ]);

      const result = HistoryWindow.buildMessages({
        turns: storedTurns,
        maxTurns: suite.MaxTurns,
        budget: createHistoryBudget(null),
      });

      assert.deepEqual(result.messages, [
        { role: TurnRole.User, content: settings.OpeningLeadIn },
        { role: TurnRole.Assistant, content: HistoryMessageText.narration(suite.RainDrums) },
        { role: TurnRole.User, content: HistoryMessageText.speakerLine(fixture.frost.name, suite.StepInside) },
        { role: TurnRole.Assistant, content: HistoryMessageText.narration(suite.LizeLooksUp) },
      ]);
      assert.equal(result.turnCount, 3);
    } finally {
      fixture.store.close();
    }
  });

  it('drops away beats in Omit mode and labels them in Label mode', () => {
    const fixture = createWorldFixture();
    try {
      const suite = HISTORY_MESSAGES_SUITE;
      const settings = HistoryWindow.Settings;
      const witnessIds = [fixture.frost.id];
      const storedTurns = seedHistoryTurns(fixture, [
        historyTurnRow({
          role: TurnRole.User,
          beats: [
            historyBeat(SpeakerType.Player, fixture.frost, suite.HelloLize),
            historyBeat(SpeakerType.Character, fixture.viola, suite.ViolaShouts),
          ],
          witnessIds,
          sceneStateBefore: {
            ...fixture.campaign.sceneState,
            presentIds: [fixture.frost.id, fixture.lize.id],
            remoteIds: [],
          },
        }),
        historyTurnRow({
          role: TurnRole.Assistant,
          beats: [historyBeat(SpeakerType.Narrator, null, suite.RainDrums)],
          witnessIds,
        }),
      ]);

      const omitted = HistoryWindow.buildMessages({
        turns: storedTurns,
        maxTurns: suite.MaxTurns,
        budget: createHistoryBudget(null),
        awayBeatMode: HistoryWindow.AwayBeatMode.Omit,
      });
      const labeled = HistoryWindow.buildMessages({
        turns: storedTurns,
        maxTurns: suite.MaxTurns,
        budget: createHistoryBudget(null),
        awayBeatMode: HistoryWindow.AwayBeatMode.Label,
      });

      assert.equal(omitted.messages[0].content, HistoryMessageText.speakerLine(fixture.frost.name, suite.HelloLize));
      assert.equal(
        labeled.messages[0].content,
        HistoryMessageText.speakerLine(fixture.frost.name, suite.HelloLize) +
          settings.LineSeparator +
          HistoryMessageText.speakerLine(
            fixture.viola.name + PlayerMessageReader.Settings.AwayDirectorSuffix,
            suite.ViolaShouts,
          ),
      );
    } finally {
      fixture.store.close();
    }
  });

  it('drops a turn whose beats are all blank before counting maxTurns', () => {
    const fixture = createWorldFixture();
    try {
      const suite = HISTORY_MESSAGES_SUITE;
      const settings = HistoryWindow.Settings;
      const witnessIds = [fixture.frost.id];
      const storedTurns = seedHistoryTurns(fixture, [
        historyTurnRow({
          role: TurnRole.User,
          beats: [historyBeat(SpeakerType.Player, fixture.frost, suite.StepInside)],
          witnessIds,
        }),
        historyTurnRow({
          role: TurnRole.Assistant,
          beats: [historyBeat(SpeakerType.Narrator, null, suite.RainDrums)],
          witnessIds,
        }),
        historyTurnRow({
          role: TurnRole.User,
          beats: [historyBeat(SpeakerType.Player, fixture.frost, suite.ShakeCoat)],
          witnessIds,
        }),
        historyTurnRow({
          role: TurnRole.Assistant,
          beats: [historyBeat(SpeakerType.Narrator, null, suite.BlankText)],
          witnessIds,
        }),
        historyTurnRow({
          role: TurnRole.User,
          beats: [historyBeat(SpeakerType.Player, fixture.frost, suite.Grin)],
          witnessIds,
        }),
      ]);

      const result = HistoryWindow.buildMessages({
        turns: storedTurns,
        maxTurns: 2,
        budget: createHistoryBudget(null),
      });

      assert.deepEqual(result.messages, [
        {
          role: TurnRole.User,
          content: HistoryMessageText.speakerLine(fixture.frost.name, suite.ShakeCoat) +
            settings.ParagraphSeparator +
            HistoryMessageText.speakerLine(fixture.frost.name, suite.Grin),
        },
      ]);
      assert.equal(result.turnCount, 2);
    } finally {
      fixture.store.close();
    }
  });

  it('drops oldest turns first, reserves the trailing user merge margin, and returns exact message tokens', () => {
    const fixture = createWorldFixture();
    try {
      const suite = HISTORY_MESSAGES_SUITE;
      const settings = HistoryWindow.Settings;
      const witnessIds = [fixture.frost.id];
      const storedTurns = seedHistoryTurns(fixture, [
        historyTurnRow({
          role: TurnRole.User,
          beats: [historyBeat(SpeakerType.Player, fixture.frost, suite.StepInside)],
          witnessIds,
        }),
        historyTurnRow({
          role: TurnRole.Assistant,
          beats: [historyBeat(SpeakerType.Narrator, null, suite.RainDrums)],
          witnessIds,
        }),
        historyTurnRow({
          role: TurnRole.User,
          beats: [historyBeat(SpeakerType.Player, fixture.frost, suite.ShakeCoat)],
          witnessIds,
        }),
        historyTurnRow({
          role: TurnRole.Assistant,
          beats: [
            historyBeat(SpeakerType.Narrator, null, suite.LizeLooksUp),
            historyBeat(SpeakerType.Character, fixture.lize, suite.LizeSoaked),
          ],
          witnessIds,
        }),
        historyTurnRow({
          role: TurnRole.User,
          beats: [historyBeat(SpeakerType.Player, fixture.frost, suite.Grin)],
          witnessIds,
        }),
      ]);
      const userThree = HistoryMessageText.speakerLine(fixture.frost.name, suite.ShakeCoat);
      const assistantFour = HistoryMessageText.narration(suite.LizeLooksUp) +
        settings.ParagraphSeparator +
        HistoryMessageText.speakerLine(fixture.lize.name, suite.LizeSoaked);
      const userFive = HistoryMessageText.speakerLine(fixture.frost.name, suite.Grin);
      const margin = settings.ParagraphSeparator.length;
      const limitA = userThree.length + assistantFour.length + userFive.length + margin;

      const budgetA = createHistoryBudget(limitA);
      assert.equal(budgetA.limitTokens, limitA);
      const caseA = HistoryWindow.buildMessages({ turns: storedTurns, maxTurns: suite.MaxTurns, budget: budgetA });
      assert.deepEqual(caseA.messages, [
        { role: TurnRole.User, content: userThree },
        { role: TurnRole.Assistant, content: assistantFour },
        { role: TurnRole.User, content: userFive },
      ]);
      assert.equal(caseA.turnCount, 3);
      assert.equal(caseA.tokens, userThree.length + assistantFour.length + userFive.length);
      assert.equal(caseA.tokens + margin <= budgetA.limitTokens, true);

      const budgetB = createHistoryBudget(limitA - 1);
      const caseB = HistoryWindow.buildMessages({ turns: storedTurns, maxTurns: suite.MaxTurns, budget: budgetB });
      const expectedLeadInMessages = [
        { role: TurnRole.User, content: settings.OpeningLeadIn },
        { role: TurnRole.Assistant, content: assistantFour },
        { role: TurnRole.User, content: userFive },
      ];
      assert.deepEqual(caseB.messages, expectedLeadInMessages);
      assert.equal(caseB.turnCount, 2);
      assert.equal(caseB.tokens, settings.OpeningLeadIn.length + assistantFour.length + userFive.length);
      assert.equal(caseB.tokens + margin <= budgetB.limitTokens, true);

      const usedTokens = 1;
      const caseC = HistoryWindow.buildMessages({
        turns: storedTurns,
        maxTurns: suite.MaxTurns,
        budget: budgetA,
        usedTokens,
      });
      assert.deepEqual(caseC.messages, expectedLeadInMessages);
      assert.equal(caseC.turnCount, 2);
      assert.equal(usedTokens + caseC.tokens + margin <= budgetA.limitTokens, true);
    } finally {
      fixture.store.close();
    }
  });

  it('rejects invalid options and turns without a valid role', () => {
    const fixture = createWorldFixture();
    try {
      const suite = HISTORY_MESSAGES_SUITE;
      const witnessIds = [fixture.frost.id];
      const [storedTurn] = seedHistoryTurns(fixture, [
        historyTurnRow({
          role: TurnRole.User,
          beats: [historyBeat(SpeakerType.Player, fixture.frost, suite.StepInside)],
          witnessIds,
        }),
      ]);
      const baseOptions = { turns: [storedTurn], maxTurns: suite.MaxTurns, budget: createHistoryBudget(null) };

      assert.throws(() => HistoryWindow.buildMessages(null), TypeError);
      assert.throws(() => HistoryWindow.buildMessages({ ...baseOptions, turns: 'nope' }), TypeError);
      assert.throws(
        () => HistoryWindow.buildMessages({ ...baseOptions, turns: [{ ...storedTurn, role: undefined }] }),
        TypeError,
      );
      assert.throws(
        () => HistoryWindow.buildMessages({ ...baseOptions, turns: [{ ...storedTurn, role: suite.UnknownRole }] }),
        RangeError,
      );
      assert.throws(
        () => HistoryWindow.buildMessages({ ...baseOptions, turns: [{ seq: 1, beats: [] }] }),
        TypeError,
      );
      assert.throws(
        () => HistoryWindow.buildMessages({ ...baseOptions, wrapAssistantNarration: suite.BadFlag }),
        TypeError,
      );
      assert.throws(() => HistoryWindow.buildMessages({ ...baseOptions, maxTurns: 0 }), RangeError);
      assert.throws(() => HistoryWindow.buildMessages({ ...baseOptions, budget: null }), TypeError);
      assert.throws(() => HistoryWindow.buildMessages({ ...baseOptions, usedTokens: -1 }), RangeError);
      assert.throws(
        () => HistoryWindow.buildMessages({ ...baseOptions, awayBeatMode: suite.BadAwayMode }),
        RangeError,
      );
    } finally {
      fixture.store.close();
    }
  });
});

describe('HistoryWindow.buildMessages multi-turn hygiene and Director ambience guard', () => {
  const HYGIENE_SUITE = Object.freeze({
    MaxTurns: 10,
    SceneOne: 1,
    ZeroCount: 0,
    OneCount: 1,
    TwoCount: 2,
    OneToken: 1,
    FirstIndex: 0,
    SecondIndex: 1,
    BadFlag: 'yes',
    DayOne: 1,
    LocationHall: 'Slaver Hall',
    MorningLabel: 'Morning',
    PrincessGreeting: 'You woke up early today.',
    RainDrums: 'Rain drums on the roof.',
    LizeSoaked: "You're soaked.",
    FrostStep: 'I step inside.',
    BlankText: '   ',
    BlankNarration: '<narration>   </narration>',
    WrappedRainDrums: '<narration>Rain drums on the roof.</narration>',
    NarrationOpenTag: '<narration>',
    NestedNarration: '<narration>\n<narration>',
    SceneHeaderLineOne: '[Scene #1: Slaver Hall | Day 1, Morning]',
    EmptyMessages: Object.freeze([]),
    EmptyTurns: Object.freeze([]),
    IdleEncounterRoll: Object.freeze({
      triggered: false,
      forced: false,
      plausibilityRequired: false,
      targetKind: null,
      stance: null,
    }),
    DirectorModel: 'openai/gpt-4.1-mini',
    ForcedRelationWary: 'wary',
    RuleTwelvePrefix: '12. Player agency:',
    RuleThirteenPrefix: '13. Collaborative "Yes, and":',
    RuleFourteenPrefix: '14. Forced encounter disposition:',
    EnsembleRuleFourPlaceNative: '<walkons enter="..."/>',
    EnsembleRuleFourNoExternal: 'NEVER invent unprompted named cast arrivals or external interruptions when encounterRoll.triggered is false and neither CURRENT TURN INPUT nor oocNudge explicitly brings them in.',
    EnsembleNarratorAmbience: '1–2 sentence macro intent note ONLY for room ambience, location shifts, arrivals, or what walk-ons want/press toward (leave empty on tight rapid 1-on-1 exchanges); leave specific gestures, phrasing, and pacing to the Narrator; NEVER put named cast reactions or dialogue here',
    EnsembleNarratorNoQuotes: 'NEVER write quoted dialogue ("...") or finished prose',
    DirectorReply: [
      '<scene changed="no">Slaver Hall | day 1 | Morning | public</scene>',
      '<situation>Rain drums outside the hall.</situation>',
      '<input>player</input>',
      '<present>frost, lize</present>',
      '<remote></remote>',
      '<encounter accepted="no"></encounter>',
      '<pacing>focused_one</pacing>',
      '<narrator>The lantern flickers.</narrator>',
      '<direction to="lize" reacting="player">React</direction>',
      '<style>none</style>',
    ].join(HistoryWindow.Settings.LineSeparator),
  });

  it('keeps Character-only opening assistant turn in role user with zero assistant messages when onlyNarratorAssistant is true', () => {
    const suite = HYGIENE_SUITE;
    const settings = HistoryWindow.Settings;
    const fixture = createWorldFixture();
    try {
      const witnessIds = [fixture.frost.id];
      const storedTurns = seedHistoryTurns(fixture, [
        historyTurnRow({
          role: TurnRole.Assistant,
          beats: [historyBeat(SpeakerType.Character, fixture.lize, suite.PrincessGreeting)],
          witnessIds,
          sceneNumber: suite.SceneOne,
        }),
      ]);
      const result = HistoryWindow.buildMessages({
        turns: storedTurns,
        maxTurns: suite.MaxTurns,
        budget: createHistoryBudget(null),
        onlyNarratorAssistant: true,
      });

      assert.deepEqual(result.messages, [
        { role: TurnRole.User, content: HistoryMessageText.speakerLine(fixture.lize.name, suite.PrincessGreeting) },
      ]);
      assert.equal(result.messages.some((entry) => entry.role === TurnRole.Assistant), false);
      assert.equal(result.messages[suite.FirstIndex].content.includes(settings.OpeningLeadIn), false);
      assert.equal(result.turnCount, suite.OneCount);
    } finally {
      fixture.store.close();
    }
  });

  it('splits mixed Narrator and Character beats cleanly, preserves single scene headers, drops whole turns atomically, and skips blank turns when onlyNarratorAssistant is true', () => {
    const suite = HYGIENE_SUITE;
    const settings = HistoryWindow.Settings;
    const fixture = createWorldFixture();
    try {
      const witnessIds = [fixture.frost.id];
      const sceneStateAfter = {
        location: suite.LocationHall,
        day: suite.DayOne,
        timeLabel: suite.MorningLabel,
      };
      const mixedThenUserTurns = seedHistoryTurns(fixture, [
        historyTurnRow({
          role: TurnRole.Assistant,
          beats: [
            historyBeat(SpeakerType.Narrator, null, suite.RainDrums),
            historyBeat(SpeakerType.Character, fixture.lize, suite.LizeSoaked),
          ],
          witnessIds,
          sceneNumber: suite.SceneOne,
        }),
        historyTurnRow({
          role: TurnRole.User,
          beats: [historyBeat(SpeakerType.Player, fixture.frost, suite.FrostStep)],
          witnessIds,
          sceneNumber: suite.SceneOne,
        }),
      ]).map((turn) => ({ ...turn, sceneStateAfter }));

      const withHeaders = HistoryWindow.buildMessages({
        turns: mixedThenUserTurns,
        maxTurns: suite.MaxTurns,
        budget: createHistoryBudget(null),
        includeSceneHeaders: true,
        onlyNarratorAssistant: true,
      });
      const expectedNarration = HistoryMessageText.narration(suite.RainDrums);
      const lizeLine = HistoryMessageText.speakerLine(fixture.lize.name, suite.LizeSoaked);
      const frostLine = HistoryMessageText.speakerLine(fixture.frost.name, suite.FrostStep);
      assert.deepEqual(withHeaders.messages, [
        { role: TurnRole.User, content: suite.SceneHeaderLineOne + settings.LineSeparator + settings.OpeningLeadIn },
        { role: TurnRole.Assistant, content: expectedNarration },
        { role: TurnRole.User, content: lizeLine + settings.ParagraphSeparator + frostLine },
      ]);
      assert.equal(withHeaders.turnCount, suite.TwoCount);
      const combinedWithHeaders = withHeaders.messages.map((entry) => entry.content).join(settings.LineSeparator);
      assert.equal(combinedWithHeaders.split(suite.SceneHeaderLineOne).length - suite.OneCount, suite.OneCount);

      const assistantTurn = mixedThenUserTurns.find((turn) => turn.role === TurnRole.Assistant);
      const charBeat = assistantTurn.beats.find((beat) => beat.speakerType === SpeakerType.Character);
      const narratorBeat = assistantTurn.beats.find((beat) => beat.speakerType === SpeakerType.Narrator);
      const charFirstMixedTurn = [
        {
          ...assistantTurn,
          beats: [
            { ...charBeat, seq: suite.OneCount },
            { ...narratorBeat, seq: suite.TwoCount },
          ],
        },
      ];
      const charFirstResult = HistoryWindow.buildMessages({
        turns: charFirstMixedTurn,
        maxTurns: suite.MaxTurns,
        budget: createHistoryBudget(null),
        includeSceneHeaders: true,
        onlyNarratorAssistant: true,
      });
      assert.deepEqual(charFirstResult.messages, [
        { role: TurnRole.User, content: suite.SceneHeaderLineOne + settings.LineSeparator + lizeLine },
        { role: TurnRole.Assistant, content: expectedNarration },
      ]);
      assert.equal(
        charFirstResult.messages.some((entry) => entry.content.includes(settings.OpeningLeadIn)),
        false,
      );

      const tightLimit =
        settings.OpeningLeadIn.length +
        expectedNarration.length +
        lizeLine.length +
        settings.ParagraphSeparator.length +
        frostLine.length +
        settings.ParagraphSeparator.length -
        suite.OneToken;
      const tightBudgetResult = HistoryWindow.buildMessages({
        turns: mixedThenUserTurns,
        maxTurns: suite.MaxTurns,
        budget: createHistoryBudget(tightLimit),
        onlyNarratorAssistant: true,
      });
      assert.deepEqual(tightBudgetResult.messages, [{ role: TurnRole.User, content: frostLine }]);
      assert.equal(tightBudgetResult.turnCount, suite.OneCount);

      const whitespaceFixture = createWorldFixture();
      try {
        const allWhitespaceTurns = seedHistoryTurns(whitespaceFixture, [
          historyTurnRow({
            role: TurnRole.Assistant,
            beats: [
              historyBeat(SpeakerType.Narrator, null, suite.BlankNarration),
              historyBeat(SpeakerType.Character, whitespaceFixture.lize, suite.BlankText),
            ],
            witnessIds: [whitespaceFixture.frost.id],
            sceneNumber: suite.SceneOne,
          }),
        ]);
        const whitespaceResult = HistoryWindow.buildMessages({
          turns: allWhitespaceTurns,
          maxTurns: suite.MaxTurns,
          budget: createHistoryBudget(null),
          onlyNarratorAssistant: true,
        });
        assert.deepEqual(whitespaceResult.messages, suite.EmptyMessages);
        assert.equal(whitespaceResult.tokens, suite.ZeroCount);
        assert.equal(whitespaceResult.turnCount, suite.ZeroCount);
      } finally {
        whitespaceFixture.store.close();
      }
    } finally {
      fixture.store.close();
    }
  });

  it('wraps multi-beat Solo opening turns once with wrapAllAssistantBeats and rejects non-boolean flags', () => {
    const suite = HYGIENE_SUITE;
    const settings = HistoryWindow.Settings;
    const fixture = createWorldFixture();
    try {
      const witnessIds = [fixture.frost.id];
      const storedTurns = seedHistoryTurns(fixture, [
        historyTurnRow({
          role: TurnRole.Assistant,
          beats: [
            historyBeat(SpeakerType.Narrator, null, suite.WrappedRainDrums),
            historyBeat(SpeakerType.Character, fixture.lize, suite.LizeSoaked),
          ],
          witnessIds,
          sceneNumber: suite.SceneOne,
        }),
      ]);
      const wrappedResult = HistoryWindow.buildMessages({
        turns: storedTurns,
        maxTurns: suite.MaxTurns,
        budget: createHistoryBudget(null),
        wrapAllAssistantBeats: true,
      });
      const expectedInner =
        suite.RainDrums +
        settings.ParagraphSeparator +
        suite.LizeSoaked;
      assert.deepEqual(wrappedResult.messages, [
        { role: TurnRole.User, content: settings.OpeningLeadIn },
        { role: TurnRole.Assistant, content: HistoryMessageText.narration(expectedInner) },
      ]);
      const assistantMessage = wrappedResult.messages[suite.SecondIndex];
      assert.equal(assistantMessage.content.includes(suite.NestedNarration), false);
      assert.equal(TagReader.read(assistantMessage.content, settings.NarrationTag).length, suite.OneCount);
      assert.equal(
        TagReader.outside(assistantMessage.content, [settings.NarrationTag]).trim().length,
        suite.ZeroCount,
      );

      const unwrappedResult = HistoryWindow.buildMessages({
        turns: storedTurns,
        maxTurns: suite.MaxTurns,
        budget: createHistoryBudget(null),
        wrapAssistantNarration: false,
        wrapAllAssistantBeats: true,
      });
      assert.deepEqual(unwrappedResult.messages, [
        { role: TurnRole.User, content: settings.OpeningLeadIn },
        { role: TurnRole.Assistant, content: expectedInner },
      ]);
      assert.equal(unwrappedResult.messages[suite.SecondIndex].content.includes(suite.NarrationOpenTag), false);

      const baseOptions = {
        turns: storedTurns,
        maxTurns: suite.MaxTurns,
        budget: createHistoryBudget(null),
      };
      assert.throws(
        () => HistoryWindow.buildMessages({ ...baseOptions, onlyNarratorAssistant: suite.BadFlag }),
        TypeError,
      );
      assert.throws(
        () => HistoryWindow.buildMessages({ ...baseOptions, wrapAllAssistantBeats: suite.BadFlag }),
        TypeError,
      );
    } finally {
      fixture.store.close();
    }
  });

  it('includes place-native walkons allowance, ambience guidance, and no-quotes guard in Ensemble Director.planTurn while preserving rules 12 and 13', async () => {
    const suite = HYGIENE_SUITE;
    const fixture = createWorldFixture();
    try {
      const { store, campaign, frost, lize } = fixture;
      const { client, calls } = createScriptedClient(
        [{ text: suite.DirectorReply }, { text: suite.DirectorReply }],
        store,
      );
      const unforcedCampaign = {
        ...campaign,
        encounterConfig: {
          ...campaign.encounterConfig,
          forcedRelation: HistoryWindow.Settings.EmptyText,
        },
      };
      await Director.planTurn({
        campaign: unforcedCampaign,
        characters: [frost, lize],
        preState: unforcedCampaign.sceneState,
        recentTurns: suite.EmptyTurns,
        turnInput: suite.FrostStep,
        mode: TurnMode.Normal,
        encounterRoll: suite.IdleEncounterRoll,
        model: suite.DirectorModel,
        client,
      });

      const unforcedSystem = calls[suite.FirstIndex].payload.messages[suite.FirstIndex].content;
      assert.equal(unforcedSystem.includes(suite.EnsembleRuleFourPlaceNative), true);
      assert.equal(unforcedSystem.includes(suite.EnsembleRuleFourNoExternal), true);
      assert.equal(unforcedSystem.includes(suite.EnsembleNarratorAmbience), true);
      assert.equal(unforcedSystem.includes(suite.EnsembleNarratorNoQuotes), true);
      assert.equal(unforcedSystem.includes(suite.RuleTwelvePrefix), true);
      assert.equal(unforcedSystem.includes(suite.RuleThirteenPrefix), true);
      assert.equal(unforcedSystem.includes(suite.RuleFourteenPrefix), false);

      const forcedCampaign = {
        ...campaign,
        encounterConfig: {
          ...campaign.encounterConfig,
          forcedRelation: suite.ForcedRelationWary,
        },
      };
      await Director.planTurn({
        campaign: forcedCampaign,
        characters: [frost, lize],
        preState: forcedCampaign.sceneState,
        recentTurns: suite.EmptyTurns,
        turnInput: suite.FrostStep,
        mode: TurnMode.Normal,
        encounterRoll: suite.IdleEncounterRoll,
        model: suite.DirectorModel,
        client,
      });

      const forcedSystem = calls[suite.SecondIndex].payload.messages[suite.FirstIndex].content;
      assert.equal(forcedSystem.includes(suite.RuleTwelvePrefix), true);
      assert.equal(forcedSystem.includes(suite.RuleThirteenPrefix), true);
      assert.equal(forcedSystem.includes(suite.RuleFourteenPrefix), true);
      assert.equal(forcedSystem.includes(suite.ForcedRelationWary), true);
    } finally {
      fixture.store.close();
    }
  });
});

/**
 * @param {ReadonlyArray<string>} names
 * @param {{aliases?: Record<string, readonly string[]>, kinds?: Record<string, string>}} [options]
 * @returns {{log: object, subjects: Record<string, string>}}
 * @throws {Error}
 */
function createBookWithSubjects(names, { aliases = {}, kinds = {} } = {}) {
  const log = ScribeLogCore.create();
  let state = ScribeReplay.run(log, []);
  const subjects = {};
  for (const name of names) {
    const synced = ScribeLogCore.syncCharacterSubject(log, state, {
      subjectId: null,
      name,
      aliases: aliases[name] ?? [],
      kind: kinds[name] ?? ScribeCategory.SubjectKinds.Character,
    });
    subjects[name] = synced.subjectId;
    state = ScribeReplay.run(log, []);
  }
  return { log, subjects };
}

describe('StorySlice', () => {
  /**
   * @param {object} log
   * @param {Array<object>} turns
   * @param {string} playerName
   * @returns {{state: object, intake: object, order: Array<{id: string, position: number}>, fingerprints: Map<string, string>}}
   * @throws {Error}
   */
  function replayBook(log, turns, playerName) {
    const intake = ScribeIntakeAdapter.fromTurns(turns, { playerName });
    const order = turns.map((turn) => ({ id: turn.id, position: turn.seq }));
    const fingerprints = new Map(intake.messages.map((message) => [message.id, message.fingerprint]));
    const state = ScribeReplay.run(log, order, null, fingerprints, null, null, intake.messages);
    return { state, intake, order, fingerprints };
  }

  it('renders Option A fixed-attribute history, excludes undecided Reported hair, isolates build forms, and tracks merged history', () => {
    const { log, subjects } = createBookWithSubjects(['Frost', 'Lize', 'OldLize']);
    const turns = [
      { id: 't1', seq: 1, role: TurnRole.User, mode: TurnMode.Normal, rawText: 'Lize dyes her hair black.', sceneNumber: 1, beats: [] },
      { id: 't2', seq: 2, role: TurnRole.Assistant, mode: TurnMode.Normal, rawText: 'Lize blinks.', sceneNumber: 1, beats: [] },
    ];
    let replayed = replayBook(log, turns, 'Frost');

    ScribeLogCore.rule(log, replayed.state, {
      type: ScribeLogCore.Ruling.AddFact,
      subject: subjects.Lize,
      category: 'hair',
      target: null,
      text: 'red',
      hidden: false,
      cite: null,
      position: 0,
      decided: true,
    });
    ScribeLogCore.rule(log, replayBook(log, turns, 'Frost').state, {
      type: ScribeLogCore.Ruling.AddFact,
      subject: subjects.Lize,
      category: 'build',
      target: null,
      text: 'In dragon form she is huge',
      hidden: false,
      cite: null,
      position: 0,
      decided: true,
    });
    ScribeLogCore.rule(log, replayBook(log, turns, 'Frost').state, {
      type: ScribeLogCore.Ruling.AddFact,
      subject: subjects.OldLize,
      category: 'eyes',
      target: null,
      text: 'amber',
      hidden: false,
      cite: null,
      position: 0,
      decided: true,
    });
    ScribeLogCore.rule(log, replayBook(log, turns, 'Frost').state, {
      type: ScribeLogCore.Ruling.Merge,
      from: subjects.OldLize,
      into: subjects.Lize,
    });

    replayed = replayBook(log, turns, 'Frost');
    ScribeLogCore.append(
      log,
      replayed.state,
      [
        {
          type: ScribeAnswer.Type.Scene,
          day: 1,
          first: 1,
          last: 1,
          place: 'Tavern',
          reach: ScribeAnswer.Reach.Public,
          present: [
            { subject: subjects.Frost, label: 'Frost', from: null, until: null },
            { subject: subjects.Lize, label: 'Lize', from: null, until: null },
          ],
          summary: 'Tavern',
        },
        { type: ScribeAnswer.Type.Fact, label: 'Lize', category: 'hair', target: null, text: 'black', position: 1, hidden: false },
        { type: ScribeAnswer.Type.Fact, label: 'Lize', category: 'eyes', target: null, text: 'emerald', position: 1, hidden: false },
        { type: ScribeAnswer.Type.Fact, label: 'Lize', category: 'build', target: null, text: 'In dragon form she is tiny', position: 1, hidden: false },
        { type: ScribeAnswer.Type.Fact, label: 'Lize', category: 'build', target: null, text: 'In human form she is slim', position: 1, hidden: false },
      ],
      { messages: [replayed.intake.messages[0]], origin: ScribeLogCore.Origin.Story },
    );

    replayed = replayBook(log, turns, 'Frost');
    ScribeLogCore.append(
      log,
      replayed.state,
      [
        {
          type: ScribeAnswer.Type.Scene,
          day: 1,
          first: 1,
          last: 2,
          place: 'Tavern',
          reach: ScribeAnswer.Reach.Public,
          present: [
            { subject: subjects.Frost, label: 'Frost', from: null, until: null },
            { subject: subjects.Lize, label: 'Lize', from: null, until: null },
          ],
          summary: 'Tavern',
        },
        { type: ScribeAnswer.Type.Fact, label: 'Lize', category: 'hair', target: null, text: 'blonde', position: 2, hidden: false },
        { type: ScribeAnswer.Type.Fact, label: 'Lize', category: 'skin', target: null, text: 'freckled', position: 2, hidden: false },
        { type: ScribeAnswer.Type.Fact, label: 'Lize', category: 'skin', target: null, text: 'pale', position: 2, hidden: false },
      ],
      { messages: [replayed.intake.messages[1]], origin: ScribeLogCore.Origin.Story },
    );

    const finalState = replayBook(log, turns, 'Frost').state;
    const budget = RequestBudget.create({ contextLength: null, replyReserve: 3000, charsPerToken: 3 });
    const slice = StorySlice.build({
      state: finalState,
      viewer: { omniscient: false, subjectId: subjects.Frost },
      scene: { location: 'Tavern', day: 1, timeLabel: 'Evening', sceneType: SceneType.Public, situation: '' },
      presentSubjectIds: [subjects.Frost, subjects.Lize],
      budget,
    });

    assert.equal(slice.text.includes('hair: black (originally red)'), true);
    assert.equal(slice.text.includes('blonde'), false);
    assert.equal(slice.text.includes('eyes: emerald (originally amber)'), true);
    assert.equal(slice.text.includes('build: In dragon form she is tiny (originally In dragon form she is huge)'), true);
    assert.equal(slice.text.includes('build: In human form she is slim'), true);
    assert.equal(slice.text.includes('In human form she is slim (originally'), false);
    assert.equal(slice.text.includes('skin: freckled'), true);
    assert.equal(slice.text.includes('pale'), false);
  });

  it('never leaks hidden or private-scene prior decided facts, maps ? to unknown, and respects told/widened and omniscient hidden filtering', () => {
    const { log, subjects } = createBookWithSubjects(['Frost', 'Lize', 'Viola', 'Collette']);
    const turns = [
      {
        id: 't1',
        seq: 1,
        role: TurnRole.User,
        mode: TurnMode.Normal,
        rawText: 'Private talk.',
        sceneNumber: 1,
        witnessIds: ['c-frost', 'c-lize'],
        beats: [{ id: 'b1', seq: 1, speakerType: SpeakerType.Player, characterId: 'c-frost', speakerName: 'Frost', text: 'Private talk.', witnessIds: ['c-frost', 'c-lize'] }],
      },
      {
        id: 't2',
        seq: 2,
        role: TurnRole.Assistant,
        mode: TurnMode.Normal,
        rawText: 'Lize whispers.',
        sceneNumber: 1,
        witnessIds: ['c-frost', 'c-lize'],
        beats: [{ id: 'b2', seq: 1, speakerType: SpeakerType.Character, characterId: 'c-lize', speakerName: 'Lize', text: 'Lize whispers.', witnessIds: ['c-frost', 'c-lize'] }],
      },
      {
        id: 't3',
        seq: 3,
        role: TurnRole.User,
        mode: TurnMode.Normal,
        rawText: 'Public hall.',
        sceneNumber: 2,
        witnessIds: ['c-frost', 'c-lize', 'c-viola', 'c-collette'],
        beats: [{ id: 'b3', seq: 1, speakerType: SpeakerType.Player, characterId: 'c-frost', speakerName: 'Frost', text: 'Public hall.', witnessIds: ['c-frost', 'c-lize', 'c-viola', 'c-collette'] }],
      },
    ];

    let replayed = replayBook(log, turns, 'Frost');
    ScribeLogCore.rule(log, replayed.state, {
      type: ScribeLogCore.Ruling.AddFact,
      subject: subjects.Lize,
      category: 'age',
      target: null,
      text: '?',
      hidden: false,
      cite: null,
      position: 0,
      decided: true,
    });
    ScribeLogCore.rule(log, replayBook(log, turns, 'Frost').state, {
      type: ScribeLogCore.Ruling.AddFact,
      subject: subjects.Lize,
      category: 'eyes',
      target: null,
      text: 'silver',
      hidden: true,
      cite: null,
      position: 0,
      decided: true,
    });

    replayed = replayBook(log, turns, 'Frost');
    ScribeLogCore.append(
      log,
      replayed.state,
      [
        {
          type: ScribeAnswer.Type.Scene,
          day: 1,
          first: 1,
          last: 2,
          place: 'Bedroom',
          reach: ScribeAnswer.Reach.Private,
          present: [
            { subject: subjects.Frost, label: 'Frost', from: null, until: null },
            { subject: subjects.Lize, label: 'Lize', from: null, until: null },
          ],
          summary: 'Bedroom talk',
        },
        { type: ScribeAnswer.Type.Fact, label: 'Lize', category: 'hair', target: null, text: 'red', position: 1, hidden: false },
        { type: ScribeAnswer.Type.Fact, label: 'Lize', category: 'location', target: null, text: 'upstairs bedroom', position: 2, hidden: false },
        { type: ScribeAnswer.Type.Fact, label: 'Lize', category: 'trait', target: null, text: 'smuggles ciphers', position: 2, hidden: true },
        { type: ScribeAnswer.Type.ThreadOpen, text: 'Find Lize cipher key', position: 2, subject: subjects.Lize },
      ],
      { messages: replayed.intake.messages.slice(0, 2), origin: ScribeLogCore.Origin.Story },
    );

    replayed = replayBook(log, turns, 'Frost');
    ScribeLogCore.append(
      log,
      replayed.state,
      [
        {
          type: ScribeAnswer.Type.Scene,
          day: 1,
          first: 3,
          last: 3,
          place: 'Main Hall',
          reach: ScribeAnswer.Reach.Public,
          present: [
            { subject: subjects.Frost, label: 'Frost', from: null, until: null },
            { subject: subjects.Lize, label: 'Lize', from: null, until: null },
            { subject: subjects.Viola, label: 'Viola', from: null, until: null },
          ],
          summary: 'Main Hall',
        },
        { type: ScribeAnswer.Type.Fact, label: 'Lize', category: 'eyes', target: null, text: 'green', position: 3, hidden: false },
        { type: ScribeAnswer.Type.Fact, label: 'Lize', category: 'hair', target: null, text: 'black', position: 3, hidden: false },
      ],
      { messages: [replayed.intake.messages[2]], origin: ScribeLogCore.Origin.Story },
    );

    const stateBeforeTold = replayBook(log, turns, 'Frost').state;
    const secretTrait = stateBeforeTold.facts.find((fact) => fact.text === 'smuggles ciphers');
    const silverEyes = stateBeforeTold.facts.find((fact) => fact.text === 'silver');
    ScribeLogCore.rule(log, stateBeforeTold, {
      type: ScribeLogCore.Ruling.Widen,
      fact: secretTrait.id,
      to: [subjects.Viola],
      exact: true,
    });
    ScribeLogCore.rule(log, replayBook(log, turns, 'Frost').state, {
      type: ScribeLogCore.Ruling.Widen,
      fact: silverEyes.id,
      to: [subjects.Viola],
      exact: true,
    });

    const finalState = replayBook(log, turns, 'Frost').state;
    const turnsById = new Map(turns.map((turn) => [turn.id, turn]));
    const budget = RequestBudget.create({ contextLength: null, replyReserve: 3000, charsPerToken: 3 });
    const scene = { location: 'Main Hall', day: 1, timeLabel: '', sceneType: SceneType.Public, situation: 'Gathering.' };

    const colletteSlice = StorySlice.build({
      state: finalState,
      viewer: { omniscient: false, subjectId: subjects.Collette, characterId: 'c-collette' },
      scene,
      presentSubjectIds: [subjects.Frost, subjects.Lize, subjects.Collette],
      budget,
      turnsById,
    });
    assert.equal(colletteSlice.text.includes('age: unknown'), true);
    assert.equal(colletteSlice.text.includes('?'), false);
    assert.equal(colletteSlice.text.includes('originally silver'), false);
    assert.equal(colletteSlice.text.includes('originally red'), false);
    assert.equal(colletteSlice.text.includes('upstairs bedroom'), false);
    assert.equal(colletteSlice.text.includes('smuggles ciphers'), false);
    assert.equal(colletteSlice.text.includes('Find Lize cipher key'), false);

    const violaSlice = StorySlice.build({
      state: finalState,
      viewer: { omniscient: false, subjectId: subjects.Viola, characterId: 'c-viola' },
      scene,
      presentSubjectIds: [subjects.Frost, subjects.Lize, subjects.Viola],
      budget,
      turnsById,
    });
    assert.equal(violaSlice.text.includes('eyes: green (originally silver)'), true);
    assert.equal(violaSlice.text.includes('smuggles ciphers'), true);
    assert.equal(violaSlice.text.includes('Find Lize cipher key'), false);

    const frostSlice = StorySlice.build({
      state: finalState,
      viewer: { omniscient: false, subjectId: subjects.Frost, characterId: 'c-frost' },
      scene,
      presentSubjectIds: [subjects.Frost, subjects.Lize],
      budget,
      turnsById,
    });
    assert.equal(frostSlice.text.includes('hair: black (originally red)'), true);
    assert.equal(frostSlice.text.includes('Find Lize cipher key'), true);

    const narratorSlice = StorySlice.build({
      state: finalState,
      viewer: { omniscient: true, subjectId: null },
      scene,
      presentSubjectIds: [subjects.Frost, subjects.Lize],
      budget,
      turnsById,
    });
    assert.equal(narratorSlice.text.includes('smuggles ciphers'), false);
    assert.equal(narratorSlice.text.includes('originally silver'), false);
    assert.equal(narratorSlice.text.includes('Find Lize cipher key'), true);
  });

  it('orders rulings before newer story facts, deduplicates viewer, matches aliases safely in Section 6, and stops cleanly at tight budget after Sections 1-3', () => {
    const { log, subjects } = createBookWithSubjects(
      ['Frost', 'Lize', 'Collette', 'Al', 'Mirra'],
      { aliases: { Collette: ['Cook Collette'] } },
    );
    const turns = [
      { id: 't1', seq: 1, role: TurnRole.Assistant, mode: TurnMode.Normal, rawText: 'Turn 1', sceneNumber: 1, beats: [] },
      { id: 't2', seq: 2, role: TurnRole.Assistant, mode: TurnMode.Normal, rawText: 'Turn 2', sceneNumber: 1, beats: [] },
    ];
    let replayed = replayBook(log, turns, 'Frost');
    ScribeLogCore.rule(log, replayed.state, {
      type: ScribeLogCore.Ruling.AddFact,
      subject: subjects.Frost,
      category: 'role',
      target: null,
      text: 'caravan scout',
      hidden: false,
      cite: null,
      position: 0,
    });
    ScribeLogCore.rule(log, replayBook(log, turns, 'Frost').state, {
      type: ScribeLogCore.Ruling.AddFact,
      subject: subjects.Lize,
      category: 'role',
      target: null,
      text: 'quartermaster',
      hidden: false,
      cite: null,
      position: 0,
    });
    ScribeLogCore.rule(log, replayBook(log, turns, 'Frost').state, {
      type: ScribeLogCore.Ruling.AddFact,
      subject: subjects.Al,
      category: 'role',
      target: null,
      text: 'blacksmith',
      hidden: false,
      cite: null,
      position: 0,
    });
    ScribeLogCore.rule(log, replayBook(log, turns, 'Frost').state, {
      type: ScribeLogCore.Ruling.AddFact,
      subject: subjects.Mirra,
      category: 'role',
      target: null,
      text: 'cart driver',
      hidden: false,
      cite: null,
      position: 0,
    });

    replayed = replayBook(log, turns, 'Frost');
    ScribeLogCore.append(
      log,
      replayed.state,
      [
        {
          type: ScribeAnswer.Type.Scene,
          day: 2,
          first: 1,
          last: 2,
          place: 'Courtyard',
          reach: ScribeAnswer.Reach.Public,
          present: [
            { subject: subjects.Frost, label: 'Frost', from: null, until: null },
            { subject: subjects.Lize, label: 'Lize', from: null, until: null },
          ],
          summary: 'Courtyard',
        },
        { type: ScribeAnswer.Type.Fact, label: 'Frost', category: 'belonging', target: null, text: 'lantern', position: 2, hidden: false },
        { type: ScribeAnswer.Type.Fact, label: 'Lize', category: 'condition', target: null, text: 'tired from watch', position: 2, hidden: false },
        { type: ScribeAnswer.Type.Fact, label: 'Collette', category: 'trait', target: null, text: 'cheerful cook', position: 2, hidden: false },
        { type: ScribeAnswer.Type.Fact, label: 'Frost', category: 'relation', target: 'Lize', text: 'trusts her implicitly', position: 2, hidden: false },
        { type: ScribeAnswer.Type.ThreadOpen, text: 'Inspect Frost and Lize wagon', position: 2 },
      ],
      { messages: replayed.intake.messages, origin: ScribeLogCore.Origin.Story },
    );

    const state = replayBook(log, turns, 'Frost').state;
    const scene = { location: 'Courtyard', day: 2, timeLabel: 'Dusk', sceneType: SceneType.Public, situation: 'Packing.' };
    const unboundedBudget = RequestBudget.create({ contextLength: null, replyReserve: 3000, charsPerToken: 3 });

    const fullSlice = StorySlice.build({
      state,
      viewer: { omniscient: false, subjectId: subjects.Frost, characterId: 'c-frost' },
      scene,
      presentSubjectIds: [subjects.Frost, subjects.Lize],
      namedText: 'I always ask Collette-chan about supper.',
      playerName: 'Frost',
      budget: unboundedBudget,
    });

    assert.deepEqual(fullSlice.text.match(/^- Frost:/gm), ['- Frost:']);
    assert.equal(
      fullSlice.text.indexOf('role: quartermaster') < fullSlice.text.indexOf('condition: tired from watch'),
      true,
    );
    assert.equal(fullSlice.text.includes('Relations:\n- Frost -> Lize: trusts her implicitly'), true);
    assert.equal(fullSlice.text.includes('Open threads:\n- Inspect Frost and Lize wagon'), true);
    assert.equal(fullSlice.text.includes('Known facts:\n- Collette: trait: cheerful cook'), true);
    assert.equal(fullSlice.text.includes('blacksmith'), false);
    assert.equal(fullSlice.text.includes('cart driver'), false);

    const sectionsOneToThree = [
      '<story_state>',
      'Location: Courtyard | Time: Day 2, Dusk | public',
      'Present: Frost, Lize',
      'Situation: Packing.',
      '- Frost: role: caravan scout | Items: lantern',
      '- Lize: role: quartermaster; condition: tired from watch',
      '</story_state>',
    ].join('\n');
    const exactTokensForOneToThree = Math.ceil(sectionsOneToThree.length / 3);
    const tightBudget = RequestBudget.create({
      contextLength: 3000 + exactTokensForOneToThree,
      replyReserve: 3000,
      charsPerToken: 3,
    });

    const tightSlice = StorySlice.build({
      state,
      viewer: { omniscient: false, subjectId: subjects.Frost, characterId: 'c-frost' },
      scene,
      presentSubjectIds: [subjects.Frost, subjects.Lize],
      namedText: 'I always ask Collette-chan about supper.',
      playerName: 'Frost',
      budget: tightBudget,
    });

    assert.equal(tightSlice.text, sectionsOneToThree);
    assert.equal(tightSlice.tokens <= exactTokensForOneToThree, true);
    assert.equal(tightSlice.text.includes('Relations:'), false);
    assert.equal(tightSlice.text.includes('Open threads:'), false);
    assert.equal(tightSlice.text.includes('Known facts:'), false);

    const zeroBudget = RequestBudget.create({ contextLength: 3000, replyReserve: 3000, charsPerToken: 3 });
    const emptySlice = StorySlice.build({
      state,
      viewer: { omniscient: false, subjectId: subjects.Frost },
      scene,
      presentSubjectIds: [subjects.Frost],
      budget: zeroBudget,
    });
    assert.deepEqual(emptySlice, { text: '', tokens: 0 });
  });

  it('validates arguments strictly', () => {
    const budget = RequestBudget.create({ contextLength: null, replyReserve: 3000, charsPerToken: 3 });
    const state = { subjects: [], facts: [], threads: [], scenes: [] };
    const viewer = { omniscient: false, subjectId: null };
    const scene = { location: 'Hall', day: 1, timeLabel: '', sceneType: SceneType.Public, situation: '' };

    assert.throws(() => StorySlice.build(null), TypeError);
    assert.throws(() => StorySlice.build({ state: null, viewer, scene, budget }), TypeError);
    assert.throws(() => StorySlice.build({ state: { subjects: [] }, viewer, scene, budget }), TypeError);
    assert.throws(() => StorySlice.build({ state, viewer: { omniscient: 'yes', subjectId: null }, scene, budget }), TypeError);
    assert.throws(() => StorySlice.build({ state, viewer: { omniscient: false, subjectId: '' }, scene, budget }), RangeError);
    assert.throws(() => StorySlice.build({ state, viewer: { omniscient: false, subjectId: null, characterId: '  ' }, scene, budget }), RangeError);
    assert.throws(() => StorySlice.build({ state, viewer, scene: { ...scene, day: 0 }, budget }), RangeError);
    assert.throws(() => StorySlice.build({ state, viewer, scene: { ...scene, sceneType: 'secret' }, budget }), RangeError);
    assert.throws(() => StorySlice.build({ state, viewer, scene, presentSubjectIds: [5], budget }), TypeError);
    assert.throws(() => StorySlice.build({ state, viewer, scene, remoteSubjectIds: [null], budget }), TypeError);
    assert.throws(() => StorySlice.build({ state, viewer, scene, namedText: 5, budget }), TypeError);
    assert.throws(() => StorySlice.build({ state, viewer, scene, playerName: 5, budget }), TypeError);
    assert.throws(() => StorySlice.build({ state, viewer, scene, budget, usedTokens: -1 }), RangeError);
    assert.throws(() => StorySlice.build({ state, viewer, scene, budget, turnsById: [] }), TypeError);
  });

  it('handles pinned build forms in Option A, remote deduplication, omniscient and alias relations, thread priority with turnsById, and Section 2 overflow packing', () => {
    const { log, subjects } = createBookWithSubjects(['Frost', 'Lize', 'Viola']);
    const turns = [
      { id: 't1', seq: 1, role: TurnRole.User, mode: TurnMode.Normal, rawText: 'Dragon shifts.', sceneNumber: 1, beats: [] },
      {
        id: 't2',
        seq: 2,
        role: TurnRole.Assistant,
        mode: TurnMode.Normal,
        rawText: 'Lize speaks.',
        sceneNumber: 1,
        beats: [{ id: 'b2', seq: 1, speakerType: SpeakerType.Character, characterId: 'c-lize', speakerName: 'Lize', text: 'Lize speaks.', witnessIds: ['c-frost', 'c-lize'] }],
      },
    ];

    let replayed = replayBook(log, turns, 'Frost');
    ScribeLogCore.rule(log, replayed.state, {
      type: ScribeLogCore.Ruling.AddFact,
      subject: subjects.Frost,
      category: 'role',
      target: null,
      text: 'scout captain',
      hidden: false,
      cite: null,
      position: 0,
    });
    ScribeLogCore.rule(log, replayBook(log, turns, 'Frost').state, {
      type: ScribeLogCore.Ruling.AddFact,
      subject: subjects.Frost,
      category: 'build',
      target: null,
      text: 'In dragon form he is massive',
      hidden: false,
      cite: null,
      position: 0,
      decided: true,
    });
    ScribeLogCore.rule(log, replayBook(log, turns, 'Frost').state, {
      type: ScribeLogCore.Ruling.AddFact,
      subject: subjects.Frost,
      category: 'build',
      target: null,
      text: 'In human form he is wiry',
      hidden: false,
      cite: null,
      position: 0,
      decided: true,
    });
    ScribeLogCore.rule(log, replayBook(log, turns, 'Frost').state, {
      type: ScribeLogCore.Ruling.Pin,
      subject: subjects.Frost,
      category: 'build',
      target: null,
      text: 'In dragon form he is sleek',
      hidden: false,
      winner: null,
    });
    ScribeLogCore.append(
      log,
      replayBook(log, turns, 'Frost').state,
      [{ type: ScribeAnswer.Type.ThreadOpen, text: 'Frost must guard the gate', position: 0 }],
      { messages: [], origin: ScribeLogCore.Origin.Notes },
    );

    replayed = replayBook(log, turns, 'Frost');
    ScribeLogCore.append(
      log,
      replayed.state,
      [
        {
          type: ScribeAnswer.Type.Scene,
          day: 1,
          first: 1,
          last: 1,
          place: 'Bridge',
          reach: ScribeAnswer.Reach.Public,
          present: [
            { subject: subjects.Frost, label: 'Frost', from: null, until: null },
            { subject: subjects.Lize, label: 'Lize', from: null, until: null },
            { subject: subjects.Viola, label: 'Viola', from: null, until: null },
          ],
          summary: 'Bridge',
        },
        { type: ScribeAnswer.Type.Fact, label: 'Frost', category: 'relation', target: 'Lady Lize', text: 'covers her flank', position: 1, hidden: false },
      ],
      { messages: [replayed.intake.messages[0]], origin: ScribeLogCore.Origin.Story },
    );

    replayed = replayBook(log, turns, 'Frost');
    ScribeLogCore.append(
      log,
      replayed.state,
      [
        {
          type: ScribeAnswer.Type.Scene,
          day: 1,
          first: 1,
          last: 2,
          place: 'Bridge',
          reach: ScribeAnswer.Reach.Public,
          present: [
            { subject: subjects.Frost, label: 'Frost', from: null, until: null },
            { subject: subjects.Lize, label: 'Lize', from: null, until: null },
            { subject: subjects.Viola, label: 'Viola', from: null, until: null },
          ],
          summary: 'Bridge',
        },
        { type: ScribeAnswer.Type.Alias, label: 'Lize', name: 'Lady Lize', position: 2 },
        { type: ScribeAnswer.Type.Fact, label: 'Frost', category: 'condition', target: null, text: 'soaked by freezing rain', position: 2, hidden: false },
        { type: ScribeAnswer.Type.Fact, label: 'Lize', category: 'relation', target: 'Viola', text: 'owes her a favor', position: 2, hidden: false },
        { type: ScribeAnswer.Type.ThreadOpen, text: 'Unlock Frost seal before dawn', position: 2 },
      ],
      { messages: [replayed.intake.messages[1]], origin: ScribeLogCore.Origin.Story },
    );

    const state = replayBook(log, turns, 'Frost').state;
    const turnsPlain = Object.fromEntries(turns.map((turn) => [turn.id, turn]));
    const scene = { location: 'Bridge', day: 1, timeLabel: 'Dawn', sceneType: SceneType.Public, situation: 'Stand.' };
    const unbounded = RequestBudget.create({ contextLength: null, replyReserve: 3000, charsPerToken: 3 });

    const frostSlice = StorySlice.build({
      state,
      viewer: { omniscient: false, subjectId: subjects.Frost, characterId: 'c-frost' },
      scene,
      presentSubjectIds: [subjects.Frost, subjects.Lize],
      remoteSubjectIds: [subjects.Lize, subjects.Viola],
      budget: unbounded,
      turnsById: turnsPlain,
    });
    assert.equal(frostSlice.text.includes('Present: Frost, Lize\nRemote: Viola\n'), true);
    assert.equal(frostSlice.text.includes('build: In dragon form he is sleek (originally In dragon form he is massive)'), true);
    assert.equal(frostSlice.text.includes('build: In human form he is wiry'), true);
    assert.equal(frostSlice.text.includes('- Frost -> Lady Lize: covers her flank'), true);
    assert.equal(frostSlice.text.includes('owes her a favor'), false);
    assert.equal(
      frostSlice.text.indexOf('- Frost must guard the gate') < frostSlice.text.indexOf('- Unlock Frost seal before dawn'),
      true,
    );

    const narratorSlice = StorySlice.build({
      state,
      viewer: { omniscient: true, subjectId: null },
      scene,
      presentSubjectIds: [subjects.Lize],
      remoteSubjectIds: [subjects.Viola],
      budget: unbounded,
    });
    assert.equal(narratorSlice.text.includes('- Lize -> Viola: owes her a favor'), true);

    const prefixWithTwoFacts = [
      '<story_state>',
      'Location: Bridge | Time: Day 1, Dawn | public',
      'Present: Frost, Lize',
      'Remote: Viola',
      'Situation: Stand.',
      '- Frost: role: scout captain; build: In human form he is wiry',
      '</story_state>',
    ].join('\n');
    const sec2Budget = RequestBudget.create({
      contextLength: 3000 + Math.ceil(prefixWithTwoFacts.length / 3),
      replyReserve: 3000,
      charsPerToken: 3,
    });
    const sec2OverflowSlice = StorySlice.build({
      state,
      viewer: { omniscient: false, subjectId: subjects.Frost },
      scene,
      presentSubjectIds: [subjects.Frost, subjects.Lize],
      remoteSubjectIds: [subjects.Viola],
      budget: sec2Budget,
    });
    assert.equal(sec2OverflowSlice.text, prefixWithTwoFacts);
    assert.equal(sec2OverflowSlice.text.includes('sleek'), false);
    assert.equal(sec2OverflowSlice.text.includes('soaked by freezing rain'), false);
    assert.equal(sec2OverflowSlice.text.includes('Relations:'), false);
  });

  it('blocks secret hidden or private-scene aka aliases across Sections 4-6 for character and omniscient viewers', () => {
    const { log, subjects } = createBookWithSubjects(['Frost', 'Lize', 'Viola', 'Collette', 'Shadow']);
    const turns = [
      { id: 't1', seq: 1, role: TurnRole.User, mode: TurnMode.Normal, rawText: 'Public rumor.', sceneNumber: 1, beats: [] },
      { id: 't2', seq: 2, role: TurnRole.Assistant, mode: TurnMode.Normal, rawText: 'Private meeting.', sceneNumber: 2, beats: [] },
      { id: 't3', seq: 3, role: TurnRole.User, mode: TurnMode.Normal, rawText: 'Hall scene.', sceneNumber: 3, beats: [] },
    ];

    let replayed = replayBook(log, turns, 'Frost');
    ScribeLogCore.rule(log, replayed.state, {
      type: ScribeLogCore.Ruling.AddFact,
      subject: subjects.Collette,
      category: 'role',
      target: null,
      text: 'tavern cook',
      hidden: false,
      cite: null,
      position: 0,
    });
    ScribeLogCore.rule(log, replayBook(log, turns, 'Frost').state, {
      type: ScribeLogCore.Ruling.AddFact,
      subject: subjects.Shadow,
      category: 'role',
      target: null,
      text: 'courier',
      hidden: false,
      cite: null,
      position: 0,
    });

    replayed = replayBook(log, turns, 'Frost');
    ScribeLogCore.append(
      log,
      replayed.state,
      [
        {
          type: ScribeAnswer.Type.Scene,
          day: 1,
          first: 1,
          last: 1,
          place: 'Square',
          reach: ScribeAnswer.Reach.Public,
          present: [
            { subject: subjects.Frost, label: 'Frost', from: null, until: null },
            { subject: subjects.Viola, label: 'Viola', from: null, until: null },
          ],
          summary: 'Square',
        },
        { type: ScribeAnswer.Type.Fact, label: 'Viola', category: 'relation', target: 'Nightblade', text: 'suspects her secretly', position: 1, hidden: false },
      ],
      { messages: [replayed.intake.messages[0]], origin: ScribeLogCore.Origin.Story },
    );

    replayed = replayBook(log, turns, 'Frost');
    ScribeLogCore.append(
      log,
      replayed.state,
      [
        {
          type: ScribeAnswer.Type.Scene,
          day: 1,
          first: 2,
          last: 2,
          place: 'Cellar',
          reach: ScribeAnswer.Reach.Private,
          present: [
            { subject: subjects.Frost, label: 'Frost', from: null, until: null },
            { subject: subjects.Lize, label: 'Lize', from: null, until: null },
          ],
          summary: 'Cellar',
        },
        { type: ScribeAnswer.Type.Fact, label: 'Shadow', category: 'aka', target: null, text: 'Whisper', position: 2, hidden: false },
        { type: ScribeAnswer.Type.Fact, label: 'Lize', category: 'aka', target: null, text: 'Raven', position: 2, hidden: false },
      ],
      { messages: [replayed.intake.messages[1]], origin: ScribeLogCore.Origin.Story },
    );

    replayed = replayBook(log, turns, 'Frost');
    ScribeLogCore.append(
      log,
      replayed.state,
      [
        {
          type: ScribeAnswer.Type.Scene,
          day: 1,
          first: 3,
          last: 3,
          place: 'Hall',
          reach: ScribeAnswer.Reach.Public,
          present: [
            { subject: subjects.Frost, label: 'Frost', from: null, until: null },
            { subject: subjects.Viola, label: 'Viola', from: null, until: null },
            { subject: subjects.Collette, label: 'Collette', from: null, until: null },
            { subject: subjects.Lize, label: 'Lize', from: null, until: null },
          ],
          summary: 'Hall',
        },
        { type: ScribeAnswer.Type.Fact, label: 'Collette', category: 'aka', target: null, text: 'Nightblade', position: 3, hidden: true },
        { type: ScribeAnswer.Type.ThreadOpen, text: 'Ask Nightblade about the ledger', position: 3 },
        { type: ScribeAnswer.Type.ThreadOpen, text: 'Track Raven at the docks', position: 3 },
      ],
      { messages: [replayed.intake.messages[2]], origin: ScribeLogCore.Origin.Story },
    );

    const state = replayBook(log, turns, 'Frost').state;
    const budget = RequestBudget.create({ contextLength: null, replyReserve: 3000, charsPerToken: 3 });
    const scene = { location: 'Hall', day: 1, timeLabel: 'Noon', sceneType: SceneType.Public, situation: 'Busy.' };

    const violaSlice = StorySlice.build({
      state,
      viewer: { omniscient: false, subjectId: subjects.Viola, characterId: 'c-viola' },
      scene,
      presentSubjectIds: [subjects.Viola, subjects.Collette, subjects.Lize],
      namedText: 'I heard Whisper and Nightblade mentioned earlier.',
      budget,
    });
    assert.equal(violaSlice.text.includes('suspects her secretly'), false);
    assert.equal(violaSlice.text.includes('Ask Nightblade about the ledger'), false);
    assert.equal(violaSlice.text.includes('Track Raven at the docks'), false);
    assert.equal(violaSlice.text.includes('courier'), false);

    const frostSlice = StorySlice.build({
      state,
      viewer: { omniscient: false, subjectId: subjects.Frost, characterId: 'c-frost' },
      scene,
      presentSubjectIds: [subjects.Frost, subjects.Viola, subjects.Lize],
      namedText: 'Look for Whisper and Nightblade.',
      budget,
    });
    assert.equal(frostSlice.text.includes('Track Raven at the docks'), true);
    assert.equal(frostSlice.text.includes('Known facts:\n- Shadow: role: courier'), true);
    assert.equal(frostSlice.text.includes('tavern cook'), false);

    const narratorSlice = StorySlice.build({
      state,
      viewer: { omniscient: true, subjectId: null },
      scene,
      presentSubjectIds: [subjects.Viola, subjects.Collette],
      namedText: 'Search for Whisper and Nightblade.',
      budget,
    });
    assert.equal(narratorSlice.text.includes('suspects her secretly'), false);
    assert.equal(narratorSlice.text.includes('Ask Nightblade about the ledger'), false);
    assert.equal(narratorSlice.text.includes('Known facts:\n- Shadow: role: courier'), true);
  });

  it('suppresses originally on reverted or normalized-identical values, keeps 3-step earliest history, and handles superseded Pin and same-batch player turns', () => {
    const { log, subjects } = createBookWithSubjects(['Frost', 'Lize']);
    const turns = [
      { id: 't1', seq: 1, role: TurnRole.User, mode: TurnMode.Normal, rawText: 'Hair black, eyes gray.', sceneNumber: 1, beats: [] },
      { id: 't2', seq: 2, role: TurnRole.User, mode: TurnMode.Normal, rawText: 'Hair silver or red.', sceneNumber: 1, beats: [] },
      { id: 't3', seq: 3, role: TurnRole.User, mode: TurnMode.Normal, rawText: 'Skin tan.', sceneNumber: 1, beats: [] },
    ];

    let replayed = replayBook(log, turns, 'Frost');
    ScribeLogCore.rule(log, replayed.state, {
      type: ScribeLogCore.Ruling.AddFact,
      subject: subjects.Lize,
      category: 'hair',
      target: null,
      text: 'red',
      hidden: false,
      cite: null,
      position: 0,
      decided: true,
    });
    ScribeLogCore.rule(log, replayBook(log, turns, 'Frost').state, {
      type: ScribeLogCore.Ruling.AddFact,
      subject: subjects.Lize,
      category: 'eyes',
      target: null,
      text: 'grey',
      hidden: false,
      cite: null,
      position: 0,
      decided: true,
    });
    ScribeLogCore.rule(log, replayBook(log, turns, 'Frost').state, {
      type: ScribeLogCore.Ruling.Pin,
      subject: subjects.Lize,
      category: 'skin',
      target: null,
      text: 'porcelain',
      hidden: false,
      winner: null,
    });

    replayed = replayBook(log, turns, 'Frost');
    ScribeLogCore.append(
      log,
      replayed.state,
      [
        {
          type: ScribeAnswer.Type.Scene,
          day: 1,
          first: 1,
          last: 2,
          place: 'Hall',
          reach: ScribeAnswer.Reach.Public,
          present: [
            { subject: subjects.Frost, label: 'Frost', from: null, until: null },
            { subject: subjects.Lize, label: 'Lize', from: null, until: null },
          ],
          summary: 'Hall',
        },
        { type: ScribeAnswer.Type.Fact, label: 'Lize', category: 'hair', target: null, text: 'black', position: 1, hidden: false },
        { type: ScribeAnswer.Type.Fact, label: 'Lize', category: 'eyes', target: null, text: 'gray', position: 1, hidden: false },
        { type: ScribeAnswer.Type.Fact, label: 'Lize', category: 'age', target: null, text: 'twenty', position: 1, hidden: false },
        { type: ScribeAnswer.Type.Fact, label: 'Lize', category: 'age', target: null, text: 'twenty-two', position: 2, hidden: false },
      ],
      { messages: replayed.intake.messages.slice(0, 2), origin: ScribeLogCore.Origin.Story },
    );

    replayed = replayBook(log, turns, 'Frost');
    ScribeLogCore.append(
      log,
      replayed.state,
      [
        {
          type: ScribeAnswer.Type.Scene,
          day: 1,
          first: 1,
          last: 3,
          place: 'Hall',
          reach: ScribeAnswer.Reach.Public,
          present: [
            { subject: subjects.Frost, label: 'Frost', from: null, until: null },
            { subject: subjects.Lize, label: 'Lize', from: null, until: null },
          ],
          summary: 'Hall',
        },
        { type: ScribeAnswer.Type.Fact, label: 'Lize', category: 'hair', target: null, text: 'red', position: 3, hidden: false },
        { type: ScribeAnswer.Type.Fact, label: 'Lize', category: 'skin', target: null, text: 'sun-tanned', position: 3, hidden: false },
      ],
      { messages: [replayed.intake.messages[2]], origin: ScribeLogCore.Origin.Story },
    );

    const budget = RequestBudget.create({ contextLength: null, replyReserve: 3000, charsPerToken: 3 });
    const scene = { location: 'Hall', day: 1, timeLabel: 'Day', sceneType: SceneType.Public, situation: '' };
    const revertedSlice = StorySlice.build({
      state: replayBook(log, turns, 'Frost').state,
      viewer: { omniscient: false, subjectId: subjects.Frost },
      scene,
      presentSubjectIds: [subjects.Frost, subjects.Lize],
      budget,
    });
    assert.equal(revertedSlice.text.includes('hair: red;'), true);
    assert.equal(revertedSlice.text.includes('hair: red (originally'), false);
    assert.equal(revertedSlice.text.includes('eyes: gray'), true);
    assert.equal(revertedSlice.text.includes('eyes: gray (originally'), false);
    assert.equal(revertedSlice.text.includes('age: twenty-two (originally twenty)'), true);
    assert.equal(revertedSlice.text.includes('skin: sun-tanned (originally porcelain)'), true);

    const threeStepSetup = createBookWithSubjects(['Frost', 'Lize']);
    const threeTurns = [
      { id: 'u1', seq: 1, role: TurnRole.User, mode: TurnMode.Normal, rawText: 'Black hair.', sceneNumber: 1, beats: [] },
      { id: 'u2', seq: 2, role: TurnRole.User, mode: TurnMode.Normal, rawText: 'Silver hair.', sceneNumber: 1, beats: [] },
    ];
    let threeReplayed = replayBook(threeStepSetup.log, threeTurns, 'Frost');
    ScribeLogCore.rule(threeStepSetup.log, threeReplayed.state, {
      type: ScribeLogCore.Ruling.AddFact,
      subject: threeStepSetup.subjects.Lize,
      category: 'hair',
      target: null,
      text: 'red',
      hidden: false,
      cite: null,
      position: 0,
      decided: true,
    });
    threeReplayed = replayBook(threeStepSetup.log, threeTurns, 'Frost');
    ScribeLogCore.append(
      threeStepSetup.log,
      threeReplayed.state,
      [
        {
          type: ScribeAnswer.Type.Scene,
          day: 1,
          first: 1,
          last: 1,
          place: 'Hall',
          reach: ScribeAnswer.Reach.Public,
          present: [
            { subject: threeStepSetup.subjects.Frost, label: 'Frost', from: null, until: null },
            { subject: threeStepSetup.subjects.Lize, label: 'Lize', from: null, until: null },
          ],
          summary: 'Hall',
        },
        { type: ScribeAnswer.Type.Fact, label: 'Lize', category: 'hair', target: null, text: 'black', position: 1, hidden: false },
      ],
      { messages: [threeReplayed.intake.messages[0]], origin: ScribeLogCore.Origin.Story },
    );
    threeReplayed = replayBook(threeStepSetup.log, threeTurns, 'Frost');
    ScribeLogCore.append(
      threeStepSetup.log,
      threeReplayed.state,
      [
        {
          type: ScribeAnswer.Type.Scene,
          day: 1,
          first: 1,
          last: 2,
          place: 'Hall',
          reach: ScribeAnswer.Reach.Public,
          present: [
            { subject: threeStepSetup.subjects.Frost, label: 'Frost', from: null, until: null },
            { subject: threeStepSetup.subjects.Lize, label: 'Lize', from: null, until: null },
          ],
          summary: 'Hall',
        },
        { type: ScribeAnswer.Type.Fact, label: 'Lize', category: 'hair', target: null, text: 'silver', position: 2, hidden: false },
      ],
      { messages: [threeReplayed.intake.messages[1]], origin: ScribeLogCore.Origin.Story },
    );
    const threeSlice = StorySlice.build({
      state: replayBook(threeStepSetup.log, threeTurns, 'Frost').state,
      viewer: { omniscient: false, subjectId: threeStepSetup.subjects.Frost },
      scene,
      presentSubjectIds: [threeStepSetup.subjects.Frost, threeStepSetup.subjects.Lize],
      budget,
    });
    assert.equal(threeSlice.text.includes('hair: silver (originally red)'), true);
  });

  it('matches adjacent RP formatting, enforces turnsById witness authority in public scenes, skips duplicating present subjects in Section 6, and orders story facts newest-first', () => {
    const { log, subjects } = createBookWithSubjects(['Frost', 'Lize', 'Collette', 'Al']);
    const turns = [
      {
        id: 't1',
        seq: 1,
        role: TurnRole.Assistant,
        mode: TurnMode.Normal,
        rawText: 'Quiet chat.',
        sceneNumber: 1,
        witnessIds: ['c-frost', 'c-lize'],
        beats: [{ id: 'b1', seq: 1, speakerType: SpeakerType.Character, characterId: 'c-lize', speakerName: 'Lize', text: 'Quiet chat.', witnessIds: ['c-frost', 'c-lize'] }],
      },
      {
        id: 't2',
        seq: 2,
        role: TurnRole.Assistant,
        mode: TurnMode.Normal,
        rawText: 'Hall talk.',
        sceneNumber: 1,
        witnessIds: ['c-frost', 'c-lize', 'c-collette'],
        beats: [{ id: 'b2', seq: 1, speakerType: SpeakerType.Character, characterId: 'c-collette', speakerName: 'Collette', text: 'Hall talk.', witnessIds: ['c-frost', 'c-lize', 'c-collette'] }],
      },
      {
        id: 't3',
        seq: 3,
        role: TurnRole.Assistant,
        mode: TurnMode.Normal,
        rawText: 'Later talk.',
        sceneNumber: 1,
        witnessIds: ['c-frost', 'c-lize', 'c-collette'],
        beats: [{ id: 'b3', seq: 1, speakerType: SpeakerType.Character, characterId: 'c-lize', speakerName: 'Lize', text: 'Later talk.', witnessIds: ['c-frost', 'c-lize', 'c-collette'] }],
      },
    ];

    let replayed = replayBook(log, turns, 'Frost');
    ScribeLogCore.rule(log, replayed.state, {
      type: ScribeLogCore.Ruling.AddFact,
      subject: subjects.Collette,
      category: 'role',
      target: null,
      text: 'camp cook',
      hidden: false,
      cite: null,
      position: 0,
    });
    ScribeLogCore.rule(log, replayBook(log, turns, 'Frost').state, {
      type: ScribeLogCore.Ruling.AddFact,
      subject: subjects.Al,
      category: 'role',
      target: null,
      text: 'stablehand',
      hidden: false,
      cite: null,
      position: 0,
    });

    replayed = replayBook(log, turns, 'Frost');
    ScribeLogCore.append(
      log,
      replayed.state,
      [
        {
          type: ScribeAnswer.Type.Scene,
          day: 1,
          first: 1,
          last: 1,
          place: 'Hall',
          reach: ScribeAnswer.Reach.Public,
          present: [
            { subject: subjects.Frost, label: 'Frost', from: null, until: null },
            { subject: subjects.Lize, label: 'Lize', from: null, until: null },
          ],
          summary: 'Hall',
        },
        { type: ScribeAnswer.Type.Fact, label: 'Lize', category: 'trait', target: null, text: 'quiet early', position: 1, hidden: false },
        { type: ScribeAnswer.Type.ThreadOpen, text: 'Meet "Collette"*waves* at dawn', position: 1 },
      ],
      { messages: [replayed.intake.messages[0]], origin: ScribeLogCore.Origin.Story },
    );

    replayed = replayBook(log, turns, 'Frost');
    ScribeLogCore.append(
      log,
      replayed.state,
      [
        {
          type: ScribeAnswer.Type.Scene,
          day: 1,
          first: 1,
          last: 3,
          place: 'Hall',
          reach: ScribeAnswer.Reach.Public,
          present: [
            { subject: subjects.Frost, label: 'Frost', from: null, until: null },
            { subject: subjects.Lize, label: 'Lize', from: null, until: null },
            { subject: subjects.Collette, label: 'Collette', from: null, until: null },
          ],
          summary: 'Hall',
        },
        { type: ScribeAnswer.Type.Fact, label: 'Lize', category: 'trait', target: null, text: 'observant later', position: 3, hidden: false },
      ],
      { messages: replayed.intake.messages.slice(1, 3), origin: ScribeLogCore.Origin.Story },
    );

    const state = replayBook(log, turns, 'Frost').state;
    const turnsById = new Map(turns.map((turn) => [turn.id, turn]));
    const budget = RequestBudget.create({ contextLength: null, replyReserve: 3000, charsPerToken: 3 });
    const scene = { location: 'Hall', day: 1, timeLabel: '', sceneType: SceneType.Public, situation: '' };

    const colletteSlice = StorySlice.build({
      state,
      viewer: { omniscient: false, subjectId: subjects.Collette, characterId: 'c-collette' },
      scene,
      presentSubjectIds: [subjects.Collette, subjects.Lize],
      namedText: 'I always check with Lize.',
      budget,
      turnsById,
    });
    assert.equal(colletteSlice.text.includes('Meet "Collette"*waves* at dawn'), false);
    assert.equal(colletteSlice.text.includes('Known facts:'), false);
    assert.deepEqual(colletteSlice.text.match(/^- Lize:/gm), ['- Lize:']);
    assert.equal(
      colletteSlice.text.indexOf('trait: observant later') < colletteSlice.text.indexOf('trait: quiet early'),
      true,
    );
    assert.equal(colletteSlice.text.includes('stablehand'), false);

    const lizeSlice = StorySlice.build({
      state,
      viewer: { omniscient: false, subjectId: subjects.Lize, characterId: 'c-lize' },
      scene,
      presentSubjectIds: [subjects.Lize, subjects.Collette],
      budget,
      turnsById,
    });
    assert.equal(lizeSlice.text.includes('Meet "Collette"*waves* at dawn'), true);

    const rpNamedSlice = StorySlice.build({
      state,
      viewer: { omniscient: false, subjectId: subjects.Lize, characterId: 'c-lize' },
      scene,
      presentSubjectIds: [subjects.Lize],
      namedText: '*smiles at Collette*"Hi!"',
      budget,
      turnsById,
    });
    assert.equal(rpNamedSlice.text.includes('Known facts:\n- Collette: role: camp cook'), true);
    assert.equal(rpNamedSlice.text.includes('stablehand'), false);
  });

  it('preserves card earliest decided sequence on re-Pin over player turn without falsely showing the player override as original', () => {
    const { log, subjects } = createBookWithSubjects(['Frost', 'Lize']);
    const turns = [
      { id: 't-black', seq: 1, role: TurnRole.User, mode: TurnMode.Normal, rawText: 'Lize dyes her hair black.', sceneNumber: 1, beats: [] },
      { id: 't-silver', seq: 2, role: TurnRole.User, mode: TurnMode.Normal, rawText: 'Lize dyes her hair silver.', sceneNumber: 1, beats: [] },
    ];

    let replayed = replayBook(log, turns, 'Frost');
    ScribeLogCore.rule(log, replayed.state, {
      type: ScribeLogCore.Ruling.AddFact,
      subject: subjects.Lize,
      category: ScribeCategory.Names.Hair,
      target: null,
      text: 'red',
      hidden: false,
      cite: null,
      position: 0,
      decided: true,
    });

    replayed = replayBook(log, turns, 'Frost');
    const redFact = replayed.state.facts.find((fact) => fact.text === 'red');
    ScribeLogCore.append(
      log,
      replayed.state,
      [
        {
          type: ScribeAnswer.Type.Scene,
          day: 1,
          first: 1,
          last: 1,
          place: 'Hall',
          reach: ScribeAnswer.Reach.Public,
          present: [
            { subject: subjects.Frost, label: 'Frost', from: null, until: null },
            { subject: subjects.Lize, label: 'Lize', from: null, until: null },
          ],
          summary: 'Hall',
        },
        { type: ScribeAnswer.Type.Fact, label: 'Lize', category: ScribeCategory.Names.Hair, target: null, text: 'black', position: 1, hidden: false },
      ],
      { messages: replayed.intake.messages.slice(0, 1), origin: ScribeLogCore.Origin.Story },
    );

    replayed = replayBook(log, turns, 'Frost');
    ScribeLogCore.rule(log, replayed.state, {
      type: ScribeLogCore.Ruling.Pin,
      subject: subjects.Lize,
      category: ScribeCategory.Names.Hair,
      target: null,
      text: 'red',
      hidden: false,
      winner: redFact.id,
    });

    const budget = RequestBudget.create({ contextLength: null, replyReserve: 3000, charsPerToken: 3 });
    const scene = { location: 'Hall', day: 1, timeLabel: '', sceneType: SceneType.Public, situation: '' };
    const repinState = replayBook(log, turns, 'Frost').state;
    const afterRepinSlice = StorySlice.build({
      state: repinState,
      viewer: { omniscient: false, subjectId: subjects.Frost },
      scene,
      presentSubjectIds: [subjects.Frost, subjects.Lize],
      budget,
    });
    assert.equal(afterRepinSlice.text.includes('- Lize: hair: red'), true);
    assert.equal(afterRepinSlice.text.includes('originally'), false);
    assert.equal(afterRepinSlice.text.includes('black'), false);

    ScribeLogCore.append(
      log,
      repinState,
      [
        {
          type: ScribeAnswer.Type.Scene,
          day: 1,
          first: 1,
          last: 2,
          place: 'Hall',
          reach: ScribeAnswer.Reach.Public,
          present: [
            { subject: subjects.Frost, label: 'Frost', from: null, until: null },
            { subject: subjects.Lize, label: 'Lize', from: null, until: null },
          ],
          summary: 'Hall',
        },
        { type: ScribeAnswer.Type.Fact, label: 'Lize', category: ScribeCategory.Names.Hair, target: null, text: 'silver', position: 2, hidden: false },
      ],
      { messages: replayed.intake.messages.slice(1, 2), origin: ScribeLogCore.Origin.Story },
    );

    const silverState = replayBook(log, turns, 'Frost').state;
    const afterSilverSlice = StorySlice.build({
      state: silverState,
      viewer: { omniscient: false, subjectId: subjects.Frost },
      scene,
      presentSubjectIds: [subjects.Frost, subjects.Lize],
      budget,
    });
    assert.equal(afterSilverSlice.text.includes('- Lize: hair: silver (originally red)'), true);
    assert.equal(afterSilverSlice.text.includes('originally black'), false);
  });

  it('retains earliest Pin sequence in pinDecided when a story fact is pinned before and after a player override', () => {
    const { log, subjects } = createBookWithSubjects(['Frost', 'Lize']);
    const turns = [
      { id: 't-story-red', seq: 1, role: TurnRole.Assistant, mode: TurnMode.Normal, rawText: 'Lize has red hair.', sceneNumber: 1, beats: [] },
      { id: 't-player-black', seq: 2, role: TurnRole.User, mode: TurnMode.Normal, rawText: 'Lize dyes her hair black.', sceneNumber: 1, beats: [] },
    ];

    let replayed = replayBook(log, turns, 'Frost');
    ScribeLogCore.append(
      log,
      replayed.state,
      [
        {
          type: ScribeAnswer.Type.Scene,
          day: 1,
          first: 1,
          last: 1,
          place: 'Hall',
          reach: ScribeAnswer.Reach.Public,
          present: [
            { subject: subjects.Frost, label: 'Frost', from: null, until: null },
            { subject: subjects.Lize, label: 'Lize', from: null, until: null },
          ],
          summary: 'Hall',
        },
        { type: ScribeAnswer.Type.Fact, label: 'Lize', category: ScribeCategory.Names.Hair, target: null, text: 'red', position: 1, hidden: false },
      ],
      { messages: replayed.intake.messages.slice(0, 1), origin: ScribeLogCore.Origin.Story },
    );

    replayed = replayBook(log, turns, 'Frost');
    const redFact = replayed.state.facts.find((fact) => fact.text === 'red');
    const firstPinEntry = ScribeLogCore.rule(log, replayed.state, {
      type: ScribeLogCore.Ruling.Pin,
      subject: subjects.Lize,
      category: ScribeCategory.Names.Hair,
      target: null,
      text: 'red',
      hidden: false,
      winner: redFact.id,
    });

    replayed = replayBook(log, turns, 'Frost');
    const playerAppend = ScribeLogCore.append(
      log,
      replayed.state,
      [
        {
          type: ScribeAnswer.Type.Scene,
          day: 1,
          first: 1,
          last: 2,
          place: 'Hall',
          reach: ScribeAnswer.Reach.Public,
          present: [
            { subject: subjects.Frost, label: 'Frost', from: null, until: null },
            { subject: subjects.Lize, label: 'Lize', from: null, until: null },
          ],
          summary: 'Hall',
        },
        { type: ScribeAnswer.Type.Fact, label: 'Lize', category: ScribeCategory.Names.Hair, target: null, text: 'black', position: 2, hidden: false },
      ],
      { messages: replayed.intake.messages.slice(1, 2), origin: ScribeLogCore.Origin.Story },
    );

    replayed = replayBook(log, turns, 'Frost');
    ScribeLogCore.rule(log, replayed.state, {
      type: ScribeLogCore.Ruling.Pin,
      subject: subjects.Lize,
      category: ScribeCategory.Names.Hair,
      target: null,
      text: 'red',
      hidden: false,
      winner: redFact.id,
    });

    const finalState = replayBook(log, turns, 'Frost').state;
    assert.equal(finalState.decidedFacts[redFact.id], firstPinEntry.sequence);
    assert.equal(finalState.decidedFacts[redFact.id] < playerAppend.entry.sequence, true);

    const budget = RequestBudget.create({ contextLength: null, replyReserve: 3000, charsPerToken: 3 });
    const scene = { location: 'Hall', day: 1, timeLabel: '', sceneType: SceneType.Public, situation: '' };
    const slice = StorySlice.build({
      state: finalState,
      viewer: { omniscient: false, subjectId: subjects.Frost },
      scene,
      presentSubjectIds: [subjects.Frost, subjects.Lize],
      budget,
    });
    assert.equal(slice.text.includes('- Lize: hair: red'), true);
    assert.equal(slice.text.includes('(originally black)'), false);
  });

  it('gates private-scene Story aliases via turnsById across Sections 4-6 for absent, witnessing, and omniscient viewers', () => {
    const { log, subjects } = createBookWithSubjects(['Frost', 'Lize', 'Collette', 'Shadow']);
    const turns = [
      {
        id: 't-public-early',
        seq: 1,
        role: TurnRole.User,
        mode: TurnMode.Normal,
        rawText: 'Hall meeting.',
        sceneNumber: 1,
        witnessIds: ['c-frost', 'c-lize', 'c-collette'],
        beats: [{ id: 'b-early', seq: 1, speakerType: SpeakerType.Player, characterId: 'c-frost', speakerName: 'Frost', text: 'Hall meeting.', witnessIds: ['c-frost', 'c-lize', 'c-collette'] }],
      },
      {
        id: 't-private-alias',
        seq: 2,
        role: TurnRole.Assistant,
        mode: TurnMode.Normal,
        rawText: 'Whispered alias exchange.',
        sceneNumber: 2,
        witnessIds: ['c-frost'],
        beats: [{ id: 'b-priv', seq: 1, speakerType: SpeakerType.Character, characterId: 'c-lize', speakerName: 'Lize', text: 'Call me Nightjar and tell Whisper.', witnessIds: ['c-frost', 'c-lize'] }],
      },
      {
        id: 't-public-thread',
        seq: 3,
        role: TurnRole.User,
        mode: TurnMode.Normal,
        rawText: 'Back in the hall.',
        sceneNumber: 3,
        witnessIds: ['c-frost', 'c-lize', 'c-collette'],
        beats: [{ id: 'b-pub', seq: 1, speakerType: SpeakerType.Player, characterId: 'c-frost', speakerName: 'Frost', text: 'Back in the hall.', witnessIds: ['c-frost', 'c-lize', 'c-collette'] }],
      },
    ];

    let replayed = replayBook(log, turns, 'Frost');
    ScribeLogCore.rule(log, replayed.state, {
      type: ScribeLogCore.Ruling.AddFact,
      subject: subjects.Shadow,
      category: 'role',
      target: null,
      text: 'courier',
      hidden: false,
      cite: null,
      position: 0,
    });

    replayed = replayBook(log, turns, 'Frost');
    ScribeLogCore.append(
      log,
      replayed.state,
      [
        {
          type: ScribeAnswer.Type.Scene,
          day: 1,
          first: 1,
          last: 1,
          place: 'Hall',
          reach: ScribeAnswer.Reach.Public,
          present: [
            { subject: subjects.Frost, label: 'Frost', from: null, until: null },
            { subject: subjects.Lize, label: 'Lize', from: null, until: null },
            { subject: subjects.Collette, label: 'Collette', from: null, until: null },
          ],
          summary: 'Hall',
        },
        { type: ScribeAnswer.Type.Fact, label: 'Collette', category: ScribeCategory.Settings.RelationCategory, target: 'Nightjar', text: 'avoids contact', position: 1, hidden: false },
      ],
      { messages: replayed.intake.messages.slice(0, 1), origin: ScribeLogCore.Origin.Story },
    );

    replayed = replayBook(log, turns, 'Frost');
    ScribeLogCore.append(
      log,
      replayed.state,
      [
        {
          type: ScribeAnswer.Type.Scene,
          day: 1,
          first: 2,
          last: 2,
          place: 'Cellar',
          reach: ScribeAnswer.Reach.Private,
          present: [
            { subject: subjects.Frost, label: 'Frost', from: null, until: null },
            { subject: subjects.Lize, label: 'Lize', from: null, until: null },
          ],
          summary: 'Cellar',
        },
        { type: ScribeAnswer.Type.Alias, label: 'Lize', name: 'Nightjar', position: 2 },
        { type: ScribeAnswer.Type.Alias, label: 'Shadow', name: 'Whisper', position: 2 },
      ],
      { messages: replayed.intake.messages.slice(1, 2), origin: ScribeLogCore.Origin.Story },
    );

    replayed = replayBook(log, turns, 'Frost');
    ScribeLogCore.append(
      log,
      replayed.state,
      [
        {
          type: ScribeAnswer.Type.Scene,
          day: 1,
          first: 3,
          last: 3,
          place: 'Hall',
          reach: ScribeAnswer.Reach.Public,
          present: [
            { subject: subjects.Frost, label: 'Frost', from: null, until: null },
            { subject: subjects.Lize, label: 'Lize', from: null, until: null },
            { subject: subjects.Collette, label: 'Collette', from: null, until: null },
          ],
          summary: 'Hall',
        },
        { type: ScribeAnswer.Type.ThreadOpen, text: 'Ask Nightjar about the map', position: 3 },
      ],
      { messages: replayed.intake.messages.slice(2, 3), origin: ScribeLogCore.Origin.Story },
    );

    const state = replayBook(log, turns, 'Frost').state;
    const turnsById = new Map(turns.map((turn) => [turn.id, turn]));
    const budget = RequestBudget.create({ contextLength: null, replyReserve: 3000, charsPerToken: 3 });
    const scene = { location: 'Hall', day: 1, timeLabel: '', sceneType: SceneType.Public, situation: '' };

    const colletteSlice = StorySlice.build({
      state,
      viewer: { omniscient: false, subjectId: subjects.Collette, characterId: 'c-collette' },
      scene,
      presentSubjectIds: [subjects.Lize, subjects.Collette],
      namedText: 'Someone mentioned Whisper.',
      budget,
      turnsById,
    });
    assert.equal(colletteSlice.text.includes('avoids contact'), false);
    assert.equal(colletteSlice.text.includes('Ask Nightjar about the map'), false);
    assert.equal(colletteSlice.text.includes('courier'), false);

    const lizeSlice = StorySlice.build({
      state,
      viewer: { omniscient: false, subjectId: subjects.Lize, characterId: 'c-lize' },
      scene,
      presentSubjectIds: [subjects.Lize, subjects.Collette],
      namedText: 'Someone mentioned Whisper.',
      budget,
      turnsById,
    });
    assert.equal(lizeSlice.text.includes('- Collette -> Nightjar: avoids contact'), true);
    assert.equal(lizeSlice.text.includes('- Ask Nightjar about the map'), true);
    assert.equal(lizeSlice.text.includes('Known facts:\n- Shadow: role: courier'), true);

    const narratorSlice = StorySlice.build({
      state,
      viewer: { omniscient: true, subjectId: null },
      scene,
      presentSubjectIds: [subjects.Lize, subjects.Collette],
      namedText: 'Someone mentioned Whisper.',
      budget,
      turnsById,
    });
    assert.equal(narratorSlice.text.includes('- Collette -> Nightjar: avoids contact'), true);
    assert.equal(narratorSlice.text.includes('- Ask Nightjar about the map'), true);
    assert.equal(narratorSlice.text.includes('Known facts:\n- Shadow: role: courier'), true);

    const colletteWithoutTurns = StorySlice.build({
      state,
      viewer: { omniscient: false, subjectId: subjects.Collette, characterId: 'c-collette' },
      scene,
      presentSubjectIds: [subjects.Lize, subjects.Collette],
      namedText: 'Someone mentioned Whisper.',
      budget,
      turnsById: null,
    });
    assert.equal(colletteWithoutTurns.text.includes('Known facts:\n- Shadow: role: courier'), true);
  });

  const SLICE_PEOPLE_SUITE = Object.freeze({
    Names: Object.freeze({ Frost: 'Frost', Lize: 'Lize', Collette: 'Collette', Mirra: 'Mirra' }),
    Categories: Object.freeze({
      Role: 'role',
      Condition: 'condition',
      Location: 'location',
      Trait: 'trait',
    }),
    Texts: Object.freeze({
      CookRole: 'camp cook',
      LizeRole: 'quartermaster',
      MirraRole: 'cart driver',
      PrivatePlace: 'upstairs bedroom',
      HiddenTrait: 'smuggles ciphers',
      Condition: 'tired from watch',
      Relation: 'trusts her with the stores',
      Thread: 'Inspect Lize wagon',
      Named: 'Mirra waits by the cart.',
    }),
    Turns: Object.freeze({
      FirstId: 't1',
      SecondId: 't2',
      FirstText: 'Turn 1',
      SecondText: 'Turn 2',
    }),
    Places: Object.freeze({ Bedroom: 'Bedroom', Yard: 'Courtyard' }),
    Position: Object.freeze({ Card: 0, First: 1, Second: 2 }),
    Day: 1,
    SceneNumber: 1,
    CharsPerToken: 3,
    Lines: Object.freeze({
      Collette: '- Collette: role: camp cook',
      Lize: '- Lize: role: quartermaster; condition: tired from watch',
      Relation: '- Collette -> Lize: trusts her with the stores',
      Thread: '- Inspect Lize wagon',
      Mirra: '- Mirra: role: cart driver',
    }),
  });

  /**
   * @returns {{state: object, subjects: Record<string, string>}}
   * @throws {Error}
   */
  function buildPeopleBook() {
    const { Names, Categories, Texts, Turns, Places, Position } = SLICE_PEOPLE_SUITE;
    const { log, subjects } = createBookWithSubjects([Names.Frost, Names.Lize, Names.Collette, Names.Mirra]);
    const turns = [
      {
        id: Turns.FirstId,
        seq: Position.First,
        role: TurnRole.Assistant,
        mode: TurnMode.Normal,
        rawText: Turns.FirstText,
        sceneNumber: SLICE_PEOPLE_SUITE.SceneNumber,
        beats: [],
      },
      {
        id: Turns.SecondId,
        seq: Position.Second,
        role: TurnRole.Assistant,
        mode: TurnMode.Normal,
        rawText: Turns.SecondText,
        sceneNumber: SLICE_PEOPLE_SUITE.SceneNumber,
        beats: [],
      },
    ];
    const rulings = [
      { name: Names.Collette, text: Texts.CookRole },
      { name: Names.Lize, text: Texts.LizeRole },
      { name: Names.Mirra, text: Texts.MirraRole },
    ];
    for (const ruling of rulings) {
      ScribeLogCore.rule(log, replayBook(log, turns, Names.Frost).state, {
        type: ScribeLogCore.Ruling.AddFact,
        subject: subjects[ruling.name],
        category: Categories.Role,
        target: null,
        text: ruling.text,
        hidden: false,
        cite: null,
        position: Position.Card,
      });
    }

    const firstReplay = replayBook(log, turns, Names.Frost);
    ScribeLogCore.append(
      log,
      firstReplay.state,
      [
        {
          type: ScribeAnswer.Type.Scene,
          day: SLICE_PEOPLE_SUITE.Day,
          first: Position.First,
          last: Position.First,
          place: Places.Bedroom,
          reach: ScribeAnswer.Reach.Private,
          present: [
            { subject: subjects[Names.Frost], label: Names.Frost, from: null, until: null },
            { subject: subjects[Names.Lize], label: Names.Lize, from: null, until: null },
          ],
          summary: Places.Bedroom,
        },
        {
          type: ScribeAnswer.Type.Fact,
          label: Names.Lize,
          category: Categories.Location,
          target: null,
          text: Texts.PrivatePlace,
          position: Position.First,
          hidden: false,
        },
      ],
      { messages: [firstReplay.intake.messages[0]], origin: ScribeLogCore.Origin.Story },
    );

    const secondReplay = replayBook(log, turns, Names.Frost);
    ScribeLogCore.append(
      log,
      secondReplay.state,
      [
        {
          type: ScribeAnswer.Type.Scene,
          day: SLICE_PEOPLE_SUITE.Day,
          first: Position.Second,
          last: Position.Second,
          place: Places.Yard,
          reach: ScribeAnswer.Reach.Public,
          present: [
            { subject: subjects[Names.Frost], label: Names.Frost, from: null, until: null },
            { subject: subjects[Names.Collette], label: Names.Collette, from: null, until: null },
          ],
          summary: Places.Yard,
        },
        {
          type: ScribeAnswer.Type.Fact,
          label: Names.Lize,
          category: Categories.Condition,
          target: null,
          text: Texts.Condition,
          position: Position.Second,
          hidden: false,
        },
        {
          type: ScribeAnswer.Type.Fact,
          label: Names.Lize,
          category: Categories.Trait,
          target: null,
          text: Texts.HiddenTrait,
          position: Position.Second,
          hidden: true,
        },
        {
          type: ScribeAnswer.Type.Fact,
          label: Names.Collette,
          category: ScribeCategory.Settings.RelationCategory,
          target: Names.Lize,
          text: Texts.Relation,
          position: Position.Second,
          hidden: false,
        },
        { type: ScribeAnswer.Type.ThreadOpen, text: Texts.Thread, position: Position.Second },
      ],
      { messages: [secondReplay.intake.messages[1]], origin: ScribeLogCore.Origin.Story },
    );

    return { state: replayBook(log, turns, Names.Frost).state, subjects };
  }

  /**
   * @param {object} state
   * @param {{omniscient: boolean, subjectId: string | null}} viewer
   * @param {object} extra
   * @returns {Readonly<{text: string, tokens: number}>}
   * @throws {TypeError | RangeError | Error}
   */
  function sliceWithoutScene(state, viewer, extra) {
    return StorySlice.build({
      state,
      viewer,
      scene: null,
      budget: RequestBudget.create({
        contextLength: null,
        replyReserve: DEFAULT_REPLY_RESERVE,
        charsPerToken: SLICE_PEOPLE_SUITE.CharsPerToken,
      }),
      ...extra,
    });
  }

  it('writes no header line without a scene', () => {
    const { state, subjects } = buildPeopleBook();
    const settings = StorySlice.Settings;
    const slice = sliceWithoutScene(
      state,
      { omniscient: false, subjectId: subjects[SLICE_PEOPLE_SUITE.Names.Collette] },
      { presentSubjectIds: [subjects[SLICE_PEOPLE_SUITE.Names.Lize]] },
    );
    const prefixes = [
      settings.LocationPrefix,
      settings.TimeDayPrefix,
      settings.PresentPrefix,
      settings.RemotePrefix,
      settings.SituationPrefix,
    ];
    for (const prefix of prefixes) {
      assert.equal(slice.text.includes(prefix), false);
    }
    assert.equal(
      slice.text.startsWith(`${settings.OpenTag}${settings.LineSeparator}${SLICE_PEOPLE_SUITE.Lines.Collette}`),
      true,
    );
  });

  it('shows relations toward a listed person who is not in the current scene', () => {
    const { state, subjects } = buildPeopleBook();
    const settings = StorySlice.Settings;
    const viewer = { omniscient: false, subjectId: subjects[SLICE_PEOPLE_SUITE.Names.Collette] };
    const presentSubjectIds = [subjects[SLICE_PEOPLE_SUITE.Names.Lize]];
    const slice = sliceWithoutScene(state, viewer, { presentSubjectIds });
    assert.equal(
      slice.text.includes(`${settings.RelationsHeading}${settings.LineSeparator}${SLICE_PEOPLE_SUITE.Lines.Relation}`),
      true,
    );

    const namedSlice = sliceWithoutScene(state, viewer, {
      presentSubjectIds,
      namedText: SLICE_PEOPLE_SUITE.Texts.Named,
    });
    assert.equal(
      namedSlice.text.includes(
        `${settings.OpenThreadsHeading}${settings.LineSeparator}${SLICE_PEOPLE_SUITE.Lines.Thread}`,
      ),
      true,
    );
    assert.equal(
      namedSlice.text.includes(
        `${settings.KnownFactsHeading}${settings.LineSeparator}${SLICE_PEOPLE_SUITE.Lines.Mirra}`,
      ),
      true,
    );
  });

  it('never shows a fact the viewer does not know', () => {
    const { state, subjects } = buildPeopleBook();
    const presentSubjectIds = [subjects[SLICE_PEOPLE_SUITE.Names.Lize]];
    const colletteSlice = sliceWithoutScene(
      state,
      { omniscient: false, subjectId: subjects[SLICE_PEOPLE_SUITE.Names.Collette] },
      { presentSubjectIds },
    );
    assert.equal(colletteSlice.text.includes(SLICE_PEOPLE_SUITE.Lines.Lize), true);
    assert.equal(colletteSlice.text.includes(SLICE_PEOPLE_SUITE.Texts.PrivatePlace), false);

    const frostSlice = sliceWithoutScene(
      state,
      { omniscient: false, subjectId: subjects[SLICE_PEOPLE_SUITE.Names.Frost] },
      { presentSubjectIds },
    );
    assert.equal(frostSlice.text.includes(SLICE_PEOPLE_SUITE.Texts.PrivatePlace), true);
  });

  it('never shows a hidden fact', () => {
    const { state, subjects } = buildPeopleBook();
    const presentSubjectIds = [subjects[SLICE_PEOPLE_SUITE.Names.Lize]];
    const colletteSlice = sliceWithoutScene(
      state,
      { omniscient: false, subjectId: subjects[SLICE_PEOPLE_SUITE.Names.Collette] },
      { presentSubjectIds },
    );
    assert.equal(colletteSlice.text.includes(SLICE_PEOPLE_SUITE.Texts.HiddenTrait), false);

    const narratorSlice = sliceWithoutScene(state, { omniscient: true, subjectId: null }, { presentSubjectIds });
    assert.equal(narratorSlice.text.includes(SLICE_PEOPLE_SUITE.Texts.HiddenTrait), false);

    const lizeSlice = sliceWithoutScene(
      state,
      { omniscient: false, subjectId: subjects[SLICE_PEOPLE_SUITE.Names.Lize] },
      { presentSubjectIds: [] },
    );
    assert.equal(lizeSlice.text.includes(SLICE_PEOPLE_SUITE.Texts.HiddenTrait), true);
  });

  it('cuts line by line at the budget', () => {
    const { state, subjects } = buildPeopleBook();
    const settings = StorySlice.Settings;
    const expected = [
      settings.OpenTag,
      SLICE_PEOPLE_SUITE.Lines.Collette,
      SLICE_PEOPLE_SUITE.Lines.Lize,
      settings.CloseTag,
    ].join(settings.LineSeparator);
    const budget = RequestBudget.create({
      contextLength: DEFAULT_REPLY_RESERVE + Math.ceil(expected.length / SLICE_PEOPLE_SUITE.CharsPerToken),
      replyReserve: DEFAULT_REPLY_RESERVE,
      charsPerToken: SLICE_PEOPLE_SUITE.CharsPerToken,
    });
    const slice = sliceWithoutScene(
      state,
      { omniscient: false, subjectId: subjects[SLICE_PEOPLE_SUITE.Names.Collette] },
      { presentSubjectIds: [subjects[SLICE_PEOPLE_SUITE.Names.Lize]], budget },
    );
    assert.equal(slice.text, expected);
    assert.equal(slice.text.includes(settings.RelationsHeading), false);
  });

  it("gives the viewer's own facts only for an empty people list", () => {
    const { state, subjects } = buildPeopleBook();
    const settings = StorySlice.Settings;
    const slice = sliceWithoutScene(
      state,
      { omniscient: false, subjectId: subjects[SLICE_PEOPLE_SUITE.Names.Collette] },
      { presentSubjectIds: [] },
    );
    assert.equal(
      slice.text,
      [settings.OpenTag, SLICE_PEOPLE_SUITE.Lines.Collette, settings.CloseTag].join(settings.LineSeparator),
    );
  });
});

describe('TagReader', () => {
  const SAMPLE_TAG_SCENE = 'scene';
  const SAMPLE_TAG_DIRECTION = 'direction';
  const SAMPLE_TAG_WALKONS = 'walkons';
  const SAMPLE_TAG_THOUGHTS = 'thoughts';
  const SAMPLE_TAG_NEXT = 'next';
  const SAMPLE_TAG_NARRATOR = 'narrator';

  it('reads paired, self-closing, mixed-case, and nested-looking tags while ignoring single-quoted, unquoted, and forbidden attributes', () => {
    const complexPayload = [
      '<SCENERY>Oak trees</SCENERY>',
      '<scene:extra>Colon name</scene:extra>',
      '<SCENE CHANGED="yes" To="ignore-me" __proto__="evil" constructor="evil" prototype="evil">First | day 1 | Dawn | public</scene   >',
      '<direction TO="lize" to=\'single\' fake=\'to="evil"\' note="a > b" slash="x/>y" unquoted=yes LENGTH="short">Greet <em class="x">Frost</em></direction>',
      '<walkons enter="Guard, Gatekeeper" leave="Bram"/>',
      '<walkons enter="Courier" />',
      '<scene>outer <scene>inner</scene></scene>',
      '<scene attr="unclosed>Broken<scene changed="no">Recovered</scene>',
      '<scene>Trailing unclosed',
    ].join('\n');

    const sceneMatches = TagReader.read(complexPayload, SAMPLE_TAG_SCENE);
    assert.equal(Object.isFrozen(sceneMatches), true);
    assert.equal(sceneMatches.length, 3);
    assert.deepEqual(sceneMatches[0].attributes, { changed: 'yes', to: 'ignore-me' });
    assert.equal(Object.isFrozen(sceneMatches[0]), true);
    assert.equal(Object.isFrozen(sceneMatches[0].attributes), true);
    assert.equal(sceneMatches[0].body, 'First | day 1 | Dawn | public');
    assert.equal(sceneMatches[1].body, 'outer <scene>inner</scene>');
    assert.deepEqual(sceneMatches[2].attributes, { changed: 'no' });
    assert.equal(sceneMatches[2].body, 'Recovered');

    const directionMatches = TagReader.read(complexPayload, SAMPLE_TAG_DIRECTION);
    assert.equal(directionMatches.length, 1);
    assert.deepEqual(directionMatches[0].attributes, {
      to: 'lize',
      note: 'a > b',
      slash: 'x/>y',
      length: 'short',
    });
    assert.equal(Object.hasOwn(directionMatches[0].attributes, 'fake'), false);
    assert.equal(Object.hasOwn(directionMatches[0].attributes, 'unquoted'), false);
    assert.equal(directionMatches[0].body, 'Greet <em class="x">Frost</em>');

    const walkOnMatches = TagReader.read(complexPayload, SAMPLE_TAG_WALKONS);
    assert.equal(walkOnMatches.length, 2);
    assert.deepEqual(walkOnMatches[0], { attributes: { enter: 'Guard, Gatekeeper', leave: 'Bram' }, body: '' });
    assert.deepEqual(walkOnMatches[1], { attributes: { enter: 'Courier' }, body: '' });

    const brokenOuterThenValid = '<scene>broken outer <scene changed="no">valid inner</scene>';
    const recoveredOnlyValid = TagReader.read(brokenOuterThenValid, SAMPLE_TAG_SCENE);
    assert.equal(recoveredOnlyValid.length, 1);
    assert.equal(recoveredOnlyValid[0].body, 'valid inner');

    const nestedOther = '<narrator>Shadows fall over <unknown>the well</unknown>.</narrator>';
    assert.equal(TagReader.read(nestedOther, SAMPLE_TAG_NARRATOR)[0].body, 'Shadows fall over <unknown>the well</unknown>.');
  });

  it('strips matched paired and self-closing tags via outside() while keeping unclosed and unrelated text', () => {
    const text = [
      '<THOUGHTS>I wonder if <next>lize</next> knows</THOUGHTS>',
      'Visible line one.',
      '<NEXT>lize</next>',
      '<scenery>Pine</scenery>',
      '<walkons enter="Guard"/>',
      '<thoughts>Unclosed kept <next>stripped inside unclosed</next>',
    ].join('\n');

    const cleaned = TagReader.outside(text, [SAMPLE_TAG_THOUGHTS, SAMPLE_TAG_NEXT, SAMPLE_TAG_WALKONS]);
    assert.equal(cleaned.includes('I wonder'), false);
    assert.equal(cleaned.includes('Visible line one.'), true);
    assert.equal(cleaned.includes('<scenery>Pine</scenery>'), true);
    assert.equal(cleaned.includes('Guard'), false);
    assert.equal(cleaned.includes('<thoughts>Unclosed kept'), true);
    assert.equal(cleaned.includes('stripped inside unclosed'), false);
    assert.equal(TagReader.outside('  Untouched text  ', []), 'Untouched text');
  });

  it('rejects invalid inputs with TypeError or RangeError', () => {
    for (const badText of [null, 42, {}, []]) {
      assert.throws(() => TagReader.read(badText, SAMPLE_TAG_SCENE), TypeError);
      assert.throws(() => TagReader.outside(badText, [SAMPLE_TAG_SCENE]), TypeError);
    }
    for (const badTagName of [null, 123, {}]) {
      assert.throws(() => TagReader.read('hi', badTagName), TypeError);
      assert.throws(() => TagReader.outside('hi', [badTagName]), TypeError);
    }
    for (const badPatternName of ['', '1scene', 'bad tag', 'bad:tag', ' scene']) {
      assert.throws(() => TagReader.read('hi', badPatternName), RangeError);
      assert.throws(() => TagReader.outside('hi', [badPatternName]), RangeError);
    }
    for (const badList of [null, SAMPLE_TAG_SCENE, {}]) {
      assert.throws(() => TagReader.outside('hi', badList), TypeError);
    }
  });

  it('scans pathological unclosed and repeat tag streams in linear time', () => {
    const repeatCount = 6000;
    const maxLinearMs = 100;
    const unclosedTags = '<scene>'.repeat(repeatCount);
    const unclosedQuotes = '<scene a="'.repeat(repeatCount);

    const tagsStartMs = performance.now();
    const unclosedResult = TagReader.read(unclosedTags, SAMPLE_TAG_SCENE);
    const tagsElapsedMs = performance.now() - tagsStartMs;
    assert.deepEqual(unclosedResult, []);
    assert.ok(tagsElapsedMs < maxLinearMs);

    const quotesStartMs = performance.now();
    const quotesResult = TagReader.read(unclosedQuotes, SAMPLE_TAG_SCENE);
    const quotesElapsedMs = performance.now() - quotesStartMs;
    assert.deepEqual(quotesResult, []);
    assert.ok(quotesElapsedMs < maxLinearMs);

    const nestedWithClose = `${unclosedTags}</scene>`;
    const singleCloseStartMs = performance.now();
    const singleCloseMatches = TagReader.read(nestedWithClose, SAMPLE_TAG_SCENE);
    const singleCloseElapsedMs = performance.now() - singleCloseStartMs;
    assert.equal(singleCloseMatches.length, 1);
    assert.equal(singleCloseMatches[0].body, '');
    assert.ok(singleCloseElapsedMs < maxLinearMs);

    const pathologicalCases = [
      `${'<scene '.repeat(repeatCount)}It's quiet.</narrator>`,
      `${'<scene a="'.repeat(repeatCount)}'>`,
      `${'<scene x="1" a="'.repeat(repeatCount)}'>`,
    ];
    for (const pathologicalInput of pathologicalCases) {
      const caseStartMs = performance.now();
      const caseMatches = TagReader.read(pathologicalInput, SAMPLE_TAG_SCENE);
      const caseElapsedMs = performance.now() - caseStartMs;
      assert.deepEqual(caseMatches, []);
      assert.ok(caseElapsedMs < maxLinearMs);
    }
  });
});

const SCENE_WANTS_OTHER_KINDS = Object.freeze([
  EntryKind.Direction,
  EntryKind.Status,
  EntryKind.Relationship,
  EntryKind.Belief,
  EntryKind.Like,
  EntryKind.Dislike,
  EntryKind.Trait,
  EntryKind.Habit,
  EntryKind.Ability,
  EntryKind.Other,
]);

const SCENE_WANTS_SUITE = Object.freeze({
  TypeErrorName: 'TypeError',
  WantPrefix: 'SW_WANT_',
  OtherPrefix: 'SW_OTHER_',
  RelationshipAbout: 'Frost',
  NotFoundIndex: -1,
  LinePrefix: '- ',
  LineJoin: ': ',
  Wants: Object.freeze({ First: 'SW_WANT_FIRST', Second: 'SW_WANT_SECOND', Third: 'SW_WANT_THIRD', Edited: 'SW_WANT_EDITED' }),
  Preferences: Object.freeze({ First: 'SW_PREFERENCE_FIRST', Second: 'SW_PREFERENCE_SECOND' }),
  Card: Object.freeze({ Kinks: 'rope', Likes: 'candlelight', Dislikes: 'haste', Blank: '', Unknown: '?' }),
  GateCases: Object.freeze([
    Object.freeze({ pinnedStyle: SceneStyle.Explicit, style: SceneStyle.Banter, listed: true }),
    Object.freeze({ pinnedStyle: null, style: SceneStyle.Explicit, listed: true }),
    Object.freeze({ pinnedStyle: SceneStyle.Banter, style: SceneStyle.Explicit, listed: false }),
    Object.freeze({ pinnedStyle: null, style: SceneStyle.Banter, listed: false }),
  ]),
  NotArraySuffix: ' must be an array.',
  SweepTokens: 8,
  NotArrayText: 'text',
  NotMapObject: Object.freeze({}),
  NotStringNumber: 5,
  NotArrayValues: Object.freeze([null, 'text', Object.freeze({}), 5]),
  WantLinesOption: 'wantLines',
  PreferenceLinesOption: 'preferenceLines',
  DirectorReply: '<style>none</style>',
  OpenThreadsHeader: 'OPEN THREADS:',
  Thread: 'The missing ledger',
  GlossaryTerm: 'Ashgate',
  GlossaryDefinition: 'A border fort.',
  WantLines: Object.freeze([
    Object.freeze({ slug: 'lize', text: 'Tell her mother herself before Viola does.' }),
    Object.freeze({ slug: 'collette', text: 'Wants Frost to notice her.' }),
  ]),
  PreferenceLines: Object.freeze([
    Object.freeze({ slug: 'collette', text: 'Kinks: rope | Likes: candlelight' }),
  ]),
  ExpectedWantLines: Object.freeze([
    '- lize: Tell her mother herself before Viola does.',
    '- collette: Wants Frost to notice her.',
  ]),
  ExpectedPreferenceLines: Object.freeze(['- collette: Kinks: rope | Likes: candlelight']),
  FirstSceneRuleNumber: 12,
  PlayerAgencyNumber: 15,
  PlayerAgencyNumberWithoutScene: 12,
  ForcedNumber: 17,
  PlayerAgencyStart: 'Player agency:',
  ForcedStart: 'Forced encounter disposition:',
  BudgetWantLines: Object.freeze([
    Object.freeze({ slug: 'lize', text: 'Hold the door.' }),
    Object.freeze({ slug: 'collette', text: 'Watch the road.' }),
  ]),
  BudgetPreferenceLines: Object.freeze([
    Object.freeze({ slug: 'collette', text: 'Kinks: rope' }),
  ]),
  ShortWant: Object.freeze({ slug: 'lize', text: 'Hold the door.' }),
  AfterWant: Object.freeze({ slug: 'collette', text: 'Watch the road.' }),
  LongWant: Object.freeze({ slug: 'viola', text: `SW_LONG_LINE ${'x'.repeat(600)}` }),
  ShortPreference: Object.freeze({ slug: 'collette', text: 'Kinks: rope' }),
  LongPreference: Object.freeze({ slug: 'collette', text: `SW_LONG_LINE ${'y'.repeat(600)}` }),
  AfterPreference: Object.freeze({ slug: 'lize', text: 'Likes: candlelight' }),
  LongMarker: 'SW_LONG_LINE',
  TurnCount: 10,
  FirstTurnSeq: 1,
  TurnIdPrefix: 'turn-',
  TurnSpeaker: 'Frost',
  TurnMarker: 'UNIQUE_TURN_',
  TurnFill: 'w'.repeat(70),
  TurnSlackTokens: 75,
  LineSlackTokens: 30,
  NoRoomSlackTokens: 40,
  PlanPresentSlugs: Object.freeze(['frost', 'lize', 'collette']),
  PlanSituation: 'The hall is quiet.',
  PlanBeatGoal: 'Tease her.',
  PlanNarratorDirective: 'Rain at the window.',
  NoText: '',
  SceneNumber: 1,
  OneLine: 1,
  NoLines: 0,
  NoRules: 0,
  Engine: Object.freeze({
    LizeWant: 'SW_ENGINE_LIZE_WANT',
    ViolaWant: 'SW_ENGINE_VIOLA_WANT',
    MirraWant: 'SW_ENGINE_MIRRA_WANT',
    KiraWant: 'SW_ENGINE_KIRA_ARCHIVED_WANT',
    ColletteOld: 'SW_ENGINE_COLLETTE_OLD',
    ColletteNew: 'SW_ENGINE_COLLETTE_NEW',
    ColletteKinks: 'rope',
    ColletteLikes: 'candlelight',
    ColletteDislikes: 'haste',
    ColletteExplicit: 'SW_ENGINE_COLLETTE_PREFERENCE',
    KinkParts: Object.freeze({ First: 'SW_KINK_FIRST', Second: 'SW_KINK_SECOND', Third: 'SW_KINK_THIRD' }),
    LineBreak: '\n',
    BlankLineBreak: '\n\n',
  }),
});

/**
 * @param {string} slug
 * @param {string} text
 * @returns {string}
 * @throws {Error}
 */
function sceneLineOf(slug, text) {
  return `${SCENE_WANTS_SUITE.LinePrefix}${slug}${SCENE_WANTS_SUITE.LineJoin}${text}`;
}

/**
 * @param {string} systemText
 * @returns {number}
 * @throws {Error}
 */
function sceneRuleCount(systemText) {
  return Director.Settings.SceneWantRules.filter((ruleText) => systemText.includes(ruleText)).length;
}

/**
 * @param {string} systemText
 * @param {number} ruleNumber
 * @param {string} ruleStart
 * @returns {boolean}
 * @throws {Error}
 */
function hasNumberedRule(systemText, ruleNumber, ruleStart) {
  return systemText.split(Director.Settings.LineSeparator).some((line) => line.startsWith(`${ruleNumber}. ${ruleStart}`));
}

const DIRECTOR_CLOCK_SUITE = Object.freeze({
  LineBreak: '\n',
  EnsembleRuleNumber: 11,
  DayOne: 1,
  DayThree: 3,
  EveningClock: Object.freeze({ day: 1, timeLabel: TimeOfDay.label(TimeOfDay.Evening) }),
  AfternoonClock: Object.freeze({ day: 1, timeLabel: TimeOfDay.label(TimeOfDay.Afternoon) }),
  EveningDayTwoClock: Object.freeze({ day: 2, timeLabel: TimeOfDay.label(TimeOfDay.Evening) }),
  MidnightDayTwoClock: Object.freeze({ day: 2, timeLabel: TimeOfDay.label(TimeOfDay.Midnight) }),
  NightScene: '<scene changed="no">Oak Bedroom | day 1 | Night | private</scene>',
  SpacedEveningScene: '<scene changed="no">Oak Bedroom | day 1 |  evening  | private</scene>',
  ClockTextScene: '<scene changed="no">Oak Bedroom | day 1 | 3pm | private</scene>',
  TwilightScene: '<scene changed="no">Oak Bedroom | day 1 | Twilight | private</scene>',
  NoTimeScene: '<scene changed="no">Oak Bedroom | day 2</scene>',
  MorningScene: '<scene changed="no">Oak Bedroom | day 1 | Morning | private</scene>',
  EveningScene: '<scene changed="no">Oak Bedroom | day 1 | Evening | private</scene>',
  NoDayScene: '<scene changed="no">Oak Bedroom |  | Night | private</scene>',
  DawnDayThreeScene: '<scene changed="no">Oak Bedroom | day 3 | Dawn | private</scene>',
  PlayerTime: '<time cause="player">They wait for nightfall.</time>',
  StoryTime: '<time cause="story">The watch changes.</time>',
  UnknownCauseTime: '<time cause="magic">A spell passes the hours.</time>',
  PlayerReason: 'They wait for nightfall.',
  StoryReason: 'The watch changes.',
  ZeroActivities: '<activities>0</activities>',
  OneActivity: '<activities>1</activities>',
  ThreeActivities: '<activities>3</activities>',
  SpacedThreeActivities: '<activities> 3 </activities>',
  NegativeActivities: '<activities>-2</activities>',
  WordActivities: '<activities>two</activities>',
  FractionActivities: '<activities>1.5</activities>',
  NoActivityCount: 0,
  OneActivityCount: 1,
  ThreeActivityCount: 3,
  UntaggedReply: 'The Director forgot every tag.',
  NoExtraLines: Object.freeze([]),
  PresentSlugs: Object.freeze(['frost', 'lize']),
  Directive: 'Let the evening pass.',
  Narration: 'The candles burn low.',
  PlayerText: 'We settle in and wait.',
});

describe('Director tagged parsing, styles, modes, and budgeted recent turns', () => {
  /**
   * @param {string} replyText
   * @param {object} [extraOptions]
   * @returns {Promise<{result: object, calls: Array<{payload: object}>}>}
   * @throws {Error}
   */
  async function runDirectorWithReply(replyText, extraOptions = {}) {
    const ownedFixture = extraOptions.fixture === undefined;
    const fixture = ownedFixture ? createWorldFixture() : extraOptions.fixture;
    const { store, campaign, frost, lize, viola, collette } = fixture;
    const { client, calls } = createScriptedClient([{ text: replyText }], { store });
    try {
      const result = await Director.planTurn({
        campaign,
        characters: extraOptions.characters ?? [frost, lize, viola, collette],
        preState: extraOptions.preState ?? campaign.sceneState,
        recentTurns: extraOptions.recentTurns ?? [],
        turnInput: extraOptions.turnInput ?? 'Hello.',
        mode: extraOptions.mode ?? TurnMode.Normal,
        encounterRoll: extraOptions.encounterRoll ?? {
          triggered: false,
          forced: false,
          plausibilityRequired: false,
          targetKind: null,
          stance: null,
        },
        model: 'openai/gpt-4.1-mini',
        client,
        maxResponders: extraOptions.maxResponders ?? null,
        budget: extraOptions.budget ?? null,
        wantLines: extraOptions.wantLines,
        preferenceLines: extraOptions.preferenceLines,
        glossaryEntries: extraOptions.glossaryEntries,
        openThreadTitles: extraOptions.openThreadTitles,
        encounterConfig: extraOptions.encounterConfig,
      });
      return { result, calls };
    } finally {
      if (ownedFixture) {
        store.close();
      }
    }
  }

  /**
   * @param {ReadonlyArray<string>} replyLines
   * @param {{day: number, timeLabel: string}} preClock
   * @param {string} mode
   * @returns {Promise<{result: object, calls: Array<object>}>}
   * @throws {Error}
   */
  async function runClockDirector(replyLines, preClock, mode) {
    const fixture = createWorldFixture();
    try {
      return await runDirectorWithReply(replyLines.join(DIRECTOR_CLOCK_SUITE.LineBreak), {
        fixture,
        preState: { ...fixture.campaign.sceneState, ...preClock },
        mode,
      });
    } finally {
      fixture.store.close();
    }
  }

  it('ignores broken and unknown tags, preserves omitted present/remote, and clears empty present before player auto-insert', async () => {
    const fixture = createWorldFixture();
    const { campaign, frost, lize, collette } = fixture;
    const preStateWithRemote = {
      ...campaign.sceneState,
      presentIds: [frost.id, lize.id],
      remoteIds: [collette.id],
    };

    const omittedPresence = await runDirectorWithReply(
      [
        '<unknown>ignored</unknown>',
        '<narrator>Broken unclosed',
        '<situation>Quiet watch.</situation>',
      ].join('\n'),
      { fixture, preState: preStateWithRemote },
    );
    assert.equal(omittedPresence.result.plan.directorMissed, false);
    assert.deepEqual(omittedPresence.result.nextState.presentIds, [frost.id, lize.id]);
    assert.deepEqual(omittedPresence.result.nextState.remoteIds, [collette.id]);
    assert.equal(omittedPresence.result.plan.narratorDirective, '');
    assert.equal(omittedPresence.result.plan.situation, 'Quiet watch.');

    const clearedPresentAutoInsert = await runDirectorWithReply(
      [
        '<present></present>',
        '<remote></remote>',
        '<input>player</input>',
      ].join('\n'),
      { fixture, preState: preStateWithRemote },
    );
    assert.deepEqual(clearedPresentAutoInsert.result.nextState.presentIds, [frost.id]);
    assert.deepEqual(clearedPresentAutoInsert.result.nextState.remoteIds, []);

    const clearedPresentNarrator = await runDirectorWithReply(
      [
        '<present></present>',
        '<remote></remote>',
        '<input>narrator</input>',
      ].join('\n'),
      { fixture, preState: preStateWithRemote },
    );
    assert.deepEqual(clearedPresentNarrator.result.nextState.presentIds, []);
    assert.deepEqual(clearedPresentNarrator.result.nextState.remoteIds, []);
    fixture.store.close();
  });

  it('enforces Narrator and Encounter mode overrides, narrator_only suppression, and maxResponders on full miss', async () => {
    const narratorOverride = await runDirectorWithReply(
      [
        '<input>player</input>',
        '<encounter accepted="yes">Bandits ambush!</encounter>',
        `<pacing>${Director.Settings.Pacing.NarratorOnly}</pacing>`,
        '<direction to="lize">Should drop under narrator_only</direction>',
      ].join('\n'),
      {
        mode: TurnMode.Narrator,
        encounterRoll: { triggered: true, forced: false, plausibilityRequired: false, targetKind: 'cast', stance: 'enemy' },
      },
    );
    assert.equal(narratorOverride.result.plan.userInputKind, Director.Settings.InputKind.NarratorDirection);
    assert.equal(narratorOverride.result.plan.encounterAccepted, false);
    assert.equal(narratorOverride.result.plan.encounterBrief, '');
    assert.deepEqual(narratorOverride.result.plan.responders, []);

    const encounterMiss = await runDirectorWithReply('untagged miss', {
      mode: TurnMode.Encounter,
      encounterRoll: { triggered: true, forced: true, plausibilityRequired: false, targetKind: 'stranger', stance: 'enemy' },
    });
    assert.equal(encounterMiss.result.plan.directorMissed, true);
    assert.equal(encounterMiss.result.plan.encounterAccepted, true);
    assert.ok(encounterMiss.result.plan.encounterBrief.length > 0);
    assert.equal(encounterMiss.result.plan.style, SceneStyle.None);

    const fixture = createWorldFixture();
    const { campaign, frost, lize, viola } = fixture;
    const cappedMiss = await runDirectorWithReply('untagged miss', {
      fixture,
      preState: { ...campaign.sceneState, presentIds: [frost.id, lize.id, viola.id] },
      maxResponders: 1,
    });
    assert.equal(cappedMiss.result.plan.responders.length, 1);
    assert.equal(cappedMiss.result.plan.responders[0].slug, 'lize');
    fixture.store.close();
  });

  it('lists all 8 scene styles in prompt and parses <style> case-insensitively with first-tag and fallback rules', async () => {
    const combatCase = await runDirectorWithReply('<style>  Combat  </style>');
    assert.equal(combatCase.result.plan.style, SceneStyle.Combat);
    const systemPrompt = combatCase.calls[0].payload.messages[0].content;
    for (const styleName of SceneStyle.AllValues) {
      assert.equal(systemPrompt.includes(`- ${styleName}:`), true);
    }

    const unknownStyle = await runDirectorWithReply('<style>dance</style>');
    assert.equal(unknownStyle.result.plan.style, SceneStyle.None);

    const twoStyles = await runDirectorWithReply(
      `<style>${SceneStyle.Explicit}</style>\n<style>${SceneStyle.Banter}</style>`,
    );
    assert.equal(twoStyles.result.plan.style, SceneStyle.Explicit);
  });

  it('drops oldest RECENT TURNS whole when budget is tight and rejects bad budget or turnInput', async () => {
    const fixture = createWorldFixture();
    const { store, campaign, frost, lize } = fixture;
    const { client: probeClient, calls: probeCalls } = createScriptedClient([{ text: '<style>none</style>' }], { store });
    await Director.planTurn({
      campaign,
      characters: [frost, lize],
      preState: campaign.sceneState,
      recentTurns: [],
      turnInput: 'Probe',
      mode: TurnMode.Normal,
      encounterRoll: { triggered: false, forced: false, plausibilityRequired: false, targetKind: null, stance: null },
      model: 'openai/gpt-4.1-mini',
      client: probeClient,
    });

    const probeBudget = RequestBudget.create({
      contextLength: null,
      replyReserve: 3000,
      charsPerToken: RequestBudget.StartingCharsPerToken,
    });
    const baseTokens = probeBudget.estimate(probeCalls[0].payload.messages[0].content) +
      probeBudget.estimate(probeCalls[0].payload.messages[1].content);
    const tightBudget = RequestBudget.create({
      contextLength: 3000 + baseTokens + 75,
      replyReserve: 3000,
      charsPerToken: RequestBudget.StartingCharsPerToken,
    });

    const turns = [];
    for (let turnSeq = 1; turnSeq <= 10; turnSeq += 1) {
      turns.push({
        id: `turn-${turnSeq}`,
        seq: turnSeq,
        sceneNumber: 1,
        mode: TurnMode.Normal,
        beats: [{ speakerName: 'Frost', text: `UNIQUE_TURN_${turnSeq} ${'w'.repeat(70)}` }],
      });
    }

    const budgeted = await runDirectorWithReply('<style>none</style>', {
      fixture,
      characters: [frost, lize],
      recentTurns: turns,
      turnInput: 'Probe',
      budget: tightBudget,
    });
    const sentUserPrompt = budgeted.calls[0].payload.messages[1].content;
    const sentSystemPrompt = budgeted.calls[0].payload.messages[0].content;
    assert.equal(sentUserPrompt.includes('UNIQUE_TURN_10'), true);
    assert.equal(sentUserPrompt.includes('UNIQUE_TURN_1 '), false);
    assert.equal(sentUserPrompt.includes('UNIQUE_TURN_2 '), false);
    assert.ok(
      tightBudget.estimate(sentSystemPrompt) + tightBudget.estimate(sentUserPrompt) <= tightBudget.limitTokens,
    );

    const { client: badClient } = createScriptedClient([], { store });
    const baseCall = {
      campaign,
      characters: [frost, lize],
      preState: campaign.sceneState,
      turnInput: 'Hi',
      mode: TurnMode.Normal,
      encounterRoll: { triggered: false, forced: false, plausibilityRequired: false, targetKind: null, stance: null },
      model: 'openai/gpt-4.1-mini',
      client: badClient,
    };
    await assert.rejects(() => Director.planTurn({ ...baseCall, turnInput: 5 }), TypeError);
    await assert.rejects(() => Director.planTurn({ ...baseCall, budget: {} }), TypeError);
    await assert.rejects(
      () => Director.planTurn({
        ...baseCall,
        budget: {
          limitTokens: -1,
          /**
           * @returns {number}
           */
          estimate() {
            return 0;
          },
          /**
           * @returns {boolean}
           */
          fits() {
            return true;
          },
        },
      }),
      RangeError,
    );
    store.close();
  });

  it('resolves non-participant, self, and player reacting slugs to player', async () => {
    const fixture = createWorldFixture();
    const { campaign, frost, lize, collette } = fixture;
    const preState = {
      ...campaign.sceneState,
      presentIds: [frost.id, lize.id, collette.id],
      remoteIds: [],
    };
    try {
      const absentReacting = await runDirectorWithReply(
        '<direction to="lize" reacting="viola">Watch the hall.</direction>',
        { fixture, preState },
      );
      assert.equal(absentReacting.result.plan.responders.length, 1);
      assert.equal(absentReacting.result.plan.responders[0].reacting, Director.Settings.ReactingPlayer);

      const selfReacting = await runDirectorWithReply(
        '<direction to="lize" reacting="lize">Steady yourself.</direction>',
        { fixture, preState },
      );
      assert.equal(selfReacting.result.plan.responders.length, 1);
      assert.equal(selfReacting.result.plan.responders[0].reacting, Director.Settings.ReactingPlayer);

      const playerReacting = await runDirectorWithReply(
        '<direction to="lize" reacting="frost">Answer Frost.</direction>',
        { fixture, preState },
      );
      assert.equal(playerReacting.result.plan.responders.length, 1);
      assert.equal(playerReacting.result.plan.responders[0].reacting, Director.Settings.ReactingPlayer);

      const participantReacting = await runDirectorWithReply(
        '<direction to="lize" reacting="collette">Answer Collette.</direction>',
        { fixture, preState },
      );
      assert.equal(participantReacting.result.plan.responders.length, 1);
      assert.equal(participantReacting.result.plan.responders[0].reacting, collette.slug);
    } finally {
      fixture.store.close();
    }
  });

  it('passes @: multi-beat turnInput cleanly from TurnEngine to Director, Narrator, and CharacterBrain on both Send and Regenerate', async () => {
    const TURN_INPUT_SUITE = Object.freeze({
      FrostSlug: 'frost',
      LizeSlug: 'lize',
      GoalReact: 'React',
      DirectiveSteady: 'Keep steady.',
      NarrationDark: 'The room goes dark.',
      NarrationDarkAgain: 'The room darkens once more.',
      ThoughtOkay: 'Okay.',
      ThoughtReady: 'Ready.',
      ReplyUnderstood: 'Understood.',
      ReplyUnderstoodAgain: 'Understood again.',
      TurnText: 'I step forward.\n@: The lantern goes out.',
      ExpectedDirectorBlock: `mode: normal\nFrost: I step forward.\n${SpeakerLabel.PlayerNarratorName}: The lantern goes out.`,
      ExpectedThisTurn: `Frost: I step forward.\n${SpeakerLabel.PlayerNarratorName}: The lantern goes out.`,
      LegacyUserTextKey: 'userText:',
      LegacyNarrationKey: 'narration:',
      ScribeIntervalTen: 10,
      SendDirectorIndex: 0,
      RegenDirectorIndex: 3,
      MessageRoleUserIndex: 1,
      DownstreamIndices: Object.freeze([1, 2, 4, 5]),
    });

    const fixture = createWorldFixture({ scribeInterval: TURN_INPUT_SUITE.ScribeIntervalTen, pedantEnabled: false });
    const { store, campaign } = fixture;
    const directorResponse = buildTaggedDirectorPlan({
      presentSlugs: [TURN_INPUT_SUITE.FrostSlug, TURN_INPUT_SUITE.LizeSlug],
      pacing: Director.Settings.Pacing.FocusedOne,
      responders: [{ slug: TURN_INPUT_SUITE.LizeSlug, beatGoal: TURN_INPUT_SUITE.GoalReact }],
      narratorDirective: TURN_INPUT_SUITE.DirectiveSteady,
    });
    const { client, calls } = createScriptedClient([
      { text: directorResponse },
      buildNarratorStreamEntry(TURN_INPUT_SUITE.NarrationDark),
      buildBrainStreamEntry({ thoughts: TURN_INPUT_SUITE.ThoughtOkay, reply: TURN_INPUT_SUITE.ReplyUnderstood }),
      { text: directorResponse },
      buildNarratorStreamEntry(TURN_INPUT_SUITE.NarrationDarkAgain),
      buildBrainStreamEntry({ thoughts: TURN_INPUT_SUITE.ThoughtReady, reply: TURN_INPUT_SUITE.ReplyUnderstoodAgain }),
    ], { store });

    const engine = new TurnEngine({
      store,
      client,
      scribeService: new ScribeService({ store }),
      modelCatalog: createContextCatalog(),
    });
    await engine.runTurn({
      campaignId: campaign.id,
      text: TURN_INPUT_SUITE.TurnText,
      mode: TurnMode.Normal,
    });
    await engine.regenerateLastTurn({ campaignId: campaign.id });

    const sendDirectorPrompt = calls[TURN_INPUT_SUITE.SendDirectorIndex].payload.messages[TURN_INPUT_SUITE.MessageRoleUserIndex].content;
    const regenDirectorPrompt = calls[TURN_INPUT_SUITE.RegenDirectorIndex].payload.messages[TURN_INPUT_SUITE.MessageRoleUserIndex].content;
    assert.equal(sendDirectorPrompt.includes(TURN_INPUT_SUITE.ExpectedDirectorBlock), true);
    assert.equal(regenDirectorPrompt.includes(TURN_INPUT_SUITE.ExpectedDirectorBlock), true);
    assert.equal(sendDirectorPrompt.includes(TURN_INPUT_SUITE.LegacyUserTextKey), false);
    assert.equal(sendDirectorPrompt.includes(TURN_INPUT_SUITE.LegacyNarrationKey), false);
    for (const downstreamIndex of TURN_INPUT_SUITE.DownstreamIndices) {
      assert.equal(
        calls[downstreamIndex].payload.messages[TURN_INPUT_SUITE.MessageRoleUserIndex].content.includes(
          TURN_INPUT_SUITE.ExpectedThisTurn,
        ),
        true,
      );
    }
    store.close();
  });

  /**
   * @param {number | null} contextLength
   * @returns {{limitTokens: number | null, estimate: (text: string) => number, fits: (usedTokens: number, text: string) => boolean}}
   * @throws {Error}
   */
  function createSceneBudget(contextLength) {
    return RequestBudget.create({
      contextLength,
      replyReserve: DEFAULT_REPLY_RESERVE,
      charsPerToken: RequestBudget.StartingCharsPerToken,
    });
  }

  /**
   * @param {{payload: {messages: ReadonlyArray<{content: string}>}}} callRecord
   * @returns {{systemText: string, userText: string}}
   * @throws {Error}
   */
  function textsOf(callRecord) {
    const [systemMessage, userMessage] = callRecord.payload.messages;
    return { systemText: systemMessage.content, userText: userMessage.content };
  }

  /**
   * @param {{payload: {messages: ReadonlyArray<{content: string}>}}} callRecord
   * @param {{estimate: (text: string) => number}} budget
   * @returns {number}
   * @throws {Error}
   */
  function requestTokensOf(callRecord, budget) {
    const { systemText, userText } = textsOf(callRecord);
    return budget.estimate(systemText) + budget.estimate(userText);
  }

  /**
   * @param {{campaign: object, frost: object, lize: object, collette: object}} fixture
   * @returns {{fixture: object, characters: Array<object>, preState: object}}
   * @throws {Error}
   */
  function sceneOptionsOf(fixture) {
    const { campaign, frost, lize, collette } = fixture;
    return {
      fixture,
      characters: [frost, lize, collette],
      preState: { ...campaign.sceneState, presentIds: [frost.id, lize.id, collette.id] },
    };
  }

  /**
   * @returns {Array<object>}
   * @throws {Error}
   */
  function buildSceneTurns() {
    const turns = [];
    for (let turnSeq = SCENE_WANTS_SUITE.FirstTurnSeq; turnSeq <= SCENE_WANTS_SUITE.TurnCount; turnSeq += 1) {
      turns.push({
        id: `${SCENE_WANTS_SUITE.TurnIdPrefix}${turnSeq}`,
        seq: turnSeq,
        sceneNumber: SCENE_WANTS_SUITE.SceneNumber,
        mode: TurnMode.Normal,
        beats: [{ speakerName: SCENE_WANTS_SUITE.TurnSpeaker, text: `${SCENE_WANTS_SUITE.TurnMarker}${turnSeq} ${SCENE_WANTS_SUITE.TurnFill}` }],
      });
    }
    return turns;
  }

  it('puts the want and preference blocks after the glossary and before the recent turns, each header over its lines', async () => {
    const fixture = createWorldFixture();
    const { store, campaign } = fixture;
    try {
      store.createGlossaryEntry(campaign.id, {
        term: SCENE_WANTS_SUITE.GlossaryTerm,
        aliases: [],
        definition: SCENE_WANTS_SUITE.GlossaryDefinition,
        alwaysActive: true,
      });
      const { calls } = await runDirectorWithReply(SCENE_WANTS_SUITE.DirectorReply, {
        ...sceneOptionsOf(fixture),
        openThreadTitles: [SCENE_WANTS_SUITE.Thread],
        glossaryEntries: store.listAllGlossaryEntries(campaign.id),
        wantLines: SCENE_WANTS_SUITE.WantLines,
        preferenceLines: SCENE_WANTS_SUITE.PreferenceLines,
      });
      const [directorCall] = calls;
      const sections = textsOf(directorCall).userText.split(Director.Settings.SectionSeparator);
      const markers = [
        SCENE_WANTS_SUITE.OpenThreadsHeader,
        GlossaryMatcher.Settings.OpenTag,
        Director.Settings.WantsHeader,
        Director.Settings.PreferencesHeader,
        Director.Settings.RecentTurnsHeader,
      ];
      const markerIndexes = markers.map((marker) => sections.findIndex((section) => section.startsWith(marker)));
      const [openThreadsIndex, , wantsIndex, preferencesIndex] = markerIndexes;
      assert.notEqual(openThreadsIndex, SCENE_WANTS_SUITE.NotFoundIndex);
      assert.deepEqual(markerIndexes, Array.from(markers.keys(), (position) => openThreadsIndex + position));
      assert.equal(
        sections[wantsIndex],
        `${Director.Settings.WantsHeader}${SCENE_WANTS_SUITE.ExpectedWantLines.join(Director.Settings.LineSeparator)}`,
      );
      assert.equal(
        sections[preferencesIndex],
        `${Director.Settings.PreferencesHeader}${SCENE_WANTS_SUITE.ExpectedPreferenceLines.join(Director.Settings.LineSeparator)}`,
      );
    } finally {
      store.close();
    }
  });

  it('numbers the three scene rules 11 to 13 when either block is sent, then the player-agency rule and the forced rule', async () => {
    const variants = [
      { wantLines: SCENE_WANTS_SUITE.WantLines },
      { preferenceLines: SCENE_WANTS_SUITE.PreferenceLines },
      { wantLines: SCENE_WANTS_SUITE.WantLines, preferenceLines: SCENE_WANTS_SUITE.PreferenceLines },
    ];
    for (const variant of variants) {
      const { calls } = await runDirectorWithReply(SCENE_WANTS_SUITE.DirectorReply, {
        ...variant,
        encounterConfig: { forcedRelation: FORCED_RELATION_HOSTILE },
      });
      const [directorCall] = calls;
      const { systemText } = textsOf(directorCall);
      const systemLines = systemText.split(Director.Settings.LineSeparator);
      for (const [position, ruleText] of Director.Settings.SceneWantRules.entries()) {
        assert.equal(systemLines.includes(`${SCENE_WANTS_SUITE.FirstSceneRuleNumber + position}. ${ruleText}`), true);
      }
      assert.equal(
        hasNumberedRule(systemText, SCENE_WANTS_SUITE.PlayerAgencyNumber, SCENE_WANTS_SUITE.PlayerAgencyStart),
        true,
      );
      assert.equal(
        hasNumberedRule(systemText, SCENE_WANTS_SUITE.ForcedNumber, SCENE_WANTS_SUITE.ForcedStart),
        true,
      );
    }
  });

  it('sends the same request with empty line lists as without the options, and no header or rule text', async () => {
    const fixture = createWorldFixture();
    try {
      const without = await runDirectorWithReply(SCENE_WANTS_SUITE.DirectorReply, { ...sceneOptionsOf(fixture) });
      const withEmpty = await runDirectorWithReply(SCENE_WANTS_SUITE.DirectorReply, {
        ...sceneOptionsOf(fixture),
        wantLines: [],
        preferenceLines: [],
      });
      const [withoutCall] = without.calls;
      const [withEmptyCall] = withEmpty.calls;
      assert.deepEqual(withEmptyCall.payload.messages, withoutCall.payload.messages);
      const { systemText, userText } = textsOf(withEmptyCall);
      assert.equal(userText.includes(Director.Settings.WantsHeader), false);
      assert.equal(userText.includes(Director.Settings.PreferencesHeader), false);
      assert.equal(sceneRuleCount(systemText), SCENE_WANTS_SUITE.NoRules);
      assert.equal(
        hasNumberedRule(systemText, SCENE_WANTS_SUITE.PlayerAgencyNumberWithoutScene, SCENE_WANTS_SUITE.PlayerAgencyStart),
        true,
      );
    } finally {
      fixture.store.close();
    }
  });

  it('lets the oldest recent turns give way first and keeps every want and preference line whole', async () => {
    const fixture = createWorldFixture();
    try {
      const lines = { wantLines: SCENE_WANTS_SUITE.BudgetWantLines, preferenceLines: SCENE_WANTS_SUITE.BudgetPreferenceLines };
      const probe = await runDirectorWithReply(SCENE_WANTS_SUITE.DirectorReply, { ...sceneOptionsOf(fixture), ...lines });
      const [probeCall] = probe.calls;
      const probeTokens = requestTokensOf(probeCall, createSceneBudget(null));
      const tightBudget = createSceneBudget(DEFAULT_REPLY_RESERVE + probeTokens + SCENE_WANTS_SUITE.TurnSlackTokens);
      const budgeted = await runDirectorWithReply(SCENE_WANTS_SUITE.DirectorReply, {
        ...sceneOptionsOf(fixture),
        ...lines,
        recentTurns: buildSceneTurns(),
        budget: tightBudget,
      });
      const [budgetedCall] = budgeted.calls;
      const { userText } = textsOf(budgetedCall);
      for (const line of [...lines.wantLines, ...lines.preferenceLines]) {
        assert.equal(userText.includes(sceneLineOf(line.slug, line.text)), true);
      }
      assert.equal(userText.includes(`${SCENE_WANTS_SUITE.TurnMarker}${SCENE_WANTS_SUITE.TurnCount} `), true);
      assert.equal(userText.includes(`${SCENE_WANTS_SUITE.TurnMarker}${SCENE_WANTS_SUITE.FirstTurnSeq} `), false);
      assert.ok(requestTokensOf(budgetedCall, tightBudget) <= tightBudget.limitTokens);
    } finally {
      fixture.store.close();
    }
  });

  it('ends both blocks at the first line that does not fit and sends no part of it', async () => {
    const fixture = createWorldFixture();
    try {
      const cases = [
        {
          probeLines: { wantLines: [SCENE_WANTS_SUITE.ShortWant], preferenceLines: [] },
          fullLines: {
            wantLines: [SCENE_WANTS_SUITE.ShortWant, SCENE_WANTS_SUITE.LongWant, SCENE_WANTS_SUITE.AfterWant],
            preferenceLines: [SCENE_WANTS_SUITE.ShortPreference],
          },
          absentLines: [SCENE_WANTS_SUITE.AfterWant, SCENE_WANTS_SUITE.ShortPreference],
          absentHeaders: [Director.Settings.PreferencesHeader],
        },
        {
          probeLines: { wantLines: [SCENE_WANTS_SUITE.ShortWant], preferenceLines: [SCENE_WANTS_SUITE.ShortPreference] },
          fullLines: {
            wantLines: [SCENE_WANTS_SUITE.ShortWant],
            preferenceLines: [SCENE_WANTS_SUITE.ShortPreference, SCENE_WANTS_SUITE.LongPreference, SCENE_WANTS_SUITE.AfterPreference],
          },
          absentLines: [SCENE_WANTS_SUITE.AfterPreference],
          absentHeaders: [],
        },
      ];
      for (const caseSpec of cases) {
        const probe = await runDirectorWithReply(SCENE_WANTS_SUITE.DirectorReply, { ...sceneOptionsOf(fixture), ...caseSpec.probeLines });
        const [probeCall] = probe.calls;
        const probeTokens = requestTokensOf(probeCall, createSceneBudget(null));
        const lineBudget = createSceneBudget(DEFAULT_REPLY_RESERVE + probeTokens + SCENE_WANTS_SUITE.LineSlackTokens);
        const budgeted = await runDirectorWithReply(SCENE_WANTS_SUITE.DirectorReply, {
          ...sceneOptionsOf(fixture),
          ...caseSpec.fullLines,
          budget: lineBudget,
        });
        const [budgetedCall] = budgeted.calls;
        const { systemText, userText } = textsOf(budgetedCall);
        for (const line of [...caseSpec.probeLines.wantLines, ...caseSpec.probeLines.preferenceLines]) {
          assert.equal(userText.includes(sceneLineOf(line.slug, line.text)), true);
        }
        for (const line of caseSpec.absentLines) {
          assert.equal(userText.includes(sceneLineOf(line.slug, line.text)), false);
        }
        assert.equal(userText.includes(SCENE_WANTS_SUITE.LongMarker), false);
        for (const absentHeader of caseSpec.absentHeaders) {
          assert.equal(userText.includes(absentHeader), false);
        }
        assert.equal(sceneRuleCount(systemText), Director.Settings.SceneWantRules.length);
        assert.ok(requestTokensOf(budgetedCall, lineBudget) <= lineBudget.limitTokens);
      }
    } finally {
      fixture.store.close();
    }
  });

  it('sends no block and no rule line when no line fits, and the same request as without lines', async () => {
    const fixture = createWorldFixture();
    try {
      const probe = await runDirectorWithReply(SCENE_WANTS_SUITE.DirectorReply, { ...sceneOptionsOf(fixture) });
      const [probeCall] = probe.calls;
      const probeTokens = requestTokensOf(probeCall, createSceneBudget(null));
      const noRoomBudget = createSceneBudget(DEFAULT_REPLY_RESERVE + probeTokens + SCENE_WANTS_SUITE.NoRoomSlackTokens);
      const withLines = await runDirectorWithReply(SCENE_WANTS_SUITE.DirectorReply, {
        ...sceneOptionsOf(fixture),
        wantLines: [SCENE_WANTS_SUITE.ShortWant],
        preferenceLines: [SCENE_WANTS_SUITE.ShortPreference],
        budget: noRoomBudget,
      });
      const withoutLines = await runDirectorWithReply(SCENE_WANTS_SUITE.DirectorReply, {
        ...sceneOptionsOf(fixture),
        budget: noRoomBudget,
      });
      const [withLinesCall] = withLines.calls;
      const [withoutLinesCall] = withoutLines.calls;
      assert.deepEqual(withLinesCall.payload.messages, withoutLinesCall.payload.messages);
      const { systemText, userText } = textsOf(withLinesCall);
      assert.equal(userText.includes(Director.Settings.WantsHeader), false);
      assert.equal(userText.includes(Director.Settings.PreferencesHeader), false);
      assert.equal(sceneRuleCount(systemText), SCENE_WANTS_SUITE.NoRules);
      assert.ok(requestTokensOf(withLinesCall, noRoomBudget) <= noRoomBudget.limitTokens);
    } finally {
      fixture.store.close();
    }
  });

  it('never sends more than the limit when the want lines fill the room', async () => {
    const fixture = createWorldFixture();
    try {
      const lines = { wantLines: [SCENE_WANTS_SUITE.ShortWant] };
      const probe = await runDirectorWithReply(SCENE_WANTS_SUITE.DirectorReply, { ...sceneOptionsOf(fixture), ...lines });
      const [probeCall] = probe.calls;
      const probeTokens = requestTokensOf(probeCall, createSceneBudget(null));
      for (const recentTurns of [[], buildSceneTurns()]) {
        for (let limit = probeTokens - SCENE_WANTS_SUITE.SweepTokens; limit <= probeTokens; limit += 1) {
          const sweepBudget = createSceneBudget(DEFAULT_REPLY_RESERVE + limit);
          const swept = await runDirectorWithReply(SCENE_WANTS_SUITE.DirectorReply, {
            ...sceneOptionsOf(fixture),
            ...lines,
            recentTurns,
            budget: sweepBudget,
          });
          const [sweptCall] = swept.calls;
          assert.ok(requestTokensOf(sweptCall, sweepBudget) <= sweepBudget.limitTokens);
        }
      }
    } finally {
      fixture.store.close();
    }
  });

  it('reads the reply the same with and without the blocks in the request', async () => {
    const fixture = createWorldFixture();
    try {
      const { lize } = fixture;
      const reply = buildTaggedDirectorPlan({
        presentSlugs: SCENE_WANTS_SUITE.PlanPresentSlugs,
        pacing: Director.Settings.Pacing.FocusedOne,
        situation: SCENE_WANTS_SUITE.PlanSituation,
        responders: [{ slug: lize.slug, beatGoal: SCENE_WANTS_SUITE.PlanBeatGoal }],
        narratorDirective: SCENE_WANTS_SUITE.PlanNarratorDirective,
        style: SceneStyle.Banter,
      });
      const without = await runDirectorWithReply(reply, { ...sceneOptionsOf(fixture) });
      const withLines = await runDirectorWithReply(reply, {
        ...sceneOptionsOf(fixture),
        wantLines: SCENE_WANTS_SUITE.WantLines,
        preferenceLines: SCENE_WANTS_SUITE.PreferenceLines,
      });
      assert.deepEqual(withLines.result.plan, without.result.plan);
      assert.deepEqual(withLines.result.nextState, without.result.nextState);
    } finally {
      fixture.store.close();
    }
  });

  it('rejects want or preference lines that are not an array', async () => {
    for (const optionName of [SCENE_WANTS_SUITE.WantLinesOption, SCENE_WANTS_SUITE.PreferenceLinesOption]) {
      for (const badValue of SCENE_WANTS_SUITE.NotArrayValues) {
        await assert.rejects(
          () => runDirectorWithReply(SCENE_WANTS_SUITE.DirectorReply, { [optionName]: badValue }),
          { name: SCENE_WANTS_SUITE.TypeErrorName, message: `${optionName}${SCENE_WANTS_SUITE.NotArraySuffix}` },
        );
      }
    }
  });

  it('reports a later clock with a player or a story cause and keeps the pre clock in the next state', async () => {
    const suite = DIRECTOR_CLOCK_SUITE;
    const { result: playerResult } = await runClockDirector(
      [suite.NightScene, suite.PlayerTime],
      suite.EveningClock,
      TurnMode.Normal,
    );
    assert.deepEqual(playerResult.plan.clockReport, {
      day: suite.DayOne,
      timeOfDay: TimeOfDay.Night,
      cause: TimeCause.Player,
      reason: suite.PlayerReason,
    });
    assert.equal(playerResult.nextState.day, suite.DayOne);
    assert.equal(playerResult.nextState.timeLabel, TimeOfDay.label(TimeOfDay.Evening));
    const { result: storyResult } = await runClockDirector(
      [suite.NightScene, suite.StoryTime],
      suite.EveningClock,
      TurnMode.Normal,
    );
    assert.deepEqual(storyResult.plan.clockReport, {
      day: suite.DayOne,
      timeOfDay: TimeOfDay.Night,
      cause: TimeCause.Story,
      reason: suite.StoryReason,
    });
  });

  it('accepts a time of day written in another case with spaces', async () => {
    const suite = DIRECTOR_CLOCK_SUITE;
    const { result } = await runClockDirector(
      [suite.SpacedEveningScene, suite.StoryTime],
      suite.AfternoonClock,
      TurnMode.Normal,
    );
    assert.deepEqual(result.plan.clockReport, {
      day: suite.DayOne,
      timeOfDay: TimeOfDay.Evening,
      cause: TimeCause.Story,
      reason: suite.StoryReason,
    });
  });

  it('ignores a clock move without a time tag, a known cause, a known time or a later clock', async () => {
    const suite = DIRECTOR_CLOCK_SUITE;
    const replies = [
      [suite.NightScene],
      [suite.NightScene, suite.UnknownCauseTime],
      [suite.ClockTextScene, suite.PlayerTime],
      [suite.TwilightScene, suite.PlayerTime],
      [suite.NoTimeScene, suite.PlayerTime],
      [suite.MorningScene, suite.PlayerTime],
      [suite.EveningScene, suite.PlayerTime],
    ];
    for (const replyLines of replies) {
      const { result } = await runClockDirector(replyLines, suite.EveningClock, TurnMode.Normal);
      assert.equal(result.plan.clockReport, null);
      assert.equal(result.nextState.timeLabel, TimeOfDay.label(TimeOfDay.Evening));
    }
  });

  it('ignores a later time of day on an earlier day', async () => {
    const suite = DIRECTOR_CLOCK_SUITE;
    const { result } = await runClockDirector(
      [suite.NightScene, suite.PlayerTime],
      suite.EveningDayTwoClock,
      TurnMode.Normal,
    );
    assert.equal(result.plan.clockReport, null);
  });

  it('keeps the current day when the day part is empty', async () => {
    const suite = DIRECTOR_CLOCK_SUITE;
    const { result } = await runClockDirector(
      [suite.NoDayScene, suite.PlayerTime],
      suite.EveningClock,
      TurnMode.Normal,
    );
    assert.deepEqual(result.plan.clockReport, {
      day: suite.DayOne,
      timeOfDay: TimeOfDay.Night,
      cause: TimeCause.Player,
      reason: suite.PlayerReason,
    });
  });

  it('moves from Midnight of one day to Dawn of the next', async () => {
    const suite = DIRECTOR_CLOCK_SUITE;
    const { result } = await runClockDirector(
      [suite.DawnDayThreeScene, suite.StoryTime],
      suite.MidnightDayTwoClock,
      TurnMode.Normal,
    );
    assert.deepEqual(result.plan.clockReport, {
      day: suite.DayThree,
      timeOfDay: TimeOfDay.Dawn,
      cause: TimeCause.Story,
      reason: suite.StoryReason,
    });
  });

  it('counts the activities of a turn', async () => {
    const suite = DIRECTOR_CLOCK_SUITE;
    const cases = [
      { lines: [suite.NightScene, suite.ZeroActivities], count: suite.NoActivityCount },
      { lines: [suite.NightScene, suite.OneActivity], count: suite.OneActivityCount },
      { lines: [suite.NightScene, suite.ThreeActivities], count: suite.ThreeActivityCount },
      { lines: [suite.NightScene, suite.SpacedThreeActivities], count: suite.ThreeActivityCount },
      { lines: [suite.NightScene], count: suite.NoActivityCount },
      { lines: [suite.NightScene, suite.NegativeActivities], count: suite.NoActivityCount },
      { lines: [suite.NightScene, suite.WordActivities], count: suite.NoActivityCount },
      { lines: [suite.NightScene, suite.FractionActivities], count: suite.NoActivityCount },
    ];
    for (const { lines, count } of cases) {
      const { result } = await runClockDirector(lines, suite.EveningClock, TurnMode.Normal);
      assert.equal(result.plan.activityCount, count);
    }
  });

  it('reports its own activity count on a narration turn, a reply without tags included', async () => {
    const suite = DIRECTOR_CLOCK_SUITE;
    const cases = [
      { lines: [suite.NightScene, suite.ZeroActivities], count: suite.NoActivityCount },
      { lines: [suite.NightScene], count: suite.NoActivityCount },
      { lines: [suite.NightScene, suite.ThreeActivities], count: suite.ThreeActivityCount },
    ];
    for (const { lines, count } of cases) {
      const { result } = await runClockDirector(lines, suite.EveningClock, TurnMode.Narrator);
      assert.equal(result.plan.activityCount, count);
    }
    const { result: untaggedNarration } = await runClockDirector(
      [suite.UntaggedReply],
      suite.EveningClock,
      TurnMode.Narrator,
    );
    assert.equal(untaggedNarration.plan.activityCount, suite.NoActivityCount);
    assert.equal(untaggedNarration.plan.directorMissed, true);
    assert.equal(untaggedNarration.plan.clockReport, null);
  });

  it('puts the time rule and the clock format lines in the Ensemble prompt once each', async () => {
    const suite = DIRECTOR_CLOCK_SUITE;
    const { calls } = await runClockDirector([suite.NightScene], suite.EveningClock, TurnMode.Normal);
    const [directorCall] = calls;
    const [systemMessage] = directorCall.payload.messages;
    assert.equal(ClockPromptText.hasOnce(systemMessage.content, suite.EnsembleRuleNumber), true);
  });
});

describe('Director clock report through TurnEngine', () => {
  /**
   * @param {ReadonlyArray<string>} extraLines
   * @returns {Promise<{result: object, campaignState: object}>}
   * @throws {Error}
   */
  async function runClockTurn(extraLines) {
    const fixture = createWorldFixture();
    const { store, campaign } = fixture;
    try {
      const directorText = [
        buildTaggedDirectorPlan({
          timeLabel: TimeOfDay.label(TimeOfDay.Night),
          presentSlugs: DIRECTOR_CLOCK_SUITE.PresentSlugs,
          pacing: Director.Settings.Pacing.NarratorOnly,
          narratorDirective: DIRECTOR_CLOCK_SUITE.Directive,
        }),
        ...extraLines,
      ].join(DIRECTOR_CLOCK_SUITE.LineBreak);
      const { client } = createScriptedClient([
        { text: directorText },
        buildNarratorStreamEntry(DIRECTOR_CLOCK_SUITE.Narration),
      ], { store });
      const engine = new TurnEngine({
        store,
        client,
        scribeService: new ScribeService({ store }),
        modelCatalog: createContextCatalog(),
      });
      const result = await engine.runTurn({
        campaignId: campaign.id,
        text: DIRECTOR_CLOCK_SUITE.PlayerText,
        mode: TurnMode.Normal,
      });
      return { result, campaignState: store.getCampaign(campaign.id).sceneState };
    } finally {
      store.close();
    }
  }

  it('stores a reported later clock in the campaign scene state and both turn snapshots', async () => {
    const suite = DIRECTOR_CLOCK_SUITE;
    const { result, campaignState } = await runClockTurn([suite.StoryTime]);
    assert.deepEqual(result.plan.clockReport, {
      day: suite.DayOne,
      timeOfDay: TimeOfDay.Night,
      cause: TimeCause.Story,
      reason: suite.StoryReason,
    });
    assert.equal(result.sceneState.day, suite.DayOne);
    const night = TimeOfDay.label(TimeOfDay.Night);
    assert.equal(result.sceneState.timeLabel, night);
    assert.equal(campaignState.timeLabel, night);
    assert.equal(result.userTurn.sceneStateAfter.timeLabel, night);
    assert.equal(result.assistantTurn.sceneStateAfter.timeLabel, night);
    assert.equal(result.userTurn.sceneStateBefore.timeLabel, TimeOfDay.label(TimeOfDay.Evening));
  });

  it('keeps the clock when the Director moves it without a time tag', async () => {
    const suite = DIRECTOR_CLOCK_SUITE;
    const { result, campaignState } = await runClockTurn(suite.NoExtraLines);
    assert.equal(result.plan.clockReport, null);
    const evening = TimeOfDay.label(TimeOfDay.Evening);
    assert.equal(result.sceneState.timeLabel, evening);
    assert.equal(campaignState.timeLabel, evening);
    assert.equal(result.assistantTurn.sceneStateAfter.timeLabel, evening);
  });
});

describe('Clock roll and clock line through TurnEngine', () => {
  const CLOCK_ROLL_SUITE = Object.freeze({
    RollOdds: 4,
    Hit: 0.1,
    Miss: 0.9,
    NoDraws: Object.freeze([]),
    DayTwo: 2,
    LizeReply: 'Lize nods and keeps watch.',
    NarrationText: '@: The evening wears on.',
    EnsemblePlan: Object.freeze({
      presentSlugs: DIRECTOR_CLOCK_SUITE.PresentSlugs,
      pacing: Director.Settings.Pacing.FocusedOne,
      narratorDirective: DIRECTOR_CLOCK_SUITE.Directive,
      responders: Object.freeze([
        Object.freeze({ slug: 'lize', beatGoal: 'Answer Frost.' }),
      ]),
    }),
    NarratorOnlyPlan: Object.freeze({
      presentSlugs: DIRECTOR_CLOCK_SUITE.PresentSlugs,
      pacing: Director.Settings.Pacing.NarratorOnly,
      narratorDirective: DIRECTOR_CLOCK_SUITE.Directive,
    }),
    CutAwayPlan: Object.freeze({
      userInputKind: Director.Settings.InputKind.NarratorDirection,
      presentSlugs: Object.freeze(['lize']),
      pacing: Director.Settings.Pacing.NarratorOnly,
      narratorDirective: DIRECTOR_CLOCK_SUITE.Directive,
    }),
    NightLine: 'The clock moves to Night of day 1 this turn.',
    MidnightLine: 'The clock moves to Midnight of day 1 this turn.',
    DawnDayTwoLine: 'The clock moves to Dawn of day 2 this turn.',
  });

  /**
   * @param {object} planOptions
   * @param {ReadonlyArray<string>} extraLines
   * @param {boolean} withLize
   * @returns {Array<object>}
   */
  function buildTurnHandlers(planOptions, extraLines, withLize) {
    const handlers = [
      { text: [buildTaggedDirectorPlan(planOptions), ...extraLines].join(DIRECTOR_CLOCK_SUITE.LineBreak) },
      buildNarratorStreamEntry(DIRECTOR_CLOCK_SUITE.Narration),
    ];
    if (withLize) {
      handlers.push(buildBrainStreamEntry({ reply: CLOCK_ROLL_SUITE.LizeReply }));
    }
    return handlers;
  }

  /**
   * @param {{handlers: ReadonlyArray<object>, draws: ReadonlyArray<number>, timeRollOdds: number}} options
   * @returns {{fixture: object, engine: TurnEngine, calls: Array<object>}}
   * @throws {Error}
   */
  function createRollEngine({ handlers, draws, timeRollOdds }) {
    const fixture = createWorldFixture({ timeRollOdds });
    const { client, calls } = createScriptedClient(handlers, { store: fixture.store });
    const engine = new TurnEngine({
      store: fixture.store,
      client,
      scribeService: new ScribeService({ store: fixture.store }),
      random: RandomSequence.of(draws),
      modelCatalog: createContextCatalog(),
    });
    return { fixture, engine, calls };
  }

  /**
   * @param {{fixture: object, engine: TurnEngine}} world
   * @param {string} text
   * @returns {Promise<object>}
   * @throws {Error}
   */
  function runPlayerTurn({ fixture, engine }, text) {
    return engine.runTurn({
      campaignId: fixture.campaign.id,
      text,
    });
  }

  /**
   * @param {{planOptions: object, extraLines: ReadonlyArray<string>, draws: ReadonlyArray<number>, timeRollOdds: number, text: string, withLize: boolean}} options
   * @returns {Promise<{result: object, calls: Array<object>}>}
   * @throws {Error}
   */
  async function runRollTurn({ planOptions, extraLines, draws, timeRollOdds, text, withLize }) {
    const world = createRollEngine({
      handlers: buildTurnHandlers(planOptions, extraLines, withLize),
      draws,
      timeRollOdds,
    });
    try {
      const result = await runPlayerTurn(world, text);
      return { result, calls: world.calls };
    } finally {
      world.fixture.store.close();
    }
  }

  it('draws nothing and adds no clock block on a turn without activities', async () => {
    const suite = CLOCK_ROLL_SUITE;
    const { result, calls } = await runRollTurn({
      planOptions: suite.EnsemblePlan,
      extraLines: DIRECTOR_CLOCK_SUITE.NoExtraLines,
      draws: suite.NoDraws,
      timeRollOdds: suite.RollOdds,
      text: DIRECTOR_CLOCK_SUITE.PlayerText,
      withLize: true,
    });
    const [, narratorCall, lizeCall] = calls;
    assert.equal(result.sceneState.timeLabel, TimeOfDay.label(TimeOfDay.Evening));
    assert.equal(ClockPromptText.hasNoBlock(narratorCall.payload.messages), true);
    assert.equal(ClockPromptText.hasNoBlock(lizeCall.payload.messages), true);
  });

  it('moves one step on one hit and gives the Narrator and every character the clock line before the tone block', async () => {
    const suite = CLOCK_ROLL_SUITE;
    const { result, calls } = await runRollTurn({
      planOptions: suite.EnsemblePlan,
      extraLines: [DIRECTOR_CLOCK_SUITE.OneActivity],
      draws: [suite.Hit],
      timeRollOdds: suite.RollOdds,
      text: DIRECTOR_CLOCK_SUITE.PlayerText,
      withLize: true,
    });
    const [, narratorCall, lizeCall] = calls;
    const night = TimeOfDay.label(TimeOfDay.Night);
    assert.equal(result.plan.clockReport, null);
    assert.equal(result.sceneState.day, DIRECTOR_CLOCK_SUITE.DayOne);
    assert.equal(result.sceneState.timeLabel, night);
    assert.equal(result.assistantTurn.sceneStateAfter.timeLabel, night);
    assert.equal(ClockPromptText.hasLineInStageNote(narratorCall.payload.messages, suite.NightLine), true);
    assert.equal(ClockPromptText.hasLineInStageNote(lizeCall.payload.messages, suite.NightLine), true);
  });

  it('moves two steps on three activities with two hits', async () => {
    const suite = CLOCK_ROLL_SUITE;
    const { result, calls } = await runRollTurn({
      planOptions: suite.EnsemblePlan,
      extraLines: [DIRECTOR_CLOCK_SUITE.ThreeActivities],
      draws: [suite.Hit, suite.Miss, suite.Hit],
      timeRollOdds: suite.RollOdds,
      text: DIRECTOR_CLOCK_SUITE.PlayerText,
      withLize: true,
    });
    const [, narratorCall] = calls;
    assert.equal(result.sceneState.day, DIRECTOR_CLOCK_SUITE.DayOne);
    assert.equal(result.sceneState.timeLabel, TimeOfDay.label(TimeOfDay.Midnight));
    assert.equal(ClockPromptText.hasLineInStageNote(narratorCall.payload.messages, suite.MidnightLine), true);
  });

  it('never moves the clock on a narration turn when the odds are 0', async () => {
    const suite = CLOCK_ROLL_SUITE;
    const { result, calls } = await runRollTurn({
      planOptions: suite.NarratorOnlyPlan,
      extraLines: [DIRECTOR_CLOCK_SUITE.ThreeActivities],
      draws: suite.NoDraws,
      timeRollOdds: NO_TIME_ROLL_ODDS,
      text: suite.NarrationText,
      withLize: false,
    });
    const [, narratorCall] = calls;
    assert.equal(result.userTurn.mode, TurnMode.Narrator);
    assert.equal(result.sceneState.timeLabel, TimeOfDay.label(TimeOfDay.Evening));
    assert.equal(ClockPromptText.hasNoBlock(narratorCall.payload.messages), true);
  });

  it('counts a narration turn as one activity at the roll while the Director reports its own count', async () => {
    const suite = CLOCK_ROLL_SUITE;
    const { result } = await runRollTurn({
      planOptions: suite.NarratorOnlyPlan,
      extraLines: [DIRECTOR_CLOCK_SUITE.ZeroActivities],
      draws: [suite.Hit],
      timeRollOdds: suite.RollOdds,
      text: suite.NarrationText,
      withLize: false,
    });
    assert.equal(result.userTurn.mode, TurnMode.Narrator);
    assert.equal(result.plan.activityCount, DIRECTOR_CLOCK_SUITE.NoActivityCount);
    assert.equal(result.sceneState.timeLabel, TimeOfDay.label(TimeOfDay.Night));
  });

  it('counts a cut-away turn as a narration turn, and Regenerate rolls again from the snapshot clock', async () => {
    const suite = CLOCK_ROLL_SUITE;
    const world = createRollEngine({
      handlers: [
        ...buildTurnHandlers(suite.CutAwayPlan, DIRECTOR_CLOCK_SUITE.NoExtraLines, false),
        ...buildTurnHandlers(suite.CutAwayPlan, DIRECTOR_CLOCK_SUITE.NoExtraLines, false),
      ],
      draws: [suite.Hit, suite.Hit],
      timeRollOdds: suite.RollOdds,
    });
    try {
      const night = TimeOfDay.label(TimeOfDay.Night);
      const firstRun = await runPlayerTurn(world, DIRECTOR_CLOCK_SUITE.PlayerText);
      assert.equal(firstRun.userTurn.mode, TurnMode.Narrator);
      assert.equal(firstRun.plan.activityCount, DIRECTOR_CLOCK_SUITE.NoActivityCount);
      assert.equal(firstRun.sceneState.timeLabel, night);
      const regenerated = await world.engine.regenerateLastTurn({ campaignId: world.fixture.campaign.id });
      assert.equal(regenerated.userTurn.sceneStateBefore.timeLabel, TimeOfDay.label(TimeOfDay.Evening));
      assert.equal(regenerated.sceneState.day, DIRECTOR_CLOCK_SUITE.DayOne);
      assert.equal(regenerated.sceneState.timeLabel, night);
    } finally {
      world.fixture.store.close();
    }
  });

  it('takes the later of the roll and the Director report, each way round', async () => {
    const suite = CLOCK_ROLL_SUITE;
    const { result: rollLater, calls: rollLaterCalls } = await runRollTurn({
      planOptions: { ...suite.NarratorOnlyPlan, timeLabel: TimeOfDay.label(TimeOfDay.Night) },
      extraLines: [DIRECTOR_CLOCK_SUITE.StoryTime, DIRECTOR_CLOCK_SUITE.ThreeActivities],
      draws: [suite.Hit, suite.Hit, suite.Hit],
      timeRollOdds: suite.RollOdds,
      text: DIRECTOR_CLOCK_SUITE.PlayerText,
      withLize: false,
    });
    const [, rollLaterNarratorCall] = rollLaterCalls;
    assert.equal(rollLater.plan.clockReport.timeOfDay, TimeOfDay.Night);
    assert.equal(rollLater.sceneState.day, suite.DayTwo);
    assert.equal(rollLater.sceneState.timeLabel, TimeOfDay.label(TimeOfDay.Dawn));
    assert.equal(ClockPromptText.hasLineInStageNote(rollLaterNarratorCall.payload.messages, suite.DawnDayTwoLine), true);
    const { result: reportLater } = await runRollTurn({
      planOptions: { ...suite.NarratorOnlyPlan, timeLabel: TimeOfDay.label(TimeOfDay.Midnight) },
      extraLines: [DIRECTOR_CLOCK_SUITE.StoryTime, DIRECTOR_CLOCK_SUITE.OneActivity],
      draws: [suite.Hit],
      timeRollOdds: suite.RollOdds,
      text: DIRECTOR_CLOCK_SUITE.PlayerText,
      withLize: false,
    });
    assert.equal(reportLater.sceneState.day, DIRECTOR_CLOCK_SUITE.DayOne);
    assert.equal(reportLater.sceneState.timeLabel, TimeOfDay.label(TimeOfDay.Midnight));
  });

  it('restores the clock from sceneStateBefore when the last turn is deleted', async () => {
    const suite = CLOCK_ROLL_SUITE;
    const world = createRollEngine({
      handlers: buildTurnHandlers(suite.EnsemblePlan, [DIRECTOR_CLOCK_SUITE.OneActivity], true),
      draws: [suite.Hit],
      timeRollOdds: suite.RollOdds,
    });
    try {
      const evening = TimeOfDay.label(TimeOfDay.Evening);
      const moved = await runPlayerTurn(world, DIRECTOR_CLOCK_SUITE.PlayerText);
      assert.equal(moved.sceneState.timeLabel, TimeOfDay.label(TimeOfDay.Night));
      const campaignId = world.fixture.campaign.id;
      const deleted = world.engine.deleteLastTurnPair({ campaignId });
      assert.equal(deleted.restoredSceneState.timeLabel, evening);
      assert.equal(world.fixture.store.getCampaign(campaignId).sceneState.timeLabel, evening);
    } finally {
      world.fixture.store.close();
    }
  });
});

/**
 * @returns {Array<{kind: string, about?: string, text: string}>}
 * @throws {Error}
 */
function buildSceneWantsOtherSpecs() {
  return SCENE_WANTS_OTHER_KINDS.map((kind) => {
    const text = `${SCENE_WANTS_SUITE.OtherPrefix}${kind}`;
    return kind === EntryKind.Relationship
      ? { kind, about: SCENE_WANTS_SUITE.RelationshipAbout, text }
      : { kind, text };
  });
}

describe('SceneWants', () => {
  const { Label, ColonSeparator, PipeSeparator } = CharacterBrain.Settings;
  const MESSAGES = SceneWants.Settings.Messages;
  const ENTRY_SEPARATOR = SceneWants.Settings.EntrySeparator;
  const KINKS_PART = `${Label.Kinks}${ColonSeparator}${SCENE_WANTS_SUITE.Card.Kinks}`;
  const LIKES_PART = `${Label.Likes}${ColonSeparator}${SCENE_WANTS_SUITE.Card.Likes}`;
  const DISLIKES_PART = `${Label.Dislikes}${ColonSeparator}${SCENE_WANTS_SUITE.Card.Dislikes}`;
  const UNKNOWN_PART = `${Label.Kinks}${ColonSeparator}${CharacterCard.UnknownLabel}`;
  const FULL_CARD_LINE = [KINKS_PART, LIKES_PART, DISLIKES_PART].join(PipeSeparator);
  const NO_LIKES_CARD_LINE = [KINKS_PART, DISLIKES_PART].join(PipeSeparator);
  const NEWEST_FIRST_PREFERENCES = [SCENE_WANTS_SUITE.Preferences.Second, SCENE_WANTS_SUITE.Preferences.First].join(ENTRY_SEPARATOR);
  const FULL_CARD = Object.freeze({
    sexualityKinks: SCENE_WANTS_SUITE.Card.Kinks,
    sexualityLikes: SCENE_WANTS_SUITE.Card.Likes,
    sexualityDislikes: SCENE_WANTS_SUITE.Card.Dislikes,
  });
  const KINKS_CARD = Object.freeze({ sexualityKinks: SCENE_WANTS_SUITE.Card.Kinks });

  /**
   * @param {{collette: object, frost: object, kira: object, lize: object, maya: object, mirra: object, viola: object}} world
   * @param {ReadonlyArray<object>} [replacements]
   * @returns {Array<object>}
   * @throws {Error}
   */
  function rosterOf(world, replacements = []) {
    const replacementById = new Map(replacements.map((character) => [character.id, character]));
    return [world.collette, world.frost, world.kira, world.lize, world.maya, world.mirra, world.viola]
      .map((character) => replacementById.get(character.id) ?? character);
  }

  /**
   * @param {{store: SqliteStore, campaign: object}} world
   * @param {ReadonlyArray<object>} roster
   * @returns {Map<string, ReadonlyArray<object>>}
   * @throws {Error}
   */
  function loadEntries(world, roster) {
    const characterIds = roster.filter((character) => !character.isPlayer).map((character) => character.id);
    return world.store.loadCurrentCardEntries(world.campaign.id, characterIds);
  }

  /**
   * @param {{store: SqliteStore, campaign: object}} world
   * @param {object} character
   * @param {string} kind
   * @param {ReadonlyArray<string>} texts
   * @returns {Array<object>}
   * @throws {Error}
   */
  function seedTexts(world, character, kind, texts) {
    return texts.map((text) => world.store.createCardEntry(world.campaign.id, character.id, { kind, text }));
  }

  /**
   * @param {{store: SqliteStore, campaign: object, collette: object, frost: object, kira: object, lize: object, maya: object, mirra: object, viola: object}} world
   * @param {{roster?: ReadonlyArray<object>, presentIds: ReadonlyArray<string>, remoteIds?: ReadonlyArray<string>, style?: string, pinnedStyle?: string | null, playerCharacterId?: string | null, entries?: Map<string, ReadonlyArray<object>>}} options
   * @returns {Readonly<{wantLines: ReadonlyArray<object>, preferenceLines: ReadonlyArray<object>}>}
   * @throws {Error}
   */
  function buildLines(world, {
    roster = rosterOf(world),
    presentIds,
    remoteIds = [],
    style = SceneStyle.None,
    pinnedStyle = null,
    playerCharacterId = null,
    entries = loadEntries(world, roster),
  }) {
    return SceneWants.build({
      characters: roster,
      preState: { presentIds, remoteIds, style, pinnedStyle },
      entriesByCharacterId: entries,
      playerCharacterId,
    });
  }

  /**
   * @param {ReadonlyArray<{slug: string}>} lines
   * @returns {Array<string>}
   * @throws {Error}
   */
  function slugsOf(lines) {
    return lines.map((line) => line.slug);
  }

  /**
   * @param {ReadonlyArray<{text: string}>} lines
   * @returns {Array<string>}
   * @throws {Error}
   */
  function textsOfLines(lines) {
    return lines.map((line) => line.text);
  }

  it('lists present characters before remote ones, in roster order inside each group', () => {
    const world = createWorldFixture();
    try {
      const listed = [world.collette, world.lize, world.viola, world.kira, world.mirra];
      for (const character of listed) {
        seedTexts(world, character, EntryKind.Want, [`${SCENE_WANTS_SUITE.WantPrefix}${character.slug}`]);
      }
      const result = buildLines(world, {
        presentIds: [world.viola.id, world.lize.id, world.collette.id],
        remoteIds: [world.mirra.id, world.kira.id],
      });
      assert.deepEqual(
        result.wantLines,
        listed.map((character) => ({ slug: character.slug, text: `${SCENE_WANTS_SUITE.WantPrefix}${character.slug}` })),
      );
    } finally {
      world.store.close();
    }
  });

  it('puts a character\'s wants newest first, and an edited want keeps its place', () => {
    const world = createWorldFixture();
    try {
      const { Wants } = SCENE_WANTS_SUITE;
      const seeded = seedTexts(world, world.lize, EntryKind.Want, [Wants.First, Wants.Second, Wants.Third]);
      const presentIds = [world.lize.id];
      assert.deepEqual(textsOfLines(buildLines(world, { presentIds }).wantLines), [Wants.Third, Wants.Second, Wants.First]);

      const secondEntry = seeded.find((entry) => entry.text === Wants.Second);
      world.store.editCardEntry(world.campaign.id, world.lize.id, secondEntry.id, { text: Wants.Edited });
      assert.deepEqual(textsOfLines(buildLines(world, { presentIds }).wantLines), [Wants.Third, Wants.Edited, Wants.First]);
    } finally {
      world.store.close();
    }
  });

  it('never lists the player, an archived character or an absent one, and lists a character in both lists once, as present', () => {
    const world = createWorldFixture();
    try {
      for (const character of [world.collette, world.lize, world.viola, world.mirra, world.kira, world.maya]) {
        seedTexts(world, character, EntryKind.Want, [`${SCENE_WANTS_SUITE.WantPrefix}${character.slug}`]);
      }
      const archivedViola = world.store.updateCharacter(world.campaign.id, world.viola.id, { archived: true });
      const kinkyFrost = world.store.updateCharacter(world.campaign.id, world.frost.id, { card: KINKS_CARD });
      const roster = rosterOf(world, [archivedViola, kinkyFrost]);
      const result = buildLines(world, {
        roster,
        presentIds: [world.frost.id, world.viola.id, world.mirra.id, world.collette.id],
        remoteIds: [world.mirra.id, world.kira.id],
        style: SceneStyle.Explicit,
      });
      assert.deepEqual(slugsOf(result.wantLines), [world.collette.slug, world.mirra.slug, world.kira.slug]);
      assert.deepEqual(result.preferenceLines, []);

      const scenePair = [world.lize.id, world.collette.id];
      const withPlayerId = buildLines(world, { presentIds: scenePair, playerCharacterId: world.lize.id });
      assert.deepEqual(slugsOf(withPlayerId.wantLines), [world.collette.slug]);
      const withoutPlayerId = buildLines(world, { presentIds: scenePair });
      assert.deepEqual(slugsOf(withoutPlayerId.wantLines), [world.collette.slug, world.lize.slug]);
    } finally {
      world.store.close();
    }
  });

  it('gives preference lines only with an explicit pin, or an explicit style that no other pin overrides', () => {
    const world = createWorldFixture();
    try {
      const kinkyCollette = world.store.updateCharacter(world.campaign.id, world.collette.id, { card: KINKS_CARD });
      const roster = rosterOf(world, [kinkyCollette]);
      for (const gateCase of SCENE_WANTS_SUITE.GateCases) {
        const result = buildLines(world, {
          roster,
          presentIds: [world.collette.id],
          style: gateCase.style,
          pinnedStyle: gateCase.pinnedStyle,
        });
        assert.deepEqual(
          result.preferenceLines,
          gateCase.listed ? [{ slug: world.collette.slug, text: KINKS_PART }] : [],
        );
      }
    } finally {
      world.store.close();
    }
  });

  it('builds the preference line from the card, the entries or both, leaves out blanks and reads ? as unknown', () => {
    const world = createWorldFixture();
    try {
      const { Card, Preferences } = SCENE_WANTS_SUITE;
      const unknownCollette = world.store.updateCharacter(world.campaign.id, world.collette.id, {
        card: { sexualityKinks: Card.Unknown },
      });
      const bothKira = world.store.updateCharacter(world.campaign.id, world.kira.id, { card: KINKS_CARD });
      const fullLize = world.store.updateCharacter(world.campaign.id, world.lize.id, { card: FULL_CARD });
      const blankViola = world.store.updateCharacter(world.campaign.id, world.viola.id, {
        card: { ...FULL_CARD, sexualityLikes: Card.Blank },
      });
      seedTexts(world, world.mirra, EntryKind.SexualPreference, [Preferences.First, Preferences.Second]);
      seedTexts(world, world.kira, EntryKind.SexualPreference, [Preferences.First]);
      const result = buildLines(world, {
        roster: rosterOf(world, [unknownCollette, bothKira, fullLize, blankViola]),
        presentIds: [world.collette.id, world.kira.id, world.lize.id, world.maya.id, world.mirra.id, world.viola.id],
        style: SceneStyle.Explicit,
      });
      assert.deepEqual(result.preferenceLines, [
        { slug: world.collette.slug, text: UNKNOWN_PART },
        { slug: world.kira.slug, text: `${KINKS_PART}${PipeSeparator}${Preferences.First}` },
        { slug: world.lize.slug, text: FULL_CARD_LINE },
        { slug: world.mirra.slug, text: NEWEST_FIRST_PREFERENCES },
        { slug: world.viola.slug, text: NO_LIKES_CARD_LINE },
      ]);
    } finally {
      world.store.close();
    }
  });

  it('uses only Want and Sexual preference entries and leaves every other kind out', () => {
    const world = createWorldFixture();
    try {
      const { Wants, Preferences } = SCENE_WANTS_SUITE;
      for (const spec of buildSceneWantsOtherSpecs()) {
        world.store.createCardEntry(world.campaign.id, world.lize.id, spec);
      }
      const options = { presentIds: [world.lize.id], style: SceneStyle.Explicit };
      const onlyOthers = buildLines(world, options);
      assert.deepEqual(onlyOthers.wantLines, []);
      assert.deepEqual(onlyOthers.preferenceLines, []);

      seedTexts(world, world.lize, EntryKind.Want, [Wants.First]);
      seedTexts(world, world.lize, EntryKind.SexualPreference, [Preferences.First]);
      const withBoth = buildLines(world, options);
      assert.deepEqual(withBoth.wantLines, [{ slug: world.lize.slug, text: Wants.First }]);
      assert.deepEqual(withBoth.preferenceLines, [{ slug: world.lize.slug, text: Preferences.First }]);
    } finally {
      world.store.close();
    }
  });

  it('gives a character missing from the map no entry lines and still her card\'s preference line', () => {
    const world = createWorldFixture();
    try {
      const kinkyCollette = world.store.updateCharacter(world.campaign.id, world.collette.id, { card: KINKS_CARD });
      const result = buildLines(world, {
        roster: rosterOf(world, [kinkyCollette]),
        presentIds: [world.collette.id, world.lize.id],
        style: SceneStyle.Explicit,
        entries: new Map(),
      });
      assert.deepEqual(result.wantLines, []);
      assert.deepEqual(result.preferenceLines, [{ slug: world.collette.slug, text: KINKS_PART }]);
    } finally {
      world.store.close();
    }
  });

  it('throws a TypeError with its own message for each bad option and returns frozen lines', () => {
    const world = createWorldFixture();
    try {
      const { Wants, Preferences, NotArrayText, NotMapObject, NotStringNumber } = SCENE_WANTS_SUITE;
      const valid = {
        characters: [],
        preState: { presentIds: [], remoteIds: [] },
        entriesByCharacterId: new Map(),
        playerCharacterId: null,
      };
      const badCases = [
        { options: null, message: MESSAGES.OptionsNotObject },
        { options: [], message: MESSAGES.OptionsNotObject },
        { options: { ...valid, characters: NotArrayText }, message: MESSAGES.CharactersNotArray },
        { options: { ...valid, preState: null }, message: MESSAGES.PreStateNotObject },
        { options: { ...valid, preState: [] }, message: MESSAGES.PreStateNotObject },
        { options: { ...valid, preState: { presentIds: NotArrayText, remoteIds: [] } }, message: MESSAGES.PreStateIdsNotArrays },
        { options: { ...valid, preState: { presentIds: [], remoteIds: NotArrayText } }, message: MESSAGES.PreStateIdsNotArrays },
        { options: { ...valid, entriesByCharacterId: NotMapObject }, message: MESSAGES.EntriesNotMap },
        { options: { ...valid, entriesByCharacterId: [] }, message: MESSAGES.EntriesNotMap },
        { options: { ...valid, playerCharacterId: NotStringNumber }, message: MESSAGES.PlayerCharacterIdInvalid },
        { options: { ...valid, playerCharacterId: undefined }, message: MESSAGES.PlayerCharacterIdInvalid },
      ];
      for (const badCase of badCases) {
        assert.throws(
          () => SceneWants.build(badCase.options),
          { name: SCENE_WANTS_SUITE.TypeErrorName, message: badCase.message },
        );
      }

      seedTexts(world, world.lize, EntryKind.Want, [Wants.First]);
      seedTexts(world, world.lize, EntryKind.SexualPreference, [Preferences.First]);
      const explicitResult = buildLines(world, { presentIds: [world.lize.id], style: SceneStyle.Explicit });
      const plainResult = buildLines(world, { presentIds: [world.lize.id] });
      for (const result of [explicitResult, plainResult]) {
        assert.equal(Object.isFrozen(result), true);
        assert.equal(Object.isFrozen(result.wantLines), true);
        assert.equal(Object.isFrozen(result.preferenceLines), true);
        for (const line of [...result.wantLines, ...result.preferenceLines]) {
          assert.equal(Object.isFrozen(line), true);
        }
      }
      assert.equal(explicitResult.preferenceLines.length, SCENE_WANTS_SUITE.OneLine);
      assert.equal(plainResult.preferenceLines.length, SCENE_WANTS_SUITE.NoLines);
    } finally {
      world.store.close();
    }
  });
});

describe('ReplyStreamSplitter', () => {
  const TAG_REPLY = CharacterBrain.Settings.Tag.Reply;
  const TAG_THOUGHTS = CharacterBrain.Settings.Tag.Thoughts;
  const TAG_NEXT = CharacterBrain.Settings.Tag.Next;
  const EMPTY_TEXT = ReplyStreamSplitter.Settings.EmptyText;

  /**
   * @param {string} rawText
   * @param {string} visibleTag
   * @param {readonly string[]} hiddenTags
   * @returns {{deltas: string[], result: Readonly<{visible: string, raw: string}>}}
   * @throws {TypeError | RangeError}
   */
  function splitOneCharAtATime(rawText, visibleTag, hiddenTags) {
    const splitter = new ReplyStreamSplitter({ visibleTag, hiddenTags });
    const deltas = [];
    for (let charIndex = 0; charIndex < rawText.length; charIndex += 1) {
      const emitted = splitter.push(rawText[charIndex]);
      if (emitted.length > 0) {
        deltas.push(emitted);
      }
    }
    return { deltas, result: splitter.finish() };
  }

  it('extracts visible tag across split tag chunks and 1-char-at-a-time streaming', () => {
    const chunkedSplitter = new ReplyStreamSplitter({ visibleTag: TAG_REPLY, hiddenTags: [TAG_THOUGHTS] });
    const emittedChunks = [
      chunkedSplitter.push('<rep'),
      chunkedSplitter.push('ly>Hi'),
      chunkedSplitter.push(' there</rep'),
      chunkedSplitter.push('ly>'),
    ];
    assert.deepEqual(emittedChunks, ['', 'Hi', ' there', '']);
    const chunkedDone = chunkedSplitter.finish();
    assert.equal(Object.isFrozen(chunkedDone), true);
    assert.deepEqual(chunkedDone, {
      visible: 'Hi there',
      raw: '<reply>Hi there</reply>',
    });

    const complexStream = [
      '<thoughts>Think carefully.</thoughts>',
      '<replying>Wrong tag</replying>',
      '<reply/>',
      '<reply note="a > b">Actual <i>streamed</i> reply.</reply>',
      '<thoughts>Trailing private thought</thoughts>',
    ].join(EMPTY_TEXT);
    const charByChar = splitOneCharAtATime(complexStream, TAG_REPLY, [TAG_THOUGHTS]);
    assert.equal(charByChar.deltas.join(EMPTY_TEXT), 'Actual <i>streamed</i> reply.');
    assert.equal(charByChar.result.visible, 'Actual <i>streamed</i> reply.');
    assert.equal(charByChar.result.raw, complexStream);
  });

  it('never leaks thoughts before, between, after, nested, or containing fake reply tags', () => {
    const hostileInput = [
      '<thoughts>Before thoughts with </reply> and <reply>fake</reply> and ',
      '<thoughts>nested </reply> <reply>nested fake</reply></thoughts> still hidden</thoughts>',
      '<reply>Real visible text.</reply>',
      '<thoughts>Between thoughts</thoughts>',
      '<reply>Second visible part.</reply>',
      '<thoughts>After thoughts</thoughts>',
    ].join(EMPTY_TEXT);

    const singleChunkSplitter = new ReplyStreamSplitter({
      visibleTag: TAG_REPLY,
      hiddenTags: [TAG_THOUGHTS, TAG_NEXT],
    });
    const wholeEmitted = singleChunkSplitter.push(hostileInput);
    const wholeDone = singleChunkSplitter.finish();
    assert.equal(wholeEmitted, 'Real visible text.Second visible part.');
    assert.equal(wholeDone.visible, 'Real visible text.Second visible part.');
    assert.equal(wholeDone.visible.includes('fake'), false);
    assert.equal(wholeDone.visible.includes('Before thoughts'), false);
    assert.equal(wholeDone.visible.includes('still hidden'), false);
    assert.equal(wholeDone.visible.includes('Between thoughts'), false);
    assert.equal(wholeDone.visible.includes('After thoughts'), false);

    const perChar = splitOneCharAtATime(hostileInput, TAG_REPLY, [TAG_THOUGHTS, TAG_NEXT]);
    assert.equal(perChar.deltas.join(EMPTY_TEXT), 'Real visible text.Second visible part.');
    assert.equal(perChar.result.visible, 'Real visible text.Second visible part.');
  });

  it('recovers visible tags after empty closed tags and suppresses hidden tags nested inside visible text', () => {
    const emptyThenTruncated = new ReplyStreamSplitter({
      visibleTag: TAG_REPLY,
      hiddenTags: [TAG_THOUGHTS, TAG_NEXT],
    });
    assert.equal(emptyThenTruncated.push('<reply></reply><reply>Cut off'), 'Cut off');
    assert.equal(emptyThenTruncated.finish().visible, 'Cut off');

    const nestedHiddenStream = [
      '<reply>"Hello." ',
      '<thoughts attr=">">SECRET_NESTED<thoughts>DEEPER</thoughts><thoughts/>',
      '</thoughts>',
      '<next>Collette</next>',
      '<thoughts/>',
      'world!</reply>',
      '<thoughts>TRAILING_SECRET</thoughts>',
    ].join(EMPTY_TEXT);
    const nestedPerChar = splitOneCharAtATime(nestedHiddenStream, TAG_REPLY, [TAG_THOUGHTS, TAG_NEXT]);
    assert.equal(nestedPerChar.deltas.join(EMPTY_TEXT), '"Hello." world!');
    assert.equal(nestedPerChar.result.visible, '"Hello." world!');

    const truncatedHiddenPrefix = new ReplyStreamSplitter({
      visibleTag: TAG_REPLY,
      hiddenTags: [TAG_THOUGHTS, TAG_NEXT],
    });
    assert.equal(truncatedHiddenPrefix.push('<reply>Hi <thou'), 'Hi ');
    assert.equal(truncatedHiddenPrefix.finish().visible, 'Hi ');

    const truncatedNextPrefix = new ReplyStreamSplitter({
      visibleTag: TAG_REPLY,
      hiddenTags: [TAG_THOUGHTS, TAG_NEXT],
    });
    assert.equal(truncatedNextPrefix.push('<reply>Hi <nex'), 'Hi ');
    assert.equal(truncatedNextPrefix.finish().visible, 'Hi ');

    const trailingProseAngle = new ReplyStreamSplitter({
      visibleTag: TAG_REPLY,
      hiddenTags: [TAG_THOUGHTS, TAG_NEXT],
    });
    assert.equal(trailingProseAngle.push('<reply>a <'), 'a ');
    assert.equal(trailingProseAngle.finish().visible, 'a <');
  });

  it('enforces tag-name boundaries, self-closing tags, quotes, and case-insensitive tags', () => {
    const splitter = new ReplyStreamSplitter({ visibleTag: TAG_REPLY, hiddenTags: [TAG_THOUGHTS] });
    const pieces = [
      splitter.push('<reply'),
      splitter.push('ing>nope</replying>'),
      splitter.push('<reply_alt>nope</reply_alt>'),
      splitter.push('<reply /><reply a="1" />'),
      splitter.push('<THOUGHTS attr=">" nested=\'x/>\'>Secret<thoughts/> still secret</tHoUgHtS>'),
      splitter.push('<REPLY attr="x>y">'),
      splitter.push('Hi'),
      splitter.push('</rEpLy   '),
      splitter.push('>'),
    ];
    assert.equal(pieces.join(EMPTY_TEXT), 'Hi');
    assert.equal(splitter.finish().visible, 'Hi');
  });

  it('streams prose less-than and non-matching tags immediately without stalling inside visible text', () => {
    const splitter = new ReplyStreamSplitter({ visibleTag: TAG_REPLY, hiddenTags: [TAG_THOUGHTS] });
    assert.equal(splitter.push('<reply>a < b and '), 'a < b and ');
    assert.equal(splitter.push('<i>hi</i> and '), '<i>hi</i> and ');
    assert.equal(splitter.push('</rep'), '');
    assert.equal(splitter.push('lying>ok</reply>'), '</replying>ok');
    assert.equal(splitter.push(' trailing'), '');
    assert.equal(splitter.finish().visible, 'a < b and <i>hi</i> and </replying>ok');
  });

  it('flushes trailing visible text on truncation while discarding partial closing tag fragments', () => {
    const plainTruncated = new ReplyStreamSplitter({ visibleTag: TAG_REPLY });
    plainTruncated.push('<reply>Cut off mid');
    assert.equal(plainTruncated.finish().visible, 'Cut off mid');

    const partialClose = new ReplyStreamSplitter({ visibleTag: TAG_REPLY });
    partialClose.push('<reply>Cut off</rep');
    assert.equal(partialClose.finish().visible, 'Cut off');

    const slashClose = new ReplyStreamSplitter({ visibleTag: TAG_REPLY });
    slashClose.push('<reply>Cut off</');
    assert.equal(slashClose.finish().visible, 'Cut off');

    const whitespaceClose = new ReplyStreamSplitter({ visibleTag: TAG_REPLY });
    whitespaceClose.push('<reply>Cut off</REPLY   ');
    assert.equal(whitespaceClose.finish().visible, 'Cut off');

    const trailingAngle = new ReplyStreamSplitter({ visibleTag: TAG_REPLY });
    trailingAngle.push('<reply>a <');
    assert.equal(trailingAngle.finish().visible, 'a <');
  });

  it('emits nothing while streaming untagged output and returns raw in finish()', () => {
    const untagged = 'No tags anywhere in this response.';
    const splitter = new ReplyStreamSplitter({ visibleTag: TAG_REPLY, hiddenTags: [TAG_THOUGHTS, TAG_NEXT] });
    assert.equal(splitter.push('No tags '), '');
    assert.equal(splitter.push('anywhere in this response.'), '');
    assert.deepEqual(splitter.finish(), { visible: '', raw: untagged });
  });

  it('scans pathological unclosed tags and quotes in linear time', () => {
    const repeatCount = 6000;
    const maxLinearMs = 150;
    const unclosedStarts = '<reply '.repeat(repeatCount);
    const unclosedQuotes = '<reply attr="'.repeat(repeatCount);
    const openVisibleWithSpaces = `<reply>${'</reply '.repeat(repeatCount)}`;

    const startsStartMs = performance.now();
    const startsSplitter = new ReplyStreamSplitter({ visibleTag: TAG_REPLY, hiddenTags: [TAG_THOUGHTS] });
    for (let offset = 0; offset < unclosedStarts.length; offset += 7) {
      assert.equal(startsSplitter.push(unclosedStarts.slice(offset, offset + 7)), '');
    }
    assert.equal(startsSplitter.finish().visible, '');
    assert.ok(performance.now() - startsStartMs < maxLinearMs);

    const quotesStartMs = performance.now();
    const quotesSplitter = new ReplyStreamSplitter({ visibleTag: TAG_REPLY, hiddenTags: [TAG_THOUGHTS] });
    for (let offset = 0; offset < unclosedQuotes.length; offset += 5) {
      assert.equal(quotesSplitter.push(unclosedQuotes.slice(offset, offset + 5)), '');
    }
    assert.equal(quotesSplitter.finish().visible, '');
    assert.ok(performance.now() - quotesStartMs < maxLinearMs);

    const visibleSpacesStartMs = performance.now();
    const spacesSplitter = new ReplyStreamSplitter({ visibleTag: TAG_REPLY });
    spacesSplitter.push(openVisibleWithSpaces);
    const spacesResult = spacesSplitter.finish();
    assert.equal(spacesResult.visible.length, '</reply '.length * (repeatCount - 1));
    assert.ok(performance.now() - visibleSpacesStartMs < maxLinearMs);
  });

  it('excludes visibleTag from hiddenTags case-insensitively and rejects invalid inputs', () => {
    const upperReplyTag = TAG_REPLY.toUpperCase();
    const overlapSplitter = new ReplyStreamSplitter({
      visibleTag: TAG_REPLY,
      hiddenTags: [upperReplyTag, TAG_THOUGHTS],
    });
    assert.equal(overlapSplitter.push('<thoughts>h</thoughts><reply>v</reply>'), 'v');

    assert.throws(() => new ReplyStreamSplitter(null), TypeError);
    assert.throws(() => new ReplyStreamSplitter([]), TypeError);
    assert.throws(() => new ReplyStreamSplitter({ visibleTag: 42 }), TypeError);
    assert.throws(() => new ReplyStreamSplitter({ visibleTag: '' }), RangeError);
    assert.throws(() => new ReplyStreamSplitter({ visibleTag: '1bad' }), RangeError);
    assert.throws(() => new ReplyStreamSplitter({ visibleTag: TAG_REPLY, hiddenTags: 'thoughts' }), TypeError);
    assert.throws(() => new ReplyStreamSplitter({ visibleTag: TAG_REPLY, hiddenTags: [123] }), TypeError);
    assert.throws(() => new ReplyStreamSplitter({ visibleTag: TAG_REPLY, hiddenTags: ['bad tag'] }), RangeError);

    const validSplitter = new ReplyStreamSplitter({ visibleTag: TAG_REPLY });
    assert.throws(() => validSplitter.push(null), TypeError);
    assert.throws(() => validSplitter.push(42), TypeError);
  });
});

describe('CharacterBrain', () => {
  const TEST_MODEL = 'openai/gpt-4.1';
  const TEST_RESERVE = 3000;
  const CLIENT_ENTRY_STREAM = 'stream';
  const FINISH_REASON_LENGTH = 'length';
  const TAG_SETTINGS = CharacterBrain.Settings.Tag;
  const SHAPE_RULE_LINE = 'Start directly with <thoughts>. Keep <thoughts> brief (1–2 punchy sentences of raw private intent, never a summary of your reply). Write nothing before <thoughts> or after </next>. Answer in exactly this shape:';
  const OLD_SHAPE_RULE_LINE = 'Answer in exactly this shape and nothing else:';
  const BRAIN_SUITE = Object.freeze({
    SystemIndex: 0,
    CalibrationUserIndex: 1,
    CalibrationAssistantIndex: 2,
    WithCalibrationMessageCount: 4,
    WithoutCalibrationMessageCount: 2,
    LegacyVoiceExamplesTag: '<voice_examples>',
    LegacyThisTurnTag: '<this_turn>',
    LegacyToneTag: '<tone_and_style>',
    LegacyDirectionTag: '<direction',
  });

  it('builds full card prompt with unknown-value mapping for card fields while keeping speechExamples verbatim', async () => {
    const fixture = createWorldFixture();
    const { store, campaign, frost, lize } = fixture;
    try {
      const log = ScribeLogCore.create();
      let state = ScribeReplay.run(log, []);
      for (const participant of [frost, lize]) {
        ScribeLogCore.syncCharacterSubject(log, state, {
          subjectId: participant.scribeSubjectId,
          name: participant.name,
          aliases: participant.aliases,
        });
        state = ScribeReplay.run(log, []);
      }
      ScribeLogCore.rule(log, state, {
        type: ScribeLogCore.Ruling.AddFact,
        subject: lize.scribeSubjectId,
        category: ScribeCategory.Names.Hair,
        target: null,
        text: CharacterCard.Unknown,
        hidden: false,
        cite: null,
        position: 0,
        decided: true,
      });
      state = ScribeReplay.run(log, []);

      const budget = RequestBudget.create({ contextLength: null, replyReserve: TEST_RESERVE, charsPerToken: 3 });
      const slice = StorySlice.build({
        state,
        viewer: { omniscient: false, subjectId: lize.scribeSubjectId, characterId: lize.id },
        scene: {
          location: 'Oak Bedroom',
          day: 1,
          timeLabel: 'Evening',
          sceneType: SceneType.Private,
          situation: 'Quiet check-in.',
        },
        presentSubjectIds: [frost.scribeSubjectId, lize.scribeSubjectId],
        budget,
      });

      const fullCard = CharacterCard.fromObject({
        hair: CharacterCard.Unknown,
        traits: CharacterCard.Unknown,
        habits: 'Checks door latches twice',
        behavior: 'Guarded until trust is earned',
        likes: 'Strong tea',
        dislikes: 'Loud bragging',
        sexualityOrientation: 'Bisexual',
        sexualityKinks: 'Teasing control',
        sexualityLikes: 'Whispered praise',
        sexualityDislikes: 'Rushing',
        speakingStyle: 'Measured and wry',
        speakingQuirks: 'Pauses before answering',
        personalitySummary: 'Sharp-eyed quartermaster.',
        scenario: 'Keeps the caravan ledger balanced.',
        characterNote: CharacterCard.Unknown,
        speechExamples: [CharacterCard.Unknown, '"Count the coin before the gate closes."'],
      });

      const recordedSpends = [];
      const spyStore = {
        /**
         * @param {object} spendDto
         * @returns {object}
         * @throws {Error}
         */
        recordSpend(spendDto) {
          recordedSpends.push(spendDto);
          return store.recordSpend(spendDto);
        },
      };

      const { client, calls } = createScriptedClient([
        {
          type: CLIENT_ENTRY_STREAM,
          chunkSize: 4,
          text: [
            `<${TAG_SETTINGS.Thoughts}>She notices the question.</${TAG_SETTINGS.Thoughts}>`,
            `<${TAG_SETTINGS.Reply}>"Watch the ledger." *She slides the slate across.*</${TAG_SETTINGS.Reply}>`,
            `<${TAG_SETTINGS.Next}>Collette</${TAG_SETTINGS.Next}>`,
          ].join('\n'),
        },
      ], { store: spyStore });

      const deltas = [];
      const result = await CharacterBrain.reply({
        campaign,
        character: lize,
        card: fullCard,
        playerName: frost.name,
        storyState: slice.text,
        history: 'Frost: Good evening.',
        thisTurn: 'Frost: What did the gatekeeper say?\nNarrator: A cold draft rattles the shutter.',
        styleText: 'Hold back resolution and watch closely.',
        direction: {
          reacting: frost.slug,
          beatGoal: 'Test Frost without revealing the ledger.',
        },
        model: TEST_MODEL,
        replyReserve: TEST_RESERVE,
        client,
        onDelta: async (deltaChunk) => {
          deltas.push(deltaChunk);
        },
      });

      assert.equal(Object.isFrozen(result), true);
      assert.equal(result.reply, '"Watch the ledger." *She slides the slate across.*');
      assert.equal(result.thoughts, 'She notices the question.');
      assert.equal(result.next, 'Collette');
      assert.equal(result.truncated, false);
      assert.equal(typeof result.spendId, 'string');
      assert.equal(deltas.join(''), '"Watch the ledger." *She slides the slate across.*');

      assert.equal(calls.length, 1);
      const sentPayload = calls[0].payload;
      assert.equal(sentPayload.max_tokens, TEST_RESERVE);
      assert.equal(recordedSpends.length, 1);
      assert.equal(recordedSpends[0].stage, SpendStage.Mind);
      assert.equal(recordedSpends[0].campaignId, campaign.id);

      const systemContent = sentPayload.messages[BRAIN_SUITE.SystemIndex].content;
      const userContent = NarratorMessageShape.finalUserContent(sentPayload.messages);
      NarratorMessageShape.assertAlternates(sentPayload.messages);
      assert.equal(sentPayload.messages.length, BRAIN_SUITE.WithCalibrationMessageCount);
      assert.equal(sentPayload.messages[BRAIN_SUITE.SystemIndex].role, CharacterBrain.Settings.RoleSystem);
      assert.equal(
        sentPayload.messages[BRAIN_SUITE.CalibrationUserIndex].role,
        CharacterBrain.Settings.RoleUser,
      );
      assert.equal(
        sentPayload.messages[BRAIN_SUITE.CalibrationUserIndex].content,
        `${CharacterBrain.Settings.VoiceCalibrationOpen}${lize.name}${CharacterBrain.Settings.VoiceCalibrationClose}`,
      );
      assert.equal(
        sentPayload.messages[BRAIN_SUITE.CalibrationAssistantIndex].role,
        CharacterBrain.Settings.RoleAssistant,
      );
      assert.equal(
        sentPayload.messages[BRAIN_SUITE.CalibrationAssistantIndex].content,
        `<${TAG_SETTINGS.Reply}>${CharacterCard.Unknown}${CharacterBrain.Settings.SectionSeparator}"Count the coin before the gate closes."</${TAG_SETTINGS.Reply}>`,
      );

      assert.equal(
        systemContent.includes(`Traits: ${CharacterCard.UnknownLabel} | Habits: Checks door latches twice | Behaviour: Guarded until trust is earned`),
        true,
      );
      assert.equal(
        systemContent.includes('Sexuality: Bisexual | Kinks: Teasing control | Likes: Whispered praise | Dislikes: Rushing'),
        true,
      );
      assert.equal(systemContent.includes(`\n${SHAPE_RULE_LINE}\n`), true);
      assert.equal(systemContent.includes(OLD_SHAPE_RULE_LINE), false);
      assert.equal(systemContent.includes(BRAIN_SUITE.LegacyVoiceExamplesTag), false);
      assert.equal(
        systemContent.includes(
          `Write only ${lize.name}'s own speech, actions, and private thoughts; leave ${frost.name} and every other character to their own turns.`,
        ),
        true,
      );
      assert.equal(systemContent.includes(`<${TAG_SETTINGS.Next}>the name of who should answer you, or ${frost.name}, or ${CharacterBrain.Settings.NextNone}</${TAG_SETTINGS.Next}>`), true);
      assert.equal(systemContent.includes(`hair: ${CharacterCard.UnknownLabel}`), true);
      assert.equal(systemContent.includes(`<${TAG_SETTINGS.Portrayal}>\n${CharacterCard.UnknownLabel}\n</${TAG_SETTINGS.Portrayal}>`), true);
      assert.equal(systemContent.split(`<${TAG_SETTINGS.StoryState}>`).length, 2);

      const campaignPos = systemContent.indexOf(`<${TAG_SETTINGS.Campaign}>`);
      const identityPos = systemContent.indexOf(`<${TAG_SETTINGS.Identity}>`);
      const portrayalPos = systemContent.indexOf(`<${TAG_SETTINGS.Portrayal}>`);
      const rulesPos = systemContent.indexOf(`<${TAG_SETTINGS.Rules}>`);
      const storyPos = systemContent.indexOf(`<${TAG_SETTINGS.StoryState}>`);
      assert.ok(
        campaignPos > 0 &&
          identityPos > campaignPos &&
          portrayalPos > identityPos &&
          rulesPos > portrayalPos &&
          storyPos > rulesPos,
      );

      assert.equal(userContent.includes('Narrator: A cold draft rattles the shutter.'), true);
      assert.equal(userContent.includes(`<${TAG_SETTINGS.StoryState}>`), false);
      assert.equal(userContent.includes(`<${TAG_SETTINGS.Portrayal}>`), false);
      assert.equal(userContent.includes(BRAIN_SUITE.LegacyThisTurnTag), false);
      assert.equal(userContent.includes(BRAIN_SUITE.LegacyToneTag), false);
      assert.equal(userContent.includes(BRAIN_SUITE.LegacyDirectionTag), false);

      const stageBody = NarratorMessageShape.stageNoteBody(userContent);
      assert.notEqual(stageBody, null);
      assert.equal(stageBody.includes(`${CharacterBrain.Settings.ReactingPrefix}${frost.slug}`), true);
      assert.equal(stageBody.includes(`${CharacterBrain.Settings.IntentPrefix}Test Frost without revealing the ledger.`), true);

      const historyPos = userContent.indexOf(`<${TAG_SETTINGS.History}>`);
      const stageOpenPos = userContent.indexOf(CharacterBrain.Settings.StageNoteOpen);
      const stageClosePos = userContent.indexOf(CharacterBrain.Settings.StageNoteClose);
      const thisTurnPos = userContent.indexOf('Frost: What did the gatekeeper say?\nNarrator: A cold draft rattles the shutter.');
      assert.ok(historyPos === 0 && stageOpenPos > historyPos && stageClosePos > stageOpenPos && thisTurnPos > stageClosePos);
      const betweenStageAndThisTurn = userContent.slice(
        stageClosePos + CharacterBrain.Settings.StageNoteClose.length,
        thisTurnPos,
      );
      assert.equal(betweenStageAndThisTurn, CharacterBrain.Settings.SectionSeparator);
    } finally {
      store.close();
    }
  });

  it('omits empty card blocks, empty optional sections, and peer thoughts from HistoryWindow', async () => {
    const budget = RequestBudget.create({ contextLength: null, replyReserve: TEST_RESERVE, charsPerToken: 3 });
    const historyWindow = HistoryWindow.build({
      turns: [
        {
          id: 't1',
          seq: 1,
          beats: [
            {
              id: 'b1',
              seq: 1,
              speakerType: SpeakerType.Character,
              characterId: 'c-viola',
              speakerName: 'Viola',
              text: 'I locked the cabinet.',
              witnessIds: ['c-lize', 'c-viola'],
              mindPacket: { thoughts: 'PEER_SECRET_THOUGHT_LEAK', next: 'lize' },
            },
          ],
        },
      ],
      characterId: 'c-lize',
      maxTurns: 25,
      budget,
    });

    const capturedRequests = [];
    const fakeClient = {
      /**
       * @param {object} requestOptions
       * @returns {Promise<{text: string, truncated: boolean, spendId: string | null}>}
       * @throws {Error}
       */
      async stream(requestOptions) {
        capturedRequests.push(requestOptions);
        await requestOptions.onDelta(`<${TAG_SETTINGS.Reply}>Understood.</${TAG_SETTINGS.Reply}>`);
        return {
          text: `<${TAG_SETTINGS.Reply}>Understood.</${TAG_SETTINGS.Reply}>`,
          truncated: false,
          spendId: null,
        };
      },
    };

    await CharacterBrain.reply({
      campaign: { id: 'camp-1', premise: '', styleNotes: '   ' },
      character: { name: 'Lize' },
      card: CharacterCard.empty(),
      playerName: null,
      storyState: 'Location: Hall',
      history: historyWindow.text,
      thisTurn: '',
      styleText: '',
      direction: {
        reacting: Director.Settings.ReactingPlayer,
        beatGoal: '',
      },
      model: TEST_MODEL,
      replyReserve: TEST_RESERVE,
      client: fakeClient,
    });

    assert.equal(capturedRequests.length, 1);
    assert.equal(capturedRequests[0].messages.length, BRAIN_SUITE.WithoutCalibrationMessageCount);
    const systemContent = capturedRequests[0].messages[BRAIN_SUITE.SystemIndex].content;
    const userContent = NarratorMessageShape.finalUserContent(capturedRequests[0].messages);

    assert.equal(systemContent.includes(`<${TAG_SETTINGS.Campaign}>`), false);
    assert.equal(systemContent.includes(`<${TAG_SETTINGS.Identity}>`), false);
    assert.equal(systemContent.includes(`<${TAG_SETTINGS.Portrayal}>`), false);
    assert.equal(systemContent.includes(BRAIN_SUITE.LegacyVoiceExamplesTag), false);
    assert.equal(systemContent.includes('Personality:'), false);
    assert.equal(systemContent.includes('Traits:'), false);
    assert.equal(
      systemContent.includes(
        "Write only Lize's own speech, actions, and private thoughts; leave every other character to their own turns.",
      ),
      true,
    );
    assert.equal(systemContent.includes(`<${TAG_SETTINGS.Next}>the name of who should answer you, or ${CharacterBrain.Settings.NextNone}</${TAG_SETTINGS.Next}>`), true);
    assert.equal(systemContent.includes(`<${TAG_SETTINGS.StoryState}>\nLocation: Hall\n</${TAG_SETTINGS.StoryState}>`), true);

    assert.equal(userContent.includes(`<${TAG_SETTINGS.StoryState}>`), false);
    assert.equal(userContent.includes('PEER_SECRET_THOUGHT_LEAK'), false);
    assert.equal(userContent.includes(BRAIN_SUITE.LegacyThisTurnTag), false);
    assert.equal(userContent.includes(`<${TAG_SETTINGS.Portrayal}>`), false);
    assert.equal(userContent.includes(BRAIN_SUITE.LegacyToneTag), false);
    assert.equal(userContent.includes(BRAIN_SUITE.LegacyDirectionTag), false);
    const stageBody = NarratorMessageShape.stageNoteBody(userContent);
    assert.notEqual(stageBody, null);
    assert.equal(stageBody.includes(`${CharacterBrain.Settings.ReactingPrefix}${Director.Settings.ReactingPlayer}`), true);
    assert.equal(stageBody.includes(CharacterBrain.Settings.IntentPrefix), false);
    assert.equal(stageBody.includes(`giving ${CharacterBrain.Settings.DefaultCueTarget} a vivid beat`), true);
  });

  const PLAYER_NOTE_SUITE = Object.freeze({
    CampaignId: 'camp-note',
    CharacterName: 'Lize',
    Note: 'Frost is secretly lying about the key.',
    PaddingSpaces: '  ',
    StyleText: 'Hold back resolution.',
    BeatGoal: 'Answer plainly.',
    EmptyText: '',
    BlankText: '   ',
    NonStringNote: 42,
    ReplyText: '*She nods.*',
    OneCall: 1,
  });

  /**
   * @param {Record<string, unknown>} overrides
   * @returns {Record<string, unknown>}
   * @throws {TypeError}
   */
  function playerNoteOptions(overrides) {
    return {
      campaign: {
        id: PLAYER_NOTE_SUITE.CampaignId,
        premise: PLAYER_NOTE_SUITE.EmptyText,
        styleNotes: PLAYER_NOTE_SUITE.EmptyText,
      },
      character: { name: PLAYER_NOTE_SUITE.CharacterName },
      card: CharacterCard.empty(),
      direction: {
        reacting: Director.Settings.ReactingPlayer,
        beatGoal: PLAYER_NOTE_SUITE.BeatGoal,
      },
      ...overrides,
    };
  }

  it('buildMessages sends the player note inside the stage note right before Reacting to', () => {
    const noteLine = `${CharacterBrain.Settings.PlayerNotePrefix}${PLAYER_NOTE_SUITE.Note}`;
    const reactingLine = `${CharacterBrain.Settings.ReactingPrefix}${Director.Settings.ReactingPlayer}`;
    const paddedNote = `${PLAYER_NOTE_SUITE.PaddingSpaces}${PLAYER_NOTE_SUITE.Note}${PLAYER_NOTE_SUITE.PaddingSpaces}`;
    const lineSeparator = CharacterBrain.Settings.LineSeparator;

    const withTone = CharacterBrain.buildMessages(playerNoteOptions({
      styleText: PLAYER_NOTE_SUITE.StyleText,
      playerNote: paddedNote,
    }));
    const toneStageBody = NarratorMessageShape.stageNoteBody(NarratorMessageShape.finalUserContent(withTone));
    assert.equal(
      toneStageBody.includes(`${PLAYER_NOTE_SUITE.StyleText}${lineSeparator}${noteLine}${lineSeparator}${reactingLine}`),
      true,
    );

    const withoutTone = CharacterBrain.buildMessages(playerNoteOptions({ playerNote: PLAYER_NOTE_SUITE.Note }));
    const plainStageBody = NarratorMessageShape.stageNoteBody(NarratorMessageShape.finalUserContent(withoutTone));
    assert.equal(plainStageBody.startsWith(`${noteLine}${lineSeparator}${reactingLine}`), true);
    assert.equal(plainStageBody.includes(ToneBlock.Settings.FixedLine), false);
  });

  it('a blank player note sends no block', () => {
    for (const blankNote of [PLAYER_NOTE_SUITE.EmptyText, PLAYER_NOTE_SUITE.BlankText]) {
      const messages = CharacterBrain.buildMessages(playerNoteOptions({ playerNote: blankNote }));
      assert.equal(
        NarratorMessageShape.finalUserContent(messages).includes(CharacterBrain.Settings.PlayerNotePrefix),
        false,
      );
    }
    assert.throws(
      () => CharacterBrain.buildMessages(playerNoteOptions({ playerNote: PLAYER_NOTE_SUITE.NonStringNote })),
      TypeError,
    );
  });

  it('reply passes the player note to the request', async () => {
    const { client, calls } = createScriptedClient([
      buildBrainStreamEntry({ reply: PLAYER_NOTE_SUITE.ReplyText }),
    ]);
    await CharacterBrain.reply(playerNoteOptions({
      playerNote: PLAYER_NOTE_SUITE.Note,
      model: TEST_MODEL,
      replyReserve: TEST_RESERVE,
      client,
    }));
    assert.equal(calls.length, PLAYER_NOTE_SUITE.OneCall);
    const sentContent = NarratorMessageShape.finalUserContent(calls[RUN_SUITE.First].payload.messages);
    assert.equal(
      NarratorMessageShape.stageNoteBody(sentContent).includes(
        `${CharacterBrain.Settings.PlayerNotePrefix}${PLAYER_NOTE_SUITE.Note}`,
      ),
      true,
    );
  });

  it('streams only reply deltas and handles next variants and format misses without throwing', async () => {
    const fixture = createWorldFixture();
    const { store, campaign, frost, lize } = fixture;
    try {
      const { client } = createScriptedClient([
        {
          type: CLIENT_ENTRY_STREAM,
          chunkSize: 3,
          text: [
            `<${TAG_SETTINGS.Thoughts}>Private plan </${TAG_SETTINGS.Reply}> <${TAG_SETTINGS.Reply}>fake</${TAG_SETTINGS.Reply}></${TAG_SETTINGS.Thoughts}>`,
            `<${TAG_SETTINGS.Reply}>Only real reply.</${TAG_SETTINGS.Reply}>`,
            `<${TAG_SETTINGS.Next}>  NONE  </${TAG_SETTINGS.Next}>`,
          ].join(''),
          finishReason: FINISH_REASON_LENGTH,
        },
        {
          type: CLIENT_ENTRY_STREAM,
          chunkSize: 5,
          text: `<${TAG_SETTINGS.Thoughts}>Quiet check.</${TAG_SETTINGS.Thoughts}>\nShe pours another cup.\n<${TAG_SETTINGS.Next}>   </${TAG_SETTINGS.Next}>`,
        },
        {
          type: CLIENT_ENTRY_STREAM,
          chunkSize: 4,
          text: `<${TAG_SETTINGS.Thoughts}>Running short.</${TAG_SETTINGS.Thoughts}><${TAG_SETTINGS.Reply}>Cut off mid-sen`,
          finishReason: FINISH_REASON_LENGTH,
        },
        {
          type: CLIENT_ENTRY_STREAM,
          chunkSize: 4,
          text: `<${TAG_SETTINGS.Thoughts}>Thinking only.</${TAG_SETTINGS.Thoughts}>`,
        },
        {
          type: CLIENT_ENTRY_STREAM,
          chunkSize: 4,
          text: `<${TAG_SETTINGS.Thoughts}>Truncated inside thoughts <${TAG_SETTINGS.Reply}>fake</${TAG_SETTINGS.Reply}><${TAG_SETTINGS.Next}>collette</${TAG_SETTINGS.Next}>`,
          finishReason: FINISH_REASON_LENGTH,
        },
        {
          type: CLIENT_ENTRY_STREAM,
          chunkSize: 4,
          text: `<${TAG_SETTINGS.Thoughts}>Empty reply tag.</${TAG_SETTINGS.Thoughts}><${TAG_SETTINGS.Reply}></${TAG_SETTINGS.Reply}>`,
        },
        {
          type: CLIENT_ENTRY_STREAM,
          chunkSize: 3,
          text: `<${TAG_SETTINGS.Reply}>"Hello."\n<${TAG_SETTINGS.Thoughts}>SECRET_LEAK</${TAG_SETTINGS.Thoughts}>`,
          finishReason: FINISH_REASON_LENGTH,
        },
        {
          type: CLIENT_ENTRY_STREAM,
          chunkSize: 3,
          text: `<${TAG_SETTINGS.Reply}>"Hello."\n<${TAG_SETTINGS.Next}>Collette</${TAG_SETTINGS.Next}>`,
          finishReason: FINISH_REASON_LENGTH,
        },
        {
          type: CLIENT_ENTRY_STREAM,
          chunkSize: 3,
          text: `<${TAG_SETTINGS.Reply}>"Hello." <${TAG_SETTINGS.Thoughts}>SECRET_NESTED</${TAG_SETTINGS.Thoughts}></${TAG_SETTINGS.Reply}>`,
        },
        {
          type: CLIENT_ENTRY_STREAM,
          chunkSize: 3,
          text: `<${TAG_SETTINGS.Thoughts}>Check.</${TAG_SETTINGS.Thoughts}>\n<${TAG_SETTINGS.Reply}>`,
          finishReason: FINISH_REASON_LENGTH,
        },
        {
          type: CLIENT_ENTRY_STREAM,
          chunkSize: 3,
          text: `<${TAG_SETTINGS.Reply}>   \n  `,
          finishReason: FINISH_REASON_LENGTH,
        },
        {
          type: CLIENT_ENTRY_STREAM,
          chunkSize: 3,
          text: `<${TAG_SETTINGS.Thoughts}>Check.</${TAG_SETTINGS.Thoughts}>\n<${TAG_SETTINGS.Next}>Collette`,
          finishReason: FINISH_REASON_LENGTH,
        },
        {
          type: CLIENT_ENTRY_STREAM,
          chunkSize: 3,
          text: `<${TAG_SETTINGS.Thoughts}>Check.</${TAG_SETTINGS.Thoughts}><${TAG_SETTINGS.Reply}></${TAG_SETTINGS.Reply}><${TAG_SETTINGS.Reply}>Cut off`,
          finishReason: FINISH_REASON_LENGTH,
        },
      ], { store });

      const baseCall = {
        campaign,
        character: lize,
        card: lize.card,
        playerName: frost.name,
        direction: {
          reacting: frost.slug,
          beatGoal: 'Answer.',
        },
        model: TEST_MODEL,
        replyReserve: TEST_RESERVE,
        client,
      };

      const streamedChunks = [];
      const normalResult = await CharacterBrain.reply({
        ...baseCall,
        onDelta: (deltaChunk) => {
          streamedChunks.push(deltaChunk);
        },
      });
      assert.equal(streamedChunks.join(''), 'Only real reply.');
      assert.equal(normalResult.reply, 'Only real reply.');
      assert.equal(normalResult.next, null);
      assert.equal(normalResult.truncated, true);

      const untaggedChunks = [];
      const untaggedResult = await CharacterBrain.reply({
        ...baseCall,
        onDelta: (deltaChunk) => {
          untaggedChunks.push(deltaChunk);
        },
      });
      assert.deepEqual(untaggedChunks, []);
      assert.equal(untaggedResult.thoughts, 'Quiet check.');
      assert.equal(untaggedResult.reply, 'She pours another cup.');
      assert.equal(untaggedResult.next, null);

      const truncatedChunks = [];
      const truncatedResult = await CharacterBrain.reply({
        ...baseCall,
        onDelta: (deltaChunk) => {
          truncatedChunks.push(deltaChunk);
        },
      });
      assert.equal(truncatedChunks.join(''), 'Cut off mid-sen');
      assert.equal(truncatedResult.reply, 'Cut off mid-sen');
      assert.equal(truncatedResult.reply.includes(`<${TAG_SETTINGS.Reply}>`), false);
      assert.equal(truncatedResult.thoughts, 'Running short.');
      assert.equal(truncatedResult.truncated, true);

      const thoughtsOnlyResult = await CharacterBrain.reply(baseCall);
      assert.equal(thoughtsOnlyResult.reply, '');
      assert.equal(thoughtsOnlyResult.thoughts, 'Thinking only.');

      const truncatedThoughtsResult = await CharacterBrain.reply(baseCall);
      assert.equal(truncatedThoughtsResult.reply, '');
      assert.equal(truncatedThoughtsResult.next, null);
      assert.equal(truncatedThoughtsResult.truncated, true);

      const emptyReplyTagResult = await CharacterBrain.reply(baseCall);
      assert.equal(emptyReplyTagResult.reply, '');
      assert.equal(emptyReplyTagResult.thoughts, 'Empty reply tag.');

      const unclosedReplyThoughtsDeltas = [];
      const unclosedReplyThoughtsResult = await CharacterBrain.reply({
        ...baseCall,
        onDelta: (deltaChunk) => {
          unclosedReplyThoughtsDeltas.push(deltaChunk);
        },
      });
      assert.equal(unclosedReplyThoughtsDeltas.join('').includes('SECRET_LEAK'), false);
      assert.equal(unclosedReplyThoughtsDeltas.join('').trim(), '"Hello."');
      assert.equal(unclosedReplyThoughtsResult.reply, '"Hello."');
      assert.equal(unclosedReplyThoughtsResult.thoughts, 'SECRET_LEAK');

      const unclosedReplyNextDeltas = [];
      const unclosedReplyNextResult = await CharacterBrain.reply({
        ...baseCall,
        onDelta: (deltaChunk) => {
          unclosedReplyNextDeltas.push(deltaChunk);
        },
      });
      assert.equal(unclosedReplyNextDeltas.join('').includes('Collette'), false);
      assert.equal(unclosedReplyNextDeltas.join('').trim(), '"Hello."');
      assert.equal(unclosedReplyNextResult.reply, '"Hello."');
      assert.equal(unclosedReplyNextResult.next, 'Collette');

      const nestedThoughtsDeltas = [];
      const nestedThoughtsResult = await CharacterBrain.reply({
        ...baseCall,
        onDelta: (deltaChunk) => {
          nestedThoughtsDeltas.push(deltaChunk);
        },
      });
      assert.equal(nestedThoughtsDeltas.join('').includes('SECRET_NESTED'), false);
      assert.equal(nestedThoughtsResult.reply, '"Hello."');
      assert.equal(nestedThoughtsResult.thoughts, 'SECRET_NESTED');

      const truncatedBareReplyResult = await CharacterBrain.reply(baseCall);
      assert.equal(truncatedBareReplyResult.reply, '');
      assert.equal(truncatedBareReplyResult.thoughts, 'Check.');

      const truncatedWhitespaceReplyResult = await CharacterBrain.reply(baseCall);
      assert.equal(truncatedWhitespaceReplyResult.reply, '');

      const truncatedUnclosedNextResult = await CharacterBrain.reply(baseCall);
      assert.equal(truncatedUnclosedNextResult.reply, '');
      assert.equal(truncatedUnclosedNextResult.thoughts, 'Check.');

      const emptyFirstThenTruncatedSecondDeltas = [];
      const emptyFirstThenTruncatedSecondResult = await CharacterBrain.reply({
        ...baseCall,
        onDelta: (deltaChunk) => {
          emptyFirstThenTruncatedSecondDeltas.push(deltaChunk);
        },
      });
      assert.equal(emptyFirstThenTruncatedSecondDeltas.join(''), 'Cut off');
      assert.equal(emptyFirstThenTruncatedSecondResult.reply, 'Cut off');
      assert.equal(emptyFirstThenTruncatedSecondResult.thoughts, 'Check.');

      const nonStreamingFakeClient = {
        /**
         * @returns {Promise<{text: string, truncated: boolean, spendId: null}>}
         */
        async stream() {
          return {
            text: `<${TAG_SETTINGS.Reply}>Fallback truncated without delta`,
            truncated: true,
            spendId: null,
          };
        },
      };
      const nonStreamingResult = await CharacterBrain.reply({
        ...baseCall,
        client: nonStreamingFakeClient,
      });
      assert.equal(nonStreamingResult.reply, 'Fallback truncated without delta');
      assert.equal(nonStreamingResult.truncated, true);

      const partialCardClient = {
        /**
         * @param {{messages: Array<{content: string}>}} requestOptions
         * @returns {Promise<{text: string, truncated: boolean, spendId: null}>}
         * @throws {Error}
         */
        async stream(requestOptions) {
          const systemText = requestOptions.messages[0].content;
          assert.equal(systemText.includes('Habits: Taps ring'), true);
          assert.equal(systemText.includes('Traits:'), false);
          assert.equal(systemText.includes('Behaviour:'), false);
          assert.equal(systemText.includes('Likes: Teasing'), true);
          assert.equal(systemText.includes('Sexuality:'), false);
          assert.equal(systemText.includes(' | '), false);
          return {
            text: `<${TAG_SETTINGS.Next}>Collette</${TAG_SETTINGS.Next}><${TAG_SETTINGS.Reply}>Reordered.</${TAG_SETTINGS.Reply}><${TAG_SETTINGS.Thoughts}>Private.</${TAG_SETTINGS.Thoughts}>`,
            truncated: false,
            spendId: null,
          };
        },
      };
      const partialResult = await CharacterBrain.reply({
        ...baseCall,
        card: { habits: 'Taps ring', sexualityLikes: 'Teasing' },
        client: partialCardClient,
      });
      assert.equal(partialResult.reply, 'Reordered.');
      assert.equal(partialResult.thoughts, 'Private.');
      assert.equal(partialResult.next, 'Collette');
    } finally {
      store.close();
    }
  });

  it('strips nested next and self-closing next tags inside reply while preserving captured next', async () => {
    const fixture = createWorldFixture();
    const { store, campaign, frost, lize } = fixture;
    try {
      const helloDialogue = '"Hello."';
      const nextTargetName = 'Collette';
      const continuationText = 'More.';
      const selfClosingNextTag = `<${TAG_SETTINGS.Next}/>`;
      const beatGoalText = 'Answer.';
      const { client } = createScriptedClient([
        {
          type: CLIENT_ENTRY_STREAM,
          chunkSize: 3,
          text: `<${TAG_SETTINGS.Reply}>${helloDialogue} <${TAG_SETTINGS.Next}>${nextTargetName}</${TAG_SETTINGS.Next}></${TAG_SETTINGS.Reply}>`,
        },
        {
          type: CLIENT_ENTRY_STREAM,
          chunkSize: 3,
          text: `<${TAG_SETTINGS.Reply}>${helloDialogue} ${selfClosingNextTag} ${continuationText}</${TAG_SETTINGS.Reply}>`,
        },
      ], { store });

      const baseCall = {
        campaign,
        character: lize,
        card: lize.card,
        playerName: frost.name,
        direction: {
          reacting: frost.slug,
          beatGoal: beatGoalText,
        },
        model: TEST_MODEL,
        replyReserve: TEST_RESERVE,
        client,
      };

      const nestedNextDeltas = [];
      const nestedNextResult = await CharacterBrain.reply({
        ...baseCall,
        onDelta: (deltaChunk) => {
          nestedNextDeltas.push(deltaChunk);
        },
      });
      assert.equal(nestedNextDeltas.join('').includes(`<${TAG_SETTINGS.Next}>`), false);
      assert.equal(nestedNextDeltas.join('').includes(nextTargetName), false);
      assert.equal(nestedNextResult.reply, helloDialogue);
      assert.equal(nestedNextResult.next, nextTargetName);

      const selfClosingNextDeltas = [];
      const selfClosingNextResult = await CharacterBrain.reply({
        ...baseCall,
        onDelta: (deltaChunk) => {
          selfClosingNextDeltas.push(deltaChunk);
        },
      });
      assert.equal(selfClosingNextDeltas.join('').includes(selfClosingNextTag), false);
      assert.equal(selfClosingNextResult.reply, `${helloDialogue}  ${continuationText}`);
      assert.equal(selfClosingNextResult.next, null);
    } finally {
      store.close();
    }
  });

  it('aborts before calling client.stream and validates all parameters strictly', async () => {
    let streamCalled = false;
    const fakeClient = {
      /**
       * @returns {Promise<{text: string, truncated: boolean, spendId: null}>}
       */
      async stream() {
        streamCalled = true;
        return { text: '', truncated: false, spendId: null };
      },
    };
    const abortController = new AbortController();
    abortController.abort();

    const validOptions = {
      campaign: { id: 'camp-1' },
      character: { name: 'Lize' },
      card: CharacterCard.empty(),
      direction: {
        reacting: Director.Settings.ReactingPlayer,
        beatGoal: 'Respond.',
      },
      model: TEST_MODEL,
      replyReserve: TEST_RESERVE,
      client: fakeClient,
    };

    await assert.rejects(
      () => CharacterBrain.reply({ ...validOptions, signal: abortController.signal }),
      (caughtError) => caughtError.name === AbortError.Settings.Name,
    );
    assert.equal(streamCalled, false);

    await assert.rejects(() => CharacterBrain.reply(null), TypeError);
    await assert.rejects(() => CharacterBrain.reply({ ...validOptions, campaign: null }), TypeError);
    await assert.rejects(() => CharacterBrain.reply({ ...validOptions, campaign: { id: '  ' } }), RangeError);
    await assert.rejects(() => CharacterBrain.reply({ ...validOptions, campaign: { id: 'camp-1', premise: 5 } }), TypeError);
    await assert.rejects(() => CharacterBrain.reply({ ...validOptions, character: null }), TypeError);
    await assert.rejects(() => CharacterBrain.reply({ ...validOptions, character: { name: '' } }), RangeError);
    await assert.rejects(() => CharacterBrain.reply({ ...validOptions, card: { hair: 5 } }), TypeError);
    await assert.rejects(() => CharacterBrain.reply({ ...validOptions, playerName: 5 }), TypeError);
    await assert.rejects(() => CharacterBrain.reply({ ...validOptions, storyState: 5 }), TypeError);
    await assert.rejects(() => CharacterBrain.reply({ ...validOptions, direction: [] }), TypeError);
    await assert.rejects(
      () => CharacterBrain.reply({
        ...validOptions,
        direction: { reacting: '', beatGoal: '' },
      }),
      RangeError,
    );
    await assert.rejects(() => CharacterBrain.reply({ ...validOptions, model: '' }), RangeError);
    await assert.rejects(() => CharacterBrain.reply({ ...validOptions, replyReserve: 0 }), RangeError);
    await assert.rejects(() => CharacterBrain.reply({ ...validOptions, replyReserve: 1.5 }), RangeError);
    await assert.rejects(() => CharacterBrain.reply({ ...validOptions, client: {} }), TypeError);
    await assert.rejects(() => CharacterBrain.reply({ ...validOptions, signal: {} }), TypeError);
    await assert.rejects(() => CharacterBrain.reply({ ...validOptions, onDelta: 'nope' }), TypeError);
  });
});

describe('Character lorebook in the reply request', () => {
  const MODEL_MAIN = 'openai/gpt-4.1';
  const MODEL_OVERRIDE = 'openai/gpt-lore-override';
  const CAMPAIGN_ID = 'camp-lore';
  const CHARACTER_NAME = 'Lize';
  const LINE_SEPARATOR = CharacterBrain.Settings.LineSeparator;
  const SECTION_BREAK = CharacterBrain.Settings.SectionSeparator;
  const LORE_TAG = CharacterBrain.Settings.Tag.Lorebook;
  const LORE_RULE = CharacterBrain.Settings.LorebookRule;
  const TAGS = CharacterBrain.Settings.Tag;
  const SHAPE_RULE_LINE = 'Start directly with <thoughts>. Keep <thoughts> brief (1–2 punchy sentences of raw private intent, never a summary of your reply). Write nothing before <thoughts> or after </next>. Answer in exactly this shape:';
  const ENTRIES_ERROR = CharacterBrain.Settings.EntriesNotArrayMessage;
  const TYPE_ERROR_NAME = 'TypeError';
  const NO_NARRATION = TurnEngine.Settings.EmptyText;
  const ZERO_BOXES_MESSAGE = TurnEngine.Settings.ZeroBoxesMessage;
  const ZERO_BOXES_SEPARATOR = TurnEngine.Settings.ZeroBoxesSeparator;
  const REASON_SEPARATOR = TurnEngine.Settings.ReasonSeparator;
  const FAILED_INFIX = TurnEngine.Settings.FailedInfix;
  const EMPTY_REPLY_SUFFIX = TurnEngine.Settings.EmptyReplySuffix;
  const NARRATOR_FAILED_PREFIX = TurnEngine.Settings.NarratorFailedPrefix;
  const TAG_OPEN = '<';
  const TAG_CLOSE = '>';
  const LORE_OPEN = '<lorebook>';
  const LORE_END = '</lorebook>';
  const LORE_RULE_TEXT = 'Your lorebook is what you have come to feel, believe and want. Let it colour what you say and do; do not recite it.';
  const ABORT_EVENT = 'abort';
  const PLAYER_ENTRY_SQL = `INSERT INTO card_entries (id, campaign_id, character_id, kind, text, author, state, position, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`;
  const PLAYER_ENTRY_POSITION = 1;
  const TEXT_NARRATOR_FAILED = 'Narrator failed: HTTP 401: provider down';
  const TEXT_NARRATOR_EMPTY = 'Narrator returned an empty narration.';
  const TEXT_RESPONDER_FAILED = 'Viola failed: HTTP 401: provider down';
  const TEXT_RESPONDER_EMPTY = 'Collette returned an empty reply.';
  const TEXT_ZERO_BOXES_ALL = `Turn produced zero non-empty boxes. ${TEXT_NARRATOR_FAILED} | ${TEXT_RESPONDER_FAILED} | ${TEXT_RESPONDER_EMPTY}`;
  const PERSONALITY_TEXT = 'Sharp-eyed quartermaster.';
  const SPEECH_EXAMPLE = '"Count the coin."';
  const NOT_ARRAY_TEXT = 'text';
  const TEMP_DIR_PREFIX = 'worlds-engine-lore-player-';
  const TEMP_DB_NAME = 'lore-player.sqlite';
  const PROVIDER_DOWN_TEXT = 'provider down';
  const BULK_PREFIX = 'LORE_BULK_';
  const BULK_WORDS = 'word '.repeat(80);
  const PLAYER_TEXT = 'Hello.';
  const BEAT_GOAL = 'Respond.';
  const PREMISE_TEXT = 'A caravan.';
  const ABOUT_FROST = 'Frost';
  const ABOUT_VIOLA = 'Viola';
  const RELATION_PREFIX = 'Relationship with ';
  const INTRO_PREFIX = 'You are ';
  const WANT_PREFIX = 'Want: ';
  const BELIEF_PREFIX = 'Belief: ';
  const NARRATOR_DIRECTIVE = 'Rain at the window.';
  const NARRATION_TEXT = 'Rain taps the glass.';
  const ABORT_REASON = 'cancelled';
  const OVERFLOW_HEADROOM_TOKENS = 10;
  const UTC_DATE_LENGTH = 10;
  const PROVIDER_FAILURE_STATUS = 401;
  const PROVIDER_FAILURE_TEXT = 'Mind provider failure';
  const PLAYER_ENTRY_ID = 'entry-player-direct';
  const REPLY = Object.freeze({
    Lize: '*Lize nods.*',
    Viola: '*Viola waits.*',
    Collette: '*Collette waves.*',
    Handoff: '*Lize turns.*',
    Empty: '',
    Plain: 'Fine.',
  });
  const LORE_TEXT = Object.freeze({
    Status: 'LORE_STATUS_ALPHA',
    Want: 'LORE_WANT_ALPHA',
    WantLater: 'LORE_WANT_BRAVO',
    Belief: 'LORE_BELIEF_ALPHA',
    Like: 'LORE_LIKE_ALPHA',
    Dislike: 'LORE_DISLIKE_ALPHA',
    SexualPreference: 'LORE_PREFERENCE_ALPHA',
    Trait: 'LORE_TRAIT_ALPHA',
    Habit: 'LORE_HABIT_ALPHA',
    Ability: 'LORE_ABILITY_ALPHA',
    Other: 'LORE_OTHER_ALPHA',
    RelationFrost: 'LORE_RELATION_FROST',
    RelationViola: 'LORE_RELATION_VIOLA',
    Direction: 'LORE_DIRECTION_SECRET',
    Replaced: 'LORE_REPLACED_OLD',
    Edited: 'LORE_EDITED_NEW',
    Retired: 'LORE_RETIRED_GONE',
    Viola: 'LORE_VIOLA_ONLY',
    Collette: 'LORE_COLLETTE_ONLY',
    Revised: 'LORE_REVISED_LATER',
    Fresh: 'LORE_FRESH_LATER',
    Archived: 'LORE_ARCHIVED_ONLY',
    Player: 'LORE_PLAYER_ONLY',
  });
  const FULL_SPECS = Object.freeze([
    { kind: EntryKind.Other, text: LORE_TEXT.Other },
    { kind: EntryKind.Ability, text: LORE_TEXT.Ability },
    { kind: EntryKind.Want, text: LORE_TEXT.Want },
    { kind: EntryKind.Direction, text: LORE_TEXT.Direction },
    { kind: EntryKind.Habit, text: LORE_TEXT.Habit },
    { kind: EntryKind.Relationship, about: ABOUT_FROST, text: LORE_TEXT.RelationFrost },
    { kind: EntryKind.Trait, text: LORE_TEXT.Trait },
    { kind: EntryKind.SexualPreference, text: LORE_TEXT.SexualPreference },
    { kind: EntryKind.Dislike, text: LORE_TEXT.Dislike },
    { kind: EntryKind.Want, text: LORE_TEXT.WantLater },
    { kind: EntryKind.Like, text: LORE_TEXT.Like },
    { kind: EntryKind.Belief, text: LORE_TEXT.Belief },
    { kind: EntryKind.Relationship, about: ABOUT_VIOLA, text: LORE_TEXT.RelationViola },
    { kind: EntryKind.Status, text: LORE_TEXT.Status },
  ]);
  const FULL_LINES = Object.freeze([
    `Status: ${LORE_TEXT.Status}`,
    `${RELATION_PREFIX}${ABOUT_FROST}: ${LORE_TEXT.RelationFrost}`,
    `${RELATION_PREFIX}${ABOUT_VIOLA}: ${LORE_TEXT.RelationViola}`,
    `${WANT_PREFIX}${LORE_TEXT.Want}`,
    `${WANT_PREFIX}${LORE_TEXT.WantLater}`,
    `${BELIEF_PREFIX}${LORE_TEXT.Belief}`,
    `Like: ${LORE_TEXT.Like}`,
    `Dislike: ${LORE_TEXT.Dislike}`,
    `Sexual preference: ${LORE_TEXT.SexualPreference}`,
    `Trait: ${LORE_TEXT.Trait}`,
    `Habit: ${LORE_TEXT.Habit}`,
    `Ability: ${LORE_TEXT.Ability}`,
    `Other: ${LORE_TEXT.Other}`,
  ]);
  const BULK_SPECS = Object.freeze([
    EntryKind.Want,
    EntryKind.Belief,
    EntryKind.Like,
    EntryKind.Dislike,
    EntryKind.Trait,
    EntryKind.Habit,
    EntryKind.Ability,
    EntryKind.Other,
  ].map((kind) => Object.freeze({ kind, text: `${BULK_PREFIX}${kind} ${BULK_WORDS}` })));
  const CURRENT_FULL_TEXTS = Object.freeze(FULL_SPECS
    .filter((spec) => spec.kind !== EntryKind.Direction)
    .map((spec) => spec.text));
  const DIRECTOR_WANT_TEXTS = Object.freeze([LORE_TEXT.Want, LORE_TEXT.WantLater, LORE_TEXT.Viola, LORE_TEXT.Collette]);

  /**
   * @param {{store: SqliteStore, campaign: object}} world
   * @param {object} character
   * @param {ReadonlyArray<{kind: string, about?: string, text: string}>} specs
   * @returns {object[]}
   * @throws {Error}
   */
  function seedEntries(world, character, specs) {
    return specs.map((spec) => world.store.createCardEntry(world.campaign.id, character.id, spec));
  }

  /**
   * @param {{store: SqliteStore, campaign: object}} world
   * @param {object} character
   * @returns {ReadonlyArray<object>}
   * @throws {Error}
   */
  function currentEntries(world, character) {
    return world.store.loadCurrentCardEntries(world.campaign.id, [character.id]).get(character.id);
  }

  /**
   * @param {{entries?: ReadonlyArray<object> | null, card?: CharacterCard | Record<string, unknown>, campaign?: object}} [options]
   * @returns {readonly [Readonly<{role: string, content: string}>, Readonly<{role: string, content: string}>]}
   * @throws {TypeError | RangeError}
   */
  function buildLoreMessages({ entries, card = CharacterCard.empty(), campaign = { id: CAMPAIGN_ID } } = {}) {
    return CharacterBrain.buildMessages({
      campaign,
      character: { name: CHARACTER_NAME },
      card,
      entries,
      direction: {
        reacting: Director.Settings.ReactingPlayer,
        beatGoal: BEAT_GOAL,
      },
    });
  }

  /**
   * @param {string} systemText
   * @returns {Array<string | null>}
   */
  function sectionTags(systemText) {
    return systemText.split(SECTION_BREAK).map((section) => {
      return section.startsWith(TAG_OPEN) ? section.slice(1, section.indexOf(TAG_CLOSE)) : null;
    });
  }

  /**
   * @param {string} systemText
   * @returns {string[]}
   */
  function rulesLines(systemText) {
    const rulesBlock = systemText.split(SECTION_BREAK).find((section) => section.startsWith(`${TAG_OPEN}${TAGS.Rules}${TAG_CLOSE}`));
    return rulesBlock.split(LINE_SEPARATOR).slice(1, -1);
  }

  /**
   * @param {{payload: {messages: ReadonlyArray<{content: string}>}}} callRecord
   * @returns {string}
   */
  function promptText(callRecord) {
    return callRecord.payload.messages.map((message) => message.content).join(LINE_SEPARATOR);
  }

  /**
   * @param {{models?: Record<string, string>}} [options]
   * @returns {{store: SqliteStore, campaign: object, frost: object, lize: object, viola: object, collette: object, mirra: object, kira: object, maya: object}}
   * @throws {Error}
   */
  function openLoreWorld({ models = {} } = {}) {
    const world = createWorldFixture({ pedantEnabled: false, models });
    world.store.updateCampaign(world.campaign.id, {
      sceneState: {
        ...world.campaign.sceneState,
        presentIds: [world.frost.id, world.lize.id, world.viola.id, world.collette.id],
      },
    });
    return world;
  }

  /**
   * @param {{frost: object, lize: object, viola: object, collette: object}} world
   * @param {ReadonlyArray<object>} responders
   * @param {{narratorDirective?: string, pacing?: string}} [options]
   * @returns {string}
   */
  function buildLorePlan(world, responders, { narratorDirective = NO_NARRATION, pacing = Director.Settings.Pacing.GroupBanter } = {}) {
    return buildTaggedDirectorPlan({
      presentSlugs: [world.frost.slug, world.lize.slug, world.viola.slug, world.collette.slug],
      pacing,
      responders: responders.map((responder) => ({
        slug: responder.slug,
        beatGoal: BEAT_GOAL,
      })),
      narratorDirective,
    });
  }

  /**
   * @param {{store: SqliteStore}} world
   * @param {ReadonlyArray<object>} handlers
   * @param {Record<string, number | null>} [contextLengths]
   * @returns {{engine: TurnEngine, calls: Array<{payload: object}>}}
   * @throws {Error}
   */
  function openLoreEngine(world, handlers, contextLengths = {}) {
    const { client, calls } = createScriptedClient(handlers, { store: world.store });
    const engine = new TurnEngine({
      store: world.store,
      client,
      scribeService: new ScribeService({ store: world.store }),
      modelCatalog: createContextCatalog(contextLengths),
    });
    return { engine, calls };
  }

  it('lists one entry of every kind in request order, oldest first inside a kind, and leaves Direction out', () => {
    const world = createWorldFixture();
    try {
      seedEntries(world, world.lize, FULL_SPECS);
      const messages = buildLoreMessages({ entries: currentEntries(world, world.lize) });
      const systemText = messages[0].content;
      assert.equal(
        systemText.includes(`${LORE_OPEN}${LINE_SEPARATOR}${FULL_LINES.join(LINE_SEPARATOR)}${LINE_SEPARATOR}${LORE_END}`),
        true,
      );
      assert.equal(systemText.split(LORE_OPEN).length, 2);
      assert.equal(rulesLines(systemText).includes(LORE_RULE_TEXT), true);
      assert.equal(messages[1].content.includes(LORE_TEXT.Status), false);
      for (const message of messages) {
        assert.equal(message.content.includes(LORE_TEXT.Direction), false);
      }
    } finally {
      world.store.close();
    }
  });

  it('puts the section after identity, or after campaign, or first when the card and campaign give nothing', () => {
    const world = createWorldFixture();
    try {
      seedEntries(world, world.lize, FULL_SPECS);
      const entries = currentEntries(world, world.lize);
      const filledCard = CharacterCard.fromObject({
        personalitySummary: PERSONALITY_TEXT,
        speechExamples: [SPEECH_EXAMPLE],
      });
      assert.deepEqual(
        sectionTags(buildLoreMessages({ entries, card: filledCard, campaign: { id: CAMPAIGN_ID, premise: PREMISE_TEXT } })[0].content),
        [null, TAGS.Campaign, TAGS.Identity, LORE_TAG, TAGS.Rules],
      );
      assert.deepEqual(
        sectionTags(buildLoreMessages({ entries, campaign: { id: CAMPAIGN_ID, premise: PREMISE_TEXT } })[0].content),
        [null, TAGS.Campaign, LORE_TAG, TAGS.Rules],
      );
      assert.deepEqual(
        sectionTags(buildLoreMessages({ entries })[0].content),
        [null, LORE_TAG, TAGS.Rules],
      );
    } finally {
      world.store.close();
    }
  });

  it('adds the rule line once, right before the answer shape, and only with a section', () => {
    const world = createWorldFixture();
    try {
      seedEntries(world, world.lize, FULL_SPECS);
      const withLines = rulesLines(buildLoreMessages({ entries: currentEntries(world, world.lize) })[0].content);
      const shapeIndex = withLines.indexOf(SHAPE_RULE_LINE);
      assert.equal(withLines[shapeIndex - 1], LORE_RULE);
      assert.equal(withLines.filter((line) => line === LORE_RULE).length, 1);

      const plainLines = rulesLines(buildLoreMessages()[0].content);
      assert.equal(plainLines.includes(LORE_RULE), false);
      assert.deepEqual(withLines.filter((line) => line !== LORE_RULE), plainLines);
    } finally {
      world.store.close();
    }
  });

  it('builds the same two messages without entries, with an empty list, and with only Direction, replaced or retired entries', () => {
    const world = createWorldFixture();
    try {
      const plain = buildLoreMessages();
      assert.equal(plain[0].content.includes(LORE_TAG), false);
      assert.equal(plain[0].content.includes(LORE_RULE), false);
      assert.deepEqual(buildLoreMessages({ entries: [] }), plain);

      world.store.createCardEntry(world.campaign.id, world.lize.id, { kind: EntryKind.Direction, text: LORE_TEXT.Direction });
      assert.deepEqual(buildLoreMessages({ entries: currentEntries(world, world.lize) }), plain);

      const replaced = world.store.createCardEntry(world.campaign.id, world.lize.id, { kind: EntryKind.Like, text: LORE_TEXT.Replaced });
      const edited = world.store.editCardEntry(world.campaign.id, world.lize.id, replaced.id, { text: LORE_TEXT.Edited });
      world.store.retireCardEntry(world.campaign.id, world.lize.id, edited.id);
      const retired = world.store.createCardEntry(world.campaign.id, world.lize.id, { kind: EntryKind.Want, text: LORE_TEXT.Retired });
      world.store.retireCardEntry(world.campaign.id, world.lize.id, retired.id);
      const remaining = currentEntries(world, world.lize);
      assert.equal(remaining.length, 1);
      assert.deepEqual(buildLoreMessages({ entries: remaining }), plain);
    } finally {
      world.store.close();
    }
  });

  it('rejects entries that are not an array in buildMessages and reply, and passes entries from reply to the request', async () => {
    const world = createWorldFixture();
    try {
      seedEntries(world, world.lize, FULL_SPECS);
      const entries = currentEntries(world, world.lize);
      const streamedMessages = [];
      const fakeClient = {
        /**
         * @param {{messages: ReadonlyArray<object>}} requestOptions
         * @returns {Promise<{text: string, truncated: boolean, spendId: null}>}
         * @throws {Error}
         */
        async stream(requestOptions) {
          streamedMessages.push(requestOptions.messages);
          return { text: buildBrainStreamEntry({ reply: REPLY.Plain }).text, truncated: false, spendId: null };
        },
      };
      const replyOptions = {
        campaign: { id: CAMPAIGN_ID },
        character: { name: CHARACTER_NAME },
        card: CharacterCard.empty(),
        direction: {
          reacting: Director.Settings.ReactingPlayer,
          beatGoal: BEAT_GOAL,
        },
        model: MODEL_MAIN,
        replyReserve: DEFAULT_REPLY_RESERVE,
        client: fakeClient,
      };
      for (const badEntries of [null, NOT_ARRAY_TEXT, {}, 5]) {
        assert.throws(() => buildLoreMessages({ entries: badEntries }), { name: TYPE_ERROR_NAME, message: ENTRIES_ERROR });
        await assert.rejects(
          () => CharacterBrain.reply({ ...replyOptions, entries: badEntries }),
          { name: TYPE_ERROR_NAME, message: ENTRIES_ERROR },
        );
      }
      assert.equal(streamedMessages.length, 0);

      await CharacterBrain.reply({ ...replyOptions, entries });
      assert.deepEqual(streamedMessages, [buildLoreMessages({ entries })]);
      await CharacterBrain.reply(replyOptions);
      assert.deepEqual(streamedMessages[1], buildLoreMessages());
    } finally {
      world.store.close();
    }
  });

  it('shows each responder only her own current entries and keeps the rest out of every request of the turn', async () => {
    const world = openLoreWorld();
    try {
      seedEntries(world, world.lize, FULL_SPECS);
      const replaced = world.store.createCardEntry(world.campaign.id, world.lize.id, { kind: EntryKind.Habit, text: LORE_TEXT.Replaced });
      world.store.editCardEntry(world.campaign.id, world.lize.id, replaced.id, { text: LORE_TEXT.Edited });
      const retired = world.store.createCardEntry(world.campaign.id, world.lize.id, { kind: EntryKind.Dislike, text: LORE_TEXT.Retired });
      world.store.retireCardEntry(world.campaign.id, world.lize.id, retired.id);
      seedEntries(world, world.viola, [{ kind: EntryKind.Want, text: LORE_TEXT.Viola }]);
      seedEntries(world, world.collette, [{ kind: EntryKind.Want, text: LORE_TEXT.Collette }]);

      const { engine, calls } = openLoreEngine(world, [
        { text: buildLorePlan(world, [world.lize, world.viola], { narratorDirective: NARRATOR_DIRECTIVE }) },
        buildNarratorStreamEntry(NARRATION_TEXT),
        buildBrainStreamEntry({ reply: REPLY.Lize }),
        buildBrainStreamEntry({ reply: REPLY.Viola }),
      ]);
      const committed = await engine.runTurn({ campaignId: world.campaign.id, text: PLAYER_TEXT });
      assert.deepEqual(
        committed.assistantTurn.beats.map((beat) => beat.speakerName),
        [SpeakerType.label(SpeakerType.Narrator), world.lize.name, world.viola.name],
      );
      assert.equal(calls.length, 4);

      const [directorCall, narratorCall, lizeCall, violaCall] = calls;
      assert.equal(lizeCall.payload.messages[0].content.includes(`${INTRO_PREFIX}${world.lize.name}`), true);
      assert.equal(violaCall.payload.messages[0].content.includes(`${INTRO_PREFIX}${world.viola.name}`), true);
      for (const callRecord of calls) {
        for (const forbidden of [LORE_TEXT.Direction, LORE_TEXT.Replaced, LORE_TEXT.Retired]) {
          assert.equal(promptText(callRecord).includes(forbidden), false);
        }
      }
      for (const callRecord of [narratorCall, lizeCall, violaCall]) {
        assert.equal(promptText(callRecord).includes(LORE_TEXT.Collette), false);
      }
      for (const loreText of Object.values(LORE_TEXT)) {
        assert.equal(promptText(narratorCall).includes(loreText), false);
        assert.equal(promptText(directorCall).includes(loreText), DIRECTOR_WANT_TEXTS.includes(loreText));
      }
      const lizeSystem = lizeCall.payload.messages[0].content;
      for (const loreText of [...CURRENT_FULL_TEXTS, LORE_TEXT.Edited]) {
        assert.equal(lizeSystem.includes(loreText), true);
        assert.equal(lizeCall.payload.messages[1].content.includes(loreText), false);
        assert.equal(violaCall.payload.messages[0].content.includes(loreText), false);
      }
      assert.equal(promptText(lizeCall).includes(LORE_TEXT.Viola), false);
      assert.equal(violaCall.payload.messages[0].content.includes(`${WANT_PREFIX}${LORE_TEXT.Viola}`), true);
    } finally {
      world.store.close();
    }
  });

  it('sends the same requests for a turn with no entries and a turn with only Direction entries', async () => {
    const plainWorld = openLoreWorld();
    const directionWorld = openLoreWorld();
    try {
      /**
       * @param {{frost: object, lize: object, viola: object, collette: object}} world
       * @returns {Array<object>}
       */
      const scriptFor = (world) => [
        { text: buildLorePlan(world, [world.lize, world.viola], { narratorDirective: NARRATOR_DIRECTIVE }) },
        buildNarratorStreamEntry(NARRATION_TEXT),
        buildBrainStreamEntry({ reply: REPLY.Lize }),
        buildBrainStreamEntry({ reply: REPLY.Viola }),
      ];
      for (const character of [directionWorld.lize, directionWorld.viola]) {
        seedEntries(directionWorld, character, [{ kind: EntryKind.Direction, text: LORE_TEXT.Direction }]);
      }
      const plain = openLoreEngine(plainWorld, scriptFor(plainWorld));
      const withDirection = openLoreEngine(directionWorld, scriptFor(directionWorld));
      await plain.engine.runTurn({ campaignId: plainWorld.campaign.id, text: PLAYER_TEXT });
      await withDirection.engine.runTurn({ campaignId: directionWorld.campaign.id, text: PLAYER_TEXT });
      assert.equal(plain.calls.length, 4);
      assert.deepEqual(
        withDirection.calls.map((callRecord) => callRecord.payload),
        plain.calls.map((callRecord) => callRecord.payload),
      );
    } finally {
      plainWorld.store.close();
      directionWorld.store.close();
    }
  });

  it('loads entries once per turn for the non-player cast and picks up changes at the next turn and the regenerate', async () => {
    const world = openLoreWorld();
    try {
      const [wantEntry, retiredEntry] = seedEntries(world, world.lize, [
        { kind: EntryKind.Want, text: LORE_TEXT.Want },
        { kind: EntryKind.Like, text: LORE_TEXT.Retired },
      ]);
      const loadCalls = [];
      const originalLoad = world.store.loadCurrentCardEntries.bind(world.store);
      /**
       * @param {string} campaignId
       * @param {ReadonlyArray<string>} characterIds
       * @returns {Map<string, ReadonlyArray<object>>}
       * @throws {Error}
       */
      world.store.loadCurrentCardEntries = (campaignId, characterIds) => {
        loadCalls.push({ campaignId, characterIds });
        return originalLoad(campaignId, characterIds);
      };

      const { engine, calls } = openLoreEngine(world, [
        { text: buildLorePlan(world, [world.lize, world.viola]) },
        buildBrainStreamEntry({ reply: REPLY.Lize }),
        buildBrainStreamEntry({ reply: REPLY.Viola }),
        { text: buildLorePlan(world, [world.lize]) },
        buildBrainStreamEntry({ reply: REPLY.Lize }),
        { text: buildLorePlan(world, [world.lize]) },
        buildBrainStreamEntry({ reply: REPLY.Lize }),
      ]);
      await engine.runTurn({ campaignId: world.campaign.id, text: PLAYER_TEXT });
      assert.equal(loadCalls.length, 1);
      assert.equal(loadCalls[0].campaignId, world.campaign.id);
      assert.deepEqual(
        [...loadCalls[0].characterIds].sort(),
        [world.lize, world.viola, world.collette, world.mirra, world.kira, world.maya].map((character) => character.id).sort(),
      );
      assert.equal(calls[1].payload.messages[0].content.includes(`${WANT_PREFIX}${LORE_TEXT.Want}`), true);
      assert.equal(calls[1].payload.messages[0].content.includes(LORE_TEXT.Retired), true);

      world.store.editCardEntry(world.campaign.id, world.lize.id, wantEntry.id, { text: LORE_TEXT.Revised });
      world.store.retireCardEntry(world.campaign.id, world.lize.id, retiredEntry.id);
      seedEntries(world, world.lize, [{ kind: EntryKind.Belief, text: LORE_TEXT.Fresh }]);
      await engine.runTurn({ campaignId: world.campaign.id, text: PLAYER_TEXT });
      assert.equal(loadCalls.length, 2);
      const secondSystem = calls[4].payload.messages[0].content;
      assert.equal(secondSystem.includes(`${WANT_PREFIX}${LORE_TEXT.Revised}`), true);
      assert.equal(secondSystem.includes(`${BELIEF_PREFIX}${LORE_TEXT.Fresh}`), true);
      assert.equal(secondSystem.includes(LORE_TEXT.Want), false);
      assert.equal(secondSystem.includes(LORE_TEXT.Retired), false);

      const [currentWant] = currentEntries(world, world.lize).filter((entry) => entry.kind === EntryKind.Want);
      world.store.editCardEntry(world.campaign.id, world.lize.id, currentWant.id, { text: LORE_TEXT.Edited });
      const loadsBeforeRegenerate = loadCalls.length;
      await engine.regenerateLastTurn({ campaignId: world.campaign.id });
      assert.equal(loadCalls.length, loadsBeforeRegenerate + 1);
      const regeneratedSystem = calls[6].payload.messages[0].content;
      assert.equal(regeneratedSystem.includes(`${WANT_PREFIX}${LORE_TEXT.Edited}`), true);
      assert.equal(regeneratedSystem.includes(LORE_TEXT.Revised), false);
    } finally {
      world.store.close();
    }
  });

  it('gives a handoff responder her own entries and never the entries of the one who handed off', async () => {
    const world = openLoreWorld();
    try {
      seedEntries(world, world.lize, FULL_SPECS);
      seedEntries(world, world.viola, [{ kind: EntryKind.Want, text: LORE_TEXT.Viola }]);
      const { engine, calls } = openLoreEngine(world, [
        { text: buildLorePlan(world, [world.lize]) },
        buildBrainStreamEntry({ reply: REPLY.Handoff, next: world.viola.name }),
        buildBrainStreamEntry({ reply: REPLY.Viola }),
      ]);
      const committed = await engine.runTurn({ campaignId: world.campaign.id, text: PLAYER_TEXT });
      assert.deepEqual(committed.assistantTurn.beats.map((beat) => beat.speakerName), [world.lize.name, world.viola.name]);
      const violaSystem = calls[2].payload.messages[0].content;
      assert.equal(violaSystem.includes(`${INTRO_PREFIX}${world.viola.name}`), true);
      assert.equal(violaSystem.includes(`${WANT_PREFIX}${LORE_TEXT.Viola}`), true);
      for (const loreText of CURRENT_FULL_TEXTS) {
        assert.equal(violaSystem.includes(loreText), false);
      }
    } finally {
      world.store.close();
    }
  });

  it('drops her box with the existing warning when the lorebook makes the mandatory part too big, and the turn goes on', async () => {
    let contextLimit = 0;
    const pilotWorld = openLoreWorld();
    try {
      let measuredTokens = 0;
      const pilot = openLoreEngine(pilotWorld, [
        { text: buildLorePlan(pilotWorld, [pilotWorld.lize, pilotWorld.collette]) },
        /**
         * @param {{payload: {model: string, messages: ReadonlyArray<{content: string}>}}} callContext
         * @returns {Response}
         * @throws {Error}
         */
        ({ payload }) => {
          const pilotBudget = RequestBudget.create({
            contextLength: null,
            replyReserve: pilotWorld.store.getSettings().replyReserve,
            charsPerToken: RequestBudget.charsPerToken({ store: pilotWorld.store, model: payload.model }),
          });
          measuredTokens = payload.messages.reduce((total, message) => total + pilotBudget.estimate(message.content), 0);
          return new Response(buildSseStream(buildBrainStreamEntry({ reply: REPLY.Lize }).text), { status: 200, headers: SSE_HEADERS });
        },
        buildBrainStreamEntry({ reply: REPLY.Collette }),
      ]);
      await pilot.engine.runTurn({ campaignId: pilotWorld.campaign.id, text: PLAYER_TEXT });
      assert.equal(measuredTokens > 0, true);
      contextLimit = measuredTokens + pilotWorld.store.getSettings().replyReserve;
    } finally {
      pilotWorld.store.close();
    }
    const contextLengths = { [MODEL_MAIN]: contextLimit };
    const utcDay = new Date().toISOString().slice(0, UTC_DATE_LENGTH);

    const controlWorld = openLoreWorld();
    try {
      const control = openLoreEngine(controlWorld, [
        { text: buildLorePlan(controlWorld, [controlWorld.lize, controlWorld.collette]) },
        buildBrainStreamEntry({ reply: REPLY.Lize }),
        buildBrainStreamEntry({ reply: REPLY.Collette }),
      ], contextLengths);
      const controlEvents = [];
      const controlTurn = await control.engine.runTurn({
        campaignId: controlWorld.campaign.id,
        text: PLAYER_TEXT,
        emit: (eventItem) => {
          controlEvents.push(eventItem);
        },
      });
      assert.equal(controlEvents.some((item) => item.event === TurnEngine.Settings.Event.Warning), false);
      assert.deepEqual(controlTurn.assistantTurn.beats.map((beat) => beat.speakerName), [controlWorld.lize.name, controlWorld.collette.name]);
    } finally {
      controlWorld.store.close();
    }

    const bulkWorld = openLoreWorld();
    try {
      seedEntries(bulkWorld, bulkWorld.lize, BULK_SPECS);
      seedEntries(bulkWorld, bulkWorld.collette, [{ kind: EntryKind.Want, text: LORE_TEXT.Collette }]);
      const spendBefore = bulkWorld.store.getDailySpend(utcDay).callCount;
      const bulk = openLoreEngine(bulkWorld, [
        { text: buildLorePlan(bulkWorld, [bulkWorld.lize, bulkWorld.collette]) },
        buildBrainStreamEntry({ reply: REPLY.Collette }),
      ], contextLengths);
      const events = [];
      const committed = await bulk.engine.runTurn({
        campaignId: bulkWorld.campaign.id,
        text: PLAYER_TEXT,
        emit: (eventItem) => {
          events.push(eventItem);
        },
      });
      const warnings = events.filter((item) => item.event === TurnEngine.Settings.Event.Warning);
      assert.equal(warnings.length, 1);
      assert.equal(warnings[0].data.stage, SpendStage.Mind);
      assert.equal(
        warnings[0].data.message,
        `${bulkWorld.lize.name}${FAILED_INFIX}${OVERFLOW_LEAD}${bulkWorld.lize.name}${OVERFLOW_MIDDLE}${MODEL_MAIN}${OVERFLOW_END}`,
      );
      assert.equal(bulk.calls.length, 2);
      assert.equal(bulk.calls[1].payload.messages[0].content.includes(`${INTRO_PREFIX}${bulkWorld.collette.name}`), true);
      assert.equal(bulkWorld.store.getDailySpend(utcDay).callCount, spendBefore + 2);
      assert.deepEqual(committed.assistantTurn.beats.map((beat) => beat.speakerName), [bulkWorld.collette.name]);
      assert.equal(bulkWorld.store.listTurns(bulkWorld.campaign.id).total, 2);
      const [bulkDirectorCall, ...bulkReplyCalls] = bulk.calls;
      assert.equal(promptText(bulkDirectorCall).includes(`${BULK_PREFIX}${EntryKind.Want}`), true);
      for (const bulkSpec of BULK_SPECS.filter((spec) => spec.kind !== EntryKind.Want)) {
        assert.equal(promptText(bulkDirectorCall).includes(`${BULK_PREFIX}${bulkSpec.kind}`), false);
      }
      for (const callRecord of bulkReplyCalls) {
        assert.equal(promptText(callRecord).includes(BULK_PREFIX), false);
      }
    } finally {
      bulkWorld.store.close();
    }
  });

  it('budgets a character on her model override and drops only her box, while a recurring character keeps her entries', async () => {
    const world = openLoreWorld({ models: { composer: MODEL_MAIN } });
    try {
      world.store.updateCharacter(world.campaign.id, world.viola.id, { modelOverride: MODEL_OVERRIDE });
      seedEntries(world, world.viola, [{ kind: EntryKind.Want, text: LORE_TEXT.Viola }]);
      seedEntries(world, world.collette, [{ kind: EntryKind.Want, text: LORE_TEXT.Collette }]);
      const { engine, calls } = openLoreEngine(
        world,
        [
          { text: buildLorePlan(world, [world.viola, world.collette]) },
          buildBrainStreamEntry({ reply: REPLY.Collette }),
        ],
        { [MODEL_OVERRIDE]: world.store.getSettings().replyReserve + OVERFLOW_HEADROOM_TOKENS },
      );
      const events = [];
      const committed = await engine.runTurn({
        campaignId: world.campaign.id,
        text: PLAYER_TEXT,
        emit: (eventItem) => {
          events.push(eventItem);
        },
      });
      const warnings = events.filter((item) => item.event === TurnEngine.Settings.Event.Warning);
      assert.equal(warnings.length, 1);
      assert.equal(warnings[0].data.message.includes(MODEL_OVERRIDE), true);
      assert.deepEqual(committed.assistantTurn.beats.map((beat) => beat.speakerName), [world.collette.name]);
      assert.equal(calls.length, 2);
      assert.equal(calls[1].payload.messages[0].content.includes(`${WANT_PREFIX}${LORE_TEXT.Collette}`), true);
      const [overrideDirectorCall, ...overrideReplyCalls] = calls;
      assert.equal(promptText(overrideDirectorCall).includes(LORE_TEXT.Viola), true);
      assert.equal(overrideReplyCalls.some((callRecord) => promptText(callRecord).includes(LORE_TEXT.Viola)), false);
    } finally {
      world.store.close();
    }
  });

  it('still aborts the turn when the signal fires during a responder who has entries', async () => {
    const world = openLoreWorld();
    try {
      seedEntries(world, world.lize, FULL_SPECS);
      const abortController = new AbortController();
      const { engine } = openLoreEngine(world, [
        { text: buildLorePlan(world, [world.lize, world.viola]) },
        ({ init }) => new Promise((resolve, reject) => {
          init.signal.addEventListener(ABORT_EVENT, () => {
            reject(new AbortError(AbortError.Settings.TurnMessage));
          }, { once: true });
          abortController.abort(ABORT_REASON);
        }),
      ]);
      await assert.rejects(
        () => engine.runTurn({ campaignId: world.campaign.id, text: PLAYER_TEXT, signal: abortController.signal }),
        (error) => error.name === AbortError.Settings.Name,
      );
      assert.equal(world.store.listTurns(world.campaign.id).total, 0);
    } finally {
      world.store.close();
    }
  });

  it('ends the turn with the abort error, not a warning, when the signal fires while the overflowing responder is assembled', async () => {
    const world = openLoreWorld();
    try {
      seedEntries(world, world.lize, BULK_SPECS);
      const abortController = new AbortController();
      const { engine, calls } = openLoreEngine(
        world,
        [{ text: buildLorePlan(world, [world.lize]) }],
        { [MODEL_MAIN]: world.store.getSettings().replyReserve + OVERFLOW_HEADROOM_TOKENS },
      );
      const events = [];
      await assert.rejects(
        () => engine.runTurn({
          campaignId: world.campaign.id,
          text: PLAYER_TEXT,
          signal: abortController.signal,
          emit: (eventItem) => {
            events.push(eventItem);
            if (eventItem.event === TurnEngine.Settings.Event.Phase && eventItem.data.phase === TurnEngine.Settings.Phase.Replying) {
              abortController.abort(ABORT_REASON);
            }
          },
        }),
        (error) => error.name === AbortError.Settings.Name,
      );
      assert.equal(events.some((item) => item.event === TurnEngine.Settings.Event.Warning), false);
      assert.equal(calls.length, 1);
      assert.equal(world.store.listTurns(world.campaign.id).total, 0);
    } finally {
      world.store.close();
    }
  });

  it('carries the dropped responder reason in the zero-box error when her mandatory part cannot fit', async () => {
    const world = openLoreWorld();
    try {
      seedEntries(world, world.lize, BULK_SPECS);
      const { engine } = openLoreEngine(
        world,
        [{ text: buildLorePlan(world, [world.lize]) }],
        { [MODEL_MAIN]: world.store.getSettings().replyReserve + OVERFLOW_HEADROOM_TOKENS },
      );
      const events = [];
      await assert.rejects(
        () => engine.runTurn({
          campaignId: world.campaign.id,
          text: PLAYER_TEXT,
          emit: (eventItem) => {
            events.push(eventItem);
          },
        }),
        {
          message: [
            ZERO_BOXES_MESSAGE,
            `${world.lize.name}${FAILED_INFIX}${OVERFLOW_LEAD}${world.lize.name}${OVERFLOW_MIDDLE}${MODEL_MAIN}${OVERFLOW_END}`,
          ].join(ZERO_BOXES_SEPARATOR),
        },
      );
      assert.equal(events.filter((item) => item.event === TurnEngine.Settings.Event.Warning).length, 1);
      assert.equal(world.store.listTurns(world.campaign.id).total, 0);
    } finally {
      world.store.close();
    }
  });

  it('carries the reason in the zero-box error when the only responder reply call fails', async () => {
    const world = openLoreWorld();
    try {
      const { engine } = openLoreEngine(world, [
        { text: buildLorePlan(world, [world.lize]) },
        { type: CLIENT_ERROR_ENTRY, status: PROVIDER_FAILURE_STATUS, message: PROVIDER_FAILURE_TEXT },
      ]);
      const events = [];
      await assert.rejects(
        () => engine.runTurn({
          campaignId: world.campaign.id,
          text: PLAYER_TEXT,
          emit: (eventItem) => {
            events.push(eventItem);
          },
        }),
        (error) => {
          const [warning] = events.filter((item) => item.event === TurnEngine.Settings.Event.Warning);
          return error.message === [ZERO_BOXES_MESSAGE, warning.data.message].join(ZERO_BOXES_SEPARATOR)
            && warning.data.message.startsWith(`${world.lize.name}${FAILED_INFIX}`)
            && warning.data.message.includes(PROVIDER_FAILURE_TEXT);
        },
      );
      assert.equal(world.store.listTurns(world.campaign.id).total, 0);
    } finally {
      world.store.close();
    }
  });

  it('lists every dropped responder reason in order in the zero-box error, failed and empty alike', async () => {
    const world = openLoreWorld();
    try {
      const { engine } = openLoreEngine(world, [
        { text: buildLorePlan(world, [world.lize, world.collette]) },
        { type: CLIENT_ERROR_ENTRY, status: PROVIDER_FAILURE_STATUS, message: PROVIDER_FAILURE_TEXT },
        buildBrainStreamEntry({ reply: REPLY.Empty }),
      ]);
      const events = [];
      await assert.rejects(
        () => engine.runTurn({
          campaignId: world.campaign.id,
          text: PLAYER_TEXT,
          emit: (eventItem) => {
            events.push(eventItem);
          },
        }),
        (error) => {
          const warnings = events
            .filter((item) => item.event === TurnEngine.Settings.Event.Warning)
            .map((item) => item.data.message);
          return warnings.length === 2
            && warnings[0].startsWith(`${world.lize.name}${FAILED_INFIX}`)
            && warnings[1] === `${world.collette.name}${EMPTY_REPLY_SUFFIX}`
            && error.message === `${ZERO_BOXES_MESSAGE}${ZERO_BOXES_SEPARATOR}${warnings.join(REASON_SEPARATOR)}`;
        },
      );
      assert.equal(world.store.listTurns(world.campaign.id).total, 0);
    } finally {
      world.store.close();
    }
  });

  it('keeps the plain zero-box sentence when nothing failed and no warning was raised', async () => {
    const world = openLoreWorld();
    try {
      const { engine } = openLoreEngine(world, [
        { text: buildLorePlan(world, []) },
      ]);
      await assert.rejects(
        () => engine.runTurn({ campaignId: world.campaign.id, text: PLAYER_TEXT }),
        { message: ZERO_BOXES_MESSAGE },
      );
      assert.equal(world.store.listTurns(world.campaign.id).total, 0);
    } finally {
      world.store.close();
    }
  });

  it('carries the empty-narration reason in the zero-box error of a Narrator-only turn', async () => {
    const world = openLoreWorld();
    try {
      const { engine } = openLoreEngine(world, [
        { text: buildLorePlan(world, [], { narratorDirective: NARRATOR_DIRECTIVE, pacing: Director.Settings.Pacing.NarratorOnly }) },
        buildNarratorStreamEntry(NO_NARRATION),
      ]);
      const events = [];
      await assert.rejects(
        () => engine.runTurn({
          campaignId: world.campaign.id,
          text: PLAYER_TEXT,
          emit: (eventItem) => {
            events.push(eventItem);
          },
        }),
        { message: `${ZERO_BOXES_MESSAGE}${ZERO_BOXES_SEPARATOR}${TurnEngine.Settings.NarratorEmptyText}` },
      );
      const warnings = events.filter((item) => item.event === TurnEngine.Settings.Event.Warning);
      assert.deepEqual(warnings.map((item) => item.data.message), [TEXT_NARRATOR_EMPTY]);
      assert.equal(world.store.listTurns(world.campaign.id).total, 0);
    } finally {
      world.store.close();
    }
  });

  it('pins the four warning texts and the complete zero-box error when the Narrator and both responders are dropped', async () => {
    const world = openLoreWorld();
    try {
      const { engine } = openLoreEngine(world, [
        { text: buildLorePlan(world, [world.viola, world.collette], { narratorDirective: NARRATOR_DIRECTIVE }) },
        { type: CLIENT_ERROR_ENTRY, status: PROVIDER_FAILURE_STATUS, message: PROVIDER_DOWN_TEXT },
        { type: CLIENT_ERROR_ENTRY, status: PROVIDER_FAILURE_STATUS, message: PROVIDER_DOWN_TEXT },
        buildBrainStreamEntry({ reply: REPLY.Empty }),
      ]);
      const events = [];
      await assert.rejects(
        () => engine.runTurn({
          campaignId: world.campaign.id,
          text: PLAYER_TEXT,
          emit: (eventItem) => {
            events.push(eventItem);
          },
        }),
        { message: TEXT_ZERO_BOXES_ALL },
      );
      const warnings = events.filter((item) => item.event === TurnEngine.Settings.Event.Warning);
      assert.deepEqual(
        warnings.map((item) => item.data.message),
        [TEXT_NARRATOR_FAILED, TEXT_RESPONDER_FAILED, TEXT_RESPONDER_EMPTY],
      );
      assert.equal(world.store.listTurns(world.campaign.id).total, 0);
    } finally {
      world.store.close();
    }
  });

  it('carries the Narrator failure reason in the zero-box error of a Narrator-only turn', async () => {
    const world = openLoreWorld();
    try {
      const { engine } = openLoreEngine(world, [
        { text: buildLorePlan(world, [], { narratorDirective: NARRATOR_DIRECTIVE, pacing: Director.Settings.Pacing.NarratorOnly }) },
        { type: CLIENT_ERROR_ENTRY, status: PROVIDER_FAILURE_STATUS, message: PROVIDER_FAILURE_TEXT },
      ]);
      const events = [];
      await assert.rejects(
        () => engine.runTurn({
          campaignId: world.campaign.id,
          text: PLAYER_TEXT,
          emit: (eventItem) => {
            events.push(eventItem);
          },
        }),
        (error) => {
          const warnings = events.filter((item) => item.event === TurnEngine.Settings.Event.Warning);
          return warnings.length === 1
            && warnings[0].data.stage === SpendStage.Composer
            && warnings[0].data.message.startsWith(NARRATOR_FAILED_PREFIX)
            && warnings[0].data.message.includes(PROVIDER_FAILURE_TEXT)
            && error.message === `${ZERO_BOXES_MESSAGE}${ZERO_BOXES_SEPARATOR}${warnings[0].data.message}`;
        },
      );
      assert.equal(world.store.listTurns(world.campaign.id).total, 0);
    } finally {
      world.store.close();
    }
  });

  it('ends the turn as an abort, not as the zero-box error, when the signal fires while the last dropped warning is emitted', async () => {
    const world = openLoreWorld();
    try {
      const abortController = new AbortController();
      const { engine } = openLoreEngine(world, [
        { text: buildLorePlan(world, [world.lize]) },
        { type: CLIENT_ERROR_ENTRY, status: PROVIDER_FAILURE_STATUS, message: PROVIDER_FAILURE_TEXT },
      ]);
      await assert.rejects(
        () => engine.runTurn({
          campaignId: world.campaign.id,
          text: PLAYER_TEXT,
          signal: abortController.signal,
          emit: (eventItem) => {
            if (eventItem.event === TurnEngine.Settings.Event.Warning) {
              abortController.abort(ABORT_REASON);
            }
          },
        }),
        (error) => error.name === AbortError.Settings.Name && !error.message.includes(ZERO_BOXES_MESSAGE),
      );
      assert.equal(world.store.listTurns(world.campaign.id).total, 0);
    } finally {
      world.store.close();
    }
  });

  it('separates two reasons with the reason separator even when the first has no full stop', async () => {
    const world = openLoreWorld();
    try {
      const { engine } = openLoreEngine(world, [
        { text: buildLorePlan(world, [world.viola, world.collette]) },
        { type: CLIENT_ERROR_ENTRY, status: PROVIDER_FAILURE_STATUS, message: PROVIDER_DOWN_TEXT },
        buildBrainStreamEntry({ reply: REPLY.Empty }),
      ]);
      await assert.rejects(
        () => engine.runTurn({ campaignId: world.campaign.id, text: PLAYER_TEXT }),
        (error) => error.message.includes(`${PROVIDER_DOWN_TEXT}${REASON_SEPARATOR}${world.collette.name}${EMPTY_REPLY_SUFFIX}`),
      );
    } finally {
      world.store.close();
    }
  });

  it('does not load an archived character and never sends her entry text', async () => {
    const world = openLoreWorld();
    try {
      seedEntries(world, world.mirra, [{ kind: EntryKind.Want, text: LORE_TEXT.Archived }]);
      world.store.updateCharacter(world.campaign.id, world.mirra.id, { archived: true });
      const loadedIds = [];
      const originalLoad = world.store.loadCurrentCardEntries.bind(world.store);
      /**
       * @param {string} campaignId
       * @param {ReadonlyArray<string>} characterIds
       * @returns {Map<string, ReadonlyArray<object>>}
       * @throws {Error}
       */
      world.store.loadCurrentCardEntries = (campaignId, characterIds) => {
        loadedIds.push(...characterIds);
        return originalLoad(campaignId, characterIds);
      };
      const { engine, calls } = openLoreEngine(world, [
        { text: buildLorePlan(world, [world.lize]) },
        buildBrainStreamEntry({ reply: REPLY.Lize }),
      ]);
      await engine.runTurn({ campaignId: world.campaign.id, text: PLAYER_TEXT });
      assert.equal(loadedIds.includes(world.mirra.id), false);
      assert.equal(loadedIds.includes(world.lize.id), true);
      assert.equal(calls.some((callRecord) => promptText(callRecord).includes(LORE_TEXT.Archived)), false);
    } finally {
      world.store.close();
    }
  });

  it('does not load the player and never sends text from rows written for her directly', async () => {
    let tempDir = null;
    let world = null;
    let rawDb = null;
    try {
      tempDir = fs.mkdtempSync(path.join(os.tmpdir(), TEMP_DIR_PREFIX));
      const dbPath = path.join(tempDir, TEMP_DB_NAME);
      world = createWorldFixture({ pedantEnabled: false, dbPath });
      world.store.updateCampaign(world.campaign.id, {
        sceneState: { ...world.campaign.sceneState, presentIds: [world.frost.id, world.lize.id, world.viola.id, world.collette.id] },
      });
      rawDb = new DatabaseSync(dbPath);
      const stamp = new Date().toISOString();
      rawDb.prepare(PLAYER_ENTRY_SQL).run(
        PLAYER_ENTRY_ID,
        world.campaign.id,
        world.frost.id,
        EntryKind.Want,
        LORE_TEXT.Player,
        EntryAuthor.Operator,
        EntryState.Current,
        PLAYER_ENTRY_POSITION,
        stamp,
        stamp,
      );
      const loadedIds = [];
      const originalLoad = world.store.loadCurrentCardEntries.bind(world.store);
      /**
       * @param {string} campaignId
       * @param {ReadonlyArray<string>} characterIds
       * @returns {Map<string, ReadonlyArray<object>>}
       * @throws {Error}
       */
      world.store.loadCurrentCardEntries = (campaignId, characterIds) => {
        loadedIds.push(...characterIds);
        return originalLoad(campaignId, characterIds);
      };
      const { engine, calls } = openLoreEngine(world, [
        { text: buildLorePlan(world, [world.lize]) },
        buildBrainStreamEntry({ reply: REPLY.Lize }),
      ]);
      await engine.runTurn({ campaignId: world.campaign.id, text: PLAYER_TEXT });
      assert.equal(loadedIds.includes(world.frost.id), false);
      assert.equal(calls.some((callRecord) => promptText(callRecord).includes(LORE_TEXT.Player)), false);
    } finally {
      try {
        if (rawDb !== null) {
          rawDb.close();
        }
        if (world !== null) {
          world.store.close();
        }
      } finally {
        if (tempDir !== null) {
          fs.rmSync(tempDir, { recursive: true, force: true });
        }
      }
    }
  });

  /**
   * @param {{frost: object, lize: object, viola: object, collette: object}} world
   * @returns {Array<object>}
   * @throws {Error}
   */
  function lizeOnlyScript(world) {
    return [
      { text: buildLorePlan(world, [world.lize]) },
      buildBrainStreamEntry({ reply: REPLY.Lize }),
    ];
  }

  /**
   * @param {{callRecord: {payload: {messages: ReadonlyArray<{content: string}>}}, header: string}} options
   * @returns {string | undefined}
   * @throws {Error}
   */
  function directorBlock({ callRecord, header }) {
    const [, userMessage] = callRecord.payload.messages;
    return userMessage.content.split(Director.Settings.SectionSeparator).find((section) => section.startsWith(header));
  }

  it('sends the wants of present characters, then remote ones, newest first, and never the archived one\'s', async () => {
    const world = openLoreWorld();
    try {
      const { Engine } = SCENE_WANTS_SUITE;
      seedEntries(world, world.collette, [
        { kind: EntryKind.Want, text: Engine.ColletteOld },
        { kind: EntryKind.Want, text: Engine.ColletteNew },
      ]);
      seedEntries(world, world.lize, [{ kind: EntryKind.Want, text: Engine.LizeWant }]);
      seedEntries(world, world.viola, [{ kind: EntryKind.Want, text: Engine.ViolaWant }]);
      seedEntries(world, world.mirra, [{ kind: EntryKind.Want, text: Engine.MirraWant }]);
      seedEntries(world, world.kira, [{ kind: EntryKind.Want, text: Engine.KiraWant }]);
      world.store.updateCampaign(world.campaign.id, {
        sceneState: {
          ...world.store.getCampaign(world.campaign.id).sceneState,
          remoteIds: [world.mirra.id, world.kira.id],
        },
      });
      world.store.updateCharacter(world.campaign.id, world.kira.id, { archived: true });
      const { engine, calls } = openLoreEngine(world, lizeOnlyScript(world));
      await engine.runTurn({ campaignId: world.campaign.id, text: PLAYER_TEXT });

      const [directorCall] = calls;
      const expectedLines = [
        sceneLineOf(world.collette.slug, Engine.ColletteNew),
        sceneLineOf(world.collette.slug, Engine.ColletteOld),
        sceneLineOf(world.lize.slug, Engine.LizeWant),
        sceneLineOf(world.viola.slug, Engine.ViolaWant),
        sceneLineOf(world.mirra.slug, Engine.MirraWant),
      ];
      const wantsBlock = directorBlock({ callRecord: directorCall, header: Director.Settings.WantsHeader });
      assert.equal(wantsBlock, `${Director.Settings.WantsHeader}${expectedLines.join(Director.Settings.LineSeparator)}`);
      assert.equal(wantsBlock.includes(sceneLineOf(world.frost.slug, SCENE_WANTS_SUITE.NoText)), false);
      assert.equal(promptText(directorCall).includes(Engine.KiraWant), false);
      assert.equal(directorBlock({ callRecord: directorCall, header: Director.Settings.PreferencesHeader }), undefined);
    } finally {
      world.store.close();
    }
  });

  it('sends the intimate preferences line under an explicit pin and no such block, no rule text without it', async () => {
    const pinnedWorld = openLoreWorld();
    const plainWorld = openLoreWorld();
    try {
      const { Engine } = SCENE_WANTS_SUITE;
      const { Label, ColonSeparator, PipeSeparator } = CharacterBrain.Settings;
      for (const world of [pinnedWorld, plainWorld]) {
        world.store.updateCharacter(world.campaign.id, world.collette.id, {
          card: {
            sexualityKinks: Engine.ColletteKinks,
            sexualityLikes: Engine.ColletteLikes,
            sexualityDislikes: Engine.ColletteDislikes,
          },
        });
        seedEntries(world, world.collette, [{ kind: EntryKind.SexualPreference, text: Engine.ColletteExplicit }]);
      }
      pinnedWorld.store.updateCampaign(pinnedWorld.campaign.id, {
        sceneState: {
          ...pinnedWorld.store.getCampaign(pinnedWorld.campaign.id).sceneState,
          pinnedStyle: SceneStyle.Explicit,
        },
      });
      const pinned = openLoreEngine(pinnedWorld, lizeOnlyScript(pinnedWorld));
      const plain = openLoreEngine(plainWorld, lizeOnlyScript(plainWorld));
      await pinned.engine.runTurn({ campaignId: pinnedWorld.campaign.id, text: PLAYER_TEXT });
      await plain.engine.runTurn({ campaignId: plainWorld.campaign.id, text: PLAYER_TEXT });

      const expectedText = [
        `${Label.Kinks}${ColonSeparator}${Engine.ColletteKinks}`,
        `${Label.Likes}${ColonSeparator}${Engine.ColletteLikes}`,
        `${Label.Dislikes}${ColonSeparator}${Engine.ColletteDislikes}`,
        Engine.ColletteExplicit,
      ].join(PipeSeparator);
      const [pinnedDirectorCall] = pinned.calls;
      const [pinnedSystemMessage] = pinnedDirectorCall.payload.messages;
      assert.equal(
        directorBlock({ callRecord: pinnedDirectorCall, header: Director.Settings.PreferencesHeader }),
        `${Director.Settings.PreferencesHeader}${sceneLineOf(pinnedWorld.collette.slug, expectedText)}`,
      );
      assert.equal(sceneRuleCount(pinnedSystemMessage.content), Director.Settings.SceneWantRules.length);

      const [plainDirectorCall] = plain.calls;
      const [plainSystemMessage] = plainDirectorCall.payload.messages;
      assert.equal(directorBlock({ callRecord: plainDirectorCall, header: Director.Settings.PreferencesHeader }), undefined);
      assert.equal(promptText(plainDirectorCall).includes(Engine.ColletteExplicit), false);
      assert.equal(sceneRuleCount(plainSystemMessage.content), SCENE_WANTS_SUITE.NoRules);
    } finally {
      pinnedWorld.store.close();
      plainWorld.store.close();
    }
  });

  it('sends a card saved with line breaks as one preference line', async () => {
    const world = openLoreWorld();
    try {
      const { Engine } = SCENE_WANTS_SUITE;
      const { First, Second, Third } = Engine.KinkParts;
      const { Label, ColonSeparator } = CharacterBrain.Settings;
      world.store.updateCharacter(world.campaign.id, world.collette.id, {
        card: {
          sexualityKinks: `${First}${Engine.LineBreak}${Second}${Engine.BlankLineBreak}${Third}`,
        },
      });
      world.store.updateCampaign(world.campaign.id, {
        sceneState: {
          ...world.store.getCampaign(world.campaign.id).sceneState,
          pinnedStyle: SceneStyle.Explicit,
        },
      });
      const { engine, calls } = openLoreEngine(world, lizeOnlyScript(world));
      await engine.runTurn({ campaignId: world.campaign.id, text: PLAYER_TEXT });

      const [directorCall] = calls;
      const [, userMessage] = directorCall.payload.messages;
      const preferenceSections = userMessage.content
        .split(Director.Settings.SectionSeparator)
        .filter((section) => section.startsWith(Director.Settings.PreferencesHeader));
      assert.equal(preferenceSections.length, SCENE_WANTS_SUITE.OneLine);
      const [preferenceSection] = preferenceSections;
      const expectedText = `${Label.Kinks}${ColonSeparator}${[First, Second, Third].join(Director.Settings.Space)}`;
      assert.equal(
        preferenceSection,
        `${Director.Settings.PreferencesHeader}${sceneLineOf(world.collette.slug, expectedText)}`,
      );
      assert.equal(preferenceSection.slice(Director.Settings.PreferencesHeader.length).includes(Engine.LineBreak), false);
    } finally {
      world.store.close();
    }
  });

  it('sends neither block nor rule text when present characters have no Want and no Sexual preference entries', async () => {
    const world = openLoreWorld();
    try {
      for (const character of [world.lize, world.viola, world.collette]) {
        seedEntries(world, character, buildSceneWantsOtherSpecs());
      }
      const { engine, calls } = openLoreEngine(world, lizeOnlyScript(world));
      await engine.runTurn({ campaignId: world.campaign.id, text: PLAYER_TEXT });

      const [directorCall] = calls;
      const [systemMessage, userMessage] = directorCall.payload.messages;
      assert.equal(userMessage.content.includes(Director.Settings.WantsHeader), false);
      assert.equal(userMessage.content.includes(Director.Settings.PreferencesHeader), false);
      assert.equal(promptText(directorCall).includes(SCENE_WANTS_SUITE.OtherPrefix), false);
      assert.equal(sceneRuleCount(systemMessage.content), SCENE_WANTS_SUITE.NoRules);
      assert.equal(
        hasNumberedRule(systemMessage.content, SCENE_WANTS_SUITE.PlayerAgencyNumberWithoutScene, SCENE_WANTS_SUITE.PlayerAgencyStart),
        true,
      );
    } finally {
      world.store.close();
    }
  });
});

describe('Narrator', () => {
  const TEST_MODEL = 'openai/gpt-4.1';
  const TEST_RESERVE = 3000;
  const CLIENT_ENTRY_STREAM = 'stream';
  const FINISH_REASON_LENGTH = 'length';
  const CATEGORY_ROLE = 'role';
  const CATEGORY_CONDITION = 'condition';
  const TAG_SETTINGS = Narrator.Settings.Tag;
  const HISTORY_USER_LINE = 'Frost: Good evening.';
  const HISTORY_MESSAGE_COUNT = 2;

  it('streams narration deltas, excludes hidden StorySlice facts, and places style above direction', async () => {
    const fixture = createWorldFixture();
    const { store, campaign, frost, lize } = fixture;
    try {
      const log = ScribeLogCore.create();
      let state = ScribeReplay.run(log, []);
      for (const participant of [frost, lize]) {
        ScribeLogCore.syncCharacterSubject(log, state, {
          subjectId: participant.scribeSubjectId,
          name: participant.name,
          aliases: participant.aliases,
        });
        state = ScribeReplay.run(log, []);
      }
      ScribeLogCore.rule(log, state, {
        type: ScribeLogCore.Ruling.AddFact,
        subject: lize.scribeSubjectId,
        category: CATEGORY_ROLE,
        target: null,
        text: 'quartermaster',
        hidden: false,
        cite: null,
        position: 0,
      });
      state = ScribeReplay.run(log, []);
      ScribeLogCore.rule(log, state, {
        type: ScribeLogCore.Ruling.AddFact,
        subject: lize.scribeSubjectId,
        category: CATEGORY_CONDITION,
        target: null,
        text: 'SECRET_DAGGER_HIDDEN',
        hidden: true,
        cite: null,
        position: 0,
      });
      state = ScribeReplay.run(log, []);

      const budget = RequestBudget.create({ contextLength: null, replyReserve: TEST_RESERVE, charsPerToken: 3 });
      const narratorSlice = StorySlice.build({
        state,
        viewer: { omniscient: true, subjectId: null },
        scene: {
          location: 'Oak Bedroom',
          day: 1,
          timeLabel: 'Evening',
          sceneType: SceneType.Private,
          situation: 'Rain hits the roof.',
        },
        presentSubjectIds: [frost.scribeSubjectId, lize.scribeSubjectId],
        budget,
      });

      const recordedSpends = [];
      const spyStore = {
        /**
         * @param {object} spendDto
         * @returns {object}
         * @throws {Error}
         */
        recordSpend(spendDto) {
          recordedSpends.push(spendDto);
          return store.recordSpend(spendDto);
        },
      };

      const { client, calls } = createScriptedClient([
        {
          type: CLIENT_ENTRY_STREAM,
          chunkSize: 4,
          text: `<${TAG_SETTINGS.Narration}>Rain ticks against the glass while a guard shifts outside.</${TAG_SETTINGS.Narration}>`,
          finishReason: FINISH_REASON_LENGTH,
        },
      ], { store: spyStore });

      const streamedDeltas = [];
      const result = await Narrator.narrate({
        campaign,
        storyState: narratorSlice.text,
        historyMessages: [{ role: TurnRole.User, content: HISTORY_USER_LINE }],
        thisTurn: 'Narrator: Wind pushes open the latch.',
        styleText: 'Keep the pace tense and sensory.',
        direction: 'Describe the weather and walk-on guard.',
        model: TEST_MODEL,
        replyReserve: TEST_RESERVE,
        client,
        onDelta: (deltaChunk) => {
          streamedDeltas.push(deltaChunk);
        },
      });

      assert.equal(Object.isFrozen(result), true);
      assert.equal(result.narration, 'Rain ticks against the glass while a guard shifts outside.');
      assert.equal(streamedDeltas.join(''), 'Rain ticks against the glass while a guard shifts outside.');
      assert.equal(result.truncated, true);
      assert.equal(typeof result.spendId, 'string');

      assert.equal(calls.length, 1);
      assert.equal(calls[0].payload.max_tokens, TEST_RESERVE);
      assert.equal(recordedSpends.length, 1);
      assert.equal(recordedSpends[0].stage, SpendStage.Composer);
      assert.equal(recordedSpends[0].campaignId, campaign.id);

      assert.equal(calls[0].payload.messages.length, HISTORY_MESSAGE_COUNT);
      const systemContent = calls[0].payload.messages[0].content;
      const userContent = calls[0].payload.messages[1].content;
      assert.equal(userContent.startsWith(`${HISTORY_USER_LINE}${Narrator.Settings.SectionSeparator}`), true);
      assert.equal(systemContent.includes(`<${TAG_SETTINGS.Campaign}>`), true);
      assert.equal(systemContent.includes(`<${TAG_SETTINGS.Rules}>`), true);
      assert.equal(systemContent.includes(`${SpeakerLabel.PlayerNarratorName}:`), true);

      assert.equal(systemContent.includes('quartermaster'), true);
      assert.equal(systemContent.includes('SECRET_DAGGER_HIDDEN'), false);
      assert.equal(
        systemContent.split(`${Narrator.Settings.LineSeparator}<${TAG_SETTINGS.StoryState}>${Narrator.Settings.LineSeparator}`).length,
        2,
      );
      assert.equal(userContent.includes(`<${TAG_SETTINGS.StoryState}>`), false);
      assert.equal(userContent.includes('Narrator: Wind pushes open the latch.'), true);

      const stageOpenPos = userContent.indexOf(Narrator.Settings.StageNoteOpen);
      const stylePos = userContent.indexOf('Keep the pace tense and sensory.');
      const intentPos = userContent.indexOf(`${Narrator.Settings.IntentPrefix}Describe the weather and walk-on guard.`);
      const stageClosePos = userContent.indexOf(Narrator.Settings.StageNoteClose);
      const thisTurnPos = userContent.indexOf('Narrator: Wind pushes open the latch.');
      assert.ok(stageOpenPos > 0 && stylePos > stageOpenPos && intentPos > stylePos && stageClosePos > intentPos && thisTurnPos > stageClosePos);
      assert.equal(
        userContent.slice(stageClosePos + Narrator.Settings.StageNoteClose.length, thisTurnPos),
        Narrator.Settings.SectionSeparator,
      );
      assert.equal(userContent.includes(`<${ToneBlock.Settings.BlockTag}>`), false);
    } finally {
      store.close();
    }
  });

  it('handles untagged narration, truncated narration, omitted style/campaign, abort, and bad args', async () => {
    const fixture = createWorldFixture();
    const { store } = fixture;
    try {
      const plainCampaign = store.createCampaign({
        title: 'Plain Campaign',
        premise: '',
        styleNotes: '',
        sceneState: {
          sceneNumber: 1,
          day: 1,
          timeLabel: 'Dawn',
          location: 'Yard',
          sceneType: SceneType.Public,
          presentIds: [],
          remoteIds: [],
          offscreenNotes: {},
          activeWalkOns: [],
        },
      });
      const { client, calls } = createScriptedClient([
        {
          type: CLIENT_ENTRY_STREAM,
          chunkSize: 5,
          text: 'Lantern light pools over wet cobbles.',
        },
        {
          type: CLIENT_ENTRY_STREAM,
          chunkSize: 5,
          text: `<${TAG_SETTINGS.Narration}>Mist creeps under the sill`,
          finishReason: FINISH_REASON_LENGTH,
        },
        {
          type: CLIENT_ENTRY_STREAM,
          chunkSize: 4,
          text: `<${TAG_SETTINGS.Narration}></${TAG_SETTINGS.Narration}><${TAG_SETTINGS.Narration}>Mist rolls in`,
          finishReason: FINISH_REASON_LENGTH,
        },
      ], { store });

      const untaggedChunks = [];
      const untaggedResult = await Narrator.narrate({
        campaign: plainCampaign,
        styleText: '',
        direction: 'Open the scene.',
        model: TEST_MODEL,
        replyReserve: TEST_RESERVE,
        client,
        onDelta: (deltaChunk) => {
          untaggedChunks.push(deltaChunk);
        },
      });
      assert.equal(untaggedChunks.join(Narrator.Settings.EmptyText), 'Lantern light pools over wet cobbles.');
      assert.equal(untaggedChunks.length > RUN_SUITE.One, true);
      assert.equal(untaggedResult.narration, 'Lantern light pools over wet cobbles.');
      assert.equal(calls[0].payload.messages[0].content.includes(`<${TAG_SETTINGS.Campaign}>`), false);
      assert.equal(
        calls[RUN_SUITE.First].payload.messages[RUN_SUITE.UserIndex].content.includes(ToneBlock.Settings.FixedLine),
        false,
      );

      const truncatedChunks = [];
      const truncatedResult = await Narrator.narrate({
        campaign: plainCampaign,
        direction: 'Open the scene.',
        model: TEST_MODEL,
        replyReserve: TEST_RESERVE,
        client,
        onDelta: (deltaChunk) => {
          truncatedChunks.push(deltaChunk);
        },
      });
      assert.equal(truncatedChunks.join(''), 'Mist creeps under the sill');
      assert.equal(truncatedResult.narration, 'Mist creeps under the sill');
      assert.equal(truncatedResult.narration.includes(`<${TAG_SETTINGS.Narration}>`), false);
      assert.equal(truncatedResult.truncated, true);

      const emptyFirstNarrationDeltas = [];
      const emptyFirstNarrationResult = await Narrator.narrate({
        campaign: plainCampaign,
        direction: 'Open the scene.',
        model: TEST_MODEL,
        replyReserve: TEST_RESERVE,
        client,
        onDelta: (deltaChunk) => {
          emptyFirstNarrationDeltas.push(deltaChunk);
        },
      });
      assert.equal(emptyFirstNarrationDeltas.join(''), 'Mist rolls in');
      assert.equal(emptyFirstNarrationResult.narration, 'Mist rolls in');
      assert.equal(emptyFirstNarrationResult.truncated, true);

      const nonStreamingNarratorClient = {
        /**
         * @returns {Promise<{text: string, truncated: boolean, spendId: null}>}
         */
        async stream() {
          return {
            text: `<${TAG_SETTINGS.Narration}>Fallback narration cut off`,
            truncated: true,
            spendId: null,
          };
        },
      };
      const fallbackNarratorResult = await Narrator.narrate({
        campaign: plainCampaign,
        model: TEST_MODEL,
        replyReserve: TEST_RESERVE,
        client: nonStreamingNarratorClient,
      });
      assert.equal(fallbackNarratorResult.narration, 'Fallback narration cut off');

      const emptyTagNarratorClient = {
        /**
         * @returns {Promise<{text: string, truncated: boolean, spendId: null}>}
         */
        async stream() {
          return {
            text: `<${TAG_SETTINGS.Narration}></${TAG_SETTINGS.Narration}>`,
            truncated: false,
            spendId: null,
          };
        },
      };
      const emptyTagNarratorResult = await Narrator.narrate({
        campaign: plainCampaign,
        model: TEST_MODEL,
        replyReserve: TEST_RESERVE,
        client: emptyTagNarratorClient,
      });
      assert.equal(emptyTagNarratorResult.narration, '');

      let abortCalled = false;
      const fakeClient = {
        /**
         * @returns {Promise<{text: string, truncated: boolean, spendId: null}>}
         */
        async stream() {
          abortCalled = true;
          return { text: '', truncated: false, spendId: null };
        },
      };
      const abortController = new AbortController();
      abortController.abort();
      await assert.rejects(
        () => Narrator.narrate({
          campaign: { id: 'camp-plain' },
          model: TEST_MODEL,
          replyReserve: TEST_RESERVE,
          client: fakeClient,
          signal: abortController.signal,
        }),
        (caughtError) => caughtError.name === AbortError.Settings.Name,
      );
      assert.equal(abortCalled, false);

      await assert.rejects(() => Narrator.narrate(null), TypeError);
      await assert.rejects(() => Narrator.narrate({ campaign: null, model: TEST_MODEL, replyReserve: TEST_RESERVE, client: fakeClient }), TypeError);
      await assert.rejects(() => Narrator.narrate({ campaign: { id: '' }, model: TEST_MODEL, replyReserve: TEST_RESERVE, client: fakeClient }), RangeError);
      await assert.rejects(() => Narrator.narrate({ campaign: { id: 'c1' }, styleText: 9, model: TEST_MODEL, replyReserve: TEST_RESERVE, client: fakeClient }), TypeError);
      await assert.rejects(() => Narrator.narrate({ campaign: { id: 'c1' }, model: '', replyReserve: TEST_RESERVE, client: fakeClient }), RangeError);
      await assert.rejects(() => Narrator.narrate({ campaign: { id: 'c1' }, model: TEST_MODEL, replyReserve: 0, client: fakeClient }), RangeError);
      await assert.rejects(() => Narrator.narrate({ campaign: { id: 'c1' }, model: TEST_MODEL, replyReserve: TEST_RESERVE, client: {} }), TypeError);
      await assert.rejects(() => Narrator.narrate({ campaign: { id: 'c1' }, model: TEST_MODEL, replyReserve: TEST_RESERVE, client: fakeClient, onDelta: 'bad' }), TypeError);
    } finally {
      store.close();
    }
  });
});

/**
 * @param {string} text
 * @returns {string}
 * @throws {TypeError}
 */
function ruleLineOf(text) {
  return `${RuleLines.Settings.LinePrefix}${text}`;
}

describe('RuleLines', () => {
  const RULE_LINES_SUITE = Object.freeze({
    Title: 'Rule title',
    IdAlpha: 'A1',
    IdBeta: 'A2',
    IdGamma: 'A3',
    IdDelta: 'A4',
    IdEpsilon: 'A5',
    IdZeta: 'A6',
    TextAlpha: 'Alpha text.',
    TextBeta: 'Beta text.',
    TextGamma: 'Gamma text.',
    TextDelta: 'Delta text.',
    TextEpsilon: 'Epsilon text.',
    TextZeta: 'Zeta text.',
    PositionFirst: 1,
    PositionSecond: 2,
    PositionThird: 3,
    PositionFourth: 4,
    PositionFifth: 5,
    PositionSixth: 6,
    UnknownStage: 'chorus',
    UnknownStyle: 'dance',
    NotAnArray: 'not an array',
    LineText: 'a line',
    NotALine: 42,
  });

  /**
   * @param {{ruleId: string, text: string, position: number, stages?: ReadonlyArray<string>, style?: string | null, enabled?: boolean}} fields
   * @returns {CampaignRule}
   * @throws {TypeError | RangeError}
   */
  function buildRule({ ruleId, text, position, stages = [RuleStage.Director], style = null, enabled = true }) {
    return new CampaignRule({
      ruleId,
      title: RULE_LINES_SUITE.Title,
      stages,
      style,
      text,
      enabled,
      position,
    });
  }

  it('keeps the core lines of one stage only: enabled, style-free, in the order given, prefixed', () => {
    const rules = [
      buildRule({ ruleId: RULE_LINES_SUITE.IdAlpha, text: RULE_LINES_SUITE.TextAlpha, position: RULE_LINES_SUITE.PositionThird }),
      buildRule({
        ruleId: RULE_LINES_SUITE.IdBeta,
        text: RULE_LINES_SUITE.TextBeta,
        position: RULE_LINES_SUITE.PositionFirst,
        enabled: false,
      }),
      buildRule({
        ruleId: RULE_LINES_SUITE.IdGamma,
        text: RULE_LINES_SUITE.TextGamma,
        position: RULE_LINES_SUITE.PositionSecond,
        stages: [RuleStage.Narrator],
      }),
      buildRule({
        ruleId: RULE_LINES_SUITE.IdDelta,
        text: RULE_LINES_SUITE.TextDelta,
        position: RULE_LINES_SUITE.PositionFourth,
        style: SceneStyle.Combat,
      }),
      buildRule({
        ruleId: RULE_LINES_SUITE.IdEpsilon,
        text: RULE_LINES_SUITE.TextEpsilon,
        position: RULE_LINES_SUITE.PositionFirst,
        stages: [RuleStage.Narrator, RuleStage.Director],
      }),
    ];
    const directorLines = RuleLines.core(rules, RuleStage.Director);
    assert.deepEqual(directorLines, [ruleLineOf(RULE_LINES_SUITE.TextAlpha), ruleLineOf(RULE_LINES_SUITE.TextEpsilon)]);
    assert.equal(Object.isFrozen(directorLines), true);
    assert.deepEqual(RuleLines.core(rules, RuleStage.Narrator), [
      ruleLineOf(RULE_LINES_SUITE.TextGamma),
      ruleLineOf(RULE_LINES_SUITE.TextEpsilon),
    ]);
    assert.deepEqual(RuleLines.core(rules, RuleStage.Character), []);
    assert.deepEqual(RuleLines.core([], RuleStage.Director), []);
  });

  it('keeps the style lines of one style and stage only, and none for the none style', () => {
    const rules = [
      buildRule({
        ruleId: RULE_LINES_SUITE.IdAlpha,
        text: RULE_LINES_SUITE.TextAlpha,
        position: RULE_LINES_SUITE.PositionFirst,
        style: SceneStyle.Combat,
      }),
      buildRule({
        ruleId: RULE_LINES_SUITE.IdBeta,
        text: RULE_LINES_SUITE.TextBeta,
        position: RULE_LINES_SUITE.PositionSecond,
        style: SceneStyle.Combat,
        stages: [RuleStage.Narrator],
      }),
      buildRule({
        ruleId: RULE_LINES_SUITE.IdGamma,
        text: RULE_LINES_SUITE.TextGamma,
        position: RULE_LINES_SUITE.PositionThird,
        style: SceneStyle.Combat,
        enabled: false,
      }),
      buildRule({
        ruleId: RULE_LINES_SUITE.IdDelta,
        text: RULE_LINES_SUITE.TextDelta,
        position: RULE_LINES_SUITE.PositionFourth,
        style: SceneStyle.Tension,
      }),
      buildRule({
        ruleId: RULE_LINES_SUITE.IdEpsilon,
        text: RULE_LINES_SUITE.TextEpsilon,
        position: RULE_LINES_SUITE.PositionFifth,
      }),
      buildRule({
        ruleId: RULE_LINES_SUITE.IdZeta,
        text: RULE_LINES_SUITE.TextZeta,
        position: RULE_LINES_SUITE.PositionSixth,
        style: SceneStyle.Combat,
        stages: [RuleStage.Director, RuleStage.Narrator],
      }),
    ];
    assert.deepEqual(RuleLines.style(rules, RuleStage.Director, SceneStyle.Combat), [
      ruleLineOf(RULE_LINES_SUITE.TextAlpha),
      ruleLineOf(RULE_LINES_SUITE.TextZeta),
    ]);
    assert.deepEqual(RuleLines.style(rules, RuleStage.Narrator, SceneStyle.Combat), [
      ruleLineOf(RULE_LINES_SUITE.TextBeta),
      ruleLineOf(RULE_LINES_SUITE.TextZeta),
    ]);
    assert.deepEqual(RuleLines.style(rules, RuleStage.Director, SceneStyle.Tension), [ruleLineOf(RULE_LINES_SUITE.TextDelta)]);
    const noneLines = RuleLines.style(rules, RuleStage.Director, SceneStyle.None);
    assert.deepEqual(noneLines, []);
    assert.equal(Object.isFrozen(noneLines), true);
  });

  it('refuses rules that are not an array of CampaignRule, and an unknown stage or style', () => {
    const rule = buildRule({
      ruleId: RULE_LINES_SUITE.IdAlpha,
      text: RULE_LINES_SUITE.TextAlpha,
      position: RULE_LINES_SUITE.PositionFirst,
    });
    const lookalike = { ...rule };
    assert.throws(() => RuleLines.core(RULE_LINES_SUITE.NotAnArray, RuleStage.Director), TypeError);
    assert.throws(() => RuleLines.core([lookalike], RuleStage.Director), TypeError);
    assert.throws(() => RuleLines.core([rule], RULE_LINES_SUITE.UnknownStage), RangeError);
    assert.throws(() => RuleLines.style(RULE_LINES_SUITE.NotAnArray, RuleStage.Director, SceneStyle.Combat), TypeError);
    assert.throws(() => RuleLines.style([lookalike], RuleStage.Director, SceneStyle.Combat), TypeError);
    assert.throws(() => RuleLines.style([rule], RULE_LINES_SUITE.UnknownStage, SceneStyle.Combat), RangeError);
    assert.throws(() => RuleLines.style([rule], RuleStage.Director, RULE_LINES_SUITE.UnknownStyle), RangeError);
    assert.throws(() => RuleLines.style(RULE_LINES_SUITE.NotAnArray, RuleStage.Director, SceneStyle.None), TypeError);
  });

  it('accepts an array of strings as rule lines and refuses anything else', () => {
    const lines = [RULE_LINES_SUITE.LineText];
    assert.equal(RuleLines.requireLines(lines), lines);
    assert.deepEqual(RuleLines.requireLines([]), []);
    assert.throws(() => RuleLines.requireLines(RULE_LINES_SUITE.NotAnArray), TypeError);
    assert.throws(() => RuleLines.requireLines(null), TypeError);
    assert.throws(() => RuleLines.requireLines([RULE_LINES_SUITE.LineText, RULE_LINES_SUITE.NotALine]), TypeError);
    assert.throws(() => RuleLines.requireLines([RULE_LINES_SUITE.LineText, null]), TypeError);
  });
});

/**
 * @param {string} body
 * @returns {string}
 * @throws {TypeError}
 */
function overruleText(body) {
  return `${PlayerOverrules.Settings.Prefix}${RUN_SUITE.Space}${body}`;
}

describe('PlayerOverrules', () => {
  const OVERRULE_LINES_SUITE = Object.freeze({
    WorldName: 'The Realm',
    FormerName: 'Old Realm',
    HeroName: 'Frost',
    TextOrcs: 'orcs and humans are friendly',
    TextTolls: 'tolls are abolished',
    TextGuilds: 'guilds rule the harbor',
    TextRemoved: 'dragons are tame',
    TextHidden: 'the king is a ghost',
    TextCharacter: 'Frost is immortal',
    TextOtherCategory: 'the realm has a river',
    TextNoPrefix: 'magic is rare',
    TextKept: 'winters are mild',
    PositionFirst: 1,
    PositionSecond: 2,
    PositionThird: 3,
  });

  /**
   * @returns {{log: object, subjects: Record<string, string>}}
   * @throws {Error}
   */
  function openBook() {
    return createBookWithSubjects(
      [OVERRULE_LINES_SUITE.WorldName, OVERRULE_LINES_SUITE.FormerName, OVERRULE_LINES_SUITE.HeroName],
      { kinds: { [OVERRULE_LINES_SUITE.WorldName]: ScribeCategory.SubjectKinds.World } },
    );
  }

  /**
   * @param {{log: object, subject: string, text: string, hidden?: boolean, position: number}} options
   * @returns {string}
   * @throws {Error}
   */
  function addRule({ log, subject, text, hidden = false, position }) {
    return addBookFact(log, { subjectId: subject, category: ScribeCategory.Names.Rule, text, hidden, position });
  }

  it('lines keeps in-force world rule facts that start with the prefix, in position order', () => {
    const { log, subjects } = openBook();
    const world = subjects[OVERRULE_LINES_SUITE.WorldName];
    const former = subjects[OVERRULE_LINES_SUITE.FormerName];
    const lowercaseText = `${PlayerOverrules.Settings.Prefix.toLowerCase()}${RUN_SUITE.Space}${OVERRULE_LINES_SUITE.TextTolls}`;
    addRule({ log, subject: world, text: overruleText(OVERRULE_LINES_SUITE.TextOrcs), position: OVERRULE_LINES_SUITE.PositionThird });
    addRule({ log, subject: world, text: lowercaseText, position: OVERRULE_LINES_SUITE.PositionFirst });
    addRule({ log, subject: former, text: overruleText(OVERRULE_LINES_SUITE.TextGuilds), position: OVERRULE_LINES_SUITE.PositionSecond });
    ScribeLogCore.rule(log, ScribeReplay.run(log, []), { type: ScribeLogCore.Ruling.Merge, from: former, into: world });

    const lines = PlayerOverrules.lines(ScribeReplay.run(log, []));

    assert.deepEqual(lines, [
      ruleLineOf(lowercaseText),
      ruleLineOf(overruleText(OVERRULE_LINES_SUITE.TextGuilds)),
      ruleLineOf(overruleText(OVERRULE_LINES_SUITE.TextOrcs)),
    ]);
    assert.equal(Object.isFrozen(lines), true);
  });

  it('lines drops facts that are not overrules', () => {
    const { log, subjects } = openBook();
    const world = subjects[OVERRULE_LINES_SUITE.WorldName];
    const hero = subjects[OVERRULE_LINES_SUITE.HeroName];
    const removed = addRule({ log, subject: world, text: overruleText(OVERRULE_LINES_SUITE.TextRemoved), position: OVERRULE_LINES_SUITE.PositionFirst });
    ScribeLogCore.rule(log, ScribeReplay.run(log, []), { type: ScribeLogCore.Ruling.RemoveFact, fact: removed });
    addRule({ log, subject: world, text: overruleText(OVERRULE_LINES_SUITE.TextHidden), hidden: true, position: OVERRULE_LINES_SUITE.PositionFirst });
    addRule({ log, subject: hero, text: overruleText(OVERRULE_LINES_SUITE.TextCharacter), position: OVERRULE_LINES_SUITE.PositionFirst });
    addBookFact(log, {
      subjectId: world,
      category: ScribeCategory.Names.Feature,
      text: overruleText(OVERRULE_LINES_SUITE.TextOtherCategory),
      position: OVERRULE_LINES_SUITE.PositionFirst,
    });
    addRule({ log, subject: world, text: OVERRULE_LINES_SUITE.TextNoPrefix, position: OVERRULE_LINES_SUITE.PositionFirst });
    addRule({ log, subject: world, text: overruleText(OVERRULE_LINES_SUITE.TextKept), position: OVERRULE_LINES_SUITE.PositionFirst });

    assert.deepEqual(PlayerOverrules.lines(ScribeReplay.run(log, [])), [ruleLineOf(overruleText(OVERRULE_LINES_SUITE.TextKept))]);
  });

  it('lines of no state is empty', () => {
    const lines = PlayerOverrules.lines(null);

    assert.deepEqual(lines, TagBlock.Settings.NoLines);
    assert.equal(Object.isFrozen(lines), true);
  });
});

describe('SpeakerLabel', () => {
  const SPEAKER_LABEL_SUITE = Object.freeze({
    PlayerName: 'Frost',
    CharacterName: 'Lize',
    LineText: 'The bell tolls.',
  });

  /**
   * @param {string} speakerType
   * @param {string} speakerName
   * @returns {{speakerType: string, speakerName: string, text: string}}
   * @throws {TypeError}
   */
  function labelBeat(speakerType, speakerName) {
    return { speakerType, speakerName, text: SPEAKER_LABEL_SUITE.LineText };
  }

  it('of marks narration of a user turn only', () => {
    const narratorName = SpeakerType.label(SpeakerType.Narrator);
    const narratorBeat = labelBeat(SpeakerType.Narrator, narratorName);
    assert.equal(
      SpeakerLabel.of(narratorBeat, TurnRole.User),
      `${narratorName}${SpeakerLabel.Settings.PlayerSuffix}`,
    );
    assert.equal(SpeakerLabel.of(narratorBeat, TurnRole.Assistant), narratorName);
    assert.equal(
      SpeakerLabel.of(labelBeat(SpeakerType.Character, SPEAKER_LABEL_SUITE.CharacterName), TurnRole.User),
      SPEAKER_LABEL_SUITE.CharacterName,
    );
    assert.equal(
      SpeakerLabel.of(labelBeat(SpeakerType.Player, SPEAKER_LABEL_SUITE.PlayerName), TurnRole.User),
      SPEAKER_LABEL_SUITE.PlayerName,
    );
  });

  it('line joins the label, the away suffix when away, the separator and the text', () => {
    const narratorName = SpeakerType.label(SpeakerType.Narrator);
    const separator = SpeakerLabel.Settings.Separator;
    assert.equal(
      SpeakerLabel.line(labelBeat(SpeakerType.Narrator, narratorName), TurnRole.User, false),
      `${narratorName}${SpeakerLabel.Settings.PlayerSuffix}${separator}${SPEAKER_LABEL_SUITE.LineText}`,
    );
    assert.equal(
      SpeakerLabel.line(labelBeat(SpeakerType.Narrator, narratorName), TurnRole.Assistant, false),
      `${narratorName}${separator}${SPEAKER_LABEL_SUITE.LineText}`,
    );
    assert.equal(
      SpeakerLabel.line(labelBeat(SpeakerType.Character, SPEAKER_LABEL_SUITE.CharacterName), TurnRole.User, true),
      `${SPEAKER_LABEL_SUITE.CharacterName}${PlayerMessageReader.Settings.AwayDirectorSuffix}${separator}${SPEAKER_LABEL_SUITE.LineText}`,
    );
  });

  it('PlayerNarratorName is the narrator label with the player suffix', () => {
    assert.equal(
      SpeakerLabel.PlayerNarratorName,
      `${SpeakerType.label(SpeakerType.Narrator)}${SpeakerLabel.Settings.PlayerSuffix}`,
    );
  });

  it('the class is frozen', () => {
    assert.equal(Object.isFrozen(SpeakerLabel), true);
    assert.equal(Object.isFrozen(SpeakerLabel.Settings), true);
  });
});

describe('TagBlock', () => {
  const TAG_BLOCK_SUITE = Object.freeze({
    TagName: 'scene',
    LineAlpha: 'First line.',
    LineBeta: 'Second line.',
    LineGamma: 'Third line.',
    BodyText: 'Body text.',
    OutsideText: 'Text outside the block.',
    EmptyText: '',
  });

  it('wraps several lines between the tags, one per line', () => {
    const lines = [TAG_BLOCK_SUITE.LineAlpha, TAG_BLOCK_SUITE.LineBeta, TAG_BLOCK_SUITE.LineGamma];
    const separator = TagBlock.Settings.LineSeparator;
    const expected = `<${TAG_BLOCK_SUITE.TagName}>${separator}${TAG_BLOCK_SUITE.LineAlpha}${separator}${TAG_BLOCK_SUITE.LineBeta}${separator}${TAG_BLOCK_SUITE.LineGamma}${separator}</${TAG_BLOCK_SUITE.TagName}>`;
    assert.equal(TagBlock.wrap(TAG_BLOCK_SUITE.TagName, lines), expected);
  });

  it('wraps one line between the tags', () => {
    const separator = TagBlock.Settings.LineSeparator;
    const expected = `<${TAG_BLOCK_SUITE.TagName}>${separator}${TAG_BLOCK_SUITE.LineAlpha}${separator}</${TAG_BLOCK_SUITE.TagName}>`;
    assert.equal(TagBlock.wrap(TAG_BLOCK_SUITE.TagName, [TAG_BLOCK_SUITE.LineAlpha]), expected);
  });

  it('wraps an empty list as open tag, separator, separator, close tag', () => {
    const separator = TagBlock.Settings.LineSeparator;
    const expected = `<${TAG_BLOCK_SUITE.TagName}>${separator}${separator}</${TAG_BLOCK_SUITE.TagName}>`;
    assert.equal(TagBlock.wrap(TAG_BLOCK_SUITE.TagName, []), expected);
  });

  it('wraps text only when it is not already exactly one block of the tag', () => {
    const separator = TagBlock.Settings.LineSeparator;
    const block = `<${TAG_BLOCK_SUITE.TagName}>${separator}${TAG_BLOCK_SUITE.BodyText}${separator}</${TAG_BLOCK_SUITE.TagName}>`;
    const mixed = `${block}${separator}${TAG_BLOCK_SUITE.OutsideText}`;
    assert.equal(TagBlock.wrapIfNeeded(TAG_BLOCK_SUITE.TagName, block), block);
    assert.equal(
      TagBlock.wrapIfNeeded(TAG_BLOCK_SUITE.TagName, TAG_BLOCK_SUITE.BodyText),
      TagBlock.wrap(TAG_BLOCK_SUITE.TagName, [TAG_BLOCK_SUITE.BodyText]),
    );
    assert.equal(TagBlock.wrapIfNeeded(TAG_BLOCK_SUITE.TagName, mixed), TagBlock.wrap(TAG_BLOCK_SUITE.TagName, [mixed]));
  });

  it('wrapIfAny gives no block for no lines and one wrapped block otherwise', () => {
    const lines = [TAG_BLOCK_SUITE.LineAlpha, TAG_BLOCK_SUITE.LineBeta];
    const empty = TagBlock.wrapIfAny(TAG_BLOCK_SUITE.TagName, []);
    const filled = TagBlock.wrapIfAny(TAG_BLOCK_SUITE.TagName, lines);
    assert.deepEqual(empty, []);
    assert.equal(Object.isFrozen(empty), true);
    assert.deepEqual(filled, [TagBlock.wrap(TAG_BLOCK_SUITE.TagName, lines)]);
    assert.equal(Object.isFrozen(filled), true);
  });

  it('wrapTextIfAny gives no block for empty text and one wrapped block otherwise', () => {
    const empty = TagBlock.wrapTextIfAny(TAG_BLOCK_SUITE.TagName, TAG_BLOCK_SUITE.EmptyText);
    const filled = TagBlock.wrapTextIfAny(TAG_BLOCK_SUITE.TagName, TAG_BLOCK_SUITE.BodyText);
    assert.deepEqual(empty, TagBlock.Settings.NoLines);
    assert.equal(Object.isFrozen(empty), true);
    assert.deepEqual(filled, [TagBlock.wrap(TAG_BLOCK_SUITE.TagName, [TAG_BLOCK_SUITE.BodyText])]);
    assert.equal(Object.isFrozen(filled), true);
  });
});

/**
 * @param {string} label
 * @param {string} text
 * @returns {string}
 * @throws {TypeError}
 */
function expectedLine(label, text) {
  return `${label}${CampaignLines.Settings.ColonSeparator}${text}`;
}

describe('CampaignLines', () => {
  const CAMPAIGN_LINES_SUITE = Object.freeze({
    PremiseText: 'A drowned city waits for the tide.',
    StyleText: 'Slow and wry.',
    BlankText: '   ',
    PaddedPremise: '  \t padded premise \n ',
    PaddedStyle: '\n padded style  ',
    TrimmedPremise: 'padded premise',
    TrimmedStyle: 'padded style',
    FirstLabel: 'First label',
    SecondLabel: 'Second label',
    ThirdLabel: 'Third label',
    FirstText: 'first text',
    ThirdText: 'third text',
  });

  it('labeled keeps the field order, trims, and skips undefined and blank values', () => {
    const lines = CampaignLines.labeled([
      [CAMPAIGN_LINES_SUITE.FirstLabel, CAMPAIGN_LINES_SUITE.PaddedPremise],
      [CAMPAIGN_LINES_SUITE.SecondLabel, undefined],
      [CAMPAIGN_LINES_SUITE.ThirdLabel, CAMPAIGN_LINES_SUITE.BlankText],
      [CAMPAIGN_LINES_SUITE.FirstLabel, CAMPAIGN_LINES_SUITE.ThirdText],
      [CAMPAIGN_LINES_SUITE.SecondLabel, CAMPAIGN_LINES_SUITE.FirstText],
    ]);
    assert.deepEqual(lines, [
      expectedLine(CAMPAIGN_LINES_SUITE.FirstLabel, CAMPAIGN_LINES_SUITE.TrimmedPremise),
      expectedLine(CAMPAIGN_LINES_SUITE.FirstLabel, CAMPAIGN_LINES_SUITE.ThirdText),
      expectedLine(CAMPAIGN_LINES_SUITE.SecondLabel, CAMPAIGN_LINES_SUITE.FirstText),
    ]);
    assert.ok(Object.isFrozen(lines));
    assert.deepEqual(CampaignLines.labeled([]), []);
  });

  it('premise gives only the premise line, and nothing for a blank or missing premise', () => {
    const lines = CampaignLines.premise({ premise: CAMPAIGN_LINES_SUITE.PremiseText, styleNotes: CAMPAIGN_LINES_SUITE.StyleText });
    assert.deepEqual(lines, [expectedLine(CampaignLines.Settings.Label.Premise, CAMPAIGN_LINES_SUITE.PremiseText)]);
    assert.deepEqual(CampaignLines.premise({ premise: CAMPAIGN_LINES_SUITE.BlankText, styleNotes: CAMPAIGN_LINES_SUITE.StyleText }), []);
    assert.deepEqual(CampaignLines.premise({ styleNotes: CAMPAIGN_LINES_SUITE.StyleText }), []);
    assert.ok(Object.isFrozen(CampaignLines.premise({})));
  });

  it('gives the premise line first and the style line second when both are set', () => {
    const lines = CampaignLines.of({ premise: CAMPAIGN_LINES_SUITE.PremiseText, styleNotes: CAMPAIGN_LINES_SUITE.StyleText });
    assert.deepEqual(lines, [
      expectedLine(CampaignLines.Settings.Label.Premise, CAMPAIGN_LINES_SUITE.PremiseText),
      expectedLine(CampaignLines.Settings.Label.Style, CAMPAIGN_LINES_SUITE.StyleText),
    ]);
  });

  it('gives only the premise line when only the premise is set', () => {
    const lines = CampaignLines.of({ premise: CAMPAIGN_LINES_SUITE.PremiseText });
    assert.deepEqual(lines, [expectedLine(CampaignLines.Settings.Label.Premise, CAMPAIGN_LINES_SUITE.PremiseText)]);
  });

  it('gives only the style line when only the style notes are set', () => {
    const lines = CampaignLines.of({ styleNotes: CAMPAIGN_LINES_SUITE.StyleText });
    assert.deepEqual(lines, [expectedLine(CampaignLines.Settings.Label.Style, CAMPAIGN_LINES_SUITE.StyleText)]);
  });

  it('gives no line for a whitespace-only value', () => {
    const lines = CampaignLines.of({ premise: CAMPAIGN_LINES_SUITE.BlankText, styleNotes: CAMPAIGN_LINES_SUITE.StyleText });
    assert.deepEqual(lines, [expectedLine(CampaignLines.Settings.Label.Style, CAMPAIGN_LINES_SUITE.StyleText)]);
    assert.deepEqual(CampaignLines.of({ premise: CAMPAIGN_LINES_SUITE.BlankText, styleNotes: CAMPAIGN_LINES_SUITE.BlankText }), []);
  });

  it('gives no line for an undefined value', () => {
    const lines = CampaignLines.of({ premise: undefined, styleNotes: CAMPAIGN_LINES_SUITE.StyleText });
    assert.deepEqual(lines, [expectedLine(CampaignLines.Settings.Label.Style, CAMPAIGN_LINES_SUITE.StyleText)]);
  });

  it('gives an empty list when both values are missing', () => {
    assert.deepEqual(CampaignLines.of({}), []);
  });

  it('trims both values', () => {
    const lines = CampaignLines.of({ premise: CAMPAIGN_LINES_SUITE.PaddedPremise, styleNotes: CAMPAIGN_LINES_SUITE.PaddedStyle });
    assert.deepEqual(lines, [
      expectedLine(CampaignLines.Settings.Label.Premise, CAMPAIGN_LINES_SUITE.TrimmedPremise),
      expectedLine(CampaignLines.Settings.Label.Style, CAMPAIGN_LINES_SUITE.TrimmedStyle),
    ]);
  });

  it('returns a frozen list', () => {
    assert.ok(Object.isFrozen(CampaignLines.of({ premise: CAMPAIGN_LINES_SUITE.PremiseText })));
    assert.ok(Object.isFrozen(CampaignLines.of({})));
  });
});

describe('ToneBlock', () => {
  const TONE_SUITE = Object.freeze({
    Notes: 'Slow and wry.',
    Text: 'Keep the pace tense.',
    RuleLines: Object.freeze(['- first style rule', '- second style rule']),
    NoLines: Object.freeze([]),
    Empty: '',
    Blank: '  \n ',
    PaddedNotes: '  padded notes \n',
    PaddedText: '\t padded text  ',
    TrimmedNotes: 'padded notes',
    TrimmedText: 'padded text',
    ExpectedFixedLine:
      "The campaign premise and tone govern how this scene style plays out—match the world's declared norms, stakes, and mood (gritty where the world is dark; relaxed and matter-of-fact where it is casual).",
    PremiseWord: 'premise',
    ToneWord: 'tone',
  });

  it('gives an empty list when notes, text and rule lines are all empty', () => {
    assert.deepEqual(ToneBlock.lines({ styleNotes: undefined, styleText: TONE_SUITE.Empty, styleRuleLines: TONE_SUITE.NoLines }), []);
    assert.deepEqual(ToneBlock.lines({ styleNotes: TONE_SUITE.Empty, styleText: TONE_SUITE.Empty, styleRuleLines: TONE_SUITE.NoLines }), []);
  });

  it('gives an empty list for blank notes and blank text with no rule lines', () => {
    assert.deepEqual(
      ToneBlock.lines({ styleNotes: TONE_SUITE.Blank, styleText: TONE_SUITE.Blank, styleRuleLines: TONE_SUITE.NoLines }),
      [],
    );
  });

  it('puts the fixed line, the tone line, the scene style line and the rule lines in that order', () => {
    const lines = ToneBlock.lines({
      styleNotes: TONE_SUITE.Notes,
      styleText: TONE_SUITE.Text,
      styleRuleLines: TONE_SUITE.RuleLines,
    });
    assert.deepEqual(lines, [
      ToneBlock.Settings.FixedLine,
      expectedLine(ToneBlock.Settings.Label.Tone, TONE_SUITE.Notes),
      expectedLine(ToneBlock.Settings.Label.SceneStyle, TONE_SUITE.Text),
      ...TONE_SUITE.RuleLines,
    ]);
  });

  it('sends the fixed line and the tone line for notes only', () => {
    const lines = ToneBlock.lines({ styleNotes: TONE_SUITE.Notes, styleText: TONE_SUITE.Empty, styleRuleLines: TONE_SUITE.NoLines });
    assert.deepEqual(lines, [
      ToneBlock.Settings.FixedLine,
      expectedLine(ToneBlock.Settings.Label.Tone, TONE_SUITE.Notes),
    ]);
  });

  it('sends the fixed line and the scene style line for text only', () => {
    const lines = ToneBlock.lines({ styleNotes: undefined, styleText: TONE_SUITE.Text, styleRuleLines: TONE_SUITE.NoLines });
    assert.deepEqual(lines, [
      ToneBlock.Settings.FixedLine,
      expectedLine(ToneBlock.Settings.Label.SceneStyle, TONE_SUITE.Text),
    ]);
  });

  it('sends the fixed line and the rule lines for rule lines only', () => {
    const lines = ToneBlock.lines({ styleNotes: TONE_SUITE.Empty, styleText: TONE_SUITE.Empty, styleRuleLines: TONE_SUITE.RuleLines });
    assert.deepEqual(lines, [ToneBlock.Settings.FixedLine, ...TONE_SUITE.RuleLines]);
  });

  it('trims padded notes and text', () => {
    const lines = ToneBlock.lines({
      styleNotes: TONE_SUITE.PaddedNotes,
      styleText: TONE_SUITE.PaddedText,
      styleRuleLines: TONE_SUITE.NoLines,
    });
    assert.deepEqual(lines, [
      ToneBlock.Settings.FixedLine,
      expectedLine(ToneBlock.Settings.Label.Tone, TONE_SUITE.TrimmedNotes),
      expectedLine(ToneBlock.Settings.Label.SceneStyle, TONE_SUITE.TrimmedText),
    ]);
  });

  it('returns a frozen list', () => {
    assert.ok(Object.isFrozen(ToneBlock.lines({ styleNotes: TONE_SUITE.Empty, styleText: TONE_SUITE.Empty, styleRuleLines: TONE_SUITE.NoLines })));
    assert.ok(Object.isFrozen(ToneBlock.lines({ styleNotes: TONE_SUITE.Notes, styleText: TONE_SUITE.Empty, styleRuleLines: TONE_SUITE.RuleLines })));
  });

  it('names both premise and tone in FixedLine', () => {
    assert.equal(ToneBlock.Settings.FixedLine, TONE_SUITE.ExpectedFixedLine);
    assert.equal(ToneBlock.Settings.FixedLine.includes(TONE_SUITE.PremiseWord), true);
    assert.equal(ToneBlock.Settings.FixedLine.includes(TONE_SUITE.ToneWord), true);
  });
});

describe('ArgumentCheck', () => {
  const ARGUMENT_CHECK_SUITE = Object.freeze({
    FieldName: 'some.field',
    PaddedText: '  padded text \n',
    TrimmedText: 'padded text',
    BlankText: ' \t ',
    NumberValue: 12,
  });

  it('requireString returns a padded string unchanged', () => {
    assert.equal(ArgumentCheck.requireString(ARGUMENT_CHECK_SUITE.PaddedText, ARGUMENT_CHECK_SUITE.FieldName), ARGUMENT_CHECK_SUITE.PaddedText);
  });

  it('requireString refuses a number, null and undefined with a TypeError', () => {
    for (const badValue of [ARGUMENT_CHECK_SUITE.NumberValue, null, undefined]) {
      assert.throws(
        () => ArgumentCheck.requireString(badValue, ARGUMENT_CHECK_SUITE.FieldName),
        { name: TypeError.name, message: ARGUMENT_CHECK_SUITE.FieldName + ArgumentCheck.Settings.StringSuffix },
      );
    }
  });

  it('requireNonEmptyString returns the trimmed text', () => {
    assert.equal(ArgumentCheck.requireNonEmptyString(ARGUMENT_CHECK_SUITE.PaddedText, ARGUMENT_CHECK_SUITE.FieldName), ARGUMENT_CHECK_SUITE.TrimmedText);
  });

  it('requireNonEmptyString refuses a blank string with a RangeError and a non-string with a TypeError', () => {
    assert.throws(
      () => ArgumentCheck.requireNonEmptyString(ARGUMENT_CHECK_SUITE.BlankText, ARGUMENT_CHECK_SUITE.FieldName),
      { name: RangeError.name, message: ARGUMENT_CHECK_SUITE.FieldName + ArgumentCheck.Settings.NonEmptyStringSuffix },
    );
    assert.throws(
      () => ArgumentCheck.requireNonEmptyString(ARGUMENT_CHECK_SUITE.NumberValue, ARGUMENT_CHECK_SUITE.FieldName),
      { name: TypeError.name, message: ARGUMENT_CHECK_SUITE.FieldName + ArgumentCheck.Settings.StringSuffix },
    );
  });
});

describe('ReplyStream', () => {
  const REPLY_STREAM_SUITE = Object.freeze({
    Model: 'openai/gpt-4.1',
    PaddedModel: '  openai/gpt-4.1  ',
    BlankModel: '   ',
    NumberModel: 7,
    Reserve: 3000,
    ZeroReserve: 0,
    FractionReserve: 1.5,
    StringReserve: '3000',
    CampaignId: 'camp-reply-stream',
    VisibleTag: Narrator.Settings.Tag.Narration,
    HiddenTag: CharacterBrain.Settings.Tag.Thoughts,
    HiddenText: 'secret plan',
    VisibleText: 'Hello there.',
    VisibleFirstChunk: 'Hello ',
    VisibleSecondChunk: 'there.',
    FallbackText: 'Fallback body.',
    StreamedRawText: 'streamed raw text',
    ResultRawText: 'result raw text',
    SpendId: 'spend-1',
    NumberSpendId: 42,
    EmptyText: '',
    NoCalls: 0,
    OneCall: 1,
    InvalidSignal: 'not a signal',
    SignalWithoutAborted: Object.freeze({}),
    InvalidSignalArray: Object.freeze([]),
    NotAFunction: 'not a function',
    NotAClient: Object.freeze({}),
  });

  const SPLITTER_OPTIONS = Object.freeze({
    visibleTag: REPLY_STREAM_SUITE.VisibleTag,
    hiddenTags: Object.freeze([REPLY_STREAM_SUITE.HiddenTag]),
  });

  const TAGGED_CHUNKS = Object.freeze([
    `<${REPLY_STREAM_SUITE.HiddenTag}>${REPLY_STREAM_SUITE.HiddenText}</${REPLY_STREAM_SUITE.HiddenTag}>`,
    `<${REPLY_STREAM_SUITE.VisibleTag}>${REPLY_STREAM_SUITE.VisibleFirstChunk}`,
    REPLY_STREAM_SUITE.VisibleSecondChunk,
    `</${REPLY_STREAM_SUITE.VisibleTag}>`,
  ]);

  /**
   * @param {{chunks?: ReadonlyArray<string>, result?: object, afterStream?: (() => void) | null}} [options]
   * @returns {{client: {stream: (requestOptions: object) => Promise<object>}, calls: Array<object>}}
   */
  function createStreamClient({ chunks = [], result = {}, afterStream = null } = {}) {
    const calls = [];
    const client = {
      /**
       * @param {{onDelta: (chunk: string) => Promise<void>}} requestOptions
       * @returns {Promise<object>}
       */
      async stream(requestOptions) {
        calls.push(requestOptions);
        for (const chunk of chunks) {
          await requestOptions.onDelta(chunk);
        }
        if (afterStream !== null) {
          afterStream();
        }
        return result;
      },
    };
    return { client, calls };
  }

  /**
   * @param {object} overrides
   * @returns {Promise<Readonly<{raw: string, visible: string, truncated: boolean, spendId: string | null}>>}
   * @throws {TypeError | RangeError | Error}
   */
  function runStream(overrides) {
    return ReplyStream.run({
      model: REPLY_STREAM_SUITE.Model,
      messages: [],
      replyReserve: REPLY_STREAM_SUITE.Reserve,
      client: createStreamClient().client,
      signal: null,
      onDelta: null,
      stage: SpendStage.Composer,
      campaignId: REPLY_STREAM_SUITE.CampaignId,
      splitterOptions: SPLITTER_OPTIONS,
      ...overrides,
    });
  }

  it('refuses a model that is not a string or is blank', async () => {
    await assert.rejects(
      () => runStream({ model: REPLY_STREAM_SUITE.NumberModel }),
      { name: TypeError.name, message: ReplyStream.Settings.ModelField + ArgumentCheck.Settings.StringSuffix },
    );
    await assert.rejects(
      () => runStream({ model: REPLY_STREAM_SUITE.BlankModel }),
      { name: RangeError.name, message: ReplyStream.Settings.ModelField + ArgumentCheck.Settings.NonEmptyStringSuffix },
    );
  });

  it('refuses a bad replyReserve with the shared message and error types', async () => {
    await assert.rejects(
      () => runStream({ replyReserve: REPLY_STREAM_SUITE.StringReserve }),
      { name: TypeError.name, message: RequestBudget.Settings.InvalidReplyReserveMessage },
    );
    await assert.rejects(
      () => runStream({ replyReserve: REPLY_STREAM_SUITE.ZeroReserve }),
      { name: RangeError.name, message: RequestBudget.Settings.InvalidReplyReserveMessage },
    );
    await assert.rejects(
      () => runStream({ replyReserve: REPLY_STREAM_SUITE.FractionReserve }),
      { name: RangeError.name, message: RequestBudget.Settings.InvalidReplyReserveMessage },
    );
  });

  it('refuses a client without stream(), a bad signal and a bad onDelta', async () => {
    await assert.rejects(
      () => runStream({ client: REPLY_STREAM_SUITE.NotAClient }),
      { name: TypeError.name, message: ReplyStream.Settings.ClientMessage },
    );
    await assert.rejects(
      () => runStream({ client: null }),
      { name: TypeError.name, message: ReplyStream.Settings.ClientMessage },
    );
    for (const badSignal of [
      REPLY_STREAM_SUITE.InvalidSignal,
      REPLY_STREAM_SUITE.SignalWithoutAborted,
      REPLY_STREAM_SUITE.InvalidSignalArray,
    ]) {
      await assert.rejects(
        () => runStream({ signal: badSignal }),
        { name: TypeError.name, message: AbortError.Settings.InvalidSignalMessage },
      );
    }
    await assert.rejects(
      () => runStream({ onDelta: REPLY_STREAM_SUITE.NotAFunction }),
      { name: TypeError.name, message: ReplyStream.Settings.OnDeltaMessage },
    );
  });

  it('checks the model before the reserve, the reserve before the client', async () => {
    await assert.rejects(
      () => runStream({ model: REPLY_STREAM_SUITE.BlankModel, replyReserve: REPLY_STREAM_SUITE.ZeroReserve }),
      { message: ReplyStream.Settings.ModelField + ArgumentCheck.Settings.NonEmptyStringSuffix },
    );
    await assert.rejects(
      () => runStream({ replyReserve: REPLY_STREAM_SUITE.ZeroReserve, client: REPLY_STREAM_SUITE.NotAClient }),
      { message: RequestBudget.Settings.InvalidReplyReserveMessage },
    );
  });

  it('makes no client call when the signal is already aborted', async () => {
    const controller = new AbortController();
    controller.abort();
    const { client, calls } = createStreamClient();
    await assert.rejects(
      () => runStream({ client, signal: controller.signal }),
      { name: AbortError.Settings.Name, message: AbortError.Settings.TurnMessage },
    );
    assert.equal(calls.length, REPLY_STREAM_SUITE.NoCalls);
  });

  it('throws the turn abort after the stream when the signal aborted during it', async () => {
    const controller = new AbortController();
    const { client, calls } = createStreamClient({
      chunks: TAGGED_CHUNKS,
      afterStream: () => controller.abort(),
    });
    await assert.rejects(
      () => runStream({ client, signal: controller.signal }),
      { name: AbortError.Settings.Name, message: AbortError.Settings.TurnMessage },
    );
    assert.equal(calls.length, REPLY_STREAM_SUITE.OneCall);
  });

  it('passes the trimmed model, reserve, stage, campaign and signal to the client', async () => {
    const controller = new AbortController();
    const { client, calls } = createStreamClient();
    await runStream({ client, model: REPLY_STREAM_SUITE.PaddedModel, signal: controller.signal });
    assert.equal(calls.length, REPLY_STREAM_SUITE.OneCall);
    assert.equal(calls[RUN_SUITE.First].model, REPLY_STREAM_SUITE.Model);
    assert.equal(calls[RUN_SUITE.First].maxTokens, REPLY_STREAM_SUITE.Reserve);
    assert.equal(calls[RUN_SUITE.First].stage, SpendStage.Composer);
    assert.equal(calls[RUN_SUITE.First].campaignId, REPLY_STREAM_SUITE.CampaignId);
    assert.equal(calls[RUN_SUITE.First].signal, controller.signal);
  });

  it('gives onDelta only the visible chunks', async () => {
    const received = [];
    const { client } = createStreamClient({ chunks: TAGGED_CHUNKS });
    const result = await runStream({ client, onDelta: (visibleChunk) => received.push(visibleChunk) });
    const receivedText = received.join(REPLY_STREAM_SUITE.EmptyText);
    assert.equal(receivedText, REPLY_STREAM_SUITE.VisibleText);
    assert.equal(receivedText.includes(REPLY_STREAM_SUITE.HiddenText), false);
    assert.equal(result.visible, REPLY_STREAM_SUITE.VisibleText);
  });

  it('falls back to the splitter raw when the stream returns no text', async () => {
    const { client } = createStreamClient({ chunks: [REPLY_STREAM_SUITE.StreamedRawText], result: { text: REPLY_STREAM_SUITE.EmptyText } });
    const emptyTextResult = await runStream({ client });
    assert.equal(emptyTextResult.raw, REPLY_STREAM_SUITE.StreamedRawText);

    const { client: missingTextClient } = createStreamClient({ chunks: [REPLY_STREAM_SUITE.StreamedRawText] });
    const missingTextResult = await runStream({ client: missingTextClient });
    assert.equal(missingTextResult.raw, REPLY_STREAM_SUITE.StreamedRawText);
  });

  it('prefers the returned text over the splitter raw', async () => {
    const { client } = createStreamClient({ chunks: [REPLY_STREAM_SUITE.StreamedRawText], result: { text: REPLY_STREAM_SUITE.ResultRawText } });
    const result = await runStream({ client });
    assert.equal(result.raw, REPLY_STREAM_SUITE.ResultRawText);
  });

  it('re-splits the visible text from raw when the splitter saw nothing', async () => {
    const taggedFallback = `<${REPLY_STREAM_SUITE.VisibleTag}>${REPLY_STREAM_SUITE.FallbackText}</${REPLY_STREAM_SUITE.VisibleTag}>`;
    const { client, calls } = createStreamClient({ result: { text: taggedFallback } });
    const result = await runStream({ client });
    assert.equal(calls.length, REPLY_STREAM_SUITE.OneCall);
    assert.equal(result.raw, taggedFallback);
    assert.equal(result.visible, REPLY_STREAM_SUITE.FallbackText);
  });

  it('normalises truncated and spendId and returns a frozen result', async () => {
    const { client: truncatedClient } = createStreamClient({ result: { truncated: true, spendId: REPLY_STREAM_SUITE.SpendId } });
    const truncatedResult = await runStream({ client: truncatedClient });
    assert.equal(truncatedResult.truncated, true);
    assert.equal(truncatedResult.spendId, REPLY_STREAM_SUITE.SpendId);
    assert.ok(Object.isFrozen(truncatedResult));

    const { client: bareClient } = createStreamClient();
    const bareResult = await runStream({ client: bareClient });
    assert.equal(bareResult.truncated, false);
    assert.equal(bareResult.spendId, null);

    for (const badSpendId of [REPLY_STREAM_SUITE.EmptyText, REPLY_STREAM_SUITE.NumberSpendId]) {
      const { client: badSpendClient } = createStreamClient({ result: { spendId: badSpendId } });
      const badSpendResult = await runStream({ client: badSpendClient });
      assert.equal(badSpendResult.spendId, null);
    }
  });

  it('RequestBudget.requireReplyReserve refuses a string, zero and a fraction and accepts a positive integer', () => {
    assert.throws(
      () => RequestBudget.requireReplyReserve(REPLY_STREAM_SUITE.StringReserve),
      { name: TypeError.name, message: RequestBudget.Settings.InvalidReplyReserveMessage },
    );
    assert.throws(
      () => RequestBudget.requireReplyReserve(REPLY_STREAM_SUITE.ZeroReserve),
      { name: RangeError.name, message: RequestBudget.Settings.InvalidReplyReserveMessage },
    );
    assert.throws(
      () => RequestBudget.requireReplyReserve(REPLY_STREAM_SUITE.FractionReserve),
      { name: RangeError.name, message: RequestBudget.Settings.InvalidReplyReserveMessage },
    );
    assert.doesNotThrow(() => RequestBudget.requireReplyReserve(REPLY_STREAM_SUITE.Reserve));
  });
});

describe('TurnEngine sequential turn pipeline, budgets, handoffs, styles, and failures', () => {
  const HTTP_UNAUTHORIZED = 401;
  const CONTEXT_128K = 131072;
  const CONTEXT_TIGHT = 12000;
  const CONTEXT_TINY = 3010;
  const CONTEXT_DIRECTOR_OVERFLOW = 4000;
  const MODEL_MINI = 'openai/gpt-4.1-mini';
  const MODEL_MAIN = 'openai/gpt-4.1';
  const MODEL_RECURRING_TINY = 'openai/gpt-recurring-tiny';
  const EMPTY_TEXT = TurnEngine.Settings.EmptyText;
  const HERO_GONE_TURN_300 = 'HG_TURN_300';
  const HERO_GONE_TURN_251 = 'HG_TURN_251';
  const HERO_GONE_TURN_250 = 'HG_TURN_250';
  const HERO_GONE_TURN_277 = 'HG_TURN_277';
  const HERO_GONE_TURN_276 = 'HG_TURN_276';

  /**
   * @param {Record<string, number>} contextByModel
   * @returns {Promise<import('../src/openrouter/ModelCatalog.mjs').ModelCatalog>}
   * @throws {TypeError | RangeError | Error}
   */
  async function createCatalogForModels(contextByModel) {
    const entries = Object.entries(contextByModel).map(([modelId, lengthValue]) => ({
      id: modelId,
      name: `Model ${modelId}`,
      context_length: lengthValue,
      pricing: { prompt: '0.0000003', completion: '0.0000005' },
      top_provider: { max_completion_tokens: DEFAULT_REPLY_RESERVE },
      supported_parameters: ['temperature', 'max_tokens'],
    }));
    const fakeCatalog = createFakeModelCatalog({
      modelIds: Object.keys(contextByModel),
      answerList: () => new Response(JSON.stringify({ data: entries }), {
        status: 200,
        headers: { 'content-type': 'application/json' },
      }),
    });
    await fakeCatalog.catalog.listModels();
    return fakeCatalog.catalog;
  }

  /**
   * @param {{payload: {messages: ReadonlyArray<{content: string}>}}} callRecord
   * @returns {string}
   */
  function combinedPromptText(callRecord) {
    return callRecord.payload.messages.map((message) => message.content).join('\n');
  }

  /**
   * @param {{store: SqliteStore, campaign: object}} world
   * @param {ReadonlyArray<string>} ruleIds
   * @param {boolean} enabled
   * @returns {void}
   * @throws {Error}
   */
  function switchRules(world, ruleIds, enabled) {
    world.store.updateCampaign(world.campaign.id, {
      rules: ruleIds.map((ruleId) => ({ ruleId, enabled })),
    });
  }

  const RULES_SUITE = Object.freeze({
    Models: Object.freeze({ director: 'openai/rules-director', composer: 'openai/rules-narrator' }),
    StageOrder: Object.freeze([RuleStage.Director, RuleStage.Narrator, RuleStage.Character, RuleStage.Character]),
    NarratorCallIndex: 1,
    CharacterCallIndex: 2,
    RunsPerWorld: 2,
    PlayerText: 'Rules check.',
    NarratorDirective: 'Settle the room.',
    BeatGoal: 'Answer plainly.',
    NarrationText: 'Rain taps the shutters.',
    ReplyText: '*She nods.*',
    StrictRulesHeading: 'Strict rules:',
    SceneStylesHeading: 'Scene styles for <style>:',
    DirectorRuleId: 'D2',
    NarratorRuleId: 'N6',
    SoloOnlyDirectorId: 'D10',
    SoloOnlyNarratorId: 'N14',
    CharacterRuleId: 'C8',
    SharedRuleId: 'W1',
    StyleRuleId: 'T1',
    LongWord: 'padding ',
    LongRepeat: 1500,
    MarginDivisor: 2,
    HttpOk: 200,
    TurnsPassed: 2,
    DirectorOnlyCalls: 1,
    SkippedCharacters: 1,
  });
  const LONG_TEXT = RULES_SUITE.LongWord.repeat(RULES_SUITE.LongRepeat);

  /**
   * @returns {{store: SqliteStore, campaign: object, frost: object, lize: object, collette: object}}
   * @throws {Error}
   */
  function openRulesWorld() {
    const world = createWorldFixture({ pedantEnabled: false, models: RULES_SUITE.Models });
    world.store.updateCampaign(world.campaign.id, {
      sceneState: { ...world.campaign.sceneState, presentIds: [world.frost.id, world.lize.id, world.collette.id] },
    });
    return world;
  }

  /**
   * @param {string} ruleId
   * @param {boolean} enabled
   * @returns {{store: SqliteStore, campaign: object, frost: object, lize: object, collette: object}}
   * @throws {Error}
   */
  function openLongRuleWorld(ruleId, enabled) {
    const world = openRulesWorld();
    world.store.updateCampaign(world.campaign.id, { rules: [{ ruleId, text: LONG_TEXT, enabled }] });
    return world;
  }

  /**
   * @param {SqliteStore} store
   * @param {ReadonlyArray<{content: string}>} messages
   * @param {number} charsPerToken
   * @returns {{tokens: number, budget: object}}
   * @throws {Error}
   */
  function measureMessages(store, messages, charsPerToken) {
    const budget = RequestBudget.create({
      contextLength: null,
      replyReserve: store.getSettings().replyReserve,
      charsPerToken,
    });
    return { tokens: messages.reduce((total, message) => total + budget.estimate(message.content), 0), budget };
  }

  /**
   * @param {{store: SqliteStore}} world
   * @param {{text: string}} entry
   * @param {Record<string, {tokens: number, budget: object}>} measure
   * @param {string} key
   * @returns {(context: {payload: {model: string, messages: ReadonlyArray<{content: string}>}}) => Response}
   * @throws {Error}
   */
  function measuredStream(world, entry, measure, key) {
    return ({ payload }) => {
      measure[key] = measureMessages(
        world.store,
        payload.messages,
        RequestBudget.charsPerToken({ store: world.store, model: payload.model }),
      );
      return new Response(buildSseStream(entry.text), { status: RULES_SUITE.HttpOk, headers: SSE_HEADERS });
    };
  }

  /**
   * @param {{store: SqliteStore, frost: object, lize: object, collette: object}} world
   * @param {Record<string, {tokens: number, budget: object}>} measure
   * @returns {Array<object | Function>}
   * @throws {Error}
   */
  function buildRulesHandlers(world, measure) {
    const brainEntry = buildBrainStreamEntry({ reply: RULES_SUITE.ReplyText });
    return [
      {
        text: buildTaggedDirectorPlan({
          presentSlugs: [world.frost.slug, world.lize.slug, world.collette.slug],
          pacing: Director.Settings.Pacing.GroupBanter,
          responders: [world.lize, world.collette].map((character) => ({
            slug: character.slug,
            beatGoal: RULES_SUITE.BeatGoal,
          })),
          narratorDirective: RULES_SUITE.NarratorDirective,
        }),
        usage: (payload) => ({
          ...RUN_SUITE.Http.Usage,
          prompt_tokens: Math.ceil(
            payload.messages.reduce((total, message) => total + message.content.length, RUN_SUITE.None) / RequestBudget.StartingCharsPerToken,
          ),
        }),
      },
      measuredStream(world, buildNarratorStreamEntry(RULES_SUITE.NarrationText), measure, RuleStage.Narrator),
      measuredStream(world, brainEntry, measure, RuleStage.Character),
      brainEntry,
    ];
  }

  /**
   * @param {{store: SqliteStore, frost: object, lize: object, collette: object}} world
   * @param {Array<object | Function>} handlers
   * @param {Record<string, number | null>} [contextLengths]
   * @returns {{engine: TurnEngine, calls: Array<{payload: object}>}}
   * @throws {Error}
   */
  function openRulesEngine(world, handlers, contextLengths = {}) {
    const { client, calls } = createScriptedClient(handlers, { store: world.store });
    const engine = new TurnEngine({
      store: world.store,
      client,
      scribeService: new ScribeService({ store: world.store }),
      modelCatalog: createContextCatalog(contextLengths),
    });
    return { engine, calls };
  }

  /**
   * @param {() => {store: SqliteStore, campaign: object, frost: object, lize: object, collette: object}} openWorld
   * @param {Record<string, number | null>} contextLengths
   * @param {(context: {world: object, engine: TurnEngine, calls: Array<{payload: object}>}) => Promise<void>} body
   * @returns {Promise<void>}
   * @throws {Error}
   */
  async function withSizedWorld(openWorld, contextLengths, body) {
    const world = openWorld();
    try {
      const { engine, calls } = openRulesEngine(world, buildRulesHandlers(world, {}), contextLengths);
      await body({ world, engine, calls });
    } finally {
      world.store.close();
    }
  }

  /**
   * @param {() => {store: SqliteStore, campaign: object, frost: object, lize: object, collette: object}} openWorld
   * @returns {Promise<{director: {tokens: number, budget: object}, narrator: {tokens: number, budget: object}, character: {tokens: number, budget: object}, replyReserve: number}>}
   * @throws {Error}
   */
  async function runPilot(openWorld) {
    const world = openWorld();
    try {
      const measure = {};
      const { engine, calls } = openRulesEngine(world, buildRulesHandlers(world, measure));
      await engine.runTurn({ campaignId: world.campaign.id, text: RULES_SUITE.PlayerText });
      return {
        ...measure,
        [RuleStage.Director]: measureMessages(
          world.store,
          calls[RUN_SUITE.First].payload.messages,
          RequestBudget.StartingCharsPerToken,
        ),
        replyReserve: world.store.getSettings().replyReserve,
      };
    } finally {
      world.store.close();
    }
  }

  /**
   * @param {{replyReserve: number}} pilot
   * @param {{tokens: number, budget: object}} measured
   * @returns {number}
   */
  function sizedContext(pilot, measured) {
    const marginTokens = Math.floor(measured.budget.estimate(LONG_TEXT) / RULES_SUITE.MarginDivisor);
    return measured.tokens + pilot.replyReserve + marginTokens;
  }

  /**
   * @param {string} label
   * @param {string} model
   * @returns {string}
   */
  function overflowMessage(label, model) {
    return `${OVERFLOW_LEAD}${label}${OVERFLOW_MIDDLE}${model}${OVERFLOW_END}`;
  }

  /**
   * @param {() => {store: SqliteStore, campaign: object, frost: object, lize: object, collette: object}} openControlWorld
   * @param {() => {store: SqliteStore, campaign: object, frost: object, lize: object, collette: object}} openLongWorld
   * @returns {Promise<void>}
   * @throws {Error}
   */
  async function expectDirectorOverflow(openControlWorld, openLongWorld) {
    const pilot = await runPilot(openControlWorld);
    const contextLengths = { [RULES_SUITE.Models.director]: sizedContext(pilot, pilot[RuleStage.Director]) };
    await withSizedWorld(openControlWorld, contextLengths, async ({ world, engine, calls }) => {
      await engine.runTurn({ campaignId: world.campaign.id, text: RULES_SUITE.PlayerText });
      assert.equal(calls.length, RULES_SUITE.StageOrder.length);
    });
    await withSizedWorld(openLongWorld, contextLengths, async ({ world, engine, calls }) => {
      await assert.rejects(
        () => engine.runTurn({ campaignId: world.campaign.id, text: RULES_SUITE.PlayerText }),
        { message: overflowMessage(RuleStage.label(RuleStage.Director), RULES_SUITE.Models.director) },
      );
      assert.equal(calls.length, 0);
      assert.equal(world.store.listTurns(world.campaign.id).total, 0);
    });
  }

  /**
   * @param {() => {store: SqliteStore, campaign: object, frost: object, lize: object, collette: object}} openControlWorld
   * @param {() => {store: SqliteStore, campaign: object, frost: object, lize: object, collette: object}} openLongWorld
   * @returns {Promise<void>}
   * @throws {Error}
   */
  async function expectNarratorOverflow(openControlWorld, openLongWorld) {
    const pilot = await runPilot(openControlWorld);
    const contextLengths = { [RULES_SUITE.Models.composer]: sizedContext(pilot, pilot[RuleStage.Narrator]) };
    await withSizedWorld(openControlWorld, contextLengths, async ({ world, engine, calls }) => {
      await engine.runTurn({ campaignId: world.campaign.id, text: RULES_SUITE.PlayerText });
      assert.equal(calls.length, RULES_SUITE.StageOrder.length);
    });
    await withSizedWorld(openLongWorld, contextLengths, async ({ world, engine, calls }) => {
      await assert.rejects(
        () => engine.runTurn({ campaignId: world.campaign.id, text: RULES_SUITE.PlayerText }),
        { message: overflowMessage(SpeakerType.label(SpeakerType.Narrator), RULES_SUITE.Models.composer) },
      );
      assert.equal(calls.length, RULES_SUITE.DirectorOnlyCalls);
      assert.equal(world.store.listTurns(world.campaign.id).total, 0);
    });
  }

  /**
   * @param {() => {store: SqliteStore, campaign: object, frost: object, lize: object, collette: object}} openControlWorld
   * @param {() => {store: SqliteStore, campaign: object, frost: object, lize: object, collette: object}} openLongWorld
   * @returns {Promise<void>}
   * @throws {Error}
   */
  async function expectCharacterSkipped(openControlWorld, openLongWorld) {
    const pilot = await runPilot(openControlWorld);
    const contextLengths = { [MODEL_MAIN]: sizedContext(pilot, pilot[RuleStage.Character]) };
    await withSizedWorld(openControlWorld, contextLengths, async ({ world, engine, calls }) => {
      const controlEvents = [];
      const controlTurn = await engine.runTurn({
        campaignId: world.campaign.id,
        text: RULES_SUITE.PlayerText,
        emit: (eventItem) => {
          controlEvents.push(eventItem);
        },
      });
      assert.equal(controlEvents.some((item) => item.event === TurnEngine.Settings.Event.Warning), false);
      assert.deepEqual(
        controlTurn.assistantTurn.beats.map((beat) => beat.speakerName),
        [TurnEngine.Settings.NarratorLabel, world.lize.name, world.collette.name],
      );
      assert.equal(calls.length, RULES_SUITE.StageOrder.length);
    });
    await withSizedWorld(openLongWorld, contextLengths, async ({ world, engine, calls }) => {
      const events = [];
      const committed = await engine.runTurn({
        campaignId: world.campaign.id,
        text: RULES_SUITE.PlayerText,
        emit: (eventItem) => {
          events.push(eventItem);
        },
      });
      const warnings = events.filter((item) => item.event === TurnEngine.Settings.Event.Warning);
      assert.equal(warnings.length, RULES_SUITE.SkippedCharacters);
      assert.equal(warnings[RUN_SUITE.First].data.stage, SpendStage.Mind);
      assert.equal(
        warnings[RUN_SUITE.First].data.message,
        `${world.lize.name}${TurnEngine.Settings.FailedInfix}${overflowMessage(world.lize.name, MODEL_MAIN)}`,
      );
      assert.deepEqual(
        committed.assistantTurn.beats.map((beat) => beat.speakerName),
        [TurnEngine.Settings.NarratorLabel, world.collette.name],
      );
      assert.equal(calls.length, RULES_SUITE.StageOrder.length - RULES_SUITE.SkippedCharacters);
      assert.equal(world.store.listTurns(world.campaign.id).total, RULES_SUITE.TurnsPassed);
    });
  }

  /**
   * @param {{store: SqliteStore, campaign: object, frost: object, lize: object, extraWitnessIds?: readonly string[], turnCount: number, bodyChars: number, markerPrefix: string}} options
   * @returns {void}
   * @throws {TypeError | RangeError | Error}
   */
  function importScaledHistory({ store, campaign, frost, lize, extraWitnessIds = [], turnCount, bodyChars, markerPrefix }) {
    const witnessIds = [frost.id, lize.id, ...extraWitnessIds];
    const sceneState = { ...campaign.sceneState, presentIds: witnessIds };
    const rows = Array.from({ length: turnCount }, (unusedSlot, index) => {
      const turnNumber = index + 1;
      const isPlayerTurn = turnNumber % 2 === 1;
      const marker = `${markerPrefix}_${String(turnNumber).padStart(3, '0')}: `;
      const body = `${marker}${'x'.repeat(Math.max(0, bodyChars - marker.length))}`;
      return {
        role: isPlayerTurn ? TurnRole.User : TurnRole.Assistant,
        mode: TurnMode.Normal,
        rawText: body,
        sceneNumber: 1,
        witnessIds,
        sceneStateBefore: sceneState,
        sceneStateAfter: sceneState,
        beats: [
          {
            speakerType: isPlayerTurn ? SpeakerType.Player : SpeakerType.Character,
            characterId: isPlayerTurn ? frost.id : lize.id,
            speakerName: isPlayerTurn ? frost.name : lize.name,
            text: body,
            witnessIds,
          },
        ],
      };
    });
    store.importTurns(campaign.id, rows);
  }

  it('bounds Hero-Gone-scale 300-turn history under ModelCatalog 131072 and trims actively under tight 12000', async () => {
    const largeFixture = createWorldFixture({ pedantEnabled: false });
    try {
      const { store, campaign, frost, lize, collette } = largeFixture;
      store.updateCampaign(campaign.id, {
        sceneState: {
          ...campaign.sceneState,
          presentIds: [frost.id, lize.id, collette.id],
        },
      });
      importScaledHistory({
        store,
        campaign,
        frost,
        lize,
        extraWitnessIds: [collette.id],
        turnCount: 300,
        bodyChars: 900,
        markerPrefix: 'HG_TURN',
      });

      const log = ScribeLogCore.create();
      let scribeState = ScribeReplay.run(log, []);
      for (const character of [frost, lize, collette]) {
        ScribeLogCore.syncCharacterSubject(log, scribeState, {
          subjectId: character.scribeSubjectId,
          name: character.name,
          aliases: character.aliases,
        });
        scribeState = ScribeReplay.run(log, []);
      }
      ScribeLogCore.rule(log, scribeState, {
        type: ScribeLogCore.Ruling.AddFact,
        subject: lize.scribeSubjectId,
        category: ScribeCategory.Names.Hair,
        target: null,
        text: 'chestnut braided',
        hidden: false,
        cite: null,
        position: 0,
        decided: true,
      });
      store.saveScribeBook(campaign.id, { bookJson: JSON.stringify(log), lastTurnSeq: 0, dirty: false });

      const largeCatalog = await createCatalogForModels({
        [MODEL_MINI]: CONTEXT_128K,
        [MODEL_MAIN]: CONTEXT_128K,
      });
      const { client: largeClient, calls: largeCalls } = createScriptedClient([
        {
          text: buildTaggedDirectorPlan({
            presentSlugs: ['frost', 'lize', 'collette'],
            pacing: Director.Settings.Pacing.GroupBanter,
            responders: [
              { slug: 'lize', beatGoal: 'Answer' },
              { slug: 'collette', beatGoal: 'Answer' },
            ],
            narratorDirective: 'Settle into evening.',
          }),
        },
        buildNarratorStreamEntry('Lampposts flicker down the cobbles.'),
        buildBrainStreamEntry({ thoughts: 'Quiet.', reply: '*Lize warms her hands.*' }),
        buildBrainStreamEntry({ thoughts: 'Ready.', reply: '*Collette leans near.*' }),
      ], { store });

      const largeEngine = new TurnEngine({
        store,
        client: largeClient,
        scribeService: new ScribeService({ store }),
        modelCatalog: largeCatalog,
      });
      await largeEngine.runTurn({
        campaignId: campaign.id,
        text: 'Evening settles.',
      });

      const largeBudget = RequestBudget.create({
        contextLength: CONTEXT_128K,
        replyReserve: DEFAULT_REPLY_RESERVE,
        charsPerToken: RequestBudget.StartingCharsPerToken,
      });
      assert.equal(largeCalls.length, 4);
      for (const callItem of largeCalls) {
        const promptTokens = callItem.payload.messages.reduce(
          (total, message) => total + largeBudget.estimate(message.content),
          0,
        );
        assert.equal(promptTokens <= largeBudget.limitTokens, true);
      }

      const lizePrompt = combinedPromptText(largeCalls[2]);
      const collettePrompt = combinedPromptText(largeCalls[3]);
      assert.equal(lizePrompt.includes(HERO_GONE_TURN_300), true);
      assert.equal(lizePrompt.includes(HERO_GONE_TURN_251), true);
      assert.equal(lizePrompt.includes(HERO_GONE_TURN_250), false);
      assert.equal(collettePrompt.includes(HERO_GONE_TURN_300), true);
      assert.equal(collettePrompt.includes(HERO_GONE_TURN_277), true);
      assert.equal(collettePrompt.includes(HERO_GONE_TURN_276), false);
    } finally {
      largeFixture.store.close();
    }

    const tightFixture = createWorldFixture({ pedantEnabled: false });
    try {
      const { store, campaign, frost, lize } = tightFixture;
      store.updateCampaign(campaign.id, {
        sceneState: {
          ...campaign.sceneState,
          presentIds: [frost.id, lize.id],
        },
      });
      importScaledHistory({
        store,
        campaign,
        frost,
        lize,
        turnCount: 30,
        bodyChars: 3000,
        markerPrefix: 'TIGHT_TURN',
      });

      const tightCatalog = await createCatalogForModels({
        [MODEL_MINI]: CONTEXT_TIGHT,
        [MODEL_MAIN]: CONTEXT_TIGHT,
      });
      const tightUsage = { prompt_tokens: 9000, completion_tokens: 40, cost: 0.0011 };
      const { client: tightClient, calls: tightCalls } = createScriptedClient([
        {
          text: buildTaggedDirectorPlan({
            presentSlugs: ['frost', 'lize'],
            pacing: Director.Settings.Pacing.FocusedOne,
            responders: [{ slug: 'lize', beatGoal: 'Answer' }],
            narratorDirective: 'Check tight window.',
          }),
          usage: tightUsage,
        },
        buildNarratorStreamEntry('Cold wind crosses the threshold.', { usage: tightUsage }),
        buildBrainStreamEntry({ thoughts: 'Tight.', reply: '*Lize nods once.*', usage: tightUsage }),
      ], { store });

      const tightEngine = new TurnEngine({
        store,
        client: tightClient,
        scribeService: new ScribeService({ store }),
        modelCatalog: tightCatalog,
      });
      await tightEngine.runTurn({
        campaignId: campaign.id,
        text: 'Watch closely.',
      });

      const tightBudget = RequestBudget.create({
        contextLength: CONTEXT_TIGHT,
        replyReserve: DEFAULT_REPLY_RESERVE,
        charsPerToken: RequestBudget.StartingCharsPerToken,
      });
      assert.equal(tightCalls.length, 3);
      for (const callItem of tightCalls) {
        const promptTokens = callItem.payload.messages.reduce(
          (total, message) => total + tightBudget.estimate(message.content),
          0,
        );
        assert.equal(promptTokens <= tightBudget.limitTokens, true);
      }
      for (const callItem of tightCalls) {
        const prompt = combinedPromptText(callItem);
        assert.equal(prompt.includes('TIGHT_TURN_001'), false);
        assert.equal(prompt.includes('TIGHT_TURN_030'), true);
      }
    } finally {
      tightFixture.store.close();
    }
  });

  it('stacks sequential boxes in <this_turn> and never leaks thoughts across consecutive turns', async () => {
    const fixture = createWorldFixture({ pedantEnabled: false });
    try {
      const { store, campaign, frost, lize, collette } = fixture;
      store.updateCampaign(campaign.id, {
        sceneState: {
          ...campaign.sceneState,
          presentIds: [frost.id, lize.id, collette.id],
        },
      });
      const catalog = await createCatalogForModels({ [MODEL_MINI]: CONTEXT_128K, [MODEL_MAIN]: CONTEXT_128K });
      const { client, calls } = createScriptedClient([
        {
          text: buildTaggedDirectorPlan({
            presentSlugs: ['frost', 'lize', 'collette'],
            pacing: Director.Settings.Pacing.GroupBanter,
            responders: [
              { slug: 'lize', beatGoal: 'Answer first' },
              { slug: 'collette', beatGoal: 'Answer second' },
            ],
            narratorDirective: 'Rain patters at the window.',
          }),
        },
        buildNarratorStreamEntry('Mist curls against the sill.'),
        buildBrainStreamEntry({ thoughts: 'LIZE_SECRET_THOUGHT_T1', reply: '*Lize warms the kettle.*' }),
        buildBrainStreamEntry({ thoughts: 'COLLETTE_SECRET_THOUGHT_T1', reply: '"Pour me half a cup."' }),
        {
          text: buildTaggedDirectorPlan({
            presentSlugs: ['frost', 'lize', 'collette'],
            pacing: Director.Settings.Pacing.GroupBanter,
            responders: [
              { slug: 'lize', beatGoal: 'Continue' },
              { slug: 'collette', beatGoal: 'Continue' },
            ],
            narratorDirective: EMPTY_TEXT,
          }),
        },
        buildBrainStreamEntry({ thoughts: 'LIZE_SECRET_THOUGHT_T2', reply: '*Lize pours two mugs.*' }),
        buildBrainStreamEntry({ thoughts: 'COLLETTE_SECRET_THOUGHT_T2', reply: '"Thank you."' }),
      ], { store });

      const engine = new TurnEngine({
        store,
        client,
        scribeService: new ScribeService({ store }),
        modelCatalog: catalog,
      });

      const eventsTurnOne = [];
      await engine.runTurn({
        campaignId: campaign.id,
        text: 'Tea is cold.',
        emit: (eventItem) => {
          eventsTurnOne.push(eventItem);
        },
      });

      const phaseSequence = eventsTurnOne
        .filter((item) => item.event === TurnEngine.Settings.Event.Phase)
        .map((item) => (item.data.slug ? `${item.data.phase}:${item.data.slug}` : item.data.phase));
      assert.deepEqual(phaseSequence, [
        TurnEngine.Settings.Phase.Directing,
        TurnEngine.Settings.Phase.DirectorDone,
        TurnEngine.Settings.Phase.Narrating,
        `${TurnEngine.Settings.Phase.Replying}:${lize.slug}`,
        `${TurnEngine.Settings.Phase.Replying}:${collette.slug}`,
      ]);

      const collettePromptTurnOne = combinedPromptText(calls[3]);
      assert.equal(collettePromptTurnOne.includes('Frost: Tea is cold.'), true);
      assert.equal(collettePromptTurnOne.includes('Narrator: Mist curls against the sill.'), true);
      assert.equal(collettePromptTurnOne.includes('Lize: *Lize warms the kettle.*'), true);
      assert.equal(collettePromptTurnOne.includes('LIZE_SECRET_THOUGHT_T1'), false);

      await engine.runTurn({
        campaignId: campaign.id,
        text: 'Another round?',
      });

      const [, , , , directorTurnTwo, lizeTurnTwo, colletteTurnTwo] = calls;
      const directorPromptTurnTwo = combinedPromptText(directorTurnTwo);
      assert.equal(directorPromptTurnTwo.includes('LIZE_SECRET_THOUGHT_T1'), false);
      assert.equal(directorPromptTurnTwo.includes('COLLETTE_SECRET_THOUGHT_T1'), false);

      NarratorMessageShape.assertAlternates(lizeTurnTwo.payload.messages);
      const lizePromptTurnTwo = combinedPromptText(lizeTurnTwo);
      assert.equal(lizePromptTurnTwo.includes('LIZE_SECRET_THOUGHT_T1'), true);
      assert.equal(lizePromptTurnTwo.includes('COLLETTE_SECRET_THOUGHT_T1'), false);
      assert.equal(lizePromptTurnTwo.includes('*Lize warms the kettle.*'), true);

      NarratorMessageShape.assertAlternates(colletteTurnTwo.payload.messages);
      const collettePromptTurnTwo = combinedPromptText(colletteTurnTwo);
      assert.equal(collettePromptTurnTwo.includes('LIZE_SECRET_THOUGHT_T1'), false);
      assert.equal(collettePromptTurnTwo.includes('COLLETTE_SECRET_THOUGHT_T1'), true);
      assert.equal(collettePromptTurnTwo.includes('*Lize warms the kettle.*'), true);
    } finally {
      fixture.store.close();
    }
  });

  it('forces Narrator on mid-turn arrival with empty directive and uses DefaultSceneDirection on silent NarratorOnly', async () => {
    const fixture = createWorldFixture({ pedantEnabled: false });
    try {
      const { store, campaign, frost, lize, maya } = fixture;
      store.updateCampaign(campaign.id, {
        sceneState: {
          ...campaign.sceneState,
          sceneType: SceneType.Public,
          presentIds: [frost.id, lize.id],
        },
      });
      const catalog = await createCatalogForModels({ [MODEL_MINI]: CONTEXT_128K, [MODEL_MAIN]: CONTEXT_128K });
      const { client, calls } = createScriptedClient([
        {
          text: buildTaggedDirectorPlan({
            sceneType: SceneType.Public,
            sceneChanged: false,
            presentSlugs: ['frost', 'lize', 'maya'],
            pacing: Director.Settings.Pacing.GroupBanter,
            responders: [
              { slug: 'lize', beatGoal: 'Answer Frost' },
              { slug: 'maya', beatGoal: 'Enter and greet' },
            ],
            narratorDirective: EMPTY_TEXT,
          }),
        },
        buildNarratorStreamEntry('Maya unlatches the tavern door.'),
        buildBrainStreamEntry({ thoughts: 'Be brief.', reply: '*Lize taps her sleeve.*' }),
        buildBrainStreamEntry({ thoughts: 'Just got here.', reply: '"Am I interrupting?"' }),
        {
          text: buildTaggedDirectorPlan({
            sceneType: SceneType.Public,
            sceneChanged: false,
            presentSlugs: ['frost', 'lize', 'maya'],
            pacing: Director.Settings.Pacing.NarratorOnly,
            responders: [],
            narratorDirective: EMPTY_TEXT,
          }),
        },
        buildNarratorStreamEntry('Hearth embers settle cleanly.'),
      ], { store });

      const engine = new TurnEngine({
        store,
        client,
        scribeService: new ScribeService({ store }),
        modelCatalog: catalog,
      });

      const arrivalResult = await engine.runTurn({
        campaignId: campaign.id,
        text: 'Secret pre-arrival message.',
      });

      const narratorDirectionPrompt = combinedPromptText(calls[1]);
      assert.equal(narratorDirectionPrompt.includes(maya.name), true);
      const lizePrompt = combinedPromptText(calls[2]);
      assert.equal(lizePrompt.includes('Frost: Secret pre-arrival message.'), true);
      const mayaFinalUser = NarratorMessageShape.finalUserContent(calls[3].payload.messages);
      assert.equal(mayaFinalUser.includes('Secret pre-arrival message.'), false);
      assert.equal(mayaFinalUser.endsWith('Narrator: Maya unlatches the tavern door.\nLize: *Lize taps her sleeve.*'), true);
      assert.equal(arrivalResult.userTurn.witnessIds.includes(maya.id), false);
      for (const assistantBeat of arrivalResult.assistantTurn.beats) {
        assert.equal(assistantBeat.witnessIds.includes(maya.id), true);
      }

      const narratorOnlyResult = await engine.runTurn({
        campaignId: campaign.id,
        text: 'We listen to the quiet.',
      });
      const silentDirectionPrompt = combinedPromptText(calls[5]);
      assert.equal(silentDirectionPrompt.includes(TurnEngine.Settings.DefaultSceneDirection), true);
      assert.equal(narratorOnlyResult.assistantTurn.beats.length, 1);
      assert.equal(narratorOnlyResult.assistantTurn.beats[0].speakerType, SpeakerType.Narrator);
    } finally {
      fixture.store.close();
    }
  });

  it('filters <next> handoffs across exclusions, aliases, remote speakers, reacting slug, and maxRepliesPerCharacter', async () => {
    const fixture = createWorldFixture({ pedantEnabled: false });
    try {
      const { store, campaign, frost, lize, collette, viola, mirra, kira } = fixture;
      store.updateSettings({ maxRepliesPerCharacter: 2 });
      store.updateCharacter(campaign.id, frost.id, { aliases: ['Captain'] });
      store.updateCharacter(campaign.id, collette.id, { aliases: ['Cookie'] });
      store.updateCampaign(campaign.id, {
        sceneState: {
          ...campaign.sceneState,
          sceneType: SceneType.Public,
          presentIds: [frost.id, lize.id, collette.id, mirra.id, kira.id],
          remoteIds: [viola.id],
        },
      });
      const catalog = await createCatalogForModels({ [MODEL_MINI]: CONTEXT_128K, [MODEL_MAIN]: CONTEXT_128K });

      const { client, calls } = createScriptedClient([
        {
          text: buildTaggedDirectorPlan({
            sceneType: SceneType.Public,
            presentSlugs: ['frost', 'lize', 'collette', 'mirra', 'kira'],
            remoteSlugs: ['viola'],
            pacing: Director.Settings.Pacing.GroupBanter,
            responders: [
              { slug: 'lize', beatGoal: 'Check absent' },
              { slug: 'collette', beatGoal: 'Check player name' },
              { slug: 'mirra', beatGoal: 'Check player alias' },
              { slug: 'kira', beatGoal: 'Check self' },
            ],
            narratorDirective: EMPTY_TEXT,
          }),
        },
        buildBrainStreamEntry({ thoughts: 'One', reply: 'Maya?', next: 'maya' }),
        buildBrainStreamEntry({ thoughts: 'Two', reply: 'Frost?', next: 'Frost' }),
        buildBrainStreamEntry({ thoughts: 'Three', reply: 'Captain?', next: 'Captain' }),
        buildBrainStreamEntry({ thoughts: 'Four', reply: 'Myself?', next: 'kira' }),

        {
          text: buildTaggedDirectorPlan({
            sceneType: SceneType.Public,
            presentSlugs: ['frost', 'lize', 'collette', 'mirra', 'kira'],
            remoteSlugs: ['viola'],
            pacing: Director.Settings.Pacing.GroupBanter,
            responders: [
              { slug: 'lize', beatGoal: 'Point to Collette' },
              { slug: 'collette', beatGoal: 'Call Viola' },
            ],
            narratorDirective: EMPTY_TEXT,
          }),
        },
        buildBrainStreamEntry({ thoughts: 'Already queued', reply: 'Collette!', next: 'collette' }),
        buildBrainStreamEntry({ thoughts: 'Call remote', reply: 'Viola on wire!', next: 'viola' }),
        buildBrainStreamEntry({ thoughts: 'Reply by alias', reply: 'Cookie, clarify.', next: 'Cookie' }),
        buildBrainStreamEntry({ thoughts: 'Stop', reply: 'Clear.', next: CharacterBrain.Settings.NextNone }),

        {
          text: buildTaggedDirectorPlan({
            sceneType: SceneType.Public,
            presentSlugs: ['frost', 'lize', 'collette', 'mirra', 'kira'],
            remoteSlugs: ['viola'],
            pacing: Director.Settings.Pacing.FocusedOne,
            responders: [{ slug: 'lize', beatGoal: 'Open cap loop' }],
            narratorDirective: EMPTY_TEXT,
          }),
        },
        buildBrainStreamEntry({ thoughts: 'L1', reply: 'Lize turn 1.', next: 'collette' }),
        buildBrainStreamEntry({ thoughts: 'C1', reply: 'Collette turn 1.', next: 'lize' }),
        buildBrainStreamEntry({ thoughts: 'L2', reply: 'Lize turn 2.', next: 'collette' }),
        buildBrainStreamEntry({ thoughts: 'C2', reply: 'Collette turn 2.', next: 'lize' }),
      ], { store });

      const engine = new TurnEngine({
        store,
        client,
        scribeService: new ScribeService({ store }),
        modelCatalog: catalog,
      });

      const exclusionTurn = await engine.runTurn({ campaignId: campaign.id, text: 'Test exclusions.' });
      assert.equal(exclusionTurn.assistantTurn.beats.length, 4);
      assert.equal(calls.length, 5);

      const remoteAndAliasTurn = await engine.runTurn({ campaignId: campaign.id, text: 'Relay check.' });
      assert.deepEqual(
        remoteAndAliasTurn.assistantTurn.beats.map((beat) => beat.speakerName),
        [lize.name, collette.name, viola.name, collette.name],
      );
      assert.equal(calls.length, 10);
      assert.equal(
        NarratorMessageShape.stageNoteBody(NarratorMessageShape.finalUserContent(calls[8].payload.messages)).includes(
          `${CharacterBrain.Settings.ReactingPrefix}${collette.slug}`,
        ),
        true,
      );
      assert.equal(
        NarratorMessageShape.stageNoteBody(NarratorMessageShape.finalUserContent(calls[9].payload.messages)).includes(
          `${CharacterBrain.Settings.ReactingPrefix}${viola.slug}`,
        ),
        true,
      );

      const capTurn = await engine.runTurn({ campaignId: campaign.id, text: 'Bounce back and forth.' });
      assert.deepEqual(
        capTurn.assistantTurn.beats.map((beat) => beat.speakerName),
        [lize.name, collette.name, lize.name, collette.name],
      );
      assert.equal(calls.length, 15);
    } finally {
      fixture.store.close();
    }
  });

  it('rejects before DB mutation when the Narrator mandatory prompt exceeds budget and drops only the Brain box that cannot fit', async () => {
    const narratorFixture = createWorldFixture({ pedantEnabled: false });
    try {
      const { store, campaign, frost, lize } = narratorFixture;
      store.updateCampaign(campaign.id, {
        sceneState: { ...campaign.sceneState, presentIds: [frost.id, lize.id] },
      });
      const narratorTightCatalog = await createCatalogForModels({
        [MODEL_MINI]: CONTEXT_128K,
        [MODEL_MAIN]: CONTEXT_TINY,
      });
      const { client } = createScriptedClient([
        {
          text: buildTaggedDirectorPlan({
            presentSlugs: ['frost', 'lize'],
            pacing: Director.Settings.Pacing.NarratorOnly,
            narratorDirective: 'Narrator mandatory check.',
          }),
        },
      ], { store });
      const engine = new TurnEngine({
        store,
        client,
        scribeService: new ScribeService({ store }),
        modelCatalog: narratorTightCatalog,
      });

      await assert.rejects(
        () => engine.runTurn({ campaignId: campaign.id, text: 'Test Narrator overflow.' }),
        (error) => error instanceof Error && error.message.includes(SpeakerType.label(SpeakerType.Narrator)) && error.message.includes(MODEL_MAIN),
      );
      assert.equal(store.listTurns(campaign.id).total, 0);
      assert.deepEqual(store.getCampaign(campaign.id).sceneState.presentIds, [frost.id, lize.id]);
    } finally {
      narratorFixture.store.close();
    }

    const brainFixture = createWorldFixture({
      pedantEnabled: false,
      models: { composer: MODEL_MAIN, main: MODEL_MAIN, recurring: MODEL_RECURRING_TINY },
    });
    try {
      const { store, campaign, frost, lize, collette } = brainFixture;
      store.updateCampaign(campaign.id, {
        sceneState: { ...campaign.sceneState, presentIds: [frost.id, lize.id, collette.id] },
      });
      const brainTightCatalog = await createCatalogForModels({
        [MODEL_MINI]: CONTEXT_128K,
        [MODEL_MAIN]: CONTEXT_128K,
        [MODEL_RECURRING_TINY]: CONTEXT_TINY,
      });
      const utcDay = new Date().toISOString().slice(0, 10);
      const spendBefore = store.getDailySpend(utcDay).callCount;
      const { client } = createScriptedClient([
        {
          text: buildTaggedDirectorPlan({
            presentSlugs: ['frost', 'lize', 'collette'],
            pacing: Director.Settings.Pacing.GroupBanter,
            responders: [
              { slug: 'lize', beatGoal: 'Answer first' },
              { slug: 'collette', beatGoal: 'Overflow mandatory' },
            ],
            narratorDirective: EMPTY_TEXT,
          }),
        },
        buildBrainStreamEntry({ thoughts: 'Ok.', reply: '*Lize answers calmly.*' }),
      ], { store });
      const engine = new TurnEngine({
        store,
        client,
        scribeService: new ScribeService({ store }),
        modelCatalog: brainTightCatalog,
      });

      const brainOverflowEvents = [];
      const brainOverflowResult = await engine.runTurn({
        campaignId: campaign.id,
        text: 'Test Brain overflow.',
        emit: (eventItem) => {
          brainOverflowEvents.push(eventItem);
        },
      });
      const brainOverflowWarnings = brainOverflowEvents.filter((item) => item.event === TurnEngine.Settings.Event.Warning);
      assert.equal(brainOverflowWarnings.length, 1);
      assert.equal(brainOverflowWarnings[0].data.stage, SpendStage.Mind);
      assert.equal(brainOverflowWarnings[0].data.message.includes(collette.name), true);
      assert.equal(brainOverflowWarnings[0].data.message.includes(MODEL_RECURRING_TINY), true);
      assert.deepEqual(brainOverflowResult.assistantTurn.beats.map((beat) => beat.speakerName), [lize.name]);
      assert.equal(store.listTurns(campaign.id).total, 2);
      assert.equal(store.getDailySpend(utcDay).callCount, spendBefore + 2);
    } finally {
      brainFixture.store.close();
    }
  });

  it('handles Narrator/Brain API and empty failures, Director failure, 2nd-brain abort, editTurn by beatId, and delete/regenerate state restore', async () => {
    const failureFixture = createWorldFixture({ pedantEnabled: false, scribeInterval: 1 });
    try {
      const { store, campaign, frost, lize, collette } = failureFixture;
      store.updateCampaign(campaign.id, {
        sceneState: {
          ...campaign.sceneState,
          presentIds: [frost.id, lize.id, collette.id],
          style: SceneStyle.Banter,
          pinnedStyle: SceneStyle.Banter,
        },
      });
      const catalog = await createCatalogForModels({ [MODEL_MINI]: CONTEXT_128K, [MODEL_MAIN]: CONTEXT_128K });

      const { client: directorErrClient, calls: directorErrCalls } = createScriptedClient([
        { type: CLIENT_ERROR_ENTRY, status: HTTP_UNAUTHORIZED, message: 'Director unauthorized' },
      ], { store });
      const directorErrEngine = new TurnEngine({
        store,
        client: directorErrClient,
        scribeService: new ScribeService({ store }),
        modelCatalog: catalog,
      });
      await assert.rejects(() => directorErrEngine.runTurn({ campaignId: campaign.id, text: 'Knock.' }));
      assert.equal(directorErrCalls.length, 1);
      assert.equal(store.listTurns(campaign.id).total, 0);

      const { client: narratorErrClient } = createScriptedClient([
        {
          text: buildTaggedDirectorPlan({
            presentSlugs: ['frost', 'lize', 'collette'],
            pacing: Director.Settings.Pacing.FocusedOne,
            responders: [{ slug: 'lize', beatGoal: 'Continue anyway' }],
            narratorDirective: 'Should fail safely.',
          }),
        },
        { type: CLIENT_ERROR_ENTRY, status: HTTP_UNAUTHORIZED, message: 'Narrator down' },
        buildBrainStreamEntry({ thoughts: 'Still here.', reply: '*Lize carries on.*' }),
      ], { store });
      const narratorErrEvents = [];
      const narratorErrEngine = new TurnEngine({
        store,
        client: narratorErrClient,
        scribeService: new ScribeService({ store }),
        modelCatalog: catalog,
      });
      const narratorErrResult = await narratorErrEngine.runTurn({
        campaignId: campaign.id,
        text: 'Keep going.',
        emit: (eventItem) => {
          narratorErrEvents.push(eventItem);
        },
      });
      assert.equal(
        narratorErrEvents.some((item) => item.event === TurnEngine.Settings.Event.Warning && item.data.stage === SpendStage.Composer),
        true,
      );
      const lizeDeltas = narratorErrEvents.filter((item) => item.event === TurnEngine.Settings.Event.BeatDelta);
      assert.equal(lizeDeltas.every((item) => item.data.beatIndex === 0), true);
      assert.equal(narratorErrResult.assistantTurn.beats.length, 1);
      narratorErrEngine.deleteLastTurnPair({ campaignId: campaign.id });

      const { client: emptyMixClient, calls: emptyMixCalls } = createScriptedClient([
        {
          text: buildTaggedDirectorPlan({
            presentSlugs: ['frost', 'lize', 'collette'],
            pacing: Director.Settings.Pacing.GroupBanter,
            responders: [
              { slug: 'lize', beatGoal: 'Return empty' },
              { slug: 'collette', beatGoal: 'Cover empty' },
            ],
            narratorDirective: 'Return empty narration.',
          }),
        },
        buildNarratorStreamEntry(EMPTY_TEXT),
        buildBrainStreamEntry({ thoughts: 'HIDDEN_EMPTY_THOUGHT', reply: EMPTY_TEXT }),
        buildBrainStreamEntry({ thoughts: 'Fallback.', reply: '*Collette steps in.*' }),
      ], { store });
      const emptyEvents = [];
      const emptyEngine = new TurnEngine({
        store,
        client: emptyMixClient,
        scribeService: new ScribeService({ store }),
        modelCatalog: catalog,
      });
      const emptyResult = await emptyEngine.runTurn({
        campaignId: campaign.id,
        text: 'Try empty replies.',
        emit: (eventItem) => {
          emptyEvents.push(eventItem);
        },
      });
      const warnings = emptyEvents.filter((item) => item.event === TurnEngine.Settings.Event.Warning);
      assert.equal(warnings.some((item) => item.data.stage === SpendStage.Composer), true);
      assert.equal(warnings.some((item) => item.data.stage === SpendStage.Mind && item.data.message.includes(lize.name)), true);
      assert.equal(emptyResult.assistantTurn.beats.length, 1);
      assert.equal(emptyResult.assistantTurn.beats[0].speakerName, collette.name);
      assert.equal(combinedPromptText(emptyMixCalls[3]).includes('HIDDEN_EMPTY_THOUGHT'), false);
      emptyEngine.deleteLastTurnPair({ campaignId: campaign.id });

      const utcDay = new Date().toISOString().slice(0, 10);
      const spendBeforeAbort = store.getDailySpend(utcDay).callCount;
      const abortController = new AbortController();
      const { client: abortClient } = createScriptedClient([
        {
          text: buildTaggedDirectorPlan({
            presentSlugs: ['frost', 'lize', 'collette'],
            pacing: Director.Settings.Pacing.GroupBanter,
            responders: [
              { slug: 'lize', beatGoal: 'Speak before abort' },
              { slug: 'collette', beatGoal: 'Abort here' },
            ],
            narratorDirective: 'Warm fire.',
          }),
        },
        buildNarratorStreamEntry('Logs crackle.'),
        buildBrainStreamEntry({ thoughts: 'First.', reply: '*Lize nods.*' }),
        ({ init }) => new Promise((resolve, reject) => {
          init.signal.addEventListener('abort', () => {
            reject(new AbortError(AbortError.Settings.TurnMessage));
          }, { once: true });
          abortController.abort('cancelled');
        }),
      ], { store });
      const abortEngine = new TurnEngine({
        store,
        client: abortClient,
        scribeService: new ScribeService({ store }),
        modelCatalog: catalog,
      });
      await assert.rejects(
        () => abortEngine.runTurn({ campaignId: campaign.id, text: 'Abort on 2nd.', signal: abortController.signal }),
        (error) => error.name === AbortError.Settings.Name,
      );
      assert.equal(store.listTurns(campaign.id).total, 0);
      assert.equal(store.getDailySpend(utcDay).callCount, spendBeforeAbort + 3);
      assert.equal(store.getCampaign(campaign.id).sceneState.pinnedStyle, SceneStyle.Banter);

      const { client: lifecycleClient, calls: lifecycleCalls } = createScriptedClient([
        {
          text: buildTaggedDirectorPlan({
            sceneChanged: false,
            location: 'Oak Bedroom',
            sceneType: SceneType.Private,
            presentSlugs: ['frost', 'lize', 'collette'],
            pacing: Director.Settings.Pacing.GroupBanter,
            responders: [
              { slug: 'lize', beatGoal: 'React first' },
              { slug: 'collette', beatGoal: 'React second' },
            ],
            style: SceneStyle.Combat,
            narratorDirective: 'Steel rings out.',
          }),
        },
        buildNarratorStreamEntry('Sparks fly across the yard.'),
        buildBrainStreamEntry({ thoughts: 'Move.', reply: '*Lize draws her blade.*' }),
        buildBrainStreamEntry({ thoughts: 'Duck.', reply: '*Collette vaults the barrel.*' }),
        { text: '=== FACTS\nLize | weapon | steel blade | #2' },
        {
          text: buildTaggedDirectorPlan({
            sceneChanged: true,
            location: 'Courtyard',
            sceneType: SceneType.Public,
            presentSlugs: ['frost', 'lize', 'collette'],
            pacing: Director.Settings.Pacing.GroupBanter,
            responders: [
              { slug: 'lize', beatGoal: 'React first' },
              { slug: 'collette', beatGoal: 'React second' },
            ],
            style: SceneStyle.Combat,
            narratorDirective: 'Rain sweeps the yard.',
          }),
        },
        buildNarratorStreamEntry('Rain patters on the flagstones.'),
        buildBrainStreamEntry({ thoughts: 'Move.', reply: '*Lize watches the gate.*' }),
        buildBrainStreamEntry({ thoughts: 'Wait.', reply: '*Collette holds the lantern.*' }),
        {
          text: buildTaggedDirectorPlan({
            sceneChanged: true,
            location: 'Courtyard',
            sceneType: SceneType.Public,
            presentSlugs: ['frost', 'lize', 'collette'],
            pacing: Director.Settings.Pacing.GroupBanter,
            responders: [
              { slug: 'lize', beatGoal: 'React first' },
              { slug: 'collette', beatGoal: 'React second' },
            ],
            style: SceneStyle.Combat,
            narratorDirective: 'Rain sweeps the yard.',
          }),
        },
        buildNarratorStreamEntry('Rain patters on the flagstones.'),
        buildBrainStreamEntry({ thoughts: 'Move.', reply: '*Lize watches the gate.*' }),
        buildBrainStreamEntry({ thoughts: 'Wait.', reply: '*Collette holds the lantern.*' }),
        {
          text: buildTaggedDirectorPlan({
            sceneChanged: false,
            location: 'Oak Bedroom',
            sceneType: SceneType.Private,
            presentSlugs: ['frost', 'lize', 'collette'],
            pacing: Director.Settings.Pacing.FocusedOne,
            responders: [{ slug: 'lize', beatGoal: 'Quiet inquiry' }],
            style: SceneStyle.Investigation,
            narratorDirective: 'Candlelight sways.',
          }),
        },
        buildNarratorStreamEntry('Shadows stretch over the hearth.'),
        buildBrainStreamEntry({ thoughts: 'Search.', reply: '*Lize checks the lock.*' }),
      ], { store });

      const lifecycleEngine = new TurnEngine({
        store,
        client: lifecycleClient,
        scribeService: new ScribeService({ store, client: lifecycleClient }),
        modelCatalog: catalog,
      });

      const firstRun = await lifecycleEngine.runTurn({ campaignId: campaign.id, text: 'Draw steel!' });
      assert.equal(firstRun.sceneState.style, SceneStyle.Banter);
      assert.equal(firstRun.sceneState.pinnedStyle, SceneStyle.Banter);
      assert.equal(store.getScribeBook(campaign.id).lastTurnSeq, 2);

      const editedAssistant = lifecycleEngine.editTurn({
        campaignId: campaign.id,
        turnId: firstRun.assistantTurn.id,
        beatId: firstRun.assistantTurn.beats[1].id,
        text: '*Lize raises twin daggers.*',
      });
      assert.equal(editedAssistant.beats[0].text, 'Sparks fly across the yard.');
      assert.equal(editedAssistant.beats[1].text, '*Lize raises twin daggers.*');
      assert.equal(editedAssistant.beats[2].text, '*Collette vaults the barrel.*');
      assert.equal(
        editedAssistant.rawText,
        'Sparks fly across the yard.\n\n*Lize raises twin daggers.*\n\n*Collette vaults the barrel.*',
      );
      assert.equal(store.getScribeBook(campaign.id).dirty, true);

      lifecycleEngine.deleteLastTurnPair({ campaignId: campaign.id });
      assert.equal(store.listTurns(campaign.id).total, 0);
      assert.equal(store.getCampaign(campaign.id).sceneState.style, SceneStyle.Banter);
      assert.equal(store.getCampaign(campaign.id).sceneState.pinnedStyle, SceneStyle.Banter);
      assert.equal(store.getScribeBook(campaign.id).lastTurnSeq, 0);

      const sceneShiftRun = await lifecycleEngine.runTurn({ campaignId: campaign.id, text: 'Step outside!' });
      assert.equal(sceneShiftRun.sceneState.style, SceneStyle.Combat);
      assert.equal(sceneShiftRun.sceneState.pinnedStyle, null);
      lifecycleEngine.deleteLastTurnPair({ campaignId: campaign.id });
      assert.equal(store.getCampaign(campaign.id).sceneState.style, SceneStyle.Banter);
      assert.equal(store.getCampaign(campaign.id).sceneState.pinnedStyle, SceneStyle.Banter);

      const secondShiftRun = await lifecycleEngine.runTurn({ campaignId: campaign.id, text: 'Step outside!' });
      assert.equal(secondShiftRun.sceneState.style, SceneStyle.Combat);
      assert.equal(secondShiftRun.sceneState.pinnedStyle, null);
      const regenerated = await lifecycleEngine.regenerateLastTurn({ campaignId: campaign.id });
      assert.equal(regenerated.sceneState.style, SceneStyle.Banter);
      assert.equal(regenerated.sceneState.pinnedStyle, SceneStyle.Banter);
      assert.equal(combinedPromptText(lifecycleCalls[14]).includes(store.getSettings().sceneStyles[SceneStyle.Banter]), true);
      assert.equal(combinedPromptText(lifecycleCalls[15]).includes(store.getSettings().sceneStyles[SceneStyle.Banter]), true);
    } finally {
      failureFixture.store.close();
    }
  });

  it('applies scene styles, pinnedStyle overrides, sceneChanged pin clearing, none omission, and edited campaign sceneStyles', async () => {
    const fixture = createWorldFixture({ pedantEnabled: false });
    try {
      const { store, campaign, frost, lize, collette } = fixture;
      store.updateCampaign(campaign.id, {
        sceneState: {
          ...campaign.sceneState,
          presentIds: [frost.id, lize.id, collette.id],
          style: SceneStyle.None,
          pinnedStyle: null,
        },
      });
      const defaultStyles = store.getSettings().sceneStyles;
      const catalog = await createCatalogForModels({ [MODEL_MINI]: CONTEXT_128K, [MODEL_MAIN]: CONTEXT_128K });
      const { client, calls } = createScriptedClient([
        {
          text: buildTaggedDirectorPlan({
            presentSlugs: ['frost', 'lize', 'collette'],
            pacing: Director.Settings.Pacing.GroupBanter,
            responders: [{ slug: 'lize', beatGoal: 'Fight' }],
            style: SceneStyle.Combat,
            narratorDirective: 'Clashes begin.',
          }),
        },
        buildNarratorStreamEntry('Blades meet.'),
        buildBrainStreamEntry({ thoughts: 'Guard up.', reply: '*Lize parries.*' }),

        {
          text: buildTaggedDirectorPlan({
            sceneChanged: false,
            presentSlugs: ['frost', 'lize', 'collette'],
            pacing: Director.Settings.Pacing.GroupBanter,
            responders: [{ slug: 'lize', beatGoal: 'Answer' }],
            style: SceneStyle.Banter,
            narratorDirective: 'Close tension.',
          }),
        },
        buildNarratorStreamEntry('Breath slows.'),
        buildBrainStreamEntry({ thoughts: 'Close.', reply: '*Lize leans in.*' }),

        {
          text: buildTaggedDirectorPlan({
            sceneChanged: true,
            location: 'Balcony',
            presentSlugs: ['frost', 'lize', 'collette'],
            pacing: Director.Settings.Pacing.FocusedOne,
            responders: [{ slug: 'lize', beatGoal: 'Quiet moment' }],
            style: SceneStyle.Emotional,
            narratorDirective: 'Moonlight falls.',
          }),
        },
        buildNarratorStreamEntry('Silver light covers the rail.'),
        buildBrainStreamEntry({ thoughts: 'Warm.', reply: '*Lize takes your hand.*' }),

        {
          text: buildTaggedDirectorPlan({
            sceneChanged: false,
            presentSlugs: ['frost', 'lize', 'collette'],
            pacing: Director.Settings.Pacing.FocusedOne,
            responders: [{ slug: 'lize', beatGoal: 'Plain exchange' }],
            style: SceneStyle.None,
            narratorDirective: 'Plain morning.',
          }),
        },
        buildNarratorStreamEntry('Dawn breaks quietly.'),
        buildBrainStreamEntry({ thoughts: 'Awake.', reply: '*Lize stretches.*' }),

        {
          text: buildTaggedDirectorPlan({
            sceneChanged: false,
            presentSlugs: ['frost', 'lize', 'collette'],
            pacing: Director.Settings.Pacing.FocusedOne,
            responders: [{ slug: 'lize', beatGoal: 'Custom style fight' }],
            style: SceneStyle.Combat,
            narratorDirective: 'Ambush.',
          }),
        },
        buildNarratorStreamEntry('Arrows splinter the rail.'),
        buildBrainStreamEntry({ thoughts: 'Cover.', reply: '*Lize drops low.*' }),
      ], { store });

      const engine = new TurnEngine({
        store,
        client,
        scribeService: new ScribeService({ store }),
        modelCatalog: catalog,
      });

      const turnOne = await engine.runTurn({ campaignId: campaign.id, text: 'Engage!' });
      assert.equal(turnOne.sceneState.style, SceneStyle.Combat);
      assert.equal(turnOne.sceneState.pinnedStyle, null);
      const combatSceneStyleLine = expectedLine(ToneBlock.Settings.Label.SceneStyle, defaultStyles[SceneStyle.Combat]);
      const narratorCall = calls[RULES_SUITE.NarratorCallIndex];
      const characterCall = calls[RULES_SUITE.CharacterCallIndex];
      assert.equal(combinedPromptText(narratorCall).includes(Narrator.Settings.StageNoteOpen), true);
      assert.equal(combinedPromptText(narratorCall).includes(`<${ToneBlock.Settings.BlockTag}>`), false);
      assert.equal(combinedPromptText(narratorCall).includes(combatSceneStyleLine), true);
      assert.equal(combinedPromptText(characterCall).includes(CharacterBrain.Settings.StageNoteOpen), true);
      assert.equal(combinedPromptText(characterCall).includes(`<${ToneBlock.Settings.BlockTag}>`), false);
      assert.equal(combinedPromptText(characterCall).includes(combatSceneStyleLine), true);

      store.updateCampaign(campaign.id, {
        sceneState: { ...turnOne.sceneState, pinnedStyle: SceneStyle.Explicit },
      });
      const turnTwo = await engine.runTurn({ campaignId: campaign.id, text: 'Stay close.' });
      assert.equal(turnTwo.sceneState.style, SceneStyle.Explicit);
      assert.equal(turnTwo.sceneState.pinnedStyle, SceneStyle.Explicit);
      assert.equal(combinedPromptText(calls[4]).includes(defaultStyles[SceneStyle.Explicit]), true);
      assert.equal(combinedPromptText(calls[5]).includes(defaultStyles[SceneStyle.Explicit]), true);

      const turnThree = await engine.runTurn({ campaignId: campaign.id, text: 'Step outside.' });
      assert.equal(turnThree.sceneState.style, SceneStyle.Emotional);
      assert.equal(turnThree.sceneState.pinnedStyle, null);
      assert.equal(combinedPromptText(calls[7]).includes(defaultStyles[SceneStyle.Emotional]), true);
      assert.equal(combinedPromptText(calls[8]).includes(defaultStyles[SceneStyle.Emotional]), true);

      const turnFour = await engine.runTurn({ campaignId: campaign.id, text: 'Morning.' });
      assert.equal(turnFour.sceneState.style, SceneStyle.None);
      const sceneStylePrefix = expectedLine(ToneBlock.Settings.Label.SceneStyle, Narrator.Settings.EmptyText);
      assert.equal(combinedPromptText(calls[10]).includes(sceneStylePrefix), false);
      assert.equal(combinedPromptText(calls[11]).includes(sceneStylePrefix), false);

      const customCombatStyle = 'CUSTOM_IRON_BLADE_STYLE_TEXT';
      store.updateCampaign(campaign.id, {
        sceneStyles: { [SceneStyle.Combat]: customCombatStyle },
      });
      const turnFive = await engine.runTurn({ campaignId: campaign.id, text: 'Ambush!' });
      assert.equal(turnFive.sceneState.style, SceneStyle.Combat);
      assert.equal(combinedPromptText(calls[13]).includes(customCombatStyle), true);
      assert.equal(combinedPromptText(calls[14]).includes(customCombatStyle), true);
    } finally {
      fixture.store.close();
    }
  });

  it('rejects before OpenRouter call or DB mutation when Director mandatory prompt exceeds context budget', async () => {
    const directorFixture = createWorldFixture({ pedantEnabled: false });
    try {
      const { store, campaign, frost, lize } = directorFixture;
      store.updateCampaign(campaign.id, {
        sceneState: { ...campaign.sceneState, presentIds: [frost.id, lize.id] },
      });
      const tightDirectorCatalog = await createCatalogForModels({
        [MODEL_MINI]: CONTEXT_DIRECTOR_OVERFLOW,
        [MODEL_MAIN]: CONTEXT_128K,
      });
      const { client, calls } = createScriptedClient([], { store });
      const engine = new TurnEngine({
        store,
        client,
        scribeService: new ScribeService({ store }),
        modelCatalog: tightDirectorCatalog,
      });

      await assert.rejects(
        () => engine.runTurn({ campaignId: campaign.id, text: 'Test Director mandatory overflow.' }),
        (error) => error instanceof Error && /Director/.test(error.message) && error.message.includes(MODEL_MINI),
      );
      assert.equal(calls.length, 0);
      assert.equal(store.listTurns(campaign.id).total, 0);
    } finally {
      directorFixture.store.close();
    }
  });

  it('links spend_log rows for empty-reply Narrator and thoughts-only CharacterBrain calls when the turn commits', async () => {
    const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'worlds-engine-spend-link-'));
    const dbPath = path.join(tempDir, 'worlds.sqlite');
    const store = new SqliteStore(dbPath);
    let rawDb = null;
    try {
      store.updateSettings({
        pedantEnabled: false,
        models: {
          director: MODEL_MINI,
          composer: MODEL_MAIN,
          main: MODEL_MAIN,
          recurring: MODEL_MINI,
          scribe: MODEL_MINI,
        },
      });
      const campaign = store.createCampaign({
        title: 'Spend Link Vale',
        premise: 'Caravan spend linking check.',
        styleNotes: 'Concise grounded prose.',
        encounterPublicOdds: 0,
        encounterPrivateOdds: 0,
        scribeInterval: 10,
        sceneState: {
          sceneNumber: 1,
          day: 1,
          timeLabel: 'Evening',
          location: 'Oak Bedroom',
          sceneType: SceneType.Private,
          presentIds: [],
          remoteIds: [],
          offscreenNotes: {},
          activeWalkOns: [],
        },
      });
      const frost = store.createCharacter(campaign.id, {
        slug: 'frost',
        scribeSubjectId: 'S1',
        name: 'Frost',
        aliases: [],
        isPlayer: true,
        tier: CharacterTier.Main,
        card: { personalitySummary: 'Caravan scout.', speakingStyle: 'Terse.' },
        avatarToken: AvatarToken.Slate,
      });
      const lize = store.createCharacter(campaign.id, {
        slug: 'lize',
        scribeSubjectId: 'S2',
        name: 'Lize',
        aliases: [],
        isPlayer: false,
        tier: CharacterTier.Main,
        card: { personalitySummary: 'Quartermaster.', speakingStyle: 'Measured.' },
        avatarToken: AvatarToken.Rose,
      });
      const yumi = store.createCharacter(campaign.id, {
        slug: 'yumi',
        scribeSubjectId: 'S3',
        name: 'Yumi',
        aliases: [],
        isPlayer: false,
        tier: CharacterTier.Main,
        card: { personalitySummary: 'Archivist.', speakingStyle: 'Crisp.' },
        avatarToken: AvatarToken.Teal,
      });
      store.updateCampaign(campaign.id, {
        playerCharacterId: frost.id,
        sceneState: {
          ...campaign.sceneState,
          presentIds: [frost.id, lize.id, yumi.id],
        },
      });

      const catalog = await createCatalogForModels({ [MODEL_MINI]: CONTEXT_128K, [MODEL_MAIN]: CONTEXT_128K });
      const { client } = createScriptedClient([
        {
          text: buildTaggedDirectorPlan({
            presentSlugs: ['frost', 'lize', 'yumi'],
            pacing: Director.Settings.Pacing.GroupBanter,
            responders: [
              { slug: 'lize', beatGoal: 'Thoughts only' },
              { slug: 'yumi', beatGoal: 'Commit turn' },
            ],
            narratorDirective: 'Empty narration check.',
          }),
        },
        buildNarratorStreamEntry(EMPTY_TEXT),
        buildBrainStreamEntry({ thoughts: 'Silent internal thought.', reply: EMPTY_TEXT }),
        buildBrainStreamEntry({ thoughts: 'Answer cleanly.', reply: '*Yumi nods.*\nAll accounted for.' }),
      ], { store });

      const events = [];
      const engine = new TurnEngine({
        store,
        client,
        scribeService: new ScribeService({ store }),
        modelCatalog: catalog,
      });

      const committed = await engine.runTurn({
        campaignId: campaign.id,
        text: 'Status check.',
        emit: (eventItem) => {
          events.push(eventItem);
        },
      });

      const warnings = events.filter((item) => item.event === TurnEngine.Settings.Event.Warning);
      assert.equal(warnings.some((item) => item.data.stage === SpendStage.Composer), true);
      assert.equal(warnings.some((item) => item.data.stage === SpendStage.Mind && item.data.message.includes(lize.name)), true);
      assert.equal(committed.assistantTurn.beats.length, 1);
      assert.equal(committed.assistantTurn.beats[0].speakerName, yumi.name);

      store.close();
      rawDb = new DatabaseSync(dbPath);
      const spendRows = rawDb.prepare('SELECT id, stage, turn_id FROM spend_log ORDER BY rowid ASC').all();
      assert.deepEqual(
        spendRows.map((row) => row.stage),
        [SpendStage.Director, SpendStage.Composer, SpendStage.Mind, SpendStage.Mind],
      );
      for (const spendRow of spendRows) {
        assert.notEqual(spendRow.turn_id, null);
        assert.equal(spendRow.turn_id, committed.assistantTurn.id);
      }
    } finally {
      if (rawDb !== null) {
        rawDb.close();
      }
      store.close();
      fs.rmSync(tempDir, { recursive: true, force: true });
    }
  });

  describe('Campaign rules in every request', () => {
    /**
     * @param {Array<{payload: {messages: ReadonlyArray<{content: string}>}}>} calls
     * @param {boolean} hasRules
     * @returns {void}
     * @throws {Error}
     */
    function assertAuthorityAndRules(calls, hasRules) {
      calls.forEach((callRecord, callIndex) => {
        const stage = RULES_SUITE.StageOrder[callIndex % RULES_SUITE.StageOrder.length];
        const systemText = callRecord.payload.messages[RUN_SUITE.SystemIndex].content;
        const isDirector = stage === RuleStage.Director;
        const sectionSettings = stage === RuleStage.Character ? CharacterBrain.Settings : Narrator.Settings;
        assert.equal(AuthorityLine.of(systemText, stage), RuleLines.Settings.AuthorityLine);
        const hasCampaignRulesBlock = TagReader.read(systemText, RuleLines.Settings.BlockTag).length > 0;
        assert.equal(systemText.includes(Director.Settings.CampaignRulesHeader), isDirector && hasRules);
        assert.equal(hasCampaignRulesBlock, !isDirector && hasRules);
        if (hasRules && isDirector) {
          const headerIndex = systemText.indexOf(Director.Settings.CampaignRulesHeader);
          assert.equal(headerIndex > systemText.indexOf(RULES_SUITE.StrictRulesHeading), true);
          assert.equal(headerIndex < systemText.indexOf(RULES_SUITE.SceneStylesHeading), true);
        }
        if (hasRules && !isDirector) {
          const rulesBlockOpen = `<${RuleLines.Settings.BlockTag}>`;
          assert.equal(systemText.indexOf(rulesBlockOpen) < systemText.indexOf(`<${sectionSettings.Tag.Rules}>`), true);
        }
      });
    }

    it('every stage carries the authority line, with all rules on and with all rules off', async () => {
      const onWorld = openRulesWorld();
      try {
        const { engine, calls } = openRulesEngine(onWorld, [
          ...buildRulesHandlers(onWorld, {}),
          ...buildRulesHandlers(onWorld, {}),
        ]);
        await engine.runTurn({ campaignId: onWorld.campaign.id, text: RULES_SUITE.PlayerText });
        await engine.regenerateLastTurn({ campaignId: onWorld.campaign.id });
        assert.equal(calls.length, RULES_SUITE.StageOrder.length * RULES_SUITE.RunsPerWorld);
        assertAuthorityAndRules(calls, true);
      } finally {
        onWorld.store.close();
      }

      const offWorld = openRulesWorld();
      try {
        switchRules(offWorld, offWorld.store.listCampaignRules(offWorld.campaign.id).map((rule) => rule.ruleId), false);
        const { engine, calls } = openRulesEngine(offWorld, [
          ...buildRulesHandlers(offWorld, {}),
          ...buildRulesHandlers(offWorld, {}),
        ]);
        await engine.runTurn({ campaignId: offWorld.campaign.id, text: RULES_SUITE.PlayerText });
        await engine.regenerateLastTurn({ campaignId: offWorld.campaign.id });
        assert.equal(calls.length, RULES_SUITE.StageOrder.length * RULES_SUITE.RunsPerWorld);
        assertAuthorityAndRules(calls, false);
      } finally {
        offWorld.store.close();
      }
    });

    it('a switched-off rule reaches no request', async () => {
      const offWorld = openRulesWorld();
      try {
        const offRuleIds = [
          RULES_SUITE.DirectorRuleId,
          RULES_SUITE.NarratorRuleId,
          RULES_SUITE.CharacterRuleId,
          RULES_SUITE.SharedRuleId,
        ];
        const offTexts = offRuleIds.map((ruleId) => CampaignRuleText.of(offWorld.store, offWorld.campaign.id, ruleId));
        switchRules(offWorld, offRuleIds, false);
        const { engine, calls } = openRulesEngine(offWorld, buildRulesHandlers(offWorld, {}));
        await engine.runTurn({ campaignId: offWorld.campaign.id, text: RULES_SUITE.PlayerText });
        assert.equal(calls.length, RULES_SUITE.StageOrder.length);
        for (const callRecord of calls) {
          for (const offText of offTexts) {
            assert.equal(combinedPromptText(callRecord).includes(offText), false);
          }
        }
      } finally {
        offWorld.store.close();
      }

      const onWorld = openRulesWorld();
      try {
        const coreRules = onWorld.store.listCampaignRules(onWorld.campaign.id).filter((rule) => rule.style === null);
        const soloOnlyDirectorText = CampaignRuleText.of(onWorld.store, onWorld.campaign.id, RULES_SUITE.SoloOnlyDirectorId);
        const soloOnlyNarratorText = CampaignRuleText.of(onWorld.store, onWorld.campaign.id, RULES_SUITE.SoloOnlyNarratorId);
        const { engine, calls } = openRulesEngine(onWorld, buildRulesHandlers(onWorld, {}));
        await engine.runTurn({ campaignId: onWorld.campaign.id, text: RULES_SUITE.PlayerText });
        assert.equal(calls.length, RULES_SUITE.StageOrder.length);
        calls.forEach((callRecord, callIndex) => {
          const stage = RULES_SUITE.StageOrder[callIndex];
          const promptText = combinedPromptText(callRecord);
          for (const rule of coreRules) {
            const expectedIncluded =
              rule.enabled && rule.stages.includes(stage) && !RuleLines.Settings.SoloOnlyIds.has(rule.ruleId);
            assert.equal(promptText.includes(rule.text), expectedIncluded);
          }
          if (stage === RuleStage.Director) {
            assert.equal(promptText.includes(soloOnlyDirectorText), false);
          }
          if (stage === RuleStage.Narrator) {
            assert.equal(promptText.includes(soloOnlyNarratorText), false);
          }
        });
      } finally {
        onWorld.store.close();
      }
    });

    it('style rules are not sent as core rules', async () => {
      const world = openRulesWorld();
      try {
        const styleText = CampaignRuleText.of(world.store, world.campaign.id, RULES_SUITE.StyleRuleId);
        const { engine, calls } = openRulesEngine(world, buildRulesHandlers(world, {}));
        const committed = await engine.runTurn({ campaignId: world.campaign.id, text: RULES_SUITE.PlayerText });
        assert.equal(committed.sceneState.style, SceneStyle.None);
        assert.equal(calls.length, RULES_SUITE.StageOrder.length);
        for (const callRecord of calls) {
          assert.equal(combinedPromptText(callRecord).includes(styleText), false);
        }
      } finally {
        world.store.close();
      }
    });

    it('fails the turn before any call when a switched-on Director rule makes the mandatory request too big', async () => {
      await expectDirectorOverflow(
        () => openLongRuleWorld(RULES_SUITE.DirectorRuleId, false),
        () => openLongRuleWorld(RULES_SUITE.DirectorRuleId, true),
      );
    });

    it('fails the turn when a switched-on Narrator rule makes the mandatory request too big', async () => {
      await expectNarratorOverflow(
        () => openLongRuleWorld(RULES_SUITE.NarratorRuleId, false),
        () => openLongRuleWorld(RULES_SUITE.NarratorRuleId, true),
      );
    });

    it('skips a character with the existing warning when a switched-on character rule makes her request too big', async () => {
      await expectCharacterSkipped(
        () => openLongRuleWorld(RULES_SUITE.CharacterRuleId, false),
        () => openLongRuleWorld(RULES_SUITE.CharacterRuleId, true),
      );
    });
  });

  describe('Player overrules in every request', () => {
    const OVERRULE_SUITE = Object.freeze({
      WorldName: 'The Realm',
      OverruleBody: 'orcs and humans are friendly',
      PlayerText: 'I look out of the window.',
      NarratorOnlyDirective: 'Hold the quiet.',
      NarratorOnlyNarration: 'The room is still.',
      NoAliases: Object.freeze([]),
      NoTexts: Object.freeze([]),
      NarratorOnlyStages: Object.freeze([RuleStage.Director, RuleStage.Narrator]),
    });

    /**
     * @param {ReadonlyArray<string>} overruleTexts
     * @returns {{store: SqliteStore, campaign: object, frost: object, lize: object, collette: object, viola: object, mirra: object, kira: object, maya: object}}
     * @throws {Error}
     */
    function openOverruleWorld(overruleTexts) {
      const world = openRulesWorld();
      const log = ScribeLogCore.create();
      for (const character of [world.frost, world.lize, world.viola, world.collette, world.mirra, world.kira, world.maya]) {
        addBookSubject(log, character);
      }
      const worldSubjectId = addBookSubject(
        log,
        { scribeSubjectId: null, name: OVERRULE_SUITE.WorldName, aliases: OVERRULE_SUITE.NoAliases },
        ScribeCategory.SubjectKinds.World,
      );
      overruleTexts.forEach((text, index) => {
        addBookFact(log, {
          subjectId: worldSubjectId,
          category: ScribeCategory.Names.Rule,
          text,
          position: index,
        });
      });
      saveBook(world, log);
      return world;
    }

    /**
     * @param {{payload: {messages: ReadonlyArray<{role: string, content: string}>}}} callRecord
     * @returns {string}
     */
    function directorUserText(callRecord) {
      return callRecord.payload.messages.find((message) => message.role === Director.Settings.RoleUser).content;
    }

    /**
     * @param {{store: SqliteStore, campaign: object}} world
     * @param {{payload: {messages: ReadonlyArray<{role: string, content: string}>}}} callRecord
     * @param {string} stage
     * @param {string} line
     * @returns {void}
     * @throws {Error}
     */
    function assertCarriesOverrule(world, callRecord, stage, line) {
      if (stage === RuleStage.Director) {
        assert.equal(
          directorUserText(callRecord).includes(
            `${world.campaign.premise}${Director.Settings.SectionSeparator}${Director.Settings.PlayerOverrulesHeader}${line}`,
          ),
          true,
        );
        return;
      }
      const sectionSettings = stage === RuleStage.Character ? CharacterBrain.Settings : Narrator.Settings;
      const coreLines = RuleLines.core(world.store.listCampaignRules(world.campaign.id), stage, {
        campaignType: CampaignType.Ensemble,
      });
      const expectedBlocks = [
        TagBlock.wrap(RuleLines.Settings.BlockTag, coreLines),
        TagBlock.wrap(PlayerOverrules.Settings.BlockTag, [line]),
      ].join(sectionSettings.SectionSeparator);
      assert.equal(callRecord.payload.messages[RUN_SUITE.SystemIndex].content.includes(expectedBlocks), true);
    }

    it('overrules reach every stage on a later turn with nobody present and the world not named', async () => {
      const overruleTexts = [overruleText(OVERRULE_SUITE.OverruleBody)];
      const line = ruleLineOf(overruleText(OVERRULE_SUITE.OverruleBody));
      const world = openOverruleWorld(overruleTexts);
      try {
        const { engine, calls } = openRulesEngine(world, [
          ...buildRulesHandlers(world, {}),
          ...buildRulesHandlers(world, {}),
        ]);
        await engine.runTurn({ campaignId: world.campaign.id, text: OVERRULE_SUITE.PlayerText });
        await engine.regenerateLastTurn({ campaignId: world.campaign.id });
        assert.equal(calls.length, RULES_SUITE.StageOrder.length * RULES_SUITE.RunsPerWorld);
        calls.forEach((callRecord, callIndex) => {
          const stage = RULES_SUITE.StageOrder[callIndex % RULES_SUITE.StageOrder.length];
          assertCarriesOverrule(world, callRecord, stage, line);
        });
      } finally {
        world.store.close();
      }

      const quietWorld = openOverruleWorld(overruleTexts);
      try {
        quietWorld.store.updateCampaign(quietWorld.campaign.id, {
          sceneState: { ...quietWorld.campaign.sceneState, presentIds: [quietWorld.frost.id] },
        });
        const { engine, calls } = openRulesEngine(quietWorld, [
          {
            text: buildTaggedDirectorPlan({
              presentSlugs: [quietWorld.frost.slug],
              pacing: Director.Settings.Pacing.NarratorOnly,
              narratorDirective: OVERRULE_SUITE.NarratorOnlyDirective,
            }),
          },
          buildNarratorStreamEntry(OVERRULE_SUITE.NarratorOnlyNarration),
        ]);
        await engine.runTurn({ campaignId: quietWorld.campaign.id, text: OVERRULE_SUITE.PlayerText });
        assert.equal(calls.length, OVERRULE_SUITE.NarratorOnlyStages.length);
        calls.forEach((callRecord, callIndex) => {
          assertCarriesOverrule(quietWorld, callRecord, OVERRULE_SUITE.NarratorOnlyStages[callIndex], line);
        });
      } finally {
        quietWorld.store.close();
      }
    });

    it('no overrule section or block when the book holds none', async () => {
      const world = openOverruleWorld(OVERRULE_SUITE.NoTexts);
      try {
        const { engine, calls } = openRulesEngine(world, buildRulesHandlers(world, {}));
        await engine.runTurn({ campaignId: world.campaign.id, text: OVERRULE_SUITE.PlayerText });
        assert.equal(calls.length, RULES_SUITE.StageOrder.length);
        for (const callRecord of calls) {
          const promptText = combinedPromptText(callRecord);
          assert.equal(promptText.includes(Director.Settings.PlayerOverrulesHeader), false);
          assert.equal(promptText.includes(`<${PlayerOverrules.Settings.BlockTag}>`), false);
        }
      } finally {
        world.store.close();
      }
    });

    it("a long player overrule counts in every stage's mandatory budget", async () => {
      const longTexts = [overruleText(LONG_TEXT)];
      const openers = Object.freeze([
        () => openOverruleWorld(OVERRULE_SUITE.NoTexts),
        () => openOverruleWorld(longTexts),
      ]);
      await expectDirectorOverflow(...openers);
      await expectNarratorOverflow(...openers);
      await expectCharacterSkipped(...openers);
    });
  });

  describe('Tone and scene style in every request', () => {
    const TONE_SUITE = Object.freeze({
      PlayerText: 'Tone check.',
      NarratorDirective: 'Settle the room.',
      BeatGoal: 'Answer plainly.',
      NarrationText: 'Rain taps the shutters.',
      ReplyText: '*She nods.*',
      TensionRuleId: 'T1',
      GlobalEditText: 'GLOBAL_EDIT_TENSION_TEXT',
      EmptyText: '',
      CampaignId: 'tone-fixed-lines-campaign',
      PlayerName: 'Frost',
      PlayerSummary: 'Name: Frost\nAge: 28',
      RequestCount: 3,
      LengthPhrases: Object.freeze(['brief walk-ons', 'brief, concrete', 'short, grounded', 'scenery dumps']),
      Stages: Object.freeze([
        Object.freeze({ index: 1, stage: RuleStage.Narrator, settings: Narrator.Settings }),
        Object.freeze({ index: 2, stage: RuleStage.Character, settings: CharacterBrain.Settings }),
      ]),
    });

    /**
     * @param {{store: SqliteStore, frost: object, lize: object}} world
     * @param {string} style
     * @returns {Promise<Array<{payload: {messages: ReadonlyArray<{role: string, content: string}>}}>>}
     * @throws {Error}
     */
    async function runToneTurn(world, style) {
      const { client, calls } = createScriptedClient([
        {
          text: buildTaggedDirectorPlan({
            presentSlugs: [world.frost.slug, world.lize.slug],
            responders: [{ slug: world.lize.slug, beatGoal: TONE_SUITE.BeatGoal }],
            narratorDirective: TONE_SUITE.NarratorDirective,
            style,
          }),
        },
        buildNarratorStreamEntry(TONE_SUITE.NarrationText),
        buildBrainStreamEntry({ reply: TONE_SUITE.ReplyText }),
      ], { store: world.store });
      const engine = new TurnEngine({
        store: world.store,
        client,
        scribeService: new ScribeService({ store: world.store }),
        modelCatalog: createContextCatalog(),
      });
      await engine.runTurn({ campaignId: world.campaign.id, text: TONE_SUITE.PlayerText });
      return calls;
    }

    /**
     * @param {{store: SqliteStore, campaign: {id: string}}} world
     * @param {string} style
     * @returns {string}
     * @throws {Error}
     */
    function campaignStyleText(world, style) {
      return world.store.getCampaignSceneStyles(world.campaign.id)[style];
    }

    it('the end block holds tone, style text and style rules together, before direction', async () => {
      const world = createWorldFixture({ pedantEnabled: false });
      try {
        const ruleLine = ruleLineOf(CampaignRuleText.of(world.store, world.campaign.id, TONE_SUITE.TensionRuleId));
        const calls = await runToneTurn(world, SceneStyle.Tension);
        assert.equal(calls.length, TONE_SUITE.RequestCount);
        for (const stage of TONE_SUITE.Stages) {
          const styleRuleLines = RuleLines.style(
            world.store.listCampaignRules(world.campaign.id),
            stage.stage,
            SceneStyle.Tension,
          );
          assert.equal(styleRuleLines.includes(ruleLine), true);
          const messages = calls[stage.index].payload.messages;
          const endText = NarratorMessageShape.finalUserContent(messages);
          const expectedToneLines = [
            ToneBlock.Settings.FixedLine,
            expectedLine(ToneBlock.Settings.Label.Tone, world.campaign.styleNotes),
            expectedLine(ToneBlock.Settings.Label.SceneStyle, campaignStyleText(world, SceneStyle.Tension)),
            ...styleRuleLines,
          ].join(stage.settings.LineSeparator);
          const nextPrefix = stage.stage === RuleStage.Narrator
            ? stage.settings.IntentPrefix
            : stage.settings.ReactingPrefix;
          assert.equal(
            endText.includes(
              `${stage.settings.StageNoteOpen}${stage.settings.LineSeparator}${expectedToneLines}${stage.settings.LineSeparator}${nextPrefix}`,
            ),
            true,
          );
          assert.equal(endText.includes(`<${ToneBlock.Settings.BlockTag}>`), false);
          const systemText = messages[RUN_SUITE.SystemIndex].content;
          assert.equal(systemText.includes(world.campaign.styleNotes), false);
          const styleLinePrefix = `${CampaignLines.Settings.Label.Style}${CampaignLines.Settings.ColonSeparator}`;
          assert.equal(
            systemText.split(stage.settings.LineSeparator).some((line) => line.startsWith(styleLinePrefix)),
            false,
          );
        }
      } finally {
        world.store.close();
      }
    });

    it('style none sends the tone line and notes only', async () => {
      const world = createWorldFixture({ pedantEnabled: false });
      try {
        const calls = await runToneTurn(world, SceneStyle.None);
        assert.equal(calls.length, TONE_SUITE.RequestCount);
        for (const stage of TONE_SUITE.Stages) {
          const endText = NarratorMessageShape.finalUserContent(calls[stage.index].payload.messages);
          const expectedToneLines = [
            ToneBlock.Settings.FixedLine,
            expectedLine(ToneBlock.Settings.Label.Tone, world.campaign.styleNotes),
          ].join(stage.settings.LineSeparator);
          const nextPrefix = stage.stage === RuleStage.Narrator
            ? stage.settings.IntentPrefix
            : stage.settings.ReactingPrefix;
          assert.equal(
            endText.includes(
              `${stage.settings.StageNoteOpen}${stage.settings.LineSeparator}${expectedToneLines}${stage.settings.LineSeparator}${nextPrefix}`,
            ),
            true,
          );
          assert.equal(endText.includes(`<${ToneBlock.Settings.BlockTag}>`), false);
        }
      } finally {
        world.store.close();
      }
    });

    it('empty notes and style none send no block', async () => {
      const world = createWorldFixture({ pedantEnabled: false });
      try {
        world.store.updateCampaign(world.campaign.id, { styleNotes: TONE_SUITE.EmptyText });
        const calls = await runToneTurn(world, SceneStyle.None);
        assert.equal(calls.length, TONE_SUITE.RequestCount);
        for (const callRecord of calls) {
          assert.equal(combinedPromptText(callRecord).includes(`<${ToneBlock.Settings.BlockTag}>`), false);
        }
      } finally {
        world.store.close();
      }
    });

    it('the campaign copy wins over a later global edit', async () => {
      const world = createWorldFixture({ pedantEnabled: false });
      try {
        const campaignText = campaignStyleText(world, SceneStyle.Tension);
        world.store.updateSettings({ sceneStyles: { [SceneStyle.Tension]: TONE_SUITE.GlobalEditText } });
        const calls = await runToneTurn(world, SceneStyle.Tension);
        assert.equal(calls.length, TONE_SUITE.RequestCount);
        for (const stage of TONE_SUITE.Stages) {
          const promptText = combinedPromptText(calls[stage.index]);
          assert.equal(promptText.includes(expectedLine(ToneBlock.Settings.Label.SceneStyle, campaignText)), true);
          assert.equal(promptText.includes(TONE_SUITE.GlobalEditText), false);
        }
      } finally {
        world.store.close();
      }
    });

    it('an empty campaign style text sends no Scene style line and the turn completes', async () => {
      const world = createWorldFixture({ pedantEnabled: false });
      try {
        world.store.updateCampaign(world.campaign.id, { sceneStyles: { [SceneStyle.Tension]: TONE_SUITE.EmptyText } });
        const calls = await runToneTurn(world, SceneStyle.Tension);
        assert.equal(calls.length, TONE_SUITE.RequestCount);
        const sceneStylePrefix = expectedLine(ToneBlock.Settings.Label.SceneStyle, TONE_SUITE.EmptyText);
        for (const callRecord of calls) {
          assert.equal(combinedPromptText(callRecord).includes(sceneStylePrefix), false);
        }
      } finally {
        world.store.close();
      }
    });

    it('the Narrator fixed lines carry no length words', () => {
      const campaign = { id: TONE_SUITE.CampaignId };
      const requests = [
        Narrator.buildMessages({
          campaign,
          campaignType: CampaignType.Solo,
          playerName: TONE_SUITE.PlayerName,
          playerSummary: TONE_SUITE.PlayerSummary,
        }),
        Narrator.buildMessages({ campaign, campaignType: CampaignType.Ensemble }),
      ];
      for (const messages of requests) {
        for (const phrase of TONE_SUITE.LengthPhrases) {
          assert.equal(messages[RUN_SUITE.SystemIndex].content.includes(phrase), false);
        }
      }
    });
  });

  describe('Player narration marker and player note', () => {
    const NOTE_SUITE = Object.freeze({
      AtMarker: '@',
      PlayerLine: 'I look at her.',
      SecondPlayerLine: 'I wait.',
      NarrationText: 'A bell tolls far away.',
      AiNarration: 'Rain taps the shutters.',
      SecondNarration: 'The bell fades.',
      PlayerNote: 'Frost is secretly lying about the key.',
      LegacyThisTurnTag: '<this_turn>',
      OocPrefix: 'OOC nudge: ',
      NarratorDirective: 'Settle the room.',
      BeatGoal: 'Answer plainly.',
      ReplyText: '*She nods.*',
      FirstTurn: 0,
      SecondTurn: 1,
      ThirdTurn: 2,
      CallsPerTurn: 4,
      TwoTurnCalls: 8,
      ThreeTurnCalls: 12,
      OneTurnCalls: 4,
      DirectorSlot: 0,
      NarratorSlot: 1,
      FirstCharacterSlot: 2,
      CharacterCount: 2,
      DirectorMessageIndex: 1,
      SplitOffset: 1,
      Once: 1,
      FirstIndex: 0,
    });

    /**
     * @param {string} narration
     * @returns {string}
     * @throws {TypeError}
     */
    function userText(narration) {
      const narrationLine = `${NOTE_SUITE.AtMarker}${HistoryMessageText.speakerLine(SpeakerType.label(SpeakerType.Narrator), narration)}`;
      return [NOTE_SUITE.PlayerLine, narrationLine].join(TurnEngine.Settings.LineSeparator);
    }

    /**
     * @param {string} text
     * @param {string} fragment
     * @returns {number}
     * @throws {TypeError}
     */
    function countOccurrences(text, fragment) {
      return text.split(fragment).length - NOTE_SUITE.SplitOffset;
    }

    /**
     * @param {{payload: {messages: ReadonlyArray<{content: string}>}}} callRecord
     * @returns {string}
     * @throws {TypeError}
     */
    function userContent(callRecord) {
      return NarratorMessageShape.finalUserContent(callRecord.payload.messages);
    }

    /**
     * @returns {{store: SqliteStore, campaign: object, frost: object, lize: object, collette: object}}
     * @throws {Error}
     */
    function openNoteWorld() {
      const world = createWorldFixture({ pedantEnabled: false });
      world.store.updateCampaign(world.campaign.id, {
        sceneState: { ...world.campaign.sceneState, presentIds: [world.frost.id, world.lize.id, world.collette.id] },
      });
      return world;
    }

    /**
     * @param {{frost: object, lize: object, collette: object}} world
     * @param {string} narration
     * @returns {Array<object>}
     * @throws {Error}
     */
    function noteHandlers(world, narration) {
      const brainEntry = buildBrainStreamEntry({ reply: NOTE_SUITE.ReplyText });
      return [
        {
          text: buildTaggedDirectorPlan({
            presentSlugs: [world.frost.slug, world.lize.slug, world.collette.slug],
            pacing: Director.Settings.Pacing.GroupBanter,
            responders: [world.lize, world.collette].map((character) => ({
              slug: character.slug,
              beatGoal: NOTE_SUITE.BeatGoal,
            })),
            narratorDirective: NOTE_SUITE.NarratorDirective,
          }),
        },
        buildNarratorStreamEntry(narration),
        brainEntry,
        brainEntry,
      ];
    }

    /**
     * @param {{store: SqliteStore, frost: object, lize: object, collette: object}} world
     * @param {ReadonlyArray<string>} narrations
     * @returns {{engine: TurnEngine, calls: Array<{payload: {messages: ReadonlyArray<{content: string}>}}>}}
     * @throws {Error}
     */
    function createNoteEngine(world, narrations) {
      const { client, calls } = createScriptedClient(
        narrations.flatMap((narration) => noteHandlers(world, narration)),
        { store: world.store },
      );
      const engine = new TurnEngine({
        store: world.store,
        client,
        scribeService: new ScribeService({ store: world.store }),
        modelCatalog: createContextCatalog(),
      });
      return { engine, calls };
    }

    /**
     * @param {Array<{payload: {messages: ReadonlyArray<{content: string}>}}>} calls
     * @param {number} turnIndex
     * @returns {{director: object, narrator: object, characters: Array<object>}}
     * @throws {TypeError}
     */
    function turnCalls(calls, turnIndex) {
      const firstIndex = turnIndex * NOTE_SUITE.CallsPerTurn;
      const turnRecords = calls.slice(firstIndex, firstIndex + NOTE_SUITE.CallsPerTurn);
      return {
        director: turnRecords[NOTE_SUITE.DirectorSlot],
        narrator: turnRecords[NOTE_SUITE.NarratorSlot],
        characters: turnRecords.slice(NOTE_SUITE.FirstCharacterSlot),
      };
    }

    /**
     * @param {Array<object>} characterCalls
     * @returns {void}
     * @throws {Error}
     */
    function assertNoteOnCharacters(characterCalls) {
      const noteLine = `${CharacterBrain.Settings.PlayerNotePrefix}${NOTE_SUITE.PlayerNote}`;
      assert.equal(characterCalls.length, NOTE_SUITE.CharacterCount);
      for (const characterCall of characterCalls) {
        const stageBody = NarratorMessageShape.stageNoteBody(userContent(characterCall));
        assert.notEqual(stageBody, null);
        assert.equal(stageBody.includes(noteLine), true);
        assert.equal(countOccurrences(userContent(characterCall), CharacterBrain.Settings.PlayerNotePrefix), NOTE_SUITE.Once);
        assert.equal(countOccurrences(combinedPromptText(characterCall), NOTE_SUITE.PlayerNote), NOTE_SUITE.Once);
      }
    }

    /**
     * @param {Array<object>} characterCalls
     * @returns {void}
     * @throws {Error}
     */
    function assertNoNoteOnCharacters(characterCalls) {
      assert.equal(characterCalls.length, NOTE_SUITE.CharacterCount);
      for (const characterCall of characterCalls) {
        assert.equal(combinedPromptText(characterCall).includes(CharacterBrain.Settings.PlayerNotePrefix), false);
        assert.equal(combinedPromptText(characterCall).includes(NOTE_SUITE.PlayerNote), false);
      }
    }

    it("the Director's current turn input and recent turns mark the player's narration", async () => {
      const world = openNoteWorld();
      try {
        const { engine, calls } = createNoteEngine(world, [NOTE_SUITE.AiNarration, NOTE_SUITE.SecondNarration]);
        await engine.runTurn({ campaignId: world.campaign.id, text: userText(NOTE_SUITE.NarrationText) });
        await engine.runTurn({ campaignId: world.campaign.id, text: NOTE_SUITE.SecondPlayerLine });
        assert.equal(calls.length, NOTE_SUITE.TwoTurnCalls);

        const firstInput = turnCalls(calls, NOTE_SUITE.FirstTurn).director.payload.messages[NOTE_SUITE.DirectorMessageIndex].content;
        assert.equal(firstInput.includes(HistoryMessageText.speakerLine(SpeakerLabel.PlayerNarratorName, NOTE_SUITE.NarrationText)), true);

        const secondInput = turnCalls(calls, NOTE_SUITE.SecondTurn).director.payload.messages[NOTE_SUITE.DirectorMessageIndex].content;
        assert.equal(secondInput.includes(HistoryMessageText.speakerLine(SpeakerLabel.PlayerNarratorName, NOTE_SUITE.NarrationText)), true);
        assert.equal(secondInput.includes(HistoryMessageText.speakerLine(SpeakerType.label(SpeakerType.Narrator), NOTE_SUITE.AiNarration)), true);
        assert.equal(secondInput.includes(HistoryMessageText.speakerLine(SpeakerLabel.PlayerNarratorName, NOTE_SUITE.AiNarration)), false);
      } finally {
        world.store.close();
      }
    });

    it("the Narrator and character this-turn blocks mark the player's narration", async () => {
      const world = openNoteWorld();
      try {
        const { engine, calls } = createNoteEngine(world, [NOTE_SUITE.AiNarration]);
        await engine.runTurn({ campaignId: world.campaign.id, text: userText(NOTE_SUITE.NarrationText) });
        assert.equal(calls.length, NOTE_SUITE.OneTurnCalls);

        const firstTurn = turnCalls(calls, NOTE_SUITE.FirstTurn);
        const narratorUserText = userContent(firstTurn.narrator);
        const stageClosePos = narratorUserText.indexOf(Narrator.Settings.StageNoteClose);
        assert.equal(stageClosePos >= NOTE_SUITE.FirstIndex, true);
        assert.equal(
          narratorUserText
            .slice(stageClosePos + Narrator.Settings.StageNoteClose.length)
            .startsWith(Narrator.Settings.SectionSeparator),
          true,
        );
        assert.equal(
          narratorUserText
            .slice(stageClosePos)
            .includes(HistoryMessageText.speakerLine(SpeakerLabel.PlayerNarratorName, NOTE_SUITE.NarrationText)),
          true,
        );
        assert.equal(narratorUserText.includes(NOTE_SUITE.LegacyThisTurnTag), false);
        assert.equal(firstTurn.characters.length, NOTE_SUITE.CharacterCount);
        for (const characterCall of firstTurn.characters) {
          const characterUserText = userContent(characterCall);
          const characterStageClosePos = characterUserText.indexOf(CharacterBrain.Settings.StageNoteClose);
          assert.equal(characterStageClosePos >= NOTE_SUITE.FirstIndex, true);
          assert.equal(
            characterUserText
              .slice(characterStageClosePos + CharacterBrain.Settings.StageNoteClose.length)
              .startsWith(CharacterBrain.Settings.SectionSeparator),
            true,
          );
          assert.equal(
            characterUserText
              .slice(characterStageClosePos)
              .includes(HistoryMessageText.speakerLine(SpeakerLabel.PlayerNarratorName, NOTE_SUITE.NarrationText)),
            true,
          );
          assert.equal(characterUserText.includes(NOTE_SUITE.LegacyThisTurnTag), false);
        }
      } finally {
        world.store.close();
      }
    });

    it('every character request carries the player note once on its turn; the Narrator request carries it once, as the direction line', async () => {
      const world = openNoteWorld();
      try {
        const { engine, calls } = createNoteEngine(world, [NOTE_SUITE.AiNarration]);
        await engine.runTurn({
          campaignId: world.campaign.id,
          text: userText(NOTE_SUITE.NarrationText),
          oocNudge: NOTE_SUITE.PlayerNote,
        });
        assert.equal(calls.length, NOTE_SUITE.OneTurnCalls);

        const firstTurn = turnCalls(calls, NOTE_SUITE.FirstTurn);
        assertNoteOnCharacters(firstTurn.characters);

        const narratorText = combinedPromptText(firstTurn.narrator);
        assert.equal(countOccurrences(narratorText, NOTE_SUITE.PlayerNote), NOTE_SUITE.Once);
        assert.equal(narratorText.includes(`${NOTE_SUITE.OocPrefix}${NOTE_SUITE.PlayerNote}`), true);
        assert.equal(narratorText.includes(CharacterBrain.Settings.PlayerNotePrefix), false);
      } finally {
        world.store.close();
      }
    });

    it('a Regenerate carries it again; the next turn without a note carries none', async () => {
      const world = openNoteWorld();
      try {
        const { engine, calls } = createNoteEngine(world, [
          NOTE_SUITE.AiNarration,
          NOTE_SUITE.AiNarration,
          NOTE_SUITE.SecondNarration,
        ]);
        await engine.runTurn({
          campaignId: world.campaign.id,
          text: userText(NOTE_SUITE.NarrationText),
          oocNudge: NOTE_SUITE.PlayerNote,
        });
        await engine.regenerateLastTurn({ campaignId: world.campaign.id });
        await engine.runTurn({ campaignId: world.campaign.id, text: NOTE_SUITE.SecondPlayerLine });
        assert.equal(calls.length, NOTE_SUITE.ThreeTurnCalls);

        assertNoteOnCharacters(turnCalls(calls, NOTE_SUITE.FirstTurn).characters);
        assertNoteOnCharacters(turnCalls(calls, NOTE_SUITE.SecondTurn).characters);
        assertNoNoteOnCharacters(turnCalls(calls, NOTE_SUITE.ThirdTurn).characters);
      } finally {
        world.store.close();
      }
    });

    it('the note is sent with every rule switched off', async () => {
      const world = openNoteWorld();
      try {
        switchRules(world, world.store.listCampaignRules(world.campaign.id).map((rule) => rule.ruleId), false);
        const { engine, calls } = createNoteEngine(world, [NOTE_SUITE.AiNarration]);
        await engine.runTurn({
          campaignId: world.campaign.id,
          text: userText(NOTE_SUITE.NarrationText),
          oocNudge: NOTE_SUITE.PlayerNote,
        });
        assert.equal(calls.length, NOTE_SUITE.OneTurnCalls);
        assertNoteOnCharacters(turnCalls(calls, NOTE_SUITE.FirstTurn).characters);
      } finally {
        world.store.close();
      }
    });
  });
});

const STRETCH_SUITE = Object.freeze({
  MaxTurns: 3,
  Scenarios: Object.freeze([
    Object.freeze({
      name: 'cuts exactly the limit into one stretch',
      olderSeqs: Object.freeze([1, 2, 3]),
      storedSummaries: Object.freeze([]),
      expected: Object.freeze([
        Object.freeze({ fromSeq: 1, toSeq: 3, seqs: Object.freeze([1, 2, 3]) }),
      ]),
    }),
    Object.freeze({
      name: 'starts a second stretch one past the limit',
      olderSeqs: Object.freeze([1, 2, 3, 4]),
      storedSummaries: Object.freeze([]),
      expected: Object.freeze([
        Object.freeze({ fromSeq: 1, toSeq: 3, seqs: Object.freeze([1, 2, 3]) }),
        Object.freeze({ fromSeq: 4, toSeq: 4, seqs: Object.freeze([4]) }),
      ]),
    }),
    Object.freeze({
      name: 'keeps one short of the limit as one stretch',
      olderSeqs: Object.freeze([1, 2]),
      storedSummaries: Object.freeze([]),
      expected: Object.freeze([
        Object.freeze({ fromSeq: 1, toSeq: 2, seqs: Object.freeze([1, 2]) }),
      ]),
    }),
    Object.freeze({
      name: 'counts turns, not sequence numbers, on sparse turns',
      olderSeqs: Object.freeze([2, 5, 9, 14]),
      storedSummaries: Object.freeze([]),
      expected: Object.freeze([
        Object.freeze({ fromSeq: 2, toSeq: 9, seqs: Object.freeze([2, 5, 9]) }),
        Object.freeze({ fromSeq: 14, toSeq: 14, seqs: Object.freeze([14]) }),
      ]),
    }),
    Object.freeze({
      name: 'skips turns under a stored summary at the start',
      olderSeqs: Object.freeze([1, 2, 3, 4, 5]),
      storedSummaries: Object.freeze([Object.freeze({ fromSeq: 1, toSeq: 2 })]),
      expected: Object.freeze([
        Object.freeze({ fromSeq: 3, toSeq: 5, seqs: Object.freeze([3, 4, 5]) }),
      ]),
    }),
    Object.freeze({
      name: 'never runs a stretch across a stored summary',
      olderSeqs: Object.freeze([1, 2, 3, 4, 5, 6]),
      storedSummaries: Object.freeze([Object.freeze({ fromSeq: 3, toSeq: 4 })]),
      expected: Object.freeze([
        Object.freeze({ fromSeq: 1, toSeq: 2, seqs: Object.freeze([1, 2]) }),
        Object.freeze({ fromSeq: 5, toSeq: 6, seqs: Object.freeze([5, 6]) }),
      ]),
    }),
    Object.freeze({
      name: 'skips turns under a stored summary at the end',
      olderSeqs: Object.freeze([1, 2, 3, 4]),
      storedSummaries: Object.freeze([Object.freeze({ fromSeq: 3, toSeq: 4 })]),
      expected: Object.freeze([
        Object.freeze({ fromSeq: 1, toSeq: 2, seqs: Object.freeze([1, 2]) }),
      ]),
    }),
    Object.freeze({
      name: 'gives no stretch when every turn is under a stored summary',
      olderSeqs: Object.freeze([1, 2]),
      storedSummaries: Object.freeze([Object.freeze({ fromSeq: 1, toSeq: 2 })]),
      expected: Object.freeze([]),
    }),
  ]),
});

describe('BrainStretches', () => {
  for (const scenario of STRETCH_SUITE.Scenarios) {
    it(scenario.name, () => {
      assert.deepEqual(
        BrainStretches.cut({
          olderSeqs: scenario.olderSeqs,
          storedSummaries: scenario.storedSummaries,
          maxTurns: STRETCH_SUITE.MaxTurns,
        }),
        scenario.expected,
      );
    });
  }
});

const SUMMARY_REQUEST_SUITE = Object.freeze({
  Name: 'Lize',
  TurnsText: 'Frost: Hello.\nLize: Hm.',
  Witnessed: 'as Lize witnessed them',
  TurnsBlock: '<turns>\nFrost: Hello.\nLize: Hm.\n</turns>',
  BuildTitle: 'names the character and wraps the turns',
  Readings: Object.freeze([
    Object.freeze({
      name: 'keeps the first five of six lines',
      text: '<summary>One.\nTwo.\nThree.\nFour.\nFive.\nSix.</summary>',
      expected: Object.freeze(['One.', 'Two.', 'Three.', 'Four.', 'Five.']),
    }),
    Object.freeze({
      name: 'reads an empty answer as no lines',
      text: '',
      expected: Object.freeze([]),
    }),
    Object.freeze({
      name: 'reads the whole text when the tag is missing',
      text: 'One.\nTwo.',
      expected: Object.freeze(['One.', 'Two.']),
    }),
    Object.freeze({
      name: 'ignores text around the tag',
      text: 'Here it is.\n<summary>One.\nTwo.</summary>\nDone.',
      expected: Object.freeze(['One.', 'Two.']),
    }),
    Object.freeze({
      name: 'drops a line over 500 characters',
      text: `<summary>One.\n${'a'.repeat(501)}\nTwo.</summary>`,
      expected: Object.freeze(['One.', 'Two.']),
    }),
    Object.freeze({
      name: 'drops a line holding a tag character',
      text: '<summary>One.\nHe counted 1 < 2.\nTwo.</summary>',
      expected: Object.freeze(['One.', 'Two.']),
    }),
    Object.freeze({
      name: 'drops blank lines',
      text: '<summary>\nOne.\n\n   \nTwo.\n</summary>',
      expected: Object.freeze(['One.', 'Two.']),
    }),
    Object.freeze({
      name: 'reads the tag inside a code fence',
      text: '```xml\n<summary>\nOne.\nTwo.\n</summary>\n```',
      expected: Object.freeze(['One.', 'Two.']),
    }),
  ]),
});

describe('BrainSummaryRequest', () => {
  it(SUMMARY_REQUEST_SUITE.BuildTitle, () => {
    const messages = BrainSummaryRequest.buildMessages({
      name: SUMMARY_REQUEST_SUITE.Name,
      turnsText: SUMMARY_REQUEST_SUITE.TurnsText,
    });
    assert.equal(messages.length, 2);
    assert.equal(messages[0].role, BrainSummaryRequest.Settings.RoleSystem);
    assert.equal(messages[0].content.includes(SUMMARY_REQUEST_SUITE.Witnessed), true);
    assert.equal(messages[0].content.endsWith(BrainSummaryRequest.Settings.AnswerRule), true);
    assert.equal(messages[1].role, BrainSummaryRequest.Settings.RoleUser);
    assert.equal(messages[1].content, SUMMARY_REQUEST_SUITE.TurnsBlock);
  });

  for (const reading of SUMMARY_REQUEST_SUITE.Readings) {
    it(reading.name, () => {
      assert.deepEqual(BrainSummaryRequest.read(reading.text), reading.expected);
    });
  }
});

const ROUND_REQUEST_SUITE = Object.freeze({
  Character: Object.freeze({ name: 'Lize' }),
  Campaign: Object.freeze({ premise: 'A caravan crosses the salt flats.', styleNotes: 'Slow burn.' }),
  EmptyCampaign: Object.freeze({ premise: '', styleNotes: '' }),
  EmptyText: '',
  CardFields: Object.freeze({ personalitySummary: 'Sharp-eyed quartermaster.' }),
  DirectionText: 'She will come to trust Frost.',
  Entries: Object.freeze([
    Object.freeze({ id: 'entry-like', kind: EntryKind.Like, aboutName: null, text: 'black tea', state: EntryState.Current }),
    Object.freeze({ id: 'entry-direction', kind: EntryKind.Direction, aboutName: null, text: 'She will come to trust Frost.', state: EntryState.Current }),
    Object.freeze({ id: 'entry-relationship', kind: EntryKind.Relationship, aboutName: 'Frost', text: 'wary of him', state: EntryState.Current }),
    Object.freeze({ id: 'entry-retired', kind: EntryKind.Want, aboutName: null, text: 'a way out', state: EntryState.Retired }),
    Object.freeze({ id: 'entry-status', kind: EntryKind.Status, aboutName: null, text: 'guarded', state: EntryState.Current }),
  ]),
  AliasPairs: Object.freeze([
    Object.freeze(['e1', 'entry-status']),
    Object.freeze(['e2', 'entry-relationship']),
    Object.freeze(['e3', 'entry-like']),
  ]),
  StoryState: '<story_state>\n- Lize: role: quartermaster\n</story_state>',
  Earlier: Object.freeze([
    Object.freeze({ fromSeq: 1, toSeq: 3, text: 'Lize counted the stores.\nFrost paid her.', revised: true }),
    Object.freeze({ fromSeq: 4, toSeq: 6, text: 'Frost hired a guide.', revised: false }),
  ]),
  PlainEarlier: Object.freeze([
    Object.freeze({ fromSeq: 4, toSeq: 6, text: 'Frost hired a guide.', revised: false }),
  ]),
  Witnessed: 'Frost: Hello.\nLize: Hm.',
  Intro: 'You keep the inner life of Lize, a character in an ongoing adult fiction roleplay. You write no story text. From what Lize lived through, you update what Lize has come to feel, believe and want.',
  CampaignBlock: '<campaign>\nPremise: A caravan crosses the salt flats.\nStyle: Slow burn.\n</campaign>',
  IdentityBlock: '<identity>\nPersonality: Sharp-eyed quartermaster.\n</identity>',
  AuthorIntentBlock: '<author_intent>\nShe will come to trust Frost.\n</author_intent>',
  LorebookBlock: '<lorebook>\n[e1] Status: guarded\n[e2] Relationship with Frost: wary of him\n[e3] Like: black tea\n</lorebook>',
  EarlierBlock: '<earlier>\nRevised, turns 1 to 3:\nLize counted the stores.\nFrost paid her.\n\nFrost hired a guide.\n</earlier>',
  PlainEarlierBlock: '<earlier>\nFrost hired a guide.\n</earlier>',
  WitnessedBlock: '<witnessed>\nFrost: Hello.\nLize: Hm.\n</witnessed>',
  RevisedLine: 'Revised, turns 1 to 3:',
  SourcesAll: 'Work only from <story_state>, <earlier> and <witnessed>. Never invent an event.',
  SourcesWitnessed: 'Work only from <witnessed>. Never invent an event.',
  IdentityRule: 'Never restate <identity>. Never propose a change to name, appearance or way of speaking.',
  DraftCoreRule: 'Never propose a change to name or appearance.',
  OneLine: 'One entry is one short line of at most 500 characters, written as Lize sees it.',
  AddShape: '<add kind="status|relationship|want|belief|like|dislike|sexual_preference|trait|habit|ability|other" about="{person, for a relationship}">text</add>',
  DraftLine: "Lize's card is empty. Also draft it from <story_state>, <earlier> and <witnessed>:",
  FieldShape: '<field name="personalitySummary|traits|habits|behavior|likes|dislikes|sexualityOrientation|sexualityKinks|sexualityLikes|sexualityDislikes|speakingStyle|speakingQuirks|scenario">text</field>',
  Titles: Object.freeze({
    Full: 'sends every block with its rule lines',
    Minimal: 'leaves out every empty block with its rule lines',
    Direction: 'puts Direction entries only in the author intent block',
    Ids: 'shows no database id in either message',
    Draft: 'asks for a card draft on an empty card',
    Revised: 'marks revised summaries and adds their rule line',
  }),
  SourceScenarios: Object.freeze([
    Object.freeze({
      name: 'names two blocks in the first rule line when the story state is empty',
      overrides: Object.freeze({ storyState: '' }),
      expected: 'Work only from <earlier> and <witnessed>. Never invent an event.',
    }),
    Object.freeze({
      name: 'names one block in the first rule line when only summaries are sent',
      overrides: Object.freeze({ storyState: '', witnessed: '' }),
      expected: 'Work only from <earlier>. Never invent an event.',
    }),
  ]),
});

describe('BrainRoundRequest', () => {
  const suite = ROUND_REQUEST_SUITE;
  const settings = BrainRoundRequest.Settings;
  const rule = settings.Rule;
  const name = suite.Character.name;

  /**
   * @param {object} overrides
   * @returns {{messages: ReadonlyArray<{role: string, content: string}>, aliases: Map<string, string>}}
   * @throws {TypeError | RangeError}
   */
  function buildRound(overrides) {
    return BrainRoundRequest.buildMessages({
      campaign: suite.Campaign,
      character: suite.Character,
      card: CharacterCard.fromObject(suite.CardFields),
      entries: suite.Entries,
      draft: false,
      storyState: suite.StoryState,
      earlier: suite.Earlier,
      witnessed: suite.Witnessed,
      ...overrides,
    });
  }

  /**
   * @param {ReadonlyArray<string>} blocks
   * @param {ReadonlyArray<string>} ruleLines
   * @returns {string}
   */
  function systemText(blocks, ruleLines) {
    return [
      ...blocks,
      [`<${settings.Tag.Rules}>`, ...ruleLines, `</${settings.Tag.Rules}>`].join(settings.LineSeparator),
    ].join(settings.SectionSeparator);
  }

  it(suite.Titles.Full, () => {
    const result = buildRound({});
    assert.equal(result.messages.length, 2);
    assert.equal(result.messages[0].role, settings.RoleSystem);
    assert.equal(result.messages[1].role, settings.RoleUser);
    assert.equal(
      result.messages[0].content,
      systemText(
        [suite.Intro, suite.CampaignBlock, suite.IdentityBlock, suite.AuthorIntentBlock, suite.LorebookBlock],
        [
          suite.SourcesAll, rule.revised(name), rule.authorIntent(name), rule.smallSteps(name),
          rule.OnlyChanges, suite.IdentityRule, suite.OneLine, rule.mayBeWrong(name), rule.AnswerShape,
          suite.AddShape, rule.ReplaceShape, rule.RetireShape, rule.NoneShape,
        ],
      ),
    );
    assert.equal(
      result.messages[1].content,
      [suite.StoryState, suite.EarlierBlock, suite.WitnessedBlock].join(settings.SectionSeparator),
    );
  });

  it(suite.Titles.Minimal, () => {
    const result = buildRound({
      campaign: suite.EmptyCampaign,
      card: CharacterCard.empty(),
      entries: [],
      storyState: suite.EmptyText,
      earlier: [],
    });
    assert.equal(
      result.messages[0].content,
      systemText(
        [suite.Intro],
        [
          suite.SourcesWitnessed, rule.OnlyChanges, rule.NoCoreChange, suite.OneLine, rule.mayBeWrong(name),
          rule.AnswerShape, suite.AddShape, rule.NoneShape,
        ],
      ),
    );
    assert.equal(result.messages[1].content, suite.WitnessedBlock);
    assert.equal(result.aliases.size, 0);
  });

  it(suite.Titles.Direction, () => {
    const result = buildRound({});
    assert.equal(result.messages[0].content.split(suite.DirectionText).length, 2);
    assert.equal(result.messages[0].content.includes(suite.AuthorIntentBlock), true);
    assert.equal(result.messages[1].content.includes(suite.DirectionText), false);
  });

  it(suite.Titles.Ids, () => {
    const result = buildRound({});
    assert.deepEqual([...result.aliases], suite.AliasPairs);
    for (const entry of suite.Entries) {
      assert.equal(result.messages[0].content.includes(entry.id), false);
      assert.equal(result.messages[1].content.includes(entry.id), false);
    }
  });

  it(suite.Titles.Draft, () => {
    const result = buildRound({ draft: true, card: CharacterCard.empty() });
    assert.equal(
      result.messages[0].content,
      systemText(
        [suite.Intro, suite.CampaignBlock, suite.AuthorIntentBlock, suite.LorebookBlock],
        [
          suite.SourcesAll, rule.revised(name), rule.authorIntent(name), rule.smallSteps(name), rule.OnlyChanges,
          suite.DraftCoreRule, suite.OneLine, rule.mayBeWrong(name), rule.AnswerShape, suite.AddShape,
          rule.ReplaceShape, rule.RetireShape, rule.NoneShape, suite.DraftLine, suite.FieldShape,
        ],
      ),
    );
  });

  it(suite.Titles.Revised, () => {
    const revised = buildRound({});
    assert.equal(revised.messages[1].content.includes(suite.RevisedLine), true);
    assert.equal(revised.messages[0].content.includes(rule.revised(name)), true);
    const plain = buildRound({ earlier: suite.PlainEarlier });
    assert.equal(
      plain.messages[1].content,
      [suite.StoryState, suite.PlainEarlierBlock, suite.WitnessedBlock].join(settings.SectionSeparator),
    );
    assert.equal(plain.messages[0].content.includes(rule.revised(name)), false);
  });

  for (const scenario of suite.SourceScenarios) {
    it(scenario.name, () => {
      assert.equal(
        buildRound(scenario.overrides).messages[0].content.includes(
          `<${settings.Tag.Rules}>${settings.LineSeparator}${scenario.expected}${settings.LineSeparator}`,
        ),
        true,
      );
    });
  }
});

/**
 * @param {string} kind
 * @param {string | null} aboutName
 * @param {string} text
 * @returns {Readonly<object>}
 */
function expectedAdd(kind, aboutName, text) {
  return Object.freeze({ action: ProposalAction.Add, entryId: null, kind, aboutName, field: null, text });
}

/**
 * @param {string} action
 * @param {{id: string, kind: string, aboutName: string | null}} entry
 * @param {string | null} text
 * @returns {Readonly<object>}
 */
function expectedOnEntry(action, entry, text) {
  return Object.freeze({ action, entryId: entry.id, kind: entry.kind, aboutName: entry.aboutName, field: null, text });
}

/**
 * @param {string} field
 * @param {string} text
 * @returns {Readonly<object>}
 */
function expectedField(field, text) {
  return Object.freeze({ action: ProposalAction.Field, entryId: null, kind: null, aboutName: null, field, text });
}

/**
 * @param {ReadonlyArray<object>} proposals
 * @param {number} droppedTags
 * @param {boolean} none
 * @returns {Readonly<object>}
 */
function expectedReading(proposals, droppedTags, none) {
  return Object.freeze({ proposals: Object.freeze(proposals), droppedTags, none });
}

const ANSWER_FIXTURE = Object.freeze({
  Cast: Object.freeze([
    Object.freeze({ id: 'char-frost', name: 'Frost', slug: 'frost', aliases: Object.freeze(['Greywolf']), archived: false }),
    Object.freeze({ id: 'char-viola', name: 'Viola', slug: 'viola', aliases: Object.freeze([]), archived: false }),
    Object.freeze({ id: 'char-marek', name: 'Marek', slug: 'marek', aliases: Object.freeze(['Bear']), archived: true }),
  ]),
  Status: Object.freeze({ id: 'entry-status', kind: EntryKind.Status, aboutName: null, aboutCharacterId: null, text: 'guarded', state: EntryState.Current }),
  Frost: Object.freeze({ id: 'entry-frost', kind: EntryKind.Relationship, aboutName: 'Frost', aboutCharacterId: 'char-frost', text: 'wary of him', state: EntryState.Current }),
  Like: Object.freeze({ id: 'entry-like', kind: EntryKind.Like, aboutName: null, aboutCharacterId: null, text: 'black tea', state: EntryState.Current }),
  Direction: Object.freeze({ id: 'entry-direction', kind: EntryKind.Direction, aboutName: null, aboutCharacterId: null, text: 'She will come to trust Frost.', state: EntryState.Current }),
  Marek: Object.freeze({ id: 'entry-marek', kind: EntryKind.Relationship, aboutName: 'Marek', aboutCharacterId: 'char-marek', text: 'misses him', state: EntryState.Current }),
  Alias: Object.freeze({ Status: 'e1', Frost: 'e2', Like: 'e3', Marek: 'e4', Unknown: 'e9' }),
  Field: Object.freeze({ Traits: 'traits', Hair: 'hair' }),
  Name: Object.freeze({ Viola: 'Viola', FrostAlias: 'Greywolf', MarekAlias: 'Bear' }),
  UnknownKind: 'mood',
  Text: Object.freeze({
    Want: 'a warm bed',
    GreenTea: 'green tea',
    RedTea: 'red tea',
    Trusts: 'trusts him a little',
    AtEase: 'at ease',
    Calm: 'calm',
    LikesHer: 'likes her',
    EnviesHer: 'envies her',
    Patience: 'his patience',
    Watchful: 'Watchful.',
    Loud: 'Loud.',
    LikeOtherCase: 'Black Tea',
    Restless: 'restless',
    Betray: 'She will betray Frost.',
    TwoLines: 'a warm bed\nand a fire',
    TagChar: 'fewer than < three guards',
    TooLong: 'a'.repeat(501),
    LongAbout: 'a'.repeat(61),
    Prose: 'Nothing to say.',
    ProseBefore: 'Here is what changed.',
    ProseAfter: 'That is all.',
    FenceOpen: '```xml',
    FenceClose: '```',
    Break: '\n',
  }),
});

const ANSWER_SUITE = Object.freeze({
  Entries: Object.freeze([ANSWER_FIXTURE.Status, ANSWER_FIXTURE.Frost, ANSWER_FIXTURE.Marek, ANSWER_FIXTURE.Like, ANSWER_FIXTURE.Direction]),
  Aliases: new Map([
    [ANSWER_FIXTURE.Alias.Status, ANSWER_FIXTURE.Status.id],
    [ANSWER_FIXTURE.Alias.Frost, ANSWER_FIXTURE.Frost.id],
    [ANSWER_FIXTURE.Alias.Like, ANSWER_FIXTURE.Like.id],
    [ANSWER_FIXTURE.Alias.Marek, ANSWER_FIXTURE.Marek.id],
  ]),
  Scenarios: Object.freeze([
    Object.freeze({
      name: 'reads an add',
      draft: false,
      text: `<add kind="${EntryKind.Want}">${ANSWER_FIXTURE.Text.Want}</add>`,
      expected: expectedReading([expectedAdd(EntryKind.Want, null, ANSWER_FIXTURE.Text.Want)], 0, false),
    }),
    Object.freeze({
      name: 'reads a replace',
      draft: false,
      text: `<replace id="${ANSWER_FIXTURE.Alias.Like}">${ANSWER_FIXTURE.Text.GreenTea}</replace>`,
      expected: expectedReading([expectedOnEntry(ProposalAction.Replace, ANSWER_FIXTURE.Like, ANSWER_FIXTURE.Text.GreenTea)], 0, false),
    }),
    Object.freeze({
      name: 'reads a retire',
      draft: false,
      text: `<retire id="${ANSWER_FIXTURE.Alias.Like}"/>`,
      expected: expectedReading([expectedOnEntry(ProposalAction.Retire, ANSWER_FIXTURE.Like, null)], 0, false),
    }),
    Object.freeze({
      name: 'reads none alone',
      draft: false,
      text: '<none/>',
      expected: expectedReading([], 0, true),
    }),
    Object.freeze({
      name: 'reads a field in a draft',
      draft: true,
      text: `<field name="${ANSWER_FIXTURE.Field.Traits}">${ANSWER_FIXTURE.Text.Watchful}</field>`,
      expected: expectedReading([expectedField(ANSWER_FIXTURE.Field.Traits, ANSWER_FIXTURE.Text.Watchful)], 0, false),
    }),
    Object.freeze({
      name: 'reads every tag in one answer',
      draft: true,
      text: `<retire id="${ANSWER_FIXTURE.Alias.Like}"/>${ANSWER_FIXTURE.Text.Break}<replace id="${ANSWER_FIXTURE.Alias.Frost}">${ANSWER_FIXTURE.Text.Trusts}</replace>${ANSWER_FIXTURE.Text.Break}<add kind="${EntryKind.Want}">${ANSWER_FIXTURE.Text.Want}</add>${ANSWER_FIXTURE.Text.Break}<field name="${ANSWER_FIXTURE.Field.Traits}">${ANSWER_FIXTURE.Text.Watchful}</field>`,
      expected: expectedReading([
        expectedAdd(EntryKind.Want, null, ANSWER_FIXTURE.Text.Want),
        expectedOnEntry(ProposalAction.Replace, ANSWER_FIXTURE.Frost, ANSWER_FIXTURE.Text.Trusts),
        expectedOnEntry(ProposalAction.Retire, ANSWER_FIXTURE.Like, null),
        expectedField(ANSWER_FIXTURE.Field.Traits, ANSWER_FIXTURE.Text.Watchful),
      ], 0, false),
    }),
    Object.freeze({
      name: 'reads tags between prose',
      draft: false,
      text: `${ANSWER_FIXTURE.Text.ProseBefore}${ANSWER_FIXTURE.Text.Break}<add kind="${EntryKind.Want}">${ANSWER_FIXTURE.Text.Want}</add>${ANSWER_FIXTURE.Text.Break}${ANSWER_FIXTURE.Text.ProseAfter}`,
      expected: expectedReading([expectedAdd(EntryKind.Want, null, ANSWER_FIXTURE.Text.Want)], 0, false),
    }),
    Object.freeze({
      name: 'reads upper-case tag names',
      draft: false,
      text: `<ADD KIND="${EntryKind.Want}">${ANSWER_FIXTURE.Text.Want}</ADD>`,
      expected: expectedReading([expectedAdd(EntryKind.Want, null, ANSWER_FIXTURE.Text.Want)], 0, false),
    }),
    Object.freeze({
      name: 'reads tags inside a code fence',
      draft: false,
      text: `${ANSWER_FIXTURE.Text.FenceOpen}${ANSWER_FIXTURE.Text.Break}<add kind="${EntryKind.Want}">${ANSWER_FIXTURE.Text.Want}</add>${ANSWER_FIXTURE.Text.Break}${ANSWER_FIXTURE.Text.FenceClose}`,
      expected: expectedReading([expectedAdd(EntryKind.Want, null, ANSWER_FIXTURE.Text.Want)], 0, false),
    }),
    Object.freeze({
      name: 'drops an add with single-quoted attributes',
      draft: false,
      text: `<add kind='${EntryKind.Want}'>${ANSWER_FIXTURE.Text.Want}</add>`,
      expected: expectedReading([], 1, false),
    }),
    Object.freeze({
      name: 'ignores an unclosed tag',
      draft: false,
      text: `<add kind="${EntryKind.Want}">${ANSWER_FIXTURE.Text.Want}`,
      expected: expectedReading([], 0, false),
    }),
    Object.freeze({
      name: 'drops an unknown kind',
      draft: false,
      text: `<add kind="${ANSWER_FIXTURE.UnknownKind}">${ANSWER_FIXTURE.Text.Restless}</add>`,
      expected: expectedReading([], 1, false),
    }),
    Object.freeze({
      name: 'drops kind direction',
      draft: false,
      text: `<add kind="${EntryKind.Direction}">${ANSWER_FIXTURE.Text.Betray}</add>`,
      expected: expectedReading([], 1, false),
    }),
    Object.freeze({
      name: 'drops an alias that was not offered',
      draft: false,
      text: `<replace id="${ANSWER_FIXTURE.Alias.Unknown}">${ANSWER_FIXTURE.Text.GreenTea}</replace><retire id="${ANSWER_FIXTURE.Alias.Unknown}"/>`,
      expected: expectedReading([], 2, false),
    }),
    Object.freeze({
      name: 'drops text over 500 characters',
      draft: false,
      text: `<add kind="${EntryKind.Want}">${ANSWER_FIXTURE.Text.TooLong}</add>`,
      expected: expectedReading([], 1, false),
    }),
    Object.freeze({
      name: 'drops text with a line break',
      draft: false,
      text: `<add kind="${EntryKind.Want}">${ANSWER_FIXTURE.Text.TwoLines}</add>`,
      expected: expectedReading([], 1, false),
    }),
    Object.freeze({
      name: 'drops text with a tag character',
      draft: false,
      text: `<add kind="${EntryKind.Want}">${ANSWER_FIXTURE.Text.TagChar}</add>`,
      expected: expectedReading([], 1, false),
    }),
    Object.freeze({
      name: 'drops an add that repeats a current entry in another case',
      draft: false,
      text: `<add kind="${EntryKind.Like}">${ANSWER_FIXTURE.Text.LikeOtherCase}</add>`,
      expected: expectedReading([], 1, false),
    }),
    Object.freeze({
      name: 'drops a replace that repeats the current text',
      draft: false,
      text: `<replace id="${ANSWER_FIXTURE.Alias.Like}">${ANSWER_FIXTURE.Text.LikeOtherCase}</replace>`,
      expected: expectedReading([], 1, false),
    }),
    Object.freeze({
      name: 'drops a relationship without about',
      draft: false,
      text: `<add kind="${EntryKind.Relationship}">${ANSWER_FIXTURE.Text.LikesHer}</add>`,
      expected: expectedReading([], 1, false),
    }),
    Object.freeze({
      name: 'drops a relationship with an about over 60 characters',
      draft: false,
      text: `<add kind="${EntryKind.Relationship}" about="${ANSWER_FIXTURE.Text.LongAbout}">${ANSWER_FIXTURE.Text.LikesHer}</add>`,
      expected: expectedReading([], 1, false),
    }),
    Object.freeze({
      name: 'ignores about on a like',
      draft: false,
      text: `<add kind="${EntryKind.Like}" about="${ANSWER_FIXTURE.Frost.aboutName}">${ANSWER_FIXTURE.Text.Patience}</add>`,
      expected: expectedReading([expectedAdd(EntryKind.Like, null, ANSWER_FIXTURE.Text.Patience)], 0, false),
    }),
    Object.freeze({
      name: 'turns an add for a person with a current relationship into a change',
      draft: false,
      text: `<add kind="${EntryKind.Relationship}" about="${ANSWER_FIXTURE.Frost.aboutName}">${ANSWER_FIXTURE.Text.Trusts}</add>`,
      expected: expectedReading([expectedOnEntry(ProposalAction.Replace, ANSWER_FIXTURE.Frost, ANSWER_FIXTURE.Text.Trusts)], 0, false),
    }),
    Object.freeze({
      name: 'turns an add by the alias of a linked character into a change',
      draft: false,
      text: `<add kind="${EntryKind.Relationship}" about="${ANSWER_FIXTURE.Name.FrostAlias}">${ANSWER_FIXTURE.Text.Trusts}</add>`,
      expected: expectedReading([expectedOnEntry(ProposalAction.Replace, ANSWER_FIXTURE.Frost, ANSWER_FIXTURE.Text.Trusts)], 0, false),
    }),
    Object.freeze({
      name: 'turns an add by the alias of an archived linked character into a change',
      draft: false,
      text: `<add kind="${EntryKind.Relationship}" about="${ANSWER_FIXTURE.Name.MarekAlias}">${ANSWER_FIXTURE.Text.Trusts}</add>`,
      expected: expectedReading([expectedOnEntry(ProposalAction.Replace, ANSWER_FIXTURE.Marek, ANSWER_FIXTURE.Text.Trusts)], 0, false),
    }),
    Object.freeze({
      name: 'turns an added status into a change of the current status',
      draft: false,
      text: `<add kind="${EntryKind.Status}">${ANSWER_FIXTURE.Text.AtEase}</add>`,
      expected: expectedReading([expectedOnEntry(ProposalAction.Replace, ANSWER_FIXTURE.Status, ANSWER_FIXTURE.Text.AtEase)], 0, false),
    }),
    Object.freeze({
      name: 'keeps the first of two adds for one empty slot',
      draft: false,
      text: `<add kind="${EntryKind.Relationship}" about="${ANSWER_FIXTURE.Name.Viola}">${ANSWER_FIXTURE.Text.LikesHer}</add><add kind="${EntryKind.Relationship}" about="${ANSWER_FIXTURE.Name.Viola}">${ANSWER_FIXTURE.Text.EnviesHer}</add>`,
      expected: expectedReading([expectedAdd(EntryKind.Relationship, ANSWER_FIXTURE.Name.Viola, ANSWER_FIXTURE.Text.LikesHer)], 1, false),
    }),
    Object.freeze({
      name: 'lets a retire win over a replace and an add that became a change',
      draft: false,
      text: `<add kind="${EntryKind.Status}">${ANSWER_FIXTURE.Text.AtEase}</add><replace id="${ANSWER_FIXTURE.Alias.Status}">${ANSWER_FIXTURE.Text.Calm}</replace><retire id="${ANSWER_FIXTURE.Alias.Status}"/>`,
      expected: expectedReading([expectedOnEntry(ProposalAction.Retire, ANSWER_FIXTURE.Status, null)], 2, false),
    }),
    Object.freeze({
      name: 'lets a replace win over an add that became a change',
      draft: false,
      text: `<add kind="${EntryKind.Status}">${ANSWER_FIXTURE.Text.AtEase}</add><replace id="${ANSWER_FIXTURE.Alias.Status}">${ANSWER_FIXTURE.Text.Calm}</replace>`,
      expected: expectedReading([expectedOnEntry(ProposalAction.Replace, ANSWER_FIXTURE.Status, ANSWER_FIXTURE.Text.Calm)], 1, false),
    }),
    Object.freeze({
      name: 'keeps the first of two replaces of one entry',
      draft: false,
      text: `<replace id="${ANSWER_FIXTURE.Alias.Like}">${ANSWER_FIXTURE.Text.GreenTea}</replace><replace id="${ANSWER_FIXTURE.Alias.Like}">${ANSWER_FIXTURE.Text.RedTea}</replace>`,
      expected: expectedReading([expectedOnEntry(ProposalAction.Replace, ANSWER_FIXTURE.Like, ANSWER_FIXTURE.Text.GreenTea)], 1, false),
    }),
    Object.freeze({
      name: 'does not read a field outside a draft',
      draft: false,
      text: `<field name="${ANSWER_FIXTURE.Field.Traits}">${ANSWER_FIXTURE.Text.Watchful}</field>`,
      expected: expectedReading([], 0, false),
    }),
    Object.freeze({
      name: 'drops an unknown field name',
      draft: true,
      text: `<field name="${ANSWER_FIXTURE.Field.Hair}">${ANSWER_FIXTURE.Text.Watchful}</field>`,
      expected: expectedReading([], 1, false),
    }),
    Object.freeze({
      name: 'keeps the first of two of one field',
      draft: true,
      text: `<field name="${ANSWER_FIXTURE.Field.Traits}">${ANSWER_FIXTURE.Text.Watchful}</field><field name="${ANSWER_FIXTURE.Field.Traits}">${ANSWER_FIXTURE.Text.Loud}</field>`,
      expected: expectedReading([expectedField(ANSWER_FIXTURE.Field.Traits, ANSWER_FIXTURE.Text.Watchful)], 1, false),
    }),
    Object.freeze({
      name: 'reads none beside proposals',
      draft: false,
      text: `<add kind="${EntryKind.Want}">${ANSWER_FIXTURE.Text.Want}</add><none/>`,
      expected: expectedReading([expectedAdd(EntryKind.Want, null, ANSWER_FIXTURE.Text.Want)], 0, true),
    }),
    Object.freeze({
      name: 'finds nothing in plain prose',
      draft: false,
      text: ANSWER_FIXTURE.Text.Prose,
      expected: expectedReading([], 0, false),
    }),
    Object.freeze({
      name: 'counts every dropped tag',
      draft: false,
      text: `<add kind="${ANSWER_FIXTURE.UnknownKind}">${ANSWER_FIXTURE.Text.Restless}</add><replace id="${ANSWER_FIXTURE.Alias.Unknown}">${ANSWER_FIXTURE.Text.GreenTea}</replace><retire id="${ANSWER_FIXTURE.Alias.Unknown}"/><add kind="${EntryKind.Want}">${ANSWER_FIXTURE.Text.Want}</add>`,
      expected: expectedReading([expectedAdd(EntryKind.Want, null, ANSWER_FIXTURE.Text.Want)], 3, false),
    }),
  ]),
});

describe('BrainRoundAnswer', () => {
  for (const scenario of ANSWER_SUITE.Scenarios) {
    it(scenario.name, () => {
      assert.deepEqual(
        BrainRoundAnswer.read({
          text: scenario.text,
          aliases: ANSWER_SUITE.Aliases,
          entries: ANSWER_SUITE.Entries,
          draft: scenario.draft,
          cast: ANSWER_FIXTURE.Cast,
        }),
        scenario.expected,
      );
    });
  }
});

const PLAN_SUITE = Object.freeze({
  BrainModel: 'openai/gpt-4.1',
  ScribeModel: 'openai/gpt-4.1-mini',
  Blank: '',
  UnknownId: 'missing-id',
  TurnText: 'The fire burned low.',
  SceneNumber: 1,
  FewTurns: 2,
  ThreeTurns: 3,
  MemoryDb: ':memory:',
  Status: Object.freeze({ NotFound: 404, Conflict: 409 }),
  Proposal: Object.freeze({
    action: ProposalAction.Add,
    entryId: null,
    kind: EntryKind.Want,
    aboutName: null,
    field: null,
    text: 'a warm bed',
  }),
  EmptyResult: Object.freeze({
    readFromSeq: null,
    readToSeq: null,
    readTurns: 0,
    summarisedTurns: 0,
    skippedTurns: 0,
    droppedTags: 0,
    truncated: false,
    spendId: null,
  }),
  Messages: Object.freeze({
    NotFound: 'Not found.',
    LizeWaiting: 'Lize has proposals waiting. Decide them first.',
    ViolaNothingNew: 'Nothing new for Viola since her last round.',
    NobodyCovered: 'Nothing new for any main character since the last round.',
    BrainModelMissing: 'Brain round model is not configured.',
    ScribeModelMissing: 'Scribe model is not configured.',
    RoundRunning: 'A brain round is already running for this campaign.',
    /**
     * @param {string} name
     * @returns {string}
     */
    notMain(name) {
      return `${name} is not a main character in play.`;
    },
    /**
     * @param {string} campaignId
     * @param {string} slotName
     * @param {boolean} includeOverrides
     * @returns {string}
     */
    blocked(campaignId, slotName, includeOverrides) {
      return `The ${slotName} slot of ${campaignId} is not served (overrides ${includeOverrides}).`;
    },
  }),
  Titles: Object.freeze({
    UnknownCampaign: 'refuses an unknown campaign',
    UnknownCharacter: 'refuses a listed id that is not a character of the campaign',
    NotMain: 'refuses a listed character who is recurring, the player or archived',
    ProposalsWaiting: 'refuses a listed character with proposals waiting',
    NothingNew: 'refuses a listed character with nothing new',
    NobodyCovered: 'refuses when nobody is covered',
    BrainModelBlank: 'refuses a blank Brain round model',
    BrainModelUnserved: 'refuses a Brain round model no provider serves',
    ScribeNotNeeded: 'does not ask for the Scribe model in a first round',
    ScribeBlank: 'refuses a blank Scribe model when a summary is needed',
    ScribeUnserved: 'refuses a Scribe model no provider serves when a summary is needed',
    RoundRunning: 'refuses while a round is running',
    EveryCovered: 'plans every covered character in name order',
    ListedOnly: 'plans only the listed characters',
    SecondRound: 'needs the Scribe for every character past her first round',
    ScribeBlankFewTurns: 'refuses a blank Scribe model for a second round with few new turns',
    ScribeBlankMixed: 'needs the Scribe when any character is past her first round',
  }),
});

/**
 * @param {{models: Record<string, string>, unservedSlots: ReadonlyArray<string>, handlers?: Array<object | Function>, contextLengths?: Record<string, number | null>, dbPath?: string}} options
 * @returns {ReturnType<typeof createWorldFixture> & {service: BrainRoundService, calls: Array<{payload: object, signal: AbortSignal | undefined}>, scribeService: ScribeService, modelAvailability: object, dbPath: string}}
 * @throws {Error}
 */
function createRoundWorld({ models, unservedSlots, handlers = [], contextLengths = {}, dbPath = PLAN_SUITE.MemoryDb }) {
  const world = createWorldFixture({
    models: { brainRound: PLAN_SUITE.BrainModel, scribe: PLAN_SUITE.ScribeModel, ...models },
    dbPath,
  });
  const modelAvailability = {
    /**
     * @param {string} campaignId
     * @param {{slots: ReadonlyArray<string>, includeOverrides: boolean}} options
     * @returns {string | null}
     */
    blockingMessage(campaignId, { slots, includeOverrides }) {
      const blockedSlot = slots.find((slotName) => unservedSlots.includes(slotName));
      return blockedSlot === undefined
        ? null
        : PLAN_SUITE.Messages.blocked(campaignId, blockedSlot, includeOverrides);
    },
  };
  const scripted = createScriptedClient(handlers, { store: world.store });
  const scribeService = new ScribeService({ store: world.store });
  const service = new BrainRoundService({
    store: world.store,
    client: scripted.client,
    scribeService,
    modelCatalog: createContextCatalog(contextLengths),
    modelAvailability,
  });
  return { ...world, service, calls: scripted.calls, scribeService, modelAvailability, dbPath };
}

/**
 * @param {ReturnType<typeof createRoundWorld>} context
 * @param {number} count
 * @param {ReadonlyArray<string>} witnessIds
 * @returns {void}
 * @throws {Error}
 */
function importSeenTurns(context, count, witnessIds) {
  context.store.importTurns(context.campaign.id, Array.from({ length: count }, () => ({
    role: TurnRole.Assistant,
    rawText: PLAN_SUITE.TurnText,
    sceneNumber: PLAN_SUITE.SceneNumber,
    beats: [{
      speakerType: SpeakerType.Character,
      characterId: context.frost.id,
      speakerName: context.frost.name,
      text: PLAN_SUITE.TurnText,
      witnessIds,
    }],
  })));
}

/**
 * @param {ReturnType<typeof createRoundWorld>} context
 * @param {ReadonlyArray<string> | null} characterIds
 * @returns {ReturnType<BrainRoundService['plan']>}
 * @throws {Error}
 */
function planRound(context, characterIds) {
  return context.service.plan({ campaignId: context.campaign.id, characterIds });
}

/**
 * @param {ReturnType<typeof createRoundWorld>} context
 * @param {ReadonlyArray<string>} characterIds
 * @param {ReadonlyArray<object>} proposals
 * @returns {void}
 * @throws {Error}
 */
function completeRound(context, characterIds, proposals) {
  const opened = context.store.createBrainRound(context.campaign.id, planRound(context, characterIds));
  for (const row of opened.rows) {
    context.store.startBrainRoundCharacter(row.id);
    context.store.finishBrainRoundCharacter(row.id, { ...PLAN_SUITE.EmptyResult, proposals });
  }
  context.store.endBrainRound(opened.round.id, RoundState.Done);
}

/**
 * @param {ReturnType<typeof createRoundWorld>} context
 * @returns {void}
 * @throws {Error}
 */
function playPastOneRound(context) {
  context.store.updateSettings({ brainRoundTurns: SqliteStore.Settings.BrainRoundTurnsMin });
  importSeenTurns(context, PLAN_SUITE.FewTurns, [context.lize.id]);
  completeRound(context, [context.lize.id], []);
  importSeenTurns(context, SqliteStore.Settings.BrainRoundTurnsMin + 1, [context.lize.id]);
}

/**
 * @param {() => unknown} run
 * @param {number} statusCode
 * @param {string} message
 * @returns {void}
 * @throws {Error}
 */
function assertPlanRefused(run, statusCode, message) {
  assert.throws(run, (error) => {
    assert.equal(error.statusCode, statusCode);
    assert.equal(error.message, message);
    return true;
  });
}

describe('BrainRoundService plan', () => {
  const suite = PLAN_SUITE;
  const slot = BrainRoundService.Settings.Slot;

  it(suite.Titles.UnknownCampaign, () => {
    const context = createRoundWorld({ models: {}, unservedSlots: [] });
    assertPlanRefused(
      () => context.service.plan({ campaignId: suite.UnknownId, characterIds: null }),
      suite.Status.NotFound,
      suite.Messages.NotFound,
    );
  });

  it(suite.Titles.UnknownCharacter, () => {
    const context = createRoundWorld({ models: {}, unservedSlots: [] });
    assertPlanRefused(
      () => planRound(context, [context.lize.id, suite.UnknownId]),
      suite.Status.NotFound,
      suite.Messages.NotFound,
    );
  });

  it(suite.Titles.NotMain, () => {
    const context = createRoundWorld({ models: {}, unservedSlots: [] });
    context.store.updateCharacter(context.campaign.id, context.mirra.id, { archived: true });
    for (const character of [context.collette, context.frost, context.mirra]) {
      assertPlanRefused(
        () => planRound(context, [character.id]),
        suite.Status.Conflict,
        suite.Messages.notMain(character.name),
      );
    }
  });

  it(suite.Titles.ProposalsWaiting, () => {
    const context = createRoundWorld({ models: {}, unservedSlots: [] });
    importSeenTurns(context, suite.FewTurns, [context.lize.id]);
    completeRound(context, [context.lize.id], [suite.Proposal]);
    assertPlanRefused(
      () => planRound(context, [context.lize.id]),
      suite.Status.Conflict,
      suite.Messages.LizeWaiting,
    );
  });

  it(suite.Titles.NothingNew, () => {
    const context = createRoundWorld({ models: {}, unservedSlots: [] });
    importSeenTurns(context, suite.FewTurns, [context.lize.id]);
    assertPlanRefused(
      () => planRound(context, [context.viola.id]),
      suite.Status.Conflict,
      suite.Messages.ViolaNothingNew,
    );
  });

  it(suite.Titles.NobodyCovered, () => {
    const context = createRoundWorld({ models: {}, unservedSlots: [] });
    assertPlanRefused(() => planRound(context, null), suite.Status.Conflict, suite.Messages.NobodyCovered);
  });

  it(suite.Titles.BrainModelBlank, () => {
    const context = createRoundWorld({ models: { brainRound: suite.Blank }, unservedSlots: [] });
    importSeenTurns(context, suite.FewTurns, [context.lize.id]);
    assertPlanRefused(() => planRound(context, null), suite.Status.Conflict, suite.Messages.BrainModelMissing);
  });

  it(suite.Titles.BrainModelUnserved, () => {
    const context = createRoundWorld({ models: {}, unservedSlots: [slot.BrainRound] });
    importSeenTurns(context, suite.FewTurns, [context.lize.id]);
    assertPlanRefused(
      () => planRound(context, null),
      suite.Status.Conflict,
      suite.Messages.blocked(context.campaign.id, slot.BrainRound, false),
    );
  });

  it(suite.Titles.ScribeNotNeeded, () => {
    const context = createRoundWorld({ models: { scribe: suite.Blank }, unservedSlots: [slot.Scribe] });
    importSeenTurns(context, SqliteStore.Settings.BrainRoundTurnsDefault + 1, [context.lize.id]);
    const planned = planRound(context, null);
    assert.equal(planned.needsScribe, false);
    assert.equal(planned.scribeModel, suite.Blank);
  });

  it(suite.Titles.ScribeBlank, () => {
    const context = createRoundWorld({ models: { scribe: suite.Blank }, unservedSlots: [] });
    playPastOneRound(context);
    assertPlanRefused(() => planRound(context, null), suite.Status.Conflict, suite.Messages.ScribeModelMissing);
  });

  it(suite.Titles.ScribeUnserved, () => {
    const context = createRoundWorld({ models: {}, unservedSlots: [slot.Scribe] });
    playPastOneRound(context);
    assertPlanRefused(
      () => planRound(context, null),
      suite.Status.Conflict,
      suite.Messages.blocked(context.campaign.id, slot.Scribe, false),
    );
  });

  it(suite.Titles.RoundRunning, () => {
    const context = createRoundWorld({ models: {}, unservedSlots: [] });
    importSeenTurns(context, suite.FewTurns, [context.lize.id]);
    context.store.createBrainRound(context.campaign.id, planRound(context, null));
    assertPlanRefused(() => planRound(context, null), suite.Status.Conflict, suite.Messages.RoundRunning);
  });

  it(suite.Titles.EveryCovered, () => {
    const context = createRoundWorld({ models: {}, unservedSlots: [] });
    importSeenTurns(context, suite.FewTurns, [context.viola.id, context.lize.id]);
    assert.deepEqual(planRound(context, null), {
      model: suite.BrainModel,
      scribeModel: suite.ScribeModel,
      maxTurns: SqliteStore.Settings.BrainRoundTurnsDefault,
      replyReserve: DEFAULT_REPLY_RESERVE,
      roundSampling: { ...SqliteStore.Settings.DefaultSampling.brainRound },
      summarySampling: { ...SqliteStore.Settings.DefaultSampling.scribe },
      toSeq: suite.FewTurns,
      characters: [
        {
          characterId: context.lize.id,
          name: context.lize.name,
          fromSeq: 0,
          firstRound: true,
          newTurns: suite.FewTurns,
          draft: false,
        },
        {
          characterId: context.viola.id,
          name: context.viola.name,
          fromSeq: 0,
          firstRound: true,
          newTurns: suite.FewTurns,
          draft: false,
        },
      ],
      needsScribe: false,
    });
  });

  it(suite.Titles.ListedOnly, () => {
    const context = createRoundWorld({ models: {}, unservedSlots: [] });
    importSeenTurns(context, suite.FewTurns, [context.viola.id, context.lize.id]);
    assert.deepEqual(
      planRound(context, [context.viola.id]).characters.map((character) => character.characterId),
      [context.viola.id],
    );
  });

  it(suite.Titles.SecondRound, () => {
    const context = createRoundWorld({ models: {}, unservedSlots: [] });
    playPastOneRound(context);
    const planned = planRound(context, null);
    assert.equal(planned.needsScribe, true);
    assert.equal(planned.scribeModel, suite.ScribeModel);
    assert.deepEqual(planned.characters, [{
      characterId: context.lize.id,
      name: context.lize.name,
      fromSeq: suite.FewTurns,
      firstRound: false,
      newTurns: SqliteStore.Settings.BrainRoundTurnsMin + 1,
      draft: false,
    }]);

    const fewContext = createRoundWorld({ models: {}, unservedSlots: [] });
    importSeenTurns(fewContext, suite.FewTurns, [fewContext.lize.id]);
    completeRound(fewContext, [fewContext.lize.id], []);
    importSeenTurns(fewContext, suite.ThreeTurns, [fewContext.lize.id]);
    assert.equal(planRound(fewContext, null).needsScribe, true);
  });

  it(suite.Titles.ScribeBlankFewTurns, () => {
    const context = createRoundWorld({ models: { scribe: suite.Blank }, unservedSlots: [] });
    importSeenTurns(context, suite.FewTurns, [context.lize.id]);
    completeRound(context, [context.lize.id], []);
    importSeenTurns(context, suite.ThreeTurns, [context.lize.id]);
    assertPlanRefused(() => planRound(context, null), suite.Status.Conflict, suite.Messages.ScribeModelMissing);
  });

  it(suite.Titles.ScribeBlankMixed, () => {
    const context = createRoundWorld({ models: { scribe: suite.Blank }, unservedSlots: [] });
    importSeenTurns(context, suite.FewTurns, [context.lize.id]);
    completeRound(context, [context.lize.id], []);
    importSeenTurns(context, suite.ThreeTurns, [context.lize.id, context.viola.id]);
    const coverage = context.store.loadBrainCoverage(context.campaign.id);
    const lizeItem = coverage.find((item) => item.characterId === context.lize.id);
    const violaItem = coverage.find((item) => item.characterId === context.viola.id);
    assert.deepEqual(
      [lizeItem.covered, lizeItem.firstRound, violaItem.covered, violaItem.firstRound],
      [true, false, true, true],
    );
    assertPlanRefused(() => planRound(context, null), suite.Status.Conflict, suite.Messages.ScribeModelMissing);
    const mirror = createRoundWorld({ models: { scribe: suite.Blank }, unservedSlots: [] });
    importSeenTurns(mirror, suite.FewTurns, [mirror.viola.id]);
    completeRound(mirror, [mirror.viola.id], []);
    importSeenTurns(mirror, suite.ThreeTurns, [mirror.lize.id, mirror.viola.id]);
    const mirrorCoverage = mirror.store.loadBrainCoverage(mirror.campaign.id);
    const mirrorLize = mirrorCoverage.find((item) => item.characterId === mirror.lize.id);
    const mirrorViola = mirrorCoverage.find((item) => item.characterId === mirror.viola.id);
    assert.deepEqual(
      [mirrorLize.covered, mirrorLize.firstRound, mirrorViola.covered, mirrorViola.firstRound],
      [true, true, true, false],
    );
    assertPlanRefused(() => planRound(mirror, null), suite.Status.Conflict, suite.Messages.ScribeModelMissing);
  });
});

const RUN_SUITE = Object.freeze({
  BrainModel: PLAN_SUITE.BrainModel,
  ScribeModel: PLAN_SUITE.ScribeModel,
  TempPrefix: 'worlds-brain-run-',
  DbName: 'worlds.sqlite',
  SceneNumber: 1,
  None: 0,
  One: 1,
  Two: 2,
  First: 0,
  Second: 1,
  Last: -1,
  SystemIndex: 0,
  UserIndex: 1,
  ListLimit: 50,
  StaleFlag: 1,
  Limit: SqliteStore.Settings.BrainRoundTurnsDefault,
  FirstRoundTurns: 5,
  LongRoundTurns: 300,
  ShortRoundTurns: 80,
  SecondRoundTurns: 130,
  SmallModelTurns: 30,
  SplitTurns: 100,
  ScribeFitTurns: 20,
  MidRoundTurns: 70,
  StoppedRoundTurns: 180,
  FewNewTurns: 3,
  OtherTurns: 5,
  CallsAfterGiant: 3,
  Space: ' ',
  EmptyText: '',
  Three: 3,
  WideLimit: 100,
  LongSummaryRepeat: 60,
  LongTurnRepeat: 60,
  FactCount: 40,
  FactCategories: Object.freeze([
    'trait', 'habit', 'like', 'dislike', 'goal', 'skill', 'possession', 'role', 'fear', 'secret',
  ]),
  FactPrefix: 'known detail number ',
  FactSuffix: ' about the scout and the long road north',
  TraceStart: 'start',
  TraceEnd: 'end',
  ReactionError: 'The listener failed.',
  SceneDay: 1,
  SceneName: 'Yard',
  ArchivePatch: Object.freeze({ archived: true }),
  People: Object.freeze({
    NameOnlyCard: Object.freeze({ personalitySummary: 'Night courier.', speakingStyle: 'Whispered.' }),
    NameOnly: 'Nightjar',
    NameOnlySlug: 'nightjar',
    NameOnlySubject: 'S8',
    Unknown: 'Stranger',
    Facts: Object.freeze({
      Speaker: 'tends the lantern',
      Witness: 'counts the coins',
      Linked: 'rides the grey mare',
      NameOnly: 'whistles at dawn',
      Unknown: 'sells old maps',
      Uninvolved: 'bakes bread at night',
      Archived: 'keeps old letters',
      SpeakerRelation: 'keeps his secrets close',
    }),
  }),
  Http: Object.freeze({
    Ok: 200,
    FinishStop: 'stop',
    Usage: Object.freeze({ prompt_tokens: 110, completion_tokens: 35, cost: 0.0011 }),
    Headers: Object.freeze({ 'content-type': 'application/json' }),
  }),
  StaleSummaryId: 'stale-summary-of-lize',
  Stamp: '2026-11-30T10:00:00.000Z',
  ProviderStatus: 400,
  GiantRepeat: 4000,
  SpeakerName: 'Frost',
  TurnPrefix: 'Event number ',
  TurnSuffix: ' happened.',
  GiantWord: 'endless ',
  Marker: 'SECRET-LEDGER-MARKER-7731',
  ProviderMessage: 'Provider refused the request.',
  ProposalText: 'a warm bed',
  EntryText: 'wants a quiet night',
  RelationText: 'trusts him with the stores',
  KnownFact: 'caravan scout',
  UnknownFact: 'forges border seals',
  FactCategory: 'role',
  BookPosition: 0,
  Summary: Object.freeze({
    First: 'The caravan reached the ford.',
    Second: 'The caravan crossed the ford.',
    Third: 'The caravan made camp past the ford.',
    Rewritten: 'The caravan turned back at the ford.',
    LongOne: 'The caravan crossed the ford and Frost counted every crate twice while Lize watched the far bank for riders one.',
    LongTwo: 'The caravan crossed the ford and Frost counted every crate twice while Lize watched the far bank for riders two.',
  }),
  SliceCut: 25,
  WholeLimit: 81,
  SeveralLimit: 150,
  Answer: Object.freeze({
    Hello: 'hello',
    BadKind: 'nonsense',
    BadAlias: 'e9',
    EmptySummary: '<summary></summary>',
  }),
  Variants: Object.freeze([
    Object.freeze({ extraTurns: 0, limit: null }),
    Object.freeze({ extraTurns: 10, limit: null }),
    Object.freeze({ extraTurns: 0, limit: 40 }),
  ]),
  Leavers: Object.freeze([
    Object.freeze({ patch: Object.freeze({ archived: true }), deleted: false, makesPlayer: false }),
    Object.freeze({ patch: Object.freeze({ tier: CharacterTier.Recurring }), deleted: false, makesPlayer: false }),
    Object.freeze({ patch: Object.freeze({ isPlayer: true }), deleted: false, makesPlayer: true }),
    Object.freeze({ patch: Object.freeze({}), deleted: true, makesPlayer: false }),
  ]),
  Sql: Object.freeze({
    RowsOfCharacter: 'SELECT * FROM brain_round_characters WHERE character_id = ? ORDER BY rowid',
    Stages: 'SELECT stage FROM spend_log ORDER BY rowid',
    MarkStale: 'UPDATE brain_summaries SET stale = ? WHERE id = ?',
    MoveStale: 'UPDATE brain_summaries SET stale = ?, from_seq = ?, to_seq = ? WHERE id = ?',
    InsertStale: `INSERT INTO brain_summaries (
      id, campaign_id, character_id, from_seq, to_seq, turn_count, text, stale, created_at, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    CountProposals: 'SELECT COUNT(*) AS total FROM brain_proposals WHERE character_id = ?',
    TotalCost: 'SELECT SUM(cost_usd) AS total FROM spend_log',
    SummarySpend: 'SELECT spend_id FROM brain_summaries WHERE id = ?',
    SummarySpends: 'SELECT spend_id FROM brain_summaries WHERE character_id = ? ORDER BY from_seq',
    SpendIds: 'SELECT id FROM spend_log ORDER BY rowid',
    StageOfSpend: 'SELECT stage FROM spend_log WHERE id = ?',
    SummaryStage: `SELECT spend_log.stage AS stage FROM brain_summaries
      JOIN spend_log ON spend_log.id = brain_summaries.spend_id WHERE brain_summaries.character_id = ?`,
    RowStage: `SELECT spend_log.stage AS stage FROM brain_round_characters
      JOIN spend_log ON spend_log.id = brain_round_characters.spend_id
      WHERE brain_round_characters.character_id = ? ORDER BY brain_round_characters.rowid`,
  }),
  Titles: Object.freeze({
    FirstRound: 'first round reads the newest turns and writes no summary',
    SecondRound: 'second round summarises older turns oldest first',
    SmallModel: 'a small round model reads fewer turns and summarises the rest',
    UnknownContext: 'an unknown context length still reads at most the limit',
    SplitStretch: 'a stretch too big for the Scribe model is split',
    GiantTurn: 'one turn too big for the Scribe model fails her with its number',
    AloneBox: 'a box another character witnessed alone never reaches her',
    FailedSummary: 'a failed summary fails her alone and keeps the stored ones',
    StoppedRound: 'a stopped round writes only the missing summaries when run again',
    StaleRevised: 'an out-of-date summary behind her read point is rewritten and sent as revised',
    StaleDeleted: 'an out-of-date summary with no turn of hers left is deleted',
    StaleOnly: 'a character with only an out-of-date summary gets no witnessed block',
    FailingNext: 'a failing character does not stop the next',
    NothingUsable: 'nothing usable fails her and keeps her read point',
    NoneAlone: 'none alone finishes with no proposals',
    Truncated: 'a truncated answer is kept and marked',
    DroppedTags: 'dropped tags are counted on the row',
    AbortBetween: 'an abort between characters ends the round interrupted',
    AbortDuring: 'an abort during a request ends the round interrupted',
    ChangedDuring: 'a character who changed during her request stores nothing',
    SpendStages: 'spend rows carry their stage and are linked',
    NoSceneHeader: 'the round story state has no scene header and no unknown fact',
    EventOrder: 'events come in order for two characters',
    NoDatabaseId: 'no database id reaches a request',
    PlanRefusal: 'a refusal from plan creates no round',
    Untouched: 'a round leaves turns and the book unchanged',
    NewestTooBig: 'a newest turn too big for the round model fails her before anything is paid',
    MandatoryTooBig: 'a mandatory prompt too big for the round model fails her',
    StoredOverlap: 'a summary stored by a stopped round is sent whole and the full read starts after it',
    FailedPaid: 'a failed paid request counts in the round cost',
    ChangedPaid: 'a character changed during her paid request still counts in the round cost',
    EmptySummaryPaid: 'a summary answer with no usable line counts in the round cost',
    SliceBudget: 'the round request never goes over the round budget',
    AbortBeforeStart: 'an abort before a character starts emits nothing more',
    PlainError: 'an error that is not an abort ends the round interrupted and is rethrown',
    ChangedWaiting: 'a character changed while she waits is not started',
    SummaryEvents: 'summary events count the summaries written',
    ChangedInSummary: 'a character changed during a summary call stores nothing more',
    StaleTooLong: 'an out-of-date summary that no longer fits the Scribe model fails her',
    FirstThatDoesNotFit: 'earlier and witnessed stop at the first item that does not fit',
    StoryPeople: 'the story state covers the people of the sent turns and of her relationships',
    WrapperGap: 'a newest turn that fits only without its wrapper fails her before anything is paid',
    NoNegativeLeft: 'the newest-turn message never shows a negative count',
    OverlapWhole: 'a summary ending at the first chosen turn is sent whole',
    OverlapSeveral: 'the full read starts after the last of several overlapping summaries',
    SpendNotAttached: 'a summary spend is not attached again when the round request then fails',
    ChangedFailedPaid: 'a character changed during a paid request that then fails keeps that spend',
    SliceWithEarlier: 'the story state is measured with earlier summaries in a second round',
  }),
});

/**
 * @param {number} seq
 * @returns {string}
 */
function runTurnText(seq) {
  return `${RUN_SUITE.TurnPrefix}${seq}${RUN_SUITE.TurnSuffix}`;
}

/**
 * @param {number} firstSeq
 * @param {number} count
 * @returns {number[]}
 */
function seqRange(firstSeq, count) {
  return [...Array(count).keys()].map((offset) => firstSeq + offset);
}

/**
 * @param {number} firstSeq
 * @param {number} lastSeq
 * @returns {string}
 */
function runLines(firstSeq, lastSeq) {
  return seqRange(firstSeq, lastSeq - firstSeq + RUN_SUITE.One)
    .map((seq) => `${RUN_SUITE.SpeakerName}${HistoryWindow.Settings.SpeakerSeparator}${runTurnText(seq)}`)
    .join(HistoryWindow.Settings.LineSeparator);
}

/**
 * @param {number} firstSeq
 * @param {number} count
 * @returns {{fromSeq: number, toSeq: number, turnCount: number}}
 */
function seqSpan(firstSeq, count) {
  return { fromSeq: firstSeq, toSeq: firstSeq + count - RUN_SUITE.One, turnCount: count };
}

/**
 * @param {ReadonlyArray<{fromSeq: number, toSeq: number, turnCount: number}>} summaries
 * @returns {Array<{fromSeq: number, toSeq: number, turnCount: number}>}
 */
function spansOf(summaries) {
  return summaries.map(({ fromSeq, toSeq, turnCount }) => ({ fromSeq, toSeq, turnCount }));
}

/**
 * @param {ReturnType<typeof createRoundWorld>} context
 * @returns {number}
 * @throws {Error}
 */
function newestSeq(context) {
  const newest = context.store.listTurns(context.campaign.id, { limit: RUN_SUITE.One }).items;
  return newest.length === RUN_SUITE.None ? RUN_SUITE.None : newest[RUN_SUITE.First].seq;
}

/**
 * @param {ReturnType<typeof createRoundWorld>} context
 * @param {{count: number, witnessIds: ReadonlyArray<string>, textFor?: (seq: number) => string, extraBeat?: ((seq: number) => object) | null}} options
 * @returns {{firstSeq: number, lastSeq: number}}
 * @throws {Error}
 */
function playTurns(context, { count, witnessIds, textFor = runTurnText, extraBeat = null }) {
  const firstSeq = newestSeq(context) + RUN_SUITE.One;
  context.store.importTurns(context.campaign.id, seqRange(firstSeq, count).map((seq) => ({
    role: TurnRole.Assistant,
    rawText: textFor(seq),
    sceneNumber: RUN_SUITE.SceneNumber,
    beats: [
      {
        speakerType: SpeakerType.Character,
        characterId: context.frost.id,
        speakerName: context.frost.name,
        text: textFor(seq),
        witnessIds,
      },
      ...(extraBeat === null ? [] : [extraBeat(seq)]),
    ],
  })));
  return { firstSeq, lastSeq: firstSeq + count - RUN_SUITE.One };
}

/**
 * @returns {{text: string}}
 */
function answerNone() {
  return { text: `<${BrainRoundRequest.Settings.AnswerTag.None}/>` };
}

/**
 * @param {string} line
 * @returns {{text: string}}
 */
function answerSummary(line) {
  const tag = BrainSummaryRequest.Settings.Tag.Summary;
  return { text: `<${tag}>${line}</${tag}>` };
}

/**
 * @param {string} kind
 * @param {string} text
 * @returns {string}
 */
function addTag(kind, text) {
  const settings = BrainRoundRequest.Settings;
  return `<${settings.AnswerTag.Add} ${settings.Attr.Kind}="${kind}">${text}</${settings.AnswerTag.Add}>`;
}

/**
 * @param {() => void | Promise<void>} action
 * @param {string} text
 * @returns {() => Promise<Response>}
 */
function actingAnswer(action, text) {
  /**
   * @returns {Promise<Response>}
   * @throws {Error}
   */
  const answer = async () => {
    await action();
    return new Response(
      JSON.stringify({
        choices: [{ message: { content: text }, finish_reason: RUN_SUITE.Http.FinishStop }],
        usage: RUN_SUITE.Http.Usage,
      }),
      { status: RUN_SUITE.Http.Ok, headers: RUN_SUITE.Http.Headers },
    );
  };
  return answer;
}

/**
 * @param {((eventName: string, payload: object) => void) | null} [reaction]
 * @returns {{events: Array<{name: string, payload: object}>, emit: (eventName: string, payload: object) => Promise<void>}}
 */
function createEventLog(reaction = null) {
  const events = [];
  return {
    events,
    /**
     * @param {string} eventName
     * @param {object} payload
     * @returns {Promise<void>}
     * @throws {Error}
     */
    async emit(eventName, payload) {
      events.push({ name: eventName, payload });
      if (reaction !== null) {
        reaction(eventName, payload);
      }
    },
  };
}

/**
 * @param {ReturnType<typeof createRoundWorld>} context
 * @param {string} statement
 * @param {...unknown} parameters
 * @returns {Array<Record<string, unknown>>}
 * @throws {Error}
 */
function readRaw(context, statement, ...parameters) {
  const rawDb = new DatabaseSync(context.dbPath);
  try {
    return rawDb.prepare(statement).all(...parameters).map((row) => ({ ...row }));
  } finally {
    rawDb.close();
  }
}

/**
 * @param {ReturnType<typeof createRoundWorld>} context
 * @param {string} statement
 * @param {...unknown} parameters
 * @returns {void}
 * @throws {Error}
 */
function writeRaw(context, statement, ...parameters) {
  const rawDb = new DatabaseSync(context.dbPath);
  try {
    rawDb.prepare(statement).run(...parameters);
  } finally {
    rawDb.close();
  }
}

/**
 * @param {ReturnType<typeof createRoundWorld>} context
 * @param {string} characterId
 * @returns {Record<string, unknown> | undefined}
 * @throws {Error}
 */
function latestRow(context, characterId) {
  return readRaw(context, RUN_SUITE.Sql.RowsOfCharacter, characterId).at(RUN_SUITE.Last);
}

/**
 * @param {ReturnType<typeof createRoundWorld>} context
 * @returns {string[]}
 * @throws {Error}
 */
function stageList(context) {
  return readRaw(context, RUN_SUITE.Sql.Stages).map((row) => row.stage);
}

/**
 * @param {ReturnType<typeof createRoundWorld>} context
 * @param {string} characterId
 * @returns {number}
 * @throws {Error}
 */
function countProposals(context, characterId) {
  return Number(readRaw(context, RUN_SUITE.Sql.CountProposals, characterId)[RUN_SUITE.First].total);
}

/**
 * @param {{payload: {messages: Array<{content: string}>}}} call
 * @returns {string}
 */
function userContent(call) {
  return call.payload.messages[RUN_SUITE.UserIndex].content;
}

/**
 * @param {ReturnType<typeof createRoundWorld>} context
 * @param {{characterIds?: ReadonlyArray<string> | null, signal?: AbortSignal | null, emit?: ((eventName: string, payload: object) => Promise<void>) | null}} [options]
 * @returns {ReturnType<BrainRoundService['run']>}
 * @throws {Error}
 */
function runRound(context, { characterIds = null, signal = null, emit = null } = {}) {
  return context.service.run({ campaignId: context.campaign.id, characterIds, signal, emit });
}

/**
 * @param {Omit<Parameters<typeof createRoundWorld>[0], 'models' | 'unservedSlots' | 'dbPath'>} options
 * @param {(context: ReturnType<typeof createRoundWorld>) => Promise<void>} body
 * @returns {Promise<void>}
 * @throws {Error}
 */
async function withRunWorld(options, body) {
  const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), RUN_SUITE.TempPrefix));
  const context = createRoundWorld({
    models: {},
    unservedSlots: [],
    ...options,
    dbPath: path.join(tempDir, RUN_SUITE.DbName),
  });
  try {
    await body(context);
  } finally {
    context.store.close();
    fs.rmSync(tempDir, { recursive: true, force: true });
  }
}

/**
 * @param {ReturnType<typeof createRoundWorld>} context
 * @param {string} model
 * @param {number | null} contextLength
 * @returns {ReturnType<typeof RequestBudget.create>}
 * @throws {Error}
 */
function budgetFor(context, model, contextLength) {
  return RequestBudget.create({
    contextLength,
    replyReserve: DEFAULT_REPLY_RESERVE,
    charsPerToken: RequestBudget.charsPerToken({ store: context.store, model }),
  });
}

/**
 * @param {ReturnType<typeof createRoundWorld>} context
 * @param {string} model
 * @returns {ReturnType<typeof RequestBudget.create>}
 * @throws {Error}
 */
function unlimitedBudget(context, model) {
  return budgetFor(context, model, null);
}

/**
 * @param {ReturnType<typeof RequestBudget.create>} budget
 * @param {ReadonlyArray<{content: string}>} messages
 * @returns {number}
 * @throws {TypeError}
 */
function tokensOfMessages(budget, messages) {
  return messages.reduce((total, message) => total + budget.estimate(message.content), RUN_SUITE.None);
}

/**
 * @param {ReturnType<typeof createRoundWorld>} context
 * @param {number} firstSeq
 * @param {number} lastSeq
 * @returns {number}
 * @throws {Error}
 */
function summaryContextFor(context, firstSeq, lastSeq) {
  const messages = BrainSummaryRequest.buildMessages({ name: context.lize.name, turnsText: runLines(firstSeq, lastSeq) });
  return tokensOfMessages(unlimitedBudget(context, RUN_SUITE.ScribeModel), messages) + DEFAULT_REPLY_RESERVE;
}

/**
 * @param {ReturnType<typeof createRoundWorld>} context
 * @returns {Promise<{summary: object, lastSeq: number}>}
 * @throws {Error}
 */
async function playTwoRounds(context) {
  playTurns(context, { count: RUN_SUITE.FirstRoundTurns, witnessIds: [context.lize.id] });
  await runRound(context);
  const mid = playTurns(context, { count: RUN_SUITE.MidRoundTurns, witnessIds: [context.lize.id] });
  await runRound(context);
  const [summary] = context.store.loadBrainSummaries(context.lize.id);
  return { summary, lastSeq: mid.lastSeq };
}

/**
 * @param {ReturnType<typeof createRoundWorld>} context
 * @returns {Array<object>}
 * @throws {Error}
 */
function listEveryTurn(context) {
  const turns = [];
  let beforeSeq = null;
  do {
    const page = context.store.listTurns(context.campaign.id, { limit: RUN_SUITE.ListLimit, beforeSeq });
    turns.push(...page.items);
    beforeSeq = page.nextCursor;
  } while (beforeSeq !== null);
  return turns;
}

/**
 * @param {{payload: {messages: Array<{content: string}>}}} call
 * @param {string} tag
 * @returns {string | null}
 * @throws {Error}
 */
function tagBody(call, tag) {
  const found = TagReader.read(userContent(call), tag);
  return found.length === RUN_SUITE.None ? null : found[RUN_SUITE.First].body.trim();
}

/**
 * @param {string} line
 * @returns {number}
 * @throws {TypeError}
 */
function seqOfLine(line) {
  const afterPrefix = line.split(RUN_SUITE.TurnPrefix)[RUN_SUITE.Second];
  return Number(afterPrefix.split(RUN_SUITE.Space)[RUN_SUITE.First]);
}

/**
 * @param {string} text
 * @returns {string}
 */
function lineOfTurn(text) {
  return `${RUN_SUITE.SpeakerName}${HistoryWindow.Settings.SpeakerSeparator}${text}`;
}

/**
 * @param {ReturnType<typeof createRoundWorld>} context
 * @param {{id: string}} character
 * @param {ReturnType<typeof RequestBudget.create>} budget
 * @param {{earlier?: ReadonlyArray<object>, witnessed?: string}} [parts]
 * @returns {number}
 * @throws {Error}
 */
function roundTokens(context, character, budget, { earlier = [], witnessed = RUN_SUITE.EmptyText } = {}) {
  const record = context.store.getCharacter(context.campaign.id, character.id);
  const messages = BrainRoundRequest.buildMessages({
    campaign: context.store.getCampaign(context.campaign.id),
    character: record,
    card: record.card,
    entries: [],
    draft: false,
    storyState: RUN_SUITE.EmptyText,
    earlier,
    witnessed,
  }).messages;
  return tokensOfMessages(budget, messages);
}

/**
 * @returns {{events: Array<{name: string, payload: object}>, trace: string[], emit: (eventName: string, payload: object) => Promise<void>}}
 */
function createTracedEventLog() {
  const events = [];
  const trace = [];
  return {
    events,
    trace,
    /**
     * @param {string} eventName
     * @param {object} payload
     * @returns {Promise<void>}
     * @throws {Error}
     */
    async emit(eventName, payload) {
      trace.push(RUN_SUITE.TraceStart);
      await new Promise((resolve) => {
        setImmediate(resolve);
      });
      events.push({ name: eventName, payload });
      trace.push(RUN_SUITE.TraceEnd);
    },
  };
}

/**
 * @param {{context: ReturnType<typeof createRoundWorld> | null}} holder
 * @param {(context: ReturnType<typeof createRoundWorld>) => {id: string}} pick
 * @returns {() => void}
 */
function archiveAction(holder, pick) {
  /**
   * @returns {void}
   * @throws {Error}
   */
  const archive = () => {
    holder.context.store.updateCharacter(holder.context.campaign.id, pick(holder.context).id, RUN_SUITE.ArchivePatch);
  };
  return archive;
}

/**
 * @param {object} log
 * @param {{scribeSubjectId: string | null, name: string, aliases: ReadonlyArray<string>}} person
 * @param {string} [kind]
 * @returns {string}
 * @throws {Error}
 */
function addBookSubject(log, person, kind = ScribeCategory.SubjectKinds.Character) {
  const synced = ScribeLogCore.syncCharacterSubject(log, ScribeReplay.run(log, []), {
    subjectId: person.scribeSubjectId,
    name: person.name,
    aliases: person.aliases,
    kind,
  });
  return synced.subjectId;
}

/**
 * @param {object} log
 * @param {{subjectId: string, category: string, text: string, targetId?: string | null, hidden?: boolean, position?: number}} fact
 * @returns {string}
 * @throws {Error}
 */
function addBookFact(log, { subjectId, category, text, targetId = null, hidden = false, position = RUN_SUITE.BookPosition }) {
  const entry = ScribeLogCore.rule(log, ScribeReplay.run(log, []), {
    type: ScribeLogCore.Ruling.AddFact,
    subject: subjectId,
    category,
    target: targetId,
    text,
    hidden,
    cite: null,
    position,
  });
  return entry.operations[RUN_SUITE.First].fact;
}

/**
 * @param {ReturnType<typeof createRoundWorld>} context
 * @param {object} log
 * @returns {void}
 * @throws {Error}
 */
function saveBook(context, log) {
  context.store.saveScribeBook(context.campaign.id, {
    bookJson: JSON.stringify(log),
    lastTurnSeq: RUN_SUITE.None,
    dirty: false,
  });
}

/**
 * @param {{turns: ReadonlyArray<{id: string, seq: number}>, messages: ReadonlyArray<{id: string, fingerprint: string}>}} loaded
 * @param {object} log
 * @returns {object}
 * @throws {Error}
 */
function replayLoaded(loaded, log) {
  const order = loaded.turns.map((turn) => ({ id: turn.id, position: turn.seq }));
  const fingerprints = new Map(loaded.messages.map((message) => [message.id, message.fingerprint]));
  return ScribeReplay.run(log, order, null, fingerprints, null, null, loaded.messages);
}

/**
 * @param {ReturnType<typeof createRoundWorld>} context
 * @returns {void}
 * @throws {Error}
 */
function prepareFactWorld(context) {
  const { frost, lize, viola } = context;
  const log = ScribeLogCore.create();
  const frostSubject = addBookSubject(log, frost);
  addBookSubject(log, lize);
  addBookSubject(log, viola);
  for (const index of seqRange(RUN_SUITE.None, RUN_SUITE.FactCount)) {
    addBookFact(log, {
      subjectId: frostSubject,
      category: RUN_SUITE.FactCategories.at(index % RUN_SUITE.FactCategories.length),
      text: `${RUN_SUITE.FactPrefix}${index}${RUN_SUITE.FactSuffix}`,
    });
  }
  saveBook(context, log);
  playTurns(context, { count: RUN_SUITE.FirstRoundTurns, witnessIds: [lize.id] });
}

/**
 * @param {number} limit
 * @returns {Promise<{row: Record<string, unknown>, played: {firstSeq: number, lastSeq: number}, kept: Array<{toSeq: number, turnCount: number}>}>}
 * @throws {Error}
 */
async function rerunAfterStoppedSummaries(limit) {
  const suite = RUN_SUITE;
  const controller = new AbortController();
  const handlers = [
    answerNone(),
    answerSummary(suite.Summary.First),
    answerSummary(suite.Summary.Second),
    actingAnswer(() => controller.abort(), suite.Summary.Third),
    answerNone(),
  ];
  let outcome = null;
  await withRunWorld({ handlers }, async (context) => {
    const { lize } = context;
    playTurns(context, { count: suite.FirstRoundTurns, witnessIds: [lize.id] });
    await runRound(context);
    const played = playTurns(context, { count: suite.StoppedRoundTurns, witnessIds: [lize.id] });
    const stopped = await runRound(context, { signal: controller.signal });
    assert.equal(stopped.state, RoundState.Interrupted);
    const kept = context.store.loadBrainSummaries(lize.id);
    assert.deepEqual(spansOf(kept), [
      seqSpan(played.firstSeq, suite.Limit),
      seqSpan(played.firstSeq + suite.Limit, suite.Limit),
    ]);
    context.store.updateSettings({ brainRoundTurns: limit });
    const callsBefore = context.calls.length;
    const rerun = await runRound(context);
    assert.equal(rerun.state, RoundState.Done);
    const rerunCalls = context.calls.slice(callsBefore);
    assert.deepEqual(rerunCalls.map((call) => call.payload.model), [suite.BrainModel]);
    const settings = BrainRoundRequest.Settings;
    assert.equal(
      tagBody(rerunCalls[suite.First], settings.Tag.Earlier),
      kept.map((summary) => summary.text).join(settings.SectionSeparator),
    );
    const keptEnd = kept.at(suite.Last).toSeq;
    assert.equal(tagBody(rerunCalls[suite.First], settings.Tag.Witnessed), runLines(keptEnd + suite.One, played.lastSeq));
    outcome = { row: latestRow(context, lize.id), played, kept };
  });
  return outcome;
}

/**
 * @param {number | null} contextLength
 * @returns {Promise<{sentTokens: number, earlier: string | null}>}
 * @throws {Error}
 */
async function runFactsSecondRound(contextLength) {
  const suite = RUN_SUITE;
  const contextLengths = {};
  const handlers = [
    answerNone(),
    answerSummary(suite.Summary.LongOne),
    answerSummary(suite.Summary.LongTwo),
    answerNone(),
  ];
  let outcome = null;
  await withRunWorld({ handlers, contextLengths }, async (context) => {
    prepareFactWorld(context);
    await runRound(context);
    playTurns(context, { count: suite.SecondRoundTurns, witnessIds: [context.lize.id] });
    if (contextLength !== null) {
      contextLengths[suite.BrainModel] = contextLength;
    }
    await runRound(context);
    const request = context.calls.at(suite.Last);
    outcome = {
      sentTokens: tokensOfMessages(unlimitedBudget(context, suite.BrainModel), request.payload.messages),
      earlier: tagBody(request, BrainRoundRequest.Settings.Tag.Earlier),
    };
  });
  return outcome;
}

describe('BrainRoundService run', () => {
  const suite = RUN_SUITE;

  it(suite.Titles.FirstRound, async () => {
    await withRunWorld({ handlers: [answerNone()] }, async (context) => {
      const played = playTurns(context, { count: suite.LongRoundTurns, witnessIds: [context.lize.id] });
      const outcome = await runRound(context);
      assert.equal(outcome.state, RoundState.Done);
      assert.equal(context.calls.length, suite.One);
      assert.deepEqual(stageList(context), [SpendStage.Mind]);
      assert.deepEqual(context.store.loadBrainSummaries(context.lize.id), []);
      const row = latestRow(context, context.lize.id);
      assert.equal(row.state, RoundCharacterState.Done);
      assert.equal(row.read_turns, suite.Limit);
      assert.equal(row.summarised_turns, suite.None);
      assert.equal(row.skipped_turns, suite.LongRoundTurns - suite.Limit);
      assert.equal(row.read_from_seq, played.lastSeq - suite.Limit + suite.One);
      assert.equal(row.read_to_seq, played.lastSeq);
      assert.equal(context.store.getBrainReadSeq(context.lize.id), played.lastSeq);
    });
  });

  it(suite.Titles.SecondRound, async () => {
    const handlers = [answerNone(), answerSummary(suite.Summary.First), answerSummary(suite.Summary.Second), answerNone()];
    await withRunWorld({ handlers }, async (context) => {
      playTurns(context, { count: suite.FirstRoundTurns, witnessIds: [context.lize.id] });
      await runRound(context);
      const newer = playTurns(context, { count: suite.SecondRoundTurns, witnessIds: [context.lize.id] });
      await runRound(context);
      assert.deepEqual(
        context.calls.slice(suite.One).map((call) => call.payload.model),
        [suite.ScribeModel, suite.ScribeModel, suite.BrainModel],
      );
      assert.deepEqual(stageList(context), [SpendStage.Mind, SpendStage.Scribe, SpendStage.Scribe, SpendStage.Mind]);
      const older = suite.SecondRoundTurns - suite.Limit;
      assert.deepEqual(spansOf(context.store.loadBrainSummaries(context.lize.id)), [
        seqSpan(newer.firstSeq, suite.Limit),
        seqSpan(newer.firstSeq + suite.Limit, older - suite.Limit),
      ]);
      const request = userContent(context.calls.at(suite.Last));
      const firstAt = request.indexOf(suite.Summary.First);
      const secondAt = request.indexOf(suite.Summary.Second);
      assert.ok(firstAt >= suite.None);
      assert.ok(firstAt < secondAt);
      const witnessed = TagReader.read(request, BrainRoundRequest.Settings.Tag.Witnessed)[suite.First].body.trim();
      assert.equal(witnessed, runLines(newer.lastSeq - suite.Limit + suite.One, newer.lastSeq));
      for (const call of context.calls) {
        assert.equal(call.payload.max_tokens, DEFAULT_REPLY_RESERVE);
      }
    });
  });

  it(suite.Titles.SmallModel, async () => {
    const contextLengths = {};
    const handlers = [answerNone(), answerSummary(suite.Summary.First), answerSummary(suite.Summary.Second), answerNone()];
    await withRunWorld({ handlers, contextLengths }, async (context) => {
      playTurns(context, { count: suite.FirstRoundTurns, witnessIds: [context.lize.id] });
      await runRound(context);
      const newer = playTurns(context, { count: suite.SecondRoundTurns, witnessIds: [context.lize.id] });
      const brainBudget = unlimitedBudget(context, suite.BrainModel);
      const witnessedUsedTokens = roundTokens(context, context.lize, brainBudget, {
        witnessed: BrainRoundService.Settings.MeasureText,
      });
      const fitting = brainBudget.estimate(runLines(newer.lastSeq - suite.SmallModelTurns + suite.One, newer.lastSeq));
      const oneMore = brainBudget.estimate(runLines(newer.lastSeq - suite.SmallModelTurns, newer.lastSeq));
      assert.ok(oneMore > fitting);
      contextLengths[suite.BrainModel] = witnessedUsedTokens + fitting + DEFAULT_REPLY_RESERVE;
      await runRound(context);
      const older = suite.SecondRoundTurns - suite.SmallModelTurns;
      assert.deepEqual(spansOf(context.store.loadBrainSummaries(context.lize.id)), [
        seqSpan(newer.firstSeq, suite.Limit),
        seqSpan(newer.firstSeq + suite.Limit, older - suite.Limit),
      ]);
      const row = latestRow(context, context.lize.id);
      assert.equal(row.state, RoundCharacterState.Done);
      assert.equal(row.read_turns + row.skipped_turns, suite.SmallModelTurns);
      assert.equal(row.summarised_turns, older);
      const witnessedBody = tagBody(context.calls.at(suite.Last), BrainRoundRequest.Settings.Tag.Witnessed);
      const witnessedLines = witnessedBody.split(HistoryWindow.Settings.LineSeparator);
      assert.equal(row.read_from_seq, seqOfLine(witnessedLines[suite.First]));
      assert.equal(row.read_to_seq, seqOfLine(witnessedLines.at(suite.Last)));
      assert.equal(witnessedBody, runLines(row.read_from_seq, row.read_to_seq));
    });
  });

  it(suite.Titles.UnknownContext, async () => {
    await withRunWorld({ handlers: [answerNone()] }, async (context) => {
      playTurns(context, { count: suite.ShortRoundTurns, witnessIds: [context.lize.id] });
      await runRound(context);
      const row = latestRow(context, context.lize.id);
      assert.equal(row.read_turns, suite.Limit);
      assert.equal(row.skipped_turns, suite.ShortRoundTurns - suite.Limit);
    });
  });

  it("a brain round marks the player's narration in the witnessed turns", async () => {
    const narrationSuite = Object.freeze({
      UserNarration: 'Her hair is dyed black.',
      AiNarration: 'Rain taps the shutters.',
      CallIndex: 0,
    });
    await withRunWorld({ handlers: [answerNone()] }, async (context) => {
      const narratorName = SpeakerType.label(SpeakerType.Narrator);
      /**
       * @param {string} role
       * @param {string} text
       * @returns {object}
       * @throws {TypeError}
       */
      const narratorRow = (role, text) => ({
        role,
        rawText: text,
        sceneNumber: suite.SceneNumber,
        beats: [
          {
            speakerType: SpeakerType.Narrator,
            characterId: null,
            speakerName: narratorName,
            text,
            witnessIds: [context.lize.id],
          },
        ],
      });
      context.store.importTurns(context.campaign.id, [
        narratorRow(TurnRole.User, narrationSuite.UserNarration),
        narratorRow(TurnRole.Assistant, narrationSuite.AiNarration),
      ]);
      await runRound(context);
      const request = userContent(context.calls[narrationSuite.CallIndex]);
      assert.equal(
        request.includes(HistoryMessageText.speakerLine(SpeakerLabel.PlayerNarratorName, narrationSuite.UserNarration)),
        true,
      );
      assert.equal(
        request.includes(HistoryMessageText.speakerLine(narratorName, narrationSuite.AiNarration)),
        true,
      );
      assert.equal(
        request.includes(HistoryMessageText.speakerLine(SpeakerLabel.PlayerNarratorName, narrationSuite.AiNarration)),
        false,
      );
    });
  });

  it(suite.Titles.SplitStretch, async () => {
    const contextLengths = {};
    const handlers = [
      answerNone(),
      answerSummary(suite.Summary.First),
      answerSummary(suite.Summary.Second),
      answerSummary(suite.Summary.Third),
      answerNone(),
    ];
    await withRunWorld({ handlers, contextLengths }, async (context) => {
      playTurns(context, { count: suite.FirstRoundTurns, witnessIds: [context.lize.id] });
      await runRound(context);
      const newer = playTurns(context, { count: suite.SplitTurns, witnessIds: [context.lize.id] });
      contextLengths[suite.ScribeModel] = summaryContextFor(
        context,
        newer.firstSeq,
        newer.firstSeq + suite.ScribeFitTurns - suite.One,
      );
      await runRound(context);
      const older = suite.SplitTurns - suite.Limit;
      assert.deepEqual(spansOf(context.store.loadBrainSummaries(context.lize.id)), [
        seqSpan(newer.firstSeq, suite.ScribeFitTurns),
        seqSpan(newer.firstSeq + suite.ScribeFitTurns, suite.ScribeFitTurns),
        seqSpan(newer.firstSeq + suite.Two * suite.ScribeFitTurns, older - suite.Two * suite.ScribeFitTurns),
      ]);
    });
  });

  it(suite.Titles.GiantTurn, async () => {
    const contextLengths = {};
    const handlers = [answerNone(), answerNone(), answerNone()];
    await withRunWorld({ handlers, contextLengths }, async (context) => {
      const { lize, viola } = context;
      playTurns(context, { count: suite.FirstRoundTurns, witnessIds: [lize.id, viola.id] });
      await runRound(context);
      const giantSeq = newestSeq(context) + suite.One;
      const giantText = suite.GiantWord.repeat(suite.GiantRepeat);
      const lizeTurns = playTurns(context, {
        count: suite.SplitTurns,
        witnessIds: [lize.id],
        textFor: (seq) => (seq === giantSeq ? giantText : runTurnText(seq)),
      });
      playTurns(context, { count: suite.FewNewTurns, witnessIds: [viola.id] });
      contextLengths[suite.ScribeModel] = summaryContextFor(
        context,
        lizeTurns.firstSeq + suite.One,
        lizeTurns.firstSeq + suite.ScribeFitTurns,
      );
      const log = createEventLog();
      await runRound(context, { emit: log.emit });
      const row = latestRow(context, lize.id);
      assert.equal(row.state, RoundCharacterState.Failed);
      assert.equal(row.message, BrainRoundService.Settings.Messages.tooLong(giantSeq));
      assert.equal(context.calls.length, suite.CallsAfterGiant);
      assert.equal(context.store.getBrainReadSeq(lize.id), suite.FirstRoundTurns);
      assert.equal(latestRow(context, viola.id).state, RoundCharacterState.Done);
      assert.ok(log.events.some((event) => event.name === BrainRoundEvent.CharacterFailed
        && event.payload.message === row.message));
    });
  });

  it(suite.Titles.AloneBox, async () => {
    const handlers = [answerNone(), answerSummary(suite.Summary.First), answerNone()];
    await withRunWorld({ handlers }, async (context) => {
      const { lize, viola } = context;
      playTurns(context, { count: suite.FirstRoundTurns, witnessIds: [lize.id] });
      await runRound(context, { characterIds: [lize.id] });
      /**
       * @returns {object}
       */
      const secretBeat = () => ({
        speakerType: SpeakerType.Character,
        characterId: viola.id,
        speakerName: viola.name,
        text: suite.Marker,
        witnessIds: [viola.id],
      });
      const newer = playTurns(context, {
        count: suite.SplitTurns,
        witnessIds: [lize.id],
        extraBeat: secretBeat,
      });
      const callsBefore = context.calls.length;
      await runRound(context, { characterIds: [lize.id] });
      const roundCalls = context.calls.slice(callsBefore);
      assert.equal(roundCalls.length, suite.Two);
      assert.equal(JSON.stringify(roundCalls.map((call) => call.payload.messages)).includes(suite.Marker), false);
      assert.equal(
        userContent(roundCalls.at(suite.Last)).includes(runTurnText(newer.lastSeq)),
        true,
      );
    });
  });

  it(suite.Titles.FailedSummary, async () => {
    const handlers = [
      answerNone(),
      answerNone(),
      answerSummary(suite.Summary.First),
      { text: suite.Answer.EmptySummary },
      answerNone(),
    ];
    await withRunWorld({ handlers }, async (context) => {
      const { lize, viola } = context;
      playTurns(context, { count: suite.FirstRoundTurns, witnessIds: [lize.id, viola.id] });
      await runRound(context);
      const newer = playTurns(context, { count: suite.SecondRoundTurns, witnessIds: [lize.id] });
      playTurns(context, { count: suite.FewNewTurns, witnessIds: [viola.id] });
      await runRound(context);
      assert.deepEqual(spansOf(context.store.loadBrainSummaries(lize.id)), [seqSpan(newer.firstSeq, suite.Limit)]);
      const row = latestRow(context, lize.id);
      assert.equal(row.state, RoundCharacterState.Failed);
      assert.equal(row.message, BrainRoundService.Settings.Messages.olderTurnsFailed(lize.name));
      assert.equal(context.store.getBrainReadSeq(lize.id), suite.FirstRoundTurns);
      assert.equal(latestRow(context, viola.id).state, RoundCharacterState.Done);
    });
  });

  it(suite.Titles.StoppedRound, async () => {
    for (const variant of suite.Variants) {
      const controller = new AbortController();
      const handlers = [
        answerNone(),
        answerSummary(suite.Summary.First),
        answerSummary(suite.Summary.Second),
        actingAnswer(() => controller.abort(), suite.Summary.Third),
        answerSummary(suite.Summary.Third),
        answerNone(),
      ];
      await withRunWorld({ handlers }, async (context) => {
        const { lize } = context;
        playTurns(context, { count: suite.FirstRoundTurns, witnessIds: [lize.id] });
        await runRound(context);
        const played = playTurns(context, { count: suite.StoppedRoundTurns, witnessIds: [lize.id] });
        const log = createEventLog();
        const stopped = await runRound(context, { signal: controller.signal, emit: log.emit });
        assert.equal(stopped.state, RoundState.Interrupted);
        assert.equal(log.events.some((event) => event.name === BrainRoundEvent.Done), false);
        const kept = context.store.loadBrainSummaries(lize.id);
        assert.equal(kept.length, suite.Two);

        const extra = variant.extraTurns === suite.None
          ? { lastSeq: played.lastSeq }
          : playTurns(context, { count: variant.extraTurns, witnessIds: [lize.id] });
        if (variant.limit !== null) {
          context.store.updateSettings({ brainRoundTurns: variant.limit });
        }
        const limit = variant.limit === null ? suite.Limit : variant.limit;
        const callsBefore = context.calls.length;
        const rerun = await runRound(context);
        assert.equal(rerun.state, RoundState.Done);
        const rerunCalls = context.calls.slice(callsBefore);
        assert.deepEqual(rerunCalls.map((call) => call.payload.model), [suite.ScribeModel, suite.BrainModel]);
        const all = context.store.loadBrainSummaries(lize.id);
        assert.deepEqual(all.slice(suite.First, suite.Two), kept);
        const covered = kept.at(suite.Last).toSeq;
        assert.deepEqual(spansOf(all.slice(suite.Two)), [
          seqSpan(covered + suite.One, extra.lastSeq - limit - covered),
        ]);
      });
    }
  });

  it(suite.Titles.StaleRevised, async () => {
    const handlers = [
      answerNone(),
      answerSummary(suite.Summary.First),
      answerSummary(suite.Summary.Second),
      answerNone(),
      answerSummary(suite.Summary.Rewritten),
      answerNone(),
    ];
    await withRunWorld({ handlers }, async (context) => {
      const { lize } = context;
      playTurns(context, { count: suite.FirstRoundTurns, witnessIds: [lize.id] });
      await runRound(context);
      playTurns(context, { count: suite.SecondRoundTurns, witnessIds: [lize.id] });
      await runRound(context);
      const [summary, behind] = context.store.loadBrainSummaries(lize.id);
      writeRaw(context, suite.Sql.MarkStale, suite.StaleFlag, summary.id);
      const spendBefore = readRaw(context, suite.Sql.SummarySpend, summary.id)[suite.First].spend_id;
      const untouchedBefore = context.store.loadBrainSummaries(lize.id)[suite.Second];
      playTurns(context, { count: suite.FewNewTurns, witnessIds: [lize.id] });
      const callsBefore = context.calls.length;
      await runRound(context);
      const roundCalls = context.calls.slice(callsBefore);
      assert.deepEqual(roundCalls.map((call) => call.payload.model), [suite.ScribeModel, suite.BrainModel]);
      const [rewritten, untouched] = context.store.loadBrainSummaries(lize.id);
      assert.equal(rewritten.id, summary.id);
      assert.equal(rewritten.fromSeq, summary.fromSeq);
      assert.equal(rewritten.toSeq, summary.toSeq);
      assert.equal(rewritten.turnCount, summary.turnCount);
      assert.equal(rewritten.stale, false);
      assert.equal(rewritten.text, suite.Summary.Rewritten);
      const spendAfter = readRaw(context, suite.Sql.SummarySpend, summary.id)[suite.First].spend_id;
      assert.notEqual(spendAfter, spendBefore);
      assert.equal(readRaw(context, suite.Sql.StageOfSpend, spendAfter)[suite.First].stage, SpendStage.Scribe);
      assert.deepEqual(untouched, untouchedBefore);
      const settings = BrainRoundRequest.Settings;
      assert.equal(userContent(roundCalls[suite.Second]).includes(settings.revisedPrefix(summary.fromSeq, summary.toSeq)), true);
      assert.equal(userContent(roundCalls[suite.Second]).includes(behind.text), false);
      const systemText = roundCalls[suite.Second].payload.messages[suite.SystemIndex].content;
      assert.equal(systemText.includes(settings.Rule.revised(lize.name)), true);
      const row = latestRow(context, lize.id);
      assert.equal(row.summarised_turns, suite.None);
      assert.equal(row.read_turns, suite.FewNewTurns);
    });
  });

  it(suite.Titles.StaleDeleted, async () => {
    const handlers = [answerNone(), answerSummary(suite.Summary.First), answerNone(), answerNone()];
    await withRunWorld({ handlers }, async (context) => {
      const { lize, viola } = context;
      const { summary } = await playTwoRounds(context);
      const apart = playTurns(context, { count: suite.OtherTurns, witnessIds: [viola.id] });
      playTurns(context, { count: suite.FewNewTurns, witnessIds: [lize.id] });
      writeRaw(context, suite.Sql.MoveStale, suite.StaleFlag, apart.firstSeq, apart.lastSeq, summary.id);
      const callsBefore = context.calls.length;
      const log = createEventLog();
      const outcome = await runRound(context, { characterIds: [lize.id], emit: log.emit });
      assert.equal(outcome.state, RoundState.Done);
      assert.deepEqual(context.store.loadBrainSummaries(lize.id), []);
      assert.deepEqual(
        context.calls.slice(callsBefore).map((call) => call.payload.model),
        [suite.BrainModel],
      );
      assert.deepEqual(
        log.events.filter((event) => event.name === BrainRoundEvent.SummaryDone).map((event) => event.payload),
        [{ characterId: lize.id, written: suite.None }],
      );
    });
  });

  it(suite.Titles.StaleOnly, async () => {
    const handlers = [
      answerNone(),
      answerSummary(suite.Summary.First),
      answerNone(),
      answerSummary(suite.Summary.Rewritten),
      answerNone(),
    ];
    await withRunWorld({ handlers }, async (context) => {
      const { lize } = context;
      const { summary, lastSeq } = await playTwoRounds(context);
      writeRaw(context, suite.Sql.MarkStale, suite.StaleFlag, summary.id);
      const callsBefore = context.calls.length;
      const outcome = await runRound(context);
      assert.equal(outcome.state, RoundState.Done);
      const roundCalls = context.calls.slice(callsBefore);
      assert.deepEqual(roundCalls.map((call) => call.payload.model), [suite.ScribeModel, suite.BrainModel]);
      assert.equal(userContent(roundCalls[suite.Second]).includes(`<${BrainRoundRequest.Settings.Tag.Witnessed}>`), false);
      const row = latestRow(context, lize.id);
      assert.equal(row.state, RoundCharacterState.Done);
      assert.equal(row.read_from_seq, null);
      assert.equal(row.read_to_seq, null);
      assert.equal(context.store.getBrainReadSeq(lize.id), lastSeq);
      const coverage = context.store.loadBrainCoverage(context.campaign.id).find((item) => item.characterId === lize.id);
      assert.equal(coverage.newTurns, suite.None);
    });
  });

  it(suite.Titles.FailingNext, async () => {
    const handlers = [
      { type: CLIENT_ERROR_ENTRY, status: suite.ProviderStatus, message: suite.ProviderMessage },
      answerNone(),
    ];
    await withRunWorld({ handlers }, async (context) => {
      const { lize, viola } = context;
      playTurns(context, { count: suite.FirstRoundTurns, witnessIds: [lize.id, viola.id] });
      await runRound(context);
      const lizeRow = latestRow(context, lize.id);
      assert.equal(lizeRow.state, RoundCharacterState.Failed);
      assert.equal(lizeRow.message.includes(suite.ProviderMessage), true);
      assert.equal(latestRow(context, viola.id).state, RoundCharacterState.Done);
    });
  });

  it(suite.Titles.NothingUsable, async () => {
    await withRunWorld({ handlers: [{ text: suite.Answer.Hello }] }, async (context) => {
      playTurns(context, { count: suite.FirstRoundTurns, witnessIds: [context.lize.id] });
      await runRound(context);
      const row = latestRow(context, context.lize.id);
      assert.equal(row.state, RoundCharacterState.Failed);
      assert.equal(row.message, BrainRoundService.Settings.Messages.nothingUsable(context.lize.name));
      assert.equal(context.store.getBrainReadSeq(context.lize.id), suite.None);
    });
  });

  it(suite.Titles.NoneAlone, async () => {
    await withRunWorld({ handlers: [answerNone()] }, async (context) => {
      const played = playTurns(context, { count: suite.FirstRoundTurns, witnessIds: [context.lize.id] });
      await runRound(context);
      assert.equal(latestRow(context, context.lize.id).state, RoundCharacterState.Done);
      assert.equal(countProposals(context, context.lize.id), suite.None);
      assert.equal(context.store.getBrainReadSeq(context.lize.id), played.lastSeq);
    });
  });

  it(suite.Titles.Truncated, async () => {
    const handlers = [{ text: addTag(EntryKind.Want, suite.ProposalText), finishReason: CLIENT_FINISH_LENGTH }];
    await withRunWorld({ handlers }, async (context) => {
      const played = playTurns(context, { count: suite.FirstRoundTurns, witnessIds: [context.lize.id] });
      await runRound(context);
      const row = latestRow(context, context.lize.id);
      assert.equal(row.state, RoundCharacterState.Done);
      assert.equal(row.truncated, suite.One);
      assert.equal(countProposals(context, context.lize.id), suite.One);
      assert.equal(context.store.getBrainReadSeq(context.lize.id), played.lastSeq);
    });
  });

  it(suite.Titles.DroppedTags, async () => {
    const retire = `<${BrainRoundRequest.Settings.AnswerTag.Retire} ${BrainRoundRequest.Settings.Attr.Id}="${suite.Answer.BadAlias}"/>`;
    const handlers = [{
      text: [addTag(EntryKind.Want, suite.ProposalText), addTag(suite.Answer.BadKind, suite.ProposalText), retire]
        .join(suite.Space),
    }];
    await withRunWorld({ handlers }, async (context) => {
      playTurns(context, { count: suite.FirstRoundTurns, witnessIds: [context.lize.id] });
      await runRound(context);
      const row = latestRow(context, context.lize.id);
      assert.equal(row.state, RoundCharacterState.Done);
      assert.equal(row.dropped_tags, suite.Two);
      assert.equal(countProposals(context, context.lize.id), suite.One);
    });
  });

  it(suite.Titles.AbortBetween, async () => {
    const controller = new AbortController();
    await withRunWorld({ handlers: [answerNone(), answerNone()] }, async (context) => {
      const { lize, viola } = context;
      playTurns(context, { count: suite.FirstRoundTurns, witnessIds: [lize.id, viola.id] });
      const log = createEventLog((eventName, payload) => {
        if (eventName === BrainRoundEvent.CharacterDone && payload.characterId === lize.id) {
          controller.abort();
        }
      });
      const outcome = await runRound(context, { signal: controller.signal, emit: log.emit });
      assert.equal(outcome.state, RoundState.Interrupted);
      assert.equal(context.store.getLastBrainRound(context.campaign.id).state, RoundState.Interrupted);
      assert.equal(latestRow(context, lize.id).state, RoundCharacterState.Done);
      assert.equal(latestRow(context, viola.id).state, RoundCharacterState.Interrupted);
      assert.equal(log.events.some((event) => event.name === BrainRoundEvent.Done), false);
      assert.equal(context.calls.length, suite.One);
    });
  });

  it(suite.Titles.AbortDuring, async () => {
    const controller = new AbortController();
    const handlers = [
      answerNone(),
      answerSummary(suite.Summary.First),
      actingAnswer(() => controller.abort(), addTag(EntryKind.Want, suite.ProposalText)),
    ];
    await withRunWorld({ handlers }, async (context) => {
      const { lize } = context;
      playTurns(context, { count: suite.FirstRoundTurns, witnessIds: [lize.id] });
      await runRound(context);
      playTurns(context, { count: suite.MidRoundTurns, witnessIds: [lize.id] });
      const log = createEventLog();
      const outcome = await runRound(context, { signal: controller.signal, emit: log.emit });
      assert.equal(outcome.state, RoundState.Interrupted);
      assert.equal(latestRow(context, lize.id).state, RoundCharacterState.Interrupted);
      assert.equal(context.store.loadBrainSummaries(lize.id).length, suite.One);
      assert.equal(countProposals(context, lize.id), suite.None);
      assert.equal(log.events.some((event) => event.name === BrainRoundEvent.Done), false);
    });
  });

  it(suite.Titles.ChangedDuring, async () => {
    for (const leaver of suite.Leavers) {
      let triggered = false;
      await withRunWorld({ handlers: [] }, async (context) => {
        const { store, campaign, lize, viola } = context;
        /**
         * @returns {void}
         * @throws {Error}
         */
        const change = () => {
          triggered = true;
          if (leaver.deleted) {
            store.updateCampaign(campaign.id, {
              sceneState: { ...campaign.sceneState, presentIds: [context.frost.id] },
            });
            store.deleteCharacter(campaign.id, lize.id);
            return;
          }
          store.updateCharacter(campaign.id, lize.id, leaver.patch);
          if (leaver.makesPlayer) {
            store.updateCampaign(campaign.id, { playerCharacterId: lize.id });
          }
        };
        const scripted = createScriptedClient([
          actingAnswer(change, addTag(EntryKind.Want, suite.ProposalText)),
          answerNone(),
        ], { store });
        const service = new BrainRoundService({
          store,
          client: scripted.client,
          scribeService: context.scribeService,
          modelCatalog: createContextCatalog({}),
          modelAvailability: context.modelAvailability,
        });
        playTurns(context, { count: suite.FirstRoundTurns, witnessIds: [viola.id] });
        writeRaw(
          context,
          suite.Sql.InsertStale,
          suite.StaleSummaryId,
          campaign.id,
          lize.id,
          suite.One,
          suite.FirstRoundTurns,
          suite.FirstRoundTurns,
          suite.Summary.First,
          suite.StaleFlag,
          suite.Stamp,
          suite.Stamp,
        );
        const log = createEventLog();
        const outcome = await service.run({ campaignId: campaign.id, emit: log.emit });
        assert.equal(triggered, true);
        assert.equal(outcome.state, RoundState.Done);
        assert.equal(countProposals(context, lize.id), suite.None);
        const message = SqliteStore.Settings.BrainMessages.noLongerMain(lize.name);
        if (leaver.deleted) {
          assert.equal(readRaw(context, suite.Sql.RowsOfCharacter, lize.id).length, suite.None);
        } else {
          const row = latestRow(context, lize.id);
          assert.equal(row.state, RoundCharacterState.Failed);
          assert.equal(row.message, message);
        }
        assert.ok(log.events.some((event) => event.name === BrainRoundEvent.CharacterFailed
          && event.payload.characterId === lize.id
          && event.payload.message === message));
        assert.equal(latestRow(context, viola.id).state, RoundCharacterState.Done);
      });
    }
  });

  it(suite.Titles.SpendStages, async () => {
    const handlers = [answerNone(), answerSummary(suite.Summary.First), answerNone()];
    await withRunWorld({ handlers }, async (context) => {
      await playTwoRounds(context);
      const summaryStages = readRaw(context, suite.Sql.SummaryStage, context.lize.id).map((row) => row.stage);
      assert.deepEqual(summaryStages, [SpendStage.Scribe]);
      const rowStages = readRaw(context, suite.Sql.RowStage, context.lize.id).map((row) => row.stage);
      assert.deepEqual(rowStages, [SpendStage.Mind, SpendStage.Mind]);
    });
  });

  it(suite.Titles.NoSceneHeader, async () => {
    await withRunWorld({ handlers: [answerNone()] }, async (context) => {
      const { frost, lize, viola } = context;
      playTurns(context, { count: suite.FirstRoundTurns, witnessIds: [lize.id] });
      const loaded = context.scribeService.loadState(context.campaign.id);
      const log = loaded.log;
      const frostSubject = addBookSubject(log, frost);
      const lizeSubject = addBookSubject(log, lize);
      const violaSubject = addBookSubject(log, viola);
      addBookFact(log, { subjectId: frostSubject, category: suite.FactCategory, text: suite.KnownFact });
      const sceneSeq = loaded.turns[suite.First].seq;
      const presentWithoutLize = [
        { subject: frostSubject, label: frost.name, from: null, until: null },
        { subject: violaSubject, label: viola.name, from: null, until: null },
      ];
      ScribeLogCore.append(
        log,
        replayLoaded(loaded, log),
        [
          {
            type: ScribeAnswer.Type.Scene,
            day: suite.SceneDay,
            first: sceneSeq,
            last: sceneSeq,
            place: suite.SceneName,
            reach: ScribeAnswer.Reach.Private,
            present: presentWithoutLize,
            summary: suite.SceneName,
          },
          {
            type: ScribeAnswer.Type.Fact,
            label: frost.name,
            category: suite.FactCategory,
            target: null,
            text: suite.UnknownFact,
            position: sceneSeq,
            hidden: false,
          },
        ],
        { messages: [loaded.messages[suite.First]], origin: ScribeLogCore.Origin.Story },
      );
      saveBook(context, log);
      await runRound(context);
      const request = userContent(context.calls[suite.First]);
      const settings = StorySlice.Settings;
      const prefixes = [settings.LocationPrefix, settings.PresentPrefix, settings.RemotePrefix, settings.SituationPrefix];
      for (const line of request.split(settings.LineSeparator)) {
        assert.equal(prefixes.some((prefix) => line.startsWith(prefix)), false);
      }
      assert.equal(request.includes(suite.KnownFact), true);
      assert.equal(request.includes(suite.UnknownFact), false);
      const stored = context.scribeService.loadState(context.campaign.id);
      const omniscient = StorySlice.build({
        state: stored.state,
        viewer: { subjectId: lizeSubject, omniscient: true, characterId: lize.id },
        scene: null,
        presentSubjectIds: [frostSubject],
        remoteSubjectIds: [],
        namedText: suite.EmptyText,
        playerName: frost.name,
        budget: unlimitedBudget(context, suite.BrainModel),
        usedTokens: suite.None,
        turnsById: new Map(stored.turns.map((turn) => [turn.id, turn])),
      });
      assert.equal(omniscient.text.includes(suite.UnknownFact), true);
    });
  });

  it(suite.Titles.EventOrder, async () => {
    const handlers = [{ text: addTag(EntryKind.Want, suite.ProposalText) }, answerNone()];
    await withRunWorld({ handlers }, async (context) => {
      const { lize, viola } = context;
      playTurns(context, { count: suite.FirstRoundTurns, witnessIds: [lize.id, viola.id] });
      const log = createTracedEventLog();
      const outcome = await runRound(context, { emit: log.emit });
      /**
       * @param {string} characterId
       * @param {number} proposals
       * @returns {{name: string, payload: object}}
       */
      const doneEvent = (characterId, proposals) => ({
        name: BrainRoundEvent.CharacterDone,
        payload: {
          characterId,
          proposals,
          readTurns: suite.FirstRoundTurns,
          summarisedTurns: suite.None,
          skippedTurns: suite.None,
          droppedTags: suite.None,
          truncated: false,
        },
      });
      const donePayload = {
        roundId: outcome.roundId,
        state: RoundState.Done,
        pending: suite.One,
        needsReview: suite.None,
      };
      assert.deepEqual(log.events, [
        {
          name: BrainRoundEvent.RoundStarted,
          payload: {
            roundId: outcome.roundId,
            characters: [lize, viola].map((character) => ({
              characterId: character.id,
              name: character.name,
              newTurns: suite.FirstRoundTurns,
            })),
          },
        },
        { name: BrainRoundEvent.CharacterStarted, payload: { characterId: lize.id } },
        doneEvent(lize.id, suite.One),
        { name: BrainRoundEvent.CharacterStarted, payload: { characterId: viola.id } },
        doneEvent(viola.id, suite.None),
        { name: BrainRoundEvent.Done, payload: donePayload },
      ]);
      assert.deepEqual(outcome, donePayload);
      assert.equal(log.trace.length, suite.Two * log.events.length);
      log.trace.forEach((entry, index) => {
        assert.equal(entry, index % suite.Two === suite.None ? suite.TraceStart : suite.TraceEnd);
      });
    });
  });

  it(suite.Titles.NoDatabaseId, async () => {
    const handlers = [answerNone(), answerSummary(suite.Summary.First), answerNone()];
    await withRunWorld({ handlers }, async (context) => {
      const { store, campaign, lize, frost, viola } = context;
      const wanted = store.createCardEntry(campaign.id, lize.id, { kind: EntryKind.Want, text: suite.EntryText });
      const relation = store.createCardEntry(campaign.id, lize.id, {
        kind: EntryKind.Relationship,
        about: frost.name,
        text: suite.RelationText,
      });
      await playTwoRounds(context);
      const everything = JSON.stringify(context.calls.map((call) => call.payload.messages));
      for (const databaseId of [campaign.id, lize.id, frost.id, viola.id, wanted.id, relation.id]) {
        assert.equal(everything.includes(databaseId), false);
      }
      assert.equal(everything.includes(suite.EntryText), true);
    });
  });

  it(suite.Titles.PlanRefusal, async () => {
    await withRunWorld({ handlers: [] }, async (context) => {
      await assert.rejects(runRound(context), (error) => {
        assert.equal(error.statusCode, PLAN_SUITE.Status.Conflict);
        assert.equal(error.message, PLAN_SUITE.Messages.NobodyCovered);
        return true;
      });
      assert.equal(context.store.getLastBrainRound(context.campaign.id), null);
    });
  });

  it(suite.Titles.Untouched, async () => {
    await withRunWorld({ handlers: [answerNone(), answerNone()] }, async (context) => {
      const { store, campaign, scribeService, frost, lize, viola } = context;
      const log = ScribeLogCore.create();
      addBookFact(log, {
        subjectId: addBookSubject(log, frost),
        category: suite.FactCategory,
        text: suite.KnownFact,
      });
      saveBook(context, log);
      playTurns(context, { count: suite.MidRoundTurns, witnessIds: [lize.id, viola.id] });
      const turnsBefore = listEveryTurn(context);
      assert.equal(turnsBefore.length, suite.MidRoundTurns);
      const stateBefore = scribeService.loadState(campaign.id).state;
      const bookBefore = store.getScribeBook(campaign.id);
      const outcome = await runRound(context);
      assert.equal(outcome.state, RoundState.Done);
      assert.deepEqual(listEveryTurn(context), turnsBefore);
      assert.deepEqual(scribeService.loadState(campaign.id).state, stateBefore);
      assert.deepEqual(store.getScribeBook(campaign.id), bookBefore);
    });
  });

  it(suite.Titles.NewestTooBig, async () => {
    const contextLengths = {};
    await withRunWorld({ handlers: [answerNone()], contextLengths }, async (context) => {
      const { lize, viola } = context;
      playTurns(context, { count: suite.FewNewTurns, witnessIds: [lize.id, viola.id] });
      const giantSeq = newestSeq(context) + suite.One;
      const giantText = suite.GiantWord.repeat(suite.GiantRepeat);
      playTurns(context, { count: suite.One, witnessIds: [lize.id], textFor: () => giantText });
      playTurns(context, { count: suite.One, witnessIds: [viola.id] });
      const unlimited = unlimitedBudget(context, suite.BrainModel);
      const giantTokens = unlimited.estimate(lineOfTurn(giantText));
      const mandatoryTokens = roundTokens(context, lize, unlimited);
      const witnessedUsedTokens = roundTokens(context, lize, unlimited, {
        witnessed: BrainRoundService.Settings.MeasureText,
      });
      contextLengths[suite.BrainModel] = mandatoryTokens + Math.floor(giantTokens / suite.Two) + DEFAULT_REPLY_RESERVE;
      const budget = budgetFor(context, suite.BrainModel, contextLengths[suite.BrainModel]);
      const outcome = await runRound(context);
      assert.equal(outcome.state, RoundState.Done);
      const row = latestRow(context, lize.id);
      assert.equal(row.state, RoundCharacterState.Failed);
      assert.equal(row.message, BrainRoundService.Settings.Messages.newestTurnTooBig({
        name: lize.name,
        seq: giantSeq,
        turnTokens: giantTokens,
        leftTokens: budget.limitTokens - witnessedUsedTokens,
        model: suite.BrainModel,
        contextLength: contextLengths[suite.BrainModel],
      }));
      assert.equal(context.calls.length, suite.One);
      assert.equal(context.store.getBrainReadSeq(lize.id), suite.None);
      assert.equal(latestRow(context, viola.id).state, RoundCharacterState.Done);
    });
  });

  it(suite.Titles.MandatoryTooBig, async () => {
    const contextLengths = {};
    await withRunWorld({ handlers: [], contextLengths }, async (context) => {
      const { lize } = context;
      playTurns(context, { count: suite.FirstRoundTurns, witnessIds: [lize.id] });
      const unlimited = unlimitedBudget(context, suite.BrainModel);
      const mandatoryTokens = roundTokens(context, lize, unlimited);
      contextLengths[suite.BrainModel] = mandatoryTokens - suite.One + DEFAULT_REPLY_RESERVE;
      const budget = budgetFor(context, suite.BrainModel, contextLengths[suite.BrainModel]);
      await runRound(context);
      const row = latestRow(context, lize.id);
      assert.equal(row.state, RoundCharacterState.Failed);
      assert.equal(row.message, BrainRoundService.Settings.Messages.mandatoryTooBig({
        name: lize.name,
        model: suite.BrainModel,
        mandatoryTokens,
        limitTokens: budget.limitTokens,
        contextLength: contextLengths[suite.BrainModel],
      }));
      assert.equal(context.calls.length, suite.None);
    });
  });

  it(suite.Titles.StoredOverlap, async () => {
    const controller = new AbortController();
    const handlers = [
      answerNone(),
      answerSummary(suite.Summary.First),
      answerSummary(suite.Summary.Second),
      actingAnswer(() => controller.abort(), suite.Summary.Third),
      answerNone(),
    ];
    await withRunWorld({ handlers }, async (context) => {
      const { lize } = context;
      playTurns(context, { count: suite.FirstRoundTurns, witnessIds: [lize.id] });
      await runRound(context);
      const played = playTurns(context, { count: suite.StoppedRoundTurns, witnessIds: [lize.id] });
      const stopped = await runRound(context, { signal: controller.signal });
      assert.equal(stopped.state, RoundState.Interrupted);
      const kept = context.store.loadBrainSummaries(lize.id);
      assert.equal(kept.length, suite.Two);
      context.store.updateSettings({ brainRoundTurns: suite.WideLimit });
      const callsBefore = context.calls.length;
      const rerun = await runRound(context);
      assert.equal(rerun.state, RoundState.Done);
      const rerunCalls = context.calls.slice(callsBefore);
      assert.deepEqual(rerunCalls.map((call) => call.payload.model), [suite.BrainModel]);
      const settings = BrainRoundRequest.Settings;
      assert.equal(
        tagBody(rerunCalls[suite.First], settings.Tag.Earlier),
        kept.map((summary) => summary.text).join(settings.SectionSeparator),
      );
      const keptEnd = kept.at(suite.Last).toSeq;
      assert.equal(tagBody(rerunCalls[suite.First], settings.Tag.Witnessed), runLines(keptEnd + suite.One, played.lastSeq));
      const row = latestRow(context, lize.id);
      assert.equal(row.state, RoundCharacterState.Done);
      assert.equal(row.read_turns, played.lastSeq - keptEnd);
      assert.equal(row.summarised_turns, kept.reduce((total, summary) => total + summary.turnCount, suite.None));
      assert.equal(row.skipped_turns, suite.None);
      assert.equal(row.read_from_seq, keptEnd + suite.One);
      assert.equal(row.read_to_seq, played.lastSeq);
    });
  });

  it(suite.Titles.FailedPaid, async () => {
    await withRunWorld({ handlers: [{ text: suite.Answer.Hello }, answerNone()] }, async (context) => {
      const { lize, viola } = context;
      playTurns(context, { count: suite.FirstRoundTurns, witnessIds: [lize.id, viola.id] });
      await runRound(context);
      const row = latestRow(context, lize.id);
      assert.equal(row.state, RoundCharacterState.Failed);
      assert.notEqual(row.spend_id, null);
      const total = Number(readRaw(context, suite.Sql.TotalCost)[suite.First].total);
      assert.equal(context.store.getLastBrainRound(context.campaign.id).costUsd, total);
    });
  });

  it(suite.Titles.ChangedPaid, async () => {
    const holder = { context: null };
    const handlers = [
      actingAnswer(archiveAction(holder, (context) => context.lize), addTag(EntryKind.Want, suite.ProposalText)),
      answerNone(),
    ];
    await withRunWorld({ handlers }, async (context) => {
      holder.context = context;
      const { lize, viola } = context;
      playTurns(context, { count: suite.FirstRoundTurns, witnessIds: [lize.id, viola.id] });
      await runRound(context);
      const row = latestRow(context, lize.id);
      assert.equal(row.state, RoundCharacterState.Failed);
      assert.equal(row.message, SqliteStore.Settings.BrainMessages.noLongerMain(lize.name));
      assert.notEqual(row.spend_id, null);
      assert.equal(readRaw(context, suite.Sql.StageOfSpend, row.spend_id)[suite.First].stage, SpendStage.Mind);
      const total = Number(readRaw(context, suite.Sql.TotalCost)[suite.First].total);
      assert.equal(context.store.getLastBrainRound(context.campaign.id).costUsd, total);
    });
  });

  it(suite.Titles.EmptySummaryPaid, async () => {
    await withRunWorld({ handlers: [answerNone(), { text: suite.Answer.EmptySummary }] }, async (context) => {
      const { lize } = context;
      playTurns(context, { count: suite.FirstRoundTurns, witnessIds: [lize.id] });
      await runRound(context);
      playTurns(context, { count: suite.MidRoundTurns, witnessIds: [lize.id] });
      await runRound(context);
      const row = latestRow(context, lize.id);
      assert.equal(row.state, RoundCharacterState.Failed);
      assert.equal(row.message, BrainRoundService.Settings.Messages.olderTurnsFailed(lize.name));
      assert.deepEqual(
        readRaw(context, suite.Sql.RowStage, lize.id).map((stage) => stage.stage),
        [SpendStage.Mind, SpendStage.Scribe],
      );
    });
  });

  it(suite.Titles.SliceBudget, async () => {
    let tightContext = null;
    await withRunWorld({ handlers: [answerNone()] }, async (context) => {
      prepareFactWorld(context);
      const budget = unlimitedBudget(context, suite.BrainModel);
      await runRound(context);
      const settings = BrainRoundRequest.Settings;
      const sentRequest = context.calls[suite.First].payload.messages;
      const user = sentRequest[suite.UserIndex].content;
      const sliceText = user.slice(suite.None, user.indexOf(`${settings.SectionSeparator}<${settings.Tag.Witnessed}>`));
      const witnessed = tagBody(context.calls[suite.First], settings.Tag.Witnessed);
      const limit = roundTokens(context, context.lize, budget, { witnessed })
        + budget.estimate(settings.SectionSeparator)
        + budget.estimate(sliceText);
      assert.ok(tokensOfMessages(budget, sentRequest) > limit);
      tightContext = limit + DEFAULT_REPLY_RESERVE;
    });
    await withRunWorld({ handlers: [answerNone()], contextLengths: { [suite.BrainModel]: tightContext } }, async (context) => {
      prepareFactWorld(context);
      const budget = budgetFor(context, suite.BrainModel, tightContext);
      await runRound(context);
      const sentRequest = context.calls[suite.First].payload.messages;
      assert.ok(tokensOfMessages(budget, sentRequest) <= budget.limitTokens);
    });
  });

  it(suite.Titles.AbortBeforeStart, async () => {
    const controller = new AbortController();
    await withRunWorld({ handlers: [answerNone(), answerNone()] }, async (context) => {
      const { lize, viola } = context;
      playTurns(context, { count: suite.FirstRoundTurns, witnessIds: [lize.id, viola.id] });
      const log = createEventLog((eventName, payload) => {
        if (eventName === BrainRoundEvent.CharacterDone && payload.characterId === lize.id) {
          controller.abort();
        }
      });
      await runRound(context, { signal: controller.signal, emit: log.emit });
      const last = log.events.at(suite.Last);
      assert.equal(last.name, BrainRoundEvent.CharacterDone);
      assert.equal(last.payload.characterId, lize.id);
      assert.deepEqual(log.events.filter((event) => event.payload.characterId === viola.id), []);
    });
  });

  it(suite.Titles.PlainError, async () => {
    await withRunWorld({ handlers: [] }, async (context) => {
      const { lize, viola } = context;
      playTurns(context, { count: suite.FirstRoundTurns, witnessIds: [lize.id, viola.id] });
      const failure = new Error(suite.ReactionError);
      const log = createEventLog((eventName) => {
        if (eventName === BrainRoundEvent.RoundStarted) {
          throw failure;
        }
      });
      await assert.rejects(runRound(context, { emit: log.emit }), (error) => {
        assert.equal(error, failure);
        return true;
      });
      assert.equal(context.store.getLastBrainRound(context.campaign.id).state, RoundState.Interrupted);
      for (const character of [lize, viola]) {
        assert.equal(latestRow(context, character.id).state, RoundCharacterState.Interrupted);
      }
    });
  });

  it(suite.Titles.ChangedWaiting, async () => {
    const holder = { context: null };
    const handlers = [actingAnswer(archiveAction(holder, (context) => context.viola), answerNone().text)];
    await withRunWorld({ handlers }, async (context) => {
      holder.context = context;
      const { lize, viola } = context;
      playTurns(context, { count: suite.FirstRoundTurns, witnessIds: [lize.id, viola.id] });
      const log = createEventLog();
      await runRound(context, { emit: log.emit });
      const message = SqliteStore.Settings.BrainMessages.noLongerMain(viola.name);
      assert.deepEqual(
        log.events.filter((event) => event.payload.characterId === viola.id),
        [{ name: BrainRoundEvent.CharacterFailed, payload: { characterId: viola.id, message } }],
      );
      assert.equal(context.calls.length, suite.One);
      const row = latestRow(context, viola.id);
      assert.equal(row.state, RoundCharacterState.Failed);
      assert.equal(row.message, message);
    });
  });

  it(suite.Titles.SummaryEvents, async () => {
    const handlers = [answerNone(), answerSummary(suite.Summary.First), answerSummary(suite.Summary.Second), answerNone()];
    await withRunWorld({ handlers }, async (context) => {
      const { lize } = context;
      playTurns(context, { count: suite.FirstRoundTurns, witnessIds: [lize.id] });
      await runRound(context);
      playTurns(context, { count: suite.SecondRoundTurns, witnessIds: [lize.id] });
      const log = createEventLog();
      await runRound(context, { emit: log.emit });
      const summaryEvents = log.events.filter((event) => event.name === BrainRoundEvent.SummaryDone);
      assert.deepEqual(summaryEvents.map((event) => event.payload), [
        { characterId: lize.id, written: suite.One },
        { characterId: lize.id, written: suite.Two },
      ]);
      const doneAt = log.events.findIndex((event) => event.name === BrainRoundEvent.CharacterDone);
      assert.ok(summaryEvents.every((event) => log.events.indexOf(event) < doneAt));
    });
  });

  it(suite.Titles.ChangedInSummary, async () => {
    const newHolder = { context: null };
    const newHandlers = [
      answerNone(),
      answerNone(),
      actingAnswer(archiveAction(newHolder, (context) => context.lize), suite.Summary.First),
      answerNone(),
    ];
    await withRunWorld({ handlers: newHandlers }, async (context) => {
      newHolder.context = context;
      const { lize, viola } = context;
      playTurns(context, { count: suite.FirstRoundTurns, witnessIds: [lize.id, viola.id] });
      await runRound(context);
      playTurns(context, { count: suite.SecondRoundTurns, witnessIds: [lize.id] });
      playTurns(context, { count: suite.FewNewTurns, witnessIds: [viola.id] });
      const callsBefore = context.calls.length;
      const log = createEventLog();
      await runRound(context, { emit: log.emit });
      assert.deepEqual(
        context.calls.slice(callsBefore).map((call) => call.payload.model),
        [suite.ScribeModel, suite.BrainModel],
      );
      assert.deepEqual(context.store.loadBrainSummaries(lize.id), []);
      const message = SqliteStore.Settings.BrainMessages.noLongerMain(lize.name);
      const row = latestRow(context, lize.id);
      assert.equal(row.state, RoundCharacterState.Failed);
      assert.equal(row.message, message);
      assert.ok(log.events.some((event) => event.name === BrainRoundEvent.CharacterFailed
        && event.payload.characterId === lize.id
        && event.payload.message === message));
      assert.equal(latestRow(context, viola.id).state, RoundCharacterState.Done);
    });

    const staleHolder = { context: null };
    const staleHandlers = [
      answerNone(),
      answerSummary(suite.Summary.First),
      answerNone(),
      actingAnswer(archiveAction(staleHolder, (context) => context.lize), suite.Summary.Rewritten),
      answerNone(),
    ];
    await withRunWorld({ handlers: staleHandlers }, async (context) => {
      staleHolder.context = context;
      const { lize, viola } = context;
      const { summary } = await playTwoRounds(context);
      writeRaw(context, suite.Sql.MarkStale, suite.StaleFlag, summary.id);
      playTurns(context, { count: suite.FewNewTurns, witnessIds: [lize.id] });
      playTurns(context, { count: suite.FewNewTurns, witnessIds: [viola.id] });
      const summariesBefore = context.store.loadBrainSummaries(lize.id);
      const callsBefore = context.calls.length;
      await runRound(context);
      assert.deepEqual(
        context.calls.slice(callsBefore).map((call) => call.payload.model),
        [suite.ScribeModel, suite.BrainModel],
      );
      assert.deepEqual(context.store.loadBrainSummaries(lize.id), summariesBefore);
      const row = latestRow(context, lize.id);
      assert.equal(row.state, RoundCharacterState.Failed);
      assert.equal(row.message, SqliteStore.Settings.BrainMessages.noLongerMain(lize.name));
      assert.equal(latestRow(context, viola.id).state, RoundCharacterState.Done);
    });
  });

  it(suite.Titles.StaleTooLong, async () => {
    const contextLengths = {};
    const handlers = [answerNone(), answerSummary(suite.Summary.First), answerNone()];
    await withRunWorld({ handlers, contextLengths }, async (context) => {
      const { lize } = context;
      const { summary } = await playTwoRounds(context);
      writeRaw(context, suite.Sql.MarkStale, suite.StaleFlag, summary.id);
      playTurns(context, { count: suite.FewNewTurns, witnessIds: [lize.id] });
      contextLengths[suite.ScribeModel] = summaryContextFor(
        context,
        summary.fromSeq,
        summary.fromSeq + suite.OtherTurns - suite.One,
      );
      const callsBefore = context.calls.length;
      await runRound(context);
      const row = latestRow(context, lize.id);
      assert.equal(row.state, RoundCharacterState.Failed);
      const scribeBudget = budgetFor(context, suite.ScribeModel, contextLengths[suite.ScribeModel]);
      const rangeMessages = BrainSummaryRequest.buildMessages({
        name: lize.name,
        turnsText: runLines(summary.fromSeq, summary.toSeq),
      });
      assert.equal(row.message, BrainRoundService.Settings.Messages.summaryNoLongerFits({
        name: lize.name,
        firstSeq: summary.fromSeq,
        lastSeq: summary.toSeq,
        neededTokens: tokensOfMessages(scribeBudget, rangeMessages),
        availableTokens: scribeBudget.limitTokens,
        model: suite.ScribeModel,
        contextLength: contextLengths[suite.ScribeModel],
      }));
      assert.equal(context.calls.length, callsBefore);
    });
  });

  it(suite.Titles.FirstThatDoesNotFit, async () => {
    const settings = BrainRoundRequest.Settings;
    const longSummary = Array.from(
      { length: BrainSummaryRequest.Settings.MaxLines },
      () => suite.GiantWord.repeat(suite.LongSummaryRepeat).trim(),
    ).join(BrainSummaryRequest.Settings.LineSeparator);
    const wideContexts = {};
    const wideHandlers = [
      answerNone(),
      answerSummary(suite.Summary.First),
      answerSummary(longSummary),
      answerNone(),
    ];
    await withRunWorld({ handlers: wideHandlers, contextLengths: wideContexts }, async (context) => {
      const { lize } = context;
      playTurns(context, { count: suite.FirstRoundTurns, witnessIds: [lize.id] });
      await runRound(context);
      const newer = playTurns(context, { count: suite.SecondRoundTurns, witnessIds: [lize.id] });
      const unlimited = unlimitedBudget(context, suite.BrainModel);
      const limitedTurns = unlimited.estimate(runLines(newer.lastSeq - suite.Limit + suite.One, newer.lastSeq));
      const mandatoryTokens = roundTokens(context, lize, unlimited);
      const witnessedUsedTokens = roundTokens(context, lize, unlimited, {
        witnessed: BrainRoundService.Settings.MeasureText,
      });
      const olderRange = seqSpan(newer.firstSeq, suite.Limit);
      const newerRange = seqSpan(newer.firstSeq + suite.Limit, suite.SecondRoundTurns - suite.Limit - suite.Limit);
      const olderDelta = roundTokens(context, lize, unlimited, {
        earlier: [{ fromSeq: olderRange.fromSeq, toSeq: olderRange.toSeq, text: suite.Summary.First, revised: false }],
      }) - mandatoryTokens;
      const newerDelta = roundTokens(context, lize, unlimited, {
        earlier: [{ fromSeq: newerRange.fromSeq, toSeq: newerRange.toSeq, text: longSummary, revised: false }],
      }) - mandatoryTokens;
      assert.ok(olderDelta <= limitedTurns);
      assert.ok(mandatoryTokens + newerDelta > witnessedUsedTokens + limitedTurns);
      wideContexts[suite.BrainModel] = witnessedUsedTokens + limitedTurns + DEFAULT_REPLY_RESERVE;
      await runRound(context);
      assert.deepEqual(spansOf(context.store.loadBrainSummaries(lize.id)), [olderRange, newerRange]);
      assert.equal(tagBody(context.calls.at(suite.Last), settings.Tag.Earlier), null);
      assert.equal(latestRow(context, lize.id).state, RoundCharacterState.Done);
    });

    const narrowContexts = {};
    const narrowHandlers = [answerNone(), answerSummary(suite.Summary.First), answerNone()];
    await withRunWorld({ handlers: narrowHandlers, contextLengths: narrowContexts }, async (context) => {
      const { lize } = context;
      playTurns(context, { count: suite.FirstRoundTurns, witnessIds: [lize.id] });
      await runRound(context);
      const firstSeq = newestSeq(context) + suite.One;
      const longSeq = firstSeq + suite.OtherTurns + suite.One;
      const longText = suite.GiantWord.repeat(suite.LongTurnRepeat);
      const played = playTurns(context, {
        count: suite.OtherTurns + suite.Three,
        witnessIds: [lize.id],
        textFor: (seq) => (seq === longSeq ? longText : runTurnText(seq)),
      });
      const oldestShort = lineOfTurn(runTurnText(longSeq - suite.One));
      const longLine = lineOfTurn(longText);
      const newestLine = lineOfTurn(runTurnText(played.lastSeq));
      const lineSeparator = HistoryWindow.Settings.LineSeparator;
      const unlimited = unlimitedBudget(context, suite.BrainModel);
      const witnessedUsedTokens = roundTokens(context, lize, unlimited, {
        witnessed: BrainRoundService.Settings.MeasureText,
      });
      const threeTokens = unlimited.estimate([oldestShort, longLine, newestLine].join(lineSeparator));
      const limitTokens = witnessedUsedTokens + threeTokens;
      const olderLine = lineOfTurn(runTurnText(longSeq - suite.Two));
      assert.ok(unlimited.estimate([olderLine, oldestShort, longLine, newestLine].join(lineSeparator)) > threeTokens);
      const summaryRange = seqSpan(firstSeq, suite.OtherTurns);
      const earlier = [{
        fromSeq: summaryRange.fromSeq,
        toSeq: summaryRange.toSeq,
        text: suite.Summary.First,
        revised: false,
      }];
      assert.ok(roundTokens(context, lize, unlimited, { earlier, witnessed: newestLine }) <= limitTokens);
      assert.ok(
        roundTokens(context, lize, unlimited, { earlier, witnessed: [longLine, newestLine].join(lineSeparator) })
          > limitTokens,
      );
      assert.ok(roundTokens(context, lize, unlimited, { earlier, witnessed: oldestShort }) <= limitTokens);
      narrowContexts[suite.BrainModel] = limitTokens + DEFAULT_REPLY_RESERVE;
      await runRound(context);
      const request = context.calls.at(suite.Last);
      assert.equal(tagBody(request, settings.Tag.Earlier), suite.Summary.First);
      assert.equal(tagBody(request, settings.Tag.Witnessed), newestLine);
      const row = latestRow(context, lize.id);
      assert.equal(row.read_from_seq, played.lastSeq);
      assert.equal(row.read_to_seq, played.lastSeq);
      assert.equal(row.read_turns, suite.One);
    });
  });

  it(suite.Titles.StoryPeople, async () => {
    await withRunWorld({ handlers: [answerNone()] }, async (context) => {
      const { store, campaign, frost, lize, viola, collette, mirra, kira } = context;
      const people = suite.People;
      for (const about of [collette.name, people.NameOnly, people.Unknown]) {
        store.createCardEntry(campaign.id, lize.id, {
          kind: EntryKind.Relationship,
          about,
          text: suite.RelationText,
        });
      }
      const nightjar = store.createCharacter(campaign.id, {
        slug: people.NameOnlySlug,
        scribeSubjectId: people.NameOnlySubject,
        name: people.NameOnly,
        aliases: [],
        isPlayer: false,
        tier: CharacterTier.Recurring,
        card: people.NameOnlyCard,
        avatarToken: AvatarToken.Teal,
      });
      playTurns(context, { count: suite.FirstRoundTurns, witnessIds: [lize.id, viola.id, kira.id] });
      store.updateCharacter(campaign.id, kira.id, suite.ArchivePatch);
      const log = ScribeLogCore.create();
      const lizeSubject = addBookSubject(log, lize);
      const frostSubject = addBookSubject(log, frost);
      const stranger = { scribeSubjectId: null, name: people.Unknown, aliases: [] };
      const filed = [
        { person: frost, text: people.Facts.Speaker },
        { person: viola, text: people.Facts.Witness },
        { person: collette, text: people.Facts.Linked },
        { person: nightjar, text: people.Facts.NameOnly },
        { person: stranger, text: people.Facts.Unknown },
        { person: mirra, text: people.Facts.Uninvolved },
        { person: kira, text: people.Facts.Archived },
      ];
      for (const { person, text } of filed) {
        addBookFact(log, { subjectId: addBookSubject(log, person), category: suite.FactCategory, text });
      }
      addBookFact(log, {
        subjectId: lizeSubject,
        category: ScribeCategory.Settings.RelationCategory,
        text: people.Facts.SpeakerRelation,
        targetId: frostSubject,
      });
      saveBook(context, log);
      await runRound(context, { characterIds: [lize.id] });
      const request = userContent(context.calls[suite.First]);
      for (const text of [
        people.Facts.Speaker,
        people.Facts.Witness,
        people.Facts.Linked,
        people.Facts.NameOnly,
        people.Facts.Unknown,
        people.Facts.SpeakerRelation,
      ]) {
        assert.equal(request.includes(text), true);
      }
      for (const text of [people.Facts.Uninvolved, people.Facts.Archived]) {
        assert.equal(request.includes(text), false);
      }
    });
  });

  it(suite.Titles.WrapperGap, async () => {
    const contextLengths = {};
    await withRunWorld({ handlers: [], contextLengths }, async (context) => {
      const { lize } = context;
      const played = playTurns(context, { count: suite.FewNewTurns, witnessIds: [lize.id] });
      const newestLine = lineOfTurn(runTurnText(played.lastSeq));
      const unlimited = unlimitedBudget(context, suite.BrainModel);
      const turnTokens = unlimited.estimate(newestLine);
      const mandatoryTokens = roundTokens(context, lize, unlimited);
      const witnessedUsedTokens = roundTokens(context, lize, unlimited, {
        witnessed: BrainRoundService.Settings.MeasureText,
      });
      const wrappedTokens = roundTokens(context, lize, unlimited, { witnessed: newestLine });
      contextLengths[suite.BrainModel] = wrappedTokens - suite.Two + DEFAULT_REPLY_RESERVE;
      const budget = budgetFor(context, suite.BrainModel, contextLengths[suite.BrainModel]);
      assert.ok(mandatoryTokens + turnTokens <= budget.limitTokens);
      assert.ok(wrappedTokens - budget.limitTokens >= suite.Two);
      const outcome = await runRound(context);
      assert.equal(outcome.state, RoundState.Done);
      assert.equal(context.calls.length, suite.None);
      const row = latestRow(context, lize.id);
      assert.equal(row.state, RoundCharacterState.Failed);
      assert.equal(row.message, BrainRoundService.Settings.Messages.newestTurnTooBig({
        name: lize.name,
        seq: played.lastSeq,
        turnTokens,
        leftTokens: budget.limitTokens - witnessedUsedTokens,
        model: suite.BrainModel,
        contextLength: contextLengths[suite.BrainModel],
      }));
      assert.equal(context.store.getBrainReadSeq(lize.id), suite.None);
    });
  });

  it(suite.Titles.NoNegativeLeft, async () => {
    const contextLengths = {};
    await withRunWorld({ handlers: [], contextLengths }, async (context) => {
      const { lize } = context;
      const played = playTurns(context, { count: suite.FewNewTurns, witnessIds: [lize.id] });
      const newestLine = lineOfTurn(runTurnText(played.lastSeq));
      const unlimited = unlimitedBudget(context, suite.BrainModel);
      const turnTokens = unlimited.estimate(newestLine);
      const mandatoryTokens = roundTokens(context, lize, unlimited);
      const witnessedUsedTokens = roundTokens(context, lize, unlimited, {
        witnessed: BrainRoundService.Settings.MeasureText,
      });
      assert.ok(witnessedUsedTokens > mandatoryTokens);
      contextLengths[suite.BrainModel] = witnessedUsedTokens - suite.One + DEFAULT_REPLY_RESERVE;
      const budget = budgetFor(context, suite.BrainModel, contextLengths[suite.BrainModel]);
      assert.ok(budget.limitTokens >= mandatoryTokens);
      assert.ok(budget.limitTokens - witnessedUsedTokens < suite.None);
      const outcome = await runRound(context);
      assert.equal(outcome.state, RoundState.Done);
      assert.equal(context.calls.length, suite.None);
      const row = latestRow(context, lize.id);
      assert.equal(row.state, RoundCharacterState.Failed);
      assert.equal(row.message, BrainRoundService.Settings.Messages.newestTurnTooBig({
        name: lize.name,
        seq: played.lastSeq,
        turnTokens,
        leftTokens: suite.None,
        model: suite.BrainModel,
        contextLength: contextLengths[suite.BrainModel],
      }));
    });
  });

  it(suite.Titles.OverlapWhole, async () => {
    const { row, played, kept } = await rerunAfterStoppedSummaries(suite.WholeLimit);
    const keptEnd = kept.at(suite.Last).toSeq;
    assert.equal(row.state, RoundCharacterState.Done);
    assert.equal(row.skipped_turns, suite.None);
    assert.equal(row.read_turns, played.lastSeq - keptEnd);
    assert.equal(row.read_from_seq, keptEnd + suite.One);
    assert.equal(row.read_to_seq, played.lastSeq);
  });

  it(suite.Titles.OverlapSeveral, async () => {
    const { row, played, kept } = await rerunAfterStoppedSummaries(suite.SeveralLimit);
    const keptEnd = kept.at(suite.Last).toSeq;
    assert.equal(row.state, RoundCharacterState.Done);
    assert.equal(row.read_from_seq, keptEnd + suite.One);
    assert.equal(row.read_to_seq, played.lastSeq);
  });

  it(suite.Titles.SpendNotAttached, async () => {
    const handlers = [
      answerNone(),
      answerSummary(suite.Summary.First),
      answerSummary(suite.Summary.Second),
      { type: CLIENT_ERROR_ENTRY, status: suite.ProviderStatus, message: suite.ProviderMessage },
    ];
    await withRunWorld({ handlers }, async (context) => {
      const { lize } = context;
      playTurns(context, { count: suite.FirstRoundTurns, witnessIds: [lize.id] });
      await runRound(context);
      playTurns(context, { count: suite.SecondRoundTurns, witnessIds: [lize.id] });
      await runRound(context);
      const row = latestRow(context, lize.id);
      assert.equal(row.state, RoundCharacterState.Failed);
      assert.equal(row.message.includes(suite.ProviderMessage), true);
      assert.equal(row.spend_id, null);
      const summarySpends = readRaw(context, suite.Sql.SummarySpends, lize.id).map((summary) => summary.spend_id);
      assert.equal(summarySpends.length, suite.Two);
      assert.equal(summarySpends.includes(null), false);
      assert.equal(new Set(summarySpends).size, suite.Two);
      assert.deepEqual(
        readRaw(context, suite.Sql.SummaryStage, lize.id).map((stage) => stage.stage),
        [SpendStage.Scribe, SpendStage.Scribe],
      );
    });
  });

  it(suite.Titles.ChangedFailedPaid, async () => {
    const holder = { context: null };
    const handlers = [actingAnswer(archiveAction(holder, (context) => context.lize), suite.Answer.Hello)];
    await withRunWorld({ handlers }, async (context) => {
      holder.context = context;
      const { lize } = context;
      playTurns(context, { count: suite.FirstRoundTurns, witnessIds: [lize.id] });
      await runRound(context);
      const row = latestRow(context, lize.id);
      assert.equal(row.state, RoundCharacterState.Failed);
      assert.equal(row.message, SqliteStore.Settings.BrainMessages.noLongerMain(lize.name));
      const spendIds = readRaw(context, suite.Sql.SpendIds).map((spend) => spend.id);
      assert.deepEqual(spendIds, [row.spend_id]);
      assert.equal(readRaw(context, suite.Sql.StageOfSpend, row.spend_id)[suite.First].stage, SpendStage.Mind);
      const total = Number(readRaw(context, suite.Sql.TotalCost)[suite.First].total);
      assert.equal(context.store.getLastBrainRound(context.campaign.id).costUsd, total);
    });
  });

  it(suite.Titles.SliceWithEarlier, async () => {
    const open = await runFactsSecondRound(null);
    const limitTokens = open.sentTokens - suite.SliceCut;
    const tight = await runFactsSecondRound(limitTokens + DEFAULT_REPLY_RESERVE);
    assert.notEqual(tight.earlier, null);
    assert.equal(tight.earlier.includes(suite.Summary.LongOne), true);
    assert.equal(tight.earlier.includes(suite.Summary.LongTwo), true);
    assert.ok(tight.sentTokens <= limitTokens);
  });
});

const STATUS_SUITE = Object.freeze({
  Titles: Object.freeze({
    Counts: 'status counts covered characters, waiting work, a running round and the model slot',
    UnknownCampaign: 'status refuses an unknown campaign',
  }),
  UnknownId: 'missing-id',
  NotFoundStatus: 404,
  NotFoundMessage: 'Not found.',
  BlankModel: '',
  EntryText: 'Wants a quiet harbor.',
  CoveredCount: 2,
  PendingCount: 1,
  ReviewCount: 1,
  Sql: Object.freeze({ MarkReview: 'UPDATE card_entries SET needs_review = 1 WHERE character_id = ?' }),
});

describe('BrainRoundService status', () => {
  const suite = STATUS_SUITE;

  it(suite.Titles.Counts, async () => {
    await withRunWorld({}, async (context) => {
      const { lize, viola, mirra } = context;
      importSeenTurns(context, PLAN_SUITE.FewTurns, [lize.id, viola.id, mirra.id]);
      completeRound(context, [viola.id], [PLAN_SUITE.Proposal]);
      context.store.createCardEntry(context.campaign.id, lize.id, { kind: EntryKind.Want, text: suite.EntryText });
      writeRaw(context, suite.Sql.MarkReview, lize.id);

      const idle = context.service.status(context.campaign.id);
      assert.equal(idle.covered, suite.CoveredCount);
      assert.equal(idle.pending, suite.PendingCount);
      assert.equal(idle.needsReview, suite.ReviewCount);
      assert.equal(idle.running, false);
      assert.equal(idle.modelConfigured, true);
      assert.deepEqual(idle.lastRound, context.store.getLastBrainRound(context.campaign.id));
      assert.equal(Object.isFrozen(idle), true);

      const opened = context.store.createBrainRound(context.campaign.id, planRound(context, [lize.id]));
      const running = context.service.status(context.campaign.id);
      assert.equal(running.running, true);
      assert.deepEqual(running.lastRound, context.store.getLastBrainRound(context.campaign.id));
      context.store.endBrainRound(opened.round.id, RoundState.Done);
      const finished = context.service.status(context.campaign.id);
      assert.equal(finished.running, false);
      assert.deepEqual(finished.lastRound, context.store.getLastBrainRound(context.campaign.id));

      context.store.updateCampaign(context.campaign.id, {
        models: { [BrainRoundService.Settings.Slot.BrainRound]: suite.BlankModel },
      });
      assert.equal(context.service.status(context.campaign.id).modelConfigured, false);
    });
  });

  it(suite.Titles.UnknownCampaign, () => {
    const context = createRoundWorld({ models: {}, unservedSlots: [] });
    assert.throws(() => context.service.status(suite.UnknownId), (error) => {
      assert.equal(error.statusCode, suite.NotFoundStatus);
      assert.equal(error.message, suite.NotFoundMessage);
      return true;
    });
  });
});

describe('Changed turns from the turn engine', () => {
  const CHANGED_TURNS_SUITE = Object.freeze({
    None: 0,
    One: 1,
    First: 0,
    Second: 1,
    Flag: Object.freeze({ Yes: 1, No: 0 }),
    AdaSlug: 'ada',
    AdaName: 'Ada',
    LizeSlug: 'lize',
    FrostSlug: 'frost',
    UserLine: 'I look around the yard.',
    ReplyLine: 'The yard is quiet.',
    ReplyLineWithTrailingSpace: 'The yard is quiet. ',
    NoLongerFitsPattern: /^Viola's summary of turns 7 to 12 no longer fits the Scribe model: it needs about \d+ tokens, \d+ are available \(openai\/gpt-4\.1-mini, context \d+\)\.$/,
    EditedText: 'The yard is loud.',
    OtherEditedText: 'The yard went silent.',
    EditedSummaryTurn: 'The scout rewrote the ledger entry.',
    RegeneratedNarration: 'Steady firelight fills the room.',
    RegeneratedThoughts: 'Ready.',
    RegeneratedReply: '*Lize nods.*\nYes.',
    DirectorGoal: 'React',
    DirectorDirective: 'Keep it close.',
    RewriteLines: Object.freeze([
      'The caravan turned back at the ford.',
      'Frost counted the crates again.',
      'Lize watched the far bank.',
    ]),
    SimulatedFailure: 'Simulated report crash',
    LockedPattern: /database is locked/,
    Pairs: Object.freeze({ Early: 3, Late: 8, New: 2 }),
    CutPairTurn: 11,
    Sql: Object.freeze({
      BeginImmediate: 'BEGIN IMMEDIATE',
      Rollback: 'ROLLBACK',
      ResetStale: 'UPDATE brain_round_characters SET stale = 0 WHERE id = ?',
      CostOfSpend: 'SELECT cost_usd FROM spend_log WHERE id = ?',
    }),
    Cases: Object.freeze([
      Object.freeze({ change: editLastReply, regenerates: false, adaRead: 4 }),
      Object.freeze({ change: deleteLastPair, regenerates: false, adaRead: 2 }),
      Object.freeze({ change: regenerateLastReply, regenerates: true, adaRead: 3 }),
    ]),
  });

  const suite = CHANGED_TURNS_SUITE;

  /**
   * @returns {Array<object>}
   * @throws {Error}
   */
  function regenerationHandlers() {
    return [
      {
        text: buildTaggedDirectorPlan({
          presentSlugs: [suite.FrostSlug, suite.LizeSlug],
          pacing: Director.Settings.Pacing.FocusedOne,
          responders: [{ slug: suite.LizeSlug, beatGoal: suite.DirectorGoal }],
          narratorDirective: suite.DirectorDirective,
        }),
      },
      buildNarratorStreamEntry(suite.RegeneratedNarration),
      buildBrainStreamEntry({ thoughts: suite.RegeneratedThoughts, reply: suite.RegeneratedReply }),
    ];
  }

  /**
   * @param {ReturnType<typeof createRoundWorld>} context
   * @param {ReadonlyArray<object>} handlers
   * @returns {TurnEngine}
   * @throws {Error}
   */
  function buildChangedEngine(context, handlers) {
    const scripted = createScriptedClient([...handlers], { store: context.store });
    return new TurnEngine({
      store: context.store,
      client: scripted.client,
      scribeService: context.scribeService,
      modelCatalog: createContextCatalog(),
    });
  }

  /**
   * @param {ReturnType<typeof createRoundWorld>} context
   * @param {ReadonlyArray<{userWitnessIds: ReadonlyArray<string>, replyWitnessIds: ReadonlyArray<ReadonlyArray<string>>}>} pairs
   * @returns {Array<{id: string, seq: number, beats: Array<{id: string, witnessIds: string[]}>}>}
   * @throws {Error}
   */
  function importChangedPairs(context, pairs) {
    const sceneState = context.campaign.sceneState;
    const turns = pairs.flatMap(({ userWitnessIds, replyWitnessIds }) => [
      {
        role: TurnRole.User,
        mode: TurnMode.Normal,
        rawText: suite.UserLine,
        sceneNumber: RUN_SUITE.SceneNumber,
        witnessIds: userWitnessIds,
        sceneStateBefore: sceneState,
        sceneStateAfter: sceneState,
        beats: [{
          speakerType: SpeakerType.Player,
          characterId: context.frost.id,
          speakerName: context.frost.name,
          text: suite.UserLine,
          witnessIds: userWitnessIds,
        }],
      },
      {
        role: TurnRole.Assistant,
        mode: TurnMode.Normal,
        rawText: suite.ReplyLine,
        sceneNumber: RUN_SUITE.SceneNumber,
        witnessIds: [...new Set(replyWitnessIds.flat())],
        sceneStateBefore: sceneState,
        sceneStateAfter: sceneState,
        beats: replyWitnessIds.map((witnessIds) => ({
          speakerType: SpeakerType.Character,
          characterId: context.lize.id,
          speakerName: context.lize.name,
          text: suite.ReplyLine,
          witnessIds,
        })),
      },
    ]);
    return context.store.importTurns(context.campaign.id, turns)
      .map((imported) => context.store.getTurn(context.campaign.id, imported.id));
  }

  /**
   * @param {ReturnType<typeof createRoundWorld>} context
   * @param {ReadonlyArray<{id: string}>} characters
   * @param {{toSeq: number, readFromSeq: number, readToSeq: number}} range
   * @returns {void}
   * @throws {Error}
   */
  function finishChangedRound(context, characters, { toSeq, readFromSeq, readToSeq }) {
    const { store, campaign } = context;
    const opened = store.createBrainRound(campaign.id, {
      model: PLAN_SUITE.BrainModel,
      toSeq,
      characters: characters.map((character) => ({
        characterId: character.id,
        fromSeq: CHANGED_TURNS_SUITE.None,
        draft: false,
      })),
    });
    for (const row of opened.rows) {
      store.startBrainRoundCharacter(row.id);
      store.finishBrainRoundCharacter(row.id, {
        ...PLAN_SUITE.EmptyResult,
        proposals: [],
        readFromSeq,
        readToSeq,
        readTurns: readToSeq - readFromSeq + CHANGED_TURNS_SUITE.One,
      });
    }
    store.endBrainRound(opened.round.id, RoundState.Done);
  }

  /**
   * @param {TurnEngine} engine
   * @param {ReturnType<typeof createRoundWorld>} context
   * @returns {object}
   * @throws {Error}
   */
  function editLastReply(engine, context) {
    const { assistantTurn } = context.store.getLatestTurnPair(context.campaign.id);
    return engine.editTurn({
      campaignId: context.campaign.id,
      turnId: assistantTurn.id,
      text: CHANGED_TURNS_SUITE.EditedText,
    });
  }

  /**
   * @param {TurnEngine} engine
   * @param {ReturnType<typeof createRoundWorld>} context
   * @returns {object}
   * @throws {Error}
   */
  function deleteLastPair(engine, context) {
    return engine.deleteLastTurnPair({ campaignId: context.campaign.id });
  }

  /**
   * @param {TurnEngine} engine
   * @param {ReturnType<typeof createRoundWorld>} context
   * @returns {Promise<object>}
   * @throws {Error}
   */
  function regenerateLastReply(engine, context) {
    return engine.regenerateLastTurn({ campaignId: context.campaign.id });
  }

  /**
   * @param {ReturnType<typeof createRoundWorld>} context
   * @param {ReadonlyArray<{id: string}>} characters
   * @returns {{turns: Array<{id: string, seq: number, texts: string[]}>, book: object | null, rows: Array<object>}}
   * @throws {Error}
   */
  function readChangedState(context, characters) {
    return {
      turns: listEveryTurn(context).map((turn) => ({
        id: turn.id,
        seq: turn.seq,
        texts: turn.beats.map((beat) => beat.text),
      })),
      book: context.store.getScribeBook(context.campaign.id),
      rows: characters.map((character) => {
        const row = latestRow(context, character.id);
        return {
          stale: row.stale,
          readFromSeq: row.read_from_seq,
          readToSeq: row.read_to_seq,
          readSeq: context.store.getBrainReadSeq(character.id),
        };
      }),
    };
  }

  /**
   * @param {string} dbPath
   * @param {boolean} expectLocked
   * @returns {void}
   * @throws {Error}
   */
  function assertWriteLock(dbPath, expectLocked) {
    const probe = new DatabaseSync(dbPath);
    try {
      if (expectLocked) {
        assert.throws(() => probe.exec(suite.Sql.BeginImmediate), suite.LockedPattern);
        return;
      }
      probe.exec(suite.Sql.BeginImmediate);
      probe.exec(suite.Sql.Rollback);
    } finally {
      probe.close();
    }
  }

  /**
   * @param {ReturnType<typeof createRoundWorld>} context
   * @returns {Promise<{summary: object, behind: object}>}
   * @throws {Error}
   */
  async function playAndEditSummarisedTurn(context) {
    const { lize, store, campaign } = context;
    playTurns(context, { count: RUN_SUITE.FirstRoundTurns, witnessIds: [lize.id] });
    await runRound(context);
    playTurns(context, { count: RUN_SUITE.SecondRoundTurns, witnessIds: [lize.id] });
    await runRound(context);
    const [summary, behind] = store.loadBrainSummaries(lize.id);
    const edited = listEveryTurn(context).find((turn) => turn.seq === summary.fromSeq);
    buildChangedEngine(context, []).editTurn({
      campaignId: campaign.id,
      turnId: edited.id,
      text: CHANGED_TURNS_SUITE.EditedSummaryTurn,
    });
    return { summary, behind };
  }

  /**
   * @param {number} count
   * @param {ReadonlyArray<string>} witnessIds
   * @returns {Array<{userWitnessIds: ReadonlyArray<string>, replyWitnessIds: ReadonlyArray<ReadonlyArray<string>>}>}
   */
  function pairsWitnessedBy(count, witnessIds) {
    return Array.from({ length: count }, () => ({ userWitnessIds: witnessIds, replyWitnessIds: [witnessIds] }));
  }

  /**
   * @param {ReturnType<typeof createRoundWorld>} context
   * @param {number} seq
   * @param {string} text
   * @returns {object}
   * @throws {Error}
   */
  function editTurnAt(context, seq, text) {
    const turn = listEveryTurn(context).find((candidate) => candidate.seq === seq);
    return buildChangedEngine(context, []).editTurn({ campaignId: context.campaign.id, turnId: turn.id, text });
  }

  /**
   * @param {ReturnType<typeof createRoundWorld>} context
   * @param {number} lowestSeq
   * @returns {void}
   * @throws {Error}
   */
  function deleteDownTo(context, lowestSeq) {
    const engine = buildChangedEngine(context, []);
    while (newestSeq(context) >= lowestSeq) {
      deleteLastPair(engine, context);
    }
  }

  /**
   * @param {ReturnType<typeof createRoundWorld>} context
   * @returns {Promise<{summary: object}>}
   * @throws {Error}
   */
  async function summariseViola(context) {
    const { store, frost, viola } = context;
    const witnesses = [frost.id, viola.id];
    store.updateSettings({ brainRoundTurns: SqliteStore.Settings.BrainRoundTurnsMin });
    importChangedPairs(context, pairsWitnessedBy(CHANGED_TURNS_SUITE.Pairs.Early, witnesses));
    await runRound(context);
    importChangedPairs(context, pairsWitnessedBy(CHANGED_TURNS_SUITE.Pairs.Late, witnesses));
    await runRound(context);
    const [summary] = store.loadBrainSummaries(viola.id);
    return { summary };
  }

  /**
   * @param {ReturnType<typeof createRoundWorld>} context
   * @param {string} spendId
   * @returns {number}
   * @throws {Error}
   */
  function costOfSpend(context, spendId) {
    return Number(readRaw(context, CHANGED_TURNS_SUITE.Sql.CostOfSpend, spendId)[CHANGED_TURNS_SUITE.First].cost_usd);
  }

  /**
   * @returns {void}
   */
  function advanceClock() {
    const startedAt = Date.now();
    let now = startedAt;
    while (now <= startedAt) {
      now = Date.now();
    }
  }

  it('editTurn reports the edited box with its own witnesses', async () => {
    await withRunWorld({}, async (context) => {
      const { store, campaign, frost, lize, viola } = context;
      const [user, reply] = importChangedPairs(context, [{
        userWitnessIds: [frost.id, lize.id, viola.id],
        replyWitnessIds: [[frost.id, lize.id], [frost.id, viola.id]],
      }]);
      finishChangedRound(context, [lize, viola], { toSeq: reply.seq, readFromSeq: user.seq, readToSeq: reply.seq });
      const engine = buildChangedEngine(context, []);

      engine.editTurn({
        campaignId: campaign.id,
        turnId: reply.id,
        beatId: reply.beats[suite.Second].id,
        text: suite.EditedText,
      });
      assert.equal(latestRow(context, lize.id).stale, suite.Flag.No);
      assert.equal(latestRow(context, viola.id).stale, suite.Flag.Yes);

      engine.editTurn({
        campaignId: campaign.id,
        turnId: reply.id,
        beatId: reply.beats[suite.First].id,
        text: suite.EditedText,
      });
      assert.equal(latestRow(context, lize.id).stale, suite.Flag.Yes);
      assert.equal(store.getBrainReadSeq(lize.id), reply.seq);
      assert.equal(store.getBrainReadSeq(viola.id), reply.seq);
    });
  });

  it('deleteLastTurnPair reports both turns, a character who arrived in the reply included', async () => {
    await withRunWorld({}, async (context) => {
      const { store, campaign, frost, lize, viola, mirra } = context;
      const turns = importChangedPairs(context, [
        { userWitnessIds: [frost.id, lize.id], replyWitnessIds: [[frost.id, lize.id]] },
        { userWitnessIds: [frost.id, lize.id], replyWitnessIds: [[frost.id, lize.id, viola.id]] },
      ]);
      const [first, , third, fourth] = turns;
      finishChangedRound(context, [lize, viola, mirra], {
        toSeq: fourth.seq,
        readFromSeq: first.seq,
        readToSeq: fourth.seq,
      });

      buildChangedEngine(context, []).deleteLastTurnPair({ campaignId: campaign.id });

      assert.equal(latestRow(context, lize.id).stale, suite.Flag.Yes);
      assert.equal(latestRow(context, viola.id).stale, suite.Flag.Yes);
      assert.equal(latestRow(context, mirra.id).stale, suite.Flag.No);
      for (const character of [lize, viola, mirra]) {
        assert.equal(store.getBrainReadSeq(character.id), third.seq - suite.One);
        assert.equal(latestRow(context, character.id).read_to_seq, third.seq - suite.One);
        assert.equal(latestRow(context, character.id).read_from_seq, first.seq);
      }
    });
  });

  it('regenerate reports the old reply as removed', async () => {
    await withRunWorld({}, async (context) => {
      const { store, campaign, frost, lize, mirra } = context;
      const turns = importChangedPairs(context, [
        { userWitnessIds: [frost.id, lize.id], replyWitnessIds: [[frost.id, lize.id]] },
        { userWitnessIds: [frost.id, lize.id], replyWitnessIds: [[frost.id, lize.id]] },
      ]);
      const [first, , , oldReply] = turns;
      finishChangedRound(context, [lize, mirra], {
        toSeq: oldReply.seq,
        readFromSeq: first.seq,
        readToSeq: oldReply.seq,
      });

      const regenerated = await buildChangedEngine(context, regenerationHandlers())
        .regenerateLastTurn({ campaignId: campaign.id });

      assert.equal(regenerated.assistantTurn.seq, oldReply.seq);
      assert.notEqual(regenerated.assistantTurn.id, oldReply.id);
      assert.equal(latestRow(context, lize.id).stale, suite.Flag.Yes);
      assert.equal(latestRow(context, mirra.id).stale, suite.Flag.No);
      for (const character of [lize, mirra]) {
        assert.equal(store.getBrainReadSeq(character.id), oldReply.seq - suite.One);
        assert.equal(latestRow(context, character.id).read_to_seq, oldReply.seq - suite.One);
      }

      writeRaw(context, suite.Sql.ResetStale, latestRow(context, lize.id).id);
      const [newBeat] = regenerated.assistantTurn.beats;
      assert.equal(newBeat.witnessIds.includes(lize.id), true);
      buildChangedEngine(context, []).editTurn({
        campaignId: campaign.id,
        turnId: regenerated.assistantTurn.id,
        beatId: newBeat.id,
        text: suite.EditedText,
      });
      assert.equal(latestRow(context, lize.id).stale, suite.Flag.No);
      assert.equal(store.getBrainReadSeq(lize.id), oldReply.seq - suite.One);
    });
  });

  it('a campaign with no saved book still reports', async () => {
    await withRunWorld({}, async (context) => {
      const { store, campaign, frost, lize } = context;
      const [user, reply] = importChangedPairs(context, [
        { userWitnessIds: [frost.id, lize.id], replyWitnessIds: [[frost.id, lize.id]] },
      ]);
      finishChangedRound(context, [lize], { toSeq: reply.seq, readFromSeq: user.seq, readToSeq: reply.seq });

      assert.equal(store.getScribeBook(campaign.id), null);
      buildChangedEngine(context, []).editTurn({
        campaignId: campaign.id,
        turnId: reply.id,
        text: suite.EditedText,
      });

      assert.equal(store.getScribeBook(campaign.id), null);
      assert.equal(latestRow(context, lize.id).stale, suite.Flag.Yes);
    });
  });

  it('a failing report rolls the turn change back', async () => {
    await withRunWorld({}, async (context) => {
      const { store, campaign, frost, lize } = context;
      const turns = importChangedPairs(context, [
        { userWitnessIds: [frost.id, lize.id], replyWitnessIds: [[frost.id, lize.id]] },
        { userWitnessIds: [frost.id, lize.id], replyWitnessIds: [[frost.id, lize.id]] },
      ]);
      finishChangedRound(context, [lize], { toSeq: turns.length, readFromSeq: suite.One, readToSeq: turns.length });
      saveBook(context, ScribeLogCore.create());
      const stateBefore = readChangedState(context, [lize]);
      const original = store.reportChangedTurns;
      /**
       * @returns {never}
       * @throws {Error}
       */
      store.reportChangedTurns = () => {
        throw new Error(suite.SimulatedFailure);
      };
      try {
        const engine = buildChangedEngine(context, []);
        const regenerateEngine = buildChangedEngine(context, regenerationHandlers());
        for (const failingChange of [editLastReply, deleteLastPair]) {
          assert.throws(() => failingChange(engine, context), new RegExp(suite.SimulatedFailure));
          assert.deepEqual(readChangedState(context, [lize]), stateBefore);
        }
        await assert.rejects(() => regenerateLastReply(regenerateEngine, context), new RegExp(suite.SimulatedFailure));
        assert.deepEqual(readChangedState(context, [lize]), stateBefore);
      } finally {
        store.reportChangedTurns = original;
      }
      assert.equal(store.listTurns(campaign.id).total, turns.length);
    });
  });

  it('each path reports once inside its transaction', async () => {
    await withRunWorld({}, async (context) => {
      const { store, campaign, frost, lize, viola } = context;
      const turns = importChangedPairs(context, [
        { userWitnessIds: [frost.id, lize.id], replyWitnessIds: [[frost.id, lize.id], [frost.id, viola.id]] },
        { userWitnessIds: [frost.id, lize.id], replyWitnessIds: [[frost.id, lize.id], [frost.id, lize.id]] },
      ]);
      const [, firstReply, lastUser, lastReply] = turns;
      const original = store.reportChangedTurns.bind(store);
      const records = [];
      /**
       * @param {string} campaignId
       * @param {{turns: ReadonlyArray<{seq: number, witnessIds: string[]}>, removed: boolean}} change
       * @returns {{failedRows: number, markedEntries: number, staleSummaries: number}}
       * @throws {Error}
       */
      store.reportChangedTurns = (campaignId, change) => {
        assertWriteLock(context.dbPath, true);
        records.push({ campaignId, change });
        return original(campaignId, change);
      };
      try {
        assertWriteLock(context.dbPath, false);
        const engine = buildChangedEngine(context, []);

        engine.editTurn({
          campaignId: campaign.id,
          turnId: firstReply.id,
          beatId: firstReply.beats[suite.Second].id,
          text: suite.EditedText,
        });
        assert.deepEqual(records.splice(suite.None), [{
          campaignId: campaign.id,
          change: { turns: [{ seq: firstReply.seq, witnessIds: [frost.id, viola.id] }], removed: false },
        }]);

        const regenerated = await buildChangedEngine(context, regenerationHandlers())
          .regenerateLastTurn({ campaignId: campaign.id });
        assert.deepEqual(records.splice(suite.None), [{
          campaignId: campaign.id,
          change: { turns: [{ seq: lastReply.seq, witnessIds: [frost.id, lize.id] }], removed: true },
        }]);

        engine.deleteLastTurnPair({ campaignId: campaign.id });
        assert.equal(records.length, suite.One);
        const [{ change }] = records;
        assert.equal(change.removed, true);
        assert.deepEqual(change.turns.map((turn) => turn.seq), [lastUser.seq, regenerated.assistantTurn.seq]);
        assert.deepEqual(change.turns[suite.First].witnessIds, [frost.id, lize.id]);
        assert.deepEqual(
          change.turns[suite.Second].witnessIds,
          [...new Set(regenerated.assistantTurn.beats.flatMap((beat) => beat.witnessIds))],
        );
        assertWriteLock(context.dbPath, false);
      } finally {
        store.reportChangedTurns = original;
      }
    });
  });

  it('an edit, a delete and a regenerate while a round is open fail the witnesses and the round stores nothing more for them', async () => {
    for (const changeCase of suite.Cases) {
      const holder = { context: null, engine: null };
      /**
       * @returns {object | Promise<object>}
       * @throws {Error}
       */
      const change = () => changeCase.change(holder.engine, holder.context);
      const handlers = [answerNone(), actingAnswer(change, addTag(EntryKind.Want, RUN_SUITE.ProposalText))];
      await withRunWorld({ handlers }, async (context) => {
        holder.context = context;
        holder.engine = buildChangedEngine(context, changeCase.regenerates ? regenerationHandlers() : []);
        const { store, campaign, frost, lize } = context;
        const ada = store.createCharacter(campaign.id, {
          slug: suite.AdaSlug,
          name: suite.AdaName,
          tier: CharacterTier.Main,
          avatarToken: AvatarToken.Slate,
        });
        const everyone = [frost.id, ada.id, lize.id];
        importChangedPairs(context, [
          { userWitnessIds: everyone, replyWitnessIds: [everyone] },
          { userWitnessIds: everyone, replyWitnessIds: [everyone] },
        ]);
        const log = createEventLog();

        const outcome = await runRound(context, { characterIds: [ada.id, lize.id], emit: log.emit });

        const message = SqliteStore.Settings.BrainMessages.turnChangedDuringRound(lize.name);
        const lizeRow = latestRow(context, lize.id);
        assert.equal(outcome.state, RoundState.Done);
        assert.equal(lizeRow.state, RoundCharacterState.Failed);
        assert.equal(lizeRow.message, message);
        assert.equal(countProposals(context, lize.id), suite.None);
        assert.equal(store.getBrainReadSeq(lize.id), suite.None);
        assert.deepEqual(
          log.events.filter((event) => event.name === BrainRoundEvent.CharacterFailed).map((event) => event.payload),
          [{ characterId: lize.id, message }],
        );
        const adaRow = latestRow(context, ada.id);
        assert.equal(adaRow.state, RoundCharacterState.Done);
        assert.equal(adaRow.stale, suite.Flag.Yes);
        assert.equal(store.getBrainReadSeq(ada.id), changeCase.adaRead);
        assert.equal(adaRow.read_to_seq, changeCase.adaRead);
      });
    }
  });

  it('a summary made out of date by a real edit is rewritten in the next round', async () => {
    const rewriteText = RUN_SUITE.Summary;
    const handlers = [
      answerNone(),
      answerSummary(rewriteText.First),
      answerSummary(rewriteText.Second),
      answerNone(),
      answerSummary(suite.RewriteLines.join(BrainSummaryRequest.Settings.LineSeparator)),
      answerNone(),
    ];
    await withRunWorld({ handlers }, async (context) => {
      const { lize, store } = context;
      const { summary, behind } = await playAndEditSummarisedTurn(context);
      const staleAfterEdit = store.loadBrainSummaries(lize.id).map((stored) => stored.stale);
      const spendBefore = readRaw(context, RUN_SUITE.Sql.SummarySpend, summary.id)[suite.First].spend_id;
      const untouchedBefore = store.loadBrainSummaries(lize.id)[suite.Second];
      assert.deepEqual(staleAfterEdit, [true, false]);
      assert.equal(latestRow(context, lize.id).stale, suite.Flag.No);
      assert.equal(store.countBrainWaiting(context.campaign.id).needsReview, suite.None);

      playTurns(context, { count: RUN_SUITE.FewNewTurns, witnessIds: [lize.id] });
      const callsBefore = context.calls.length;
      const log = createEventLog();
      await runRound(context, { emit: log.emit });

      const roundCalls = context.calls.slice(callsBefore);
      assert.deepEqual(roundCalls.map((call) => call.payload.model), [RUN_SUITE.ScribeModel, RUN_SUITE.BrainModel]);
      assert.equal(userContent(roundCalls[suite.First]).includes(suite.EditedSummaryTurn), true);
      assert.equal(userContent(roundCalls[suite.First]).includes(runTurnText(summary.fromSeq)), false);
      const [rewritten, untouched] = store.loadBrainSummaries(lize.id);
      assert.equal(rewritten.id, summary.id);
      assert.equal(rewritten.fromSeq, summary.fromSeq);
      assert.equal(rewritten.toSeq, summary.toSeq);
      assert.equal(rewritten.stale, false);
      assert.equal(rewritten.text, suite.RewriteLines.join(BrainSummaryRequest.Settings.LineSeparator));
      assert.equal(rewritten.text.split(BrainSummaryRequest.Settings.LineSeparator).length, suite.RewriteLines.length);
      const spendAfter = readRaw(context, RUN_SUITE.Sql.SummarySpend, summary.id)[suite.First].spend_id;
      assert.notEqual(spendAfter, spendBefore);
      assert.equal(readRaw(context, RUN_SUITE.Sql.StageOfSpend, spendAfter)[suite.First].stage, SpendStage.Scribe);
      assert.deepEqual(untouched, untouchedBefore);
      assert.deepEqual(
        log.events.filter((event) => event.name === BrainRoundEvent.SummaryDone).map((event) => event.payload),
        [{ characterId: lize.id, written: suite.One }],
      );
      const settings = BrainRoundRequest.Settings;
      assert.equal(behind.fromSeq > summary.toSeq, true);
      assert.equal(
        userContent(roundCalls[suite.Second]).includes(settings.revisedPrefix(summary.fromSeq, summary.toSeq)),
        true,
      );
      assert.equal(userContent(roundCalls[suite.Second]).includes(suite.RewriteLines[suite.First]), true);
      assert.equal(latestRow(context, lize.id).state, RoundCharacterState.Done);
    });
  });

  it('an unusable rewrite fails her and keeps the old text', async () => {
    const handlers = [
      answerNone(),
      answerSummary(RUN_SUITE.Summary.First),
      answerSummary(RUN_SUITE.Summary.Second),
      answerNone(),
      { text: RUN_SUITE.Answer.EmptySummary },
    ];
    await withRunWorld({ handlers }, async (context) => {
      const { lize, store } = context;
      await playAndEditSummarisedTurn(context);
      const summariesBefore = store.loadBrainSummaries(lize.id);
      const readBefore = store.getBrainReadSeq(lize.id);
      playTurns(context, { count: RUN_SUITE.FewNewTurns, witnessIds: [lize.id] });
      const callsBefore = context.calls.length;

      await runRound(context);

      const row = latestRow(context, lize.id);
      assert.equal(row.state, RoundCharacterState.Failed);
      assert.equal(row.message, BrainRoundService.Settings.Messages.olderTurnsFailed(lize.name));
      assert.deepEqual(store.loadBrainSummaries(lize.id), summariesBefore);
      assert.equal(summariesBefore[suite.First].stale, true);
      assert.equal(store.getBrainReadSeq(lize.id), readBefore);
      assert.deepEqual(
        context.calls.slice(callsBefore).map((call) => call.payload.model),
        [RUN_SUITE.ScribeModel],
      );
    });
  });

  it("a rewrite's spend is not attached to a later failure", async () => {
    const handlers = [
      answerNone(),
      answerSummary(RUN_SUITE.Summary.First),
      answerSummary(RUN_SUITE.Summary.Second),
      answerNone(),
      answerSummary(RUN_SUITE.Summary.Rewritten),
      { type: CLIENT_ERROR_ENTRY, status: RUN_SUITE.ProviderStatus, message: RUN_SUITE.ProviderMessage },
    ];
    await withRunWorld({ handlers }, async (context) => {
      const { lize, store } = context;
      const { summary } = await playAndEditSummarisedTurn(context);
      playTurns(context, { count: RUN_SUITE.FewNewTurns, witnessIds: [lize.id] });

      await runRound(context);

      const row = latestRow(context, lize.id);
      assert.equal(row.state, RoundCharacterState.Failed);
      assert.equal(row.message.includes(RUN_SUITE.ProviderMessage), true);
      assert.equal(row.spend_id, null);
      const [rewritten] = store.loadBrainSummaries(lize.id);
      assert.equal(rewritten.id, summary.id);
      assert.equal(rewritten.text, RUN_SUITE.Summary.Rewritten);
      assert.equal(rewritten.stale, false);
      assert.notEqual(readRaw(context, RUN_SUITE.Sql.SummarySpend, summary.id)[suite.First].spend_id, null);
    });
  });

  it("an edit inside a queued character's summary fails her before her turn", async () => {
    const holder = { context: null, summary: null };
    const handlers = [
      answerNone(),
      answerSummary(RUN_SUITE.Summary.First),
      answerNone(),
      actingAnswer(
        () => editTurnAt(holder.context, holder.summary.fromSeq, suite.EditedSummaryTurn),
        answerNone().text,
      ),
      answerSummary(RUN_SUITE.Summary.Rewritten),
      answerNone(),
    ];
    await withRunWorld({ handlers }, async (context) => {
      holder.context = context;
      const { store, frost, lize, viola } = context;
      const { summary } = await summariseViola(context);
      holder.summary = summary;
      importChangedPairs(context, pairsWitnessedBy(suite.Pairs.New, [frost.id, lize.id, viola.id]));
      const callsBefore = context.calls.length;
      const log = createEventLog();

      const outcome = await runRound(context, { emit: log.emit });

      const message = SqliteStore.Settings.BrainMessages.turnChangedDuringRound(viola.name);
      assert.equal(outcome.state, RoundState.Done);
      assert.equal(context.calls.length - callsBefore, suite.One);
      assert.equal(latestRow(context, lize.id).state, RoundCharacterState.Done);
      const failedRow = latestRow(context, viola.id);
      assert.equal(failedRow.state, RoundCharacterState.Failed);
      assert.equal(failedRow.message, message);
      assert.deepEqual(
        log.events.filter((event) => event.name === BrainRoundEvent.CharacterFailed).map((event) => event.payload),
        [{ characterId: viola.id, message }],
      );
      const [stored] = store.loadBrainSummaries(viola.id);
      assert.equal(stored.text, RUN_SUITE.Summary.First);
      assert.equal(stored.stale, true);

      const nextCallsBefore = context.calls.length;
      await runRound(context);

      const roundCalls = context.calls.slice(nextCallsBefore);
      assert.deepEqual(roundCalls.map((call) => call.payload.model), [RUN_SUITE.ScribeModel, RUN_SUITE.BrainModel]);
      assert.equal(userContent(roundCalls[suite.First]).includes(suite.EditedSummaryTurn), true);
      const [rewritten] = store.loadBrainSummaries(viola.id);
      assert.equal(rewritten.text, RUN_SUITE.Summary.Rewritten);
      assert.equal(rewritten.stale, false);
      assert.equal(latestRow(context, viola.id).state, RoundCharacterState.Done);
    });
  });

  it('an edit during her rewrite fails her and keeps the summary out of date', async () => {
    const holder = { context: null, summary: null };
    const handlers = [
      answerNone(),
      answerSummary(RUN_SUITE.Summary.First),
      answerNone(),
      actingAnswer(
        () => editTurnAt(holder.context, holder.summary.fromSeq, suite.OtherEditedText),
        answerSummary(RUN_SUITE.Summary.Rewritten).text,
      ),
    ];
    await withRunWorld({ handlers }, async (context) => {
      holder.context = context;
      const { store, frost, viola } = context;
      const { summary } = await summariseViola(context);
      holder.summary = summary;
      editTurnAt(context, summary.fromSeq, suite.EditedSummaryTurn);
      importChangedPairs(context, pairsWitnessedBy(suite.Pairs.New, [frost.id, viola.id]));
      const callsBefore = context.calls.length;

      await runRound(context);

      const roundCalls = context.calls.slice(callsBefore);
      assert.deepEqual(roundCalls.map((call) => call.payload.model), [RUN_SUITE.ScribeModel]);
      const row = latestRow(context, viola.id);
      assert.equal(row.state, RoundCharacterState.Failed);
      assert.equal(row.message, SqliteStore.Settings.BrainMessages.turnChangedDuringRound(viola.name));
      const [stored] = store.loadBrainSummaries(viola.id);
      assert.equal(stored.text, summary.text);
      assert.equal(stored.stale, true);
      assert.notEqual(row.spend_id, null);
      assert.equal(readRaw(context, RUN_SUITE.Sql.StageOfSpend, row.spend_id)[suite.First].stage, SpendStage.Scribe);
      assert.equal(store.getLastBrainRound(context.campaign.id).costUsd, costOfSpend(context, row.spend_id));
    });
  });

  it('a delete during her rewrite fails her and keeps no removed turn', async () => {
    const holder = { context: null };
    const handlers = [
      answerNone(),
      answerSummary(RUN_SUITE.Summary.First),
      answerNone(),
      actingAnswer(
        () => deleteDownTo(holder.context, suite.CutPairTurn),
        answerSummary(RUN_SUITE.Summary.Rewritten).text,
      ),
      answerNone(),
    ];
    await withRunWorld({ handlers }, async (context) => {
      holder.context = context;
      const { store, viola } = context;
      const { summary } = await summariseViola(context);
      editTurnAt(context, summary.fromSeq, suite.EditedSummaryTurn);
      assert.equal(summary.fromSeq < suite.CutPairTurn && summary.toSeq >= suite.CutPairTurn, true);
      const coverage = store.loadBrainCoverage(context.campaign.id).find((item) => item.characterId === viola.id);
      assert.equal(coverage.newTurns, suite.None);
      assert.equal(coverage.staleSummaries, suite.One);
      const callsBefore = context.calls.length;

      await runRound(context, { characterIds: [viola.id] });

      const row = latestRow(context, viola.id);
      assert.equal(row.state, RoundCharacterState.Failed);
      assert.equal(row.message, SqliteStore.Settings.BrainMessages.turnChangedDuringRound(viola.name));
      assert.equal(newestSeq(context), suite.CutPairTurn - suite.One);
      const [stored] = store.loadBrainSummaries(viola.id);
      assert.equal(stored.fromSeq, summary.fromSeq);
      assert.equal(stored.toSeq, suite.CutPairTurn - suite.One);
      assert.equal(stored.stale, true);
      assert.equal(stored.text, summary.text);
      assert.notEqual(stored.text, RUN_SUITE.Summary.Rewritten);
      assert.equal(context.calls.length - callsBefore, suite.One);
    });
  });

  it('a delete that removes her summary during her rewrite ends her row', async () => {
    const holder = { context: null, summary: null };
    const handlers = [
      answerNone(),
      answerSummary(RUN_SUITE.Summary.First),
      answerNone(),
      actingAnswer(
        () => deleteDownTo(holder.context, holder.summary.fromSeq),
        answerSummary(RUN_SUITE.Summary.Rewritten).text,
      ),
      answerNone(),
    ];
    await withRunWorld({ handlers }, async (context) => {
      holder.context = context;
      const { store, viola } = context;
      const { summary } = await summariseViola(context);
      holder.summary = summary;
      editTurnAt(context, summary.fromSeq, suite.EditedSummaryTurn);
      const coverage = store.loadBrainCoverage(context.campaign.id).find((item) => item.characterId === viola.id);
      assert.equal(coverage.newTurns, suite.None);
      assert.equal(coverage.staleSummaries, suite.One);
      const log = createEventLog();
      const callsBefore = context.calls.length;

      await runRound(context, { characterIds: [viola.id], emit: log.emit });

      const message = SqliteStore.Settings.BrainMessages.turnChangedDuringRound(viola.name);
      const row = latestRow(context, viola.id);
      assert.equal(row.state, RoundCharacterState.Failed);
      assert.equal(row.message, message);
      assert.deepEqual(store.loadBrainSummaries(viola.id), []);
      assert.deepEqual(
        log.events.filter((event) => event.name === BrainRoundEvent.CharacterFailed).map((event) => event.payload),
        [{ characterId: viola.id, message }],
      );
      assert.notEqual(row.spend_id, null);
      assert.equal(store.getLastBrainRound(context.campaign.id).costUsd, costOfSpend(context, row.spend_id));
      assert.equal(context.calls.length - callsBefore, suite.One);
    });
  });

  it('a delete that removes her only out-of-date summary before her turn sends nothing for her', async () => {
    const holder = { context: null, summary: null };
    const handlers = [
      answerNone(),
      answerSummary(RUN_SUITE.Summary.First),
      answerNone(),
      actingAnswer(() => deleteDownTo(holder.context, holder.summary.fromSeq), answerNone().text),
      answerNone(),
    ];
    await withRunWorld({ handlers }, async (context) => {
      holder.context = context;
      const { store, frost, lize, viola } = context;
      const { summary } = await summariseViola(context);
      holder.summary = summary;
      editTurnAt(context, summary.fromSeq, suite.EditedSummaryTurn);
      importChangedPairs(context, pairsWitnessedBy(suite.Pairs.New, [frost.id, lize.id]));
      const coverage = store.loadBrainCoverage(context.campaign.id).find((item) => item.characterId === viola.id);
      assert.equal(coverage.newTurns, suite.None);
      assert.equal(coverage.staleSummaries, suite.One);
      const callsBefore = context.calls.length;

      const outcome = await runRound(context, { characterIds: [lize.id, viola.id] });

      assert.equal(outcome.state, RoundState.Done);
      assert.equal(context.calls.length - callsBefore, suite.One);
      const row = latestRow(context, viola.id);
      assert.equal(row.state, RoundCharacterState.Failed);
      assert.equal(row.message, SqliteStore.Settings.BrainMessages.turnChangedDuringRound(viola.name));
      assert.deepEqual(store.loadBrainSummaries(viola.id), []);
    });
  });

  it('a mind call in flight when the report fails her still counts', async () => {
    const holder = { context: null };
    const handlers = [
      actingAnswer(
        () => editTurnAt(holder.context, suite.One, suite.EditedText),
        addTag(EntryKind.Want, RUN_SUITE.ProposalText),
      ),
    ];
    await withRunWorld({ handlers }, async (context) => {
      holder.context = context;
      const { frost, lize } = context;
      importChangedPairs(context, pairsWitnessedBy(suite.Pairs.New, [frost.id, lize.id]));

      await runRound(context);

      const row = latestRow(context, lize.id);
      assert.equal(row.state, RoundCharacterState.Failed);
      assert.equal(row.message, SqliteStore.Settings.BrainMessages.turnChangedDuringRound(lize.name));
      assert.notEqual(row.spend_id, null);
      assert.equal(readRaw(context, RUN_SUITE.Sql.StageOfSpend, row.spend_id)[suite.First].stage, SpendStage.Mind);
      assert.equal(context.store.getLastBrainRound(context.campaign.id).costUsd, costOfSpend(context, row.spend_id));
      assert.equal(countProposals(context, lize.id), suite.None);
    });
  });

  it('an unchanged edit reports nothing', async () => {
    await withRunWorld({}, async (context) => {
      const { store, campaign, frost, lize, viola } = context;
      const everyone = [frost.id, lize.id, viola.id];
      const [user, reply] = importChangedPairs(context, pairsWitnessedBy(suite.One, everyone));
      const opened = store.createBrainRound(campaign.id, {
        model: PLAN_SUITE.BrainModel,
        toSeq: reply.seq,
        characters: [{ characterId: lize.id, fromSeq: suite.None, draft: false }],
      });
      const [lizeRow] = opened.rows;
      store.startBrainRoundCharacter(lizeRow.id);
      store.finishBrainRoundCharacter(lizeRow.id, {
        ...PLAN_SUITE.EmptyResult,
        proposals: [PLAN_SUITE.Proposal],
        readFromSeq: user.seq,
        readToSeq: reply.seq,
        readTurns: reply.seq - user.seq + suite.One,
      });
      store.endBrainRound(opened.round.id, RoundState.Done);
      for (const pending of store.listPendingBrainProposals(campaign.id, { limit: RUN_SUITE.ListLimit }).items) {
        store.acceptBrainProposal(campaign.id, pending.id);
      }
      const openRound = store.createBrainRound(campaign.id, {
        model: PLAN_SUITE.BrainModel,
        toSeq: reply.seq,
        characters: [{ characterId: viola.id, fromSeq: suite.None, draft: false }],
      });
      const [violaRow] = openRound.rows;
      store.startBrainRoundCharacter(violaRow.id);
      const original = store.reportChangedTurns.bind(store);
      let reportCount = suite.None;
      /**
       * @param {string} campaignId
       * @param {{turns: ReadonlyArray<{seq: number, witnessIds: string[]}>, removed: boolean}} change
       * @returns {{failedRows: number, markedEntries: number, staleSummaries: number}}
       * @throws {Error}
       */
      store.reportChangedTurns = (campaignId, change) => {
        reportCount += suite.One;
        return original(campaignId, change);
      };
      try {
        const engine = buildChangedEngine(context, []);
        assert.equal(store.countBrainWaiting(campaign.id).needsReview, suite.None);

        engine.editTurn({ campaignId: campaign.id, turnId: reply.id, text: suite.ReplyLine });

        assert.equal(reportCount, suite.None);
        assert.equal(latestRow(context, lize.id).stale, suite.Flag.No);
        assert.equal(store.countBrainWaiting(campaign.id).needsReview, suite.None);
        assert.equal(latestRow(context, viola.id).state, RoundCharacterState.Running);

        engine.editTurn({ campaignId: campaign.id, turnId: reply.id, text: suite.ReplyLineWithTrailingSpace });

        assert.equal(reportCount, suite.One);
        assert.equal(latestRow(context, lize.id).stale, suite.Flag.Yes);
        assert.equal(store.countBrainWaiting(campaign.id).needsReview, suite.One);
        assert.equal(latestRow(context, viola.id).state, RoundCharacterState.Failed);
      } finally {
        store.reportChangedTurns = original;
      }
    });
  });

  it("delete and regenerate report every beat's witnesses", async () => {
    for (const changeCase of suite.Cases.filter((candidate) => candidate.change !== editLastReply)) {
      await withRunWorld({}, async (context) => {
        const { frost, lize, viola, mirra } = context;
        const [user, reply] = importChangedPairs(context, [{
          userWitnessIds: [frost.id],
          replyWitnessIds: [[frost.id, lize.id], [frost.id, viola.id]],
        }]);
        finishChangedRound(context, [lize, viola, mirra], {
          toSeq: reply.seq,
          readFromSeq: user.seq,
          readToSeq: reply.seq,
        });
        const engine = buildChangedEngine(context, changeCase.regenerates ? regenerationHandlers() : []);

        await changeCase.change(engine, context);

        assert.equal(latestRow(context, lize.id).stale, suite.Flag.Yes);
        assert.equal(latestRow(context, viola.id).stale, suite.Flag.Yes);
        assert.equal(latestRow(context, mirra.id).stale, suite.Flag.No);
      });
    }
  });

  it('a rewritten summary is sent as revised until a round of hers finishes', async () => {
    const handlers = [
      answerNone(),
      answerSummary(RUN_SUITE.Summary.First),
      answerSummary(RUN_SUITE.Summary.Second),
      answerNone(),
      answerSummary(RUN_SUITE.Summary.Rewritten),
      { type: CLIENT_ERROR_ENTRY, status: RUN_SUITE.ProviderStatus, message: RUN_SUITE.ProviderMessage },
      answerNone(),
      answerNone(),
    ];
    await withRunWorld({ handlers }, async (context) => {
      const { lize } = context;
      const { summary, behind } = await playAndEditSummarisedTurn(context);
      const settings = BrainRoundRequest.Settings;
      const revisedPrefix = settings.revisedPrefix(summary.fromSeq, summary.toSeq);
      const behindPrefix = settings.revisedPrefix(behind.fromSeq, behind.toSeq);
      playTurns(context, { count: RUN_SUITE.FewNewTurns, witnessIds: [lize.id] });
      advanceClock();

      await runRound(context);

      assert.equal(latestRow(context, lize.id).state, RoundCharacterState.Failed);
      const secondStart = context.calls.length;
      await runRound(context);
      const [secondCall] = context.calls.slice(secondStart);
      assert.equal(latestRow(context, lize.id).state, RoundCharacterState.Done);
      assert.equal(userContent(secondCall).includes(revisedPrefix), true);
      assert.equal(userContent(secondCall).includes(behindPrefix), false);

      playTurns(context, { count: RUN_SUITE.FewNewTurns, witnessIds: [lize.id] });
      const thirdStart = context.calls.length;
      await runRound(context);
      const [thirdCall] = context.calls.slice(thirdStart);
      assert.equal(latestRow(context, lize.id).state, RoundCharacterState.Done);
      assert.equal(userContent(thirdCall).includes(revisedPrefix), false);
      assert.equal(userContent(thirdCall).includes(behindPrefix), false);
    });
  });

  it('a summary that no longer fits names its range', async () => {
    const contextLengths = {};
    const handlers = [answerNone(), answerSummary(RUN_SUITE.Summary.First), answerNone()];
    await withRunWorld({ handlers, contextLengths }, async (context) => {
      const { frost, viola } = context;
      const { summary } = await summariseViola(context);
      editTurnAt(context, summary.fromSeq, suite.EditedSummaryTurn);
      importChangedPairs(context, pairsWitnessedBy(suite.Pairs.New, [frost.id, viola.id]));
      const lineSettings = HistoryWindow.Settings;
      const turnsText = listEveryTurn(context)
        .filter((turn) => turn.seq >= summary.fromSeq && turn.seq <= summary.toSeq)
        .toSorted((left, right) => left.seq - right.seq)
        .flatMap((turn) => turn.beats.map((beat) => `${beat.speakerName}${lineSettings.SpeakerSeparator}${beat.text}`))
        .join(lineSettings.LineSeparator);
      const rangeMessages = BrainSummaryRequest.buildMessages({ name: viola.name, turnsText });
      const neededTokens = tokensOfMessages(unlimitedBudget(context, RUN_SUITE.ScribeModel), rangeMessages);
      const contextLength = neededTokens + DEFAULT_REPLY_RESERVE - suite.One;
      contextLengths[RUN_SUITE.ScribeModel] = contextLength;
      const scribeBudget = budgetFor(context, RUN_SUITE.ScribeModel, contextLength);
      const callsBefore = context.calls.length;

      await runRound(context);

      const row = latestRow(context, viola.id);
      assert.equal(row.state, RoundCharacterState.Failed);
      assert.equal(row.message, BrainRoundService.Settings.Messages.summaryNoLongerFits({
        name: viola.name,
        firstSeq: summary.fromSeq,
        lastSeq: summary.toSeq,
        neededTokens,
        availableTokens: scribeBudget.limitTokens,
        model: RUN_SUITE.ScribeModel,
        contextLength,
      }));
      assert.match(row.message, suite.NoLongerFitsPattern);
      assert.equal(context.calls.length, callsBefore);
    });
  });

  it('a rewritten summary that ends at her read point is sent as revised', async () => {
    const handlers = [
      answerNone(),
      answerSummary(RUN_SUITE.Summary.First),
      answerNone(),
      answerSummary(RUN_SUITE.Summary.Rewritten),
      answerNone(),
    ];
    await withRunWorld({ handlers }, async (context) => {
      const { store, viola } = context;
      const { summary } = await summariseViola(context);
      deleteDownTo(context, suite.CutPairTurn);
      const lastKeptSeq = suite.CutPairTurn - suite.One;
      assert.equal(store.getBrainReadSeq(viola.id), lastKeptSeq);
      const stored = store.loadBrainSummaries(viola.id);
      assert.equal(stored.length, suite.One);
      assert.equal(stored[suite.First].fromSeq, summary.fromSeq);
      assert.equal(stored[suite.First].toSeq, lastKeptSeq);
      assert.equal(stored[suite.First].stale, true);
      advanceClock();
      const callsBefore = context.calls.length;

      await runRound(context, { characterIds: [viola.id] });

      const roundCalls = context.calls.slice(callsBefore);
      assert.deepEqual(roundCalls.map((call) => call.payload.model), [RUN_SUITE.ScribeModel, RUN_SUITE.BrainModel]);
      const brainContent = userContent(roundCalls[suite.Second]);
      assert.equal(brainContent.includes(BrainRoundRequest.Settings.revisedPrefix(summary.fromSeq, lastKeptSeq)), true);
      assert.equal(brainContent.includes(RUN_SUITE.Summary.Rewritten), true);
      assert.equal(latestRow(context, viola.id).state, RoundCharacterState.Done);
    });
  });
});

describe('PlayerBeatKind and PlayerMessageReader', () => {
  const READER_SUITE = Object.freeze({
    LineSeparator: '\n',
    TabSpacePrefix: '  \t',
    FrostId: 'char-frost',
    FrostName: 'Frost',
    FrostAlias: 'Wolf',
    ViolaId: 'char-viola',
    ViolaName: 'Viola',
    ViolaAlias: 'Vee',
    LizeId: 'char-lize',
    LizeName: 'Lize',
    LizeAlias: 'Ice',
    ArchivedId: 'char-ghost',
    ArchivedName: 'Ghost',
    ArchivedAlias: 'Shade',
    LowerLyraId: 'char-lyra-lower',
    LowerLyraName: 'lyra',
    UpperLyraId: 'char-lyra-upper',
    UpperLyraName: 'Lyra',
    SharedAlias: 'Shadow',
    NarratorSpeaker: 'Narrator',
    NarratorMixedCase: 'NaRrAtOr',
    WalkOnSword: 'Bad Guy With Big Sword',
    WalkOnFoo: 'Foo',
    InvalidValue: 'unknown_kind',
    UnknownKindPattern: /Unknown PlayerBeatKind/,
    SpecBeatOne: '*They fought for hours, with no one gaining the upper hand*',
    SpecBeatTwo: "Damn, I thought you'd give up by now, bro... *panting*",
    SpecBeatThree: 'Heh, you wish, you dolt! *swinging*',
    SpecBeatFour: '*The sun is setting slowly*',
    SpecBeatFive: '*she wiped the sweat from her brow, looking at the horizon* Where are you, Frost...?',
    PlainOpening: 'I raise my shield.',
    InlineAtLine: 'Tell @Viola: wait outside.',
    NoColonAtLine: 'Wave to @Lize across the yard.',
    PlainNarratorPrefix: 'Narrator: I still say this out loud.',
    LiteralNarrationTag: '<narration>Rain falls outside.</narration>',
    MultiColonBody: 'bar: baz',
    ContinuedLineOne: 'First line under marker.',
    ContinuedLineTwo: 'Second line continues beat.',
    RemoteLine: 'Listening from the ridge.',
    AliasLine: 'Behind the pillars.',
    BlankOnlyText: '   \n\t  ',
    EmptyBeatMarkers: '@:\n@Frost:   \n@Narrator: ',
    ExactWinsLine: 'Exact wins.',
    ArchivedWalkOnLine: 'Still a walk-on.',
    AmbiguousQuestion: 'Who speaks?',
    ValidSampleLine: 'ok',
    InvalidTextNumber: 42,
    PreviewKeys: Object.freeze(['kind', 'speakerName', 'characterId', 'text']),
    KindLabels: Object.freeze([
      Object.freeze(['player', 'Player']),
      Object.freeze(['narration', 'Narration']),
      Object.freeze(['character', 'Character']),
      Object.freeze(['walkOn', 'Walk-on']),
      Object.freeze(['absent', 'Absent']),
    ]),
  });

  it('freezes PlayerBeatKind, labels all five kinds, and rejects unknown values', () => {
    assert.equal(Object.isFrozen(PlayerBeatKind), true);
    assert.equal(Object.isFrozen(PlayerBeatKind.AllValues), true);
    assert.deepEqual(
      PlayerBeatKind.AllValues,
      READER_SUITE.KindLabels.map((pair) => pair[0]),
    );
    for (const [kindValue, kindLabel] of READER_SUITE.KindLabels) {
      assert.equal(PlayerBeatKind.label(kindValue), kindLabel);
    }
    assert.throws(
      () => PlayerBeatKind.label(READER_SUITE.InvalidValue),
      (error) => error instanceof RangeError && READER_SUITE.UnknownKindPattern.test(error.message),
    );
  });

  it('parses the spec five-line example in exact order with frozen beats and away detection', () => {
    const frost = {
      id: READER_SUITE.FrostId,
      name: READER_SUITE.FrostName,
      aliases: [READER_SUITE.FrostAlias],
    };
    const viola = {
      id: READER_SUITE.ViolaId,
      name: READER_SUITE.ViolaName,
      aliases: [READER_SUITE.ViolaAlias],
    };
    const lize = {
      id: READER_SUITE.LizeId,
      name: READER_SUITE.LizeName,
      aliases: [READER_SUITE.LizeAlias],
    };
    const text = [
      `@: ${READER_SUITE.SpecBeatOne}`,
      `@${READER_SUITE.FrostName}: ${READER_SUITE.SpecBeatTwo}`,
      `@${READER_SUITE.WalkOnSword}: ${READER_SUITE.SpecBeatThree}`,
      `@${READER_SUITE.NarratorSpeaker}: ${READER_SUITE.SpecBeatFour}`,
      `@${READER_SUITE.ViolaName}: ${READER_SUITE.SpecBeatFive}`,
    ].join(READER_SUITE.LineSeparator);

    const parsed = PlayerMessageReader.read({
      text,
      player: frost,
      cast: [frost, lize, viola],
      presentIds: [frost.id, lize.id],
      remoteIds: [],
      mode: TurnMode.Normal,
    });

    assert.equal(Object.isFrozen(parsed), true);
    assert.equal(Object.isFrozen(parsed.beats), true);
    assert.equal(parsed.mode, TurnMode.Normal);
    assert.equal(parsed.beats.length, 5);
    for (const beat of parsed.beats) {
      assert.equal(Object.isFrozen(beat), true);
      assert.equal(beat.explicit, true);
    }

    assert.deepEqual(
      parsed.beats.map((beat) => ({
        kind: beat.kind,
        speakerType: beat.speakerType,
        characterId: beat.characterId,
        speakerName: beat.speakerName,
        text: beat.text,
      })),
      [
        {
          kind: PlayerBeatKind.Narration,
          speakerType: SpeakerType.Narrator,
          characterId: null,
          speakerName: READER_SUITE.NarratorSpeaker,
          text: READER_SUITE.SpecBeatOne,
        },
        {
          kind: PlayerBeatKind.Player,
          speakerType: SpeakerType.Player,
          characterId: READER_SUITE.FrostId,
          speakerName: READER_SUITE.FrostName,
          text: READER_SUITE.SpecBeatTwo,
        },
        {
          kind: PlayerBeatKind.WalkOn,
          speakerType: SpeakerType.Character,
          characterId: null,
          speakerName: READER_SUITE.WalkOnSword,
          text: READER_SUITE.SpecBeatThree,
        },
        {
          kind: PlayerBeatKind.Narration,
          speakerType: SpeakerType.Narrator,
          characterId: null,
          speakerName: READER_SUITE.NarratorSpeaker,
          text: READER_SUITE.SpecBeatFour,
        },
        {
          kind: PlayerBeatKind.Absent,
          speakerType: SpeakerType.Character,
          characterId: READER_SUITE.ViolaId,
          speakerName: READER_SUITE.ViolaName,
          text: READER_SUITE.SpecBeatFive,
        },
      ],
    );

    const preview = PlayerMessageReader.formatPreview(parsed);
    assert.equal(Object.isFrozen(preview), true);
    assert.equal(Object.isFrozen(preview.beats), true);
    assert.equal(preview.mode, TurnMode.Normal);
    assert.equal(preview.beats.length, 5);
    assert.deepEqual(Object.keys(preview.beats[0]), READER_SUITE.PreviewKeys);
    assert.equal(Object.isFrozen(preview.beats[0]), true);
  });

  it('handles unmarked text, leading whitespace, inline/colonless @, first-colon split, continuations, and plain Narrator/tags', () => {
    const frost = {
      id: READER_SUITE.FrostId,
      name: READER_SUITE.FrostName,
      aliases: [],
    };
    const lize = {
      id: READER_SUITE.LizeId,
      name: READER_SUITE.LizeName,
      aliases: [READER_SUITE.LizeAlias],
    };
    const text = [
      READER_SUITE.PlainOpening,
      READER_SUITE.PlainNarratorPrefix,
      READER_SUITE.LiteralNarrationTag,
      READER_SUITE.InlineAtLine,
      READER_SUITE.NoColonAtLine,
      `${READER_SUITE.TabSpacePrefix}@${READER_SUITE.NarratorMixedCase}: ${READER_SUITE.ContinuedLineOne}`,
      READER_SUITE.ContinuedLineTwo,
      `@${READER_SUITE.WalkOnFoo}: ${READER_SUITE.MultiColonBody}`,
      `@${READER_SUITE.LizeAlias.toLowerCase()}: ${READER_SUITE.RemoteLine}`,
    ].join(READER_SUITE.LineSeparator);

    const parsed = PlayerMessageReader.read({
      text,
      player: frost,
      cast: [lize],
      presentIds: [frost.id],
      remoteIds: [lize.id],
    });

    assert.equal(parsed.mode, TurnMode.Normal);
    assert.equal(parsed.beats.length, 4);

    assert.equal(parsed.beats[0].kind, PlayerBeatKind.Player);
    assert.equal(parsed.beats[0].speakerType, SpeakerType.Player);
    assert.equal(parsed.beats[0].characterId, READER_SUITE.FrostId);
    assert.equal(parsed.beats[0].explicit, false);
    assert.equal(
      parsed.beats[0].text,
      [
        READER_SUITE.PlainOpening,
        READER_SUITE.PlainNarratorPrefix,
        READER_SUITE.LiteralNarrationTag,
        READER_SUITE.InlineAtLine,
        READER_SUITE.NoColonAtLine,
      ].join(READER_SUITE.LineSeparator),
    );

    assert.equal(parsed.beats[1].kind, PlayerBeatKind.Narration);
    assert.equal(parsed.beats[1].explicit, true);
    assert.equal(
      parsed.beats[1].text,
      [READER_SUITE.ContinuedLineOne, READER_SUITE.ContinuedLineTwo].join(READER_SUITE.LineSeparator),
    );

    assert.equal(parsed.beats[2].kind, PlayerBeatKind.WalkOn);
    assert.equal(parsed.beats[2].speakerName, READER_SUITE.WalkOnFoo);
    assert.equal(parsed.beats[2].text, READER_SUITE.MultiColonBody);

    assert.equal(parsed.beats[3].kind, PlayerBeatKind.Character);
    assert.equal(parsed.beats[3].characterId, READER_SUITE.LizeId);
    assert.equal(parsed.beats[3].speakerName, READER_SUITE.LizeName);
    assert.equal(parsed.beats[3].text, READER_SUITE.RemoteLine);
  });

  it('enforces tier precedence, skips archived cast and duplicate player, and rejects ambiguous speakers', () => {
    const frost = {
      id: READER_SUITE.FrostId,
      name: READER_SUITE.FrostName,
      aliases: [READER_SUITE.FrostAlias],
    };
    const exactOverCase = PlayerMessageReader.read({
      text: `@${READER_SUITE.LowerLyraName}: ${READER_SUITE.ExactWinsLine}`,
      player: frost,
      cast: [
        { id: READER_SUITE.LowerLyraId, name: READER_SUITE.LowerLyraName, aliases: [] },
        { id: READER_SUITE.UpperLyraId, name: READER_SUITE.UpperLyraName, aliases: [] },
      ],
      presentIds: [frost.id, READER_SUITE.LowerLyraId, READER_SUITE.UpperLyraId],
    });
    assert.equal(exactOverCase.beats[0].kind, PlayerBeatKind.Character);
    assert.equal(exactOverCase.beats[0].characterId, READER_SUITE.LowerLyraId);

    const archivedExcluded = PlayerMessageReader.read({
      text: `@${READER_SUITE.ArchivedName}: ${READER_SUITE.ArchivedWalkOnLine}`,
      player: frost,
      cast: [
        frost,
        { id: READER_SUITE.ArchivedId, name: READER_SUITE.ArchivedName, aliases: [READER_SUITE.ArchivedAlias], archived: true },
      ],
      presentIds: [frost.id, READER_SUITE.ArchivedId],
    });
    assert.equal(archivedExcluded.beats[0].kind, PlayerBeatKind.WalkOn);
    assert.equal(archivedExcluded.beats[0].characterId, null);
    assert.equal(archivedExcluded.beats[0].speakerName, READER_SUITE.ArchivedName);

    const selfInCast = PlayerMessageReader.read({
      text: `@${READER_SUITE.FrostName}: ${READER_SUITE.PlainOpening}`,
      player: frost,
      cast: [frost],
      presentIds: [frost.id],
    });
    assert.equal(selfInCast.beats[0].kind, PlayerBeatKind.Player);
    assert.equal(selfInCast.beats[0].characterId, READER_SUITE.FrostId);

    assert.throws(
      () => PlayerMessageReader.read({
        text: `@${READER_SUITE.SharedAlias}: ${READER_SUITE.AmbiguousQuestion}`,
        player: { id: READER_SUITE.FrostId, name: READER_SUITE.FrostName, aliases: [READER_SUITE.SharedAlias] },
        cast: [
          { id: READER_SUITE.ViolaId, name: READER_SUITE.ViolaName, aliases: [READER_SUITE.SharedAlias] },
        ],
      }),
      (error) => (
        error instanceof RangeError &&
        error.message.includes(READER_SUITE.FrostName) &&
        error.message.includes(READER_SUITE.ViolaName)
      ),
    );
  });

  it('drops empty beats, refuses all-empty input, handles null player, and derives mode cleanly', () => {
    const droppedEmpty = PlayerMessageReader.read({
      text: `@:\n@${READER_SUITE.FrostName}: ${READER_SUITE.PlainOpening}`,
      player: { id: READER_SUITE.FrostId, name: READER_SUITE.FrostName },
    });
    assert.equal(droppedEmpty.beats.length, 1);
    assert.equal(droppedEmpty.beats[0].kind, PlayerBeatKind.Player);
    assert.equal(droppedEmpty.mode, TurnMode.Normal);

    const allNarration = PlayerMessageReader.read({
      text: `@: ${READER_SUITE.SpecBeatOne}\n@${READER_SUITE.NarratorSpeaker}: ${READER_SUITE.SpecBeatFour}`,
      player: { id: READER_SUITE.FrostId, name: READER_SUITE.FrostName },
      mode: TurnMode.Normal,
    });
    assert.equal(allNarration.mode, TurnMode.Narrator);

    const encounterAllNarration = PlayerMessageReader.read({
      text: `@: ${READER_SUITE.SpecBeatOne}`,
      player: { id: READER_SUITE.FrostId, name: READER_SUITE.FrostName },
      mode: TurnMode.Encounter,
    });
    assert.equal(encounterAllNarration.mode, TurnMode.Encounter);

    const noPlayerMixed = PlayerMessageReader.read({
      text: [
        READER_SUITE.SpecBeatOne,
        `@${READER_SUITE.ViolaName}: ${READER_SUITE.AliasLine}`,
        `@${READER_SUITE.WalkOnFoo}: ${READER_SUITE.MultiColonBody}`,
      ].join(READER_SUITE.LineSeparator),
      player: null,
      cast: [{ id: READER_SUITE.ViolaId, name: READER_SUITE.ViolaName }],
      presentIds: [READER_SUITE.ViolaId],
    });
    assert.equal(noPlayerMixed.mode, TurnMode.Normal);
    assert.equal(noPlayerMixed.beats[0].kind, PlayerBeatKind.Narration);
    assert.equal(noPlayerMixed.beats[0].explicit, false);
    assert.equal(noPlayerMixed.beats[1].kind, PlayerBeatKind.Character);
    assert.equal(noPlayerMixed.beats[1].explicit, true);
    assert.equal(noPlayerMixed.beats[2].kind, PlayerBeatKind.WalkOn);
    assert.equal(noPlayerMixed.beats[2].explicit, true);

    assert.throws(() => PlayerMessageReader.read({ text: READER_SUITE.BlankOnlyText }), RangeError);
    assert.throws(() => PlayerMessageReader.read({ text: READER_SUITE.EmptyBeatMarkers }), RangeError);
    assert.throws(() => PlayerMessageReader.read({ text: READER_SUITE.InvalidTextNumber }), TypeError);
    assert.throws(() => PlayerMessageReader.read({ text: READER_SUITE.ValidSampleLine, mode: READER_SUITE.InvalidValue }), RangeError);
  });
});

const NARRATOR_DIALOGUE_SUITE = Object.freeze({
  CampaignId: 'narrator-dialogue-campaign',
  Premise: 'A rainy border town.',
  Model: 'openai/gpt-4.1',
  ReplyReserve: 3000,
  StreamChunkSize: 4,
  PlayerName: 'Frost',
  PlayerSummary: 'Name: Frost\nAge: 28',
  UserLineOne: 'Frost: I knock twice.',
  NarrationOne: 'The door creaks open.',
  UserLineTwo: 'Frost: I step inside.',
  NarrationTwo: 'Warm air rolls out.',
  BlankText: '   ',
  ThisTurn: 'Frost: Hello?',
  Direction: 'Have the innkeeper greet Frost.',
  ForcedRelation: 'Wary',
  UnknownRole: 'narrator',
  NonStringValue: 42,
  StreamedNarration: 'Rain ticks against the glass while a guard shifts outside.',
  TwoMessages: 2,
  FourMessages: 4,
  SystemIndex: 0,
  AfterSystemIndex: 1,
  SecondHistoryIndex: 2,
  SplitOffset: 1,
  SingleBoundaryCount: 1,
  BoundaryFrost: 'Player agency: Write only the world, environment, and NPCs—leave Frost\'s dialogue, choices, actions, and inner thoughts to the player. You may refer to Frost naturally when NPCs look at, address, or act toward Frost, and stop at a clear opening for the player to act next.',
  SoloRoleLine: 'You are the Game Master and voice of every non-player character in an ongoing solo adult fiction roleplay. Bring active NPCs to life through spoken dialogue, reactions, and actions woven with concrete scene prose; the player controls the player character.',
  EnsembleRoleLine: 'You are the Narrator and voice of walk-ons and non-cast NPCs in an ongoing adult fiction roleplay. Ground the scene in concrete prose and voice walk-ons or non-cast characters with active spoken dialogue and reactions while leaving named cast members to their own turns.',
  SoloRuleOne: '1. Role, "Yes, and" & room to play: You bring the world, active NPCs, and walk-ons to life while the player controls Frost (the player character). Embrace "yes, and"—accept what the player just introduced and feel free to expand the moment by 1–2 beats with lively NPC dialogue, physical movement, grounded props, and fresh hooks.',
  SoloRuleThree: '3. Prose style & richness: Write continuous third-person past-tense book prose with double-quoted ("...") dialogue woven naturally into action (for example, "Another curiosity," she said, tilting her head as the chain clanked). Never prefix lines with Name: speaker labels and never wrap narration or actions in *asterisks*. Aim for 3–5 full, lively paragraphs mixing dialogue, physical action, and sensory texture before pausing at a clear opening for Frost.',
  SoloRuleFour: `4. Continuity & canon: Treat <glossary>, <scene_state>, and <active_encounters> as binding canon; never alter an active NPC's locked species, gender, age, or appearance. Follow player-established facts, ${SpeakerLabel.PlayerNarratorName}: lines, walk-on lines, and OOC notes without contradiction. Never repeat or summarize what the player just wrote—pick up immediately with what happens next.`,
  SoloRuleFive: '5. Stage note: Treat [Stage note] as loose creative intent for this turn, never prose to echo or a script that limits your details.',
  WrongFrost: 'WRONG: As Frost stepped inside, Frost\'s eyes scanned the booth. "Must be closing soon," Frost mused.',
  RightLine: 'RIGHT: Rain ticked against the streaked glass as the back door swung shut. A server in a stained apron set two glasses down with a dull clink. "Kitchen\'s closing in ten, friend—unless you\'re just here to dry out," he said, nodding toward the corner booth.',
  SoloOutputRule: '6. Output: Write ONLY the in-scene prose directly—no XML tags, no headings, and no commentary before or after.',
  EnsembleRuleOne: '1. Role, "Yes, and" & walk-ons: Embrace "yes, and"—accept what the player just introduced and ground the room with vivid sensory texture and lively walk-on NPCs, expanding the beat with grounded props and movement. When a walk-on or unnamed NPC acts or speaks in a distinct beat (including recurring walk-ons like an innkeeper or slaver), start a new line with @Name: (such as @Slaver: or @Barkeep:) so both their action and double-quoted ("...") dialogue stay in their beat, woven in third-person past-tense book prose; start a new line with @: to return to scene narration.',
  EnsembleRuleTwo: '2. Cast boundary: Never decide a named cast member\'s choices, dialogue, or private thoughts.',
  EnsembleRuleFour: `4. Canon & stage note: Treat <glossary>, <story_state>, and any ${SpeakerLabel.PlayerNarratorName}: lines as binding canon. Treat [Stage note] as loose creative intent for this turn, not prose to echo.`,
  EnsembleRuleFive: '5. Prose style & richness: Write 2–3 full, lively paragraphs of continuous third-person past-tense book prose with double-quoted ("...") dialogue (no Name: speaker prefixes inside prose and no *asterisk* stage-direction blocks; use @Name: / @: on its own line only to switch between scene narration and walk-on beats).',
  EnsembleOutputRule: '6. Output: Write ONLY the in-scene prose directly (using @Name: / @: lines for walk-on beats)—no XML tags, no headings, and no commentary before or after.',
  ForcedLineFrost: 'Forced encounter disposition: Every newly arriving encounter NPC or walk-on starts with this attitude toward Frost unless the player explicitly overrides it: Wary.',
  SoloCueFrost: 'Yes, and: build directly on Frost\'s latest move with 3–5 full paragraphs of third-person past prose, lively NPC dialogue, and grounded world follow-through, then pause at an opening for Frost.',
  EnsembleCueFrost: 'Yes, and: build on Frost\'s latest move with 2–3 full paragraphs of third-person past prose, vivid room texture, and active walk-on beats, leaving named cast replies and Frost\'s next move open.',
  BoundaryPrefix: 'Player agency:',
  WrongPrefix: 'WRONG:',
  OldCameraFragment: 'External-camera boundary',
  OldReferenceFragment: 'Reference only (what NPCs perceive',
  PlayerHeaderFrost: 'Player character (Frost, controlled by the player):',
  PlayerHeaderUnnamed: 'Player character (controlled by the player):',
  DisallowedXmlTags: Object.freeze(['<narration>', '</narration>', '<this_turn>', '<direction>', '<tone_and_style>', '<clock>']),
  StageNoteClose: Narrator.Settings.StageNoteClose,
});

/**
 * @param {Record<string, unknown>} [overrides]
 * @returns {Record<string, unknown>}
 */
function buildNarratorDialogueOptions(overrides = {}) {
  return {
    campaign: { id: NARRATOR_DIALOGUE_SUITE.CampaignId, premise: NARRATOR_DIALOGUE_SUITE.Premise },
    playerName: NARRATOR_DIALOGUE_SUITE.PlayerName,
    thisTurn: NARRATOR_DIALOGUE_SUITE.ThisTurn,
    ...overrides,
  };
}

/**
 * @param {Record<string, unknown>} overrides
 * @returns {string}
 * @throws {TypeError | RangeError}
 */
function readNarratorDialogueStageNote(overrides) {
  const messages = Narrator.buildMessages(buildNarratorDialogueOptions(overrides));
  return NarratorMessageShape.stageNoteBody(NarratorMessageShape.finalUserContent(messages));
}

/**
 * @param {ReadonlyArray<{role: string, content: string}>} messages
 * @returns {string}
 */
function joinNarratorDialogueMessages(messages) {
  return messages.map((message) => message.content).join(Narrator.Settings.LineSeparator);
}

describe('Narrator multi-turn history and dialogue prompts', () => {
  const suite = NARRATOR_DIALOGUE_SUITE;
  const campaignTypes = [CampaignType.Solo, CampaignType.Ensemble];

  it('buildMessages returns system then a single user message when history is empty', () => {
    for (const campaignType of campaignTypes) {
      for (const historyOptions of [{}, { historyMessages: [] }]) {
        const messages = Narrator.buildMessages(buildNarratorDialogueOptions({ campaignType, ...historyOptions }));
        assert.equal(messages.length, suite.TwoMessages);
        assert.deepEqual(messages.map((message) => message.role), [Narrator.Settings.RoleSystem, TurnRole.User]);
      }
    }
  });

  it('buildMessages keeps strict alternation and merges a trailing user entry into the final user message', () => {
    for (const campaignType of campaignTypes) {
      const messages = Narrator.buildMessages(buildNarratorDialogueOptions({
        campaignType,
        historyMessages: [
          { role: TurnRole.User, content: suite.UserLineOne },
          { role: TurnRole.Assistant, content: HistoryMessageText.narration(suite.NarrationOne) },
          { role: TurnRole.User, content: suite.UserLineTwo },
        ],
      }));
      assert.deepEqual(
        messages.map((message) => message.role),
        [Narrator.Settings.RoleSystem, TurnRole.User, TurnRole.Assistant, TurnRole.User],
      );
      assert.equal(messages[suite.AfterSystemIndex].content, suite.UserLineOne);
      assert.equal(messages[suite.SecondHistoryIndex].content, HistoryMessageText.narration(suite.NarrationOne));
      const finalContent = NarratorMessageShape.finalUserContent(messages);
      assert.equal(finalContent.startsWith(`${suite.UserLineTwo}${Narrator.Settings.SectionSeparator}`), true);
      assert.equal(
        finalContent.endsWith(`${suite.StageNoteClose}${Narrator.Settings.SectionSeparator}${suite.ThisTurn}`),
        true,
      );
      for (const disallowedTag of suite.DisallowedXmlTags) {
        assert.equal(finalContent.includes(disallowedTag), false);
      }
    }
  });

  it('buildMessages prepends the opening lead-in before a leading assistant entry', () => {
    for (const campaignType of campaignTypes) {
      const messages = Narrator.buildMessages(buildNarratorDialogueOptions({
        campaignType,
        historyMessages: [
          { role: TurnRole.Assistant, content: HistoryMessageText.narration(suite.NarrationOne) },
          { role: TurnRole.User, content: suite.UserLineOne },
        ],
      }));
      assert.deepEqual(
        messages.map((message) => message.role),
        [Narrator.Settings.RoleSystem, TurnRole.User, TurnRole.Assistant, TurnRole.User],
      );
      assert.equal(messages[suite.AfterSystemIndex].content, Narrator.Settings.OpeningLeadIn);
      assert.equal(
        NarratorMessageShape.finalUserContent(messages).startsWith(`${suite.UserLineOne}${Narrator.Settings.SectionSeparator}`),
        true,
      );
    }
  });

  it('buildMessages merges consecutive same-role entries and drops blank ones', () => {
    for (const campaignType of campaignTypes) {
      const messages = Narrator.buildMessages(buildNarratorDialogueOptions({
        campaignType,
        historyMessages: [
          { role: TurnRole.User, content: suite.UserLineOne },
          { role: TurnRole.User, content: suite.BlankText },
          { role: TurnRole.User, content: suite.UserLineTwo },
          { role: TurnRole.Assistant, content: HistoryMessageText.narration(suite.NarrationOne) },
          { role: TurnRole.Assistant, content: HistoryMessageText.narration(suite.NarrationTwo) },
        ],
      }));
      assert.deepEqual(
        messages.map((message) => message.role),
        [Narrator.Settings.RoleSystem, TurnRole.User, TurnRole.Assistant, TurnRole.User],
      );
      assert.equal(messages[suite.AfterSystemIndex].content, `${suite.UserLineOne}${Narrator.Settings.SectionSeparator}${suite.UserLineTwo}`);
      assert.equal(
        messages[suite.SecondHistoryIndex].content,
        `${HistoryMessageText.narration(suite.NarrationOne)}${Narrator.Settings.SectionSeparator}${HistoryMessageText.narration(suite.NarrationTwo)}`,
      );
      const finalContent = NarratorMessageShape.finalUserContent(messages);
      assert.equal(finalContent.startsWith(suite.UserLineOne), false);
      assert.equal(finalContent.startsWith(suite.UserLineTwo), false);

      const blankOnly = Narrator.buildMessages(buildNarratorDialogueOptions({
        campaignType,
        historyMessages: [{ role: TurnRole.Assistant, content: suite.BlankText }],
      }));
      assert.equal(blankOnly.length, suite.TwoMessages);
    }
  });

  it('buildMessages rejects malformed historyMessages', () => {
    const rejectedCases = [
      { historyMessages: suite.UserLineOne, errorClass: TypeError },
      { historyMessages: [null], errorClass: TypeError },
      { historyMessages: [[TurnRole.User, suite.UserLineOne]], errorClass: TypeError },
      { historyMessages: [{ role: suite.NonStringValue, content: suite.UserLineOne }], errorClass: TypeError },
      { historyMessages: [{ role: suite.UnknownRole, content: suite.UserLineOne }], errorClass: RangeError },
      { historyMessages: [{ role: TurnRole.User, content: suite.NonStringValue }], errorClass: TypeError },
    ];
    for (const rejectedCase of rejectedCases) {
      assert.throws(
        () => Narrator.buildMessages(buildNarratorDialogueOptions({ historyMessages: rejectedCase.historyMessages })),
        rejectedCase.errorClass,
      );
    }
  });

  it('solo system carries the player block, one player boundary, the dialogue rules and the RIGHT example', () => {
    const messages = Narrator.buildMessages(buildNarratorDialogueOptions({
      campaignType: CampaignType.Solo,
      playerSummary: suite.PlayerSummary,
      forcedRelation: suite.ForcedRelation,
      direction: suite.Direction,
      historyMessages: [
        { role: TurnRole.User, content: suite.UserLineOne },
        { role: TurnRole.Assistant, content: HistoryMessageText.narration(suite.NarrationOne) },
      ],
    }));
    const systemContent = messages[suite.SystemIndex].content;
    const playerTag = Narrator.Settings.Tag.Player;
    const playerBlock = [
      `<${playerTag}>`,
      suite.PlayerHeaderFrost,
      suite.PlayerSummary,
      `</${playerTag}>`,
    ].join(Narrator.Settings.LineSeparator);
    assert.equal(systemContent.startsWith(suite.SoloRoleLine), true);
    assert.equal(systemContent.includes(playerBlock), true);
    for (const expectedText of [
      suite.SoloRuleOne,
      suite.BoundaryFrost,
      suite.SoloRuleThree,
      suite.SoloRuleFour,
      suite.SoloRuleFive,
      suite.WrongFrost,
      suite.RightLine,
      suite.SoloOutputRule,
    ]) {
      assert.equal(systemContent.includes(expectedText), true);
    }
    const allText = joinNarratorDialogueMessages(messages);
    assert.equal(allText.split(suite.BoundaryPrefix).length - suite.SplitOffset, suite.SingleBoundaryCount);
    assert.equal(systemContent.indexOf(suite.ForcedLineFrost) >= 0, true);
    assert.equal(systemContent.indexOf(suite.ForcedLineFrost) < systemContent.indexOf(suite.WrongFrost), true);
    for (const targetContent of [systemContent, NarratorMessageShape.finalUserContent(messages)]) {
      assert.equal(targetContent.includes(suite.OldCameraFragment), false);
      assert.equal(targetContent.includes(suite.OldReferenceFragment), false);
      for (const disallowedTag of suite.DisallowedXmlTags) {
        assert.equal(targetContent.includes(disallowedTag), false);
      }
    }
    assert.equal(NarratorMessageShape.finalUserContent(messages).includes(`<${playerTag}>`), false);

    const unnamed = Narrator.buildMessages(buildNarratorDialogueOptions({
      campaignType: CampaignType.Solo,
      playerName: null,
      playerSummary: suite.PlayerSummary,
    }));
    assert.equal(unnamed[suite.SystemIndex].content.includes(suite.PlayerHeaderUnnamed), true);
  });

  it('ensemble system carries the walk-on dialogue rule, the cast boundary and one player boundary', () => {
    const messages = Narrator.buildMessages(buildNarratorDialogueOptions({
      campaignType: CampaignType.Ensemble,
      forcedRelation: suite.ForcedRelation,
    }));
    const systemContent = messages[suite.SystemIndex].content;
    assert.equal(systemContent.startsWith(suite.EnsembleRoleLine), true);
    for (const expectedText of [
      suite.EnsembleRuleOne,
      suite.EnsembleRuleTwo,
      suite.BoundaryFrost,
      suite.EnsembleRuleFour,
      suite.EnsembleRuleFive,
      suite.EnsembleOutputRule,
    ]) {
      assert.equal(systemContent.includes(expectedText), true);
    }
    assert.equal(systemContent.indexOf(suite.ForcedLineFrost) >= 0, true);
    assert.equal(systemContent.indexOf(suite.ForcedLineFrost) < systemContent.indexOf(suite.EnsembleOutputRule), true);
    const allText = joinNarratorDialogueMessages(messages);
    assert.equal(allText.split(suite.BoundaryPrefix).length - suite.SplitOffset, suite.SingleBoundaryCount);
    assert.equal(allText.includes(suite.WrongPrefix), false);
    assert.equal(allText.includes(`<${Narrator.Settings.Tag.Player}>`), false);
  });

  it('stage note ends with the positive cue and carries no boundary text', () => {
    const soloWithDirection = readNarratorDialogueStageNote({ campaignType: CampaignType.Solo, direction: suite.Direction });
    const soloBlankDirection = readNarratorDialogueStageNote({ campaignType: CampaignType.Solo, direction: suite.BlankText });
    const ensembleWithDirection = readNarratorDialogueStageNote({ campaignType: CampaignType.Ensemble, direction: suite.Direction });
    assert.equal(
      soloWithDirection,
      `${Narrator.Settings.IntentPrefix}${suite.Direction}${Narrator.Settings.LineSeparator}${suite.SoloCueFrost}`,
    );
    assert.equal(soloBlankDirection, suite.SoloCueFrost);
    assert.equal(
      ensembleWithDirection,
      `${Narrator.Settings.IntentPrefix}${suite.Direction}${Narrator.Settings.LineSeparator}${suite.EnsembleCueFrost}`,
    );
    for (const stageBody of [soloWithDirection, soloBlankDirection, ensembleWithDirection]) {
      assert.equal(stageBody.includes(suite.BoundaryPrefix), false);
    }
  });

  it('narrate sends the multi-turn messages to the client and still streams narration chunks live', async () => {
    const { client, calls } = createScriptedClient([
      buildNarratorStreamEntry(suite.StreamedNarration, { chunkSize: suite.StreamChunkSize }),
    ]);
    const narrationOptions = buildNarratorDialogueOptions({
      campaignType: CampaignType.Solo,
      playerSummary: suite.PlayerSummary,
      historyMessages: [
        { role: TurnRole.User, content: suite.UserLineOne },
        { role: TurnRole.Assistant, content: HistoryMessageText.narration(suite.NarrationOne) },
      ],
    });
    const streamedDeltas = [];
    const result = await Narrator.narrate({
      ...narrationOptions,
      model: suite.Model,
      replyReserve: suite.ReplyReserve,
      client,
      onDelta: (deltaChunk) => {
        streamedDeltas.push(deltaChunk);
      },
    });

    assert.equal(calls.length, 1);
    assert.deepEqual(calls[0].payload.messages, Narrator.buildMessages(narrationOptions));
    NarratorMessageShape.assertAlternates(calls[0].payload.messages);
    assert.equal(calls[0].payload.messages.length, suite.FourMessages);
    assert.equal(streamedDeltas.join(''), result.narration);
    assert.equal(result.narration, suite.StreamedNarration);
    assert.equal(streamedDeltas.length > 1, true);
  });
});

describe('TurnEngine per-slot sampling forwarding', () => {
  const SAMPLING_LINE_SEPARATOR = '\n';
  const SAMPLING_SUITE = Object.freeze({
    UserTurnText: 'Frost steps into camp and asks who checked the wagons.',
    DirectorReply: [
      '<scene changed="no">Campfire | day 1 | Evening | private</scene>',
      '<situation>Lize and Collette are beside the campfire.</situation>',
      '<input>player</input>',
      '<present>frost, lize, collette</present>',
      '<remote></remote>',
      '<encounter accepted="no"></encounter>',
      '<pacing>group_banter</pacing>',
      '<narrator>The fire pops in the evening breeze.</narrator>',
      '<direction to="lize" reacting="player" length="short">Answer Frost about the wagons.</direction>',
      '<direction to="collette" reacting="lize" length="short">Add a quick remark.</direction>',
      '<style>banter</style>',
    ].join(SAMPLING_LINE_SEPARATOR),
    NarrationText: 'Sparks drift upward from the oak logs as evening settles over the clearing.',
    LizeThoughts: 'Keep it brief.',
    LizeReply: '"I checked the axles before dusk," *Lize says, tapping her ledger.*',
    ColletteThoughts: 'Lighten the mood.',
    ColletteReply: '"And the stew pot is still intact," *Collette calls out.*',
    MinPKey: 'min_p',
    FrequencyPenaltyKey: 'frequency_penalty',
    PresencePenaltyKey: 'presence_penalty',
    ReasoningKey: 'reasoning',
    CallCount: 4,
    DirectorIndex: 0,
    ComposerIndex: 1,
    MainIndex: 2,
    RecurringIndex: 3,
    ZeroValue: 0,
    EmptyRandomRolls: Object.freeze([]),
    FirstCase: Object.freeze({
      director: Object.freeze({
        temperature: 0,
        minP: null,
        frequencyPenalty: null,
        presencePenalty: null,
        reasoning: ReasoningEffort.Minimal,
      }),
      composer: Object.freeze({
        temperature: 0.85,
        minP: 0,
        frequencyPenalty: -0,
        presencePenalty: 0.25,
        reasoning: ReasoningEffort.None,
      }),
      main: Object.freeze({
        temperature: 0.65,
        minP: 0.12,
        frequencyPenalty: 0.3,
        presencePenalty: -0.2,
        reasoning: ReasoningEffort.Low,
      }),
      recurring: Object.freeze({
        temperature: 1.15,
        minP: 0.04,
        frequencyPenalty: -0.15,
        presencePenalty: 0.4,
        reasoning: ReasoningEffort.Medium,
      }),
    }),
    SecondCase: Object.freeze({
      director: Object.freeze({
        temperature: 0.4,
        minP: 0.08,
        frequencyPenalty: 0.1,
        presencePenalty: 0.05,
        reasoning: ReasoningEffort.Default,
      }),
      composer: Object.freeze({
        temperature: 0,
        minP: null,
        frequencyPenalty: null,
        presencePenalty: null,
        reasoning: ReasoningEffort.Default,
      }),
      main: Object.freeze({
        temperature: 0,
        minP: null,
        frequencyPenalty: 0.2,
        presencePenalty: null,
        reasoning: ReasoningEffort.Default,
      }),
      recurring: Object.freeze({
        temperature: 0.9,
        minP: 0.15,
        frequencyPenalty: null,
        presencePenalty: 0.15,
        reasoning: ReasoningEffort.High,
      }),
    }),
  });

  /**
   * @param {Readonly<{director: Readonly<{temperature: number | null, minP: number | null, frequencyPenalty: number | null, presencePenalty: number | null, reasoning: string}>, composer: Readonly<{temperature: number | null, minP: number | null, frequencyPenalty: number | null, presencePenalty: number | null, reasoning: string}>, main: Readonly<{temperature: number | null, minP: number | null, frequencyPenalty: number | null, presencePenalty: number | null, reasoning: string}>, recurring: Readonly<{temperature: number | null, minP: number | null, frequencyPenalty: number | null, presencePenalty: number | null, reasoning: string}>}>} samplingConfig
   * @returns {Promise<readonly {payload: object}[]>}
   * @throws {Error}
   */
  async function runEnsembleSamplingTurn(samplingConfig) {
    const suite = SAMPLING_SUITE;
    const fixture = createWorldFixture({ pedantEnabled: false });
    try {
      fixture.store.updateCampaign(fixture.campaign.id, {
        playerCharacterId: fixture.frost.id,
        sceneState: {
          ...fixture.campaign.sceneState,
          presentIds: [fixture.frost.id, fixture.lize.id, fixture.collette.id],
        },
      });
      fixture.store.updateCampaign(fixture.campaign.id, { sampling: samplingConfig });

      const { client, calls } = createScriptedClient(
        [
          { text: suite.DirectorReply },
          buildNarratorStreamEntry(suite.NarrationText),
          buildBrainStreamEntry({ thoughts: suite.LizeThoughts, reply: suite.LizeReply }),
          buildBrainStreamEntry({ thoughts: suite.ColletteThoughts, reply: suite.ColletteReply }),
        ],
        { store: fixture.store },
      );
      const scribeService = new ScribeService({ store: fixture.store });
      const engine = new TurnEngine({
        store: fixture.store,
        client,
        scribeService,
        random: RandomSequence.of(suite.EmptyRandomRolls),
        modelCatalog: createContextCatalog(),
      });
      await engine.runTurn({
        campaignId: fixture.campaign.id,
        text: suite.UserTurnText,
      });
      return calls;
    } finally {
      fixture.store.close();
    }
  }

  it('forwards distinct director, composer, main, and recurring sampling including 0 and null', async () => {
    const suite = SAMPLING_SUITE;
    const firstCalls = await runEnsembleSamplingTurn(suite.FirstCase);
    assert.equal(firstCalls.length, suite.CallCount);
    assert.equal(firstCalls[suite.DirectorIndex].payload.temperature, suite.ZeroValue);
    assert.equal(Object.hasOwn(firstCalls[suite.DirectorIndex].payload, suite.MinPKey), false);
    assert.equal(Object.hasOwn(firstCalls[suite.DirectorIndex].payload, suite.FrequencyPenaltyKey), false);
    assert.equal(Object.hasOwn(firstCalls[suite.DirectorIndex].payload, suite.PresencePenaltyKey), false);
    assert.deepEqual(firstCalls[suite.DirectorIndex].payload.reasoning, {
      effort: suite.FirstCase.director.reasoning,
      exclude: true,
    });
    assert.equal(firstCalls[suite.ComposerIndex].payload.temperature, suite.FirstCase.composer.temperature);
    assert.equal(firstCalls[suite.ComposerIndex].payload.min_p, suite.ZeroValue);
    assert.equal(Object.is(firstCalls[suite.ComposerIndex].payload.frequency_penalty, suite.ZeroValue), true);
    assert.equal(firstCalls[suite.ComposerIndex].payload.presence_penalty, suite.FirstCase.composer.presencePenalty);
    assert.deepEqual(firstCalls[suite.ComposerIndex].payload.reasoning, {
      effort: suite.FirstCase.composer.reasoning,
      exclude: true,
    });
    assert.equal(firstCalls[suite.MainIndex].payload.temperature, suite.FirstCase.main.temperature);
    assert.equal(firstCalls[suite.MainIndex].payload.min_p, suite.FirstCase.main.minP);
    assert.equal(firstCalls[suite.MainIndex].payload.frequency_penalty, suite.FirstCase.main.frequencyPenalty);
    assert.equal(firstCalls[suite.MainIndex].payload.presence_penalty, suite.FirstCase.main.presencePenalty);
    assert.deepEqual(firstCalls[suite.MainIndex].payload.reasoning, {
      effort: suite.FirstCase.main.reasoning,
      exclude: true,
    });
    assert.equal(firstCalls[suite.RecurringIndex].payload.temperature, suite.FirstCase.recurring.temperature);
    assert.equal(firstCalls[suite.RecurringIndex].payload.min_p, suite.FirstCase.recurring.minP);
    assert.equal(firstCalls[suite.RecurringIndex].payload.frequency_penalty, suite.FirstCase.recurring.frequencyPenalty);
    assert.equal(firstCalls[suite.RecurringIndex].payload.presence_penalty, suite.FirstCase.recurring.presencePenalty);
    assert.deepEqual(firstCalls[suite.RecurringIndex].payload.reasoning, {
      effort: suite.FirstCase.recurring.reasoning,
      exclude: true,
    });

    const secondCalls = await runEnsembleSamplingTurn(suite.SecondCase);
    assert.equal(secondCalls.length, suite.CallCount);
    assert.equal(secondCalls[suite.DirectorIndex].payload.temperature, suite.SecondCase.director.temperature);
    assert.equal(secondCalls[suite.DirectorIndex].payload.min_p, suite.SecondCase.director.minP);
    assert.equal(secondCalls[suite.DirectorIndex].payload.frequency_penalty, suite.SecondCase.director.frequencyPenalty);
    assert.equal(secondCalls[suite.DirectorIndex].payload.presence_penalty, suite.SecondCase.director.presencePenalty);
    assert.equal(Object.hasOwn(secondCalls[suite.DirectorIndex].payload, suite.ReasoningKey), false);
    assert.equal(secondCalls[suite.ComposerIndex].payload.temperature, suite.ZeroValue);
    assert.equal(Object.hasOwn(secondCalls[suite.ComposerIndex].payload, suite.MinPKey), false);
    assert.equal(Object.hasOwn(secondCalls[suite.ComposerIndex].payload, suite.FrequencyPenaltyKey), false);
    assert.equal(Object.hasOwn(secondCalls[suite.ComposerIndex].payload, suite.PresencePenaltyKey), false);
    assert.equal(Object.hasOwn(secondCalls[suite.ComposerIndex].payload, suite.ReasoningKey), false);
    assert.equal(secondCalls[suite.MainIndex].payload.temperature, suite.ZeroValue);
    assert.equal(Object.hasOwn(secondCalls[suite.MainIndex].payload, suite.MinPKey), false);
    assert.equal(secondCalls[suite.MainIndex].payload.frequency_penalty, suite.SecondCase.main.frequencyPenalty);
    assert.equal(Object.hasOwn(secondCalls[suite.MainIndex].payload, suite.PresencePenaltyKey), false);
    assert.equal(Object.hasOwn(secondCalls[suite.MainIndex].payload, suite.ReasoningKey), false);
    assert.equal(secondCalls[suite.RecurringIndex].payload.temperature, suite.SecondCase.recurring.temperature);
    assert.equal(secondCalls[suite.RecurringIndex].payload.min_p, suite.SecondCase.recurring.minP);
    assert.equal(Object.hasOwn(secondCalls[suite.RecurringIndex].payload, suite.FrequencyPenaltyKey), false);
    assert.equal(secondCalls[suite.RecurringIndex].payload.presence_penalty, suite.SecondCase.recurring.presencePenalty);
    assert.deepEqual(secondCalls[suite.RecurringIndex].payload.reasoning, {
      effort: suite.SecondCase.recurring.reasoning,
      exclude: true,
    });
  });
});

describe('Solo book prose & Ensemble cast isolation', () => {
  const ISOLATION_EMPTY_ARRAY = Object.freeze([]);
  const ISOLATION_BLANK_ARRAY = Object.freeze(['   ']);
  const ISOLATION_NOT_ARRAY = 'Lize';
  const ISOLATION_NON_STRING_ARRAY = Object.freeze(['Lize', 42]);
  const ISOLATION_SOLO_OPTIONS_STRING = 'solo';
  const ISOLATION_SUITE = Object.freeze({
    CampaignId: 'isolation-campaign',
    Premise: 'A stormy crossroads inn.',
    Model: 'openai/gpt-4.1',
    ReplyReserve: 3000,
    DirectorRuleD2: 'D2',
    DirectorRuleD10: 'D10',
    NarratorRuleN6: 'N6',
    NarratorRuleN14: 'N14',
    InvalidCampaignType: 'invalid',
    EmptyOptions: Object.freeze({}),
    RetainedOptionsCases: Object.freeze([
      Object.freeze({ campaignType: CampaignType.Solo }),
      Object.freeze({ campaignType: null }),
      Object.freeze({}),
      undefined,
    ]),
    BadOptionsCases: Object.freeze([null, ISOLATION_EMPTY_ARRAY, ISOLATION_SOLO_OPTIONS_STRING]),
    EmptyCastNameCases: Object.freeze([ISOLATION_EMPTY_ARRAY, ISOLATION_BLANK_ARRAY]),
    InvalidCastNameCases: Object.freeze([ISOLATION_NOT_ARRAY, ISOLATION_NON_STRING_ARRAY]),
    PlayerIdOverrides: Object.freeze([undefined, null]),
    EmptyCastNames: ISOLATION_EMPTY_ARRAY,
    MixedCastNames: Object.freeze(['Lize', '  Collette  ', '   ']),
    NonStringCastNames: ISOLATION_NON_STRING_ARRAY,
    GenericCastBoundary: '2. Cast boundary: Never decide a named cast member\'s choices, dialogue, or private thoughts.',
    ScopedCastBoundary: '2. Cast boundary: Never write dialogue, choices, actions, or private thoughts for named cast members (Lize, Collette)—they have their own turns right after yours. Never use @Name: for them.',
    ExpectedTurnCastBoundary: '2. Cast boundary: Never write dialogue, choices, actions, or private thoughts for named cast members (Lize, Viola)—they have their own turns right after yours. Never use @Name: for them.',
    FrostBoundaryToken: 'named cast members (Frost',
    EnsembleCastBoundaryPrefix: '2. Cast boundary:',
    PlayerTurnText: 'Frost glances around the room.',
    DirectorDirective: 'Settle the room before anyone speaks.',
    NarrationText: 'The hearth pops softly.',
    LizeThoughts: 'Keep watch.',
    LizeReply: '"Rain is picking up," *Lize says.*',
    StreamedCastNarration: 'The lantern swings.',
    EmptyRandomRolls: ISOLATION_EMPTY_ARRAY,
    SystemIndex: 0,
    DirectorIndex: 0,
    ComposerIndex: 1,
    CallCountOne: 1,
    CallCountThree: 3,
    ZeroCount: 0,
    BudgetHeadroomTokens: 1,
    OverflowMessagePattern: /Mandatory prompt exceeds context budget for Narrator/,
    LongCastSuffix: ' of the Northern Watch',
    LongCastRepeat: 30,
  });

  /**
   * @param {Record<string, unknown>} [overrides]
   * @returns {Record<string, unknown>}
   */
  function buildIsolationNarratorOptions(overrides = ISOLATION_SUITE.EmptyOptions) {
    return {
      campaign: { id: ISOLATION_SUITE.CampaignId, premise: ISOLATION_SUITE.Premise },
      playerName: null,
      ...overrides,
    };
  }

  /**
   * @param {readonly {slug: string}[]} presentChars
   * @param {readonly {slug: string}[]} remoteChars
   * @param {readonly {slug: string}[]} responderChars
   * @returns {string}
   */
  function buildIsolationDirectorReply(presentChars, remoteChars, responderChars) {
    return buildTaggedDirectorPlan({
      presentSlugs: presentChars.map((character) => character.slug),
      remoteSlugs: remoteChars.map((character) => character.slug),
      pacing: Director.Settings.Pacing.FocusedOne,
      narratorDirective: ISOLATION_SUITE.DirectorDirective,
      responders: responderChars.map((character) => ({
        slug: character.slug,
        beatGoal: ISOLATION_SUITE.DirectorDirective,
      })),
    });
  }

  it('filters D10 and N14 only for Ensemble in RuleLines.core and validates options and campaignType', () => {
    const suite = ISOLATION_SUITE;
    const fixture = createWorldFixture({ pedantEnabled: false });
    try {
      const rules = fixture.store.listCampaignRules(fixture.campaign.id);
      const d2Text = CampaignRuleText.of(fixture.store, fixture.campaign.id, suite.DirectorRuleD2);
      const d10Text = CampaignRuleText.of(fixture.store, fixture.campaign.id, suite.DirectorRuleD10);
      const n6Text = CampaignRuleText.of(fixture.store, fixture.campaign.id, suite.NarratorRuleN6);
      const n14Text = CampaignRuleText.of(fixture.store, fixture.campaign.id, suite.NarratorRuleN14);

      const ensembleDirector = RuleLines.core(rules, RuleStage.Director, { campaignType: CampaignType.Ensemble });
      const ensembleNarrator = RuleLines.core(rules, RuleStage.Narrator, { campaignType: CampaignType.Ensemble });
      assert.equal(ensembleDirector.some((line) => line.includes(d2Text)), true);
      assert.equal(ensembleDirector.some((line) => line.includes(d10Text)), false);
      assert.equal(ensembleNarrator.some((line) => line.includes(n6Text)), true);
      assert.equal(ensembleNarrator.some((line) => line.includes(n14Text)), false);

      for (const options of suite.RetainedOptionsCases) {
        const directorLines = RuleLines.core(rules, RuleStage.Director, options);
        const narratorLines = RuleLines.core(rules, RuleStage.Narrator, options);
        assert.equal(directorLines.some((line) => line.includes(d10Text)), true);
        assert.equal(narratorLines.some((line) => line.includes(n14Text)), true);
      }

      assert.throws(
        () => RuleLines.core(rules, RuleStage.Director, { campaignType: suite.InvalidCampaignType }),
        RangeError,
      );
      for (const badOptions of suite.BadOptionsCases) {
        assert.throws(() => RuleLines.core(rules, RuleStage.Director, badOptions), TypeError);
      }
    } finally {
      fixture.store.close();
    }
  });

  it('renders scoped castNames in Ensemble Rule 2, forwards via narrate, ignores in Solo, and rejects invalid castNames', async () => {
    const suite = ISOLATION_SUITE;
    const scopedMessages = Narrator.buildMessages(buildIsolationNarratorOptions({
      campaignType: CampaignType.Ensemble,
      castNames: suite.MixedCastNames,
    }));
    const scopedSystem = scopedMessages[suite.SystemIndex].content;
    assert.equal(scopedSystem.includes(suite.ScopedCastBoundary), true);
    assert.equal(scopedSystem.includes(suite.GenericCastBoundary), false);

    for (const emptyCastNames of suite.EmptyCastNameCases) {
      const genericMessages = Narrator.buildMessages(buildIsolationNarratorOptions({
        campaignType: CampaignType.Ensemble,
        castNames: emptyCastNames,
      }));
      assert.equal(genericMessages[suite.SystemIndex].content.includes(suite.GenericCastBoundary), true);
    }

    const soloMessages = Narrator.buildMessages(buildIsolationNarratorOptions({
      campaignType: CampaignType.Solo,
      castNames: suite.MixedCastNames,
    }));
    assert.equal(soloMessages[suite.SystemIndex].content.includes(suite.EnsembleCastBoundaryPrefix), false);

    for (const invalidCastNames of suite.InvalidCastNameCases) {
      assert.throws(
        () => Narrator.buildMessages(buildIsolationNarratorOptions({ castNames: invalidCastNames })),
        TypeError,
      );
    }

    const { client, calls } = createScriptedClient([
      buildNarratorStreamEntry(suite.StreamedCastNarration),
    ]);
    await Narrator.narrate({
      ...buildIsolationNarratorOptions({
        campaignType: CampaignType.Ensemble,
        castNames: suite.MixedCastNames,
      }),
      model: suite.Model,
      replyReserve: suite.ReplyReserve,
      client,
    });
    assert.equal(calls.length, suite.CallCountOne);
    assert.equal(calls[suite.SystemIndex].payload.messages[suite.SystemIndex].content.includes(suite.ScopedCastBoundary), true);

    await assert.rejects(
      () => Narrator.narrate({
        ...buildIsolationNarratorOptions({
          campaignType: CampaignType.Ensemble,
          castNames: suite.NonStringCastNames,
        }),
        model: suite.Model,
        replyReserve: suite.ReplyReserve,
        client,
      }),
      TypeError,
    );
  });

  it('excludes D10/N14 and player characters in Ensemble TurnEngine while accounting for castNames in budget assembly', async () => {
    const suite = ISOLATION_SUITE;
    for (const playerCharacterIdOverride of suite.PlayerIdOverrides) {
      const fixture = createWorldFixture({ pedantEnabled: false });
      try {
        const d10Text = CampaignRuleText.of(fixture.store, fixture.campaign.id, suite.DirectorRuleD10);
        const n14Text = CampaignRuleText.of(fixture.store, fixture.campaign.id, suite.NarratorRuleN14);
        fixture.store.updateCampaign(fixture.campaign.id, {
          ...(playerCharacterIdOverride === undefined ? suite.EmptyOptions : { playerCharacterId: playerCharacterIdOverride }),
          sceneState: {
            ...fixture.campaign.sceneState,
            presentIds: [fixture.frost.id, fixture.lize.id],
            remoteIds: [fixture.viola.id],
          },
        });

        const { client, calls } = createScriptedClient([
          { text: buildIsolationDirectorReply([fixture.frost, fixture.lize], [fixture.viola], [fixture.lize]) },
          buildNarratorStreamEntry(suite.NarrationText),
          buildBrainStreamEntry({ thoughts: suite.LizeThoughts, reply: suite.LizeReply }),
        ], { store: fixture.store });
        const engine = new TurnEngine({
          store: fixture.store,
          client,
          scribeService: new ScribeService({ store: fixture.store }),
          random: RandomSequence.of(suite.EmptyRandomRolls),
          modelCatalog: createContextCatalog(),
        });
        await engine.runTurn({
          campaignId: fixture.campaign.id,
          text: suite.PlayerTurnText,
        });

        assert.equal(calls.length, suite.CallCountThree);
        const directorSystem = calls[suite.DirectorIndex].payload.messages[suite.SystemIndex].content;
        const narratorSystem = calls[suite.ComposerIndex].payload.messages[suite.SystemIndex].content;
        assert.equal(directorSystem.includes(d10Text), false);
        assert.equal(narratorSystem.includes(n14Text), false);
        assert.equal(narratorSystem.includes(suite.ExpectedTurnCastBoundary), true);
        assert.equal(narratorSystem.includes(suite.FrostBoundaryToken), false);
      } finally {
        fixture.store.close();
      }
    }

    const budgetFixture = createWorldFixture({ pedantEnabled: false });
    try {
      const longSuffix = suite.LongCastSuffix.repeat(suite.LongCastRepeat);
      const longLizeName = `${budgetFixture.lize.name}${longSuffix}`;
      budgetFixture.store.updateCharacter(budgetFixture.campaign.id, budgetFixture.lize.id, { name: longLizeName });
      budgetFixture.store.updateCampaign(budgetFixture.campaign.id, {
        sceneState: {
          ...budgetFixture.campaign.sceneState,
          presentIds: [budgetFixture.frost.id, budgetFixture.lize.id],
        },
      });
      const updatedCampaign = budgetFixture.store.getCampaign(budgetFixture.campaign.id);
      const composerModel = budgetFixture.store.getSettings().models.composer;
      const replyReserve = budgetFixture.store.getSettings().replyReserve;
      const campaignRules = budgetFixture.store.listCampaignRules(budgetFixture.campaign.id);
      const narratorRuleLines = RuleLines.core(campaignRules, RuleStage.Narrator, {
        campaignType: CampaignType.Ensemble,
      });
      const baseNarratorMessages = Narrator.buildMessages({
        campaign: updatedCampaign,
        playerName: budgetFixture.frost.name,
        thisTurn: `${budgetFixture.frost.name}: ${suite.PlayerTurnText}`,
        direction: suite.DirectorDirective,
        ruleLines: narratorRuleLines,
      });
      const charsPerToken = RequestBudget.charsPerToken({ store: budgetFixture.store, model: composerModel });
      const probeBudget = RequestBudget.create({ contextLength: null, replyReserve, charsPerToken });
      const baseTokens = baseNarratorMessages.reduce((sum, message) => sum + probeBudget.estimate(message.content), suite.ZeroCount);
      const tightComposerContext = baseTokens + replyReserve + suite.BudgetHeadroomTokens;

      const { client } = createScriptedClient([
        { text: buildIsolationDirectorReply([budgetFixture.frost, budgetFixture.lize], suite.EmptyCastNames, [budgetFixture.lize]) },
      ]);
      const budgetEngine = new TurnEngine({
        store: budgetFixture.store,
        client,
        scribeService: new ScribeService({ store: budgetFixture.store }),
        random: RandomSequence.of(suite.EmptyRandomRolls),
        modelCatalog: createContextCatalog({ [composerModel]: tightComposerContext }),
      });

      await assert.rejects(
        () => budgetEngine.runTurn({
          campaignId: budgetFixture.campaign.id,
          text: suite.PlayerTurnText,
        }),
        (error) => error instanceof Error && suite.OverflowMessagePattern.test(error.message),
      );
    } finally {
      budgetFixture.store.close();
    }
  });
});

describe('NarratorBeatSplitter', () => {
  const BEAT_SPLITTER_SUITE = Object.freeze({
    EmptyText: '',
    SingleCharStep: 1,
    FirstIndex: 0,
    SecondIndex: 1,
    ThirdIndex: 2,
    BaseBeatIndexFive: 5,
    MaxLabelLength: 80,
    OverMaxLabelLength: 81,
    TwoBeats: 2,
    ThreeBeats: 3,
    ZeroCount: 0,
    OneCount: 1,
    SlaverName: 'Slaver',
    SlaverLowerName: 'slaver',
    SlaverSlug: 'slaver',
    BarkeepName: 'Barkeep',
    BarkeepSlug: 'barkeep',
    PunctuationLabel: '---',
    WalkOnSlug: 'walk-on',
    LabelChar: 'a',
    NarratorName: SpeakerType.label(SpeakerType.Narrator),
    NarratorSlug: 'narrator',
    StreamedMultiBeatText: 'Rain falls across the yard.\n@Slaver: "Move along."\n@: The gate clangs shut.',
    StreamedBeatZeroText: 'Rain falls across the yard.',
    StreamedBeatOneText: '"Move along."',
    StreamedBeatTwoText: 'The gate clangs shut.',
    CrlfPartOne: 'Torchlight flickers.\r',
    CrlfPartTwo: '\n@Slaver:\r\n"Halt."\r\n@:\r\nWind rises.',
    StandaloneCrDirective: '@Slaver\r: hi',
    LeadingSlaverText: '@Slaver: "Step forward."\n@: Chains rattle.',
    NarratorVariantText: 'First beat.\n@Slaver: "Stop."\n@narrator: Second beat.\n@Barkeep: "Ale?"\n@NARRATOR: Third beat.',
    NarratorVariantTwo: 'Second beat.',
    BarkeepText: '"Ale?"',
    NarratorVariantThree: 'Third beat.',
    EmptyDirectivesOnly: '@Slaver:\n\n@:',
    SameSpeakerConsecutive: '@Slaver: First.\n@slaver: Second.',
    SameSpeakerExpected: 'First.\nSecond.',
    InlineAndBlankAfterColon: '@Slaver:   \n"Move."',
    InlineQuotedMove: '"Move."',
    MidLineAtSignText: 'foo@bar: baz\ncontact admin@house: now',
    NoColonSuffix: ' trailing',
    ColonSuffix: ': "Exact length."',
    ExactLengthExpected: '"Exact length."',
    PartialNoColonText: 'First.\n@NoColon',
    PartialNoColonExpected: 'First.\n@NoColon',
    TrailingCrCases: Object.freeze([
      Object.freeze({ input: 'Hello\r', expected: 'Hello' }),
      Object.freeze({ input: 'Hello\n  \r', expected: 'Hello' }),
      Object.freeze({ input: '@NoColon\r', expected: '@NoColon' }),
    ]),
    PunctuationBeatText: '@---: "Who goes there?"',
    PunctuationExpected: '"Who goes there?"',
    WhitespacePattern: /^\s*$/,
    BadOptionsList: Object.freeze([null, [], 'invalid', 42, new Date()]),
    BadTypeBaseIndices: Object.freeze([null, '0', true]),
    BadRangeBaseIndices: Object.freeze([-1, 1.5, Number.NaN, Number.POSITIVE_INFINITY]),
    BadChunks: Object.freeze([null, undefined, 42, {}]),
  });

  /**
   * @param {string} text
   * @param {{baseBeatIndex?: number, chunkSize?: number}} [options]
   * @returns {{deltas: ReadonlyArray<object>, finish: object, byBeatIndex: Map<number, string>}}
   * @throws {Error}
   */
  function streamBeatSplitter(text, { baseBeatIndex = BEAT_SPLITTER_SUITE.FirstIndex, chunkSize = BEAT_SPLITTER_SUITE.SingleCharStep } = {}) {
    const splitter = new NarratorBeatSplitter({ baseBeatIndex });
    const deltas = [];
    for (let offset = BEAT_SPLITTER_SUITE.FirstIndex; offset < text.length; offset += chunkSize) {
      const slice = text.slice(offset, offset + chunkSize);
      const emitted = splitter.push(slice);
      assert.equal(Object.isFrozen(emitted), true);
      for (const packet of emitted) {
        assert.equal(Object.isFrozen(packet), true);
        assert.equal(packet.delta.length > BEAT_SPLITTER_SUITE.ZeroCount, true);
        assert.equal(BEAT_SPLITTER_SUITE.WhitespacePattern.test(packet.delta) && !deltas.some((prior) => prior.beatIndex === packet.beatIndex), false);
        deltas.push(packet);
      }
    }
    const finish = splitter.finish();
    assert.equal(Object.isFrozen(finish), true);
    assert.equal(Object.isFrozen(finish.deltas), true);
    assert.equal(Object.isFrozen(finish.beats), true);
    for (const packet of finish.deltas) {
      assert.equal(Object.isFrozen(packet), true);
      deltas.push(packet);
    }
    const byBeatIndex = new Map();
    for (const packet of deltas) {
      const priorText = byBeatIndex.get(packet.beatIndex);
      byBeatIndex.set(packet.beatIndex, (priorText === undefined ? BEAT_SPLITTER_SUITE.EmptyText : priorText) + packet.delta);
    }
    return { deltas, finish, byBeatIndex };
  }

  it('freezes the class and Settings and splits 1-char streamed directives with delta-to-beat parity', () => {
    const suite = BEAT_SPLITTER_SUITE;
    assert.equal(Object.isFrozen(NarratorBeatSplitter), true);
    assert.equal(Object.isFrozen(NarratorBeatSplitter.Settings), true);
    assert.equal(Object.isFrozen(NarratorBeatSplitter.Settings.LineState), true);

    const { finish, byBeatIndex } = streamBeatSplitter(suite.StreamedMultiBeatText);
    assert.equal(finish.beats.length, suite.ThreeBeats);
    assert.equal(finish.nextBeatIndex, suite.ThreeBeats);
    for (const beat of finish.beats) {
      assert.equal(Object.isFrozen(beat), true);
      assert.equal(byBeatIndex.get(beat.beatIndex), beat.text);
    }

    assert.deepEqual(finish.beats[suite.FirstIndex], {
      beatIndex: suite.FirstIndex,
      speakerType: SpeakerType.Narrator,
      slug: suite.NarratorSlug,
      speakerName: suite.NarratorName,
      text: suite.StreamedBeatZeroText,
    });
    assert.deepEqual(finish.beats[suite.SecondIndex], {
      beatIndex: suite.SecondIndex,
      speakerType: SpeakerType.Character,
      slug: suite.SlaverSlug,
      speakerName: suite.SlaverName,
      text: suite.StreamedBeatOneText,
    });
    assert.deepEqual(finish.beats[suite.ThirdIndex], {
      beatIndex: suite.ThirdIndex,
      speakerType: SpeakerType.Narrator,
      slug: suite.NarratorSlug,
      speakerName: suite.NarratorName,
      text: suite.StreamedBeatTwoText,
    });
  });

  it('normalizes CRLF across chunk boundaries and does not split on standalone CR before colon', () => {
    const suite = BEAT_SPLITTER_SUITE;
    const splitter = new NarratorBeatSplitter();
    const firstPackets = splitter.push(suite.CrlfPartOne);
    const secondPackets = splitter.push(suite.CrlfPartTwo);
    const finish = splitter.finish();

    const combinedByIndex = new Map();
    for (const packet of [...firstPackets, ...secondPackets, ...finish.deltas]) {
      const priorText = combinedByIndex.get(packet.beatIndex);
      combinedByIndex.set(packet.beatIndex, (priorText === undefined ? suite.EmptyText : priorText) + packet.delta);
    }

    assert.equal(finish.beats.length, suite.ThreeBeats);
    assert.equal(combinedByIndex.get(suite.FirstIndex), finish.beats[suite.FirstIndex].text);
    assert.equal(combinedByIndex.get(suite.SecondIndex), finish.beats[suite.SecondIndex].text);
    assert.equal(combinedByIndex.get(suite.ThirdIndex), finish.beats[suite.ThirdIndex].text);

    const standalone = streamBeatSplitter(suite.StandaloneCrDirective);
    assert.equal(standalone.finish.beats.length, suite.OneCount);
    assert.equal(standalone.finish.beats[suite.FirstIndex].speakerType, SpeakerType.Narrator);
    assert.equal(standalone.finish.beats[suite.FirstIndex].text, suite.StandaloneCrDirective);

    for (const trailingCase of suite.TrailingCrCases) {
      const trailingResult = streamBeatSplitter(trailingCase.input);
      assert.equal(trailingResult.finish.beats.length, suite.OneCount);
      assert.equal(trailingResult.finish.beats[suite.FirstIndex].text, trailingCase.expected);
      assert.equal(trailingResult.byBeatIndex.get(suite.FirstIndex), trailingCase.expected);
    }
  });

  it('handles leading directives, @Narrator: case variants, empty directives, and same-speaker merges', () => {
    const suite = BEAT_SPLITTER_SUITE;
    const leading = streamBeatSplitter(suite.LeadingSlaverText);
    assert.equal(leading.finish.beats.length, suite.TwoBeats);
    assert.equal(leading.finish.beats[suite.FirstIndex].beatIndex, suite.FirstIndex);
    assert.equal(leading.finish.beats[suite.FirstIndex].speakerName, suite.SlaverName);
    assert.equal(leading.finish.beats[suite.SecondIndex].speakerType, SpeakerType.Narrator);

    const variants = streamBeatSplitter(suite.NarratorVariantText);
    assert.equal(variants.finish.beats[suite.ThirdIndex].speakerType, SpeakerType.Narrator);
    assert.equal(variants.finish.beats[suite.ThirdIndex].text, suite.NarratorVariantTwo);
    assert.equal(variants.finish.beats[variants.finish.beats.length - suite.OneCount].speakerType, SpeakerType.Narrator);
    assert.equal(variants.finish.beats[variants.finish.beats.length - suite.OneCount].text, suite.NarratorVariantThree);

    const emptyOnly = streamBeatSplitter(suite.EmptyDirectivesOnly, { baseBeatIndex: suite.BaseBeatIndexFive });
    assert.equal(emptyOnly.deltas.length, suite.ZeroCount);
    assert.equal(emptyOnly.finish.beats.length, suite.ZeroCount);
    assert.equal(emptyOnly.finish.nextBeatIndex, suite.BaseBeatIndexFive);

    const sameSpeaker = streamBeatSplitter(suite.SameSpeakerConsecutive);
    assert.equal(sameSpeaker.finish.beats.length, suite.OneCount);
    assert.equal(sameSpeaker.finish.beats[suite.FirstIndex].speakerName, suite.SlaverName);
    assert.equal(sameSpeaker.finish.beats[suite.FirstIndex].text, suite.SameSpeakerExpected);
    assert.equal(sameSpeaker.byBeatIndex.get(suite.FirstIndex), suite.SameSpeakerExpected);

    const blankInline = streamBeatSplitter(suite.InlineAndBlankAfterColon);
    assert.equal(blankInline.finish.beats.length, suite.OneCount);
    assert.equal(blankInline.finish.beats[suite.FirstIndex].text, suite.InlineQuotedMove);
    assert.equal(blankInline.byBeatIndex.get(suite.FirstIndex), suite.InlineQuotedMove);
  });

  it('ignores mid-line @ tokens, enforces 80-char label ceiling without stalling, and flushes partial @ at EOF', () => {
    const suite = BEAT_SPLITTER_SUITE;
    const midLine = streamBeatSplitter(suite.MidLineAtSignText);
    assert.equal(midLine.finish.beats.length, suite.OneCount);
    assert.equal(midLine.finish.beats[suite.FirstIndex].speakerType, SpeakerType.Narrator);
    assert.equal(midLine.finish.beats[suite.FirstIndex].text, suite.MidLineAtSignText);

    const exactLabel = suite.LabelChar.repeat(suite.MaxLabelLength);
    const exactDirective = `${NarratorBeatSplitter.Settings.AtSign}${exactLabel}${suite.ColonSuffix}`;
    const exactResult = streamBeatSplitter(exactDirective);
    assert.equal(exactResult.finish.beats.length, suite.OneCount);
    assert.equal(exactResult.finish.beats[suite.FirstIndex].speakerType, SpeakerType.Character);
    assert.equal(exactResult.finish.beats[suite.FirstIndex].speakerName, exactLabel);
    assert.equal(exactResult.finish.beats[suite.FirstIndex].text, suite.ExactLengthExpected);

    const overMaxPrefix = `${NarratorBeatSplitter.Settings.AtSign}${suite.LabelChar.repeat(suite.OverMaxLabelLength)}`;
    const liveSplitter = new NarratorBeatSplitter();
    const flushedMidStream = liveSplitter.push(overMaxPrefix);
    assert.equal(flushedMidStream.length, suite.OneCount);
    assert.equal(flushedMidStream[suite.FirstIndex].speakerType, SpeakerType.Narrator);
    assert.equal(flushedMidStream[suite.FirstIndex].delta, overMaxPrefix);
    const suffixDeltas = liveSplitter.push(suite.NoColonSuffix);
    assert.equal(suffixDeltas[suite.FirstIndex].delta, suite.NoColonSuffix);
    const liveFinish = liveSplitter.finish();
    assert.equal(liveFinish.beats[suite.FirstIndex].text, `${overMaxPrefix}${suite.NoColonSuffix}`);

    const partialResult = streamBeatSplitter(suite.PartialNoColonText);
    assert.equal(partialResult.finish.beats.length, suite.OneCount);
    assert.equal(partialResult.finish.beats[suite.FirstIndex].text, suite.PartialNoColonExpected);
    assert.equal(partialResult.byBeatIndex.get(suite.FirstIndex), suite.PartialNoColonExpected);

    const punctuationResult = streamBeatSplitter(suite.PunctuationBeatText);
    assert.equal(punctuationResult.finish.beats[suite.FirstIndex].slug, suite.WalkOnSlug);
    assert.equal(punctuationResult.finish.beats[suite.FirstIndex].speakerName, suite.PunctuationLabel);
    assert.equal(punctuationResult.finish.beats[suite.FirstIndex].text, suite.PunctuationExpected);
  });

  it('matches parse() with streaming, enforces finish() idempotency, and rejects invalid arguments', () => {
    const suite = BEAT_SPLITTER_SUITE;
    const streamed = streamBeatSplitter(suite.StreamedMultiBeatText, { baseBeatIndex: suite.BaseBeatIndexFive });
    const parsed = NarratorBeatSplitter.parse(suite.StreamedMultiBeatText, { baseBeatIndex: suite.BaseBeatIndexFive });
    assert.deepEqual(parsed, streamed.finish.beats);

    const splitter = new NarratorBeatSplitter({ baseBeatIndex: suite.BaseBeatIndexFive });
    splitter.push(suite.PartialNoColonText);
    const firstFinish = splitter.finish();
    const secondFinish = splitter.finish();
    assert.equal(firstFinish.deltas.length, suite.OneCount);
    assert.equal(secondFinish.deltas.length, suite.ZeroCount);
    assert.deepEqual(secondFinish.beats, firstFinish.beats);
    assert.equal(secondFinish.nextBeatIndex, firstFinish.nextBeatIndex);
    assert.throws(() => splitter.push(suite.LabelChar), Error);

    for (const badOptions of suite.BadOptionsList) {
      assert.throws(() => new NarratorBeatSplitter(badOptions), TypeError);
    }
    for (const badTypeIndex of suite.BadTypeBaseIndices) {
      assert.throws(() => new NarratorBeatSplitter({ baseBeatIndex: badTypeIndex }), TypeError);
    }
    for (const badRangeIndex of suite.BadRangeBaseIndices) {
      assert.throws(() => new NarratorBeatSplitter({ baseBeatIndex: badRangeIndex }), RangeError);
    }
    for (const badChunk of suite.BadChunks) {
      const freshSplitter = new NarratorBeatSplitter();
      assert.throws(() => freshSplitter.push(badChunk), TypeError);
      assert.throws(() => NarratorBeatSplitter.parse(badChunk), TypeError);
    }
  });
});

describe('Ensemble Narrator walk-on beat splitting', () => {
  const WALK_ON_SUITE = Object.freeze({
    UserTurnText: 'Frost steps into the courtyard.',
    NarratorDirective: 'Set the courtyard scene and have the slaver speak.',
    LizeGoal: 'React to the slaver.',
    SlaverName: 'Slaver',
    SlaverSlug: 'slaver',
    OpeningNarration: 'Iron chains rattle near the wagon.',
    SlaverLine: '"Keep your eyes down, traveler."',
    ClosingNarration: 'Wind whips dust across the stones.',
    CombinedWalkOnNarration: 'Iron chains rattle near the wagon.\n@Slaver: "Keep your eyes down, traveler."\n@: Wind whips dust across the stones.',
    MidStreamErrorNarration: 'Iron chains rattle near the wagon.\n@Slaver: "Keep your eyes down."',
    MidStreamSlaverLine: '"Keep your eyes down."',
    MidStreamErrorMessage: 'Upstream connection dropped',
    OutsideTagNarrationRaw: '<narration>   </narration>\n@Slaver: "Keep your eyes down, traveler."',
    MultiBlockNarrationRaw: '<narration>Scene opens.</narration>\n<narration>@Slaver: "Move!"</narration>',
    MultiBlockSceneText: 'Scene opens.',
    MultiBlockSlaverText: '"Move!"',
    TruncatedOpenTagRaw: '<narration>He looks at <',
    TruncatedOpenTagExpected: 'He looks at <',
    LengthFinishReason: 'length',
    BareDirectivesNarration: '@Slaver:\n@:',
    SoloWalkOnNarration: 'The lantern swings.\n@Slaver: "Halt there."',
    LizeThoughts: 'Stay ready.',
    LizeReply: '"He sounds impatient," *Lize murmurs.*',
    SoloReply: 'Rain settles over the cobbles.',
    SoloTitle: 'Solo Walk-On Guard',
    SoloPremise: 'A lone traveler.',
    SoloLocation: 'North Gate',
    SoloTimeLabel: 'Morning',
    SoloPlayerName: 'Frost',
    SoloPlayerSlug: 'frost',
    MemoryDbPath: ':memory:',
    MiniModel: 'openai/gpt-4.1-mini',
    MainModel: 'openai/gpt-4.1',
    EmptyRolls: Object.freeze([]),
    StreamChunkSize: 3,
    ZeroIndex: 0,
    OneIndex: 1,
    TwoIndex: 2,
    ThreeIndex: 3,
    FourIndex: 4,
    LizeBrainCallIndex: 2,
    LizeBrainAfterErrorIndex: 2,
    EmptyText: '',
    LegacyThisTurnTag: '<this_turn>',
  });

  /**
   * @param {string} narratorDirective
   * @param {boolean} withResponder
   * @param {{lize: {slug: string}, frost: {slug: string}}} fixture
   * @returns {string}
   */
  function buildWalkOnDirectorPlan(narratorDirective, withResponder, fixture) {
    return buildTaggedDirectorPlan({
      presentSlugs: [fixture.frost.slug, fixture.lize.slug],
      remoteSlugs: [],
      pacing: withResponder ? Director.Settings.Pacing.FocusedOne : Director.Settings.Pacing.NarratorOnly,
      narratorDirective,
      responders: withResponder
        ? [{ slug: fixture.lize.slug, beatGoal: WALK_ON_SUITE.LizeGoal }]
        : [],
    });
  }

  it('splits streamed walk-on beats in Ensemble TurnEngine without beatIndex collision and feeds CharacterBrain this_turn', async () => {
    const suite = WALK_ON_SUITE;
    const fixture = createWorldFixture({ pedantEnabled: false });
    try {
      fixture.store.updateCampaign(fixture.campaign.id, {
        playerCharacterId: fixture.frost.id,
        sceneState: {
          ...fixture.campaign.sceneState,
          presentIds: [fixture.frost.id, fixture.lize.id],
        },
      });
      const { client, calls } = createScriptedClient([
        { text: buildWalkOnDirectorPlan(suite.NarratorDirective, true, fixture) },
        buildNarratorStreamEntry(suite.CombinedWalkOnNarration, { chunkSize: suite.StreamChunkSize }),
        buildBrainStreamEntry({ thoughts: suite.LizeThoughts, reply: suite.LizeReply, chunkSize: suite.StreamChunkSize }),
      ], { store: fixture.store });
      const engine = new TurnEngine({
        store: fixture.store,
        client,
        scribeService: new ScribeService({ store: fixture.store }),
        random: RandomSequence.of(suite.EmptyRolls),
        modelCatalog: createContextCatalog(),
      });

      const events = [];
      const result = await engine.runTurn({
        campaignId: fixture.campaign.id,
        text: suite.UserTurnText,
        emit: (eventPayload) => {
          events.push(eventPayload);
        },
      });

      const beatDeltas = events.filter((event) => event.event === TurnEngine.Settings.Event.BeatDelta);
      const deltasByIndex = new Map();
      for (const deltaEvent of beatDeltas) {
        const { beatIndex, speakerType, slug, speakerName, delta } = deltaEvent.data;
        const entry = deltasByIndex.get(beatIndex);
        if (entry === undefined) {
          deltasByIndex.set(beatIndex, { speakerType, slug, speakerName, text: delta });
        } else {
          entry.text += delta;
        }
      }

      assert.equal(deltasByIndex.size, suite.FourIndex);
      assert.deepEqual(deltasByIndex.get(suite.ZeroIndex), {
        speakerType: SpeakerType.Narrator,
        slug: TurnEngine.Settings.NarratorSlug,
        speakerName: SpeakerType.label(SpeakerType.Narrator),
        text: suite.OpeningNarration,
      });
      assert.deepEqual(deltasByIndex.get(suite.OneIndex), {
        speakerType: SpeakerType.Character,
        slug: suite.SlaverSlug,
        speakerName: suite.SlaverName,
        text: suite.SlaverLine,
      });
      assert.deepEqual(deltasByIndex.get(suite.TwoIndex), {
        speakerType: SpeakerType.Narrator,
        slug: TurnEngine.Settings.NarratorSlug,
        speakerName: SpeakerType.label(SpeakerType.Narrator),
        text: suite.ClosingNarration,
      });
      assert.deepEqual(deltasByIndex.get(suite.ThreeIndex), {
        speakerType: SpeakerType.Character,
        slug: fixture.lize.slug,
        speakerName: fixture.lize.name,
        text: suite.LizeReply,
      });

      assert.equal(result.assistantTurn.beats.length, suite.FourIndex);
      assert.equal(result.assistantTurn.beats[suite.ZeroIndex].speakerType, SpeakerType.Narrator);
      assert.equal(result.assistantTurn.beats[suite.OneIndex].speakerType, SpeakerType.Character);
      assert.equal(result.assistantTurn.beats[suite.OneIndex].characterId, null);
      assert.equal(result.assistantTurn.beats[suite.OneIndex].speakerName, suite.SlaverName);
      assert.equal(result.assistantTurn.beats[suite.OneIndex].text, suite.SlaverLine);
      assert.equal(result.assistantTurn.beats[suite.TwoIndex].speakerType, SpeakerType.Narrator);
      assert.equal(result.assistantTurn.beats[suite.ThreeIndex].characterId, fixture.lize.id);

      const lizeUserPrompt = NarratorMessageShape.finalUserContent(calls[suite.LizeBrainCallIndex].payload.messages);
      const lizeStageClosePos = lizeUserPrompt.indexOf(CharacterBrain.Settings.StageNoteClose);
      assert.equal(lizeStageClosePos >= suite.ZeroIndex, true);
      const lizeThisTurnSlice = lizeUserPrompt.slice(lizeStageClosePos + CharacterBrain.Settings.StageNoteClose.length);
      assert.equal(lizeThisTurnSlice.includes(suite.LegacyThisTurnTag), false);
      assert.equal(
        lizeThisTurnSlice.includes(`${SpeakerType.label(SpeakerType.Narrator)}${SpeakerLabel.Settings.Separator}${suite.OpeningNarration}`),
        true,
      );
      assert.equal(
        lizeThisTurnSlice.includes(`${suite.SlaverName}${SpeakerLabel.Settings.Separator}${suite.SlaverLine}`),
        true,
      );
    } finally {
      fixture.store.close();
    }
  });

  it('splits outside-tag fallback narration when streamed narration tag is whitespace-only and rejects bare directives as empty', async () => {
    const suite = WALK_ON_SUITE;
    const fallbackFixture = createWorldFixture({ pedantEnabled: false });
    try {
      fallbackFixture.store.updateCampaign(fallbackFixture.campaign.id, {
        playerCharacterId: fallbackFixture.frost.id,
        sceneState: {
          ...fallbackFixture.campaign.sceneState,
          presentIds: [fallbackFixture.frost.id, fallbackFixture.lize.id],
        },
      });
      const { client } = createScriptedClient([
        { text: buildWalkOnDirectorPlan(suite.NarratorDirective, false, fallbackFixture) },
        { type: CLIENT_STREAM_ENTRY, text: suite.OutsideTagNarrationRaw, chunkSize: suite.StreamChunkSize },
      ], { store: fallbackFixture.store });
      const engine = new TurnEngine({
        store: fallbackFixture.store,
        client,
        scribeService: new ScribeService({ store: fallbackFixture.store }),
        random: RandomSequence.of(suite.EmptyRolls),
        modelCatalog: createContextCatalog(),
      });

      const result = await engine.runTurn({
        campaignId: fallbackFixture.campaign.id,
        text: suite.UserTurnText,
      });

      assert.equal(result.assistantTurn.beats.length, suite.OneIndex);
      assert.equal(result.assistantTurn.beats[suite.ZeroIndex].speakerType, SpeakerType.Character);
      assert.equal(result.assistantTurn.beats[suite.ZeroIndex].characterId, null);
      assert.equal(result.assistantTurn.beats[suite.ZeroIndex].speakerName, suite.SlaverName);
      assert.equal(result.assistantTurn.beats[suite.ZeroIndex].text, suite.SlaverLine);
    } finally {
      fallbackFixture.store.close();
    }

    const bareFixture = createWorldFixture({ pedantEnabled: false });
    try {
      bareFixture.store.updateCampaign(bareFixture.campaign.id, {
        playerCharacterId: bareFixture.frost.id,
        sceneState: {
          ...bareFixture.campaign.sceneState,
          presentIds: [bareFixture.frost.id, bareFixture.lize.id],
        },
      });
      const { client } = createScriptedClient([
        { text: buildWalkOnDirectorPlan(suite.NarratorDirective, true, bareFixture) },
        buildNarratorStreamEntry(suite.BareDirectivesNarration, { chunkSize: suite.StreamChunkSize }),
        buildBrainStreamEntry({ thoughts: suite.LizeThoughts, reply: suite.LizeReply }),
      ], { store: bareFixture.store });
      const engine = new TurnEngine({
        store: bareFixture.store,
        client,
        scribeService: new ScribeService({ store: bareFixture.store }),
        random: RandomSequence.of(suite.EmptyRolls),
        modelCatalog: createContextCatalog(),
      });

      const events = [];
      const result = await engine.runTurn({
        campaignId: bareFixture.campaign.id,
        text: suite.UserTurnText,
        emit: (eventPayload) => {
          events.push(eventPayload);
        },
      });

      const warnings = events.filter((event) => event.event === TurnEngine.Settings.Event.Warning);
      assert.equal(warnings.some((warning) => warning.data.message === TurnEngine.Settings.NarratorEmptyText), true);
      assert.equal(result.assistantTurn.beats.length, suite.OneIndex);
      assert.equal(result.assistantTurn.beats[suite.ZeroIndex].characterId, bareFixture.lize.id);
      const lizeDeltas = events.filter((event) => event.event === TurnEngine.Settings.Event.BeatDelta);
      assert.equal(lizeDeltas[suite.ZeroIndex].data.beatIndex, suite.ZeroIndex);
    } finally {
      bareFixture.store.close();
    }
  });

  it('advances nextStreamBeatIndex past partial split beats after mid-stream Narrator error', async () => {
    const suite = WALK_ON_SUITE;
    const fixture = createWorldFixture({ pedantEnabled: false });
    try {
      fixture.store.updateCampaign(fixture.campaign.id, {
        playerCharacterId: fixture.frost.id,
        sceneState: {
          ...fixture.campaign.sceneState,
          presentIds: [fixture.frost.id, fixture.lize.id],
        },
      });
      const { client } = createScriptedClient([
        { text: buildWalkOnDirectorPlan(suite.NarratorDirective, true, fixture) },
        buildNarratorStreamEntry(suite.MidStreamErrorNarration, {
          chunkSize: suite.StreamChunkSize,
          midStreamError: suite.MidStreamErrorMessage,
        }),
        buildBrainStreamEntry({ thoughts: suite.LizeThoughts, reply: suite.LizeReply, chunkSize: suite.StreamChunkSize }),
      ], { store: fixture.store });
      const engine = new TurnEngine({
        store: fixture.store,
        client,
        scribeService: new ScribeService({ store: fixture.store }),
        random: RandomSequence.of(suite.EmptyRolls),
        modelCatalog: createContextCatalog(),
      });

      const events = [];
      const result = await engine.runTurn({
        campaignId: fixture.campaign.id,
        text: suite.UserTurnText,
        emit: (eventPayload) => {
          events.push(eventPayload);
        },
      });

      const beatDeltas = events.filter((event) => event.event === TurnEngine.Settings.Event.BeatDelta);
      const narratorIndices = new Set(
        beatDeltas
          .filter((event) => event.data.speakerName !== fixture.lize.name)
          .map((event) => event.data.beatIndex),
      );
      const lizeIndices = new Set(
        beatDeltas
          .filter((event) => event.data.speakerName === fixture.lize.name)
          .map((event) => event.data.beatIndex),
      );

      assert.deepEqual([...narratorIndices], [suite.ZeroIndex, suite.OneIndex]);
      assert.deepEqual([...lizeIndices], [suite.LizeBrainAfterErrorIndex]);
      assert.equal(result.assistantTurn.beats.length, suite.OneIndex);
      assert.equal(result.assistantTurn.beats[suite.ZeroIndex].characterId, fixture.lize.id);
    } finally {
      fixture.store.close();
    }
  });

  it('leaves Solo Narrator @Name: lines untouched as a single Narrator beat', async () => {
    const suite = WALK_ON_SUITE;
    const store = new SqliteStore(suite.MemoryDbPath);
    try {
      store.updateSettings({
        pedantEnabled: false,
        models: {
          director: suite.MiniModel,
          composer: suite.MainModel,
          main: suite.MainModel,
          recurring: suite.MiniModel,
          scribe: suite.MiniModel,
        },
      });
      const soloCampaign = store.createCampaign({
        title: suite.SoloTitle,
        campaignType: CampaignType.Solo,
        premise: suite.SoloPremise,
        encounterPublicOdds: suite.ZeroIndex,
        encounterPrivateOdds: suite.ZeroIndex,
        timeRollOdds: NO_TIME_ROLL_ODDS,
        sceneState: {
          sceneNumber: suite.OneIndex,
          day: suite.OneIndex,
          timeLabel: suite.SoloTimeLabel,
          location: suite.SoloLocation,
          sceneType: SceneType.Public,
          presentIds: [],
          remoteIds: [],
          offscreenNotes: {},
          activeWalkOns: [],
        },
      });
      const player = store.createCharacter(soloCampaign.id, {
        slug: suite.SoloPlayerSlug,
        name: suite.SoloPlayerName,
        isPlayer: true,
        tier: CharacterTier.Main,
      });
      store.updateCampaign(soloCampaign.id, { playerCharacterId: player.id });

      const { client } = createScriptedClient([
        {
          text: buildTaggedDirectorPlan({
            presentSlugs: [suite.SoloPlayerSlug],
            remoteSlugs: [],
            pacing: Director.Settings.Pacing.NarratorOnly,
            narratorDirective: suite.NarratorDirective,
            responders: [],
          }),
        },
        buildNarratorStreamEntry(suite.SoloWalkOnNarration, { chunkSize: suite.StreamChunkSize }),
      ], { store });
      const engine = new TurnEngine({
        store,
        client,
        scribeService: new ScribeService({ store }),
        random: RandomSequence.of(suite.EmptyRolls),
        modelCatalog: createContextCatalog(),
      });

      const events = [];
      const result = await engine.runTurn({
        campaignId: soloCampaign.id,
        text: suite.UserTurnText,
        emit: (eventPayload) => {
          events.push(eventPayload);
        },
      });

      const beatDeltas = events.filter((event) => event.event === TurnEngine.Settings.Event.BeatDelta);
      assert.equal(beatDeltas.every((event) => event.data.beatIndex === suite.ZeroIndex), true);
      assert.equal(beatDeltas.map((event) => event.data.delta).join(suite.EmptyText), suite.SoloWalkOnNarration);
      assert.equal(result.assistantTurn.beats.length, suite.OneIndex);
      assert.equal(result.assistantTurn.beats[suite.ZeroIndex].speakerType, SpeakerType.Narrator);
      assert.equal(result.assistantTurn.beats[suite.ZeroIndex].text, suite.SoloWalkOnNarration);
    } finally {
      store.close();
    }
  });

  it('persists identical split beats for multiple narration blocks and trailing truncated tag across emit and non-emit runs', async () => {
    const suite = WALK_ON_SUITE;
    const emitModes = [true, false];

    for (const withEmit of emitModes) {
      const multiFixture = createWorldFixture({ pedantEnabled: false });
      try {
        multiFixture.store.updateCampaign(multiFixture.campaign.id, {
          playerCharacterId: multiFixture.frost.id,
          sceneState: {
            ...multiFixture.campaign.sceneState,
            presentIds: [multiFixture.frost.id, multiFixture.lize.id],
          },
        });
        const { client } = createScriptedClient([
          { text: buildWalkOnDirectorPlan(suite.NarratorDirective, false, multiFixture) },
          { type: CLIENT_STREAM_ENTRY, text: suite.MultiBlockNarrationRaw, chunkSize: suite.StreamChunkSize },
        ], { store: multiFixture.store });
        const engine = new TurnEngine({
          store: multiFixture.store,
          client,
          scribeService: new ScribeService({ store: multiFixture.store }),
          random: RandomSequence.of(suite.EmptyRolls),
          modelCatalog: createContextCatalog(),
        });
        const emitted = [];
        const result = await engine.runTurn({
          campaignId: multiFixture.campaign.id,
          text: suite.UserTurnText,
          emit: withEmit
            ? (eventPayload) => {
                emitted.push(eventPayload);
              }
            : null,
        });

        assert.equal(result.assistantTurn.beats.length, suite.TwoIndex);
        assert.equal(result.assistantTurn.beats[suite.ZeroIndex].speakerType, SpeakerType.Narrator);
        assert.equal(result.assistantTurn.beats[suite.ZeroIndex].text, suite.MultiBlockSceneText);
        assert.equal(result.assistantTurn.beats[suite.OneIndex].speakerType, SpeakerType.Character);
        assert.equal(result.assistantTurn.beats[suite.OneIndex].speakerName, suite.SlaverName);
        assert.equal(result.assistantTurn.beats[suite.OneIndex].text, suite.MultiBlockSlaverText);
      } finally {
        multiFixture.store.close();
      }

      const truncatedFixture = createWorldFixture({ pedantEnabled: false });
      try {
        truncatedFixture.store.updateCampaign(truncatedFixture.campaign.id, {
          playerCharacterId: truncatedFixture.frost.id,
          sceneState: {
            ...truncatedFixture.campaign.sceneState,
            presentIds: [truncatedFixture.frost.id, truncatedFixture.lize.id],
          },
        });
        const { client } = createScriptedClient([
          { text: buildWalkOnDirectorPlan(suite.NarratorDirective, false, truncatedFixture) },
          {
            type: CLIENT_STREAM_ENTRY,
            text: suite.TruncatedOpenTagRaw,
            finishReason: suite.LengthFinishReason,
            chunkSize: suite.StreamChunkSize,
          },
        ], { store: truncatedFixture.store });
        const engine = new TurnEngine({
          store: truncatedFixture.store,
          client,
          scribeService: new ScribeService({ store: truncatedFixture.store }),
          random: RandomSequence.of(suite.EmptyRolls),
          modelCatalog: createContextCatalog(),
        });
        const emitted = [];
        const result = await engine.runTurn({
          campaignId: truncatedFixture.campaign.id,
          text: suite.UserTurnText,
          emit: withEmit
            ? (eventPayload) => {
                emitted.push(eventPayload);
              }
            : null,
        });

        assert.equal(result.assistantTurn.beats.length, suite.OneIndex);
        assert.equal(result.assistantTurn.beats[suite.ZeroIndex].speakerType, SpeakerType.Narrator);
        assert.equal(result.assistantTurn.beats[suite.ZeroIndex].text, suite.TruncatedOpenTagExpected);
      } finally {
        truncatedFixture.store.close();
      }
    }
  });
});

const PER_CAMPAIGN_ENGINE_SUITE = Object.freeze({
  CampaignBTitle: 'Ashen Vale Beta',
  GlobalModels: Object.freeze({
    director: 'global/dir',
    composer: 'global/comp',
    main: 'global/main',
    recurring: 'global/rec',
    scribe: 'global/scribe',
    brainRound: 'global/brain',
  }),
  CampaignAModels: Object.freeze({
    director: 'camp-a/dir',
    composer: 'camp-a/comp',
    main: 'camp-a/main',
    recurring: 'camp-a/rec',
  }),
  CampaignBModels: Object.freeze({
    director: 'camp-b/dir',
    composer: 'camp-b/comp',
    main: 'camp-b/main',
    recurring: 'camp-b/rec',
  }),
  CampaignASampling: Object.freeze({
    director: Object.freeze({ temperature: 0.1, minP: 0.02 }),
    composer: Object.freeze({ temperature: 0.85, minP: 0.09 }),
    main: Object.freeze({ temperature: 0.72, minP: 0.05 }),
    recurring: Object.freeze({ temperature: 0.9, minP: 0.11 }),
  }),
  CampaignBSampling: Object.freeze({
    director: Object.freeze({ temperature: 0.45, minP: null }),
    composer: Object.freeze({ temperature: 0, minP: null }),
    main: Object.freeze({ temperature: 1.05, minP: 0.15 }),
    recurring: Object.freeze({ temperature: 0.65, minP: null }),
  }),
  DirectorReply: [
    '<scene changed="no">Oak Bedroom | day 1 | Evening | private</scene>',
    '<situation>Quiet watch.</situation>',
    '<input>player</input>',
    '<present>frost, lize</present>',
    '<remote></remote>',
    '<encounter accepted="no"></encounter>',
    '<pacing>group_banter</pacing>',
    '<narrator>Describe the room.</narrator>',
    '<direction to="lize" reacting="player" length="short">React to Frost checking the door.</direction>',
    '<style>none</style>',
  ].join('\n'),
  DirectorReplyB: [
    '<scene changed="no">Oak Bedroom | day 1 | Evening | private</scene>',
    '<situation>Quiet watch.</situation>',
    '<input>player</input>',
    '<present>frost-b, lize-b</present>',
    '<remote></remote>',
    '<encounter accepted="no"></encounter>',
    '<pacing>group_banter</pacing>',
    '<narrator>Describe the room.</narrator>',
    '<direction to="lize-b" reacting="player" length="short">React to Frost checking the door.</direction>',
    '<style>none</style>',
  ].join('\n'),
  NarrationText: 'Rain taps the shutters.',
  LizeThoughts: 'Stay ready.',
  LizeReply: '*Lize nods.* All clear.',
  UserText: 'Frost checks the door.',
  FrostSlug: 'frost-b',
  FrostName: 'Frost',
  LizeSlug: 'lize-b',
  LizeName: 'Lize',
  MinPKey: 'min_p',
  Zero: 0,
  One: 1,
  Two: 2,
  Three: 3,
  EmptyRolls: Object.freeze([]),
});

describe('Per-campaign models and sampling in TurnEngine', () => {
  it('runs Campaign A and Campaign B with isolated models and sampling even after global settings change', async () => {
    const suite = PER_CAMPAIGN_ENGINE_SUITE;
    const fixture = createWorldFixture({ pedantEnabled: false });
    try {
      fixture.store.updateCampaign(fixture.campaign.id, {
        playerCharacterId: fixture.frost.id,
        sceneState: {
          ...fixture.campaign.sceneState,
          presentIds: [fixture.frost.id, fixture.lize.id],
        },
        models: suite.CampaignAModels,
        sampling: suite.CampaignASampling,
      });

      const campB = fixture.store.createCampaign({
        title: suite.CampaignBTitle,
        encounterPublicOdds: suite.Zero,
        encounterPrivateOdds: suite.Zero,
        timeRollOdds: suite.Zero,
        models: suite.CampaignBModels,
        sampling: suite.CampaignBSampling,
      });
      const frostB = fixture.store.createCharacter(campB.id, {
        slug: suite.FrostSlug,
        name: suite.FrostName,
        isPlayer: true,
        tier: CharacterTier.Main,
        avatarToken: AvatarToken.Slate,
      });
      const lizeB = fixture.store.createCharacter(campB.id, {
        slug: suite.LizeSlug,
        name: suite.LizeName,
        isPlayer: false,
        tier: CharacterTier.Main,
        avatarToken: AvatarToken.Rose,
      });
      fixture.store.updateCampaign(campB.id, {
        playerCharacterId: frostB.id,
        sceneState: {
          ...campB.sceneState,
          presentIds: [frostB.id, lizeB.id],
        },
      });

      fixture.store.updateSettings({ models: suite.GlobalModels });

      const firstRun = createScriptedClient(
        [
          { text: suite.DirectorReply },
          buildNarratorStreamEntry(suite.NarrationText),
          buildBrainStreamEntry({ thoughts: suite.LizeThoughts, reply: suite.LizeReply }),
        ],
        { store: fixture.store },
      );
      const engineA = new TurnEngine({
        store: fixture.store,
        client: firstRun.client,
        scribeService: new ScribeService({ store: fixture.store }),
        random: RandomSequence.of(suite.EmptyRolls),
        modelCatalog: createContextCatalog(),
      });
      await engineA.runTurn({ campaignId: fixture.campaign.id, text: suite.UserText });

      assert.equal(firstRun.calls.length, suite.Three);
      assert.equal(firstRun.calls[suite.Zero].payload.model, suite.CampaignAModels.director);
      assert.equal(firstRun.calls[suite.Zero].payload.temperature, suite.CampaignASampling.director.temperature);
      assert.equal(firstRun.calls[suite.Zero].payload.min_p, suite.CampaignASampling.director.minP);
      assert.equal(firstRun.calls[suite.One].payload.model, suite.CampaignAModels.composer);
      assert.equal(firstRun.calls[suite.One].payload.temperature, suite.CampaignASampling.composer.temperature);
      assert.equal(firstRun.calls[suite.One].payload.min_p, suite.CampaignASampling.composer.minP);
      assert.equal(firstRun.calls[suite.Two].payload.model, suite.CampaignAModels.main);
      assert.equal(firstRun.calls[suite.Two].payload.temperature, suite.CampaignASampling.main.temperature);
      assert.equal(firstRun.calls[suite.Two].payload.min_p, suite.CampaignASampling.main.minP);

      const secondRun = createScriptedClient(
        [
          { text: suite.DirectorReplyB },
          buildNarratorStreamEntry(suite.NarrationText),
          buildBrainStreamEntry({ thoughts: suite.LizeThoughts, reply: suite.LizeReply }),
        ],
        { store: fixture.store },
      );
      const engineB = new TurnEngine({
        store: fixture.store,
        client: secondRun.client,
        scribeService: new ScribeService({ store: fixture.store }),
        random: RandomSequence.of(suite.EmptyRolls),
        modelCatalog: createContextCatalog(),
      });
      await engineB.runTurn({ campaignId: campB.id, text: suite.UserText });

      assert.equal(secondRun.calls.length, suite.Three);
      assert.equal(secondRun.calls[suite.Zero].payload.model, suite.CampaignBModels.director);
      assert.equal(secondRun.calls[suite.Zero].payload.temperature, suite.CampaignBSampling.director.temperature);
      assert.equal(Object.hasOwn(secondRun.calls[suite.Zero].payload, suite.MinPKey), false);
      assert.equal(secondRun.calls[suite.One].payload.model, suite.CampaignBModels.composer);
      assert.equal(secondRun.calls[suite.One].payload.temperature, suite.Zero);
      assert.equal(secondRun.calls[suite.Two].payload.model, suite.CampaignBModels.main);
      assert.equal(secondRun.calls[suite.Two].payload.temperature, suite.CampaignBSampling.main.temperature);
      assert.equal(secondRun.calls[suite.Two].payload.min_p, suite.CampaignBSampling.main.minP);
    } finally {
      fixture.store.close();
    }
  });
});

const WAVE3_TASK2_SUITE = Object.freeze({
  Zero: 0,
  One: 1,
  Two: 2,
  Three: 3,
  Four: 4,
  Five: 5,
  Six: 6,
  NotNumber: 123,
  EmptyText: '',
  BlankText: '   \n\t  ',
  LeadIn: '[Scene opens.]',
  Separator: '\n\n',
  LineSep: '\n',
  Model: 'openai/gpt-4.1',
  CampaignId: 'camp-wave3-task2',
  Reserve: 1000,
  OpeningUser: 'Frost enters.',
  FirstAssistant: 'Rain falls.',
  SecondAssistant: 'Thunder rolls.',
  FirstUser: 'Frost nods.',
  SecondUser: 'Frost sits.',
  FinalUser: 'Frost asks about the ledger.',
  BadRole: 'director',
  NarrationTag: 'narration',
  UpperOpenTag: '<NARRATION>',
  MixedCloseTag: '</NaRrAtIoN   >',
  AttrOpenTag: '<narration note="a>b">',
  SplitTagChunks: Object.freeze(['<narrat', 'ion>\n@Slaver: "Pay up."</nar', 'ration>']),
  SplitExpectedVisible: '@Slaver: "Pay up."',
  SplitExpectedPrefix: '@Slaver:',
  AttrExpectedVisible: 'Hello',
  AttrRawBody: '\nHello</narration>',
  NonTargetAndHeart: '<notnarration>ok</notnarration> <3',
  LeadingSpaces: '  \nHello',
  MidTagChunks: Object.freeze(['First line.', '<narration>\nSecond line.</narration>']),
  MidTagExpected: 'First line.\nSecond line.',
  TruncatedTailChunks: Object.freeze(['Hello <nar']),
  TruncatedTailExpected: 'Hello ',
  WhitespaceOnlyTagChunks: Object.freeze(['<narration>\n   </narration>']),
  FallbackTaggedText: '<narration>\nFallback line.</narration>',
  FallbackExpected: 'Fallback line.',
  BadTagEmpty: '',
  BadTagDigit: '1bad',
  BadTagSpace: 'bad tag',
  ThoughtsTag: 'thoughts',
  ReplyTag: 'reply',
  NextTag: 'next',
  SceneStateAfterKey: 'sceneStateAfter',
  MindPacketKey: 'mindPacket',
  ColletteSecret: 'COLLETTE_PRIVATE_SECRET',
  LizeSecretOne: 'LIZE_OLDER_SECRET',
  LizeSecretTwo: 'LIZE_LATEST_SECRET',
  LizeNext: 'frost',
  SlaverName: 'Slaver',
  PaddedSlaverName: '  Slaver  ',
  SlaverLine: '"Pay up."',
  OpeningScenery: 'Iron chains rattle.',
  WrappedOpeningScenery: '<narration>\nIron chains rattle.\n</narration>',
  ReturnScenery: 'Wind whips dust.',
  FrostArrival: 'Frost steps near the wagon.',
  FrostQuestion: 'Frost asks the price.',
  LizeFirstLine: '"Watch his hands."',
  LizeSecondLine: '"Nine gold is steep."',
  ColletteLine: '"Keep moving."',
  TurnIds: Object.freeze(['t1', 't2', 't3', 't4', 't5']),
  BeatIds: Object.freeze(['b1', 'b2', 'b3', 'b4', 'b5', 'b6', 'b7']),
  LocationInn: 'Inn',
  TimeDusk: 'Dusk',
  LargeMaxTurns: 10,
  BadFlag: 'yes',
});

describe('Wave 3 Task 2 Engine Primitives', () => {
  it('HistoryMessages.normalize and appendFinalUser validate, drop blanks, merge, prepend lead-in, and freeze without mutating', () => {
    const suite = WAVE3_TASK2_SUITE;
    const rawHistory = Object.freeze([
      Object.freeze({ role: TurnRole.Assistant, content: suite.BlankText }),
      Object.freeze({ role: TurnRole.Assistant, content: `  ${suite.FirstAssistant}  ` }),
      Object.freeze({ role: TurnRole.Assistant, content: suite.SecondAssistant }),
      Object.freeze({ role: TurnRole.User, content: suite.FirstUser }),
      Object.freeze({ role: TurnRole.User, content: suite.EmptyText }),
      Object.freeze({ role: TurnRole.User, content: suite.SecondUser }),
    ]);

    const normalized = HistoryMessages.normalize(rawHistory, {
      openingLeadIn: suite.LeadIn,
      sectionSeparator: suite.Separator,
    });
    assert.equal(Array.isArray(normalized), true);
    assert.equal(Object.isFrozen(normalized), false);
    assert.deepEqual(normalized, [
      { role: TurnRole.User, content: suite.LeadIn },
      { role: TurnRole.Assistant, content: `${suite.FirstAssistant}${suite.Separator}${suite.SecondAssistant}` },
      { role: TurnRole.User, content: `${suite.FirstUser}${suite.Separator}${suite.SecondUser}` },
    ]);

    const snapshot = structuredClone(normalized);
    const appended = HistoryMessages.appendFinalUser(normalized, suite.FinalUser, {
      sectionSeparator: suite.Separator,
    });
    assert.deepEqual(normalized, snapshot);
    assert.equal(Object.isFrozen(appended), true);
    assert.equal(Object.isFrozen(appended.historyMessages), true);
    assert.equal(appended.historyMessages.every((entry) => Object.isFrozen(entry)), true);
    assert.deepEqual(appended.historyMessages, [
      { role: TurnRole.User, content: suite.LeadIn },
      { role: TurnRole.Assistant, content: `${suite.FirstAssistant}${suite.Separator}${suite.SecondAssistant}` },
    ]);
    assert.equal(
      appended.finalUserContent,
      `${suite.FirstUser}${suite.Separator}${suite.SecondUser}${suite.Separator}${suite.FinalUser}`,
    );

    const trailingAssistantOnly = [{ role: TurnRole.Assistant, content: suite.FirstAssistant }];
    const appendedAfterAssistant = HistoryMessages.appendFinalUser(trailingAssistantOnly, suite.FinalUser, {
      sectionSeparator: suite.Separator,
    });
    assert.deepEqual(appendedAfterAssistant.historyMessages, trailingAssistantOnly);
    assert.equal(appendedAfterAssistant.finalUserContent, suite.FinalUser);

    assert.throws(
      () => HistoryMessages.normalize(suite.OpeningUser, { openingLeadIn: suite.LeadIn, sectionSeparator: suite.Separator }),
      TypeError,
    );
    assert.throws(
      () => HistoryMessages.normalize([], null),
      TypeError,
    );
    assert.throws(
      () => HistoryMessages.normalize([], { openingLeadIn: suite.NotNumber, sectionSeparator: suite.Separator }),
      TypeError,
    );
    assert.throws(
      () => HistoryMessages.normalize([], { openingLeadIn: suite.LeadIn, sectionSeparator: suite.NotNumber }),
      TypeError,
    );
    assert.throws(
      () => HistoryMessages.normalize([null], { openingLeadIn: suite.LeadIn, sectionSeparator: suite.Separator }),
      TypeError,
    );
    assert.throws(
      () => HistoryMessages.normalize([{ role: suite.NotNumber, content: suite.FirstUser }], { openingLeadIn: suite.LeadIn, sectionSeparator: suite.Separator }),
      TypeError,
    );
    assert.throws(
      () => HistoryMessages.normalize([{ role: suite.BadRole, content: suite.FirstUser }], { openingLeadIn: suite.LeadIn, sectionSeparator: suite.Separator }),
      RangeError,
    );
    assert.throws(
      () => HistoryMessages.normalize([{ role: TurnRole.User, content: suite.NotNumber }], { openingLeadIn: suite.LeadIn, sectionSeparator: suite.Separator }),
      TypeError,
    );
    assert.throws(
      () => HistoryMessages.appendFinalUser(suite.OpeningUser, suite.FinalUser, { sectionSeparator: suite.Separator }),
      TypeError,
    );
    assert.throws(
      () => HistoryMessages.appendFinalUser([], suite.NotNumber, { sectionSeparator: suite.Separator }),
      TypeError,
    );
    assert.throws(
      () => HistoryMessages.appendFinalUser([], suite.FinalUser, { sectionSeparator: suite.NotNumber }),
      TypeError,
    );
  });

  it('ReplyStream supports pass-through mode, wrapper-tag stripping across chunks, and validation', async () => {
    const suite = WAVE3_TASK2_SUITE;

    /**
     * @param {{chunks?: readonly string[], result?: object}} [options]
     * @returns {{stream: (requestOptions: object) => Promise<object>}}
     */
    const makeStreamClient = ({ chunks = [], result = {} } = {}) => ({
      /**
       * @param {{onDelta: (chunk: string) => Promise<void>}} requestOptions
       * @returns {Promise<object>}
       * @throws {TypeError}
       */
      async stream(requestOptions) {
        for (const chunk of chunks) {
          await requestOptions.onDelta(chunk);
        }
        return result;
      },
    });

    /**
     * @param {object} overrides
     * @returns {Promise<Readonly<{raw: string, visible: string, truncated: boolean, spendId: string | null}>>}
     * @throws {TypeError | RangeError | Error}
     */
    const runStream = (overrides) => {
      return ReplyStream.run({
        model: suite.Model,
        messages: [],
        replyReserve: suite.Reserve,
        client: makeStreamClient(),
        signal: null,
        onDelta: null,
        stage: SpendStage.Composer,
        campaignId: suite.CampaignId,
        ...overrides,
      });
    };

    const rawDeltas = [];
    const passThrough = await runStream({
      client: makeStreamClient({ chunks: [suite.EmptyText, suite.FirstAssistant, suite.SecondAssistant] }),
      onDelta: (chunk) => {
        rawDeltas.push(chunk);
      },
      splitterOptions: null,
      stripWrapperTag: null,
    });
    assert.deepEqual(rawDeltas, [suite.FirstAssistant, suite.SecondAssistant]);
    assert.equal(passThrough.raw, `${suite.FirstAssistant}${suite.SecondAssistant}`);
    assert.equal(passThrough.visible, passThrough.raw);

    const passThroughFallback = await runStream({
      client: makeStreamClient({ result: { text: suite.FallbackExpected } }),
    });
    assert.equal(passThroughFallback.raw, suite.FallbackExpected);
    assert.equal(passThroughFallback.visible, suite.FallbackExpected);

    const strippedDeltas = [];
    const splitTagResult = await runStream({
      client: makeStreamClient({ chunks: suite.SplitTagChunks }),
      onDelta: (chunk) => {
        strippedDeltas.push(chunk);
      },
      splitterOptions: null,
      stripWrapperTag: suite.NarrationTag,
    });
    assert.equal(strippedDeltas[suite.Zero].startsWith(suite.SplitExpectedPrefix), true);
    assert.equal(strippedDeltas.join(suite.EmptyText), suite.SplitExpectedVisible);
    assert.equal(splitTagResult.visible, suite.SplitExpectedVisible);
    assert.equal(splitTagResult.raw, suite.SplitTagChunks.join(suite.EmptyText));

    const attrResult = await runStream({
      client: makeStreamClient({ chunks: [suite.AttrOpenTag, suite.AttrRawBody] }),
      stripWrapperTag: suite.NarrationTag,
    });
    assert.equal(attrResult.visible, suite.AttrExpectedVisible);

    const mixedCaseAndPassThrough = await runStream({
      client: makeStreamClient({
        chunks: [suite.UpperOpenTag, suite.LineSep, suite.NonTargetAndHeart, suite.MixedCloseTag],
      }),
      stripWrapperTag: suite.NarrationTag,
    });
    assert.equal(mixedCaseAndPassThrough.visible, suite.NonTargetAndHeart);

    const untaggedSpaces = await runStream({
      client: makeStreamClient({ chunks: [suite.LeadingSpaces] }),
      stripWrapperTag: suite.NarrationTag,
    });
    assert.equal(untaggedSpaces.visible, suite.LeadingSpaces);

    const midStreamTag = await runStream({
      client: makeStreamClient({ chunks: suite.MidTagChunks }),
      stripWrapperTag: suite.NarrationTag,
    });
    assert.equal(midStreamTag.visible, suite.MidTagExpected);

    const truncatedTail = await runStream({
      client: makeStreamClient({ chunks: suite.TruncatedTailChunks }),
      stripWrapperTag: suite.NarrationTag,
    });
    assert.equal(truncatedTail.visible, suite.TruncatedTailExpected);

    const emptyAfterTag = await runStream({
      client: makeStreamClient({ chunks: suite.WhitespaceOnlyTagChunks }),
      stripWrapperTag: suite.NarrationTag,
    });
    assert.equal(emptyAfterTag.visible, suite.EmptyText);

    const fallbackStrip = await runStream({
      client: makeStreamClient({ result: { text: suite.FallbackTaggedText } }),
      stripWrapperTag: suite.NarrationTag,
    });
    assert.equal(fallbackStrip.raw, suite.FallbackTaggedText);
    assert.equal(fallbackStrip.visible, suite.FallbackExpected);

    await assert.rejects(
      () => runStream({
        splitterOptions: { visibleTag: suite.ReplyTag },
        stripWrapperTag: suite.NarrationTag,
      }),
      RangeError,
    );
    await assert.rejects(
      () => runStream({ stripWrapperTag: suite.NotNumber }),
      TypeError,
    );
    for (const badTag of [suite.BadTagEmpty, suite.BadTagDigit, suite.BadTagSpace]) {
      await assert.rejects(
        () => runStream({ stripWrapperTag: badTag }),
        RangeError,
      );
    }
    await assert.rejects(
      () => runStream({
        client: makeStreamClient({ chunks: [suite.NotNumber] }),
        stripWrapperTag: null,
      }),
      TypeError,
    );
  });

  it('WitnessFilter includeOwnMindPacket isolates other characters mindPackets and preserves default omission', () => {
    const suite = WAVE3_TASK2_SUITE;
    const fixture = createWorldFixture();
    try {
      const turns = [
        {
          id: suite.TurnIds[suite.Zero],
          seq: suite.One,
          role: TurnRole.Assistant,
          mode: TurnMode.Normal,
          sceneNumber: suite.One,
          sceneStateAfter: { location: suite.LocationInn, day: suite.One, timeLabel: suite.TimeDusk },
          beats: [
            {
              id: suite.BeatIds[suite.Zero],
              seq: suite.One,
              speakerType: SpeakerType.Character,
              characterId: fixture.collette.id,
              speakerName: fixture.collette.name,
              text: suite.ColletteLine,
              witnessIds: [fixture.lize.id, fixture.collette.id],
              mindPacket: { thoughts: suite.ColletteSecret, next: fixture.lize.slug },
            },
            {
              id: suite.BeatIds[suite.One],
              seq: suite.Two,
              speakerType: SpeakerType.Character,
              characterId: fixture.lize.id,
              speakerName: fixture.lize.name,
              text: suite.LizeFirstLine,
              witnessIds: [fixture.lize.id, fixture.collette.id],
              mindPacket: { thoughts: suite.LizeSecretOne, next: suite.LizeNext },
            },
          ],
        },
      ];

      const defaultFiltered = WitnessFilter.selectWitnessedBeats({
        turns,
        characterId: fixture.lize.id,
        maxTurns: suite.LargeMaxTurns,
      });
      assert.equal(Object.hasOwn(defaultFiltered[suite.Zero], suite.SceneStateAfterKey), false);
      assert.equal(Object.hasOwn(defaultFiltered[suite.Zero].beats[suite.Zero], suite.MindPacketKey), false);

      const withMindPacket = WitnessFilter.selectWitnessedBeats({
        turns,
        characterId: fixture.lize.id,
        maxTurns: suite.LargeMaxTurns,
        includeOwnMindPacket: true,
      });
      assert.deepEqual(withMindPacket[suite.Zero].sceneStateAfter, {
        location: suite.LocationInn,
        day: suite.One,
        timeLabel: suite.TimeDusk,
      });
      assert.equal(withMindPacket[suite.Zero].beats[suite.Zero].mindPacket, null);
      assert.equal(Object.isFrozen(withMindPacket[suite.Zero].beats[suite.One].mindPacket), true);
      assert.deepEqual(withMindPacket[suite.Zero].beats[suite.One].mindPacket, {
        thoughts: suite.LizeSecretOne,
        next: suite.LizeNext,
      });
      assert.equal(JSON.stringify(withMindPacket).includes(suite.ColletteSecret), false);

      assert.throws(
        () => WitnessFilter.selectWitnessedBeats({
          turns,
          characterId: fixture.lize.id,
          maxTurns: suite.LargeMaxTurns,
          includeOwnMindPacket: suite.BadFlag,
        }),
        TypeError,
      );
    } finally {
      fixture.store.close();
    }
  });

  it('HistoryWindow.buildMessages keeps Narrator and walk-ons together in assistant role for Ensemble mode', () => {
    const suite = WAVE3_TASK2_SUITE;
    const settings = HistoryWindow.Settings;
    const fixture = createWorldFixture();
    try {
      const witnessIds = [fixture.frost.id, fixture.lize.id];
      const storedTurns = seedHistoryTurns(fixture, [
        historyTurnRow({
          role: TurnRole.User,
          beats: [historyBeat(SpeakerType.Player, fixture.frost, suite.FrostArrival)],
          witnessIds,
        }),
        historyTurnRow({
          role: TurnRole.Assistant,
          beats: [
            historyBeat(SpeakerType.Narrator, null, suite.WrappedOpeningScenery),
            {
              speakerType: SpeakerType.Character,
              characterId: null,
              speakerName: suite.PaddedSlaverName,
              text: suite.SlaverLine,
            },
            historyBeat(SpeakerType.Narrator, null, suite.BlankText),
            historyBeat(SpeakerType.Narrator, null, suite.ReturnScenery),
            historyBeat(SpeakerType.Character, fixture.lize, suite.LizeFirstLine),
          ],
          witnessIds,
        }),
      ]);

      const expectedRunBody = [
        suite.OpeningScenery,
        `${settings.WalkOnPrefix}${suite.SlaverName}${settings.DirectiveSeparator}${suite.SlaverLine}`,
        `${settings.NarratorReturnPrefix}${suite.ReturnScenery}`,
      ].join(settings.ParagraphSeparator);

      const taglessResult = HistoryWindow.buildMessages({
        turns: storedTurns,
        maxTurns: suite.LargeMaxTurns,
        budget: createHistoryBudget(null),
        onlyNarratorAssistant: true,
        wrapAssistantNarration: false,
      });
      assert.deepEqual(taglessResult.messages, [
        { role: TurnRole.User, content: HistoryMessageText.speakerLine(fixture.frost.name, suite.FrostArrival) },
        { role: TurnRole.Assistant, content: expectedRunBody },
        { role: TurnRole.User, content: HistoryMessageText.speakerLine(fixture.lize.name, suite.LizeFirstLine) },
      ]);

      const wrappedResult = HistoryWindow.buildMessages({
        turns: storedTurns,
        maxTurns: suite.LargeMaxTurns,
        budget: createHistoryBudget(null),
        onlyNarratorAssistant: true,
        wrapAssistantNarration: true,
      });
      assert.equal(wrappedResult.messages[suite.One].content, HistoryMessageText.narration(expectedRunBody));

      const blankWalkOnNameResult = HistoryWindow.buildMessages({
        turns: [
          {
            seq: suite.One,
            role: TurnRole.Assistant,
            sceneNumber: suite.One,
            beats: [
              {
                seq: suite.One,
                speakerType: SpeakerType.Character,
                characterId: null,
                speakerName: suite.BlankText,
                text: suite.OpeningScenery,
              },
            ],
          },
        ],
        maxTurns: suite.LargeMaxTurns,
        budget: createHistoryBudget(null),
        onlyNarratorAssistant: true,
        wrapAssistantNarration: false,
      });
      assert.deepEqual(blankWalkOnNameResult.messages, [
        { role: TurnRole.User, content: settings.OpeningLeadIn },
        { role: TurnRole.Assistant, content: suite.OpeningScenery },
      ]);
    } finally {
      fixture.store.close();
    }
  });

  it('HistoryWindow.buildMessages character mode formats latest vs older own beats, merges non-self user beats, and enforces budget & conflict guards', () => {
    const suite = WAVE3_TASK2_SUITE;
    const settings = HistoryWindow.Settings;
    const fixture = createWorldFixture();
    try {
      const bothWitness = [fixture.frost.id, fixture.lize.id, fixture.collette.id];
      const turns = [
        {
          id: suite.TurnIds[suite.Zero],
          seq: suite.One,
          role: TurnRole.Assistant,
          mode: TurnMode.Normal,
          sceneNumber: suite.One,
          beats: [
            {
              id: suite.BeatIds[suite.Zero],
              seq: suite.One,
              speakerType: SpeakerType.Character,
              characterId: fixture.lize.id,
              speakerName: fixture.lize.name,
              text: suite.LizeFirstLine,
              witnessIds: bothWitness,
              mindPacket: { thoughts: suite.LizeSecretOne, next: suite.LizeNext },
            },
            {
              id: suite.BeatIds[suite.One],
              seq: suite.Two,
              speakerType: SpeakerType.Narrator,
              characterId: null,
              speakerName: SpeakerType.label(SpeakerType.Narrator),
              text: suite.OpeningScenery,
              witnessIds: bothWitness,
              mindPacket: null,
            },
          ],
        },
        {
          id: suite.TurnIds[suite.One],
          seq: suite.Two,
          role: TurnRole.Assistant,
          mode: TurnMode.Normal,
          sceneNumber: suite.One,
          beats: [
            {
              id: suite.BeatIds[suite.Two],
              seq: suite.One,
              speakerType: SpeakerType.Character,
              characterId: fixture.collette.id,
              speakerName: fixture.collette.name,
              text: suite.ColletteLine,
              witnessIds: [fixture.frost.id, fixture.collette.id],
              mindPacket: { thoughts: suite.ColletteSecret, next: null },
            },
          ],
        },
        {
          id: suite.TurnIds[suite.Two],
          seq: suite.Three,
          role: TurnRole.User,
          mode: TurnMode.Normal,
          sceneNumber: suite.One,
          beats: [
            {
              id: suite.BeatIds[suite.Three],
              seq: suite.One,
              speakerType: SpeakerType.Player,
              characterId: fixture.frost.id,
              speakerName: fixture.frost.name,
              text: suite.FrostQuestion,
              witnessIds: bothWitness,
              mindPacket: null,
            },
          ],
        },
        {
          id: suite.TurnIds[suite.Three],
          seq: suite.Four,
          role: TurnRole.Assistant,
          mode: TurnMode.Normal,
          sceneNumber: suite.One,
          beats: [
            {
              id: suite.BeatIds[suite.Four],
              seq: suite.One,
              speakerType: SpeakerType.Character,
              characterId: null,
              speakerName: suite.SlaverName,
              text: suite.SlaverLine,
              witnessIds: bothWitness,
              mindPacket: null,
            },
            {
              id: suite.BeatIds[suite.Five],
              seq: suite.Two,
              speakerType: SpeakerType.Character,
              characterId: fixture.collette.id,
              speakerName: fixture.collette.name,
              text: suite.ColletteLine,
              witnessIds: bothWitness,
              mindPacket: { thoughts: suite.ColletteSecret, next: null },
            },
            {
              id: suite.BeatIds[suite.Six],
              seq: suite.Three,
              speakerType: SpeakerType.Character,
              characterId: fixture.lize.id,
              speakerName: fixture.lize.name,
              text: suite.LizeSecondLine,
              witnessIds: bothWitness,
              mindPacket: { thoughts: suite.LizeSecretTwo, next: null },
            },
          ],
        },
      ];

      assert.throws(
        () => HistoryWindow.buildMessages({
          turns,
          characterId: fixture.lize.id,
          maxTurns: suite.LargeMaxTurns,
          budget: createHistoryBudget(null),
          onlyNarratorAssistant: true,
        }),
        RangeError,
      );
      assert.throws(
        () => HistoryWindow.buildMessages({
          turns,
          characterId: fixture.lize.id,
          maxTurns: suite.LargeMaxTurns,
          budget: createHistoryBudget(null),
          wrapAllAssistantBeats: true,
        }),
        RangeError,
      );
      assert.throws(
        () => HistoryWindow.buildMessages({
          turns,
          characterId: suite.NotNumber,
          maxTurns: suite.LargeMaxTurns,
          budget: createHistoryBudget(null),
        }),
        TypeError,
      );
      assert.throws(
        () => HistoryWindow.buildMessages({
          turns,
          characterId: suite.BlankText,
          maxTurns: suite.LargeMaxTurns,
          budget: createHistoryBudget(null),
        }),
        RangeError,
      );

      const fullResult = HistoryWindow.buildMessages({
        turns,
        characterId: fixture.lize.id,
        maxTurns: suite.LargeMaxTurns,
        budget: createHistoryBudget(null),
      });
      const expectedMergedUser = [
        HistoryMessageText.speakerLine(SpeakerType.label(SpeakerType.Narrator), suite.OpeningScenery),
        HistoryMessageText.speakerLine(fixture.frost.name, suite.FrostQuestion),
        HistoryMessageText.speakerLine(suite.SlaverName, suite.SlaverLine),
        HistoryMessageText.speakerLine(fixture.collette.name, suite.ColletteLine),
      ].join(settings.ParagraphSeparator);
      const expectedLatestLize = [
        `<${suite.ThoughtsTag}>${suite.LizeSecretTwo}</${suite.ThoughtsTag}>`,
        `<${suite.ReplyTag}>${suite.LizeSecondLine}</${suite.ReplyTag}>`,
        `<${suite.NextTag}>${settings.NextNone}</${suite.NextTag}>`,
      ].join(settings.LineSeparator);
      assert.deepEqual(fullResult.messages, [
        { role: TurnRole.User, content: settings.OpeningLeadIn },
        { role: TurnRole.Assistant, content: `<${suite.ReplyTag}>${suite.LizeFirstLine}</${suite.ReplyTag}>` },
        { role: TurnRole.User, content: expectedMergedUser },
        { role: TurnRole.Assistant, content: expectedLatestLize },
      ]);
      assert.equal(fullResult.turnCount, suite.Three);
      assert.equal(JSON.stringify(fullResult.messages).includes(suite.LizeSecretOne), false);
      assert.equal(JSON.stringify(fullResult.messages).includes(suite.ColletteSecret), false);

      const emptyThoughtsAndNullPacketTurns = [
        {
          ...turns[suite.Three],
          beats: [
            {
              ...turns[suite.Three].beats[suite.Two],
              mindPacket: { thoughts: suite.BlankText, next: suite.LizeNext },
            },
          ],
        },
      ];
      const emptyThoughtsResult = HistoryWindow.buildMessages({
        turns: emptyThoughtsAndNullPacketTurns,
        characterId: fixture.lize.id,
        maxTurns: suite.LargeMaxTurns,
        budget: createHistoryBudget(null),
      });
      assert.deepEqual(emptyThoughtsResult.messages, [
        { role: TurnRole.User, content: settings.OpeningLeadIn },
        {
          role: TurnRole.Assistant,
          content: [
            `<${suite.ReplyTag}>${suite.LizeSecondLine}</${suite.ReplyTag}>`,
            `<${suite.NextTag}>${suite.LizeNext}</${suite.NextTag}>`,
          ].join(settings.LineSeparator),
        },
      ]);

      const nullPacketResult = HistoryWindow.buildMessages({
        turns: [
          {
            ...turns[suite.Three],
            beats: [
              {
                ...turns[suite.Three].beats[suite.Two],
                mindPacket: null,
              },
            ],
          },
        ],
        characterId: fixture.lize.id,
        maxTurns: suite.LargeMaxTurns,
        budget: createHistoryBudget(null),
      });
      assert.deepEqual(nullPacketResult.messages, [
        { role: TurnRole.User, content: settings.OpeningLeadIn },
        { role: TurnRole.Assistant, content: `<${suite.ReplyTag}>${suite.LizeSecondLine}</${suite.ReplyTag}>` },
      ]);

      const lastTurnOnlyUserContent = [
        HistoryMessageText.speakerLine(suite.SlaverName, suite.SlaverLine),
        HistoryMessageText.speakerLine(fixture.collette.name, suite.ColletteLine),
      ].join(settings.ParagraphSeparator);
      const tightBudgetLimit = lastTurnOnlyUserContent.length + expectedLatestLize.length;
      const budgetedResult = HistoryWindow.buildMessages({
        turns,
        characterId: fixture.lize.id,
        maxTurns: suite.LargeMaxTurns,
        budget: createHistoryBudget(tightBudgetLimit),
      });
      assert.deepEqual(budgetedResult.messages, [
        { role: TurnRole.User, content: lastTurnOnlyUserContent },
        { role: TurnRole.Assistant, content: expectedLatestLize },
      ]);
      assert.equal(budgetedResult.turnCount, suite.One);
    } finally {
      fixture.store.close();
    }
  });
});

describe('Wave 3 Task 3: Tagless Narrator & clean story stream', () => {
  const TASK_THREE_SUITE = Object.freeze({
    CampaignId: 'task-three-narrator-campaign',
    Premise: 'An iron dockside ward.',
    StyleNotes: 'Rich third-person past prose.',
    PlayerName: 'Frost',
    SceneStateText: 'Dockside Hall | Day 1, Evening | Public\nSituation: Rain drums on the slate roof.',
    ActiveEncountersText: 'slaver-1 (Slaver): sharp-eyed, impatient',
    GlossaryText: 'Iron Bell: Curfew bell rung at ninth hour.',
    StoryStateText: 'Lize is quartermaster at the hall.',
    ThisTurn: 'Frost: "Nine gold, then?"',
    Direction: 'Have the slaver press his terms while rain beats the shutters.',
    ClockLine: 'Time: Day 1, Night (was Evening)',
    StyleText: 'Taut atmosphere.',
    Model: 'openai/gpt-4.1',
    StreamType: 'stream',
    ReplyReserve: 2500,
    ChunkSize: 6,
    SystemIndex: 0,
    FinalOffset: -1,
    SecondIndex: 1,
    ExpectedMessagesTwo: 2,
    One: 1,
    TaglessReply: 'Lantern light pooled across the threshold. A kettle hissed from the hearth.',
    WrappedInlineReply: '<narration>@Slaver: "Nine."</narration>',
    WrappedWalkOnReply: '<narration>\n@Slaver: "Nine."\n</narration>',
    StrippedWalkOnReply: '@Slaver: "Nine."',
    EarlyClosedReply: '<narration>\nThe fire burned low.\n</narration>\n\n@Laura: "Third bell."',
    StrippedEarlyClosedReply: 'The fire burned low.\n\n\n@Laura: "Third bell."',
    WalkOnPrefix: '@Slaver:',
    TruncatedClosePrefixReply: 'Lantern light pooled.</nar',
    TruncatedCloseNewlineReply: 'Lantern light pooled.\n</narration',
    TruncatedCloseExpected: 'Lantern light pooled.',
    TruncatedOpenShortReply: '<nar',
    TruncatedOpenFullReply: '<narration',
    TruncatedAttrOpenChunk: '<narration class="x',
    TruncatedAttrBodyChunk: 'Lantern light',
    LiteralOpenBracketReply: 'Lantern light <',
    ZeroCount: 0,
    LegacyNarrationOne: '<narration>\nRain hammered the shutters while a clerk locked the ledger.\n</narration>',
    CleanNarrationOne: 'Rain hammered the shutters while a clerk locked the ledger.',
    WalkOnBeatText: 'The barkeep wiped a tin mug dry. "Last call," he muttered.',
    NarratorReturnText: 'Thunder rolled over the slate roof.',
    UserTurnOneText: 'Frost: I step inside the hall.',
    UserTurnTwoText: 'Frost: I nod to the barkeep.',
    DisallowedFinalTags: Object.freeze([
      '<this_turn>',
      '<direction>',
      '<tone_and_style>',
      '<clock>',
      '<narration>',
      '</narration>',
      '<scene_state>',
      '<active_encounters>',
      '<glossary>',
      '<story_state>',
    ]),
    SoloRuleTarget: '3–5 full, lively paragraphs',
    EnsembleRuleTarget: '2–3 full, lively paragraphs',
    EnsembleWalkOnRuleFragment: 'including recurring walk-ons like an innkeeper or slaver',
    SoloWrongPastTense: 'WRONG: As Frost stepped inside, Frost\'s eyes scanned the booth.',
    SoloRightPastTense: 'RIGHT: Rain ticked against the streaked glass as the back door swung shut.',
    WalkOnName: 'Barkeep',
    ExpectedWalkOnDirective: '@Barkeep: The barkeep wiped a tin mug dry. "Last call," he muttered.',
    ExpectedReturnDirective: '@: Thunder rolled over the slate roof.',
    DirectorReplyTurnTwo: [
      '<scene changed="no">Dockside Hall | day 1 | Evening | public</scene>',
      '<situation>Rain drums outside.</situation>',
      '<input>player</input>',
      '<present>frost, lize</present>',
      '<remote></remote>',
      '<encounter accepted="no"></encounter>',
      '<pacing>narrator_only</pacing>',
      '<narrator>The barkeep answers while thunder rolls.</narrator>',
      '<style>none</style>',
    ].join(Narrator.Settings.LineSeparator),
  });

  it('places state blocks in system, keeps [Stage note] + unwrapped thisTurn in final user, and enforces Third-Person Past targets', () => {
    const suite = TASK_THREE_SUITE;
    const soloMessages = Narrator.buildMessages({
      campaign: { id: suite.CampaignId, premise: suite.Premise, styleNotes: suite.StyleNotes },
      campaignType: CampaignType.Solo,
      playerName: suite.PlayerName,
      sceneStateText: suite.SceneStateText,
      activeEncountersText: suite.ActiveEncountersText,
      glossaryText: suite.GlossaryText,
      thisTurn: suite.ThisTurn,
      styleText: suite.StyleText,
      clockLine: suite.ClockLine,
      direction: suite.Direction,
    });
    assert.equal(soloMessages.length, suite.ExpectedMessagesTwo);
    const soloSystem = soloMessages[suite.SystemIndex].content;
    const soloUser = soloMessages.at(suite.FinalOffset).content;
    assert.equal(soloSystem.includes(`<${Narrator.Settings.Tag.SceneState}>`), true);
    assert.equal(soloSystem.includes(`<${Narrator.Settings.Tag.ActiveEncounters}>`), true);
    assert.equal(soloSystem.includes(`<${Narrator.Settings.Tag.Glossary}>`), true);
    assert.equal(soloSystem.includes(suite.SoloRuleTarget), true);
    assert.equal(soloSystem.includes(suite.SoloWrongPastTense), true);
    assert.equal(soloSystem.includes(suite.SoloRightPastTense), true);
    assert.equal(soloUser.startsWith(Narrator.Settings.StageNoteOpen), true);
    assert.equal(
      soloUser.endsWith(`${Narrator.Settings.StageNoteClose}${Narrator.Settings.SectionSeparator}${suite.ThisTurn}`),
      true,
    );
    assert.equal(soloUser.includes(`${Narrator.Settings.IntentPrefix}${suite.Direction}`), true);
    assert.equal(soloUser.includes(suite.ClockLine), true);
    for (const disallowedTag of suite.DisallowedFinalTags) {
      assert.equal(soloUser.includes(disallowedTag), false);
    }

    const ensembleMessages = Narrator.buildMessages({
      campaign: { id: suite.CampaignId, premise: suite.Premise, styleNotes: suite.StyleNotes },
      campaignType: CampaignType.Ensemble,
      playerName: suite.PlayerName,
      glossaryText: suite.GlossaryText,
      storyState: suite.StoryStateText,
      thisTurn: suite.ThisTurn,
      direction: suite.Direction,
    });
    const ensembleSystem = ensembleMessages[suite.SystemIndex].content;
    const ensembleUser = ensembleMessages.at(suite.FinalOffset).content;
    assert.equal(ensembleSystem.includes(`<${Narrator.Settings.Tag.Glossary}>`), true);
    assert.equal(ensembleSystem.includes(`<${Narrator.Settings.Tag.StoryState}>`), true);
    assert.equal(ensembleSystem.includes(suite.EnsembleRuleTarget), true);
    assert.equal(ensembleSystem.includes(suite.EnsembleWalkOnRuleFragment), true);
    assert.equal(
      ensembleUser.endsWith(`${Narrator.Settings.StageNoteClose}${Narrator.Settings.SectionSeparator}${suite.ThisTurn}`),
      true,
    );
    for (const disallowedTag of suite.DisallowedFinalTags) {
      assert.equal(ensembleUser.includes(disallowedTag), false);
    }
  });

  it('streams tagless prose immediately and strips stray or early-closed <narration> tags with full delta parity', async () => {
    const suite = TASK_THREE_SUITE;
    const { client } = createScriptedClient([
      { type: suite.StreamType, chunkSize: suite.ChunkSize, text: suite.TaglessReply },
      { type: suite.StreamType, chunkSize: suite.ChunkSize, text: suite.WrappedInlineReply },
      { type: suite.StreamType, chunkSize: suite.ChunkSize, text: suite.WrappedWalkOnReply },
      { type: suite.StreamType, chunkSize: suite.ChunkSize, text: suite.EarlyClosedReply },
    ]);

    const cases = [
      { expected: suite.TaglessReply, exactRawDeltas: true, startsWithPrefix: null },
      { expected: suite.StrippedWalkOnReply, exactRawDeltas: true, startsWithPrefix: suite.WalkOnPrefix },
      { expected: suite.StrippedWalkOnReply, exactRawDeltas: false, startsWithPrefix: suite.WalkOnPrefix },
      { expected: suite.StrippedEarlyClosedReply, exactRawDeltas: false, startsWithPrefix: null },
    ];
    for (const streamCase of cases) {
      const streamedDeltas = [];
      const result = await Narrator.narrate({
        campaign: { id: suite.CampaignId, premise: suite.Premise },
        thisTurn: suite.ThisTurn,
        model: suite.Model,
        replyReserve: suite.ReplyReserve,
        client,
        onDelta: (deltaChunk) => {
          streamedDeltas.push(deltaChunk);
        },
      });
      const joinedDeltas = streamedDeltas.join(Narrator.Settings.EmptyText);
      assert.equal(result.narration, streamCase.expected);
      assert.equal(streamCase.exactRawDeltas ? joinedDeltas : joinedDeltas.trim(), result.narration);
      if (streamCase.startsWithPrefix !== null) {
        assert.equal(joinedDeltas.startsWith(streamCase.startsWithPrefix), true);
      }
      assert.equal(result.narration.includes(`<${Narrator.Settings.Tag.Narration}>`), false);
      assert.equal(result.narration.includes(`</${Narrator.Settings.Tag.Narration}>`), false);
    }
  });

  it('drops truncated wrapper-tag fragments at EOF and flushes trailing literal open brackets to onDelta', async () => {
    const suite = TASK_THREE_SUITE;
    const { client: streamedClient } = createScriptedClient([
      { type: suite.StreamType, chunkSize: suite.ChunkSize, text: suite.TruncatedClosePrefixReply },
      { type: suite.StreamType, chunkSize: suite.ChunkSize, text: suite.TruncatedCloseNewlineReply },
      { type: suite.StreamType, chunkSize: suite.ChunkSize, text: suite.TruncatedOpenShortReply },
      { type: suite.StreamType, chunkSize: suite.ChunkSize, text: suite.TruncatedOpenFullReply },
      { type: suite.StreamType, chunkSize: suite.ChunkSize, text: suite.LiteralOpenBracketReply },
    ]);

    const streamedCases = [
      { expected: suite.TruncatedCloseExpected, exactRawDeltas: true },
      { expected: suite.TruncatedCloseExpected, exactRawDeltas: false },
      { expected: Narrator.Settings.EmptyText, exactRawDeltas: true },
      { expected: Narrator.Settings.EmptyText, exactRawDeltas: true },
      { expected: suite.LiteralOpenBracketReply, exactRawDeltas: true },
    ];
    for (const streamCase of streamedCases) {
      const streamedDeltas = [];
      const result = await Narrator.narrate({
        campaign: { id: suite.CampaignId, premise: suite.Premise },
        thisTurn: suite.ThisTurn,
        model: suite.Model,
        replyReserve: suite.ReplyReserve,
        client: streamedClient,
        onDelta: (deltaChunk) => {
          streamedDeltas.push(deltaChunk);
        },
      });
      const joinedDeltas = streamedDeltas.join(Narrator.Settings.EmptyText);
      assert.equal(result.narration, streamCase.expected);
      assert.equal(streamCase.exactRawDeltas ? joinedDeltas : joinedDeltas.trim(), result.narration);
    }

    const attrDeltas = [];
    const attrClient = {
      /**
       * @param {{onDelta: (chunk: string) => Promise<void>}} requestOptions
       * @returns {Promise<Readonly<{text: string, truncated: boolean, spendId: null}>>}
       * @throws {Error}
       */
      async stream({ onDelta }) {
        await onDelta(suite.TruncatedAttrOpenChunk);
        await onDelta(suite.TruncatedAttrBodyChunk);
        return Object.freeze({ text: Narrator.Settings.EmptyText, truncated: true, spendId: null });
      },
    };
    const attrResult = await Narrator.narrate({
      campaign: { id: suite.CampaignId, premise: suite.Premise },
      thisTurn: suite.ThisTurn,
      model: suite.Model,
      replyReserve: suite.ReplyReserve,
      client: attrClient,
      onDelta: (deltaChunk) => {
        attrDeltas.push(deltaChunk);
      },
    });
    assert.equal(attrResult.narration, Narrator.Settings.EmptyText);
    assert.equal(attrDeltas.join(Narrator.Settings.EmptyText), Narrator.Settings.EmptyText);
    assert.equal(attrDeltas.length, suite.ZeroCount);

    const fallbackClient = {
      /**
       * @returns {Promise<Readonly<{text: string, truncated: boolean, spendId: null}>>}
       * @throws {Error}
       */
      async stream() {
        return Object.freeze({ text: suite.TruncatedClosePrefixReply, truncated: true, spendId: null });
      },
    };
    const fallbackResult = await Narrator.narrate({
      campaign: { id: suite.CampaignId, premise: suite.Premise },
      thisTurn: suite.ThisTurn,
      model: suite.Model,
      replyReserve: suite.ReplyReserve,
      client: fallbackClient,
    });
    assert.equal(fallbackResult.narration, suite.TruncatedCloseExpected);
  });

  it('replays stored legacy <narration> beats and Ensemble walk-ons as clean tagless prose into Narrator history', async () => {
    const suite = TASK_THREE_SUITE;
    const fixture = createWorldFixture({ pedantEnabled: false });
    try {
      const { store, campaign, frost } = fixture;
      store.importTurns(campaign.id, [
        {
          role: TurnRole.User,
          mode: TurnMode.Normal,
          rawText: suite.UserTurnOneText,
          sceneNumber: suite.One,
          witnessIds: [frost.id],
          beats: [
            {
              speakerType: SpeakerType.Player,
              characterId: frost.id,
              speakerName: frost.name,
              text: suite.UserTurnOneText,
            },
          ],
        },
        {
          role: TurnRole.Assistant,
          mode: TurnMode.Normal,
          rawText: suite.LegacyNarrationOne,
          sceneNumber: suite.One,
          witnessIds: [frost.id],
          beats: [
            {
              speakerType: SpeakerType.Narrator,
              characterId: null,
              speakerName: SpeakerType.label(SpeakerType.Narrator),
              text: suite.LegacyNarrationOne,
            },
            {
              speakerType: SpeakerType.Character,
              characterId: null,
              speakerName: suite.WalkOnName,
              text: suite.WalkOnBeatText,
            },
            {
              speakerType: SpeakerType.Narrator,
              characterId: null,
              speakerName: SpeakerType.label(SpeakerType.Narrator),
              text: suite.NarratorReturnText,
            },
          ],
        },
      ]);

      const { client, calls } = createScriptedClient([
        { text: suite.DirectorReplyTurnTwo },
        { type: suite.StreamType, chunkSize: suite.ChunkSize, text: suite.TaglessReply },
      ], { store });
      const engine = new TurnEngine({
        store,
        client,
        scribeService: new ScribeService({ store }),
        modelCatalog: createContextCatalog(),
      });
      await engine.runTurn({
        campaignId: campaign.id,
        text: suite.UserTurnTwoText,
        mode: TurnMode.Normal,
      });

      const narratorMessages = calls[suite.SecondIndex].payload.messages;
      NarratorMessageShape.assertAlternates(narratorMessages);
      const assistantHistory = NarratorMessageShape.history(narratorMessages).find(
        (entry) => entry.role === TurnRole.Assistant,
      );
      assert.ok(assistantHistory);
      assert.equal(assistantHistory.content.includes(`<${Narrator.Settings.Tag.Narration}>`), false);
      assert.equal(assistantHistory.content.includes(`</${Narrator.Settings.Tag.Narration}>`), false);
      assert.equal(assistantHistory.content.includes(suite.CleanNarrationOne), true);
      assert.equal(assistantHistory.content.includes(suite.ExpectedWalkOnDirective), true);
      assert.equal(assistantHistory.content.includes(suite.ExpectedReturnDirective), true);
    } finally {
      fixture.store.close();
    }
  });
});

describe('Wave 3 Task 4: State & Intent Director', () => {
  const TASK4_SUITE = Object.freeze({
    ModelId: 'openai/gpt-4.1-mini',
    TurnInput: 'We step up to the counter.',
    SoloPremise: 'A quiet harbor tavern.',
    SoloStyleNotes: 'Warm candlelit prose.',
    ForcedRelation: 'wary',
    EmptyText: '',
    LengthKey: 'length',
    LengthSettingKey: 'Length',
    AttrSettingKey: 'Attr',
    LengthAttrSnippet: 'length=',
    SystemIndex: 0,
    UserIndex: 1,
    FirstIndex: 0,
    SecondIndex: 1,
    ExpectedExplicitDesc: 'sexual activity in vivid physical detail, filtered through the campaign premise and tone',
    ForbiddenExplicitFragment: 'escalating tension',
    ExpectedTensionDesc: 'charged atmosphere, subtext, unspoken stakes, forward dramatic edge',
    ExpectedBanterDesc: 'lively wit, teasing, expressive personality, buoyant back-and-forth',
    EnsembleAgencyPrefix: '12. Player agency: Direct only the world, environment, and NPCs—leave Frost (the player character)\'s dialogue, choices, actions, and inner thoughts to the player. You may refer to Frost (the player character) naturally as the target of NPC attention, speech, or events, and always leave the next player move open.',
    EnsembleYesAndRule: '13. Collaborative "Yes, and": Accept the player\'s stated actions, tone, framing, and player narration immediately as established canon, and direct present cast, walk-ons, and the environment to build forward with concrete reactions, grounded follow-through, or fresh beats that fit the campaign premise and tone.',
    EnsembleForcedWithoutScene: '14. Forced encounter disposition:',
    EnsembleForcedWithScene: '17. Forced encounter disposition:',
    EnsembleNarratorTemplate: '<narrator>{1–2 sentence macro intent note ONLY for room ambience, location shifts, arrivals, or what walk-ons want/press toward (leave empty on tight rapid 1-on-1 exchanges); leave specific gestures, phrasing, and pacing to the Narrator; NEVER put named cast reactions or dialogue here and NEVER write quoted dialogue ("...") or finished prose}</narrator>',
    EnsembleWrongExample: 'WRONG <narrator>: "Nine gold, take it or leave it," the slaver snaps, tapping his thumb against the wax tablet while Mirra glares from the post.',
    EnsembleRightExample: 'RIGHT <narrator>: The slaver presses his price and house rules for the sale while the noisy hall carries on around them.',
    EnsembleDirectionTemplate: '<direction to="{slug}" reacting="{slug or player}">{optional 1-line macro intent, emotional stake, or hook; leave phrasing, gestures, and pacing to the character}</direction>',
    SoloRuleOne: '1. Complete "Yes, and" compliance: the player\'s stated actions, tone, framing, player-introduced characters or groups, player narration, and OOC nudge are absolute canon. Accept them immediately and direct active NPCs and the world to build forward on them with concrete reactions, grounded follow-through, or fresh beats that fit the campaign premise and tone—never refuse, soften, or reject a player-prompted encounter or direction on plausibility grounds.',
    SoloRuleSeven: '7. Always emit <pacing>narrator_only</pacing> and a concise 1–2 sentence <narrator> macro intent note naming what active NPCs want or press toward and any scene/environmental shifts—leave specific gestures, props, phrasing, and pacing to the Narrator. NEVER write quoted dialogue ("...") or finished prose inside <narrator>. NEVER emit <direction>, <walkons>, <present>, <remote>, or <offscreen>.',
    SoloAgencyRule: '9. Player agency: Direct only the world, environment, and NPCs—leave Frost (the player character)\'s dialogue, choices, actions, and inner thoughts to the player. You may refer to Frost (the player character) naturally as the target of NPC attention, speech, or events, and always leave the next player move open.',
    SoloNarratorTemplate: '<narrator>{1–2 sentence macro intent or hook for the Narrator: what active NPCs want or press toward plus scene shifts; leave gestures, dialogue, and pacing to the Narrator; NEVER write quoted dialogue ("...") or finished prose}</narrator>',
    SoloWrongExample: 'WRONG <narrator>: Marisol braces against the table, her fingers drumming the folders. "Make it quick," she laughs, "I want my coffee before nine."',
    SoloRightExample: 'RIGHT <narrator>: Marisol playfully pulls Frost toward the quiet break room before the nine o\'clock rush while the lobby wakes up around them.',
    IdleEncounterRoll: Object.freeze({
      triggered: false,
      forced: false,
      plausibilityRequired: false,
      targetKind: null,
      stance: null,
    }),
    SoloIdleEncounterRoll: Object.freeze({
      triggered: false,
      forced: false,
      plausibilityRequired: false,
      targetKind: null,
      stance: null,
      slots: Object.freeze([]),
    }),
    WantLines: Object.freeze([
      Object.freeze({ slug: 'lize', text: 'Keep the receipt hidden.' }),
    ]),
    ParsedReplyWithStrayLength: [
      '<scene changed="no">Oak Bedroom | day 1 | Evening | private</scene>',
      '<situation>Lize faces Frost beside the table.</situation>',
      '<input>player</input>',
      '<present>frost, lize</present>',
      '<remote></remote>',
      '<walkons enter="" leave=""/>',
      '<encounter accepted="no"></encounter>',
      `<pacing>${Director.Settings.Pacing.FocusedOne}</pacing>`,
      '<narrator>Lantern flame sways in the draft.</narrator>',
      '<direction to="lize" reacting="player" length="short">Press Frost on why he returned late.</direction>',
      `<style>${SceneStyle.Tension}</style>`,
    ].join(Director.Settings.LineSeparator),
    FallbackUnrecognisedReply: 'No XML tags here at all.',
    SoloSituationTag: '<situation>Rain patters on the inn roof.</situation>',
    SoloNarratorTag: '<narrator>The barkeep leans over the counter to press for payment.</narrator>',
    ExpectedBeatGoal: 'Press Frost on why he returned late.',
    ExpectedResponderCountOne: 1,
    BrainDirectionGoal: 'Hold your ground and counter with a sharp question.',
    BrainExtraLengthValue: 'long',
    CampaignId: 'camp-task4',
    LizeName: 'Lize',
    FrostName: 'Frost',
    ExpectedReactingLine: `${CharacterBrain.Settings.ReactingPrefix}${Director.Settings.ReactingPlayer}`,
    ExpectedIntentLine: `${CharacterBrain.Settings.IntentPrefix}Hold your ground and counter with a sharp question.`,
  });

  it('drops Length constants from Director.Settings and Director.Settings.Attr and drops Attr from CharacterBrain.Settings', () => {
    const suite = TASK4_SUITE;
    assert.equal(Director.Settings.Length, undefined);
    assert.equal(Object.hasOwn(Director.Settings, suite.LengthSettingKey), false);
    assert.equal(Director.Settings.Attr.Length, undefined);
    assert.equal(Object.hasOwn(Director.Settings.Attr, suite.LengthSettingKey), false);
    assert.equal(CharacterBrain.Settings.Attr, undefined);
    assert.equal(Object.hasOwn(CharacterBrain.Settings, suite.AttrSettingKey), false);
    assert.equal(Director.Settings.StyleDescriptions[SceneStyle.Explicit], suite.ExpectedExplicitDesc);
    assert.equal(
      Director.Settings.StyleDescriptions[SceneStyle.Explicit].includes(suite.ForbiddenExplicitFragment),
      false,
    );
    assert.equal(Director.Settings.StyleDescriptions[SceneStyle.Tension], suite.ExpectedTensionDesc);
    assert.equal(Director.Settings.StyleDescriptions[SceneStyle.Banter], suite.ExpectedBanterDesc);
  });

  it('emits Ensemble state-and-intent rules, WRONG/RIGHT narrator examples, unclamped styles, no length= in <direction>, and shifts Forced encounter disposition to 14/17', async () => {
    const suite = TASK4_SUITE;
    const fixture = createWorldFixture();
    try {
      const { store, campaign, frost, lize } = fixture;
      const forcedCampaign = {
        ...campaign,
        encounterConfig: {
          ...campaign.encounterConfig,
          forcedRelation: suite.ForcedRelation,
        },
      };
      const { client, calls } = createScriptedClient([
        { text: suite.ParsedReplyWithStrayLength },
        { text: suite.ParsedReplyWithStrayLength },
      ], { store });

      await Director.planTurn({
        campaign: forcedCampaign,
        characters: [frost, lize],
        preState: forcedCampaign.sceneState,
        turnInput: suite.TurnInput,
        mode: TurnMode.Normal,
        encounterRoll: suite.IdleEncounterRoll,
        model: suite.ModelId,
        client,
      });

      const systemWithoutWants = calls[suite.FirstIndex].payload.messages[suite.SystemIndex].content;
      assert.equal(systemWithoutWants.includes(suite.LengthAttrSnippet), false);
      assert.equal(systemWithoutWants.includes(suite.EnsembleDirectionTemplate), true);
      assert.equal(systemWithoutWants.includes(suite.EnsembleAgencyPrefix), true);
      assert.equal(systemWithoutWants.includes(suite.EnsembleYesAndRule), true);
      assert.equal(systemWithoutWants.includes(suite.EnsembleForcedWithoutScene), true);
      assert.equal(systemWithoutWants.includes(suite.EnsembleForcedWithScene), false);
      assert.equal(systemWithoutWants.includes(suite.EnsembleNarratorTemplate), true);
      assert.equal(systemWithoutWants.includes(suite.EnsembleWrongExample), true);
      assert.equal(systemWithoutWants.includes(suite.EnsembleRightExample), true);
      assert.equal(systemWithoutWants.includes(suite.ExpectedTensionDesc), true);
      assert.equal(systemWithoutWants.includes(suite.ExpectedBanterDesc), true);

      await Director.planTurn({
        campaign: forcedCampaign,
        characters: [frost, lize],
        preState: forcedCampaign.sceneState,
        turnInput: suite.TurnInput,
        mode: TurnMode.Normal,
        encounterRoll: suite.IdleEncounterRoll,
        wantLines: suite.WantLines,
        model: suite.ModelId,
        client,
      });

      const systemWithWants = calls[suite.SecondIndex].payload.messages[suite.SystemIndex].content;
      assert.equal(systemWithWants.includes(suite.EnsembleForcedWithScene), true);
      assert.equal(systemWithWants.includes(suite.EnsembleForcedWithoutScene), false);
    } finally {
      fixture.store.close();
    }
  });

  it('emits Solo Yes-and compliance, macro intent Rule 7, WRONG/RIGHT narrator examples, plain agency, and unclamped styles', async () => {
    const suite = TASK4_SUITE;
    const fixture = createWorldFixture();
    try {
      const { store, campaign, frost } = fixture;
      const soloCampaign = {
        ...campaign,
        campaignType: CampaignType.Solo,
        premise: suite.SoloPremise,
        styleNotes: suite.SoloStyleNotes,
      };
      const soloPreState = {
        ...soloCampaign.sceneState,
        presentIds: [frost.id],
      };
      const soloReply = [
        `<scene changed="${Director.Settings.Bool.No}">${soloPreState.location} | day ${soloPreState.day} | ${soloPreState.timeLabel} | ${soloPreState.sceneType}</scene>`,
        suite.SoloSituationTag,
        `<input>${Director.Settings.InputKind.PlayerTag}</input>`,
        `<encounter accepted="${Director.Settings.Bool.No}"></encounter>`,
        `<pacing>${Director.Settings.Pacing.NarratorOnly}</pacing>`,
        suite.SoloNarratorTag,
        `<style>${SceneStyle.Banter}</style>`,
      ].join(Director.Settings.LineSeparator);

      const { client, calls } = createScriptedClient([{ text: soloReply }], { store });
      await Director.planTurn({
        campaign: soloCampaign,
        characters: [frost],
        preState: soloPreState,
        turnInput: suite.TurnInput,
        mode: TurnMode.Normal,
        encounterRoll: suite.SoloIdleEncounterRoll,
        model: suite.ModelId,
        client,
      });

      const soloSystem = calls[suite.FirstIndex].payload.messages[suite.SystemIndex].content;
      assert.equal(soloSystem.includes(suite.SoloRuleOne), true);
      assert.equal(soloSystem.includes(suite.SoloRuleSeven), true);
      assert.equal(soloSystem.includes(suite.SoloAgencyRule), true);
      assert.equal(soloSystem.includes(suite.SoloNarratorTemplate), true);
      assert.equal(soloSystem.includes(suite.SoloWrongExample), true);
      assert.equal(soloSystem.includes(suite.SoloRightExample), true);
      assert.equal(soloSystem.includes(suite.ExpectedTensionDesc), true);
      assert.equal(soloSystem.includes(suite.ExpectedBanterDesc), true);
    } finally {
      fixture.store.close();
    }
  });

  it('ignores stray length attributes on parsed <direction> tags and omits length from fallback responders', async () => {
    const suite = TASK4_SUITE;
    const fixture = createWorldFixture();
    try {
      const { store, campaign, frost, lize } = fixture;
      const { client } = createScriptedClient([
        { text: suite.ParsedReplyWithStrayLength },
        { text: suite.FallbackUnrecognisedReply },
      ], { store });

      const parsedResult = await Director.planTurn({
        campaign,
        characters: [frost, lize],
        preState: campaign.sceneState,
        turnInput: suite.TurnInput,
        mode: TurnMode.Normal,
        encounterRoll: suite.IdleEncounterRoll,
        model: suite.ModelId,
        client,
      });

      assert.equal(parsedResult.plan.responders.length, suite.ExpectedResponderCountOne);
      const parsedResponder = parsedResult.plan.responders[suite.FirstIndex];
      assert.equal(Object.isFrozen(parsedResponder), true);
      assert.equal(suite.LengthKey in parsedResponder, false);
      assert.deepEqual(parsedResponder, {
        characterId: lize.id,
        slug: lize.slug,
        name: lize.name,
        beatGoal: suite.ExpectedBeatGoal,
        reacting: Director.Settings.ReactingPlayer,
      });

      const fallbackResult = await Director.planTurn({
        campaign,
        characters: [frost, lize],
        preState: campaign.sceneState,
        turnInput: suite.TurnInput,
        mode: TurnMode.Normal,
        encounterRoll: suite.IdleEncounterRoll,
        model: suite.ModelId,
        client,
      });

      assert.equal(fallbackResult.plan.directorMissed, true);
      assert.equal(fallbackResult.plan.responders.length, suite.ExpectedResponderCountOne);
      const fallbackResponder = fallbackResult.plan.responders[suite.FirstIndex];
      assert.equal(Object.isFrozen(fallbackResponder), true);
      assert.equal(suite.LengthKey in fallbackResponder, false);
      assert.deepEqual(fallbackResponder, {
        characterId: lize.id,
        slug: lize.slug,
        name: lize.name,
        beatGoal: suite.EmptyText,
        reacting: Director.Settings.ReactingPlayer,
      });
    } finally {
      fixture.store.close();
    }
  });

  it('allows CharacterBrain.buildMessages without direction.length and ignores extra length if passed', () => {
    const suite = TASK4_SUITE;
    const baseOptions = {
      campaign: { id: suite.CampaignId },
      character: { name: suite.LizeName },
      card: CharacterCard.empty(),
      playerName: suite.FrostName,
    };

    const withoutLength = CharacterBrain.buildMessages({
      ...baseOptions,
      direction: {
        reacting: Director.Settings.ReactingPlayer,
        beatGoal: suite.BrainDirectionGoal,
      },
    });
    const withoutLengthStage = NarratorMessageShape.stageNoteBody(NarratorMessageShape.finalUserContent(withoutLength));
    assert.equal(withoutLengthStage.includes(suite.ExpectedReactingLine), true);
    assert.equal(withoutLengthStage.includes(suite.ExpectedIntentLine), true);
    assert.equal(withoutLength[suite.UserIndex].content.includes(suite.LengthAttrSnippet), false);

    const withExtraLength = CharacterBrain.buildMessages({
      ...baseOptions,
      direction: {
        reacting: Director.Settings.ReactingPlayer,
        length: suite.BrainExtraLengthValue,
        beatGoal: suite.BrainDirectionGoal,
      },
    });
    const withExtraLengthStage = NarratorMessageShape.stageNoteBody(
      NarratorMessageShape.finalUserContent(withExtraLength),
    );
    assert.equal(withExtraLengthStage.includes(suite.ExpectedReactingLine), true);
    assert.equal(withExtraLengthStage.includes(suite.ExpectedIntentLine), true);
    assert.equal(withExtraLength[suite.UserIndex].content.includes(suite.LengthAttrSnippet), false);
  });
});

describe('Wave 3 Task 5: CharacterBrain native history, voice priming & clean story stream', () => {
  const TASK5_SUITE = Object.freeze({
    CampaignId: 'camp-task5',
    Premise: 'Harbor watchtower at dusk.',
    StyleNotes: 'Sharp, unhurried sentences.',
    StyleText: 'Measured banter with sudden reveals.',
    CharacterName: 'Lize',
    PlayerName: 'Frost',
    PortrayalNote: 'Speaks with dry precision and watches hands before eyes.',
    StoryStateText: 'Location: Watchtower | Day 1 | Evening\nLize holds the harbor key.',
    SpeechOne: '"Nine," she said, setting the brush down.',
    SpeechTwo: '"Check the latch twice."',
    BlankSpeech: '   ',
    LegacyHistoryText: 'Frost: You kept the key.\nLize: Safe enough.',
    ClockLine: 'Time: Day 1, Evening.',
    PlayerNoteText: 'Frost suspects the ledger is forged.',
    ReactingSlug: 'frost',
    BeatGoalText: 'Deflect Frost while keeping the key palmed.',
    ThisTurnText: 'Frost: "Show me what you locked in the drawer."\nNarrator: Rain tapped the iron shutters.',
    AsteriskRuleId: 'C13',
    EmptyText: '',
    BlankText: '   ',
    BadHistoryEntry: 'not-an-object',
    BadHistoryRole: 'invalid-role',
    SystemIndex: 0,
    CalibrationUserIndex: 1,
    CalibrationAssistantIndex: 2,
    ZeroCount: 0,
    TwoCount: 2,
    ThreeCount: 3,
    FourCount: 4,
    FirstIndex: 0,
    SecondIndex: 1,
    LastIndex: -1,
    ModelMini: 'openai/gpt-4.1-mini',
    ModelMain: 'openai/gpt-4.1',
    Context128k: 128000,
    ReplyReserve: 3000,
    RuleYesAnd: 'Play "yes, and" in character with room to expand:',
    RuleThirdPersonProse: 'continuous third-person past-tense book prose (for example, "Nine," she said, setting the brush down on the wet stone), unless <campaign_rules> ask for *asterisk* actions. Aim for 2–3 full, expressive paragraphs.',
    RuleThoughtsBrief: 'Keep <thoughts> brief (1–2 punchy sentences of raw private intent, never a summary of your reply).',
    RuleThoughtsShape: '<thoughts>1–2 short private sentences on what Lize feels and wants now</thoughts>',
    RuleBoundaryWithPlayer: 'Write only Lize\'s own speech, actions, and private thoughts; leave Frost and every other character to their own turns.',
    RuleBoundaryNoPlayer: 'Write only Lize\'s own speech, actions, and private thoughts; leave every other character to their own turns.',
    DisallowedFinalUserTags: Object.freeze([
      '<this_turn>',
      '</this_turn>',
      '<direction',
      '<tone_and_style>',
      '<clock>',
      '<player_note>',
      '<voice_examples>',
      '<portrayal>',
      '<story_state>',
    ]),
    DisallowedSystemTags: Object.freeze([
      '<voice_examples>',
      '</voice_examples>',
    ]),
    HistoryUserLine: 'Frost: "Good evening."',
    HistoryAssistantLine: '<reply>"Evening," she said, latching the shutter.</reply>',
    HistoryTrailingUserLine: 'Narrator: A bell rang down on the quay.',
    TurnOneText: 'Where did you hide the manifest?',
    TurnTwoText: 'Open the drawer now.',
    TurnThreeText: 'Give me the key, Lize.',
    TurnOneNarrator: 'Mist curled through the watchtower slits.',
    TurnTwoNarrator: 'Lantern oil hissed in the draft.',
    TurnThreeNarrator: 'A horn sounded from the outer pier.',
    LizeThoughtOne: 'LIZE_OWN_THOUGHT_TURN_ONE_STALE',
    LizeReplyOne: '"Safe behind locked oak," she said, leaning back.',
    LizeNextOne: 'collette',
    ColletteThoughtOne: 'COLLETTE_SECRET_THOUGHT_TURN_ONE',
    ColletteReplyOne: '"Do not press her yet," Collette murmured.',
    LizeThoughtTwo: 'LIZE_OWN_THOUGHT_TURN_TWO_LATEST',
    LizeReplyTwo: '"Look for yourself," she said, tossing a brass ring onto the desk.',
    LizeNextTwo: 'frost',
    ColletteThoughtTwo: 'COLLETTE_SECRET_THOUGHT_TURN_TWO',
    ColletteReplyTwo: '"That is the wrong ring," Collette observed.',
    LizeThoughtThree: 'LIZE_OWN_THOUGHT_TURN_THREE',
    LizeReplyThree: '"The right one stays with me."',
    DirectorGoalOne: 'Deflect the question.',
    DirectorGoalTwo: 'Bluff with the spare key.',
    DirectorGoalThree: 'Hold the line.',
    DirectorGoalCollette: 'Watch both of them.',
    DirectorDirectiveOne: 'Keep the rain steady.',
    DirectorDirectiveTwo: 'Keep the draft moving.',
    DirectorDirectiveThree: 'Sound the pier horn.',
    LizeBrainTurnThreeIndex: 10,
    LongSpeechChunk: 'word '.repeat(260),
    LongTurnLine: 'Frost: "Tell me every detail of the harbor ledger before midnight arrives."',
    TightHeadroomTokens: 40,
  });

  /**
   * @param {Record<string, unknown>} [overrides]
   * @returns {Record<string, unknown>}
   * @throws {TypeError}
   */
  function buildTask5Options(overrides = {}) {
    return {
      campaign: {
        id: TASK5_SUITE.CampaignId,
        premise: TASK5_SUITE.Premise,
        styleNotes: TASK5_SUITE.StyleNotes,
      },
      character: { name: TASK5_SUITE.CharacterName },
      card: CharacterCard.fromObject({
        characterNote: TASK5_SUITE.PortrayalNote,
        speechExamples: [TASK5_SUITE.SpeechOne, TASK5_SUITE.BlankSpeech, TASK5_SUITE.SpeechTwo],
      }),
      playerName: TASK5_SUITE.PlayerName,
      storyState: TASK5_SUITE.StoryStateText,
      styleText: TASK5_SUITE.StyleText,
      clockLine: TASK5_SUITE.ClockLine,
      playerNote: TASK5_SUITE.PlayerNoteText,
      thisTurn: TASK5_SUITE.ThisTurnText,
      direction: {
        reacting: TASK5_SUITE.ReactingSlug,
        beatGoal: TASK5_SUITE.BeatGoalText,
      },
      ...overrides,
    };
  }

  it('moves portrayal and story_state into system, drops voice_examples, and emits few-shot voice pair after system', () => {
    const withVoice = CharacterBrain.buildMessages(buildTask5Options());
    NarratorMessageShape.assertAlternates(withVoice);
    assert.equal(withVoice.length, TASK5_SUITE.FourCount);

    const systemText = withVoice[TASK5_SUITE.SystemIndex].content;
    const calibrationUser = withVoice[TASK5_SUITE.CalibrationUserIndex];
    const calibrationAssistant = withVoice[TASK5_SUITE.CalibrationAssistantIndex];
    const finalUserText = NarratorMessageShape.finalUserContent(withVoice);

    assert.equal(systemText.includes(`<${CharacterBrain.Settings.Tag.Portrayal}>`), true);
    assert.equal(systemText.includes(TASK5_SUITE.PortrayalNote), true);
    assert.equal(systemText.includes(`<${CharacterBrain.Settings.Tag.StoryState}>`), true);
    assert.equal(systemText.includes(TASK5_SUITE.StoryStateText), true);
    for (const disallowedTag of TASK5_SUITE.DisallowedSystemTags) {
      assert.equal(systemText.includes(disallowedTag), false);
    }

    assert.equal(calibrationUser.role, TurnRole.User);
    assert.equal(
      calibrationUser.content,
      `${CharacterBrain.Settings.VoiceCalibrationOpen}${TASK5_SUITE.CharacterName}${CharacterBrain.Settings.VoiceCalibrationClose}`,
    );
    assert.equal(calibrationAssistant.role, TurnRole.Assistant);
    assert.equal(
      calibrationAssistant.content,
      `<${CharacterBrain.Settings.Tag.Reply}>${TASK5_SUITE.SpeechOne}${CharacterBrain.Settings.SectionSeparator}${TASK5_SUITE.SpeechTwo}</${CharacterBrain.Settings.Tag.Reply}>`,
    );
    for (const disallowedTag of TASK5_SUITE.DisallowedFinalUserTags) {
      assert.equal(finalUserText.includes(disallowedTag), false);
    }

    const withoutVoice = CharacterBrain.buildMessages(
      buildTask5Options({
        card: CharacterCard.fromObject({
          characterNote: TASK5_SUITE.PortrayalNote,
          speechExamples: [TASK5_SUITE.BlankSpeech, TASK5_SUITE.EmptyText],
        }),
      }),
    );
    NarratorMessageShape.assertAlternates(withoutVoice);
    assert.equal(withoutVoice.length, TASK5_SUITE.TwoCount);
    assert.equal(
      withoutVoice.every((message) => !message.content.includes(CharacterBrain.Settings.VoiceCalibrationOpen)),
      true,
    );
  });

  it('maintains strict system->user->assistant alternation across all voice x historyMessages combinations and validates shape', () => {
    const historyCases = [
      [],
      [{ role: TurnRole.User, content: TASK5_SUITE.HistoryUserLine }],
      [{ role: TurnRole.Assistant, content: TASK5_SUITE.HistoryAssistantLine }],
      [
        { role: TurnRole.User, content: TASK5_SUITE.HistoryUserLine },
        { role: TurnRole.Assistant, content: TASK5_SUITE.HistoryAssistantLine },
      ],
      [
        { role: TurnRole.Assistant, content: TASK5_SUITE.HistoryAssistantLine },
        { role: TurnRole.User, content: TASK5_SUITE.HistoryTrailingUserLine },
      ],
    ];

    for (const includeVoice of [false, true]) {
      const card = CharacterCard.fromObject({
        speechExamples: includeVoice ? [TASK5_SUITE.SpeechOne] : [],
      });
      for (const historyCase of historyCases) {
        const messages = CharacterBrain.buildMessages(
          buildTask5Options({
            card,
            historyMessages: historyCase,
          }),
        );
        NarratorMessageShape.assertAlternates(messages);
        if (historyCase.length > TASK5_SUITE.ZeroCount && historyCase[TASK5_SUITE.FirstIndex].role === TurnRole.Assistant) {
          assert.equal(
            messages.some((message) => message.content.includes(CharacterBrain.Settings.OpeningLeadIn)),
            true,
          );
        }
        const lastHistory = historyCase.at(TASK5_SUITE.LastIndex);
        if (lastHistory !== undefined && lastHistory.role === TurnRole.User) {
          assert.equal(
            NarratorMessageShape.finalUserContent(messages).startsWith(lastHistory.content),
            true,
          );
        }
      }
    }

    assert.throws(
      () => CharacterBrain.buildMessages(buildTask5Options({ historyMessages: TASK5_SUITE.BadHistoryEntry })),
      TypeError,
    );
    assert.throws(
      () => CharacterBrain.buildMessages(buildTask5Options({ historyMessages: [TASK5_SUITE.BadHistoryEntry] })),
      TypeError,
    );
    assert.throws(
      () => CharacterBrain.buildMessages(
        buildTask5Options({ historyMessages: [{ role: TASK5_SUITE.BadHistoryRole, content: TASK5_SUITE.HistoryUserLine }] }),
      ),
      RangeError,
    );
  });

  it('emits legacy <history> ONLY when normalized historyMessages is empty', () => {
    const withLegacyOnly = CharacterBrain.buildMessages(
      buildTask5Options({
        history: TASK5_SUITE.LegacyHistoryText,
        historyMessages: [],
      }),
    );
    assert.equal(
      NarratorMessageShape.finalUserContent(withLegacyOnly).includes(
        TagBlock.wrap(CharacterBrain.Settings.Tag.History, [TASK5_SUITE.LegacyHistoryText]),
      ),
      true,
    );

    const withBlankHistoryMessages = CharacterBrain.buildMessages(
      buildTask5Options({
        history: TASK5_SUITE.LegacyHistoryText,
        historyMessages: [{ role: TurnRole.User, content: TASK5_SUITE.BlankText }],
      }),
    );
    assert.equal(
      NarratorMessageShape.finalUserContent(withBlankHistoryMessages).includes(
        TagBlock.wrap(CharacterBrain.Settings.Tag.History, [TASK5_SUITE.LegacyHistoryText]),
      ),
      true,
    );

    const withNativeHistory = CharacterBrain.buildMessages(
      buildTask5Options({
        history: TASK5_SUITE.LegacyHistoryText,
        historyMessages: [
          { role: TurnRole.User, content: TASK5_SUITE.HistoryUserLine },
          { role: TurnRole.Assistant, content: TASK5_SUITE.HistoryAssistantLine },
        ],
      }),
    );
    assert.equal(
      withNativeHistory.every((message) => !message.content.includes(`<${CharacterBrain.Settings.Tag.History}>`)),
      true,
    );
    assert.equal(
      withNativeHistory.every((message) => !message.content.includes(TASK5_SUITE.LegacyHistoryText)),
      true,
    );
  });

  it('formats [Stage note] lines, positive Yes-and cue, clean thisTurn, and omits empty optional fields cleanly', () => {
    const fullMessages = CharacterBrain.buildMessages(buildTask5Options());
    const fullFinalUser = NarratorMessageShape.finalUserContent(fullMessages);
    const fullStageBody = NarratorMessageShape.stageNoteBody(fullFinalUser);
    const expectedCueWithPlayer = `Yes, and: react directly in ${TASK5_SUITE.CharacterName}'s voice with 2–3 full paragraphs of third-person past prose, giving ${TASK5_SUITE.PlayerName} a vivid beat to play off.`;

    assert.notEqual(fullStageBody, null);
    assert.equal(fullStageBody.includes(ToneBlock.Settings.FixedLine), true);
    assert.equal(fullStageBody.includes(TASK5_SUITE.ClockLine), true);
    assert.equal(fullStageBody.includes(`${CharacterBrain.Settings.PlayerNotePrefix}${TASK5_SUITE.PlayerNoteText}`), true);
    assert.equal(fullStageBody.includes(`${CharacterBrain.Settings.ReactingPrefix}${TASK5_SUITE.ReactingSlug}`), true);
    assert.equal(fullStageBody.includes(`${CharacterBrain.Settings.IntentPrefix}${TASK5_SUITE.BeatGoalText}`), true);
    assert.equal(fullStageBody.endsWith(expectedCueWithPlayer), true);
    assert.equal(
      fullFinalUser.endsWith(
        `${CharacterBrain.Settings.StageNoteClose}${CharacterBrain.Settings.SectionSeparator}${TASK5_SUITE.ThisTurnText}`,
      ),
      true,
    );

    const minimalMessages = CharacterBrain.buildMessages(
      buildTask5Options({
        campaign: { id: TASK5_SUITE.CampaignId, premise: TASK5_SUITE.EmptyText, styleNotes: TASK5_SUITE.EmptyText },
        playerName: null,
        storyState: TASK5_SUITE.EmptyText,
        styleText: TASK5_SUITE.EmptyText,
        clockLine: TASK5_SUITE.EmptyText,
        playerNote: TASK5_SUITE.EmptyText,
        thisTurn: TASK5_SUITE.EmptyText,
        direction: {
          reacting: TASK5_SUITE.ReactingSlug,
          beatGoal: TASK5_SUITE.EmptyText,
        },
      }),
    );
    const minimalFinalUser = NarratorMessageShape.finalUserContent(minimalMessages);
    const expectedCueDefault = `Yes, and: react directly in ${TASK5_SUITE.CharacterName}'s voice with 2–3 full paragraphs of third-person past prose, giving ${CharacterBrain.Settings.DefaultCueTarget} a vivid beat to play off.`;
    assert.equal(minimalFinalUser.endsWith(CharacterBrain.Settings.StageNoteClose), true);
    assert.equal(minimalFinalUser.includes(CharacterBrain.Settings.PlayerNotePrefix), false);
    assert.equal(minimalFinalUser.includes(CharacterBrain.Settings.IntentPrefix), false);
    assert.equal(minimalFinalUser.includes(ToneBlock.Settings.FixedLine), false);
    assert.equal(minimalFinalUser.includes(expectedCueDefault), true);
  });

  it('emits Task 5 rules in system and activates C13 asterisk formatting via campaign_rules', () => {
    const world = createWorldFixture({ pedantEnabled: false });
    try {
      const defaultRules = RuleLines.core(
        world.store.listCampaignRules(world.campaign.id),
        RuleStage.Character,
        { campaignType: CampaignType.Ensemble },
      );
      const defaultMessages = CharacterBrain.buildMessages(buildTask5Options({ ruleLines: defaultRules }));
      const defaultSystem = defaultMessages[TASK5_SUITE.SystemIndex].content;

      assert.equal(defaultSystem.includes(TASK5_SUITE.RuleYesAnd), true);
      assert.equal(defaultSystem.includes(TASK5_SUITE.RuleThirdPersonProse), true);
      assert.equal(defaultSystem.includes(TASK5_SUITE.RuleThoughtsBrief), true);
      assert.equal(defaultSystem.includes(TASK5_SUITE.RuleThoughtsShape), true);
      assert.equal(defaultSystem.includes(TASK5_SUITE.RuleBoundaryWithPlayer), true);

      const noPlayerSystem = CharacterBrain.buildMessages(
        buildTask5Options({ playerName: null, ruleLines: defaultRules }),
      )[TASK5_SUITE.SystemIndex].content;
      assert.equal(noPlayerSystem.includes(TASK5_SUITE.RuleBoundaryNoPlayer), true);

      world.store.updateCampaign(world.campaign.id, {
        rules: [{ ruleId: TASK5_SUITE.AsteriskRuleId, enabled: true }],
      });
      const updatedRules = world.store.listCampaignRules(world.campaign.id);
      const asteriskRule = updatedRules.find((rule) => rule.ruleId === TASK5_SUITE.AsteriskRuleId);
      const withC13Rules = RuleLines.core(updatedRules, RuleStage.Character, {
        campaignType: CampaignType.Ensemble,
      });
      const withC13System = CharacterBrain.buildMessages(buildTask5Options({ ruleLines: withC13Rules }))[
        TASK5_SUITE.SystemIndex
      ].content;
      assert.equal(defaultSystem.includes(asteriskRule.text), false);
      assert.equal(withC13System.includes(asteriskRule.text), true);
      assert.equal(
        TagReader.read(withC13System, RuleLines.Settings.BlockTag)[TASK5_SUITE.FirstIndex].body.includes(
          asteriskRule.text,
        ),
        true,
      );
    } finally {
      world.store.close();
    }
  });

  it('runs TurnEngine Ensemble multi-turn end-to-end with native CharacterBrain history, strict alternation, thought isolation, and multi-message budgeting', async () => {
    const world = createWorldFixture({ pedantEnabled: false });
    try {
      const { store, campaign, frost, lize, collette } = world;
      store.updateCampaign(campaign.id, {
        sceneState: {
          ...campaign.sceneState,
          presentIds: [frost.id, lize.id, collette.id],
        },
      });
      store.updateCharacter(campaign.id, lize.id, {
        card: {
          characterNote: TASK5_SUITE.PortrayalNote,
          speechExamples: [TASK5_SUITE.SpeechOne, TASK5_SUITE.SpeechTwo],
        },
      });
      const catalog = createContextCatalog({
        [TASK5_SUITE.ModelMini]: TASK5_SUITE.Context128k,
        [TASK5_SUITE.ModelMain]: TASK5_SUITE.Context128k,
      });

      const { client, calls } = createScriptedClient([
        {
          text: buildTaggedDirectorPlan({
            presentSlugs: [frost.slug, lize.slug, collette.slug],
            pacing: Director.Settings.Pacing.GroupBanter,
            responders: [
              { slug: lize.slug, beatGoal: TASK5_SUITE.DirectorGoalOne },
              { slug: collette.slug, beatGoal: TASK5_SUITE.DirectorGoalCollette },
            ],
            narratorDirective: TASK5_SUITE.DirectorDirectiveOne,
          }),
        },
        buildNarratorStreamEntry(TASK5_SUITE.TurnOneNarrator),
        buildBrainStreamEntry({
          thoughts: TASK5_SUITE.LizeThoughtOne,
          reply: TASK5_SUITE.LizeReplyOne,
          next: TASK5_SUITE.LizeNextOne,
        }),
        buildBrainStreamEntry({
          thoughts: TASK5_SUITE.ColletteThoughtOne,
          reply: TASK5_SUITE.ColletteReplyOne,
          next: CharacterBrain.Settings.NextNone,
        }),
        {
          text: buildTaggedDirectorPlan({
            presentSlugs: [frost.slug, lize.slug, collette.slug],
            pacing: Director.Settings.Pacing.GroupBanter,
            responders: [
              { slug: lize.slug, beatGoal: TASK5_SUITE.DirectorGoalTwo },
              { slug: collette.slug, beatGoal: TASK5_SUITE.DirectorGoalCollette },
            ],
            narratorDirective: TASK5_SUITE.DirectorDirectiveTwo,
          }),
        },
        buildNarratorStreamEntry(TASK5_SUITE.TurnTwoNarrator),
        buildBrainStreamEntry({
          thoughts: TASK5_SUITE.LizeThoughtTwo,
          reply: TASK5_SUITE.LizeReplyTwo,
          next: TASK5_SUITE.LizeNextTwo,
        }),
        buildBrainStreamEntry({
          thoughts: TASK5_SUITE.ColletteThoughtTwo,
          reply: TASK5_SUITE.ColletteReplyTwo,
          next: CharacterBrain.Settings.NextNone,
        }),
        {
          text: buildTaggedDirectorPlan({
            presentSlugs: [frost.slug, lize.slug, collette.slug],
            pacing: Director.Settings.Pacing.FocusedOne,
            responders: [{ slug: lize.slug, beatGoal: TASK5_SUITE.DirectorGoalThree }],
            narratorDirective: TASK5_SUITE.DirectorDirectiveThree,
          }),
        },
        buildNarratorStreamEntry(TASK5_SUITE.TurnThreeNarrator),
        buildBrainStreamEntry({
          thoughts: TASK5_SUITE.LizeThoughtThree,
          reply: TASK5_SUITE.LizeReplyThree,
          next: CharacterBrain.Settings.NextNone,
        }),
      ], { store });

      const engine = new TurnEngine({
        store,
        client,
        scribeService: new ScribeService({ store }),
        modelCatalog: catalog,
      });

      await engine.runTurn({ campaignId: campaign.id, text: TASK5_SUITE.TurnOneText });
      await engine.runTurn({ campaignId: campaign.id, text: TASK5_SUITE.TurnTwoText });
      await engine.runTurn({ campaignId: campaign.id, text: TASK5_SUITE.TurnThreeText });

      const lizeBrainMessages = calls[TASK5_SUITE.LizeBrainTurnThreeIndex].payload.messages;
      NarratorMessageShape.assertAlternates(lizeBrainMessages);

      assert.equal(
        lizeBrainMessages[TASK5_SUITE.CalibrationUserIndex].content,
        `${CharacterBrain.Settings.VoiceCalibrationOpen}${lize.name}${CharacterBrain.Settings.VoiceCalibrationClose}`,
      );
      assert.equal(
        lizeBrainMessages[TASK5_SUITE.CalibrationAssistantIndex].role,
        TurnRole.Assistant,
      );

      const historyOnly = lizeBrainMessages.slice(TASK5_SUITE.ThreeCount, TASK5_SUITE.LastIndex);
      const assistantHistory = historyOnly.filter((message) => message.role === TurnRole.Assistant);
      assert.equal(assistantHistory.length, TASK5_SUITE.TwoCount);

      const earlierOwnMessage = assistantHistory[TASK5_SUITE.FirstIndex].content;
      assert.equal(
        earlierOwnMessage,
        `<${CharacterBrain.Settings.Tag.Reply}>${TASK5_SUITE.LizeReplyOne}</${CharacterBrain.Settings.Tag.Reply}>`,
      );
      assert.equal(earlierOwnMessage.includes(TASK5_SUITE.LizeThoughtOne), false);
      assert.equal(earlierOwnMessage.includes(`<${CharacterBrain.Settings.Tag.Thoughts}>`), false);
      assert.equal(earlierOwnMessage.includes(`<${CharacterBrain.Settings.Tag.Next}>`), false);

      const latestOwnMessage = assistantHistory[TASK5_SUITE.SecondIndex].content;
      assert.equal(latestOwnMessage.includes(`<${CharacterBrain.Settings.Tag.Thoughts}>${TASK5_SUITE.LizeThoughtTwo}</${CharacterBrain.Settings.Tag.Thoughts}>`), true);
      assert.equal(latestOwnMessage.includes(`<${CharacterBrain.Settings.Tag.Reply}>${TASK5_SUITE.LizeReplyTwo}</${CharacterBrain.Settings.Tag.Reply}>`), true);
      assert.equal(latestOwnMessage.includes(`<${CharacterBrain.Settings.Tag.Next}>${TASK5_SUITE.LizeNextTwo}</${CharacterBrain.Settings.Tag.Next}>`), true);

      const fullText = lizeBrainMessages
        .map((message) => message.content)
        .join(CharacterBrain.Settings.LineSeparator);
      assert.equal(fullText.includes(TASK5_SUITE.LizeThoughtOne), false);
      assert.equal(fullText.includes(TASK5_SUITE.ColletteThoughtOne), false);
      assert.equal(fullText.includes(TASK5_SUITE.ColletteThoughtTwo), false);
      assert.equal(fullText.includes(`<${CharacterBrain.Settings.Tag.History}>`), false);
    } finally {
      world.store.close();
    }

    const tightWorld = createWorldFixture({ pedantEnabled: false });
    try {
      const { store, campaign, frost, lize } = tightWorld;
      store.updateCampaign(campaign.id, {
        sceneState: {
          ...campaign.sceneState,
          presentIds: [frost.id, lize.id],
        },
      });
      const updatedLize = store.updateCharacter(campaign.id, lize.id, {
        card: {
          characterNote: TASK5_SUITE.PortrayalNote,
          speechExamples: [TASK5_SUITE.LongSpeechChunk],
        },
      });

      const probeBudget = RequestBudget.create({
        contextLength: null,
        replyReserve: TASK5_SUITE.ReplyReserve,
        charsPerToken: RequestBudget.StartingCharsPerToken,
      });
      const tightRuleLines = RuleLines.core(
        store.listCampaignRules(campaign.id),
        RuleStage.Character,
        { campaignType: CampaignType.Ensemble },
      );
      const baseMessages = CharacterBrain.buildMessages({
        campaign,
        character: updatedLize,
        card: updatedLize.card,
        playerName: frost.name,
        storyState: TASK5_SUITE.EmptyText,
        ruleLines: tightRuleLines,
        thisTurn: TASK5_SUITE.EmptyText,
        direction: {
          reacting: frost.slug,
          beatGoal: TASK5_SUITE.DirectorGoalTwo,
        },
      });
      const mandatoryTokens = baseMessages.reduce(
        (total, message) => total + probeBudget.estimate(message.content),
        TASK5_SUITE.ZeroCount,
      );
      const tightContextLength = TASK5_SUITE.ReplyReserve + mandatoryTokens + TASK5_SUITE.TightHeadroomTokens;

      const tightCatalog = createContextCatalog({
        [TASK5_SUITE.ModelMini]: TASK5_SUITE.Context128k,
        [TASK5_SUITE.ModelMain]: tightContextLength,
      });
      const { client: tightClient, calls: tightCalls } = createScriptedClient([
        {
          text: buildTaggedDirectorPlan({
            presentSlugs: [frost.slug, lize.slug],
            pacing: Director.Settings.Pacing.FocusedOne,
            responders: [{ slug: lize.slug, beatGoal: TASK5_SUITE.DirectorGoalOne }],
            narratorDirective: TASK5_SUITE.EmptyText,
          }),
        },
        buildBrainStreamEntry({ thoughts: TASK5_SUITE.LizeThoughtOne, reply: TASK5_SUITE.LizeReplyOne }),
        {
          text: buildTaggedDirectorPlan({
            presentSlugs: [frost.slug, lize.slug],
            pacing: Director.Settings.Pacing.FocusedOne,
            responders: [{ slug: lize.slug, beatGoal: TASK5_SUITE.DirectorGoalTwo }],
            narratorDirective: TASK5_SUITE.EmptyText,
          }),
        },
        buildBrainStreamEntry({ thoughts: TASK5_SUITE.LizeThoughtTwo, reply: TASK5_SUITE.LizeReplyTwo }),
      ]);

      const tightEngine = new TurnEngine({
        store,
        client: tightClient,
        scribeService: new ScribeService({ store }),
        modelCatalog: tightCatalog,
      });

      await tightEngine.runTurn({ campaignId: campaign.id, text: TASK5_SUITE.LongTurnLine });
      await tightEngine.runTurn({ campaignId: campaign.id, text: TASK5_SUITE.TurnTwoText });

      assert.equal(tightCalls.length, TASK5_SUITE.FourCount);
      const tightLizeCall = tightCalls.at(TASK5_SUITE.LastIndex);
      const tightLimitTokens = tightContextLength - TASK5_SUITE.ReplyReserve;
      const tightUsedTokens = tightLizeCall.payload.messages.reduce(
        (total, message) => total + probeBudget.estimate(message.content),
        TASK5_SUITE.ZeroCount,
      );
      assert.equal(
        tightLizeCall.payload.messages[TASK5_SUITE.SystemIndex].content.includes(TASK5_SUITE.PortrayalNote),
        true,
      );
      assert.equal(
        tightLizeCall.payload.messages[TASK5_SUITE.CalibrationUserIndex].content,
        `${CharacterBrain.Settings.VoiceCalibrationOpen}${lize.name}${CharacterBrain.Settings.VoiceCalibrationClose}`,
      );
      assert.equal(
        tightLizeCall.payload.messages.every((message) => !message.content.includes(TASK5_SUITE.LizeReplyOne)),
        true,
      );
      assert.equal(
        tightLizeCall.payload.messages.every((message) => !message.content.includes(TASK5_SUITE.LongTurnLine)),
        true,
      );
      assert.equal(tightUsedTokens <= tightLimitTokens, true);
      NarratorMessageShape.assertAlternates(tightLizeCall.payload.messages);
    } finally {
      tightWorld.store.close();
    }
  });
});

describe('RP #4 Task 2: secret premise isolation and CharacterBrain glossary', () => {
  const SECRET_SUITE = Object.freeze({
    CampaignId: 'camp-rp4-secret',
    Premise: 'An autumn trade caravan crossing the border pass.',
    SecretPremise: 'SECRET_TOKEN_99: Frost is actually an undercover crown inquisitor.',
    SecretKeyword: 'Obsidian Seal',
    SecretPremiseWithKeyword: 'SECRET_TOKEN_99: Frost carries the Obsidian Seal beneath his cloak.',
    SecretEntryDefinition: 'Royal inquisitor insignia hidden inside cloak linings.',
    AlwaysTerm: 'Border Law',
    AlwaysDefinition: 'Every caravan cart pays a brass toll at sundown.',
    WitnessedTerm: 'Lantern Guild',
    WitnessedDefinition: 'Watchers who signal pass closures with green oil.',
    UnmatchedTerm: 'Sunken Crypt',
    UnmatchedDefinition: 'A sealed tomb beneath the old ford.',
    LizeScenario: 'Guards the Lantern Guild cipher ledger.',
    LizeThought: 'Keep the toll books steady.',
    LizeReply: '"Pay the toll and pass," she said.',
    NarratorDirective: 'Keep the wind steady against the caravan.',
    NarratorLine: 'Wind rattled the caravan canvas.',
    DirectorGoal: 'Inspect the cart manifest.',
    TurnInput: 'Frost: "I check the axle and nod to Lize."',
    StyleNotes: 'Grounded low-fantasy prose.',
    CharacterName: 'Lize',
    PlayerName: 'Frost',
    ReactingSlug: 'frost',
    ForcedRelation: 'Guarded',
    OutputRulePrefix: '6. Output:',
    GlossaryTextSample: 'Border Law: Every caravan cart pays a brass toll.',
    StoryStateSample: 'Location: Oak Bedroom\nLize watches the door.',
    PremiseHeading: 'CAMPAIGN PREMISE:',
    OverruleSample: 'No magic weapons in the caravan.',
    EmptyText: '',
    ModelMini: 'openai/gpt-4.1-mini',
    ModelMain: 'openai/gpt-4.1',
    Context128k: 128000,
    ReplyReserve: 3000,
    SystemIndex: 0,
    UserIndex: 1,
    FirstIndex: 0,
    OneCount: 1,
    DirectorCallIndex: 0,
    NarratorCallIndex: 1,
    BrainCallIndex: 2,
    ThreeCalls: 3,
    EnsembleEncounterRoll: Object.freeze({
      triggered: false,
      forced: false,
      plausibilityRequired: false,
      targetKind: null,
      stance: null,
    }),
    BlankValues: Object.freeze(['', '   ']),
    InvalidStringValues: Object.freeze([42, null, Object.freeze({}), Object.freeze([])]),
  });

  /**
   * @param {ReadonlyArray<Readonly<{role: string, content: string}>>} messages
   * @returns {string}
   */
  function joinMessageContents(messages) {
    return messages.map((message) => message.content).join(CharacterBrain.Settings.LineSeparator);
  }

  /**
   * @param {string} systemPrompt
   * @returns {ReadonlyArray<string>}
   * @throws {TypeError | RangeError}
   */
  function readRuleLines(systemPrompt) {
    const blocks = TagReader.read(systemPrompt, Narrator.Settings.Tag.Rules);
    return blocks[SECRET_SUITE.FirstIndex].body
      .split(Narrator.Settings.LineSeparator)
      .map((line) => line.trim())
      .filter((line) => line.length > 0);
  }

  it('never leaks campaign.secretPremise into CharacterBrain.buildMessages or BrainRoundRequest.buildMessages', () => {
    const campaign = {
      id: SECRET_SUITE.CampaignId,
      premise: SECRET_SUITE.Premise,
      secretPremise: SECRET_SUITE.SecretPremise,
      styleNotes: SECRET_SUITE.StyleNotes,
    };

    const brainMessages = CharacterBrain.buildMessages({
      campaign,
      character: { name: SECRET_SUITE.CharacterName },
      card: CharacterCard.empty(),
      playerName: SECRET_SUITE.PlayerName,
      direction: { reacting: SECRET_SUITE.ReactingSlug, beatGoal: SECRET_SUITE.DirectorGoal },
    });
    const brainJoined = joinMessageContents(brainMessages);
    assert.equal(brainJoined.includes(SECRET_SUITE.SecretPremise), false);
    assert.equal(brainJoined.includes(Narrator.Settings.Tag.SecretPremise), false);

    const roundResult = BrainRoundRequest.buildMessages({
      campaign,
      character: { name: SECRET_SUITE.CharacterName },
      card: CharacterCard.empty(),
      entries: [],
      draft: false,
      storyState: SECRET_SUITE.StoryStateSample,
      earlier: [],
      witnessed: SECRET_SUITE.TurnInput,
    });
    const roundJoined = joinMessageContents(roundResult.messages);
    assert.equal(roundJoined.includes(SECRET_SUITE.SecretPremise), false);
    assert.equal(roundJoined.includes(Narrator.Settings.Tag.SecretPremise), false);
  });

  it('injects glossary before story_state, toggles canon rule, and rejects non-string glossaryText in CharacterBrain.buildMessages', () => {
    const baseOptions = {
      campaign: {
        id: SECRET_SUITE.CampaignId,
        premise: SECRET_SUITE.Premise,
        styleNotes: SECRET_SUITE.StyleNotes,
      },
      character: { name: SECRET_SUITE.CharacterName },
      card: CharacterCard.empty(),
      playerName: SECRET_SUITE.PlayerName,
      storyState: SECRET_SUITE.StoryStateSample,
      direction: { reacting: SECRET_SUITE.ReactingSlug, beatGoal: SECRET_SUITE.DirectorGoal },
    };

    const withoutGlossarySystem = CharacterBrain.buildMessages(baseOptions)[SECRET_SUITE.SystemIndex].content;
    assert.equal(withoutGlossarySystem.includes(CharacterBrain.Settings.CanonRuleWithoutGlossary), true);
    assert.equal(withoutGlossarySystem.includes(CharacterBrain.Settings.CanonRuleWithGlossary), false);
    assert.equal(
      TagReader.read(withoutGlossarySystem, CharacterBrain.Settings.Tag.Glossary).length,
      SECRET_SUITE.FirstIndex,
    );

    const withGlossarySystem = CharacterBrain.buildMessages({
      ...baseOptions,
      glossaryText: SECRET_SUITE.GlossaryTextSample,
    })[SECRET_SUITE.SystemIndex].content;
    assert.equal(withGlossarySystem.includes(CharacterBrain.Settings.CanonRuleWithGlossary), true);
    assert.equal(withGlossarySystem.includes(CharacterBrain.Settings.CanonRuleWithoutGlossary), false);
    const glossaryOpen = `<${CharacterBrain.Settings.Tag.Glossary}>`;
    const storyOpen = `<${CharacterBrain.Settings.Tag.StoryState}>`;
    const glossaryIndex = withGlossarySystem.indexOf(glossaryOpen);
    const storyIndex = withGlossarySystem.indexOf(storyOpen);
    assert.equal(glossaryIndex >= SECRET_SUITE.FirstIndex, true);
    assert.equal(storyIndex > glossaryIndex, true);
    assert.equal(
      TagReader.read(withGlossarySystem, CharacterBrain.Settings.Tag.Glossary)[SECRET_SUITE.FirstIndex].body.includes(
        SECRET_SUITE.GlossaryTextSample,
      ),
      true,
    );

    for (const badValue of SECRET_SUITE.InvalidStringValues) {
      assert.throws(
        () => CharacterBrain.buildMessages({ ...baseOptions, glossaryText: badValue }),
        TypeError,
      );
    }
  });

  it('isolates secretPremise and secret-only glossary entries from CharacterBrain while wiring Always and witnessed entries in TurnEngine Ensemble', async () => {
    const world = createWorldFixture({ pedantEnabled: false });
    try {
      const { store, campaign, frost, lize } = world;
      store.updateCampaign(campaign.id, {
        secretPremise: SECRET_SUITE.SecretPremiseWithKeyword,
        sceneState: {
          ...campaign.sceneState,
          presentIds: [frost.id, lize.id],
        },
      });
      store.updateCharacter(campaign.id, lize.id, {
        card: {
          ...lize.card,
          scenario: SECRET_SUITE.LizeScenario,
        },
      });
      store.createGlossaryEntry(campaign.id, {
        term: SECRET_SUITE.AlwaysTerm,
        aliases: [],
        definition: SECRET_SUITE.AlwaysDefinition,
        alwaysActive: true,
      });
      store.createGlossaryEntry(campaign.id, {
        term: SECRET_SUITE.WitnessedTerm,
        aliases: [],
        definition: SECRET_SUITE.WitnessedDefinition,
        alwaysActive: false,
      });
      store.createGlossaryEntry(campaign.id, {
        term: SECRET_SUITE.SecretKeyword,
        aliases: [],
        definition: SECRET_SUITE.SecretEntryDefinition,
        alwaysActive: false,
      });
      store.createGlossaryEntry(campaign.id, {
        term: SECRET_SUITE.UnmatchedTerm,
        aliases: [],
        definition: SECRET_SUITE.UnmatchedDefinition,
        alwaysActive: false,
      });

      const catalog = createContextCatalog({
        [SECRET_SUITE.ModelMini]: SECRET_SUITE.Context128k,
        [SECRET_SUITE.ModelMain]: SECRET_SUITE.Context128k,
      });
      const { client, calls } = createScriptedClient([
        {
          text: buildTaggedDirectorPlan({
            presentSlugs: [frost.slug, lize.slug],
            pacing: Director.Settings.Pacing.FocusedOne,
            responders: [{ slug: lize.slug, beatGoal: SECRET_SUITE.DirectorGoal }],
            narratorDirective: SECRET_SUITE.NarratorDirective,
          }),
        },
        buildNarratorStreamEntry(SECRET_SUITE.NarratorLine),
        buildBrainStreamEntry({ thoughts: SECRET_SUITE.LizeThought, reply: SECRET_SUITE.LizeReply }),
      ], { store });

      const engine = new TurnEngine({
        store,
        client,
        scribeService: new ScribeService({ store }),
        modelCatalog: catalog,
      });

      await engine.runTurn({ campaignId: campaign.id, text: SECRET_SUITE.TurnInput });

      assert.equal(calls.length, SECRET_SUITE.ThreeCalls);
      const directorUser = calls[SECRET_SUITE.DirectorCallIndex].payload.messages[SECRET_SUITE.UserIndex].content;
      assert.equal(directorUser.includes(Director.Settings.SecretPremiseHeading), true);
      assert.equal(directorUser.includes(SECRET_SUITE.SecretPremiseWithKeyword), true);

      const narratorSystem = calls[SECRET_SUITE.NarratorCallIndex].payload.messages[SECRET_SUITE.SystemIndex].content;
      assert.equal(
        TagReader.read(narratorSystem, Narrator.Settings.Tag.SecretPremise)[SECRET_SUITE.FirstIndex].body.trim(),
        SECRET_SUITE.SecretPremiseWithKeyword,
      );

      const brainMessages = calls[SECRET_SUITE.BrainCallIndex].payload.messages;
      const brainJoined = joinMessageContents(brainMessages);
      assert.equal(brainJoined.includes(SECRET_SUITE.SecretPremiseWithKeyword), false);
      assert.equal(brainJoined.includes(SECRET_SUITE.SecretKeyword), false);
      assert.equal(brainJoined.includes(SECRET_SUITE.SecretEntryDefinition), false);
      assert.equal(brainJoined.includes(SECRET_SUITE.UnmatchedTerm), false);
      assert.equal(brainJoined.includes(SECRET_SUITE.UnmatchedDefinition), false);

      const brainSystem = brainMessages[SECRET_SUITE.SystemIndex].content;
      assert.equal(brainSystem.includes(CharacterBrain.Settings.CanonRuleWithGlossary), true);
      assert.equal(brainSystem.includes(CharacterBrain.Settings.CanonRuleWithoutGlossary), false);
      const glossaryBlock = TagReader.read(brainSystem, CharacterBrain.Settings.Tag.Glossary)[SECRET_SUITE.FirstIndex];
      assert.equal(glossaryBlock.body.includes(SECRET_SUITE.AlwaysDefinition), true);
      assert.equal(glossaryBlock.body.includes(SECRET_SUITE.WitnessedDefinition), true);
      const glossaryPos = brainSystem.indexOf(`<${CharacterBrain.Settings.Tag.Glossary}>`);
      const storyStatePos = brainSystem.indexOf(`<${CharacterBrain.Settings.Tag.StoryState}>`);
      assert.equal(glossaryPos >= SECRET_SUITE.FirstIndex, true);
      assert.equal(storyStatePos > glossaryPos, true);

      const probeBudget = RequestBudget.create({
        contextLength: SECRET_SUITE.Context128k,
        replyReserve: SECRET_SUITE.ReplyReserve,
        charsPerToken: RequestBudget.StartingCharsPerToken,
      });
      const usedTokens = brainMessages.reduce(
        (total, message) => total + probeBudget.estimate(message.content),
        SECRET_SUITE.FirstIndex,
      );
      assert.equal(usedTokens <= probeBudget.limitTokens, true);
    } finally {
      world.store.close();
    }
  });

  it('includes secretPremise in Ensemble Director and Narrator when non-empty, omits when blank, places EnsembleSecretRule before 6. Output:, and rejects non-string secretPremise', async () => {
    const world = createWorldFixture({ pedantEnabled: false });
    try {
      const { store, campaign, frost, lize } = world;
      const planReply = buildTaggedDirectorPlan({
        presentSlugs: [frost.slug, lize.slug],
        pacing: Director.Settings.Pacing.FocusedOne,
        responders: [{ slug: lize.slug, beatGoal: SECRET_SUITE.DirectorGoal }],
        narratorDirective: SECRET_SUITE.EmptyText,
      });
      const { client, calls } = createScriptedClient([
        { text: planReply },
        { text: planReply },
        { text: planReply },
      ], { store });

      const baseDirectorOptions = {
        characters: [frost, lize],
        preState: campaign.sceneState,
        turnInput: SECRET_SUITE.TurnInput,
        mode: TurnMode.Normal,
        encounterRoll: SECRET_SUITE.EnsembleEncounterRoll,
        overruleLines: [SECRET_SUITE.OverruleSample],
        model: SECRET_SUITE.ModelMini,
        client,
      };

      await Director.planTurn({
        ...baseDirectorOptions,
        campaign: { ...campaign, secretPremise: SECRET_SUITE.SecretPremise },
      });
      const withSecretUser = calls[SECRET_SUITE.FirstIndex].payload.messages[SECRET_SUITE.UserIndex].content;
      const premisePos = withSecretUser.indexOf(SECRET_SUITE.PremiseHeading);
      const secretPos = withSecretUser.indexOf(Director.Settings.SecretPremiseHeading);
      const overrulePos = withSecretUser.indexOf(Director.Settings.PlayerOverrulesHeader);
      assert.equal(secretPos > premisePos, true);
      assert.equal(overrulePos > secretPos, true);
      assert.equal(withSecretUser.includes(SECRET_SUITE.SecretPremise), true);

      for (const [blankIndex, blankSecret] of SECRET_SUITE.BlankValues.entries()) {
        await Director.planTurn({
          ...baseDirectorOptions,
          campaign: { ...campaign, secretPremise: blankSecret },
        });
        const blankUser = calls[SECRET_SUITE.OneCount + blankIndex].payload.messages[SECRET_SUITE.UserIndex].content;
        assert.equal(blankUser.includes(Director.Settings.SecretPremiseHeading), false);
      }
    } finally {
      world.store.close();
    }

    const withSecretSystem = Narrator.buildMessages({
      campaign: {
        id: SECRET_SUITE.CampaignId,
        premise: SECRET_SUITE.Premise,
        secretPremise: SECRET_SUITE.SecretPremise,
      },
      campaignType: CampaignType.Ensemble,
      playerName: SECRET_SUITE.PlayerName,
      thisTurn: SECRET_SUITE.TurnInput,
    })[SECRET_SUITE.SystemIndex].content;
    const campaignClosePos = withSecretSystem.indexOf(`</${Narrator.Settings.Tag.Campaign}>`);
    const secretOpenPos = withSecretSystem.indexOf(`<${Narrator.Settings.Tag.SecretPremise}>`);
    assert.equal(campaignClosePos >= SECRET_SUITE.FirstIndex, true);
    assert.equal(secretOpenPos > campaignClosePos, true);
    assert.equal(
      TagReader.read(withSecretSystem, Narrator.Settings.Tag.SecretPremise)[SECRET_SUITE.FirstIndex].body.trim(),
      SECRET_SUITE.SecretPremise,
    );

    const ruleLinesDefault = readRuleLines(withSecretSystem);
    const defaultOutputIndex = ruleLinesDefault.findIndex((line) => line.startsWith(SECRET_SUITE.OutputRulePrefix));
    assert.equal(defaultOutputIndex > SECRET_SUITE.FirstIndex, true);
    assert.equal(ruleLinesDefault[defaultOutputIndex - SECRET_SUITE.OneCount], Narrator.Settings.EnsembleSecretRule);

    const withForcedSystem = Narrator.buildMessages({
      campaign: { id: SECRET_SUITE.CampaignId, premise: SECRET_SUITE.Premise },
      campaignType: CampaignType.Ensemble,
      playerName: SECRET_SUITE.PlayerName,
      forcedRelation: SECRET_SUITE.ForcedRelation,
      thisTurn: SECRET_SUITE.TurnInput,
    })[SECRET_SUITE.SystemIndex].content;
    const ruleLinesForced = readRuleLines(withForcedSystem);
    const forcedOutputIndex = ruleLinesForced.findIndex((line) => line.startsWith(SECRET_SUITE.OutputRulePrefix));
    assert.equal(forcedOutputIndex > SECRET_SUITE.FirstIndex, true);
    assert.equal(ruleLinesForced[forcedOutputIndex - SECRET_SUITE.OneCount], Narrator.Settings.EnsembleSecretRule);

    for (const blankSecret of SECRET_SUITE.BlankValues) {
      const blankSystem = Narrator.buildMessages({
        campaign: {
          id: SECRET_SUITE.CampaignId,
          premise: SECRET_SUITE.Premise,
          secretPremise: blankSecret,
        },
        campaignType: CampaignType.Ensemble,
        playerName: SECRET_SUITE.PlayerName,
        thisTurn: SECRET_SUITE.TurnInput,
      })[SECRET_SUITE.SystemIndex].content;
      assert.equal(
        TagReader.read(blankSystem, Narrator.Settings.Tag.SecretPremise).length,
        SECRET_SUITE.FirstIndex,
      );
    }

    for (const badSecret of SECRET_SUITE.InvalidStringValues) {
      assert.throws(
        () => Narrator.buildMessages({
          campaign: {
            id: SECRET_SUITE.CampaignId,
            premise: SECRET_SUITE.Premise,
            secretPremise: badSecret,
          },
          campaignType: CampaignType.Ensemble,
          thisTurn: SECRET_SUITE.TurnInput,
        }),
        TypeError,
      );
    }
  });
});
