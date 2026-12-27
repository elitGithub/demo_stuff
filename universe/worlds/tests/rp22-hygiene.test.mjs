import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { describe, it } from 'node:test';
import { CharacterBrain } from '../src/engine/CharacterBrain.mjs';
import { ContentGuidance } from '../src/engine/ContentGuidance.mjs';
import { Director } from '../src/engine/Director.mjs';
import { Narrator } from '../src/engine/Narrator.mjs';
import { SceneGate } from '../src/engine/SceneGate.mjs';
import { StreetLifeDealer } from '../src/engine/StreetLifeDealer.mjs';
import { TurnEngine } from '../src/engine/TurnEngine.mjs';
import { AbortError } from '../src/store/AbortError.mjs';
import { ReplyLogAction } from '../src/openrouter/ReplyLogAction.mjs';
import { ScribeService } from '../src/scribe/ScribeService.mjs';
import { EncounterConfig } from '../src/store/EncounterConfig.mjs';
import { SqliteStore } from '../src/store/SqliteStore.mjs';
import { BusyLevel } from '../src/store/enums/BusyLevel.mjs';
import { AmbienceCadence } from '../src/store/enums/AmbienceCadence.mjs';
import { CampaignType } from '../src/store/enums/CampaignType.mjs';
import { CharacterTier } from '../src/store/enums/CharacterTier.mjs';
import { RefusalPolicy } from '../src/store/enums/RefusalPolicy.mjs';
import { SceneSetting } from '../src/store/enums/SceneSetting.mjs';
import { SceneStyle } from '../src/store/enums/SceneStyle.mjs';
import { SceneType } from '../src/store/enums/SceneType.mjs';
import { SpeakerType } from '../src/store/enums/SpeakerType.mjs';
import { SpendStage } from '../src/store/enums/SpendStage.mjs';
import { TimeCause } from '../src/store/enums/TimeCause.mjs';
import { TimeOfDay } from '../src/store/enums/TimeOfDay.mjs';
import { TurnDuration } from '../src/store/enums/TurnDuration.mjs';
import { TurnMode } from '../src/store/enums/TurnMode.mjs';
import { TurnSize } from '../src/store/enums/TurnSize.mjs';

const Fixture = Object.freeze({
  MemoryDb: ':memory:',
  TempPrefix: 'worlds-rp22-hygiene-',
  TempDbName: 'worlds.sqlite',
  Zero: 0,
  One: 1,
  Two: 2,
  Three: 3,
  Four: 4,
  ContextLength: 16384,
  Models: Object.freeze({
    director: 'openai/gpt-4.1-mini',
    composer: 'openai/gpt-4.1',
    main: 'openai/gpt-4.1',
    recurring: 'openai/gpt-4.1-mini',
    scribe: 'openai/gpt-4.1-mini',
  }),
  CampaignTitle: 'RP22 Hygiene Test',
  CampaignPremise: 'A lantern-lit river town after curfew.',
  PlayerName: 'Frost',
  PlayerSlug: 'frost',
  CastName: 'Lize',
  CastSlug: 'lize',
  LocationTavern: 'Tavern',
  LocationLoft: 'Loft',
  LocationDarkAlley: 'Dark Alley',
  DayMonday: 'Monday',
  SlotMinutesNearBoundary: 170,
  LineSeparator: '\n',
  NoEncounterTag: '<encounter accepted="no"></encounter>',
  ZeroOdds: 0,
  FinishReasonStop: 'stop',
  ClientMethodComplete: 'complete',
  ClientMethodStream: 'stream',
  FunctionType: 'function',
  LogLevelInfo: 'info',
  LogLevelWarn: 'warn',
  LogLevelError: 'error',
  ExpectedActionValue: 'director_gate_replan',
  ExpectedActionLabel: 'Director Gate Replan',
  SoloWrongMarker: 'WRONG:',
  CharacterInfoBoundaryMarker: 'Information boundary:',
  GateCorrectionOpenTag: '<gate_correction>',
  GateCorrectionCloseTag: '</gate_correction>',
  GateCorrectionSample: 'Stay on Day 1, Night at Tavern.',
  GateCorrectionWhitespace: '   \n\t  ',
  InvalidGateCorrections: Object.freeze([42, true, [], {}]),
  PlayerDrinkText: '*I sit back, drinking*',
  PlayerWalkLoftText: 'I walk to the Loft.',
  PlayerSteadyTalkText: 'I raise my mug and nod across the bar.',
  PlayerCutAwayText: 'Meanwhile in the tavern, Lize counts the silver coins.',
  HeaderEveningTavern: '*[Day 1, Night, Tavern]*\nI order another ale.',
  HeaderNightDarkAlley: '*[Day 1, Night, Dark Alley]*\nI step into the alley.',
  TimeStoryReasonOvernight: 'slept overnight in the loft',
  TimeStoryReasonWearsOn: 'the night wears on',
  DarkAlleySituation: 'Rain glistens on the cobblestones of the dark alley.',
  DarkAlleyNarratorDirective: 'Keep the beat grounded in the dark alley at night.',
  DarkAlleyNarration: 'Rain beads along the alley eaves as Frost scans the shadows.',
  LoftMidnightSituation: 'Frost reaches the dim loft as midnight settles.',
  LoftMidnightNarratorDirective: 'Set the midnight arrival in the loft.',
  LoftMidnightNarration: 'The loft floorboards creak as Frost steps inside at midnight.',
  LoftDawnSituation: 'Sunlight streams into the loft the next morning.',
  LoftDawnNarratorDirective: 'Describe waking up at dawn in the loft.',
  TavernNightSituation: 'The tavern stays dim and warm around the hearth.',
  TavernNightNarratorDirective: 'Keep the beat grounded at the tavern bar.',
  TavernBeatGoal: 'Pour another mug and answer Frost.',
  LoftBeatGoal: 'Stretch awake at dawn in the loft.',
  TavernNarration: 'The fire pops in the tavern hearth as Frost leans back with his mug.',
  LizeThoughts: 'He is staying put for another drink.',
  LizeReply: '"Another round, then," Lize says, sliding a fresh mug over.',
  BarkeepHandle: 'barkeep',
  BarkeepName: 'Bram',
  BarkeepSpecies: 'Human',
  BarkeepGender: 'Male',
  BarkeepAge: 'Middle-aged',
  BarkeepRole: 'Tavern keeper',
  BarkeepDemeanor: 'Steady',
  BarkeepStatus: 'Wiping glasses behind the bar',
  BarkeepAppearance: 'Broad-shouldered in a stained apron.',
  FactKeyHearth: 'hearth',
  FactTextHearth: 'A peat fire crackles behind the tavern bar.',
  FactTextBlockedUpdate: 'Cold ashes fill the stone fireplace.',
  ExpectedLockedClockText: 'Day 1, Night',
  ExpectedMidnightClockText: 'Day 1, Midnight',
  ExpectedSceneChangedNoText: '<scene changed="no">',
  ExpectedBindingAnchorLine: 'Binding scene anchor: stay on Day 1, Night at Tavern; do NOT skip time or relocate.',
  DirectorMissedProse: 'Just plain prose with no XML tags at all.',
  TransientReplanErrorMessage: 'replan upstream 502',
  AbortReplanErrorMessage: 'user cancelled turn',
  NarratorModeInputMarker: 'NARRATOR MODE',
  StageNoteMarker: '[Stage note]',
  SpendQuerySql: 'SELECT id, stage, turn_id FROM spend_log ORDER BY rowid ASC',
  DirectionLengthShort: 'short',
  EmptyRollObject: Object.freeze({
    triggered: false,
    forced: false,
    targetKind: null,
    stance: null,
    plausibilityRequired: false,
    slots: Object.freeze([]),
    category: null,
    targetSlug: null,
  }),
  StoryStateStub: 'Current scene: Tavern | Day 1, Night.',
  EmptyArray: Object.freeze([]),
  EmptyText: '',
  PromptTokensSample: 120,
  CompletionTokensSample: 40,
  CostUsdSample: 0.001,
  PromptCharsSample: 480,
});

/**
 * @param {ReadonlyArray<string>} lines
 * @returns {string}
 */
function joinLines(lines) {
  return lines.join(Fixture.LineSeparator);
}

/**
 * @returns {object}
 */
function createCaptureLog() {
  const entries = [];
  return {
    entries,
    /**
     * @param {string} scope
     * @param {object} [fields]
     */
    info(scope, fields = {}) {
      entries.push({ level: Fixture.LogLevelInfo, scope, fields });
    },
    /**
     * @param {string} scope
     * @param {object} [fields]
     */
    warn(scope, fields = {}) {
      entries.push({ level: Fixture.LogLevelWarn, scope, fields });
    },
    /**
     * @param {string} scope
     * @param {object} [fields]
     */
    error(scope, fields = {}) {
      entries.push({ level: Fixture.LogLevelError, scope, fields });
    },
  };
}

/**
 * @param {ReadonlyArray<{text?: string, error?: Error}>} responses
 * @param {{store?: SqliteStore | null, campaignId?: string | null}} [options]
 * @returns {{client: object, calls: Array<{method: string, payload: object, spendId: string | null}>}}
 * @throws {Error}
 */
function createScriptedClient(responses, { store = null, campaignId = null } = {}) {
  const calls = [];
  let cursor = Fixture.Zero;

  /**
   * @param {string} method
   * @param {object} payload
   * @returns {Promise<{text: string, truncated: boolean, finishReason: string, spendId: string | null}>}
   * @throws {Error}
   */
  async function handleCall(method, payload) {
    const entry = responses[cursor];
    cursor += Fixture.One;
    if (entry === undefined) {
      throw new Error(`Unexpected scripted OpenRouter call at index ${cursor - Fixture.One}.`);
    }
    let spendId = null;
    if (store !== null && entry.error === undefined) {
      const spendRow = store.recordSpend({
        campaignId,
        stage: payload.stage ?? SpendStage.Director,
        model: payload.model,
        promptChars: Fixture.PromptCharsSample,
        promptTokens: Fixture.PromptTokensSample,
        completionTokens: Fixture.CompletionTokensSample,
        costUsd: Fixture.CostUsdSample,
      });
      spendId = spendRow.id;
    }
    calls.push({ method, payload, spendId });
    if (entry.error !== undefined) {
      throw entry.error;
    }
    if (method === Fixture.ClientMethodStream && typeof payload.onDelta === Fixture.FunctionType) {
      await payload.onDelta(entry.text);
    }
    return {
      text: entry.text,
      truncated: false,
      finishReason: Fixture.FinishReasonStop,
      spendId,
    };
  }

  return {
    calls,
    client: {
      complete(payload) {
        return handleCall(Fixture.ClientMethodComplete, payload);
      },
      stream(payload) {
        return handleCall(Fixture.ClientMethodStream, payload);
      },
    },
  };
}

/**
 * @param {{campaignType?: string, dbPath?: string, withTavernNpc?: boolean, withHearthFact?: boolean, autoAdvanceClock?: boolean, slotMinutes?: number}} [options]
 * @returns {{store: SqliteStore, campaign: object, player: object, castMember: object | null, tavernNpc: object | null}}
 * @throws {Error}
 */
