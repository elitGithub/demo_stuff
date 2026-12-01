import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { CampaignTypeProfile } from '../src/engine/CampaignTypeProfile.mjs';
import { EncounterNpcRoster } from '../src/engine/EncounterNpcRoster.mjs';
import { EncounterRoller } from '../src/engine/EncounterRoller.mjs';
import { GlossaryMatcher } from '../src/engine/GlossaryMatcher.mjs';
import { HistoryWindow } from '../src/engine/HistoryWindow.mjs';
import { RequestBudget } from '../src/engine/RequestBudget.mjs';
import { EncounterConfig } from '../src/store/EncounterConfig.mjs';
import { CampaignType } from '../src/store/enums/CampaignType.mjs';
import { SceneType } from '../src/store/enums/SceneType.mjs';
import { TurnMode } from '../src/store/enums/TurnMode.mjs';

const Fixture = Object.freeze({
  EmptyText: '',
  BlankSpaces: '   ',
  LineSeparator: '\n',
  DoubleHyphen: '--',
  EnsembleSlots: Object.freeze(['director', 'composer', 'main', 'recurring', 'scribe']),
  SoloSlots: Object.freeze(['director', 'composer']),
  InvalidCampaignTypes: Object.freeze(['unknown', '__proto__', 'toString', null, undefined, 42]),
  InvalidEnumValue: 'invalid',
  InvalidWeightLabel: 'Bad',
  InvalidFunctionValue: 'not-a-fn',
  InvalidBooleanFlag: 'yes',
  StrangerKind: 'stranger',
  StanceEnemy: 'enemy',
  StanceFriendly: 'friendly',
  StanceChatter: 'chatter',
  FemaleLabel: 'Female',
  MaleLabel: 'Male',
  ElfLabel: 'Elf',
  OrcLabel: 'Orc',
  HumanLabel: 'Human',
  AdultLabel: 'Adult',
  ElderLabel: 'Elder',
  EarlyTwentiesLabel: 'Early 20s',
  WeightedGenders: Object.freeze([
    Object.freeze({ label: 'Female', weight: 90 }),
    Object.freeze({ label: 'Male', weight: 10 }),
  ]),
  SoloEncounterConfig: Object.freeze({
    species: Object.freeze([
      Object.freeze({ label: 'Elf', weight: 70 }),
      Object.freeze({ label: 'Orc', weight: 30 }),
    ]),
    genders: Object.freeze([
      Object.freeze({ label: 'Female', weight: 90 }),
      Object.freeze({ label: 'Male', weight: 10 }),
    ]),
    ageBrackets: Object.freeze([
      Object.freeze({ label: 'Adult', weight: 60 }),
      Object.freeze({ label: 'Elder', weight: 40 }),
    ]),
    stances: Object.freeze([
      Object.freeze({ label: 'friendly', weight: 80 }),
      Object.freeze({ label: 'enemy', weight: 20 }),
    ]),
    groupSizeMin: 1,
    groupSizeMax: 3,
    regionNotes: 'Border bridge.',
  }),
  EmptyTraitConfig: Object.freeze({
    species: Object.freeze([]),
    genders: Object.freeze([]),
    ageBrackets: Object.freeze([]),
    stances: Object.freeze([]),
    groupSizeMin: 2,
    groupSizeMax: 2,
    regionNotes: '',
  }),
  TimestampEarly: '2026-12-01T10:00:00.000Z',
  TimestampLater: '2026-12-01T11:00:00.000Z',
  TimestampThird: '2026-12-01T12:00:00.000Z',
  NpcIdOne: 'npc-id-1',
  NpcIdTwo: 'npc-id-2',
  NpcIdThree: 'npc-id-3',
  HandleOrcOne: 'orc-1',
  HandleElf: 'elf',
  HandleElfSecond: 'elf-2',
  HandleElfOne: 'elf-1',
  HandleElfOneSecond: 'elf-1-2',
  HandleGuard: 'guard',
  HandleGuardSecond: 'guard-2',
  HandleFallback: 'npc',
  RawOrcCaptainHandle: '  Orc Captain!!  ',
  ExpectedOrcCaptainHandle: 'orc-captain',
  RawHyphenHandle: '---A---B---',
  ExpectedHyphenHandle: 'a-b',
  RawRedGuardSeed: 'Red Guard',
  ExpectedRedGuardHandle: 'red-guard',
  RepeatCharA: 'a',
  RepeatCharB: 'b',
  CutoffTailZ: '-z',
  CutoffTailBc: '-bc',
  SuffixTwo: '-2',
  SuffixTen: '-10',
  NonAsciiSeed: '漢字',
  NameGrok: 'Grok',
  NameUgluk: 'Ugluk',
  NameLyra: 'Lyra',
  NameLyraLower: 'lyra',
  NameNewElf: 'New Elf',
  NameGuard: 'Guard',
  AppearanceGrok: 'Tall, scarred jaw, iron shoulder plate',
  AppearanceElf: 'Silver braid, green cloak, yew bow',
  AppearanceRedHood: 'Crimson hood, brass compass, weathered boots',
  AppearanceDirtyTag: 'Dark cloak\n<tag>scar',
  AppearanceCleanTag: 'Dark cloak tagscar',
  AppearanceLoneSurrogate: 'Silver cloak \ud800 scar',
  AppearanceWellFormedSurrogate: 'Silver cloak \ufffd scar',
  AppearanceHalberd: 'Halberd at rest',
  AppearanceLantern: 'Lantern in left hand',
  AppearanceHelm: 'Battered steel helm',
  AppearancePike: 'Iron pike',
  AppearanceIgnored: 'Ignored change',
  RoleMercenary: 'Mercenary',
  RoleScout: 'Scout',
  RoleCaptain: 'Captain',
  RoleGatekeeper: 'Gatekeeper',
  RoleSentry: 'Sentry',
  DemeanorHostile: 'Hostile',
  DemeanorWatchful: 'Watchful',
  DemeanorWary: 'Wary',
  StatusBridge: 'Blocking the bridge',
  StatusRetreated: 'Holding the ridge',
  StatusReturned: 'Back at the tollgate',
  StatusWall: 'Perched on the stone wall',
  StatusGate: 'At the gate',
  StatusDepartedIgnoredHandle: 'Should not update departed orc',
  StatusDepartedIgnoredName: 'Should not update departed orc by name',
  DepartedPrefix: 'dep-',
  TravelerPrefix: 'Traveler ',
  GlossaryIdAlwaysOne: 'gloss-always-1',
  GlossaryIdAlwaysTwo: 'gloss-always-2',
  GlossaryIdWatcher: 'gloss-watcher',
  GlossaryIdSecondAge: 'gloss-second-age',
  GlossaryIdUnmatchedOne: 'gloss-unmatched-1',
  GlossaryIdUnmatchedTwo: 'gloss-unmatched-2',
  GlossaryIdUnmatchedThree: 'gloss-unmatched-3',
  TermIronLaw: 'Iron Law',
  DefIronLaw: 'No blade may be drawn inside the market ring.',
  TermBloodOath: 'Blood Oath',
  DefBloodOath: 'An oath sealed in salt binds for a decade.',
  TermWatcher: 'The Watcher',
  DefWatcher: 'A lantern-bearing sentry who patrols the river wall.',
  TermSecondAge: 'Second Age',
  AliasAgeOfAsh: 'Age of Ash',
  DefSecondAge: 'The era after the western viaduct collapsed.',
  TermRedTide: 'Red Tide',
  DefRedTide: 'Seasonal algae bloom that poisons the bay.',
  TermGlassTower: 'Glass Tower',
  DefGlassTower: 'Signal spire on the northern cliff.',
  TermSaltRoad: 'Salt Road',
  DefSaltRoad: 'Trade highway linking the mine towns.',
  SampleWatcherPhrase: 'Saw the Watcher!',
  ExpectedWatcherTokens: Object.freeze(['saw', 'the', 'watcher']),
  PunctuationOnlyText: '   ---   ',
  HaystackWatcherHit: 'We saw the Watcher!',
  HaystackWatcherMiss: 'A lone watcher stood nearby.',
  HaystackSecondAgeHit: 'Relics of the Second Age.',
  HaystackSecondAgeMiss: 'The second time in an age.',
  HaystackAliasHit: 'Legends of the Age of Ash',
  HaystackCombined: 'We saw the Watcher near the ruins of the Age of Ash.',
  HaystackNoMatch: 'Nothing matches here.',
  IndexedTermsKey: 'indexedTerms',
  SpeakerPlayer: 'Player',
  SpeakerNarrator: 'Narrator',
  LocationNorthGate: 'North Gate',
  LocationForestRoad: 'Forest Road',
  TimeMorning: 'Morning',
  TimeDusk: 'Dusk',
  BeatStepArch: 'I step through the arch.',
  BeatFrostGate: 'Frost clings to the gate.',
  BeatCrossStream: 'I cross the stream.',
  BeatPinesLane: 'Pines crowd the lane.',
  BeatMakeCamp: 'I make camp.',
});

