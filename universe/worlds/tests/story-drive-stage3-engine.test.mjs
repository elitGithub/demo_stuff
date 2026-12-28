import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { CharacterBrain } from '../src/engine/CharacterBrain.mjs';
import { Clock } from '../src/engine/Clock.mjs';
import { Director } from '../src/engine/Director.mjs';
import { EncounterRoller } from '../src/engine/EncounterRoller.mjs';
import { Narrator } from '../src/engine/Narrator.mjs';
import { SceneGate } from '../src/engine/SceneGate.mjs';
import { StorySlice } from '../src/engine/StorySlice.mjs';
import { TurnEngine } from '../src/engine/TurnEngine.mjs';
import { ScribeService } from '../src/scribe/ScribeService.mjs';
import { EncounterConfig } from '../src/store/EncounterConfig.mjs';
import { SqliteStore } from '../src/store/SqliteStore.mjs';
import { BusyLevel } from '../src/store/enums/BusyLevel.mjs';
import { CampaignType } from '../src/store/enums/CampaignType.mjs';
import { Daylight } from '../src/store/enums/Daylight.mjs';
import { SceneSetting } from '../src/store/enums/SceneSetting.mjs';
import { SceneStyle } from '../src/store/enums/SceneStyle.mjs';
import { SceneType } from '../src/store/enums/SceneType.mjs';
import { TimeCause } from '../src/store/enums/TimeCause.mjs';
import { TimeOfDay } from '../src/store/enums/TimeOfDay.mjs';
import { TurnDuration } from '../src/store/enums/TurnDuration.mjs';
import { TurnMode } from '../src/store/enums/TurnMode.mjs';

const Fixture = Object.freeze({
  MemoryDb: ':memory:',
  Zero: 0,
  One: 1,
  Two: 2,
  Three: 3,
  Five: 5,
  Ten: 10,
  Twenty: 20,
  TwentyOne: 21,
  FortyOne: 41,
  TwoHundredOne: 201,
  OneTwenty: 120,
  OneNinetyFive: 195,
  Eighty: 80,
  ContextLength: 16384,
  DirectorModels: Object.freeze({
    director: 'openai/gpt-4.1-mini',
    composer: 'openai/gpt-4.1',
    main: 'openai/gpt-4.1',
    recurring: 'openai/gpt-4.1-mini',
    scribe: 'openai/gpt-4.1-mini',
  }),
  CampaignTitle: 'Stage 3 Engine Test',
  CampaignPremise: 'A quiet harbor town under curfew.',
  PlayerName: 'Rowan',
  PlayerSlug: 'rowan',
  CastName: 'Mirel',
  CastSlug: 'mirel',
  EmptyText: '',
  LineSeparator: '\n',
  PublicOddsFallback: 7,
  PrivateOddsFallback: 19,
  ZeroOdds: 0,
  DrawTiny: 0.01,
  DrawHigh: 0.99,
  DrawHalf: 0.5,
  FailRandomMessage: 'random must not be called',
  LocationTavern: 'Lantern Tavern',
  LocationAlley: 'Dark Alley',
  LocationInn: "Laura's Inn",
  LocationHarbor: 'Harbor',
  LocationMarket: 'Market Square',
  LocationGreyhollow: 'Village of Greyhollow',
  LocationEstate: 'Estate',
  WalkOnBarkeep: 'Barkeep',
  DayMonday: 'Monday',
  DayTuesday: 'Tuesday',
  DayFriday: 'Friday',
  RegressQuietEat: 'I eat quietly.',
  RegressLaugh: 'We share a laugh.',
  RegressStretch: 'I rise and stretch.',
  RegressIamFine: 'I am eating fine.',
  RegressMidnightCloak: 'I put on a midnight-blue cloak and smile.',
  RegressSunriseRedCloak: 'I put on a sunrise-red cloak and step outside.',
  RegressWalkTableNextCup: 'I walk to the table and pick up the next cup of ale.',
  RegressGoodMorningGreeting: 'Good morning, Corwin!',
  TravelWalkHarbor: 'We walk to the harbor.',
  CueAfterLunchMarket: 'After lunch we head out to the market.',
  CueAfterDinnerOutside: 'After dinner, Frost steps outside.',
  CueTwoDaysLater: 'Two days later, they reach Greyhollow.',
  CueAfterDarkSlipOut: 'After dark, we slip out.',
  CueSleptUntilSunrise: 'We slept until sunrise.',
  TimeTagLaterThatMorning: 'later that morning',
  HeaderMorningTuesdayGreyhollow: '*[09:15, Morning, Tuesday, Village of Greyhollow]*\nHello.',
  PlaytestReproText: 'Later that samve morning, Frost is slwoly riding into the village on his horse.',
  DialoguePhotoMorningText: 'I expect a photo every morning.',
  ParticipleTravelText: 'Frost is slowly riding into the village.',
  CueWaitNightfall: 'We wait until nightfall.',
  CueWalkToAlley: 'I walk to the harbor alley.',
  StoryReasonWatch: 'The watch changes.',
  StoryReasonSleep: 'They sleep overnight.',
  HeaderDarkAlley: '*[23:00, Dark Alley]*\nI step outside.',
  HeaderTuesdayInn: "*[09:15, Tuesday, Laura's Inn]*\nI come downstairs.",
  HeaderCombinedTuesdayInn: "*[09:15, Morning, Tuesday, Laura's Inn]*\nI step into the parlor.",
  HeaderExplicitDayOne: '*[Day 1, Morning]*\nFresh start.',
  HeaderMarketSquare: '*[10:00, Market Square]*\nI walk to the market.',
  AnchorPrefix: 'Current scene: ',
  AnchorSteadySolo: 'Current scene: Lantern Tavern | Day 1 (Monday), Morning | Busy: Empty | Setting: Indoors',
  AnchorSteadyEnsemble: 'Current scene: Lantern Tavern | Day 1 (Monday), Morning | Busy: Empty | Setting: Indoors',
  AnchorCombinedInn: "Current scene: Laura's Inn | Day 2 (Tuesday), Morning (09:15)",
  CustomAnchor: 'Current scene: Harbor | Day 3, Dusk',
  StageNoteOpen: '[Stage note]',
  TightSituation: 'Quiet.',
  TightSituationLine: 'Situation: Quiet.',
  LongFactKey: 'banner',
  LongFactFillChar: 'x',
  FactKeyFire: 'hearth',
  FactTextLit: 'A peat fire crackles in the stone hearth.',
  FactTextCold: 'Cold ashes fill the stone hearth.',
  FactTextUnrelated: 'Blue lanterns hang from the rafters.',
  FactKeyCurtain: 'curtain',
  FactTextVelvet: 'Heavy velvet curtains cover the window.',
  FactKeyPrefix: 'item-',
  FactValuePrefix: 'Detail number ',
  BadKeyTag: 'bad<key',
  BadKeyColon: 'bad:key',
  BadTextTag: 'bad<tag>text',
  KeyRepeatChar: 'k',
  TextRepeatChar: 'v',
  StopWordPlayer: 'the and with here there from',
  BindingRuleLine: "Scene facts are binding; a word's usual picture never beats what was written.",
  GateLogScope: 'scene.gate',
  GateRejectionsField: 'gateRejections',
  EncounterTableMarker: 'encounterTable',
  PlayerHeaderPromptMarker: 'PLAYER SCENE HEADER (already applied — keep this time/location):',
  TriggeredTrueMarker: '"triggered":true',
  InvalidEnumValue: 'invalid-enum',
  NonStringArg: 42,
  NarrationReply: 'The room stays quiet and still.',
  CharacterThoughts: 'Stay alert.',
  CharacterReply: '"We should keep our voices low."',
  CharacterNext: 'Rowan',
  ClientFinishReason: 'stop',
  ClientMethodComplete: 'complete',
  ClientMethodStream: 'stream',
  FunctionType: 'function',
  LogLevelInfo: 'info',
  LogLevelWarn: 'warn',
  LogLevelError: 'error',
  DirectorSituation: 'Quiet tavern interior.',
  DirectorDirective: 'Keep the beat grounded.',
});

/**
 * @param {ReadonlyArray<number>} draws
 * @returns {() => number}
 */
function scriptedRandom(draws) {
  let index = Fixture.Zero;
  return () => {
    const value = draws[index % draws.length];
    index += Fixture.One;
    return value;
  };
}

/**
 * @returns {number}
 * @throws {Error}
 */
function failingRandom() {
  throw new Error(Fixture.FailRandomMessage);
}

/**
 * @param {ReadonlyArray<{type: string, text: string}>} responses
 * @returns {{client: object, calls: Array<{method: string, payload: object}>}}
 */
function createScriptedClient(responses) {
  const calls = [];
  let cursor = Fixture.Zero;
  const client = {
    async complete(payload) {
      calls.push({ method: Fixture.ClientMethodComplete, payload });
      const entry = responses[cursor];
      cursor += Fixture.One;
      return {
        text: entry.text,
        truncated: false,
        finishReason: Fixture.ClientFinishReason,
        spendId: null,
      };
    },
    async stream(payload) {
      calls.push({ method: Fixture.ClientMethodStream, payload });
      const entry = responses[cursor];
      cursor += Fixture.One;
      if (typeof payload.onDelta === Fixture.FunctionType) {
        await payload.onDelta(entry.text);
      }
      return {
        text: entry.text,
        truncated: false,
        finishReason: Fixture.ClientFinishReason,
        spendId: null,
      };
    },
  };
  return { client, calls };
}

/**
 * @returns {object}
 */
function createCaptureLog() {
  const entries = [];
  return {
    entries,
    info(scope, fields = {}) {
      entries.push({ level: Fixture.LogLevelInfo, scope, fields });
    },
    warn(scope, fields = {}) {
      entries.push({ level: Fixture.LogLevelWarn, scope, fields });
    },
    error(scope, fields = {}) {
      entries.push({ level: Fixture.LogLevelError, scope, fields });
    },
  };
}

/**
 * @param {{campaignType?: string, sceneState?: object, encounterConfig?: object, autoAdvanceClock?: boolean}} [options]
 * @returns {{store: SqliteStore, campaign: object, player: object, castMember: object | null}}
 * @throws {Error}
 */