function createTavernNightWorld({
  campaignType = CampaignType.Solo,
  dbPath = Fixture.MemoryDb,
  withTavernNpc = false,
  withHearthFact = false,
  autoAdvanceClock = false,
  slotMinutes = Fixture.Zero,
} = {}) {
  const store = new SqliteStore(dbPath);
  store.updateSettings({ pedantEnabled: false, models: Fixture.Models });
  const initialFacts = withHearthFact
    ? [Object.freeze({ key: Fixture.FactKeyHearth, text: Fixture.FactTextHearth })]
    : [];
  const campaign = store.createCampaign({
    campaignType,
    title: Fixture.CampaignTitle,
    premise: Fixture.CampaignPremise,
    autoAdvanceClock,
    encounterPublicOdds: Fixture.ZeroOdds,
    encounterPrivateOdds: Fixture.ZeroOdds,
    timeRollOdds: Fixture.ZeroOdds,
    encounterConfig: EncounterConfig.empty().toObject(),
    sceneState: {
      sceneNumber: Fixture.One,
      day: Fixture.One,
      timeLabel: TimeOfDay.label(TimeOfDay.Night),
      slotMinutes,
      dayOfWeek: Fixture.DayMonday,
      location: Fixture.LocationTavern,
      sceneType: SceneType.Public,
      busyLevel: BusyLevel.Sparse,
      setting: SceneSetting.Indoors,
      facts: initialFacts,
      presentIds: [],
      remoteIds: [],
      offscreenNotes: {},
      activeWalkOns: [],
      style: SceneStyle.None,
      pinnedStyle: null,
    },
  });
  const player = store.createCharacter(campaign.id, {
    slug: Fixture.PlayerSlug,
    name: Fixture.PlayerName,
    isPlayer: true,
    tier: CharacterTier.Main,
  });
  let castMember = null;
  if (campaignType === CampaignType.Ensemble) {
    castMember = store.createCharacter(campaign.id, {
      slug: Fixture.CastSlug,
      name: Fixture.CastName,
      isPlayer: false,
      tier: CharacterTier.Main,
    });
  }
  const presentIds = castMember !== null ? [player.id, castMember.id] : [player.id];
  const updatedCampaign = store.updateCampaign(campaign.id, {
    playerCharacterId: player.id,
    sceneState: {
      ...campaign.sceneState,
      presentIds,
    },
  });
  let tavernNpc = null;
  if (withTavernNpc) {
    tavernNpc = store.createEncounterNpc(campaign.id, {
      handle: Fixture.BarkeepHandle,
      name: Fixture.BarkeepName,
      species: Fixture.BarkeepSpecies,
      gender: Fixture.BarkeepGender,
      age: Fixture.BarkeepAge,
      role: Fixture.BarkeepRole,
      demeanor: Fixture.BarkeepDemeanor,
      status: Fixture.BarkeepStatus,
      appearance: Fixture.BarkeepAppearance,
    });
  }
  return { store, campaign: updatedCampaign, player, castMember, tavernNpc };
}

/**
 * @param {{campaignType: string, sceneChanged: boolean, location: string, day: number, timeLabel: string, situation: string, narratorDirective: string, sceneType?: string, duration?: string, timeTag?: string | null, inputKind?: string, npcLeaves?: ReadonlyArray<string>, responderGoal?: string | null, extraLines?: ReadonlyArray<string>}} options
 * @returns {string}
 */
function buildDirectorXml({
  campaignType,
  sceneChanged,
  location,
  day,
  timeLabel,
  situation,
  narratorDirective,
  sceneType = SceneType.Public,
  duration = TurnDuration.Moment,
  timeTag = null,
  inputKind = Director.Settings.InputKind.PlayerAction,
  npcLeaves = Fixture.EmptyArray,
  responderGoal = null,
  extraLines = Fixture.EmptyArray,
}) {
  const isEnsemble = campaignType === CampaignType.Ensemble;
  const changedValue = sceneChanged ? Director.Settings.Bool.Yes : Director.Settings.Bool.No;
  const lines = [
    `<scene changed="${changedValue}">${location} | day ${day} | ${timeLabel} | ${sceneType}</scene>`,
    `<duration>${duration}</duration>`,
  ];
  if (timeTag !== null) {
    lines.push(timeTag);
  }
  lines.push(`<situation>${situation}</situation>`);
  lines.push(`<input>${inputKind}</input>`);
  for (const leaveSlug of npcLeaves) {
    lines.push(`<npc_leave handle="${leaveSlug}"/>`);
  }
  lines.push(Fixture.NoEncounterTag);
  if (isEnsemble && responderGoal !== null) {
    lines.push(`<pacing>${Director.Settings.Pacing.FocusedOne}</pacing>`);
    lines.push(`<narrator>${narratorDirective}</narrator>`);
    lines.push(
      `<direction to="${Fixture.CastSlug}" reacting="${Director.Settings.ReactingPlayer}" length="${Fixture.DirectionLengthShort}">${responderGoal}</direction>`,
    );
  } else {
    lines.push(`<pacing>${Director.Settings.Pacing.NarratorOnly}</pacing>`);
    lines.push(`<narrator>${narratorDirective}</narrator>`);
  }
  lines.push(`<style>${SceneStyle.None}</style>`);
  lines.push(...extraLines);
  return joinLines(lines);
}

/**
 * @param {string} thoughts
 * @param {string} reply
 * @returns {string}
 */
function buildBrainXml(thoughts, reply) {
  return joinLines([
    `<thoughts>${thoughts}</thoughts>`,
    `<reply>${reply}</reply>`,
    `<next>${Fixture.PlayerName}</next>`,
  ]);
}

describe('RP #22 prompt rules, ReplyLogAction.DirectorGateReplan, and Director gateCorrection', () => {
  it('exposes ReplyLogAction.DirectorGateReplan with frozen enum membership and label()', () => {
    assert.equal(ReplyLogAction.DirectorGateReplan, Fixture.ExpectedActionValue);
    assert.equal(ReplyLogAction.AllValues.includes(ReplyLogAction.DirectorGateReplan), true);
    assert.equal(ReplyLogAction.label(ReplyLogAction.DirectorGateReplan), Fixture.ExpectedActionLabel);
  });

  it('includes DoorwaySceneRule and AntiLoopRule in Solo and Ensemble Director prompts and handles gateCorrection strictly', async () => {
    for (const campaignType of [CampaignType.Solo, CampaignType.Ensemble]) {
      const world = createTavernNightWorld({ campaignType });
      try {
        const characters = world.castMember !== null ? [world.player, world.castMember] : [world.player];
        const steadyReply = buildDirectorXml({
          campaignType,
          sceneChanged: false,
          location: Fixture.LocationTavern,
          day: Fixture.One,
          timeLabel: TimeOfDay.label(TimeOfDay.Night),
          situation: Fixture.TavernNightSituation,
          narratorDirective: Fixture.TavernNightNarratorDirective,
        });
        const { client, calls } = createScriptedClient([
          { text: steadyReply },
          { text: steadyReply },
        ]);

        for (const invalidCorrection of Fixture.InvalidGateCorrections) {
          await assert.rejects(
            () => Director.planTurn({
              campaign: world.campaign,
              characters,
              preState: world.campaign.sceneState,
              turnInput: Fixture.PlayerDrinkText,
              mode: TurnMode.Normal,
              gateCorrection: invalidCorrection,
              encounterRoll: Fixture.EmptyRollObject,
              model: Fixture.Models.director,
              client,
            }),
            TypeError,
          );
        }

        await Director.planTurn({
          campaign: world.campaign,
          characters,
          preState: world.campaign.sceneState,
          turnInput: Fixture.PlayerDrinkText,
          mode: TurnMode.Normal,
          gateCorrection: Fixture.GateCorrectionWhitespace,
          encounterRoll: Fixture.EmptyRollObject,
          model: Fixture.Models.director,
          client,
        });

        await Director.planTurn({
          campaign: world.campaign,
          characters,
          preState: world.campaign.sceneState,
          turnInput: Fixture.PlayerDrinkText,
          mode: TurnMode.Normal,
          gateCorrection: Fixture.GateCorrectionSample,
          encounterRoll: Fixture.EmptyRollObject,
          model: Fixture.Models.director,
          client,
        });

        const whitespaceSystem = calls[Fixture.Zero].payload.messages[Fixture.Zero].content;
        const whitespaceUser = calls[Fixture.Zero].payload.messages[Fixture.One].content;
        const correctionUser = calls[Fixture.One].payload.messages[Fixture.One].content;

        const hooksIndex = whitespaceSystem.indexOf(Director.Settings.CampaignHooksRule);
        const doorwayIndex = whitespaceSystem.indexOf(Director.Settings.DoorwaySceneRule);
        const antiLoopIndex = whitespaceSystem.indexOf(Director.Settings.AntiLoopRule);
        assert.ok(hooksIndex >= Fixture.Zero);
        assert.ok(doorwayIndex > hooksIndex);
        assert.ok(antiLoopIndex > doorwayIndex);
        assert.equal(whitespaceUser.includes(Fixture.GateCorrectionOpenTag), false);
        assert.equal(correctionUser.includes(Fixture.GateCorrectionOpenTag), true);
        assert.equal(correctionUser.includes(Fixture.GateCorrectionSample), true);
        assert.equal(correctionUser.includes(Fixture.GateCorrectionCloseTag), true);
      } finally {
        world.store.close();
      }
    }
  });

  it('places PhysicalStateAndPropRule right after EpistemicRule in Solo and Ensemble Narrator prompts and adds AntiLoopRule and PhysicalStateAndPropRule to CharacterBrain', () => {
    const soloWorld = createTavernNightWorld({ campaignType: CampaignType.Solo });
    const ensembleWorld = createTavernNightWorld({ campaignType: CampaignType.Ensemble });
    try {
      const soloMessages = Narrator.buildMessages({
        campaign: soloWorld.campaign,
        campaignType: CampaignType.Solo,
        playerName: Fixture.PlayerName,
        thisTurn: Fixture.PlayerDrinkText,
        direction: Fixture.TavernNightNarratorDirective,
      });
      const soloSystem = soloMessages[Fixture.Zero].content;
      const soloEpistemicIndex = soloSystem.indexOf(Narrator.Settings.EpistemicRule);
      const soloPropIndex = soloSystem.indexOf(Narrator.Settings.PhysicalStateAndPropRule);
      const soloWrongIndex = soloSystem.indexOf(Fixture.SoloWrongMarker);
      assert.ok(soloEpistemicIndex >= Fixture.Zero);
      assert.ok(soloPropIndex > soloEpistemicIndex);
      assert.ok(soloWrongIndex > soloPropIndex);

      const ensembleMessages = Narrator.buildMessages({
        campaign: ensembleWorld.campaign,
        campaignType: CampaignType.Ensemble,
        playerName: Fixture.PlayerName,
        storyState: Fixture.StoryStateStub,
        thisTurn: Fixture.PlayerDrinkText,
        direction: Fixture.TavernNightNarratorDirective,
      });
      const ensembleSystem = ensembleMessages[Fixture.Zero].content;
      const ensembleEpistemicIndex = ensembleSystem.indexOf(Narrator.Settings.EpistemicRule);
      const ensemblePropIndex = ensembleSystem.indexOf(Narrator.Settings.PhysicalStateAndPropRule);
      const ensembleSecretIndex = ensembleSystem.indexOf(Narrator.Settings.EnsembleSecretRule);
      assert.ok(ensembleEpistemicIndex >= Fixture.Zero);
      assert.ok(ensemblePropIndex > ensembleEpistemicIndex);
      assert.ok(ensembleSecretIndex > ensemblePropIndex);

      const brainMessages = CharacterBrain.buildMessages({
        campaign: ensembleWorld.campaign,
        character: ensembleWorld.castMember,
        card: ensembleWorld.castMember.card,
        entries: Fixture.EmptyArray,
        playerName: Fixture.PlayerName,
        storyState: Fixture.StoryStateStub,
        thisTurn: Fixture.PlayerDrinkText,
        direction: {
          reacting: Director.Settings.ReactingPlayer,
          beatGoal: Fixture.TavernBeatGoal,
        },
      });
      const brainSystem = brainMessages[Fixture.Zero].content;
      const infoBoundaryIndex = brainSystem.indexOf(Fixture.CharacterInfoBoundaryMarker);
      const brainAntiLoopIndex = brainSystem.indexOf(CharacterBrain.Settings.AntiLoopRule);
      const brainPropIndex = brainSystem.indexOf(CharacterBrain.Settings.PhysicalStateAndPropRule);
      const brainCanonIndex = brainSystem.indexOf(CharacterBrain.Settings.CanonRuleWithoutGlossary);
      assert.ok(infoBoundaryIndex >= Fixture.Zero);
      assert.ok(brainAntiLoopIndex > infoBoundaryIndex);
      assert.ok(brainPropIndex > brainAntiLoopIndex);
      assert.ok(brainCanonIndex > brainPropIndex);
    } finally {
      soloWorld.store.close();
      ensembleWorld.store.close();
    }
  });
});