/**
 * @param {ReadonlyArray<number>} sequence
 * @returns {() => number}
 * @throws {Error}
 */
function createRandomSequence(sequence) {
  let cursor = 0;
  return () => {
    if (cursor >= sequence.length) {
      throw new Error(`Random sequence exhausted at index ${cursor}.`);
    }
    const nextValue = sequence[cursor];
    cursor += 1;
    return nextValue;
  };
}

/**
 * @param {Partial<Record<string, unknown>>} [overrides]
 * @returns {object}
 */
function buildNpcRow(overrides = {}) {
  return {
    id: Fixture.NpcIdOne,
    handle: Fixture.HandleOrcOne,
    name: Fixture.NameGrok,
    species: Fixture.OrcLabel,
    gender: Fixture.MaleLabel,
    age: Fixture.AdultLabel,
    appearance: Fixture.AppearanceGrok,
    role: Fixture.RoleMercenary,
    demeanor: Fixture.DemeanorHostile,
    status: Fixture.StatusBridge,
    active: true,
    introducedScene: 1,
    introducedTurnSeq: 2,
    leftTurnSeq: null,
    createdAt: Fixture.TimestampEarly,
    updatedAt: Fixture.TimestampEarly,
    ...overrides,
  };
}

/**
 * @param {number | null} limitTokens
 * @param {number} [charsPerToken]
 * @returns {Readonly<{limitTokens: number | null, estimate: (text: string) => number, fits: (usedTokens: number, text: string) => boolean}>}
 * @throws {TypeError | RangeError}
 */
function createBudget(limitTokens, charsPerToken = 1) {
  if (limitTokens === null) {
    return RequestBudget.create({ contextLength: null, replyReserve: 100, charsPerToken });
  }
  const replyReserve = 100;
  return RequestBudget.create({ contextLength: limitTokens + replyReserve, replyReserve, charsPerToken });
}

describe('CampaignTypeProfile', () => {
  it('returns frozen profiles for ensemble and solo with exact flags and slots', () => {
    assert.equal(Object.isFrozen(CampaignTypeProfile), true);

    const ensembleProfile = CampaignTypeProfile.for(CampaignType.Ensemble);
    assert.equal(Object.isFrozen(ensembleProfile), true);
    assert.equal(Object.isFrozen(ensembleProfile.requiredModelSlots), true);
    assert.deepEqual(ensembleProfile, {
      type: CampaignType.Ensemble,
      alwaysRunNarrator: false,
      usesCharacterBrains: true,
      runsScribe: true,
      runsPedant: true,
      crossSceneNarratorHistory: false,
      usesEncounterNpcs: false,
      enforcePlayerCompliance: false,
      requiredModelSlots: Fixture.EnsembleSlots,
    });

    const soloProfile = CampaignTypeProfile.for(CampaignType.Solo);
    assert.equal(Object.isFrozen(soloProfile), true);
    assert.equal(Object.isFrozen(soloProfile.requiredModelSlots), true);
    assert.deepEqual(soloProfile, {
      type: CampaignType.Solo,
      alwaysRunNarrator: true,
      usesCharacterBrains: false,
      runsScribe: false,
      runsPedant: false,
      crossSceneNarratorHistory: true,
      usesEncounterNpcs: true,
      enforcePlayerCompliance: true,
      requiredModelSlots: Fixture.SoloSlots,
    });
  });

  it('throws RangeError for unknown or invalid campaign types', () => {
    for (const invalidType of Fixture.InvalidCampaignTypes) {
      assert.throws(() => CampaignTypeProfile.for(invalidType), RangeError);
    }
  });
});