function createWorld({
  campaignType = CampaignType.Solo,
  sceneState = null,
  encounterConfig = null,
  autoAdvanceClock = true,
} = {}) {
  const store = new SqliteStore(Fixture.MemoryDb);
  store.updateSettings({ models: Fixture.DirectorModels });
  const initialScene = sceneState ?? {
    sceneNumber: Fixture.One,
    day: Fixture.One,
    timeLabel: TimeOfDay.label(TimeOfDay.Morning),
    slotMinutes: Fixture.Zero,
    dayOfWeek: Fixture.DayMonday,
    location: Fixture.LocationTavern,
    sceneType: SceneType.Public,
    busyLevel: BusyLevel.Empty,
    setting: SceneSetting.Indoors,
    facts: [],
    presentIds: [],
    remoteIds: [],
    offscreenNotes: {},
    activeWalkOns: [],
    style: SceneStyle.None,
    pinnedStyle: null,
  };
  const campaign = store.createCampaign({
    campaignType,
    title: Fixture.CampaignTitle,
    premise: Fixture.CampaignPremise,
    autoAdvanceClock,
    encounterPublicOdds: Fixture.PublicOddsFallback,
    encounterPrivateOdds: Fixture.PrivateOddsFallback,
    encounterConfig: encounterConfig ?? EncounterConfig.empty().toObject(),
    sceneState: initialScene,
  });
  const player = store.createCharacter(campaign.id, {
    slug: Fixture.PlayerSlug,
    name: Fixture.PlayerName,
    isPlayer: true,
  });
  let castMember = null;
  if (campaignType === CampaignType.Ensemble) {
    castMember = store.createCharacter(campaign.id, {
      slug: Fixture.CastSlug,
      name: Fixture.CastName,
      isPlayer: false,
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
  return { store, campaign: updatedCampaign, player, castMember };
}

/**
 * @param {object} [overrides]
 * @returns {object}
 */
function buildGatePlan(overrides = {}) {
  return {
    sceneChanged: false,
    location: Fixture.LocationTavern,
    clockReport: null,
    duration: TurnDuration.Moment,
    busyLevel: null,
    setting: null,
    factOps: [],
    factDrops: [],
    ...overrides,
  };
}

/**
 * @param {object} [overrides]
 * @returns {object}
 */
function buildBaseState(overrides = {}) {
  return {
    sceneNumber: Fixture.One,
    day: Fixture.One,
    timeLabel: TimeOfDay.label(TimeOfDay.Midnight),
    slotMinutes: Fixture.Zero,
    dayOfWeek: Fixture.DayMonday,
    location: Fixture.LocationTavern,
    sceneType: SceneType.Public,
    busyLevel: BusyLevel.Sparse,
    setting: SceneSetting.Indoors,
    facts: [],
    ...overrides,
  };
}

/**
 * @param {ReadonlyArray<string>} lines
 * @returns {string}
 */
function joinLines(lines) {
  return lines.join(Fixture.LineSeparator);
}

describe('SceneGate evaluation, clock gate, facts gate, and environment gate', () => {
  it('blocks playtest regression clock jumps on Midnight casual beats', () => {
    const midnightState = buildBaseState();
    const dawnReport = {
      day: Fixture.Two,
      timeOfDay: TimeOfDay.Dawn,
      cause: TimeCause.Player,
      reason: Fixture.StoryReasonWatch,
    };
    const storyDawnReport = {
      day: Fixture.Two,
      timeOfDay: TimeOfDay.Dawn,
      cause: TimeCause.Story,
      reason: Fixture.StoryReasonWatch,
    };

    for (const beatText of [
      Fixture.RegressQuietEat,
      Fixture.RegressLaugh,
      Fixture.RegressStretch,
      Fixture.RegressIamFine,
    ]) {
      const playerBlocked = SceneGate.evaluate({
        preState: midnightState,
        effectivePreState: midnightState,
        playerText: beatText,
        mode: TurnMode.Normal,
        playerHeader: null,
        headerSceneChanged: false,
        encounterArrived: false,
        autoAdvanceClock: true,
        plan: buildGatePlan({ clockReport: dawnReport, duration: TurnDuration.Moment }),
      });
      assert.equal(playerBlocked.nextClock.day, Fixture.One);
      assert.equal(playerBlocked.nextClock.timeOfDay, TimeOfDay.Midnight);
      assert.equal(playerBlocked.nextClock.slotMinutes, Fixture.Two);
      assert.equal(playerBlocked.clockMoved, false);
      assert.equal(Object.isFrozen(playerBlocked.rejectedChanges), true);
      assert.equal(playerBlocked.rejectedChanges.length, Fixture.One);
      assert.equal(Object.isFrozen(playerBlocked.rejectedChanges[Fixture.Zero]), true);
      assert.equal(
        playerBlocked.rejectedChanges[Fixture.Zero].reason,
        SceneGate.Settings.RejectionReason.MissingPlayerTimeCue,
      );

      const storyBlocked = SceneGate.evaluate({
        preState: midnightState,
        effectivePreState: midnightState,
        playerText: beatText,
        mode: TurnMode.Normal,
        playerHeader: null,
        headerSceneChanged: false,
        encounterArrived: false,
        autoAdvanceClock: true,
        plan: buildGatePlan({ clockReport: storyDawnReport, duration: TurnDuration.Moment }),
      });
      assert.equal(storyBlocked.nextClock.day, Fixture.One);
      assert.equal(storyBlocked.nextClock.timeOfDay, TimeOfDay.Midnight);
      assert.equal(
        storyBlocked.rejectedChanges[Fixture.Zero].reason,
        SceneGate.Settings.RejectionReason.MissingStoryTimeCause,
      );
    }

    const midnightCloak = SceneGate.evaluate({
      preState: midnightState,
      effectivePreState: midnightState,
      playerText: Fixture.RegressMidnightCloak,
      mode: TurnMode.Normal,
      playerHeader: null,
      headerSceneChanged: false,
      encounterArrived: false,
      autoAdvanceClock: true,
      plan: buildGatePlan({
        clockReport: {
          day: Fixture.Two,
          timeOfDay: TimeOfDay.Night,
          cause: TimeCause.Player,
          reason: Fixture.RegressMidnightCloak,
        },
        duration: TurnDuration.Moment,
      }),
    });
    assert.equal(midnightCloak.nextClock.day, Fixture.One);
    assert.equal(midnightCloak.nextClock.timeOfDay, TimeOfDay.Midnight);
    assert.equal(
      midnightCloak.rejectedChanges[Fixture.Zero].reason,
      SceneGate.Settings.RejectionReason.MissingPlayerTimeCue,
    );
  });

  it('gates player and story <time> reports, caps story scene jumps at +1 step, and enforces autoAdvanceClock/Narrator minimum', () => {
    const eveningState = buildBaseState({
      timeLabel: TimeOfDay.label(TimeOfDay.Evening),
      slotMinutes: Fixture.Zero,
    });

    const playerPass = SceneGate.evaluate({
      preState: eveningState,
      effectivePreState: eveningState,
      playerText: Fixture.CueWaitNightfall,
      mode: TurnMode.Normal,
      playerHeader: null,
      headerSceneChanged: false,
      encounterArrived: false,
      autoAdvanceClock: true,
      plan: buildGatePlan({
        clockReport: { day: Fixture.One, timeOfDay: TimeOfDay.Night, cause: TimeCause.Player, reason: Fixture.CueWaitNightfall },
      }),
    });
    assert.equal(playerPass.nextClock.timeOfDay, TimeOfDay.Night);
    assert.equal(playerPass.clockMoved, true);
    assert.equal(playerPass.rejectedChanges.length, Fixture.Zero);

    const storySceneCapped = SceneGate.evaluate({
      preState: eveningState,
      effectivePreState: eveningState,
      playerText: Fixture.CueWalkToAlley,
      mode: TurnMode.Normal,
      playerHeader: null,
      headerSceneChanged: false,
      encounterArrived: false,
      autoAdvanceClock: true,
      plan: buildGatePlan({
        sceneChanged: true,
        location: Fixture.LocationAlley,
        clockReport: { day: Fixture.Two, timeOfDay: TimeOfDay.Morning, cause: TimeCause.Story, reason: Fixture.StoryReasonWatch },
      }),
    });
    assert.equal(storySceneCapped.nextClock.day, Fixture.One);
    assert.equal(storySceneCapped.nextClock.timeOfDay, TimeOfDay.Night);
    assert.equal(
      storySceneCapped.rejectedChanges[Fixture.Zero].reason,
      SceneGate.Settings.RejectionReason.StoryStepCapped,
    );

    const storyLongSkip = SceneGate.evaluate({
      preState: eveningState,
      effectivePreState: eveningState,
      playerText: Fixture.RegressQuietEat,
      mode: TurnMode.Normal,
      playerHeader: null,
      headerSceneChanged: false,
      encounterArrived: false,
      autoAdvanceClock: true,
      plan: buildGatePlan({
        clockReport: { day: Fixture.Two, timeOfDay: TimeOfDay.Morning, cause: TimeCause.Story, reason: Fixture.StoryReasonSleep },
      }),
    });
    assert.equal(storyLongSkip.nextClock.day, Fixture.Two);
    assert.equal(storyLongSkip.nextClock.timeOfDay, TimeOfDay.Morning);
    assert.equal(storyLongSkip.nextDayOfWeek, Fixture.DayTuesday);

    const autoAdvanceOff = SceneGate.evaluate({
      preState: eveningState,
      effectivePreState: eveningState,
      playerText: Fixture.RegressLaugh,
      mode: TurnMode.Narrator,
      playerHeader: null,
      headerSceneChanged: false,
      encounterArrived: false,
      autoAdvanceClock: false,
      plan: buildGatePlan({ duration: TurnDuration.Long }),
    });
    assert.equal(autoAdvanceOff.nextClock.timeOfDay, TimeOfDay.Evening);
    assert.equal(autoAdvanceOff.nextClock.slotMinutes, Fixture.Zero);

    const narratorMin = SceneGate.evaluate({
      preState: eveningState,
      effectivePreState: eveningState,
      playerText: Fixture.RegressLaugh,
      mode: TurnMode.Narrator,
      playerHeader: null,
      headerSceneChanged: false,
      encounterArrived: false,
      autoAdvanceClock: true,
      plan: buildGatePlan({ duration: TurnDuration.Moment }),
    });
    assert.equal(narratorMin.nextClock.slotMinutes, Fixture.Ten);
  });

  it('enforces scene facts gate (add, cap 20, invalid key/text, stop-word update/drop blocking, carry/clear on scene change) and environment gate', () => {
    const baseWithFact = buildBaseState({
      timeLabel: TimeOfDay.label(TimeOfDay.Morning),
      facts: [
        Object.freeze({ key: Fixture.FactKeyFire, text: Fixture.FactTextLit }),
        Object.freeze({ key: Fixture.FactKeyCurtain, text: Fixture.FactTextVelvet }),
      ],
    });

    const blockedOps = SceneGate.evaluate({
      preState: baseWithFact,
      effectivePreState: baseWithFact,
      playerText: Fixture.StopWordPlayer,
      mode: TurnMode.Normal,
      playerHeader: null,
      headerSceneChanged: false,
      encounterArrived: false,
      autoAdvanceClock: true,
      plan: buildGatePlan({
        busyLevel: BusyLevel.Packed,
        setting: SceneSetting.Outdoors,
        factOps: [
          { key: Fixture.FactKeyFire, text: Fixture.FactTextUnrelated, carry: false },
          { key: Fixture.BadKeyTag, text: Fixture.FactTextCold, carry: false },
          { key: Fixture.BadKeyColon, text: Fixture.FactTextCold, carry: false },
          { key: Fixture.KeyRepeatChar.repeat(Fixture.FortyOne), text: Fixture.FactTextCold, carry: false },
          { key: Fixture.FactKeyCurtain, text: Fixture.BadTextTag, carry: false },
          { key: Fixture.FactKeyCurtain, text: Fixture.TextRepeatChar.repeat(Fixture.TwoHundredOne), carry: false },
        ],
        factDrops: [Fixture.FactKeyCurtain],
      }),
    });
    assert.equal(blockedOps.nextFacts.length, Fixture.Two);
    assert.equal(blockedOps.nextFacts[Fixture.Zero].text, Fixture.FactTextLit);
    assert.equal(blockedOps.nextBusyLevel, BusyLevel.Sparse);
    assert.equal(blockedOps.nextSetting, SceneSetting.Indoors);
    const reasons = blockedOps.rejectedChanges.map((entry) => entry.reason);
    assert.equal(reasons.includes(SceneGate.Settings.RejectionReason.FactUpdateBlocked), true);
    assert.equal(reasons.includes(SceneGate.Settings.RejectionReason.FactDropBlocked), true);
    assert.equal(reasons.includes(SceneGate.Settings.RejectionReason.InvalidKey), true);
    assert.equal(reasons.includes(SceneGate.Settings.RejectionReason.InvalidText), true);
    assert.equal(reasons.includes(SceneGate.Settings.RejectionReason.EnvironmentChangeBlocked), true);

    const overflowOps = Array.from({ length: Fixture.TwentyOne }, (unusedValue, index) => ({
      key: `${Fixture.FactKeyPrefix}${index}`,
      text: `${Fixture.FactValuePrefix}${index}`,
      carry: false,
    }));
    const capped = SceneGate.evaluate({
      preState: buildBaseState({ timeLabel: TimeOfDay.label(TimeOfDay.Morning), busyLevel: null, setting: null }),
      effectivePreState: buildBaseState({ timeLabel: TimeOfDay.label(TimeOfDay.Morning), busyLevel: null, setting: null }),
      playerText: Fixture.RegressLaugh,
      mode: TurnMode.Normal,
      playerHeader: null,
      headerSceneChanged: false,
      encounterArrived: false,
      autoAdvanceClock: true,
      plan: buildGatePlan({
        busyLevel: BusyLevel.Busy,
        setting: SceneSetting.Outdoors,
        factOps: overflowOps,
      }),
    });
    assert.equal(capped.nextFacts.length, Fixture.Twenty);
    assert.equal(capped.nextBusyLevel, BusyLevel.Busy);
    assert.equal(capped.nextSetting, SceneSetting.Outdoors);
    assert.equal(capped.factPassedGate, true);
    assert.equal(
      capped.rejectedChanges.some((entry) => entry.reason === SceneGate.Settings.RejectionReason.MaxFactsCap),
      true,
    );

    const carriedOnSceneChange = SceneGate.evaluate({
      preState: baseWithFact,
      effectivePreState: baseWithFact,
      playerText: Fixture.CueWalkToAlley,
      mode: TurnMode.Normal,
      playerHeader: null,
      headerSceneChanged: false,
      encounterArrived: false,
      autoAdvanceClock: true,
      plan: buildGatePlan({
        sceneChanged: true,
        location: Fixture.LocationAlley,
        busyLevel: BusyLevel.Empty,
        setting: SceneSetting.Outdoors,
        factOps: [
          { key: Fixture.FactKeyFire, text: Fixture.EmptyText, carry: true },
          { key: Fixture.FactKeyPrefix, text: Fixture.EmptyText, carry: true },
        ],
      }),
    });
    assert.equal(carriedOnSceneChange.nextFacts.length, Fixture.One);
    assert.equal(carriedOnSceneChange.nextFacts[Fixture.Zero].key, Fixture.FactKeyFire);
    assert.equal(carriedOnSceneChange.nextFacts[Fixture.Zero].text, Fixture.FactTextLit);
    assert.equal(carriedOnSceneChange.nextBusyLevel, BusyLevel.Empty);
    assert.equal(carriedOnSceneChange.nextSetting, SceneSetting.Outdoors);
  });

  it('rejects invalid SceneGate inputs strictly', () => {
    assert.throws(() => SceneGate.evaluate(null), TypeError);
    assert.throws(() => SceneGate.evaluate({
      preState: buildBaseState(),
      effectivePreState: buildBaseState(),
      playerText: Fixture.NonStringArg,
      mode: TurnMode.Normal,
      playerHeader: null,
      headerSceneChanged: false,
      encounterArrived: false,
      autoAdvanceClock: true,
      plan: buildGatePlan(),
    }), TypeError);
    assert.throws(() => SceneGate.evaluate({
      preState: buildBaseState(),
      effectivePreState: buildBaseState(),
      playerText: Fixture.RegressLaugh,
      mode: Fixture.InvalidEnumValue,
      playerHeader: null,
      headerSceneChanged: false,
      encounterArrived: false,
      autoAdvanceClock: true,
      plan: buildGatePlan(),
    }), RangeError);
  });
});

describe('EncounterRoller 16-cell encounter table and fallback', () => {
  it('uses all 16 busy x setting x daylight cells in both rollEncounter and rollSoloEncounter, treats 0 as never, and falls back when unset', () => {
    const customTable = EncounterConfig.defaultEncounterTable();
    customTable[BusyLevel.Empty][SceneSetting.Indoors][Daylight.Day] = Fixture.ZeroOdds;
    customTable[BusyLevel.Packed][SceneSetting.Outdoors][Daylight.Night] = Fixture.One;
    const config = EncounterConfig.fromObject({ encounterTable: customTable });

    for (const busyLevel of BusyLevel.AllValues) {
      for (const setting of SceneSetting.AllValues) {
        for (const timeLabel of [TimeOfDay.label(TimeOfDay.Morning), TimeOfDay.label(TimeOfDay.Night)]) {
          const daylight = Daylight.fromTimeOfDay(TimeOfDay.fromText(timeLabel));
          const expectedOdds = customTable[busyLevel][setting][daylight];

          if (expectedOdds === Fixture.ZeroOdds) {
            const ensembleNever = EncounterRoller.rollEncounter({
              mode: TurnMode.Normal,
              sceneType: SceneType.Public,
              publicOdds: Fixture.One,
              privateOdds: Fixture.One,
              encounterConfig: config,
              busyLevel,
              setting,
              timeLabel,
              random: failingRandom,
            });
            const soloNever = EncounterRoller.rollSoloEncounter({
              mode: TurnMode.Normal,
              sceneType: SceneType.Public,
              publicOdds: Fixture.One,
              privateOdds: Fixture.One,
              encounterConfig: config,
              busyLevel,
              setting,
              timeLabel,
              random: failingRandom,
            });
            assert.equal(ensembleNever.triggered, false);
            assert.equal(soloNever.triggered, false);
          } else {
            const atBoundary = expectedOdds === Fixture.One ? Fixture.DrawHigh : (Fixture.One / expectedOdds);
            const ensembleHit = EncounterRoller.rollEncounter({
              mode: TurnMode.Normal,
              sceneType: SceneType.Public,
              publicOdds: Fixture.ZeroOdds,
              privateOdds: Fixture.ZeroOdds,
              encounterConfig: config,
              busyLevel,
              setting,
              timeLabel,
              random: scriptedRandom([Fixture.DrawTiny, Fixture.DrawHalf, Fixture.DrawHalf]),
            });
            const soloHit = EncounterRoller.rollSoloEncounter({
              mode: TurnMode.Normal,
              sceneType: SceneType.Public,
              publicOdds: Fixture.ZeroOdds,
              privateOdds: Fixture.ZeroOdds,
              encounterConfig: config,
              busyLevel,
              setting,
              timeLabel,
              random: scriptedRandom([Fixture.DrawTiny, Fixture.DrawHalf, Fixture.DrawHalf]),
            });
            assert.equal(ensembleHit.triggered, true);
            assert.equal(soloHit.triggered, true);

            if (expectedOdds > Fixture.One) {
              const ensembleMiss = EncounterRoller.rollEncounter({
                mode: TurnMode.Normal,
                sceneType: SceneType.Private,
                publicOdds: Fixture.One,
                privateOdds: Fixture.One,
                encounterConfig: config,
                busyLevel,
                setting,
                timeLabel,
                random: scriptedRandom([atBoundary]),
              });
              assert.equal(ensembleMiss.triggered, false);
            }
          }
        }
      }
    }

    const fallbackPublic = EncounterRoller.resolveOdds({
      sceneType: SceneType.Public,
      publicOdds: Fixture.PublicOddsFallback,
      privateOdds: Fixture.PrivateOddsFallback,
      encounterConfig: config,
      busyLevel: null,
      setting: SceneSetting.Indoors,
      timeLabel: TimeOfDay.label(TimeOfDay.Night),
    });
    const fallbackPrivate = EncounterRoller.resolveOdds({
      sceneType: SceneType.Private,
      publicOdds: Fixture.PublicOddsFallback,
      privateOdds: Fixture.PrivateOddsFallback,
      encounterConfig: config,
      busyLevel: BusyLevel.Packed,
      setting: null,
      timeLabel: TimeOfDay.label(TimeOfDay.Night),
    });
    assert.equal(fallbackPublic, Fixture.PublicOddsFallback);
    assert.equal(fallbackPrivate, Fixture.PrivateOddsFallback);

    assert.throws(
      () => EncounterRoller.rollSoloEncounter({
        mode: TurnMode.Narrator,
        sceneType: SceneType.Public,
        publicOdds: Fixture.PublicOddsFallback,
        privateOdds: Fixture.PrivateOddsFallback,
        encounterConfig: config,
        busyLevel: Fixture.InvalidEnumValue,
      }),
      RangeError,
    );
    assert.throws(
      () => EncounterRoller.rollEncounter({
        mode: TurnMode.Narrator,
        sceneType: SceneType.Public,
        publicOdds: Fixture.PublicOddsFallback,
        privateOdds: Fixture.PrivateOddsFallback,
        timeLabel: Fixture.NonStringArg,
      }),
      TypeError,
    );
  });
});

describe('TurnEngine Stage 3 end-to-end: PlayerSceneHeader, authoritative Scene save on Regenerate, ServerLog, and prompt delivery', () => {
  it('applies PlayerSceneHeader before EncounterRoller and Director, enforces weekday bump and explicit Day, and logs rejected Director overwrites', async () => {
    const customTable = EncounterConfig.defaultEncounterTable();
    customTable[BusyLevel.Empty][SceneSetting.Indoors][Daylight.Day] = Fixture.ZeroOdds;
    const { store, campaign } = createWorld({
      campaignType: CampaignType.Solo,
      encounterConfig: { encounterTable: customTable },
    });
    const captureLog = createCaptureLog();
    try {
      const directorOverwriteReply = joinLines([
        `<scene changed="no">${Fixture.LocationTavern} | day 3 | Noon | public</scene>`,
        `<duration>${TurnDuration.Long}</duration>`,
        `<time cause="story">${Fixture.StoryReasonSleep}</time>`,
        `<busy>${BusyLevel.Packed}</busy>`,
        `<setting>${SceneSetting.Outdoors}</setting>`,
        `<fact key="${Fixture.FactKeyFire}">${Fixture.FactTextLit}</fact>`,
        `<situation>${Fixture.DirectorSituation}</situation>`,
        '<input>player</input>',
        '<encounter accepted="no"></encounter>',
        `<pacing>${Director.Settings.Pacing.NarratorOnly}</pacing>`,
        `<narrator>${Fixture.DirectorDirective}</narrator>`,
      ]);
      const directorTuesdayReply = joinLines([
        `<scene changed="no">${Fixture.LocationInn} | day 2 (Tuesday) | Morning | public</scene>`,
        `<duration>${TurnDuration.Moment}</duration>`,
        `<situation>${Fixture.DirectorSituation}</situation>`,
        '<input>player</input>',
        '<encounter accepted="no"></encounter>',
        `<pacing>${Director.Settings.Pacing.NarratorOnly}</pacing>`,
        `<narrator>${Fixture.DirectorDirective}</narrator>`,
      ]);
      const directorExplicitDayOneReply = joinLines([
        `<scene changed="no">${Fixture.LocationInn} | day 1 | Morning | public</scene>`,
        `<duration>${TurnDuration.Moment}</duration>`,
        `<situation>${Fixture.DirectorSituation}</situation>`,
        '<input>player</input>',
        '<encounter accepted="no"></encounter>',
        `<pacing>${Director.Settings.Pacing.NarratorOnly}</pacing>`,
        `<narrator>${Fixture.DirectorDirective}</narrator>`,
      ]);

      const directorAlleyReplanReply = joinLines([
        `<scene changed="no">${Fixture.LocationAlley} | day 1 | Night | public</scene>`,
        `<duration>${TurnDuration.Moment}</duration>`,
        `<busy>${BusyLevel.Packed}</busy>`,
        `<setting>${SceneSetting.Outdoors}</setting>`,
        `<fact key="${Fixture.FactKeyFire}">${Fixture.FactTextLit}</fact>`,
        `<situation>${Fixture.DirectorSituation}</situation>`,
        '<input>player</input>',
        '<encounter accepted="no"></encounter>',
        `<pacing>${Director.Settings.Pacing.NarratorOnly}</pacing>`,
        `<narrator>${Fixture.DirectorDirective}</narrator>`,
      ]);
      const { client, calls } = createScriptedClient(
        [
          { text: directorOverwriteReply },
          { text: directorAlleyReplanReply },
          { text: Fixture.NarrationReply },
          { text: directorTuesdayReply },
          { text: Fixture.NarrationReply },
          { text: directorExplicitDayOneReply },
          { text: Fixture.NarrationReply },
        ],
      );
      const engine = new TurnEngine({
        store,
        client,
        scribeService: new ScribeService({ store }),
        random: scriptedRandom([Fixture.DrawTiny, Fixture.DrawHalf, Fixture.DrawHalf]),
        modelCatalog: { contextLength: () => Fixture.ContextLength },
        serverLog: captureLog,
      });

      const firstTurn = await engine.runTurn({
        campaignId: campaign.id,
        text: Fixture.HeaderDarkAlley,
      });

      const firstDirectorUser = calls[Fixture.Zero].payload.messages[Fixture.One].content;
      assert.equal(firstDirectorUser.includes(Fixture.EncounterTableMarker), false);
      assert.equal(firstDirectorUser.includes(Fixture.PlayerHeaderPromptMarker), true);
      assert.equal(firstDirectorUser.includes(Fixture.TriggeredTrueMarker), true);
      assert.equal(firstTurn.sceneState.sceneNumber, Fixture.Two);
      assert.equal(firstTurn.sceneState.day, Fixture.One);
      assert.equal(firstTurn.sceneState.timeLabel, TimeOfDay.label(TimeOfDay.Night));
      assert.equal(firstTurn.sceneState.slotMinutes, Fixture.OneTwenty);
      assert.equal(firstTurn.sceneState.location, Fixture.LocationAlley);
      assert.equal(firstTurn.sceneState.busyLevel, BusyLevel.Packed);
      assert.equal(firstTurn.sceneState.setting, SceneSetting.Outdoors);
      assert.equal(firstTurn.sceneState.facts.length, Fixture.One);
      assert.equal(firstTurn.plan.gateRejections.length, Fixture.Two);
      assert.equal(captureLog.entries.length, Fixture.One);
      assert.equal(captureLog.entries[Fixture.Zero].scope, Fixture.GateLogScope);

      const firstNarratorUser = calls[Fixture.Two].payload.messages[Fixture.One].content;
      const firstNarratorSystem = calls[Fixture.Two].payload.messages[Fixture.Zero].content;
      assert.equal(firstNarratorUser.includes(Fixture.GateRejectionsField), false);
      assert.equal(firstNarratorSystem.includes(Fixture.GateRejectionsField), false);
      assert.equal(firstNarratorSystem.includes(Fixture.BindingRuleLine), true);
      assert.equal(firstNarratorSystem.includes(Fixture.FactTextLit), true);

      const secondTurn = await engine.runTurn({
        campaignId: campaign.id,
        text: Fixture.HeaderTuesdayInn,
      });
      assert.equal(secondTurn.sceneState.day, Fixture.Two);
      assert.equal(secondTurn.sceneState.dayOfWeek, Fixture.DayTuesday);
      assert.equal(secondTurn.sceneState.timeLabel, TimeOfDay.label(TimeOfDay.Morning));
      assert.equal(secondTurn.sceneState.slotMinutes, Fixture.OneNinetyFive);
      assert.equal(secondTurn.sceneState.location, Fixture.LocationInn);

      const thirdTurn = await engine.runTurn({
        campaignId: campaign.id,
        text: Fixture.HeaderExplicitDayOne,
      });
      assert.equal(thirdTurn.sceneState.day, Fixture.One);
      assert.equal(thirdTurn.sceneState.timeLabel, TimeOfDay.label(TimeOfDay.Morning));
      assert.equal(thirdTurn.sceneState.slotMinutes, Fixture.Zero);
    } finally {
      store.close();
    }
  });

  it('preserves manual Inspector Scene edits (Morning, day, location, facts) across next turn and regenerateLastTurn', async () => {
    const { store, campaign } = createWorld({
      campaignType: CampaignType.Solo,
      sceneState: {
        sceneNumber: Fixture.One,
        day: Fixture.One,
        timeLabel: TimeOfDay.label(TimeOfDay.Night),
        slotMinutes: Fixture.Ten,
        dayOfWeek: Fixture.DayMonday,
        location: Fixture.LocationTavern,
        sceneType: SceneType.Public,
        busyLevel: BusyLevel.Busy,
        setting: SceneSetting.Indoors,
        facts: [],
        presentIds: [],
        remoteIds: [],
        offscreenNotes: {},
        activeWalkOns: [],
        style: SceneStyle.None,
        pinnedStyle: null,
      },
    });
    try {
      const directorKeep = joinLines([
        `<scene changed="no">${Fixture.LocationTavern} | day 1 | Night | public</scene>`,
        `<duration>${TurnDuration.Moment}</duration>`,
        `<situation>${Fixture.DirectorSituation}</situation>`,
        '<input>player</input>',
        '<encounter accepted="no"></encounter>',
        `<pacing>${Director.Settings.Pacing.NarratorOnly}</pacing>`,
        `<narrator>${Fixture.DirectorDirective}</narrator>`,
      ]);
      const directorAfterSave = joinLines([
        `<scene changed="no">${Fixture.LocationHarbor} | day 5 | Morning | public</scene>`,
        `<duration>${TurnDuration.Moment}</duration>`,
        `<situation>${Fixture.DirectorSituation}</situation>`,
        '<input>player</input>',
        '<encounter accepted="no"></encounter>',
        `<pacing>${Director.Settings.Pacing.NarratorOnly}</pacing>`,
        `<narrator>${Fixture.DirectorDirective}</narrator>`,
      ]);

      const { client } = createScriptedClient([
        { text: directorKeep },
        { text: Fixture.NarrationReply },
        { text: directorAfterSave },
        { text: Fixture.NarrationReply },
        { text: directorAfterSave },
        { text: Fixture.NarrationReply },
        { text: directorAfterSave },
        { text: Fixture.NarrationReply },
      ]);
      const engine = new TurnEngine({
        store,
        client,
        scribeService: new ScribeService({ store }),
        random: scriptedRandom([Fixture.DrawHigh]),
        modelCatalog: { contextLength: () => Fixture.ContextLength },
      });

      const first = await engine.runTurn({
        campaignId: campaign.id,
        text: Fixture.RegressQuietEat,
      });
      assert.equal(first.sceneState.timeLabel, TimeOfDay.label(TimeOfDay.Night));

      const savedCampaign = store.updateCampaign(campaign.id, {
        sceneState: {
          day: Fixture.Five,
          timeLabel: TimeOfDay.label(TimeOfDay.Morning),
          dayOfWeek: Fixture.DayFriday,
          location: Fixture.LocationHarbor,
          busyLevel: BusyLevel.Empty,
          setting: SceneSetting.Outdoors,
          facts: [{ key: Fixture.FactKeyFire, text: Fixture.FactTextCold }],
        },
      });
      assert.equal(savedCampaign.sceneState.slotMinutes, Fixture.Zero);

      const regen = await engine.regenerateLastTurn({ campaignId: campaign.id });
      assert.equal(regen.sceneState.day, Fixture.Five);
      assert.equal(regen.sceneState.timeLabel, TimeOfDay.label(TimeOfDay.Morning));
      assert.equal(regen.sceneState.slotMinutes, Fixture.Two);
      assert.equal(regen.sceneState.dayOfWeek, Fixture.DayFriday);
      assert.equal(regen.sceneState.location, Fixture.LocationHarbor);
      assert.equal(regen.sceneState.busyLevel, BusyLevel.Empty);
      assert.equal(regen.sceneState.setting, SceneSetting.Outdoors);
      assert.equal(regen.sceneState.facts.length, Fixture.One);
      assert.equal(regen.sceneState.facts[Fixture.Zero].text, Fixture.FactTextCold);

      const secondRegen = await engine.regenerateLastTurn({ campaignId: campaign.id });
      assert.equal(secondRegen.sceneState.day, Fixture.Five);
      assert.equal(secondRegen.sceneState.timeLabel, TimeOfDay.label(TimeOfDay.Morning));
      assert.equal(secondRegen.sceneState.slotMinutes, Fixture.Two);
      assert.equal(secondRegen.sceneState.dayOfWeek, Fixture.DayFriday);
      assert.equal(secondRegen.sceneState.location, Fixture.LocationHarbor);
      assert.equal(secondRegen.sceneState.busyLevel, BusyLevel.Empty);
      assert.equal(secondRegen.sceneState.setting, SceneSetting.Outdoors);
      assert.equal(secondRegen.sceneState.facts.length, Fixture.One);
      assert.equal(secondRegen.sceneState.facts[Fixture.Zero].text, Fixture.FactTextCold);

      const nextTurn = await engine.runTurn({
        campaignId: campaign.id,
        text: Fixture.RegressLaugh,
      });
      assert.equal(nextTurn.sceneState.day, Fixture.Five);
      assert.equal(nextTurn.sceneState.timeLabel, TimeOfDay.label(TimeOfDay.Morning));
      assert.equal(nextTurn.sceneState.location, Fixture.LocationHarbor);
      assert.equal(nextTurn.sceneState.facts[Fixture.Zero].text, Fixture.FactTextCold);
    } finally {
      store.close();
    }
  });

  it('delivers StorySlice scene facts and binding rule to Ensemble Narrator and CharacterBrain only when facts exist', async () => {
    const { store, campaign } = createWorld({ campaignType: CampaignType.Ensemble });
    try {
      const directorNoFacts = joinLines([
        `<scene changed="no">${Fixture.LocationTavern} | day 1 | Morning | public</scene>`,
        `<duration>${TurnDuration.Moment}</duration>`,
        `<situation>${Fixture.DirectorSituation}</situation>`,
        '<input>player</input>',
        '<encounter accepted="no"></encounter>',
        `<pacing>${Director.Settings.Pacing.FocusedOne}</pacing>`,
        `<narrator>${Fixture.DirectorDirective}</narrator>`,
        `<direction to="${Fixture.CastSlug}" reacting="player">${Fixture.DirectorDirective}</direction>`,
      ]);
      const directorWithFacts = joinLines([
        `<scene changed="no">${Fixture.LocationTavern} | day 1 | Morning | public</scene>`,
        `<duration>${TurnDuration.Moment}</duration>`,
        `<fact key="${Fixture.FactKeyFire}">${Fixture.FactTextLit}</fact>`,
        `<situation>${Fixture.DirectorSituation}</situation>`,
        '<input>player</input>',
        '<encounter accepted="no"></encounter>',
        `<pacing>${Director.Settings.Pacing.FocusedOne}</pacing>`,
        `<narrator>${Fixture.DirectorDirective}</narrator>`,
        `<direction to="${Fixture.CastSlug}" reacting="player">${Fixture.DirectorDirective}</direction>`,
      ]);
      const brainReply = `<thoughts>${Fixture.CharacterThoughts}</thoughts><reply>${Fixture.CharacterReply}</reply><next>${Fixture.CharacterNext}</next>`;

      const { client, calls } = createScriptedClient([
        { text: directorNoFacts },
        { text: Fixture.NarrationReply },
        { text: brainReply },
        { text: directorWithFacts },
        { text: Fixture.NarrationReply },
        { text: brainReply },
      ]);
      const engine = new TurnEngine({
        store,
        client,
        scribeService: new ScribeService({ store }),
        random: scriptedRandom([Fixture.DrawHigh, Fixture.DrawHigh]),
        modelCatalog: { contextLength: () => Fixture.ContextLength },
      });

      await engine.runTurn({ campaignId: campaign.id, text: Fixture.RegressQuietEat });
      const narratorWithoutFactsSystem = calls[Fixture.One].payload.messages[Fixture.Zero].content;
      const brainWithoutFactsSystem = calls[Fixture.Two].payload.messages[Fixture.Zero].content;
      assert.equal(narratorWithoutFactsSystem.includes(Fixture.BindingRuleLine), false);
      assert.equal(brainWithoutFactsSystem.includes(Fixture.BindingRuleLine), false);

      await engine.runTurn({ campaignId: campaign.id, text: Fixture.RegressLaugh });
      const narratorWithFactsSystem = calls[Fixture.One + Fixture.Three].payload.messages[Fixture.Zero].content;
      const brainWithFactsSystem = calls[Fixture.Two + Fixture.Three].payload.messages[Fixture.Zero].content;
      assert.equal(narratorWithFactsSystem.includes(Fixture.BindingRuleLine), true);
      assert.equal(narratorWithFactsSystem.includes(Fixture.FactTextLit), true);
      assert.equal(brainWithFactsSystem.includes(Fixture.BindingRuleLine), true);
      assert.equal(brainWithFactsSystem.includes(Fixture.FactTextLit), true);
    } finally {
      store.close();
    }
  });

  it('validates StorySlice scene Stage 3 fields and Narrator/CharacterBrain hasSceneFacts flag', () => {
    const emptyState = { subjects: [], facts: [], threads: [], scenes: [] };
    const viewer = { omniscient: true, subjectId: null };
    const budget = {
      limitTokens: Fixture.ContextLength,
      estimate: (text) => text.length,
      fits: (usedTokens, text) => usedTokens + text.length <= Fixture.ContextLength,
    };

    const slice = StorySlice.build({
      state: emptyState,
      viewer,
      scene: {
        location: Fixture.LocationTavern,
        day: Fixture.One,
        dayOfWeek: Fixture.DayMonday,
        timeLabel: TimeOfDay.label(TimeOfDay.Morning),
        sceneType: SceneType.Public,
        busyLevel: BusyLevel.Busy,
        setting: SceneSetting.Indoors,
        facts: [{ key: Fixture.FactKeyFire, text: Fixture.FactTextLit }],
        situation: Fixture.DirectorSituation,
      },
      budget,
    });
    assert.equal(slice.text.includes(Fixture.DayMonday), true);
    assert.equal(slice.text.includes(BusyLevel.label(BusyLevel.Busy)), true);
    assert.equal(slice.text.includes(SceneSetting.label(SceneSetting.Indoors)), true);
    assert.equal(slice.text.includes(Fixture.FactTextLit), true);

    assert.throws(
      () => StorySlice.build({
        state: emptyState,
        viewer,
        scene: {
          location: Fixture.LocationTavern,
          day: Fixture.One,
          timeLabel: TimeOfDay.label(TimeOfDay.Morning),
          sceneType: SceneType.Public,
          busyLevel: Fixture.InvalidEnumValue,
          situation: Fixture.DirectorSituation,
        },
        budget,
      }),
      RangeError,
    );
    assert.throws(
      () => Narrator.buildMessages({ campaign: {}, hasSceneFacts: Fixture.NonStringArg }),
      TypeError,
    );
    assert.throws(
      () => CharacterBrain.buildMessages({
        campaign: {},
        character: { name: Fixture.CastName },
        card: {},
        direction: { reacting: Fixture.PlayerName, beatGoal: Fixture.DirectorDirective },
        hasSceneFacts: Fixture.NonStringArg,
      }),
      TypeError,
    );

    const tightBudget = {
      limitTokens: Fixture.OneTwenty,
      estimate: (text) => text.length,
      fits: (usedTokens, text) => usedTokens + text.length <= Fixture.OneTwenty,
    };
    const tightSlice = StorySlice.build({
      state: emptyState,
      viewer,
      scene: {
        location: Fixture.LocationTavern,
        day: Fixture.One,
        timeLabel: TimeOfDay.label(TimeOfDay.Morning),
        sceneType: SceneType.Public,
        facts: [{ key: Fixture.LongFactKey, text: Fixture.LongFactFillChar.repeat(Fixture.Eighty) }],
        situation: Fixture.TightSituation,
      },
      budget: tightBudget,
    });
    assert.equal(tightSlice.text.includes(Fixture.TightSituationLine), true);
    assert.equal(tightSlice.text.includes(StorySlice.Settings.SceneFactsHeading), false);
  });

  it('clears stale activeWalkOns when PlayerSceneHeader changes location and Director emits scene changed="no"', async () => {
    const { store, campaign } = createWorld({
      campaignType: CampaignType.Ensemble,
      sceneState: {
        sceneNumber: Fixture.One,
        day: Fixture.One,
        timeLabel: TimeOfDay.label(TimeOfDay.Morning),
        slotMinutes: Fixture.Zero,
        dayOfWeek: Fixture.DayMonday,
        location: Fixture.LocationTavern,
        sceneType: SceneType.Public,
        busyLevel: BusyLevel.Busy,
        setting: SceneSetting.Indoors,
        facts: [],
        presentIds: [],
        remoteIds: [],
        offscreenNotes: {},
        activeWalkOns: [Fixture.WalkOnBarkeep],
        style: SceneStyle.None,
        pinnedStyle: null,
      },
    });
    try {
      const directorNoSceneChange = joinLines([
        `<scene changed="no">${Fixture.LocationMarket} | day 1 | Morning | public</scene>`,
        `<duration>${TurnDuration.Moment}</duration>`,
        `<situation>${Fixture.DirectorSituation}</situation>`,
        '<input>player</input>',
        '<encounter accepted="no"></encounter>',
        `<pacing>${Director.Settings.Pacing.NarratorOnly}</pacing>`,
        `<narrator>${Fixture.DirectorDirective}</narrator>`,
      ]);
      const { client } = createScriptedClient([
        { text: directorNoSceneChange },
        { text: Fixture.NarrationReply },
      ]);
      const engine = new TurnEngine({
        store,
        client,
        scribeService: new ScribeService({ store }),
        random: scriptedRandom([Fixture.DrawHigh]),
        modelCatalog: { contextLength: () => Fixture.ContextLength },
      });

      const turn = await engine.runTurn({
        campaignId: campaign.id,
        text: Fixture.HeaderMarketSquare,
      });
      assert.equal(turn.sceneState.sceneNumber, Fixture.Two);
      assert.equal(turn.sceneState.location, Fixture.LocationMarket);
      assert.deepEqual(turn.sceneState.activeWalkOns, []);
    } finally {
      store.close();
    }
  });

  it('includes sceneAnchor inside [Stage note] on steady and wall-clock header turns and validates sceneAnchor', async () => {
    assert.throws(
      () => Narrator.buildMessages({ campaign: {}, sceneAnchor: Fixture.NonStringArg }),
      TypeError,
    );
    assert.throws(
      () => CharacterBrain.buildMessages({
        campaign: {},
        character: { name: Fixture.CastName },
        card: {},
        direction: { reacting: Fixture.PlayerName, beatGoal: Fixture.DirectorDirective },
        sceneAnchor: Fixture.NonStringArg,
      }),
      TypeError,
    );

    const emptyNarrator = Narrator.buildMessages({ campaign: {}, sceneAnchor: Fixture.EmptyText });
    const withAnchorNarrator = Narrator.buildMessages({ campaign: {}, sceneAnchor: Fixture.CustomAnchor });
    assert.equal(emptyNarrator[Fixture.One].content.includes(Fixture.AnchorPrefix), false);
    assert.equal(
      withAnchorNarrator[Fixture.One].content.includes(`${Fixture.StageNoteOpen}${Fixture.LineSeparator}${Fixture.CustomAnchor}`),
      true,
    );

    const emptyBrain = CharacterBrain.buildMessages({
      campaign: {},
      character: { name: Fixture.CastName },
      card: {},
      direction: { reacting: Fixture.PlayerName, beatGoal: Fixture.DirectorDirective },
      sceneAnchor: Fixture.EmptyText,
    });
    const withAnchorBrain = CharacterBrain.buildMessages({
      campaign: {},
      character: { name: Fixture.CastName },
      card: {},
      direction: { reacting: Fixture.PlayerName, beatGoal: Fixture.DirectorDirective },
      sceneAnchor: Fixture.CustomAnchor,
    });
    assert.equal(emptyBrain[Fixture.One].content.includes(Fixture.AnchorPrefix), false);
    assert.equal(
      withAnchorBrain[Fixture.One].content.includes(`${Fixture.StageNoteOpen}${Fixture.LineSeparator}${Fixture.CustomAnchor}`),
      true,
    );

    const soloWorld = createWorld({ campaignType: CampaignType.Solo });
    const ensembleWorld = createWorld({ campaignType: CampaignType.Ensemble });
    try {
      const soloSteadyDirector = joinLines([
        `<scene changed="no">${Fixture.LocationTavern} | day 1 | Morning | public</scene>`,
        `<duration>${TurnDuration.Moment}</duration>`,
        `<situation>${Fixture.DirectorSituation}</situation>`,
        '<input>player</input>',
        '<encounter accepted="no"></encounter>',
        `<pacing>${Director.Settings.Pacing.NarratorOnly}</pacing>`,
        `<narrator>${Fixture.DirectorDirective}</narrator>`,
      ]);
      const soloCombinedDirector = joinLines([
        `<scene changed="no">${Fixture.LocationInn} | day 2 (Tuesday) | Morning | public</scene>`,
        `<duration>${TurnDuration.Moment}</duration>`,
        `<situation>${Fixture.DirectorSituation}</situation>`,
        '<input>player</input>',
        '<encounter accepted="no"></encounter>',
        `<pacing>${Director.Settings.Pacing.NarratorOnly}</pacing>`,
        `<narrator>${Fixture.DirectorDirective}</narrator>`,
      ]);
      const { client: soloClient, calls: soloCalls } = createScriptedClient([
        { text: soloSteadyDirector },
        { text: Fixture.NarrationReply },
        { text: soloCombinedDirector },
        { text: Fixture.NarrationReply },
      ]);
      const soloEngine = new TurnEngine({
        store: soloWorld.store,
        client: soloClient,
        scribeService: new ScribeService({ store: soloWorld.store }),
        random: scriptedRandom([Fixture.DrawHigh, Fixture.DrawHigh]),
        modelCatalog: { contextLength: () => Fixture.ContextLength },
      });

      const soloTurnOne = await soloEngine.runTurn({
        campaignId: soloWorld.campaign.id,
        text: Fixture.RegressQuietEat,
      });
      assert.equal(soloTurnOne.sceneState.timeLabel, TimeOfDay.label(TimeOfDay.Morning));
      assert.equal(
        soloCalls[Fixture.One].payload.messages[Fixture.One].content.includes(Fixture.AnchorSteadySolo),
        true,
      );

      await soloEngine.runTurn({
        campaignId: soloWorld.campaign.id,
        text: Fixture.HeaderCombinedTuesdayInn,
      });
      const turnTwoMessages = soloCalls[Fixture.Three].payload.messages;
      assert.equal(
        turnTwoMessages[turnTwoMessages.length - Fixture.One].content.includes(Fixture.AnchorCombinedInn),
        true,
      );

      const ensembleSteadyDirector = joinLines([
        `<scene changed="no">${Fixture.LocationTavern} | day 1 | Morning | public</scene>`,
        `<duration>${TurnDuration.Moment}</duration>`,
        `<situation>${Fixture.DirectorSituation}</situation>`,
        '<input>player</input>',
        '<encounter accepted="no"></encounter>',
        `<pacing>${Director.Settings.Pacing.FocusedOne}</pacing>`,
        `<narrator>${Fixture.DirectorDirective}</narrator>`,
        `<direction to="${Fixture.CastSlug}" reacting="player">${Fixture.DirectorDirective}</direction>`,
      ]);
      const brainReply = `<thoughts>${Fixture.CharacterThoughts}</thoughts><reply>${Fixture.CharacterReply}</reply><next>${Fixture.CharacterNext}</next>`;
      const { client: ensembleClient, calls: ensembleCalls } = createScriptedClient([
        { text: ensembleSteadyDirector },
        { text: Fixture.NarrationReply },
        { text: brainReply },
      ]);
      const ensembleEngine = new TurnEngine({
        store: ensembleWorld.store,
        client: ensembleClient,
        scribeService: new ScribeService({ store: ensembleWorld.store }),
        random: scriptedRandom([Fixture.DrawHigh]),
        modelCatalog: { contextLength: () => Fixture.ContextLength },
      });

      await ensembleEngine.runTurn({
        campaignId: ensembleWorld.campaign.id,
        text: Fixture.RegressQuietEat,
      });
      assert.equal(
        ensembleCalls[Fixture.One].payload.messages[Fixture.One].content.includes(Fixture.AnchorSteadyEnsemble),
        true,
      );
      assert.equal(
        ensembleCalls[Fixture.Two].payload.messages[Fixture.One].content.includes(Fixture.AnchorSteadyEnsemble),
        true,
      );
    } finally {
      soloWorld.store.close();
      ensembleWorld.store.close();
    }
  });

  it('advances clock from <scene> without <time> on valid player cues while blocking drift, sunrise-red, and keeping Afternoon dialogue', async () => {
    const dawnState = buildBaseState({
      timeLabel: TimeOfDay.label(TimeOfDay.Dawn),
      location: Fixture.LocationEstate,
      sceneType: SceneType.Private,
      presentIds: [],
      remoteIds: [],
      offscreenNotes: {},
      activeWalkOns: [],
    });
    const afternoonState = buildBaseState({
      timeLabel: TimeOfDay.label(TimeOfDay.Afternoon),
      location: Fixture.LocationEstate,
      sceneType: SceneType.Private,
      presentIds: [],
      remoteIds: [],
      offscreenNotes: {},
      activeWalkOns: [],
    });

    const soloDawnWorld = createWorld({
      campaignType: CampaignType.Solo,
      sceneState: dawnState,
    });
    const soloAfternoonWorld = createWorld({
      campaignType: CampaignType.Solo,
      sceneState: afternoonState,
    });
    try {
      const directorGreyhollowMorning = joinLines([
        `<scene changed="yes">${Fixture.LocationGreyhollow} | day 1 | Morning | public</scene>`,
        `<duration>${TurnDuration.Short}</duration>`,
        `<situation>${Fixture.DirectorSituation}</situation>`,
        '<input>player</input>',
        '<encounter accepted="no"></encounter>',
        `<pacing>${Director.Settings.Pacing.NarratorOnly}</pacing>`,
        `<narrator>${Fixture.DirectorDirective}</narrator>`,
      ]);
      const directorEstateMorningNoTime = joinLines([
        `<scene changed="no">${Fixture.LocationEstate} | day 1 | Morning | private</scene>`,
        `<duration>${TurnDuration.Moment}</duration>`,
        `<situation>${Fixture.DirectorSituation}</situation>`,
        '<input>player</input>',
        '<encounter accepted="no"></encounter>',
        `<pacing>${Director.Settings.Pacing.NarratorOnly}</pacing>`,
        `<narrator>${Fixture.DirectorDirective}</narrator>`,
      ]);
      const directorEstateDawnSteady = joinLines([
        `<scene changed="no">${Fixture.LocationEstate} | day 1 | Dawn | private</scene>`,
        `<duration>${TurnDuration.Moment}</duration>`,
        `<situation>${Fixture.DirectorSituation}</situation>`,
        '<input>player</input>',
        '<encounter accepted="no"></encounter>',
        `<pacing>${Director.Settings.Pacing.NarratorOnly}</pacing>`,
        `<narrator>${Fixture.DirectorDirective}</narrator>`,
      ]);
      const { client: dawnClient } = createScriptedClient([
        { text: directorGreyhollowMorning },
        { text: Fixture.NarrationReply },
        { text: directorEstateMorningNoTime },
        { text: directorEstateDawnSteady },
        { text: Fixture.NarrationReply },
      ]);
      const dawnEngine = new TurnEngine({
        store: soloDawnWorld.store,
        client: dawnClient,
        scribeService: new ScribeService({ store: soloDawnWorld.store }),
        random: scriptedRandom([Fixture.DrawHigh, Fixture.DrawHigh]),
        modelCatalog: { contextLength: () => Fixture.ContextLength },
      });

      const playtestTurn = await dawnEngine.runTurn({
        campaignId: soloDawnWorld.campaign.id,
        text: Fixture.PlaytestReproText,
      });
      assert.equal(playtestTurn.plan.clockReport, null);
      assert.deepEqual(playtestTurn.plan.sceneClock, {
        day: Fixture.One,
        timeOfDay: TimeOfDay.Morning,
      });
      assert.equal(playtestTurn.sceneState.timeLabel, TimeOfDay.label(TimeOfDay.Morning));
      assert.equal(playtestTurn.sceneState.location, Fixture.LocationGreyhollow);

      soloDawnWorld.store.updateCampaign(soloDawnWorld.campaign.id, { sceneState: dawnState });
      const antiDriftTurn = await dawnEngine.runTurn({
        campaignId: soloDawnWorld.campaign.id,
        text: Fixture.RegressQuietEat,
      });
      assert.equal(antiDriftTurn.sceneState.timeLabel, TimeOfDay.label(TimeOfDay.Dawn));
      assert.equal(
        antiDriftTurn.plan.gateRejections.some(
          (entry) => entry.reason === SceneGate.Settings.RejectionReason.MissingPlayerTimeCue,
        ),
        true,
      );

      const directorAfternoonSteady = joinLines([
        `<scene changed="no">${Fixture.LocationEstate} | day 1 | Afternoon | private</scene>`,
        `<duration>${TurnDuration.Moment}</duration>`,
        `<situation>${Fixture.DirectorSituation}</situation>`,
        '<input>player</input>',
        '<encounter accepted="no"></encounter>',
        `<pacing>${Director.Settings.Pacing.NarratorOnly}</pacing>`,
        `<narrator>${Fixture.DirectorDirective}</narrator>`,
      ]);
      const { client: afternoonClient } = createScriptedClient([
        { text: directorAfternoonSteady },
        { text: Fixture.NarrationReply },
      ]);
      const afternoonEngine = new TurnEngine({
        store: soloAfternoonWorld.store,
        client: afternoonClient,
        scribeService: new ScribeService({ store: soloAfternoonWorld.store }),
        random: scriptedRandom([Fixture.DrawHigh]),
        modelCatalog: { contextLength: () => Fixture.ContextLength },
      });

      const dialogueTurn = await afternoonEngine.runTurn({
        campaignId: soloAfternoonWorld.campaign.id,
        text: Fixture.DialoguePhotoMorningText,
      });
      assert.equal(dialogueTurn.plan.sceneClock, null);
      assert.equal(dialogueTurn.sceneState.timeLabel, TimeOfDay.label(TimeOfDay.Afternoon));

      const sceneMorningPlan = buildGatePlan({
        sceneChanged: true,
        location: Fixture.LocationGreyhollow,
        sceneClock: Object.freeze({ day: Fixture.One, timeOfDay: TimeOfDay.Morning }),
        duration: TurnDuration.Short,
      });
      const travelPass = SceneGate.evaluate({
        preState: dawnState,
        effectivePreState: dawnState,
        playerText: Fixture.ParticipleTravelText,
        mode: TurnMode.Normal,
        playerHeader: null,
        headerSceneChanged: false,
        encounterArrived: false,
        autoAdvanceClock: true,
        plan: sceneMorningPlan,
      });
      assert.equal(travelPass.clockMoved, true);
      assert.equal(travelPass.nextClock.timeOfDay, TimeOfDay.Morning);
      assert.equal(travelPass.rejectedChanges.length, Fixture.Zero);

      const sunriseRedBlocked = SceneGate.evaluate({
        preState: dawnState,
        effectivePreState: dawnState,
        playerText: Fixture.RegressSunriseRedCloak,
        mode: TurnMode.Normal,
        playerHeader: null,
        headerSceneChanged: false,
        encounterArrived: false,
        autoAdvanceClock: true,
        plan: sceneMorningPlan,
      });
      assert.equal(sunriseRedBlocked.clockMoved, false);
      assert.equal(sunriseRedBlocked.nextClock.timeOfDay, TimeOfDay.Dawn);
      assert.equal(
        sunriseRedBlocked.rejectedChanges[Fixture.Zero].reason,
        SceneGate.Settings.RejectionReason.MissingPlayerTimeCue,
      );
    } finally {
      soloDawnWorld.store.close();
      soloAfternoonWorld.store.close();
    }
  });

  it('splits ExplicitTimeCuePattern vs TravelCuePattern, parses comma weekday, infers <time> on steady <scene>, and keeps Inspector time over stale header on regenerate', async () => {
    const dawnState = buildBaseState({
      timeLabel: TimeOfDay.label(TimeOfDay.Dawn),
      location: Fixture.LocationEstate,
      sceneType: SceneType.Private,
      presentIds: [],
      remoteIds: [],
      offscreenNotes: {},
      activeWalkOns: [],
    });

    const tableNextCupBlocked = SceneGate.evaluate({
      preState: dawnState,
      effectivePreState: dawnState,
      playerText: Fixture.RegressWalkTableNextCup,
      mode: TurnMode.Normal,
      playerHeader: null,
      headerSceneChanged: false,
      encounterArrived: false,
      autoAdvanceClock: true,
      plan: buildGatePlan({
        sceneChanged: false,
        clockReport: {
          day: Fixture.Three,
          timeOfDay: TimeOfDay.Midnight,
          cause: TimeCause.Player,
          reason: Fixture.RegressWalkTableNextCup,
        },
      }),
    });
    assert.equal(tableNextCupBlocked.clockMoved, false);
    assert.equal(tableNextCupBlocked.nextClock.day, Fixture.One);
    assert.equal(tableNextCupBlocked.nextClock.timeOfDay, TimeOfDay.Dawn);
    assert.equal(
      tableNextCupBlocked.rejectedChanges[Fixture.Zero].reason,
      SceneGate.Settings.RejectionReason.MissingPlayerTimeCue,
    );

    const greetingBlocked = SceneGate.evaluate({
      preState: dawnState,
      effectivePreState: dawnState,
      playerText: Fixture.RegressGoodMorningGreeting,
      mode: TurnMode.Normal,
      playerHeader: null,
      headerSceneChanged: false,
      encounterArrived: false,
      autoAdvanceClock: true,
      plan: buildGatePlan({
        sceneChanged: false,
        sceneClock: Object.freeze({ day: Fixture.One, timeOfDay: TimeOfDay.Morning }),
      }),
    });
    assert.equal(greetingBlocked.clockMoved, false);
    assert.equal(greetingBlocked.nextClock.timeOfDay, TimeOfDay.Dawn);
    assert.equal(
      greetingBlocked.rejectedChanges[Fixture.Zero].reason,
      SceneGate.Settings.RejectionReason.MissingPlayerTimeCue,
    );

    const travelCapped = SceneGate.evaluate({
      preState: dawnState,
      effectivePreState: dawnState,
      playerText: Fixture.TravelWalkHarbor,
      mode: TurnMode.Normal,
      playerHeader: null,
      headerSceneChanged: false,
      encounterArrived: false,
      autoAdvanceClock: true,
      plan: buildGatePlan({
        sceneChanged: true,
        location: Fixture.LocationHarbor,
        sceneClock: Object.freeze({ day: Fixture.One, timeOfDay: TimeOfDay.Night }),
      }),
    });
    assert.equal(travelCapped.clockMoved, true);
    assert.equal(travelCapped.nextClock.timeOfDay, TimeOfDay.Morning);
    assert.equal(
      travelCapped.rejectedChanges[Fixture.Zero].reason,
      SceneGate.Settings.RejectionReason.StoryStepCapped,
    );

    for (const explicitPhrase of [
      Fixture.CueAfterLunchMarket,
      Fixture.CueAfterDinnerOutside,
      Fixture.CueTwoDaysLater,
      Fixture.CueAfterDarkSlipOut,
      Fixture.CueSleptUntilSunrise,
    ]) {
      const accepted = SceneGate.evaluate({
        preState: dawnState,
        effectivePreState: dawnState,
        playerText: explicitPhrase,
        mode: TurnMode.Normal,
        playerHeader: null,
        headerSceneChanged: false,
        encounterArrived: false,
        autoAdvanceClock: true,
        plan: buildGatePlan({
          sceneChanged: false,
          sceneClock: Object.freeze({ day: Fixture.Two, timeOfDay: TimeOfDay.Morning }),
        }),
      });
      assert.equal(accepted.clockMoved, true);
      assert.equal(accepted.nextClock.day, Fixture.Two);
      assert.equal(accepted.nextClock.timeOfDay, TimeOfDay.Morning);
      assert.equal(accepted.rejectedChanges.length, Fixture.Zero);
    }

    const soloWorld = createWorld({
      campaignType: CampaignType.Solo,
      sceneState: dawnState,
    });
    try {
      const directorCommaDay = joinLines([
        `<scene changed="no">${Fixture.LocationEstate} | Day 2, Tuesday | Morning | private</scene>`,
        `<duration>${TurnDuration.Short}</duration>`,
        `<time cause="player">${Fixture.CueTwoDaysLater}</time>`,
        `<situation>${Fixture.DirectorSituation}</situation>`,
        '<input>player</input>',
        '<encounter accepted="no"></encounter>',
        `<pacing>${Director.Settings.Pacing.NarratorOnly}</pacing>`,
        `<narrator>${Fixture.DirectorDirective}</narrator>`,
      ]);
      const directorTimeInferOnSteadyScene = joinLines([
        `<scene changed="yes">${Fixture.LocationGreyhollow} | day 1 | Dawn | public</scene>`,
        `<duration>${TurnDuration.Short}</duration>`,
        `<time cause="player">${Fixture.TimeTagLaterThatMorning}</time>`,
        `<situation>${Fixture.DirectorSituation}</situation>`,
        '<input>player</input>',
        '<encounter accepted="no"></encounter>',
        `<pacing>${Director.Settings.Pacing.NarratorOnly}</pacing>`,
        `<narrator>${Fixture.DirectorDirective}</narrator>`,
      ]);
      const directorHeaderTurn = joinLines([
        `<scene changed="yes">${Fixture.LocationGreyhollow} | day 2 | Morning | public</scene>`,
        `<duration>${TurnDuration.Moment}</duration>`,
        `<situation>${Fixture.DirectorSituation}</situation>`,
        '<input>player</input>',
        '<encounter accepted="no"></encounter>',
        `<pacing>${Director.Settings.Pacing.NarratorOnly}</pacing>`,
        `<narrator>${Fixture.DirectorDirective}</narrator>`,
      ]);
      const directorRegenKeepEvening = joinLines([
        `<scene changed="no">${Fixture.LocationGreyhollow} | day 2 | Evening | public</scene>`,
        `<duration>${TurnDuration.Moment}</duration>`,
        `<situation>${Fixture.DirectorSituation}</situation>`,
        '<input>player</input>',
        '<encounter accepted="no"></encounter>',
        `<pacing>${Director.Settings.Pacing.NarratorOnly}</pacing>`,
        `<narrator>${Fixture.DirectorDirective}</narrator>`,
      ]);
      const { client } = createScriptedClient([
        { text: directorCommaDay },
        { text: directorTimeInferOnSteadyScene },
        { text: Fixture.NarrationReply },
        { text: directorHeaderTurn },
        { text: Fixture.NarrationReply },
        { text: directorRegenKeepEvening },
        { text: Fixture.NarrationReply },
      ]);

      const commaDayPlan = await Director.planTurn({
        campaign: soloWorld.campaign,
        characters: [soloWorld.player],
        preState: dawnState,
        turnInput: Fixture.CueTwoDaysLater,
        mode: TurnMode.Normal,
        encounterRoll: {
          triggered: false,
          forced: false,
          plausibilityRequired: false,
          targetKind: null,
          stance: null,
          slots: [],
          groupCount: Fixture.Zero,
          additionalCount: Fixture.Zero,
        },
        model: Fixture.DirectorModels.director,
        client,
      });
      assert.deepEqual(commaDayPlan.plan.clockReport, {
        day: Fixture.Two,
        timeOfDay: TimeOfDay.Morning,
        cause: TimeCause.Player,
        reason: Fixture.CueTwoDaysLater,
      });

      const engine = new TurnEngine({
        store: soloWorld.store,
        client,
        scribeService: new ScribeService({ store: soloWorld.store }),
        random: scriptedRandom([Fixture.DrawHigh, Fixture.DrawHigh, Fixture.DrawHigh]),
        modelCatalog: { contextLength: () => Fixture.ContextLength },
      });

      const inferredTurn = await engine.runTurn({
        campaignId: soloWorld.campaign.id,
        text: Fixture.PlaytestReproText,
      });
      assert.deepEqual(inferredTurn.plan.clockReport, {
        day: Fixture.One,
        timeOfDay: TimeOfDay.Morning,
        cause: TimeCause.Player,
        reason: Fixture.TimeTagLaterThatMorning,
      });
      assert.equal(inferredTurn.sceneState.timeLabel, TimeOfDay.label(TimeOfDay.Morning));

      const headerTurn = await engine.runTurn({
        campaignId: soloWorld.campaign.id,
        text: Fixture.HeaderMorningTuesdayGreyhollow,
      });
      assert.equal(headerTurn.sceneState.timeLabel, TimeOfDay.label(TimeOfDay.Morning));

      soloWorld.store.updateCampaign(soloWorld.campaign.id, {
        sceneState: {
          day: headerTurn.sceneState.day,
          timeLabel: TimeOfDay.label(TimeOfDay.Evening),
          dayOfWeek: headerTurn.sceneState.dayOfWeek,
          location: headerTurn.sceneState.location,
        },
      });
      const regenAfterInspector = await engine.regenerateLastTurn({
        campaignId: soloWorld.campaign.id,
      });
      assert.equal(regenAfterInspector.sceneState.timeLabel, TimeOfDay.label(TimeOfDay.Evening));
    } finally {
      soloWorld.store.close();
    }
  });

  it('gates <place> strictly on scene/location change, blocks clock/arrival/fact changes, handles invalid/none, and rejects unknown/symbol SceneGate options', () => {
    const placeSuite = Object.freeze({
      PlaceOffice: 'Office',
      PlaceCity: 'City',
      PlaceTavern: 'Tavern / Inn',
      SymbolDescription: 'badSceneGateOption',
      TimeJumpCue: 'Two hours later we finish the ledger.',
      FactKeyDoor: 'door',
      FactTextDoor: 'The glass door stands propped open with a wedge.',
      PlayerFactCue: 'I prop the glass door open with a wedge.',
      LocationNextOffice: 'South Annex',
      Zero: 0,
    });
    const baseState = buildBaseState({
      timeLabel: TimeOfDay.label(TimeOfDay.Morning),
      location: Fixture.LocationEstate,
      sceneType: SceneType.Private,
      busyLevel: BusyLevel.Sparse,
      setting: SceneSetting.Indoors,
      placeType: placeSuite.PlaceOffice,
      presentIds: [],
      remoteIds: [],
      offscreenNotes: {},
      activeWalkOns: [],
    });

    const symbolKey = Symbol(placeSuite.SymbolDescription);
    assert.throws(
      () => SceneGate.evaluate({
        preState: baseState,
        effectivePreState: baseState,
        playerText: Fixture.PlaytestReproText,
        mode: TurnMode.Normal,
        playerHeader: null,
        headerSceneChanged: false,
        encounterArrived: false,
        autoAdvanceClock: false,
        plan: buildGatePlan({}),
        extraOption: true,
      }),
      TypeError,
    );
    assert.throws(
      () => SceneGate.evaluate({
        preState: baseState,
        effectivePreState: baseState,
        playerText: Fixture.PlaytestReproText,
        mode: TurnMode.Normal,
        playerHeader: null,
        headerSceneChanged: false,
        encounterArrived: false,
        autoAdvanceClock: false,
        plan: buildGatePlan({}),
        [symbolKey]: true,
      }),
      TypeError,
    );

    const openMoveAccepted = SceneGate.evaluate({
      preState: baseState,
      effectivePreState: baseState,
      playerText: Fixture.TravelWalkHarbor,
      mode: TurnMode.Normal,
      playerHeader: null,
      headerSceneChanged: false,
      encounterArrived: false,
      autoAdvanceClock: false,
      plan: buildGatePlan({
        sceneChanged: true,
        location: placeSuite.LocationNextOffice,
        placeType: placeSuite.PlaceCity,
      }),
    });
    assert.equal(openMoveAccepted.nextPlaceType, placeSuite.PlaceCity);
    assert.equal(openMoveAccepted.rejectedChanges.length, placeSuite.Zero);

    const locationOnlyMoveAccepted = SceneGate.evaluate({
      preState: baseState,
      effectivePreState: baseState,
      playerText: Fixture.TravelWalkHarbor,
      mode: TurnMode.Normal,
      playerHeader: null,
      headerSceneChanged: false,
      encounterArrived: false,
      autoAdvanceClock: false,
      plan: buildGatePlan({
        sceneChanged: false,
        location: placeSuite.LocationNextOffice,
        placeType: placeSuite.PlaceTavern,
      }),
    });
    assert.equal(locationOnlyMoveAccepted.nextPlaceType, placeSuite.PlaceTavern);
    assert.equal(locationOnlyMoveAccepted.rejectedChanges.length, placeSuite.Zero);

    const clockArrivalFactBlocked = SceneGate.evaluate({
      preState: baseState,
      effectivePreState: baseState,
      playerText: `${placeSuite.TimeJumpCue} ${placeSuite.PlayerFactCue}`,
      mode: TurnMode.Normal,
      playerHeader: null,
      headerSceneChanged: false,
      encounterArrived: true,
      autoAdvanceClock: false,
      plan: buildGatePlan({
        sceneChanged: false,
        location: Fixture.LocationEstate,
        sceneClock: Object.freeze({ day: Fixture.One, timeOfDay: TimeOfDay.Noon }),
        factOps: [Object.freeze({ key: placeSuite.FactKeyDoor, text: placeSuite.FactTextDoor, carry: false })],
        placeType: placeSuite.PlaceCity,
      }),
    });
    assert.equal(clockArrivalFactBlocked.clockMoved, true);
    assert.equal(clockArrivalFactBlocked.factPassedGate, true);
    assert.equal(clockArrivalFactBlocked.nextPlaceType, placeSuite.PlaceOffice);
    assert.deepEqual(clockArrivalFactBlocked.rejectedChanges, [
      {
        kind: SceneGate.Settings.RejectionKind.Place,
        reason: SceneGate.Settings.RejectionReason.EnvironmentChangeBlocked,
      },
    ]);

    const invalidPlaceRejected = SceneGate.evaluate({
      preState: baseState,
      effectivePreState: baseState,
      playerText: Fixture.PlaytestReproText,
      mode: TurnMode.Normal,
      playerHeader: null,
      headerSceneChanged: false,
      encounterArrived: false,
      autoAdvanceClock: false,
      plan: buildGatePlan({
        sceneChanged: false,
        location: Fixture.LocationEstate,
        placeType: null,
        placeTypeInvalid: true,
      }),
    });
    assert.equal(invalidPlaceRejected.nextPlaceType, placeSuite.PlaceOffice);
    assert.deepEqual(invalidPlaceRejected.rejectedChanges, [
      {
        kind: SceneGate.Settings.RejectionKind.Place,
        reason: SceneGate.Settings.RejectionReason.InvalidPlaceType,
      },
    ]);

    const explicitNoneBlockedMidScene = SceneGate.evaluate({
      preState: baseState,
      effectivePreState: baseState,
      playerText: Fixture.PlaytestReproText,
      mode: TurnMode.Normal,
      playerHeader: null,
      headerSceneChanged: false,
      encounterArrived: false,
      autoAdvanceClock: false,
      plan: buildGatePlan({
        sceneChanged: false,
        location: Fixture.LocationEstate,
        placeType: null,
        placeTypeExplicitNone: true,
      }),
    });
    assert.equal(explicitNoneBlockedMidScene.nextPlaceType, placeSuite.PlaceOffice);
    assert.deepEqual(explicitNoneBlockedMidScene.rejectedChanges, [
      {
        kind: SceneGate.Settings.RejectionKind.Place,
        reason: SceneGate.Settings.RejectionReason.EnvironmentChangeBlocked,
      },
    ]);

    const explicitNoneAcceptedOnMove = SceneGate.evaluate({
      preState: baseState,
      effectivePreState: baseState,
      playerText: Fixture.TravelWalkHarbor,
      mode: TurnMode.Normal,
      playerHeader: null,
      headerSceneChanged: false,
      encounterArrived: false,
      autoAdvanceClock: false,
      plan: buildGatePlan({
        sceneChanged: true,
        location: placeSuite.LocationNextOffice,
        placeType: null,
        placeTypeExplicitNone: true,
      }),
    });
    assert.equal(explicitNoneAcceptedOnMove.nextPlaceType, null);
    assert.equal(explicitNoneAcceptedOnMove.rejectedChanges.length, placeSuite.Zero);
  });
});