describe('SceneGate <scene>-only clock check under playerHeader', () => {
  it('records Clock / PlayerHeaderBinding when playerHeader is set and sceneClock conflicts without a clockReport', () => {
    const preState = {
      sceneNumber: Fixture.One,
      day: Fixture.One,
      timeLabel: TimeOfDay.label(TimeOfDay.Night),
      slotMinutes: Fixture.Zero,
      dayOfWeek: Fixture.DayMonday,
      location: Fixture.LocationTavern,
      sceneType: SceneType.Public,
      busyLevel: BusyLevel.Sparse,
      setting: SceneSetting.Indoors,
      facts: [],
    };
    const playerHeader = {
      rawHeader: Fixture.HeaderEveningTavern,
      day: Fixture.One,
      dayOfWeek: null,
      timeOfDay: TimeOfDay.Night,
      hours: null,
      minutes: null,
      location: Fixture.LocationTavern,
    };

    const mismatchGate = SceneGate.evaluate({
      preState,
      effectivePreState: preState,
      playerText: Fixture.HeaderEveningTavern,
      mode: TurnMode.Normal,
      playerHeader,
      headerSceneChanged: false,
      encounterArrived: false,
      autoAdvanceClock: false,
      plan: {
        sceneChanged: false,
        location: Fixture.LocationTavern,
        clockReport: null,
        sceneClock: { day: Fixture.Two, timeOfDay: TimeOfDay.Dawn },
        duration: TurnDuration.Moment,
        busyLevel: null,
        setting: null,
        factOps: [],
        factDrops: [],
      },
    });
    assert.deepEqual(mismatchGate.rejectedChanges, [
      {
        kind: SceneGate.Settings.RejectionKind.Clock,
        reason: SceneGate.Settings.RejectionReason.PlayerHeaderBinding,
      },
    ]);

    const matchingGate = SceneGate.evaluate({
      preState,
      effectivePreState: preState,
      playerText: Fixture.HeaderEveningTavern,
      mode: TurnMode.Normal,
      playerHeader,
      headerSceneChanged: false,
      encounterArrived: false,
      autoAdvanceClock: false,
      plan: {
        sceneChanged: false,
        location: Fixture.LocationTavern,
        clockReport: null,
        sceneClock: { day: Fixture.One, timeOfDay: TimeOfDay.Night },
        duration: TurnDuration.Moment,
        busyLevel: null,
        setting: null,
        factOps: [],
        factDrops: [],
      },
    });
    assert.equal(matchingGate.rejectedChanges.length, Fixture.Zero);
  });
});