describe('EncounterRoller solo rolling and weighted picks', () => {
  it('handles exact cumulative-weight boundary draws and floating-point fallback', () => {
    assert.equal(EncounterRoller.pickWeighted(Fixture.WeightedGenders, () => 0), Fixture.FemaleLabel);
    assert.equal(EncounterRoller.pickWeighted(Fixture.WeightedGenders, () => 0.8999), Fixture.FemaleLabel);
    assert.equal(EncounterRoller.pickWeighted(Fixture.WeightedGenders, () => 0.9), Fixture.MaleLabel);
    assert.equal(EncounterRoller.pickWeighted(Fixture.WeightedGenders, () => 0.9999), Fixture.MaleLabel);
    assert.equal(
      EncounterRoller.pickWeighted(Fixture.WeightedGenders, () => 0.9999999999999999),
      Fixture.MaleLabel,
    );

    let emptyRandomCalls = 0;
    const emptyResult = EncounterRoller.pickWeighted([], () => {
      emptyRandomCalls += 1;
      return 0;
    });
    assert.equal(emptyResult, null);
    assert.equal(emptyRandomCalls, 0);
  });

  it('rejects invalid inputs on pickWeighted and rollSoloEncounter', () => {
    assert.throws(() => EncounterRoller.pickWeighted(null, () => 0), TypeError);
    assert.throws(() => EncounterRoller.pickWeighted(Fixture.WeightedGenders, null), TypeError);
    assert.throws(
      () => EncounterRoller.pickWeighted([{ label: Fixture.InvalidWeightLabel, weight: 0 }], () => 0),
      RangeError,
    );
    assert.throws(
      () => EncounterRoller.pickWeighted([{ label: Fixture.InvalidWeightLabel, weight: -5 }], () => 0),
      RangeError,
    );
    assert.throws(
      () => EncounterRoller.pickWeighted([{ label: Fixture.InvalidWeightLabel, weight: Number.NaN }], () => 0),
      RangeError,
    );
    assert.throws(() => EncounterRoller.pickWeighted([{ label: 99, weight: 1 }], () => 0), TypeError);

    assert.throws(() => EncounterRoller.rollSoloEncounter(null), TypeError);
    assert.throws(
      () => EncounterRoller.rollSoloEncounter({
        mode: Fixture.InvalidEnumValue,
        sceneType: SceneType.Public,
        publicOdds: 5,
        privateOdds: 10,
      }),
      RangeError,
    );
    assert.throws(
      () => EncounterRoller.rollSoloEncounter({
        mode: TurnMode.Normal,
        sceneType: Fixture.InvalidEnumValue,
        publicOdds: 5,
        privateOdds: 10,
      }),
      RangeError,
    );
    assert.throws(
      () => EncounterRoller.rollSoloEncounter({
        mode: TurnMode.Normal,
        sceneType: SceneType.Public,
        publicOdds: -1,
        privateOdds: 10,
      }),
      RangeError,
    );
    assert.throws(
      () => EncounterRoller.rollSoloEncounter({
        mode: TurnMode.Normal,
        sceneType: SceneType.Public,
        publicOdds: 5,
        privateOdds: 1.5,
      }),
      RangeError,
    );
    assert.throws(
      () => EncounterRoller.rollSoloEncounter({
        mode: TurnMode.Normal,
        sceneType: SceneType.Public,
        publicOdds: 5,
        privateOdds: 10,
        encounterConfig: { groupSizeMin: 5, groupSizeMax: 2 },
      }),
      RangeError,
    );
    assert.throws(
      () => EncounterRoller.rollSoloEncounter({
        mode: TurnMode.Normal,
        sceneType: SceneType.Public,
        publicOdds: 5,
        privateOdds: 10,
        random: Fixture.InvalidFunctionValue,
      }),
      TypeError,
    );
  });

  it('never triggers on narrator mode, zero odds, or normal miss', () => {
    let randomCalls = 0;
    const countingRandom = () => {
      randomCalls += 1;
      return 0;
    };

    const narratorRoll = EncounterRoller.rollSoloEncounter({
      mode: TurnMode.Narrator,
      sceneType: SceneType.Public,
      publicOdds: 1,
      privateOdds: 1,
      encounterConfig: Fixture.SoloEncounterConfig,
      random: countingRandom,
    });
    assert.equal(Object.isFrozen(narratorRoll), true);
    assert.equal(Object.isFrozen(narratorRoll.slots), true);
    assert.deepEqual(narratorRoll, {
      triggered: false,
      forced: false,
      plausibilityRequired: false,
      targetKind: null,
      stance: null,
      slots: [],
    });
    assert.equal(randomCalls, 0);

    const zeroPublicRoll = EncounterRoller.rollSoloEncounter({
      mode: TurnMode.Normal,
      sceneType: SceneType.Public,
      publicOdds: 0,
      privateOdds: 1,
      encounterConfig: Fixture.SoloEncounterConfig,
      random: countingRandom,
    });
    assert.equal(zeroPublicRoll.triggered, false);
    assert.equal(randomCalls, 0);

    const zeroPrivateRoll = EncounterRoller.rollSoloEncounter({
      mode: TurnMode.Normal,
      sceneType: SceneType.Private,
      publicOdds: 1,
      privateOdds: 0,
      encounterConfig: Fixture.SoloEncounterConfig,
      random: countingRandom,
    });
    assert.equal(zeroPrivateRoll.triggered, false);
    assert.equal(randomCalls, 0);

    const missedNormalRoll = EncounterRoller.rollSoloEncounter({
      mode: TurnMode.Normal,
      sceneType: SceneType.Public,
      publicOdds: 4,
      privateOdds: 10,
      encounterConfig: Fixture.SoloEncounterConfig,
      random: createRandomSequence([0.25]),
    });
    assert.equal(missedNormalRoll.triggered, false);
    assert.deepEqual(missedNormalRoll.slots, []);
  });

  it('rolls deterministic slots on normal hit and forced encounter and handles empty trait lists', () => {
    const configInstance = EncounterConfig.fromObject(Fixture.SoloEncounterConfig);
    const normalHit = EncounterRoller.rollSoloEncounter({
      mode: TurnMode.Normal,
      sceneType: SceneType.Public,
      publicOdds: 4,
      privateOdds: 10,
      encounterConfig: configInstance,
      random: createRandomSequence([
        0.24,
        0.5,
        0.85,
        0.2,
        0.8999,
        0.1,
        0.7,
        0.9,
        0.6,
      ]),
    });

    assert.equal(Object.isFrozen(normalHit), true);
    assert.equal(Object.isFrozen(normalHit.slots), true);
    assert.equal(Object.isFrozen(normalHit.slots[0]), true);
    assert.deepEqual(normalHit, {
      triggered: true,
      forced: false,
      plausibilityRequired: false,
      targetKind: Fixture.StrangerKind,
      stance: Fixture.StanceEnemy,
      slots: [
        {
          index: 1,
          species: Fixture.ElfLabel,
          gender: Fixture.FemaleLabel,
          ageBracket: Fixture.AdultLabel,
        },
        {
          index: 2,
          species: Fixture.OrcLabel,
          gender: Fixture.MaleLabel,
          ageBracket: Fixture.ElderLabel,
        },
      ],
    });

    const forcedEnemy = EncounterRoller.rollSoloEncounter({
      mode: TurnMode.Encounter,
      sceneType: SceneType.Private,
      publicOdds: 0,
      privateOdds: 0,
      encounterConfig: Fixture.EmptyTraitConfig,
      random: createRandomSequence([0.5, 0.0]),
    });
    assert.deepEqual(forcedEnemy, {
      triggered: true,
      forced: true,
      plausibilityRequired: false,
      targetKind: Fixture.StrangerKind,
      stance: Fixture.StanceEnemy,
      slots: [
        { index: 1, species: null, gender: null, ageBracket: null },
        { index: 2, species: null, gender: null, ageBracket: null },
      ],
    });

    const forcedFriendly = EncounterRoller.rollSoloEncounter({
      mode: TurnMode.Encounter,
      sceneType: SceneType.Public,
      publicOdds: 0,
      privateOdds: 0,
      encounterConfig: Fixture.EmptyTraitConfig,
      random: createRandomSequence([0.0, 0.4]),
    });
    assert.equal(forcedFriendly.stance, Fixture.StanceFriendly);

    const forcedChatter = EncounterRoller.rollSoloEncounter({
      mode: TurnMode.Encounter,
      sceneType: SceneType.Public,
      publicOdds: 0,
      privateOdds: 0,
      encounterConfig: Fixture.EmptyTraitConfig,
      random: createRandomSequence([0.0, 0.8]),
    });
    assert.equal(forcedChatter.stance, Fixture.StanceChatter);

    const ensembleRoll = EncounterRoller.rollEncounter({
      mode: TurnMode.Normal,
      sceneType: SceneType.Public,
      publicOdds: 2,
      privateOdds: 10,
      absentCast: [],
      random: createRandomSequence([0.1, 0.5, 0.1]),
    });
    assert.equal(ensembleRoll.plausibilityRequired, true);
    assert.equal(ensembleRoll.stance, Fixture.StanceEnemy);
  });
});