describe('TurnEngine 1-shot SceneGate Director re-plan and fallback safety', () => {
  it('re-plans Turn #17 exact repro once with DirectorGateReplan, zero rejected-text echo, Tavern prose, and both Director spendIds linked', async () => {
    const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), Fixture.TempPrefix));
    const dbPath = path.join(tempDir, Fixture.TempDbName);
    const world = createTavernNightWorld({
      campaignType: CampaignType.Solo,
      dbPath,
      withTavernNpc: true,
      withHearthFact: true,
    });
    const captureLog = createCaptureLog();
    try {
      const attemptZeroXml = buildDirectorXml({
        campaignType: CampaignType.Solo,
        sceneChanged: true,
        location: Fixture.LocationLoft,
        day: Fixture.Two,
        timeLabel: TimeOfDay.label(TimeOfDay.Dawn),
        timeTag: `<time cause="${TimeCause.Player}">${Fixture.TimeStoryReasonOvernight}</time>`,
        situation: Fixture.LoftDawnSituation,
        narratorDirective: Fixture.LoftDawnNarratorDirective,
      });
      const attemptOneXml = buildDirectorXml({
        campaignType: CampaignType.Solo,
        sceneChanged: false,
        location: Fixture.LocationTavern,
        day: Fixture.One,
        timeLabel: TimeOfDay.label(TimeOfDay.Night),
        situation: Fixture.TavernNightSituation,
        narratorDirective: Fixture.TavernNightNarratorDirective,
      });
      const { client, calls } = createScriptedClient(
        [
          { text: attemptZeroXml },
          { text: attemptOneXml },
          { text: Fixture.TavernNarration },
        ],
        { store: world.store, campaignId: world.campaign.id },
      );

      const engine = new TurnEngine({
        store: world.store,
        client,
        scribeService: new ScribeService({ store: world.store }),
        modelCatalog: { contextLength: () => Fixture.ContextLength },
        serverLog: captureLog,
      });

      const phaseEvents = [];
      const result = await engine.runTurn({
        campaignId: world.campaign.id,
        text: Fixture.PlayerDrinkText,
        emit: (eventPayload) => {
          if (eventPayload.event === TurnEngine.Settings.Event.Phase) {
            phaseEvents.push(eventPayload.data.phase);
          }
        },
      });

      assert.equal(calls.length, Fixture.Three);
      assert.equal(calls[Fixture.Zero].payload.logContext.action, ReplyLogAction.Play);
      assert.equal(calls[Fixture.One].payload.logContext.action, ReplyLogAction.DirectorGateReplan);

      const replanUserPrompt = calls[Fixture.One].payload.messages[Fixture.One].content;
      const openIdx = replanUserPrompt.indexOf(Fixture.GateCorrectionOpenTag);
      const closeIdx = replanUserPrompt.indexOf(Fixture.GateCorrectionCloseTag);
      assert.ok(openIdx >= Fixture.Zero);
      assert.ok(closeIdx > openIdx);
      const gateCorrectionBody = replanUserPrompt.slice(openIdx, closeIdx + Fixture.GateCorrectionCloseTag.length);
      assert.equal(gateCorrectionBody.includes(Fixture.ExpectedLockedClockText), true);
      assert.equal(gateCorrectionBody.includes(Fixture.LocationTavern), true);
      assert.equal(gateCorrectionBody.includes(Fixture.ExpectedSceneChangedNoText), true);
      assert.equal(gateCorrectionBody.includes(Fixture.LocationLoft), false);
      assert.equal(gateCorrectionBody.includes(TimeOfDay.label(TimeOfDay.Dawn)), false);
      assert.equal(gateCorrectionBody.includes(Fixture.TimeStoryReasonOvernight), false);

      const narratorUserPrompt = calls[Fixture.Two].payload.messages[Fixture.One].content;
      assert.equal(narratorUserPrompt.includes(Fixture.TavernNightNarratorDirective), true);
      assert.equal(narratorUserPrompt.includes(Fixture.LocationLoft), false);
      assert.equal(narratorUserPrompt.includes(Fixture.ExpectedBindingAnchorLine), false);

      assert.equal(result.sceneState.sceneNumber, Fixture.One);
      assert.equal(result.sceneState.day, Fixture.One);
      assert.equal(result.sceneState.timeLabel, TimeOfDay.label(TimeOfDay.Night));
      assert.equal(result.sceneState.location, Fixture.LocationTavern);
      assert.equal(result.plan.sceneChanged, false);
      assert.equal(
        result.plan.gateRejections.some(
          (entry) => entry.kind === SceneGate.Settings.RejectionKind.Clock,
        ),
        true,
      );
      assert.equal(
        phaseEvents.filter((phase) => phase === TurnEngine.Settings.Phase.DirectorDone).length,
        Fixture.One,
      );
      const gateInfoLogs = captureLog.entries.filter(
        (entry) => entry.level === Fixture.LogLevelInfo && entry.scope === TurnEngine.Settings.GateLogScope,
      );
      assert.equal(gateInfoLogs.length, Fixture.One);

      const npcs = world.store.listAllEncounterNpcs(world.campaign.id);
      assert.equal(npcs.length, Fixture.One);
      assert.equal(npcs[Fixture.Zero].active, true);

      world.store.close();
      const rawDb = new DatabaseSync(dbPath);
      try {
        const spendRows = rawDb.prepare(Fixture.SpendQuerySql).all();
        assert.equal(spendRows.length, Fixture.Three);
        assert.deepEqual(
          spendRows.map((row) => row.id),
          [calls[Fixture.Zero].spendId, calls[Fixture.One].spendId, calls[Fixture.Two].spendId],
        );
        assert.deepEqual(
          spendRows.map((row) => row.turn_id),
          [result.assistantTurn.id, result.assistantTurn.id, result.assistantTurn.id],
        );
      } finally {
        rawDb.close();
      }
    } finally {
      world.store.close();
      fs.rmSync(tempDir, { recursive: true, force: true });
    }
  });

  it('caps re-plan at 1 on double-failure, clamps paired unrequested relocation to Tavern, preserves Tavern NPCs, and injects Binding scene anchor into Narrator and CharacterBrain without touching mindPacket.direction', async () => {
    const world = createTavernNightWorld({
      campaignType: CampaignType.Ensemble,
      withTavernNpc: true,
      withHearthFact: true,
    });
    try {
      const badRelocationXml = buildDirectorXml({
        campaignType: CampaignType.Ensemble,
        sceneChanged: true,
        location: Fixture.LocationLoft,
        sceneType: SceneType.Private,
        day: Fixture.Two,
        timeLabel: TimeOfDay.label(TimeOfDay.Dawn),
        situation: Fixture.LoftDawnSituation,
        narratorDirective: Fixture.LoftDawnNarratorDirective,
        responderGoal: Fixture.LoftBeatGoal,
      });
      const { client, calls } = createScriptedClient([
        { text: badRelocationXml },
        { text: badRelocationXml },
        { text: Fixture.TavernNarration },
        { text: buildBrainXml(Fixture.LizeThoughts, Fixture.LizeReply) },
      ]);
      const engine = new TurnEngine({
        store: world.store,
        client,
        scribeService: new ScribeService({ store: world.store }),
        modelCatalog: { contextLength: () => Fixture.ContextLength },
      });

      const result = await engine.runTurn({
        campaignId: world.campaign.id,
        text: Fixture.PlayerDrinkText,
      });

      assert.equal(calls.length, Fixture.Four);
      assert.equal(calls[Fixture.One].payload.logContext.action, ReplyLogAction.DirectorGateReplan);
      assert.equal(result.plan.sceneChanged, false);
      assert.equal(result.plan.sceneType, SceneType.Public);
      assert.equal(result.sceneState.sceneNumber, Fixture.One);
      assert.equal(result.sceneState.day, Fixture.One);
      assert.equal(result.sceneState.timeLabel, TimeOfDay.label(TimeOfDay.Night));
      assert.equal(result.sceneState.location, Fixture.LocationTavern);
      assert.equal(result.sceneState.sceneType, SceneType.Public);
      assert.equal(result.sceneState.facts.length, Fixture.One);
      assert.equal(result.sceneState.facts[Fixture.Zero].key, Fixture.FactKeyHearth);

      const npcs = world.store.listAllEncounterNpcs(world.campaign.id);
      assert.equal(npcs.length, Fixture.One);
      assert.equal(npcs[Fixture.Zero].active, true);

      const narratorUserPrompt = calls[Fixture.Two].payload.messages[Fixture.One].content;
      const brainUserPrompt = calls[Fixture.Three].payload.messages[Fixture.One].content;
      assert.equal(narratorUserPrompt.includes(Fixture.StageNoteMarker), true);
      assert.equal(narratorUserPrompt.includes(Fixture.ExpectedBindingAnchorLine), true);
      assert.equal(brainUserPrompt.includes(Fixture.StageNoteMarker), true);
      assert.equal(brainUserPrompt.includes(Fixture.ExpectedBindingAnchorLine), true);

      const characterBeat = result.assistantTurn.beats.find(
        (beat) => beat.speakerType === SpeakerType.Character,
      );
      assert.deepEqual(characterBeat.mindPacket.direction, {
        reacting: Director.Settings.ReactingPlayer,
        beatGoal: Fixture.LoftBeatGoal,
        refs: Fixture.EmptyArray,
        focus: Fixture.EmptyText,
        size: TurnSize.Default,
      });
      assert.equal(characterBeat.mindPacket.direction.beatGoal.includes(Fixture.ExpectedBindingAnchorLine), false);
    } finally {
      world.store.close();
    }
  });

  it('falls back cleanly with Tavern clamp and Binding scene anchor when Attempt 1 returns directorMissed or throws a non-abort error, while rethrowing AbortError', async () => {
    const missedWorld = createTavernNightWorld({
      campaignType: CampaignType.Solo,
      withTavernNpc: true,
      withHearthFact: true,
    });
    const errorWorld = createTavernNightWorld({
      campaignType: CampaignType.Solo,
      withTavernNpc: true,
      withHearthFact: true,
    });
    const abortWorld = createTavernNightWorld({ campaignType: CampaignType.Solo });
    const captureLog = createCaptureLog();
    try {
      const badRelocationXml = buildDirectorXml({
        campaignType: CampaignType.Solo,
        sceneChanged: true,
        location: Fixture.LocationLoft,
        day: Fixture.Two,
        timeLabel: TimeOfDay.label(TimeOfDay.Dawn),
        situation: Fixture.LoftDawnSituation,
        narratorDirective: Fixture.LoftDawnNarratorDirective,
      });

      const missedRun = createScriptedClient([
        { text: badRelocationXml },
        { text: Fixture.DirectorMissedProse },
        { text: Fixture.DirectorMissedProse },
        { text: Fixture.TavernNarration },
      ]);
      const missedEngine = new TurnEngine({
        store: missedWorld.store,
        client: missedRun.client,
        scribeService: new ScribeService({ store: missedWorld.store }),
        modelCatalog: { contextLength: () => Fixture.ContextLength },
      });
      const missedResult = await missedEngine.runTurn({
        campaignId: missedWorld.campaign.id,
        text: Fixture.PlayerDrinkText,
      });
      assert.equal(missedResult.plan.directorMissed, false);
      assert.equal(missedResult.plan.sceneChanged, false);
      assert.equal(missedResult.sceneState.location, Fixture.LocationTavern);
      assert.equal(missedResult.sceneState.timeLabel, TimeOfDay.label(TimeOfDay.Night));
      assert.equal(missedWorld.store.listAllEncounterNpcs(missedWorld.campaign.id)[Fixture.Zero].active, true);
      const missedNarratorPrompt = missedRun.calls[Fixture.Three].payload.messages[Fixture.One].content;
      assert.equal(missedNarratorPrompt.includes(Fixture.ExpectedBindingAnchorLine), true);

      const errorRun = createScriptedClient([
        { text: badRelocationXml },
        { error: new Error(Fixture.TransientReplanErrorMessage) },
        { text: Fixture.TavernNarration },
      ]);
      const errorEngine = new TurnEngine({
        store: errorWorld.store,
        client: errorRun.client,
        scribeService: new ScribeService({ store: errorWorld.store }),
        modelCatalog: { contextLength: () => Fixture.ContextLength },
        serverLog: captureLog,
      });
      const errorResult = await errorEngine.runTurn({
        campaignId: errorWorld.campaign.id,
        text: Fixture.PlayerDrinkText,
      });
      assert.equal(errorResult.plan.sceneChanged, false);
      assert.equal(errorResult.sceneState.location, Fixture.LocationTavern);
      assert.equal(errorResult.sceneState.timeLabel, TimeOfDay.label(TimeOfDay.Night));
      assert.equal(errorWorld.store.listAllEncounterNpcs(errorWorld.campaign.id)[Fixture.Zero].active, true);
      const errorNarratorPrompt = errorRun.calls[Fixture.Two].payload.messages[Fixture.One].content;
      assert.equal(errorNarratorPrompt.includes(Fixture.ExpectedBindingAnchorLine), true);
      const warnEntries = captureLog.entries.filter(
        (entry) => entry.level === Fixture.LogLevelWarn && entry.scope === TurnEngine.Settings.GateLogScope,
      );
      assert.equal(warnEntries.length, Fixture.One);
      assert.equal(warnEntries[Fixture.Zero].fields.message.includes(Fixture.TransientReplanErrorMessage), true);

      const abortRun = createScriptedClient([
        { text: badRelocationXml },
        { error: new AbortError(Fixture.AbortReplanErrorMessage) },
      ]);
      const abortEngine = new TurnEngine({
        store: abortWorld.store,
        client: abortRun.client,
        scribeService: new ScribeService({ store: abortWorld.store }),
        modelCatalog: { contextLength: () => Fixture.ContextLength },
      });
      await assert.rejects(
        () => abortEngine.runTurn({
          campaignId: abortWorld.campaign.id,
          text: Fixture.PlayerDrinkText,
        }),
        (error) => AbortError.is(error),
      );
    } finally {
      missedWorld.store.close();
      errorWorld.store.close();
      abortWorld.store.close();
    }
  });

  it('isolates initialMode across Attempt 0 cut-away so Attempt 1 does not inherit TurnMode.Narrator', async () => {
    const world = createTavernNightWorld({ campaignType: CampaignType.Ensemble });
    try {
      const attemptZeroCutAway = buildDirectorXml({
        campaignType: CampaignType.Ensemble,
        sceneChanged: true,
        location: Fixture.LocationLoft,
        day: Fixture.Two,
        timeLabel: TimeOfDay.label(TimeOfDay.Dawn),
        situation: Fixture.LoftDawnSituation,
        narratorDirective: Fixture.LoftDawnNarratorDirective,
        inputKind: Director.Settings.InputKind.NarratorDirection,
        npcLeaves: [Fixture.PlayerSlug],
      });
      const attemptOnePlayerPresent = buildDirectorXml({
        campaignType: CampaignType.Ensemble,
        sceneChanged: false,
        location: Fixture.LocationTavern,
        day: Fixture.One,
        timeLabel: TimeOfDay.label(TimeOfDay.Night),
        situation: Fixture.TavernNightSituation,
        narratorDirective: Fixture.TavernNightNarratorDirective,
        inputKind: Director.Settings.InputKind.PlayerAction,
        responderGoal: Fixture.TavernBeatGoal,
      });
      const { client, calls } = createScriptedClient([
        { text: attemptZeroCutAway },
        { text: attemptOnePlayerPresent },
        { text: Fixture.TavernNarration },
        { text: buildBrainXml(Fixture.LizeThoughts, Fixture.LizeReply) },
      ]);
      const engine = new TurnEngine({
        store: world.store,
        client,
        scribeService: new ScribeService({ store: world.store }),
        modelCatalog: { contextLength: () => Fixture.ContextLength },
      });

      const result = await engine.runTurn({
        campaignId: world.campaign.id,
        text: Fixture.PlayerCutAwayText,
        mode: TurnMode.Normal,
      });

      const attemptOneUserPrompt = calls[Fixture.One].payload.messages[Fixture.One].content;
      assert.equal(attemptOneUserPrompt.includes(Fixture.NarratorModeInputMarker), false);
      assert.equal(result.userTurn.mode, TurnMode.Normal);
      assert.equal(result.userTurn.beats[Fixture.Zero].speakerType, SpeakerType.Player);
      assert.equal(result.userTurn.beats[Fixture.Zero].characterId, world.player.id);
    } finally {
      world.store.close();
    }
  });

  it('triggers zero Director re-plans when SceneGate rejects only Fact, Busy, and Setting', async () => {
    const world = createTavernNightWorld({ campaignType: CampaignType.Solo, withHearthFact: true });
    try {
      const nonClockRejectedXml = buildDirectorXml({
        campaignType: CampaignType.Solo,
        sceneChanged: false,
        location: Fixture.LocationTavern,
        day: Fixture.One,
        timeLabel: TimeOfDay.label(TimeOfDay.Night),
        situation: Fixture.TavernNightSituation,
        narratorDirective: Fixture.TavernNightNarratorDirective,
        extraLines: [
          `<busy>${BusyLevel.Packed}</busy>`,
          `<setting>${SceneSetting.Outdoors}</setting>`,
          `<fact key="${Fixture.FactKeyHearth}">${Fixture.FactTextBlockedUpdate}</fact>`,
        ],
      });
      const { client, calls } = createScriptedClient([
        { text: nonClockRejectedXml },
        { text: Fixture.TavernNarration },
      ]);
      const engine = new TurnEngine({
        store: world.store,
        client,
        scribeService: new ScribeService({ store: world.store }),
        modelCatalog: { contextLength: () => Fixture.ContextLength },
      });

      const result = await engine.runTurn({
        campaignId: world.campaign.id,
        text: Fixture.PlayerSteadyTalkText,
      });

      assert.equal(calls.length, Fixture.Two);
      assert.equal(calls[Fixture.Zero].payload.logContext.action, ReplyLogAction.Play);
      const rejectionKinds = result.plan.gateRejections.map((entry) => entry.kind);
      assert.equal(rejectionKinds.includes(SceneGate.Settings.RejectionKind.Fact), true);
      assert.equal(rejectionKinds.includes(SceneGate.Settings.RejectionKind.Busy), true);
      assert.equal(rejectionKinds.includes(SceneGate.Settings.RejectionKind.Setting), true);
      assert.equal(rejectionKinds.includes(SceneGate.Settings.RejectionKind.Clock), false);
      assert.equal(rejectionKinds.includes(SceneGate.Settings.RejectionKind.Location), false);
    } finally {
      world.store.close();
    }
  });

  it('locks Day 1 Night at Tavern (not Midnight) when StoryStepCapped pairs with an unrequested relocation', async () => {
    const world = createTavernNightWorld({ campaignType: CampaignType.Solo });
    try {
      const attemptZeroXml = buildDirectorXml({
        campaignType: CampaignType.Solo,
        sceneChanged: true,
        location: Fixture.LocationLoft,
        day: Fixture.Two,
        timeLabel: TimeOfDay.label(TimeOfDay.Dawn),
        timeTag: `<time cause="${TimeCause.Story}">${Fixture.TimeStoryReasonWearsOn}</time>`,
        situation: Fixture.LoftDawnSituation,
        narratorDirective: Fixture.LoftDawnNarratorDirective,
      });
      const attemptOneXml = buildDirectorXml({
        campaignType: CampaignType.Solo,
        sceneChanged: false,
        location: Fixture.LocationTavern,
        day: Fixture.One,
        timeLabel: TimeOfDay.label(TimeOfDay.Night),
        situation: Fixture.TavernNightSituation,
        narratorDirective: Fixture.TavernNightNarratorDirective,
      });
      const { client, calls } = createScriptedClient([
        { text: attemptZeroXml },
        { text: attemptOneXml },
        { text: Fixture.TavernNarration },
      ]);
      const engine = new TurnEngine({
        store: world.store,
        client,
        scribeService: new ScribeService({ store: world.store }),
        modelCatalog: { contextLength: () => Fixture.ContextLength },
      });

      const result = await engine.runTurn({
        campaignId: world.campaign.id,
        text: Fixture.PlayerDrinkText,
      });

      const replanPrompt = calls[Fixture.One].payload.messages[Fixture.One].content;
      assert.equal(replanPrompt.includes(Fixture.ExpectedLockedClockText), true);
      assert.equal(replanPrompt.includes(Fixture.ExpectedMidnightClockText), false);
      assert.equal(replanPrompt.includes(Fixture.LocationTavern), true);
      assert.equal(replanPrompt.includes(Fixture.ExpectedSceneChangedNoText), true);
      assert.equal(result.sceneState.day, Fixture.One);
      assert.equal(result.sceneState.timeLabel, TimeOfDay.label(TimeOfDay.Night));
      assert.equal(result.sceneState.location, Fixture.LocationTavern);
      assert.equal(result.plan.gateRejections.length, Fixture.One);
      assert.equal(
        result.plan.gateRejections[Fixture.Zero].reason,
        SceneGate.Settings.RejectionReason.StoryStepCapped,
      );
      const narratorPrompt = calls[Fixture.Two].payload.messages[Fixture.One].content;
      assert.equal(narratorPrompt.includes(Fixture.ExpectedBindingAnchorLine), false);
    } finally {
      world.store.close();
    }
  });

  it('catches backward <scene> clock overwrites under playerHeader without a <time> tag and triggers 1-shot DirectorGateReplan', async () => {
    const world = createTavernNightWorld({ campaignType: CampaignType.Solo });
    try {
      const backwardHeaderXml = buildDirectorXml({
        campaignType: CampaignType.Solo,
        sceneChanged: true,
        location: Fixture.LocationDarkAlley,
        day: Fixture.One,
        timeLabel: TimeOfDay.label(TimeOfDay.Morning),
        situation: Fixture.DarkAlleySituation,
        narratorDirective: Fixture.DarkAlleyNarratorDirective,
      });
      const compliantHeaderXml = buildDirectorXml({
        campaignType: CampaignType.Solo,
        sceneChanged: true,
        location: Fixture.LocationDarkAlley,
        day: Fixture.One,
        timeLabel: TimeOfDay.label(TimeOfDay.Night),
        situation: Fixture.DarkAlleySituation,
        narratorDirective: Fixture.DarkAlleyNarratorDirective,
      });
      const { client, calls } = createScriptedClient([
        { text: backwardHeaderXml },
        { text: compliantHeaderXml },
        { text: Fixture.DarkAlleyNarration },
      ]);
      const engine = new TurnEngine({
        store: world.store,
        client,
        scribeService: new ScribeService({ store: world.store }),
        modelCatalog: { contextLength: () => Fixture.ContextLength },
      });

      const result = await engine.runTurn({
        campaignId: world.campaign.id,
        text: Fixture.HeaderNightDarkAlley,
      });

      assert.equal(calls.length, Fixture.Three);
      assert.equal(calls[Fixture.One].payload.logContext.action, ReplyLogAction.DirectorGateReplan);
      const replanPrompt = calls[Fixture.One].payload.messages[Fixture.One].content;
      assert.equal(replanPrompt.includes(Fixture.ExpectedLockedClockText), true);
      assert.equal(replanPrompt.includes(Fixture.LocationDarkAlley), true);
      assert.equal(result.sceneState.day, Fixture.One);
      assert.equal(result.sceneState.timeLabel, TimeOfDay.label(TimeOfDay.Night));
      assert.equal(result.sceneState.location, Fixture.LocationDarkAlley);
      assert.equal(
        result.plan.gateRejections.some(
          (entry) =>
            entry.kind === SceneGate.Settings.RejectionKind.Clock &&
            entry.reason === SceneGate.Settings.RejectionReason.PlayerHeaderBinding,
        ),
        true,
      );
      const narratorPrompt = calls[Fixture.Two].payload.messages[Fixture.One].content;
      assert.equal(narratorPrompt.includes(Fixture.ExpectedBindingAnchorLine), false);
    } finally {
      world.store.close();
    }
  });

  it('locks preClock on autoAdvanceClock slot-boundary crossover so compliant Attempt 1 advances cleanly without fallback anchor', async () => {
    const world = createTavernNightWorld({
      campaignType: CampaignType.Solo,
      autoAdvanceClock: true,
      slotMinutes: Fixture.SlotMinutesNearBoundary,
    });
    try {
      const attemptZeroXml = buildDirectorXml({
        campaignType: CampaignType.Solo,
        sceneChanged: true,
        location: Fixture.LocationLoft,
        day: Fixture.Two,
        timeLabel: TimeOfDay.label(TimeOfDay.Dawn),
        duration: TurnDuration.Medium,
        situation: Fixture.LoftDawnSituation,
        narratorDirective: Fixture.LoftDawnNarratorDirective,
      });
      const attemptOneXml = buildDirectorXml({
        campaignType: CampaignType.Solo,
        sceneChanged: false,
        location: Fixture.LocationTavern,
        day: Fixture.One,
        timeLabel: TimeOfDay.label(TimeOfDay.Night),
        duration: TurnDuration.Medium,
        situation: Fixture.TavernNightSituation,
        narratorDirective: Fixture.TavernNightNarratorDirective,
      });
      const { client, calls } = createScriptedClient([
        { text: attemptZeroXml },
        { text: attemptOneXml },
        { text: Fixture.TavernNarration },
      ]);
      const engine = new TurnEngine({
        store: world.store,
        client,
        scribeService: new ScribeService({ store: world.store }),
        modelCatalog: { contextLength: () => Fixture.ContextLength },
      });

      const result = await engine.runTurn({
        campaignId: world.campaign.id,
        text: Fixture.PlayerDrinkText,
      });

      const replanPrompt = calls[Fixture.One].payload.messages[Fixture.One].content;
      assert.equal(replanPrompt.includes(Fixture.ExpectedLockedClockText), true);
      assert.equal(replanPrompt.includes(Fixture.ExpectedMidnightClockText), false);
      assert.equal(result.sceneState.location, Fixture.LocationTavern);
      assert.equal(result.sceneState.timeLabel, TimeOfDay.label(TimeOfDay.Midnight));
      assert.equal(result.plan.gateRejections.length, Fixture.One);
      const narratorPrompt = calls[Fixture.Two].payload.messages[Fixture.One].content;
      assert.equal(narratorPrompt.includes(Fixture.ExpectedBindingAnchorLine), false);
    } finally {
      world.store.close();
    }
  });

  it('clamps paired relocation even when emitted with scene changed="no", and preserves travel-cue StoryStepCapped target location and +1 clock', async () => {
    const noFlagWorld = createTavernNightWorld({ campaignType: CampaignType.Solo, withTavernNpc: true });
    const travelWorld = createTavernNightWorld({ campaignType: CampaignType.Solo });
    try {
      const noFlagRelocationXml = buildDirectorXml({
        campaignType: CampaignType.Solo,
        sceneChanged: false,
        location: Fixture.LocationLoft,
        sceneType: SceneType.Private,
        day: Fixture.Two,
        timeLabel: TimeOfDay.label(TimeOfDay.Dawn),
        situation: Fixture.LoftDawnSituation,
        narratorDirective: Fixture.LoftDawnNarratorDirective,
      });
      const noFlagRun = createScriptedClient([
        { text: noFlagRelocationXml },
        { text: noFlagRelocationXml },
        { text: Fixture.TavernNarration },
      ]);
      const noFlagEngine = new TurnEngine({
        store: noFlagWorld.store,
        client: noFlagRun.client,
        scribeService: new ScribeService({ store: noFlagWorld.store }),
        modelCatalog: { contextLength: () => Fixture.ContextLength },
      });
      const noFlagResult = await noFlagEngine.runTurn({
        campaignId: noFlagWorld.campaign.id,
        text: Fixture.PlayerDrinkText,
      });
      assert.equal(noFlagResult.plan.sceneChanged, false);
      assert.equal(noFlagResult.plan.sceneType, SceneType.Public);
      assert.equal(noFlagResult.sceneState.location, Fixture.LocationTavern);
      assert.equal(noFlagResult.sceneState.sceneType, SceneType.Public);
      assert.equal(noFlagWorld.store.listAllEncounterNpcs(noFlagWorld.campaign.id)[Fixture.Zero].active, true);
      const noFlagNarratorPrompt = noFlagRun.calls[Fixture.Two].payload.messages[Fixture.One].content;
      assert.equal(noFlagNarratorPrompt.includes(Fixture.ExpectedBindingAnchorLine), true);

      const travelCappedZeroXml = buildDirectorXml({
        campaignType: CampaignType.Solo,
        sceneChanged: true,
        location: Fixture.LocationLoft,
        day: Fixture.Two,
        timeLabel: TimeOfDay.label(TimeOfDay.Dawn),
        situation: Fixture.LoftDawnSituation,
        narratorDirective: Fixture.LoftDawnNarratorDirective,
      });
      const travelCompliantOneXml = buildDirectorXml({
        campaignType: CampaignType.Solo,
        sceneChanged: true,
        location: Fixture.LocationLoft,
        day: Fixture.One,
        timeLabel: TimeOfDay.label(TimeOfDay.Midnight),
        situation: Fixture.LoftMidnightSituation,
        narratorDirective: Fixture.LoftMidnightNarratorDirective,
      });
      const travelRun = createScriptedClient([
        { text: travelCappedZeroXml },
        { text: travelCompliantOneXml },
        { text: Fixture.LoftMidnightNarration },
      ]);
      const travelEngine = new TurnEngine({
        store: travelWorld.store,
        client: travelRun.client,
        scribeService: new ScribeService({ store: travelWorld.store }),
        modelCatalog: { contextLength: () => Fixture.ContextLength },
      });
      const travelResult = await travelEngine.runTurn({
        campaignId: travelWorld.campaign.id,
        text: Fixture.PlayerWalkLoftText,
      });
      const travelReplanPrompt = travelRun.calls[Fixture.One].payload.messages[Fixture.One].content;
      assert.equal(travelReplanPrompt.includes(Fixture.ExpectedMidnightClockText), true);
      assert.equal(travelReplanPrompt.includes(Fixture.LocationLoft), true);
      assert.equal(travelReplanPrompt.includes(Fixture.ExpectedSceneChangedNoText), false);
      assert.equal(travelResult.plan.sceneChanged, true);
      assert.equal(travelResult.sceneState.location, Fixture.LocationLoft);
      assert.equal(travelResult.sceneState.timeLabel, TimeOfDay.label(TimeOfDay.Midnight));
      const travelNarratorPrompt = travelRun.calls[Fixture.Two].payload.messages[Fixture.One].content;
      assert.equal(travelNarratorPrompt.includes(Fixture.ExpectedBindingAnchorLine), false);
    } finally {
      noFlagWorld.store.close();
      travelWorld.store.close();
    }
  });
});

const HostileOutcomeSuite = Object.freeze({
  StringType: 'string',
  EmptyTurnInput: '',
  SoloAgencyMarker: '9. Player agency',
  EnsembleAgencyMarker: '14. Player agency',
  RefusalProseSample: 'I cannot fulfill this explicit request.',
  CampaignSpecificNames: Object.freeze(['Frost', 'Bob', 'Vess', 'Silver-Skin', 'Seraphina']),
  ModeVariants: Object.freeze([
    Object.freeze({
      continueScene: false,
      includePlayer: false,
      nonExplicitRetry: false,
    }),
    Object.freeze({
      continueScene: true,
      includePlayer: true,
      nonExplicitRetry: false,
    }),
    Object.freeze({
      continueScene: false,
      includePlayer: false,
      nonExplicitRetry: true,
    }),
  ]),
  PlayerNameVariants: Object.freeze([Fixture.PlayerName, null]),
});

describe('RP #27 canon defenses and no auto-hit hostile outcome rules', () => {
  it('freezes all Director, Narrator, and CharacterBrain hostile outcome constants without campaign-specific names', () => {
    assert.equal(Object.isFrozen(Director.Settings), true);
    assert.equal(Object.isFrozen(Narrator.Settings), true);
    assert.equal(Object.isFrozen(CharacterBrain.Settings), true);

    const constants = [
      Director.Settings.HostileOutcomeRule,
      Director.Settings.HostileOutcomeWrongExample,
      Director.Settings.HostileOutcomeRightExample,
      Director.Settings.EnsembleHostileOutcomeWrongExample,
      Director.Settings.EnsembleHostileOutcomeRightExample,
      Narrator.Settings.HostileOutcomeRule,
      CharacterBrain.Settings.HostileOutcomeRule,
    ];

    for (const ruleText of constants) {
      assert.equal(typeof ruleText, HostileOutcomeSuite.StringType);
      assert.ok(ruleText.trim().length > Fixture.Zero);
      const lowerText = ruleText.toLowerCase();
      for (const bannedName of HostileOutcomeSuite.CampaignSpecificNames) {
        assert.equal(lowerText.includes(bannedName.toLowerCase()), false);
      }
    }
  });

  it('includes Solo hostile outcome rule and examples after AntiLoopRule without Ensemble examples or shifting 9. Player agency', async () => {
    const world = createTavernNightWorld({ campaignType: CampaignType.Solo });
    try {
      const steadyReply = buildDirectorXml({
        campaignType: CampaignType.Solo,
        sceneChanged: false,
        location: Fixture.LocationTavern,
        day: Fixture.One,
        timeLabel: TimeOfDay.label(TimeOfDay.Night),
        situation: Fixture.TavernNightSituation,
        narratorDirective: Fixture.TavernNightNarratorDirective,
      });

      for (const variant of HostileOutcomeSuite.ModeVariants) {
        const responses = variant.nonExplicitRetry
          ? [{ text: HostileOutcomeSuite.RefusalProseSample }, { text: steadyReply }]
          : [{ text: steadyReply }];
        const { client, calls } = createScriptedClient(responses);
        await Director.planTurn({
          campaign: world.campaign,
          characters: [world.player],
          preState: world.campaign.sceneState,
          turnInput: variant.continueScene ? HostileOutcomeSuite.EmptyTurnInput : Fixture.PlayerDrinkText,
          mode: TurnMode.Normal,
          continueScene: variant.continueScene,
          includePlayer: variant.includePlayer,
          refusalPolicy: variant.nonExplicitRetry ? RefusalPolicy.NonExplicitOnly : null,
          encounterRoll: Fixture.EmptyRollObject,
          model: Fixture.Models.director,
          client,
        });

        const callIndex = variant.nonExplicitRetry ? Fixture.One : Fixture.Zero;
        const systemPrompt = calls[callIndex].payload.messages[Fixture.Zero].content;
        assert.equal(
          systemPrompt.includes(ContentGuidance.Settings.LogicNonExplicitRetryLine),
          variant.nonExplicitRetry,
        );
        const antiLoopIndex = systemPrompt.indexOf(Director.Settings.AntiLoopRule);
        const hostileIndex = systemPrompt.indexOf(Director.Settings.HostileOutcomeRule);
        const wrongIndex = systemPrompt.indexOf(Director.Settings.HostileOutcomeWrongExample);
        const rightIndex = systemPrompt.indexOf(Director.Settings.HostileOutcomeRightExample);
        assert.ok(antiLoopIndex >= Fixture.Zero);
        assert.ok(hostileIndex > antiLoopIndex);
        assert.ok(wrongIndex > hostileIndex);
        assert.ok(rightIndex > wrongIndex);
        assert.equal(systemPrompt.includes(Director.Settings.EnsembleHostileOutcomeWrongExample), false);
        assert.equal(systemPrompt.includes(Director.Settings.EnsembleHostileOutcomeRightExample), false);
        assert.equal(systemPrompt.includes(HostileOutcomeSuite.SoloAgencyMarker), true);
      }
    } finally {
      world.store.close();
    }
  });

  it('includes Ensemble hostile outcome rule and examples after AntiLoopRule without Solo examples or shifting 14. Player agency', async () => {
    const world = createTavernNightWorld({ campaignType: CampaignType.Ensemble });
    try {
      const steadyReply = buildDirectorXml({
        campaignType: CampaignType.Ensemble,
        sceneChanged: false,
        location: Fixture.LocationTavern,
        day: Fixture.One,
        timeLabel: TimeOfDay.label(TimeOfDay.Night),
        situation: Fixture.TavernNightSituation,
        narratorDirective: Fixture.TavernNightNarratorDirective,
      });

      for (const variant of HostileOutcomeSuite.ModeVariants) {
        const responses = variant.nonExplicitRetry
          ? [{ text: HostileOutcomeSuite.RefusalProseSample }, { text: steadyReply }]
          : [{ text: steadyReply }];
        const { client, calls } = createScriptedClient(responses);
        await Director.planTurn({
          campaign: world.campaign,
          characters: [world.player, world.castMember],
          preState: world.campaign.sceneState,
          turnInput: variant.continueScene ? HostileOutcomeSuite.EmptyTurnInput : Fixture.PlayerDrinkText,
          mode: TurnMode.Normal,
          continueScene: variant.continueScene,
          includePlayer: variant.includePlayer,
          refusalPolicy: variant.nonExplicitRetry ? RefusalPolicy.NonExplicitOnly : null,
          encounterRoll: Fixture.EmptyRollObject,
          model: Fixture.Models.director,
          client,
        });

        const callIndex = variant.nonExplicitRetry ? Fixture.One : Fixture.Zero;
        const systemPrompt = calls[callIndex].payload.messages[Fixture.Zero].content;
        assert.equal(
          systemPrompt.includes(ContentGuidance.Settings.LogicNonExplicitRetryLine),
          variant.nonExplicitRetry,
        );
        const antiLoopIndex = systemPrompt.indexOf(Director.Settings.AntiLoopRule);
        const hostileIndex = systemPrompt.indexOf(Director.Settings.HostileOutcomeRule);
        const wrongIndex = systemPrompt.indexOf(Director.Settings.EnsembleHostileOutcomeWrongExample);
        const rightIndex = systemPrompt.indexOf(Director.Settings.EnsembleHostileOutcomeRightExample);
        assert.ok(antiLoopIndex >= Fixture.Zero);
        assert.ok(hostileIndex > antiLoopIndex);
        assert.ok(wrongIndex > hostileIndex);
        assert.ok(rightIndex > wrongIndex);
        assert.equal(systemPrompt.includes(Director.Settings.HostileOutcomeWrongExample), false);
        assert.equal(systemPrompt.includes(Director.Settings.HostileOutcomeRightExample), false);
        assert.equal(systemPrompt.includes(HostileOutcomeSuite.EnsembleAgencyMarker), true);
      }
    } finally {
      world.store.close();
    }
  });

  it('includes Narrator HostileOutcomeRule right after PhysicalStateAndPropRule across Solo and Ensemble modes', () => {
    for (const campaignType of [CampaignType.Solo, CampaignType.Ensemble]) {
      const world = createTavernNightWorld({ campaignType });
      try {
        for (const variant of HostileOutcomeSuite.ModeVariants) {
          const messages = Narrator.buildMessages({
            campaign: world.campaign,
            campaignType,
            playerName: Fixture.PlayerName,
            storyState: campaignType === CampaignType.Ensemble ? Fixture.StoryStateStub : HostileOutcomeSuite.EmptyTurnInput,
            thisTurn: variant.continueScene ? HostileOutcomeSuite.EmptyTurnInput : Fixture.PlayerDrinkText,
            direction: Fixture.TavernNightNarratorDirective,
            continueScene: variant.continueScene,
            includePlayer: variant.includePlayer,
            nonExplicitRetry: variant.nonExplicitRetry,
          });
          const systemPrompt = messages[Fixture.Zero].content;
          assert.equal(
            systemPrompt.includes(ContentGuidance.Settings.ProseNonExplicitRetryLine),
            variant.nonExplicitRetry,
          );
          const physicalIndex = systemPrompt.indexOf(Narrator.Settings.PhysicalStateAndPropRule);
          const hostileIndex = systemPrompt.indexOf(Narrator.Settings.HostileOutcomeRule);
          assert.ok(physicalIndex >= Fixture.Zero);
          assert.ok(hostileIndex > physicalIndex);
        }
      } finally {
        world.store.close();
      }
    }
  });

  it('includes CharacterBrain HostileOutcomeRule right after PhysicalStateAndPropRule with and without playerName', () => {
    const world = createTavernNightWorld({ campaignType: CampaignType.Ensemble });
    try {
      for (const playerName of HostileOutcomeSuite.PlayerNameVariants) {
        const messages = CharacterBrain.buildMessages({
          campaign: world.campaign,
          character: world.castMember,
          card: world.castMember.card,
          entries: Fixture.EmptyArray,
          playerName,
          storyState: Fixture.StoryStateStub,
          thisTurn: Fixture.PlayerDrinkText,
          direction: {
            reacting: Director.Settings.ReactingPlayer,
            beatGoal: Fixture.TavernBeatGoal,
          },
        });
        const systemPrompt = messages[Fixture.Zero].content;
        const physicalIndex = systemPrompt.indexOf(CharacterBrain.Settings.PhysicalStateAndPropRule);
        const hostileIndex = systemPrompt.indexOf(CharacterBrain.Settings.HostileOutcomeRule);
        const canonIndex = systemPrompt.indexOf(CharacterBrain.Settings.CanonRuleWithoutGlossary);
        assert.ok(physicalIndex >= Fixture.Zero);
        assert.ok(hostileIndex > physicalIndex);
        assert.ok(canonIndex > hostileIndex);
      }
    } finally {
      world.store.close();
    }
  });
});