describe('EncounterNpcRoster', () => {
  it('normalizes handles and disambiguates within 48 chars without trailing hyphens', () => {
    const maxLength = EncounterNpcRoster.Settings.MaxHandleLength;
    assert.equal(EncounterNpcRoster.normalizeHandle(Fixture.RawOrcCaptainHandle), Fixture.ExpectedOrcCaptainHandle);
    assert.equal(EncounterNpcRoster.normalizeHandle(Fixture.RawHyphenHandle), Fixture.ExpectedHyphenHandle);
    assert.equal(
      EncounterNpcRoster.normalizeHandle(Fixture.NonAsciiSeed, Fixture.RawRedGuardSeed),
      Fixture.ExpectedRedGuardHandle,
    );
    assert.equal(
      EncounterNpcRoster.normalizeHandle(Fixture.NonAsciiSeed, Fixture.NonAsciiSeed),
      Fixture.HandleFallback,
    );
    assert.equal(EncounterNpcRoster.normalizeHandle(Fixture.EmptyText, Fixture.EmptyText), Fixture.HandleFallback);

    const hyphenAtCutoff = `${Fixture.RepeatCharA.repeat(47)}${Fixture.CutoffTailZ}`;
    assert.equal(EncounterNpcRoster.normalizeHandle(hyphenAtCutoff), Fixture.RepeatCharA.repeat(47));

    const maxLengthHyphenNearEnd = `${Fixture.RepeatCharA.repeat(45)}${Fixture.CutoffTailBc}`;
    const takenSet = new Set([maxLengthHyphenNearEnd]);
    const disambiguated = EncounterNpcRoster.disambiguateHandle(maxLengthHyphenNearEnd, takenSet);
    assert.equal(disambiguated, `${Fixture.RepeatCharA.repeat(45)}${Fixture.SuffixTwo}`);
    assert.equal(disambiguated.length <= maxLength, true);
    assert.equal(disambiguated.includes(Fixture.DoubleHyphen), false);

    const full48 = Fixture.RepeatCharB.repeat(maxLength);
    const fullTaken = new Set([full48]);
    for (let suffix = 2; suffix <= 9; suffix += 1) {
      fullTaken.add(`${Fixture.RepeatCharB.repeat(46)}${EncounterNpcRoster.Settings.HandleHyphen}${suffix}`);
    }
    const tenthHandle = EncounterNpcRoster.disambiguateHandle(full48, fullTaken);
    assert.equal(tenthHandle, `${Fixture.RepeatCharB.repeat(45)}${Fixture.SuffixTen}`);
    assert.equal(tenthHandle.length, maxLength);
  });

  it('preserves locked traits on re-add, disambiguates departed collisions and same-turn duplicates, and does not mutate preNpcs', () => {
    const activeUnnamed = buildNpcRow({
      id: Fixture.NpcIdOne,
      handle: Fixture.HandleOrcOne,
      name: Fixture.EmptyText,
      active: true,
    });
    const departedElf = buildNpcRow({
      id: Fixture.NpcIdTwo,
      handle: Fixture.HandleElfOne,
      name: Fixture.NameLyra,
      species: Fixture.ElfLabel,
      gender: Fixture.FemaleLabel,
      appearance: Fixture.AppearanceElf,
      active: false,
      leftTurnSeq: 4,
    });
    const preNpcs = Object.freeze([Object.freeze(activeUnnamed), Object.freeze(departedElf)]);

    const result = EncounterNpcRoster.applyPlan({
      preNpcs,
      plan: {
        sceneChanged: false,
        npcAdds: [
          {
            handle: Fixture.HandleOrcOne,
            name: Fixture.NameGrok,
            species: Fixture.ElfLabel,
            gender: Fixture.FemaleLabel,
            age: Fixture.ElderLabel,
            appearance: Fixture.AppearanceElf,
            role: Fixture.RoleCaptain,
            demeanor: Fixture.DemeanorWary,
            status: Fixture.StatusRetreated,
          },
          {
            handle: Fixture.HandleOrcOne,
            name: Fixture.NameUgluk,
            status: Fixture.StatusRetreated,
          },
          {
            handle: Fixture.HandleElfOne,
            name: Fixture.NameNewElf,
            species: Fixture.ElfLabel,
            gender: Fixture.MaleLabel,
            age: Fixture.AdultLabel,
            appearance: Fixture.AppearanceDirtyTag,
          },
          {
            handle: Fixture.HandleGuard,
            species: Fixture.HumanLabel,
            appearance: Fixture.AppearanceHalberd,
          },
          {
            handle: Fixture.HandleGuard,
            species: Fixture.HumanLabel,
            appearance: Fixture.AppearanceLantern,
          },
        ],
      },
      sceneNumber: 2,
      turnSeq: 6,
      nowIso: Fixture.TimestampLater,
    });

    assert.equal(preNpcs[0].name, Fixture.EmptyText);
    assert.equal(preNpcs[0].role, Fixture.RoleMercenary);
    assert.equal(Object.isFrozen(result), true);
    assert.equal(Object.isFrozen(result.nextNpcs), true);

    const updatedOrc = result.nextNpcs.find((npc) => npc.id === Fixture.NpcIdOne);
    assert.equal(updatedOrc.handle, Fixture.HandleOrcOne);
    assert.equal(updatedOrc.name, Fixture.NameGrok);
    assert.equal(updatedOrc.species, Fixture.OrcLabel);
    assert.equal(updatedOrc.gender, Fixture.MaleLabel);
    assert.equal(updatedOrc.age, Fixture.AdultLabel);
    assert.equal(updatedOrc.appearance, Fixture.AppearanceGrok);
    assert.equal(updatedOrc.role, Fixture.RoleCaptain);
    assert.equal(updatedOrc.demeanor, Fixture.DemeanorWary);
    assert.equal(updatedOrc.status, Fixture.StatusRetreated);
    assert.equal(updatedOrc.updatedAt, Fixture.TimestampLater);

    const untouchedDeparted = result.nextNpcs.find((npc) => npc.id === Fixture.NpcIdTwo);
    assert.equal(untouchedDeparted.active, false);
    assert.equal(untouchedDeparted.leftTurnSeq, 4);
    assert.equal(untouchedDeparted.name, Fixture.NameLyra);

    const newElf = result.nextNpcs.find((npc) => npc.handle === Fixture.HandleElfOneSecond);
    assert.notEqual(newElf, undefined);
    assert.equal(newElf.active, true);
    assert.equal(newElf.appearance, Fixture.AppearanceCleanTag);
    assert.equal(newElf.introducedScene, 2);
    assert.equal(newElf.introducedTurnSeq, 6);
    assert.equal(newElf.leftTurnSeq, null);

    const firstGuard = result.nextNpcs.find((npc) => npc.handle === Fixture.HandleGuard);
    const secondGuard = result.nextNpcs.find((npc) => npc.handle === Fixture.HandleGuardSecond);
    assert.notEqual(firstGuard, undefined);
    assert.notEqual(secondGuard, undefined);
    assert.notEqual(firstGuard.id, secondGuard.id);
    assert.deepEqual(
      result.arrivedNpcs.map((npc) => npc.handle),
      [Fixture.HandleElfOneSecond, Fixture.HandleGuard, Fixture.HandleGuardSecond],
    );
    assert.deepEqual(result.leftNpcs, []);
  });

  it('creates distinct disambiguated NPCs for handleless same-species adds across consecutive turns and sanitizes lone surrogates', () => {
    const turnOne = EncounterNpcRoster.applyPlan({
      preNpcs: [],
      plan: {
        npcAdds: [
          {
            species: Fixture.ElfLabel,
            gender: Fixture.FemaleLabel,
            age: Fixture.EarlyTwentiesLabel,
            appearance: Fixture.AppearanceLoneSurrogate,
          },
        ],
      },
      sceneNumber: 1,
      turnSeq: 2,
      nowIso: Fixture.TimestampEarly,
    });

    assert.equal(turnOne.nextNpcs.length, 1);
    const firstElf = turnOne.nextNpcs[0];
    assert.equal(firstElf.handle, Fixture.HandleElf);
    assert.equal(firstElf.appearance.isWellFormed(), true);
    assert.equal(firstElf.appearance, Fixture.AppearanceWellFormedSurrogate);

    const turnTwo = EncounterNpcRoster.applyPlan({
      preNpcs: turnOne.nextNpcs,
      plan: {
        npcAdds: [
          {
            handle: Fixture.EmptyText,
            species: Fixture.ElfLabel,
            gender: Fixture.MaleLabel,
            age: Fixture.ElderLabel,
            appearance: Fixture.AppearanceRedHood,
          },
        ],
      },
      sceneNumber: 1,
      turnSeq: 4,
      nowIso: Fixture.TimestampLater,
    });

    assert.equal(turnTwo.nextNpcs.length, 2);
    assert.equal(turnTwo.arrivedNpcs.length, 1);
    const persistedFirstElf = turnTwo.nextNpcs.find((npc) => npc.handle === Fixture.HandleElf);
    const secondElf = turnTwo.nextNpcs.find((npc) => npc.handle === Fixture.HandleElfSecond);
    assert.notEqual(persistedFirstElf, undefined);
    assert.notEqual(secondElf, undefined);
    assert.notEqual(persistedFirstElf.id, secondElf.id);
    assert.equal(persistedFirstElf.gender, Fixture.FemaleLabel);
    assert.equal(persistedFirstElf.appearance, Fixture.AppearanceWellFormedSurrogate);
    assert.equal(secondElf.gender, Fixture.MaleLabel);
    assert.equal(secondElf.age, Fixture.ElderLabel);
    assert.equal(secondElf.appearance, Fixture.AppearanceRedHood);
  });

  it('handles sceneChanged stay/leave, npcReturns, npcUpdates locking/active-only, and npcLeaves', () => {
    const preNpcs = [
      buildNpcRow({
        id: Fixture.NpcIdOne,
        handle: Fixture.HandleOrcOne,
        name: Fixture.NameGrok,
        active: true,
      }),
      buildNpcRow({
        id: Fixture.NpcIdTwo,
        handle: Fixture.HandleElfOne,
        name: Fixture.NameLyra,
        species: Fixture.ElfLabel,
        gender: Fixture.FemaleLabel,
        appearance: Fixture.AppearanceElf,
        active: true,
      }),
      buildNpcRow({
        id: Fixture.NpcIdThree,
        handle: Fixture.HandleGuard,
        name: Fixture.NameGuard,
        species: Fixture.HumanLabel,
        gender: Fixture.MaleLabel,
        age: Fixture.ElderLabel,
        appearance: Fixture.AppearanceHelm,
        role: Fixture.RoleGatekeeper,
        active: false,
        leftTurnSeq: 4,
      }),
    ];

    const sceneTransition = EncounterNpcRoster.applyPlan({
      preNpcs,
      plan: {
        sceneChanged: true,
        npcStayHandles: [Fixture.HandleElfOne],
        npcReturns: [
          {
            handle: Fixture.HandleGuard,
            species: Fixture.OrcLabel,
            appearance: Fixture.AppearanceIgnored,
            demeanor: Fixture.DemeanorWatchful,
            status: Fixture.StatusReturned,
          },
        ],
        npcUpdates: [
          {
            handle: Fixture.HandleOrcOne,
            status: Fixture.StatusDepartedIgnoredHandle,
          },
          {
            name: Fixture.NameGrok,
            status: Fixture.StatusDepartedIgnoredName,
          },
          {
            name: Fixture.NameLyraLower,
            species: Fixture.OrcLabel,
            gender: Fixture.MaleLabel,
            age: Fixture.ElderLabel,
            appearance: Fixture.AppearanceIgnored,
            demeanor: Fixture.DemeanorWary,
            status: Fixture.StatusRetreated,
          },
        ],
        npcLeaves: [
          {
            handle: Fixture.HandleElfOne,
          },
        ],
      },
      sceneNumber: 2,
      turnSeq: 8,
      nowIso: Fixture.TimestampLater,
    });

    const orcAfter = sceneTransition.nextNpcs.find((npc) => npc.id === Fixture.NpcIdOne);
    assert.equal(orcAfter.active, false);
    assert.equal(orcAfter.leftTurnSeq, 8);
    assert.equal(orcAfter.status, Fixture.StatusBridge);

    const elfAfter = sceneTransition.nextNpcs.find((npc) => npc.id === Fixture.NpcIdTwo);
    assert.equal(elfAfter.active, false);
    assert.equal(elfAfter.leftTurnSeq, 8);
    assert.equal(elfAfter.species, Fixture.ElfLabel);
    assert.equal(elfAfter.gender, Fixture.FemaleLabel);
    assert.equal(elfAfter.appearance, Fixture.AppearanceElf);
    assert.equal(elfAfter.demeanor, Fixture.DemeanorWary);
    assert.equal(elfAfter.status, Fixture.StatusRetreated);

    const guardAfter = sceneTransition.nextNpcs.find((npc) => npc.id === Fixture.NpcIdThree);
    assert.equal(guardAfter.active, true);
    assert.equal(guardAfter.leftTurnSeq, null);
    assert.equal(guardAfter.species, Fixture.HumanLabel);
    assert.equal(guardAfter.appearance, Fixture.AppearanceHelm);
    assert.equal(guardAfter.demeanor, Fixture.DemeanorWatchful);
    assert.equal(guardAfter.status, Fixture.StatusReturned);

    assert.deepEqual(sceneTransition.arrivedNpcs.map((npc) => npc.handle), [Fixture.HandleGuard]);
    assert.deepEqual(
      sceneTransition.leftNpcs.map((npc) => npc.handle),
      [Fixture.HandleOrcOne, Fixture.HandleElfOne],
    );
  });

  it('ignores ambiguous active name matches in npcUpdates and npcLeaves', () => {
    const preNpcs = [
      buildNpcRow({ id: Fixture.NpcIdOne, handle: Fixture.HandleGuard, name: Fixture.NameGuard, active: true }),
      buildNpcRow({ id: Fixture.NpcIdTwo, handle: Fixture.HandleGuardSecond, name: Fixture.NameGuard, active: true }),
    ];
    const result = EncounterNpcRoster.applyPlan({
      preNpcs,
      plan: {
        npcUpdates: [{ name: Fixture.NameGuard, status: Fixture.StatusRetreated }],
        npcLeaves: [{ name: Fixture.NameGuard }],
      },
      sceneNumber: 1,
      turnSeq: 4,
      nowIso: Fixture.TimestampLater,
    });
    assert.equal(result.nextNpcs[0].active, true);
    assert.equal(result.nextNpcs[1].active, true);
    assert.equal(result.nextNpcs[0].status, Fixture.StatusBridge);
    assert.equal(result.nextNpcs[1].status, Fixture.StatusBridge);
  });

  it('formats active encounters newest-first on tight budgets in introduction order and formats departed index', () => {
    const rosterSettings = EncounterNpcRoster.Settings;
    const oldestNpc = buildNpcRow({
      id: Fixture.NpcIdOne,
      handle: Fixture.HandleOrcOne,
      name: Fixture.NameGrok,
      introducedTurnSeq: 2,
      active: true,
    });
    const middleNpc = buildNpcRow({
      id: Fixture.NpcIdTwo,
      handle: Fixture.HandleElfOne,
      name: Fixture.EmptyText,
      species: Fixture.ElfLabel,
      gender: Fixture.FemaleLabel,
      age: Fixture.EarlyTwentiesLabel,
      appearance: Fixture.AppearanceElf,
      role: Fixture.RoleScout,
      demeanor: Fixture.DemeanorWatchful,
      status: Fixture.StatusWall,
      introducedTurnSeq: 4,
      active: true,
    });
    const newestNpc = buildNpcRow({
      id: Fixture.NpcIdThree,
      handle: Fixture.HandleGuard,
      name: Fixture.NameGuard,
      species: Fixture.HumanLabel,
      gender: Fixture.MaleLabel,
      age: Fixture.AdultLabel,
      appearance: Fixture.AppearancePike,
      role: Fixture.RoleSentry,
      demeanor: Fixture.DemeanorWary,
      status: Fixture.StatusGate,
      introducedTurnSeq: 6,
      active: true,
    });

    const unlimited = EncounterNpcRoster.formatActiveBlock({
      npcs: [newestNpc, oldestNpc, middleNpc],
      budget: createBudget(null, 1),
      usedTokens: 0,
    });
    assert.deepEqual(unlimited.includedHandles, [Fixture.HandleOrcOne, Fixture.HandleElfOne, Fixture.HandleGuard]);
    assert.equal(unlimited.text.startsWith(`${rosterSettings.ActiveOpenTag}${rosterSettings.LineSeparator}`), true);
    assert.equal(unlimited.text.endsWith(`${rosterSettings.LineSeparator}${rosterSettings.ActiveCloseTag}`), true);
    const expectedOrcLine = [
      `${rosterSettings.BulletHandlePrefix}${Fixture.HandleOrcOne}${rosterSettings.HandleCloseBracket}${Fixture.NameGrok}`,
      `${rosterSettings.LockedPrefix}${Fixture.OrcLabel}${rosterSettings.CommaSeparator}${Fixture.MaleLabel}${rosterSettings.CommaSeparator}${Fixture.AdultLabel}`,
      `${rosterSettings.AppearancePrefix}${Fixture.AppearanceGrok}`,
      `${rosterSettings.RolePrefix}${Fixture.RoleMercenary}`,
      `${rosterSettings.DemeanorPrefix}${Fixture.DemeanorHostile}`,
      `${rosterSettings.StatusPrefix}${Fixture.StatusBridge}`,
    ].join(rosterSettings.PipeSeparator);
    assert.equal(unlimited.text.includes(expectedOrcLine), true);
    const expectedUnnamedPrefix = [
      `${rosterSettings.BulletHandlePrefix}${Fixture.HandleElfOne}${rosterSettings.HandleCloseBracket}${rosterSettings.UnnamedLabel}`,
      `${rosterSettings.LockedPrefix}${Fixture.ElfLabel}${rosterSettings.CommaSeparator}${Fixture.FemaleLabel}${rosterSettings.CommaSeparator}${Fixture.EarlyTwentiesLabel}`,
    ].join(rosterSettings.PipeSeparator);
    assert.equal(unlimited.text.includes(expectedUnnamedPrefix), true);

    const twoNewestExpected = EncounterNpcRoster.formatActiveBlock({
      npcs: [middleNpc, newestNpc],
      budget: createBudget(null, 1),
      usedTokens: 0,
    });
    const tightBudget = createBudget(twoNewestExpected.tokens, 1);
    const tightResult = EncounterNpcRoster.formatActiveBlock({
      npcs: [oldestNpc, middleNpc, newestNpc],
      budget: tightBudget,
      usedTokens: 0,
    });
    assert.deepEqual(tightResult.includedHandles, [Fixture.HandleElfOne, Fixture.HandleGuard]);
    assert.equal(tightResult.tokens <= tightBudget.limitTokens, true);
    assert.equal(
      tightResult.text.indexOf(Fixture.HandleElfOne) < tightResult.text.indexOf(Fixture.HandleGuard),
      true,
    );

    const departedList = [];
    for (let index = 1; index <= 25; index += 1) {
      departedList.push(
        buildNpcRow({
          id: `${Fixture.DepartedPrefix}${index}`,
          handle: `${Fixture.DepartedPrefix}${index}`,
          name: `${Fixture.TravelerPrefix}${index}`,
          active: false,
          introducedTurnSeq: index,
          leftTurnSeq: index * 2,
        }),
      );
    }
    const departedResult = EncounterNpcRoster.formatDepartedIndex({
      npcs: departedList,
      budget: createBudget(null, 1),
      usedTokens: 0,
    });
    assert.equal(departedResult.count, rosterSettings.DefaultDepartedLimit);
    assert.equal(departedResult.includedHandles[0], `${Fixture.DepartedPrefix}25`);
    assert.equal(departedResult.includedHandles[19], `${Fixture.DepartedPrefix}6`);
    assert.equal(
      departedResult.text.startsWith(`${rosterSettings.DepartedOpenTag}${rosterSettings.LineSeparator}`),
      true,
    );
    assert.equal(
      departedResult.text.endsWith(`${rosterSettings.LineSeparator}${rosterSettings.DepartedCloseTag}`),
      true,
    );

    const tinyDeparted = EncounterNpcRoster.formatDepartedIndex({
      npcs: departedList,
      budget: createBudget(10, 1),
      usedTokens: 0,
    });
    assert.equal(tinyDeparted.text, Fixture.EmptyText);
    assert.equal(tinyDeparted.count, 0);
  });

  it('rejects missing or blank npc.handle in formatActiveBlock and formatDepartedIndex', () => {
    const unlimitedBudget = createBudget(null, 1);
    assert.throws(
      () => EncounterNpcRoster.formatActiveBlock({
        npcs: [buildNpcRow({ handle: undefined, active: true })],
        budget: unlimitedBudget,
      }),
      TypeError,
    );
    assert.throws(
      () => EncounterNpcRoster.formatActiveBlock({
        npcs: [buildNpcRow({ handle: Fixture.BlankSpaces, active: true })],
        budget: unlimitedBudget,
      }),
      RangeError,
    );
    assert.throws(
      () => EncounterNpcRoster.formatDepartedIndex({
        npcs: [buildNpcRow({ handle: null, active: false })],
        budget: unlimitedBudget,
      }),
      TypeError,
    );
    assert.throws(
      () => EncounterNpcRoster.formatDepartedIndex({
        npcs: [buildNpcRow({ handle: Fixture.EmptyText, active: false })],
        budget: unlimitedBudget,
      }),
      RangeError,
    );
  });
});