const EpistemicBlindSpotSuite = Object.freeze({
  StringType: 'string',
  EmptyTurnInput: '',
  FactTagPrefix: '<fact ',
  FactPublicMarker: 'public scene fact visible to all cast',
  FactPrivateExclusionMarker: 'details the player marked unnoticed by bystanders',
  SoloAgencyMarker: '9. Player agency',
  EnsembleAgencyMarker: '14. Player agency',
  RefusalProseSample: 'I cannot fulfill this explicit request.',
  CharacterSizeLinePrefix: 'Turn size — ',
  CharacterContinuePrefix: 'Continue scene:',
  CharacterInfoBoundaryMarker: 'Information boundary:',
  CharacterObliviousMarker: 'MUST stay completely oblivious to it in both <thoughts> and <reply>',
  CampaignSpecificNames: Object.freeze([
    'Frost',
    'Taryn',
    'Morwen',
    'Sylphira',
    'Lysandra',
    'Silver-Skin',
    'Bob',
    'Vess',
    'Seraphina',
  ]),
  DirectorModeVariants: Object.freeze([
    Object.freeze({
      continueScene: false,
      includePlayer: false,
      nonExplicitRetry: false,
    }),
    Object.freeze({
      continueScene: true,
      includePlayer: true,
      nonExplicitRetry: false,
    }),
    Object.freeze({
      continueScene: false,
      includePlayer: false,
      nonExplicitRetry: true,
    }),
  ]),
  NarratorModeVariants: Object.freeze([
    Object.freeze({
      continueScene: false,
      includePlayer: false,
      nonExplicitRetry: false,
      expectedCuePrefix: 'Turn size — ',
    }),
    Object.freeze({
      continueScene: true,
      includePlayer: false,
      nonExplicitRetry: false,
      expectedCuePrefix: 'Continue the scene',
    }),
    Object.freeze({
      continueScene: true,
      includePlayer: true,
      nonExplicitRetry: false,
      expectedCuePrefix: 'Continue the scene',
    }),
    Object.freeze({
      continueScene: false,
      includePlayer: false,
      nonExplicitRetry: true,
      expectedCuePrefix: 'Turn size — ',
    }),
  ]),
  CharacterModeVariants: Object.freeze([
    Object.freeze({
      continueScene: false,
      includePlayer: false,
    }),
    Object.freeze({
      continueScene: true,
      includePlayer: false,
    }),
    Object.freeze({
      continueScene: true,
      includePlayer: true,
    }),
  ]),
  PlayerNameVariants: Object.freeze([Fixture.PlayerName, null]),
});

/**
 * @param {string} userContent
 * @param {{StageNoteOpen: string, StageNoteClose: string, LineSeparator: string}} stageSettings
 * @returns {ReadonlyArray<string>}
 */
function extractStageNoteLines(userContent, stageSettings) {
  const openIndex = userContent.indexOf(stageSettings.StageNoteOpen);
  const closeIndex = userContent.indexOf(stageSettings.StageNoteClose);
  assert.ok(openIndex >= Fixture.Zero);
  assert.ok(closeIndex > openIndex);
  const body = userContent.slice(openIndex + stageSettings.StageNoteOpen.length, closeIndex).trim();
  return body.split(stageSettings.LineSeparator);
}

describe('RP #28 player-stated non-observation & epistemic boundary rules', () => {
  it('freezes all new epistemic blind-spot constants and public <fact> line without campaign-specific names', () => {
    assert.equal(Object.isFrozen(Director.Settings), true);
    assert.equal(Object.isFrozen(Director.Settings.ClockFormatLines), true);
    assert.equal(Object.isFrozen(Narrator.Settings), true);
    assert.equal(Object.isFrozen(CharacterBrain.Settings), true);

    const factFormatLine = Director.Settings.ClockFormatLines.find((line) =>
      line.startsWith(EpistemicBlindSpotSuite.FactTagPrefix),
    );
    assert.equal(typeof factFormatLine, EpistemicBlindSpotSuite.StringType);
    assert.equal(factFormatLine.includes(EpistemicBlindSpotSuite.FactPublicMarker), true);
    assert.equal(factFormatLine.includes(EpistemicBlindSpotSuite.FactPrivateExclusionMarker), true);

    const auditedTexts = [
      factFormatLine,
      Director.Settings.EpistemicRule,
      Director.Settings.BlindSpotWrongExample,
      Director.Settings.BlindSpotRightExample,
      Director.Settings.EnsembleBlindSpotWrongExample,
      Director.Settings.EnsembleBlindSpotRightExample,
      Narrator.Settings.EnsembleSecretRule,
      Narrator.Settings.EpistemicRule,
      Narrator.Settings.StageEpistemicCue,
      CharacterBrain.Settings.StageEpistemicCue,
    ];

    for (const ruleText of auditedTexts) {
      assert.equal(typeof ruleText, EpistemicBlindSpotSuite.StringType);
      assert.ok(ruleText.trim().length > Fixture.Zero);
      const lowerText = ruleText.toLowerCase();
      for (const bannedName of EpistemicBlindSpotSuite.CampaignSpecificNames) {
        assert.equal(lowerText.includes(bannedName.toLowerCase()), false);
      }
    }
  });

  it('includes Solo Director EpistemicRule, BlindSpot examples, and public <fact> warning without Ensemble examples or shifting 9. Player agency:', async () => {
    const world = createTavernNightWorld({ campaignType: CampaignType.Solo });
    try {
      const steadyReply = buildDirectorXml({
        campaignType: CampaignType.Solo,
        sceneChanged: false,
        location: Fixture.LocationTavern,
        day: Fixture.One,
        timeLabel: TimeOfDay.label(TimeOfDay.Night),
        situation: Fixture.TavernNightSituation,
        narratorDirective: Fixture.TavernNightNarratorDirective,
      });
      const factFormatLine = Director.Settings.ClockFormatLines.find((line) =>
        line.startsWith(EpistemicBlindSpotSuite.FactTagPrefix),
      );

      for (const variant of EpistemicBlindSpotSuite.DirectorModeVariants) {
        const responses = variant.nonExplicitRetry
          ? [{ text: EpistemicBlindSpotSuite.RefusalProseSample }, { text: steadyReply }]
          : [{ text: steadyReply }];
        const { client, calls } = createScriptedClient(responses);
        await Director.planTurn({
          campaign: world.campaign,
          characters: [world.player],
          preState: world.campaign.sceneState,
          turnInput: variant.continueScene ? EpistemicBlindSpotSuite.EmptyTurnInput : Fixture.PlayerDrinkText,
          mode: TurnMode.Normal,
          continueScene: variant.continueScene,
          includePlayer: variant.includePlayer,
          refusalPolicy: variant.nonExplicitRetry ? RefusalPolicy.NonExplicitOnly : null,
          encounterRoll: Fixture.EmptyRollObject,
          model: Fixture.Models.director,
          client,
        });

        const callIndex = variant.nonExplicitRetry ? Fixture.One : Fixture.Zero;
        const systemPrompt = calls[callIndex].payload.messages[Fixture.Zero].content;
        assert.equal(
          systemPrompt.includes(ContentGuidance.Settings.LogicNonExplicitRetryLine),
          variant.nonExplicitRetry,
        );
        const epistemicIndex = systemPrompt.indexOf(Director.Settings.EpistemicRule);
        const existingWrongIndex = systemPrompt.indexOf(Director.Settings.EpistemicWrongExample);
        const existingRightIndex = systemPrompt.indexOf(Director.Settings.EpistemicRightExample);
        const blindWrongIndex = systemPrompt.indexOf(Director.Settings.BlindSpotWrongExample);
        const blindRightIndex = systemPrompt.indexOf(Director.Settings.BlindSpotRightExample);
        assert.ok(epistemicIndex >= Fixture.Zero);
        assert.ok(existingWrongIndex > epistemicIndex);
        assert.ok(existingRightIndex > existingWrongIndex);
        assert.ok(blindWrongIndex > existingRightIndex);
        assert.ok(blindRightIndex > blindWrongIndex);
        assert.equal(systemPrompt.includes(Director.Settings.EnsembleBlindSpotWrongExample), false);
        assert.equal(systemPrompt.includes(Director.Settings.EnsembleBlindSpotRightExample), false);
        assert.equal(systemPrompt.includes(EpistemicBlindSpotSuite.SoloAgencyMarker), true);
        assert.equal(systemPrompt.includes(factFormatLine), true);
      }
    } finally {
      world.store.close();
    }
  });

  it('includes Ensemble Director EpistemicRule, EnsembleBlindSpot examples, and public <fact> warning without Solo examples or shifting 14. Player agency:', async () => {
    const world = createTavernNightWorld({ campaignType: CampaignType.Ensemble });
    try {
      const steadyReply = buildDirectorXml({
        campaignType: CampaignType.Ensemble,
        sceneChanged: false,
        location: Fixture.LocationTavern,
        day: Fixture.One,
        timeLabel: TimeOfDay.label(TimeOfDay.Night),
        situation: Fixture.TavernNightSituation,
        narratorDirective: Fixture.TavernNightNarratorDirective,
      });
      const factFormatLine = Director.Settings.ClockFormatLines.find((line) =>
        line.startsWith(EpistemicBlindSpotSuite.FactTagPrefix),
      );

      for (const variant of EpistemicBlindSpotSuite.DirectorModeVariants) {
        const responses = variant.nonExplicitRetry
          ? [{ text: EpistemicBlindSpotSuite.RefusalProseSample }, { text: steadyReply }]
          : [{ text: steadyReply }];
        const { client, calls } = createScriptedClient(responses);
        await Director.planTurn({
          campaign: world.campaign,
          characters: [world.player, world.castMember],
          preState: world.campaign.sceneState,
          turnInput: variant.continueScene ? EpistemicBlindSpotSuite.EmptyTurnInput : Fixture.PlayerDrinkText,
          mode: TurnMode.Normal,
          continueScene: variant.continueScene,
          includePlayer: variant.includePlayer,
          refusalPolicy: variant.nonExplicitRetry ? RefusalPolicy.NonExplicitOnly : null,
          encounterRoll: Fixture.EmptyRollObject,
          model: Fixture.Models.director,
          client,
        });

        const callIndex = variant.nonExplicitRetry ? Fixture.One : Fixture.Zero;
        const systemPrompt = calls[callIndex].payload.messages[Fixture.Zero].content;
        assert.equal(
          systemPrompt.includes(ContentGuidance.Settings.LogicNonExplicitRetryLine),
          variant.nonExplicitRetry,
        );
        const epistemicIndex = systemPrompt.indexOf(Director.Settings.EpistemicRule);
        const existingWrongIndex = systemPrompt.indexOf(Director.Settings.EnsembleEpistemicWrongExample);
        const existingRightIndex = systemPrompt.indexOf(Director.Settings.EnsembleEpistemicRightExample);
        const blindWrongIndex = systemPrompt.indexOf(Director.Settings.EnsembleBlindSpotWrongExample);
        const blindRightIndex = systemPrompt.indexOf(Director.Settings.EnsembleBlindSpotRightExample);
        assert.ok(epistemicIndex >= Fixture.Zero);
        assert.ok(existingWrongIndex > epistemicIndex);
        assert.ok(existingRightIndex > existingWrongIndex);
        assert.ok(blindWrongIndex > existingRightIndex);
        assert.ok(blindRightIndex > blindWrongIndex);
        assert.equal(systemPrompt.includes(Director.Settings.BlindSpotWrongExample), false);
        assert.equal(systemPrompt.includes(Director.Settings.BlindSpotRightExample), false);
        assert.equal(systemPrompt.includes(EpistemicBlindSpotSuite.EnsembleAgencyMarker), true);
        assert.equal(systemPrompt.includes(factFormatLine), true);
      }
    } finally {
      world.store.close();
    }
  });

  it('includes Narrator EpistemicRule, EnsembleSecretRule, and StageEpistemicCue right before the final cue across Solo and Ensemble modes', () => {
    for (const campaignType of [CampaignType.Solo, CampaignType.Ensemble]) {
      const world = createTavernNightWorld({ campaignType });
      try {
        for (const variant of EpistemicBlindSpotSuite.NarratorModeVariants) {
          const messages = Narrator.buildMessages({
            campaign: world.campaign,
            campaignType,
            playerName: Fixture.PlayerName,
            storyState: campaignType === CampaignType.Ensemble ? Fixture.StoryStateStub : EpistemicBlindSpotSuite.EmptyTurnInput,
            thisTurn: variant.continueScene ? EpistemicBlindSpotSuite.EmptyTurnInput : Fixture.PlayerDrinkText,
            direction: Fixture.TavernNightNarratorDirective,
            stageCastNames: campaignType === CampaignType.Ensemble ? [Fixture.CastName] : Fixture.EmptyArray,
            continueScene: variant.continueScene,
            includePlayer: variant.includePlayer,
            nonExplicitRetry: variant.nonExplicitRetry,
          });
          const systemPrompt = messages[Fixture.Zero].content;
          assert.equal(
            systemPrompt.includes(ContentGuidance.Settings.ProseNonExplicitRetryLine),
            variant.nonExplicitRetry,
          );
          const epistemicIndex = systemPrompt.indexOf(Narrator.Settings.EpistemicRule);
          const physicalIndex = systemPrompt.indexOf(Narrator.Settings.PhysicalStateAndPropRule);
          assert.ok(epistemicIndex >= Fixture.Zero);
          assert.ok(physicalIndex > epistemicIndex);
          assert.equal(
            systemPrompt.includes(Narrator.Settings.EnsembleSecretRule),
            campaignType === CampaignType.Ensemble,
          );

          const stageLines = extractStageNoteLines(messages[Fixture.One].content, Narrator.Settings);
          assert.ok(stageLines.length >= Fixture.Two);
          assert.equal(stageLines[stageLines.length - Fixture.Two], Narrator.Settings.StageEpistemicCue);
          assert.equal(stageLines[stageLines.length - Fixture.One].startsWith(variant.expectedCuePrefix), true);
        }
      } finally {
        world.store.close();
      }
    }
  });

  it('includes CharacterBrain Information boundary obliviousness rule and StageEpistemicCue right before the size line across modes', () => {
    const world = createTavernNightWorld({ campaignType: CampaignType.Ensemble });
    try {
      for (const playerName of EpistemicBlindSpotSuite.PlayerNameVariants) {
        for (const variant of EpistemicBlindSpotSuite.CharacterModeVariants) {
          const messages = CharacterBrain.buildMessages({
            campaign: world.campaign,
            character: world.castMember,
            card: world.castMember.card,
            entries: Fixture.EmptyArray,
            playerName,
            storyState: Fixture.StoryStateStub,
            thisTurn: variant.continueScene ? EpistemicBlindSpotSuite.EmptyTurnInput : Fixture.PlayerDrinkText,
            continueScene: variant.continueScene,
            includePlayer: variant.includePlayer,
            direction: {
              reacting: Director.Settings.ReactingPlayer,
              beatGoal: Fixture.TavernBeatGoal,
            },
          });
          const systemPrompt = messages[Fixture.Zero].content;
          const infoStart = systemPrompt.indexOf(EpistemicBlindSpotSuite.CharacterInfoBoundaryMarker);
          assert.ok(infoStart >= Fixture.Zero);
          const infoEnd = systemPrompt.indexOf(Fixture.LineSeparator, infoStart);
          const infoLine = infoEnd >= Fixture.Zero ? systemPrompt.slice(infoStart, infoEnd) : systemPrompt.slice(infoStart);
          assert.equal(infoLine.includes(EpistemicBlindSpotSuite.CharacterObliviousMarker), true);
          const lowerInfoLine = infoLine.toLowerCase();
          for (const bannedName of EpistemicBlindSpotSuite.CampaignSpecificNames) {
            assert.equal(lowerInfoLine.includes(bannedName.toLowerCase()), false);
          }

          const stageLines = extractStageNoteLines(messages[messages.length - Fixture.One].content, CharacterBrain.Settings);
          const sizeLineIndex = stageLines.findIndex((line) =>
            line.startsWith(EpistemicBlindSpotSuite.CharacterSizeLinePrefix),
          );
          assert.ok(sizeLineIndex >= Fixture.One);
          assert.equal(stageLines[sizeLineIndex - Fixture.One], CharacterBrain.Settings.StageEpistemicCue);
          if (variant.continueScene) {
            assert.equal(
              stageLines[stageLines.length - Fixture.One].startsWith(EpistemicBlindSpotSuite.CharacterContinuePrefix),
              true,
            );
          } else {
            assert.equal(sizeLineIndex, stageLines.length - Fixture.One);
          }
        }
      }
    } finally {
      world.store.close();
    }
  });
});