describe('GlossaryMatcher', () => {
  it('tokenizes deterministically preserving leading articles and matches contiguous phrases and aliases', () => {
    assert.deepEqual(GlossaryMatcher.tokenize(Fixture.SampleWatcherPhrase), Fixture.ExpectedWatcherTokens);
    assert.deepEqual(GlossaryMatcher.tokenize(Fixture.PunctuationOnlyText), []);

    const watcherEntry = { term: Fixture.TermWatcher, aliases: [] };
    assert.equal(GlossaryMatcher.matchesEntry(GlossaryMatcher.tokenize(Fixture.HaystackWatcherHit), watcherEntry), true);
    assert.equal(
      GlossaryMatcher.matchesEntry(GlossaryMatcher.tokenize(Fixture.HaystackWatcherMiss), watcherEntry),
      false,
    );

    const secondAgeEntry = { term: Fixture.TermSecondAge, aliases: [Fixture.AliasAgeOfAsh] };
    assert.equal(
      GlossaryMatcher.matchesEntry(GlossaryMatcher.tokenize(Fixture.HaystackSecondAgeHit), secondAgeEntry),
      true,
    );
    assert.equal(
      GlossaryMatcher.matchesEntry(GlossaryMatcher.tokenize(Fixture.HaystackSecondAgeMiss), secondAgeEntry),
      false,
    );
    assert.equal(
      GlossaryMatcher.matchesEntry(GlossaryMatcher.tokenize(Fixture.HaystackAliasHit), secondAgeEntry),
      true,
    );
  });

  it('packs alwaysActive, matched on_mention, and Director-only unmatched index under the 30 percent cap', () => {
    const glossarySettings = GlossaryMatcher.Settings;
    const entries = [
      {
        id: Fixture.GlossaryIdAlwaysTwo,
        term: Fixture.TermBloodOath,
        aliases: [],
        definition: Fixture.DefBloodOath,
        alwaysActive: true,
        position: 2,
      },
      {
        id: Fixture.GlossaryIdAlwaysOne,
        term: Fixture.TermIronLaw,
        aliases: [],
        definition: Fixture.DefIronLaw,
        alwaysActive: true,
        position: 1,
      },
      {
        id: Fixture.GlossaryIdSecondAge,
        term: Fixture.TermSecondAge,
        aliases: [Fixture.AliasAgeOfAsh],
        definition: Fixture.DefSecondAge,
        alwaysActive: false,
        position: 4,
      },
      {
        id: Fixture.GlossaryIdWatcher,
        term: Fixture.TermWatcher,
        aliases: [],
        definition: Fixture.DefWatcher,
        alwaysActive: false,
        position: 3,
      },
      {
        id: Fixture.GlossaryIdUnmatchedOne,
        term: Fixture.TermRedTide,
        aliases: [],
        definition: Fixture.DefRedTide,
        alwaysActive: false,
        position: 5,
      },
      {
        id: Fixture.GlossaryIdUnmatchedTwo,
        term: Fixture.TermGlassTower,
        aliases: [],
        definition: Fixture.DefGlassTower,
        alwaysActive: false,
        position: 6,
      },
      {
        id: Fixture.GlossaryIdUnmatchedThree,
        term: Fixture.TermSaltRoad,
        aliases: [],
        definition: Fixture.DefSaltRoad,
        alwaysActive: false,
        position: 7,
      },
    ];

    const unlimitedBudget = createBudget(null, 1);

    const directorUnlimited = GlossaryMatcher.selectForDirector({
      entries,
      haystackText: Fixture.HaystackCombined,
      budget: unlimitedBudget,
      usedTokens: 0,
    });
    assert.deepEqual(directorUnlimited.alwaysIds, [Fixture.GlossaryIdAlwaysOne, Fixture.GlossaryIdAlwaysTwo]);
    assert.deepEqual(directorUnlimited.matchedIds, [Fixture.GlossaryIdWatcher, Fixture.GlossaryIdSecondAge]);
    assert.deepEqual(directorUnlimited.indexedTerms, [
      Fixture.TermRedTide,
      Fixture.TermGlassTower,
      Fixture.TermSaltRoad,
    ]);
    assert.equal(
      directorUnlimited.text.startsWith(`${glossarySettings.OpenTag}${glossarySettings.LineSeparator}`),
      true,
    );
    assert.equal(
      directorUnlimited.text.endsWith(`${glossarySettings.LineSeparator}${glossarySettings.CloseTag}`),
      true,
    );
    const expectedAliasSegment = `${Fixture.TermSecondAge}${glossarySettings.AliasesPrefix}${Fixture.AliasAgeOfAsh}${glossarySettings.AliasesSuffix}${glossarySettings.DefinitionSeparator}`;
    assert.equal(directorUnlimited.text.includes(expectedAliasSegment), true);
    assert.equal(directorUnlimited.text.includes(Fixture.TermRedTide), true);

    const narratorUnlimited = GlossaryMatcher.selectForNarrator({
      entries,
      haystackText: Fixture.HaystackCombined,
      budget: unlimitedBudget,
      usedTokens: 0,
    });
    assert.deepEqual(narratorUnlimited.alwaysIds, [Fixture.GlossaryIdAlwaysOne, Fixture.GlossaryIdAlwaysTwo]);
    assert.deepEqual(narratorUnlimited.matchedIds, [Fixture.GlossaryIdWatcher, Fixture.GlossaryIdSecondAge]);
    assert.equal(Object.hasOwn(narratorUnlimited, Fixture.IndexedTermsKey), false);
    assert.equal(narratorUnlimited.text.includes(Fixture.TermRedTide), false);
    assert.equal(narratorUnlimited.text.includes(Fixture.TermGlassTower), false);

    const usedTokens = 100;
    const totalLimit = 1000;
    const expectedCap = Math.floor((totalLimit - usedTokens) * glossarySettings.BudgetCapFraction);
    const cappedBudget = createBudget(totalLimit, 1);
    const cappedDirector = GlossaryMatcher.selectForDirector({
      entries,
      haystackText: Fixture.HaystackCombined,
      budget: cappedBudget,
      usedTokens,
    });
    assert.equal(cappedDirector.tokens <= expectedCap, true);
    assert.equal(cappedBudget.fits(usedTokens, cappedDirector.text), true);
    assert.equal(cappedDirector.indexedTerms.length < 3, true);

    const zeroRemainingResult = GlossaryMatcher.selectForDirector({
      entries,
      haystackText: Fixture.HaystackCombined,
      budget: createBudget(100, 1),
      usedTokens: 100,
    });
    assert.equal(zeroRemainingResult.text, Fixture.EmptyText);
    assert.equal(zeroRemainingResult.tokens, 0);
    assert.deepEqual(zeroRemainingResult.alwaysIds, []);
    assert.deepEqual(zeroRemainingResult.matchedIds, []);
    assert.deepEqual(zeroRemainingResult.indexedTerms, []);

    const unmatchedOnlyNarrator = GlossaryMatcher.selectForNarrator({
      entries: [entries[4]],
      haystackText: Fixture.HaystackNoMatch,
      budget: unlimitedBudget,
      usedTokens: 0,
    });
    assert.equal(unmatchedOnlyNarrator.text, Fixture.EmptyText);
    assert.equal(unmatchedOnlyNarrator.tokens, 0);
  });
});