describe('Player scene header clears placeType and ambience deck', () => {
  it('clears placeType, dealtStreetLife, ambienceDeck, and lastTurnAmbience when a player scene header changes location', async () => {
    const headerSuite = Object.freeze({
      PlaceTavern: 'Tavern / Inn',
      PlaceRoad: 'Road',
      TavernLines: Object.freeze([
        'Tankards thump onto scarred oak tables.',
        'A kettle simmers over the hearth.',
        'Boots stomp mud off by the front door.',
      ]),
      RoadLines: Object.freeze([
        'Crows lift from a wayside hedge.',
        'A merchant wagon groans through ruts.',
        'Wind bends the tall grass beside the milestone.',
      ]),
      HeaderMoveText: '*[Day 1, Night, Dark Alley]*\nI step out into the rain.',
      NarratorReplyAlley: 'Rain sheets across the cobbles.',
      PlaceTypeHeader: 'Place type: Tavern / Inn',
      DirectorAlleyXml: [
        `<scene changed="yes">${Fixture.LocationDarkAlley} | day 1 | Night | public</scene>`,
        `<duration>${TurnDuration.Short}</duration>`,
        `<busy>${BusyLevel.Sparse}</busy>`,
        `<setting>${SceneSetting.Outdoors}</setting>`,
        '<place>none</place>',
        '<situation>Rain hammers the dark alley outside.</situation>',
        '<input>player</input>',
        '<encounter accepted="no"></encounter>',
        `<pacing>${Director.Settings.Pacing.NarratorOnly}</pacing>`,
        `<narrator size="${TurnSize.Scene}">Rain sheets across the cobbles as the alley opens ahead.</narrator>`,
        `<style>${SceneStyle.None}</style>`,
      ].join(Fixture.LineSeparator),
      Zero: 0,
      One: 1,
      Two: 2,
    });
    const world = createTavernNightWorld({ campaignType: CampaignType.Solo });
    try {
      world.store.updateCampaign(world.campaign.id, {
        ambienceCadence: AmbienceCadence.Steady,
        streetLifePools: [
          { label: headerSuite.PlaceTavern, setting: SceneSetting.Indoors, lines: headerSuite.TavernLines },
          { label: headerSuite.PlaceRoad, setting: SceneSetting.Outdoors, lines: headerSuite.RoadLines },
        ],
        sceneState: {
          ...world.campaign.sceneState,
          busyLevel: BusyLevel.Sparse,
          setting: SceneSetting.Indoors,
          placeType: headerSuite.PlaceTavern,
          dealtStreetLife: [headerSuite.TavernLines[headerSuite.Zero]],
          ambienceDeck: [headerSuite.TavernLines[headerSuite.One], headerSuite.TavernLines[headerSuite.Two]],
          lastTurnAmbience: [headerSuite.TavernLines[headerSuite.Zero]],
        },
      });
      const { client, calls } = createScriptedClient([
        { text: headerSuite.DirectorAlleyXml },
        { text: headerSuite.NarratorReplyAlley },
      ]);
      const engine = new TurnEngine({
        store: world.store,
        client,
        scribeService: new ScribeService({ store: world.store }),
        modelCatalog: { contextLength: () => Fixture.ContextLength },
      });

      const result = await engine.runTurn({
        campaignId: world.campaign.id,
        text: headerSuite.HeaderMoveText,
      });

      const directorUserPrompt = calls[headerSuite.Zero].payload.messages[headerSuite.One].content;
      assert.equal(directorUserPrompt.includes(headerSuite.PlaceTypeHeader), false);
      assert.equal(directorUserPrompt.includes(headerSuite.TavernLines[headerSuite.One]), false);
      assert.equal(result.sceneState.location, Fixture.LocationDarkAlley);
      assert.equal(result.sceneState.placeType, null);
      assert.deepEqual(result.sceneState.dealtStreetLife, []);
      assert.deepEqual(result.sceneState.ambienceDeck, []);
      assert.deepEqual(result.sceneState.lastTurnAmbience, []);
      assert.equal(result.plan.ambienceGuard, StreetLifeDealer.GuardReason.NoPool);
    } finally {
      world.store.close();
    }
  });
});