describe('HistoryWindow cross-scene headers', () => {
  it('emits deduplicated scene headers on transitions, handles null and partial sceneStateAfter, and budgets headers accurately', () => {
    const windowSettings = HistoryWindow.Settings;
    const turns = [
      {
        seq: 1,
        sceneNumber: 1,
        sceneStateAfter: {
          location: Fixture.LocationNorthGate,
          day: 1,
          timeLabel: Fixture.TimeMorning,
        },
        beats: [{ seq: 1, speakerName: Fixture.SpeakerPlayer, text: Fixture.BeatStepArch }],
      },
      {
        seq: 2,
        sceneNumber: 1,
        sceneStateAfter: {
          location: Fixture.LocationNorthGate,
          day: 1,
          timeLabel: Fixture.TimeMorning,
        },
        beats: [{ seq: 1, speakerName: Fixture.SpeakerNarrator, text: Fixture.BeatFrostGate }],
      },
      {
        seq: 3,
        sceneNumber: 2,
        sceneStateAfter: null,
        beats: [{ seq: 1, speakerName: Fixture.SpeakerPlayer, text: Fixture.BeatCrossStream }],
      },
      {
        seq: 4,
        sceneNumber: 3,
        sceneStateAfter: {
          location: Fixture.LocationForestRoad,
          day: 2,
          timeLabel: Fixture.EmptyText,
        },
        beats: [{ seq: 1, speakerName: Fixture.SpeakerNarrator, text: Fixture.BeatPinesLane }],
      },
      {
        seq: 5,
        sceneNumber: 4,
        sceneStateAfter: {
          location: Fixture.EmptyText,
          day: 2,
          timeLabel: Fixture.TimeDusk,
        },
        beats: [{ seq: 1, speakerName: Fixture.SpeakerPlayer, text: Fixture.BeatMakeCamp }],
      },
    ];

    const sceneOneHeader = `${windowSettings.SceneHeaderOpen}1${windowSettings.SceneHeaderDetailSeparator}${Fixture.LocationNorthGate}${windowSettings.SceneHeaderPartSeparator}${windowSettings.DayPrefix}1${windowSettings.TimePartSeparator}${Fixture.TimeMorning}${windowSettings.SceneHeaderClose}`;
    const sceneTwoHeader = `${windowSettings.SceneHeaderOpen}2${windowSettings.SceneHeaderClose}`;
    const sceneThreeHeader = `${windowSettings.SceneHeaderOpen}3${windowSettings.SceneHeaderDetailSeparator}${Fixture.LocationForestRoad}${windowSettings.SceneHeaderPartSeparator}${windowSettings.DayPrefix}2${windowSettings.SceneHeaderClose}`;
    const sceneFourHeader = `${windowSettings.SceneHeaderOpen}4${windowSettings.SceneHeaderDetailSeparator}${windowSettings.DayPrefix}2${windowSettings.TimePartSeparator}${Fixture.TimeDusk}${windowSettings.SceneHeaderClose}`;

    const turnOneLine = `${Fixture.SpeakerPlayer}${windowSettings.SpeakerSeparator}${Fixture.BeatStepArch}`;
    const turnTwoLine = `${Fixture.SpeakerNarrator}${windowSettings.SpeakerSeparator}${Fixture.BeatFrostGate}`;
    const turnThreeLine = `${Fixture.SpeakerPlayer}${windowSettings.SpeakerSeparator}${Fixture.BeatCrossStream}`;
    const turnFourLine = `${Fixture.SpeakerNarrator}${windowSettings.SpeakerSeparator}${Fixture.BeatPinesLane}`;
    const turnFiveLine = `${Fixture.SpeakerPlayer}${windowSettings.SpeakerSeparator}${Fixture.BeatMakeCamp}`;

    const fullWindow = HistoryWindow.build({
      turns,
      characterId: null,
      maxTurns: 10,
      budget: createBudget(null, 1),
      usedTokens: 0,
      includeSceneHeaders: true,
    });
    assert.equal(fullWindow.turnCount, 5);
    assert.equal(
      fullWindow.text,
      [
        sceneOneHeader,
        turnOneLine,
        turnTwoLine,
        sceneTwoHeader,
        turnThreeLine,
        sceneThreeHeader,
        turnFourLine,
        sceneFourHeader,
        turnFiveLine,
      ].join(Fixture.LineSeparator),
    );

    const withoutHeaders = HistoryWindow.build({
      turns,
      characterId: null,
      maxTurns: 10,
      budget: createBudget(null, 1),
      usedTokens: 0,
    });
    assert.equal(withoutHeaders.text.includes(windowSettings.SceneHeaderOpen), false);
    assert.equal(withoutHeaders.turnCount, 5);

    const lastTurnOnlyText = [sceneFourHeader, turnFiveLine].join(Fixture.LineSeparator);
    const lastTwoNoSecondHeader = [turnFourLine, sceneFourHeader, turnFiveLine].join(Fixture.LineSeparator);
    const lastTwoWithHeaders = [sceneThreeHeader, turnFourLine, sceneFourHeader, turnFiveLine].join(Fixture.LineSeparator);

    const headerAwareBudget = createBudget(lastTwoNoSecondHeader.length, 1);
    assert.equal(lastTwoNoSecondHeader.length < lastTwoWithHeaders.length, true);
    const budgetedResult = HistoryWindow.build({
      turns,
      characterId: null,
      maxTurns: 10,
      budget: headerAwareBudget,
      usedTokens: 0,
      includeSceneHeaders: true,
    });
    assert.equal(budgetedResult.turnCount, 1);
    assert.equal(budgetedResult.text, lastTurnOnlyText);
    assert.equal(budgetedResult.tokens <= headerAwareBudget.limitTokens, true);

    assert.throws(
      () => HistoryWindow.build({
        turns,
        maxTurns: 5,
        budget: createBudget(null, 1),
        includeSceneHeaders: Fixture.InvalidBooleanFlag,
      }),
      TypeError,
    );
  });
});
