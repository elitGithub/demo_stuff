import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { CampaignLines } from '../src/engine/CampaignLines.mjs';
import { CampaignTypeProfile } from '../src/engine/CampaignTypeProfile.mjs';
import { ContentGuidance } from '../src/engine/ContentGuidance.mjs';
import { Director } from '../src/engine/Director.mjs';
import { DirectorInitiativeGuidance } from '../src/engine/DirectorInitiativeGuidance.mjs';
import { EncounterNpcRoster } from '../src/engine/EncounterNpcRoster.mjs';
import { EncounterRoller } from '../src/engine/EncounterRoller.mjs';
import { PlayerBeatKind } from '../src/engine/enums/PlayerBeatKind.mjs';
import { GlossaryMatcher } from '../src/engine/GlossaryMatcher.mjs';
import { HistoryWindow } from '../src/engine/HistoryWindow.mjs';
import { Narrator } from '../src/engine/Narrator.mjs';
import { OpeningTurnParser } from '../src/engine/OpeningTurnParser.mjs';
import { PlayerMessageReader } from '../src/engine/PlayerMessageReader.mjs';
import { PlayerOverrules } from '../src/engine/PlayerOverrules.mjs';
import { ProseDials } from '../src/engine/ProseDials.mjs';
import { ProseGuidance } from '../src/engine/ProseGuidance.mjs';
import { RequestBudget } from '../src/engine/RequestBudget.mjs';
import { RuleLines } from '../src/engine/RuleLines.mjs';
import { SpeakerLabel } from '../src/engine/SpeakerLabel.mjs';
import { StreetLifeDealer } from '../src/engine/StreetLifeDealer.mjs';
import { TagBlock } from '../src/engine/TagBlock.mjs';
import { TagReader } from '../src/engine/TagReader.mjs';
import { ToneBlock } from '../src/engine/ToneBlock.mjs';
import { TurnEngine } from '../src/engine/TurnEngine.mjs';
import { WorldStateSlice } from '../src/engine/WorldStateSlice.mjs';
import { ContentRefusalError } from '../src/openrouter/ContentRefusalError.mjs';
import { ModelAvailability } from '../src/openrouter/ModelAvailability.mjs';
import { ModelAvailabilityService } from '../src/openrouter/ModelAvailabilityService.mjs';
import { OpenRouterClient } from '../src/openrouter/OpenRouterClient.mjs';
import { ReplyLogAction } from '../src/openrouter/ReplyLogAction.mjs';
import { ScribeService } from '../src/scribe/ScribeService.mjs';
import { EncounterConfig } from '../src/store/EncounterConfig.mjs';
import { CampaignType } from '../src/store/enums/CampaignType.mjs';
import { AmbienceCadence } from '../src/store/enums/AmbienceCadence.mjs';
import { BusyLevel } from '../src/store/enums/BusyLevel.mjs';
import { CharacterTier } from '../src/store/enums/CharacterTier.mjs';
import { ContentCeiling } from '../src/store/enums/ContentCeiling.mjs';
import { DirectorInitiative } from '../src/store/enums/DirectorInitiative.mjs';
import { EncounterNpcPresence } from '../src/store/enums/EncounterNpcPresence.mjs';
import { EntityRefKind } from '../src/store/enums/EntityRefKind.mjs';
import { RelationshipFacetKind } from '../src/store/enums/RelationshipFacetKind.mjs';
import { RelationshipFacetStrength } from '../src/store/enums/RelationshipFacetStrength.mjs';
import { WorldStateVisibility } from '../src/store/enums/WorldStateVisibility.mjs';
import { PovTightness } from '../src/store/enums/PovTightness.mjs';
import { ProseDensity } from '../src/store/enums/ProseDensity.mjs';
import { ProsePov } from '../src/store/enums/ProsePov.mjs';
import { ProseTense } from '../src/store/enums/ProseTense.mjs';
import { ReasoningEffort } from '../src/store/enums/ReasoningEffort.mjs';
import { RefusalPolicy } from '../src/store/enums/RefusalPolicy.mjs';
import { ReplyLength } from '../src/store/enums/ReplyLength.mjs';
import { RuleStage } from '../src/store/enums/RuleStage.mjs';
import { SceneSetting } from '../src/store/enums/SceneSetting.mjs';
import { SceneStyle } from '../src/store/enums/SceneStyle.mjs';
import { SceneType } from '../src/store/enums/SceneType.mjs';
import { ShowTell } from '../src/store/enums/ShowTell.mjs';
import { SpeakerType } from '../src/store/enums/SpeakerType.mjs';
import { TimeCause } from '../src/store/enums/TimeCause.mjs';
import { TimeOfDay } from '../src/store/enums/TimeOfDay.mjs';
import { TurnDuration } from '../src/store/enums/TurnDuration.mjs';
import { TurnMode } from '../src/store/enums/TurnMode.mjs';
import { TurnRole } from '../src/store/enums/TurnRole.mjs';
import { TurnSize } from '../src/store/enums/TurnSize.mjs';
import { VocabularyRegister } from '../src/store/enums/VocabularyRegister.mjs';
import { SqliteStore } from '../src/store/SqliteStore.mjs';
import { AuthorityLine } from './support/AuthorityLine.mjs';
import { CampaignRuleText } from './support/CampaignRuleText.mjs';
import { ClockPromptText } from './support/ClockPromptText.mjs';
import { HistoryMessageText } from './support/HistoryMessageText.mjs';
import { NarratorMessageShape } from './support/NarratorMessageShape.mjs';
import { RandomSequence } from './support/RandomSequence.mjs';

const Fixture = Object.freeze({
  EmptyText: '',
  BlankSpaces: '   ',
  LineSeparator: '\n',
  NoTimeRollOdds: 0,
  DoubleHyphen: '--',
  EnsembleSlots: Object.freeze(['director', 'composer', 'main', 'recurring', 'scribe']),
  SoloSlots: Object.freeze(['director', 'composer']),
  InvalidCampaignTypes: Object.freeze(['unknown', '__proto__', 'toString', null, undefined, 42]),
  UnknownCampaignTypePattern: /Unknown CampaignType/,
  InvalidEncounterRollValues: Object.freeze([undefined, 7, true, Object.freeze({}), Object.freeze([])]),
  EncounterRollFieldsPattern: /targetKind and stance as a string or null/,
  EncounterRollPlausibilityPattern: /boolean plausibilityRequired field/,
  EncounterRollSlotsPattern: /Solo encounterRoll must include a slots array/,
  EncounterConfigPattern: /encounterConfig must be a plain object/,
  PlausibilityRequiredJson: '"plausibilityRequired":true',
  InvalidSlotsValues: Object.freeze([Object.freeze({}), 'slots', 7, null]),
  EncounterRollIdle: Object.freeze({
    triggered: false,
    forced: false,
    plausibilityRequired: false,
    targetKind: null,
    stance: null,
    slots: Object.freeze([]),
    groupCount: 0,
    additionalCount: 0,
  }),
  EncounterRollNoSlots: Object.freeze({
    triggered: false,
    forced: false,
    plausibilityRequired: false,
    targetKind: null,
    stance: null,
  }),
  EncounterRollMissingPlausibility: Object.freeze({
    triggered: false,
    forced: false,
    targetKind: null,
    stance: null,
    slots: Object.freeze([]),
  }),
  EncounterRollMissingTargetKind: Object.freeze({
    triggered: false,
    forced: false,
    plausibilityRequired: false,
    stance: null,
  }),
  EncounterRollMissingStance: Object.freeze({
    triggered: false,
    forced: false,
    plausibilityRequired: false,
    targetKind: null,
  }),
  EncounterRollHeader: 'ENCOUNTER ROLL:',
  TargetKindNullJson: '"targetKind":null',
  StanceNullJson: '"stance":null',
  InvalidAliasesValues: Object.freeze([undefined, null, 'not-an-array', 7, Object.freeze({})]),
  AliasesArrayPattern: /aliases must be an array/,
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
  BeatLongArch: 'I step through the old stone arch and look for the guard captain who sent for me.',
  NullSceneText: 'null',
  MemoryDbPath: ':memory:',
  FakeApiKey: 'sk-test-solo-engine-key',
  ModelDirector: 'openai/gpt-4.1-mini',
  ModelComposer: 'openai/gpt-4.1',
  ModelMain: 'openai/gpt-4.1-main',
  ModelRecurring: 'openai/gpt-4.1-recurring',
  ModelScribe: 'openai/gpt-4.1-scribe',
  ModelOverrideGood: 'anthropic/claude-3.7-sonnet',
  ModelOverrideUnserved: 'vendor/dead-model',
  ModelOverrideUnchecked: 'vendor/unchecked-model',
  ModelOverrideInvalid: 'not a valid model id',
  CheckedTimestamp: '2026-12-01T12:00:00.000Z',
  UncheckedReason: 'timeout',
  StreamEntryType: 'stream',
  ContentTypeHeader: 'content-type',
  ContentTypeSse: 'text/event-stream',
  ContentTypeJson: 'application/json',
  FinishStop: 'stop',
  DoneFrame: 'data: [DONE]\n\n',
  InputPlayerTag: '<input>player</input>',
  WorldDefaultModernKey: 'modern_day',
  WorldDefaultMoneyTerm: 'World default: Money',
  InputNarratorTag: '<input>narrator</input>',
  EncounterNoTag: '<encounter accepted="no"></encounter>',
  RemoteEmptyTag: '<remote></remote>',
  SceneChangedNo: 'no',
  SceneChangedYes: 'yes',
  SoloCampaignTitle: 'Iron Border Solo',
  EnsembleCampaignTitle: 'Iron Border Ensemble',
  CampaignPremise: 'A frostbitten frontier where orc mercenaries and elf scouts share the road.',
  CampaignStyleNotes: 'Taut third-person prose with crisp sensory detail.',
  PlayerSlug: 'rowan',
  PlayerName: 'Rowan',
  PlayerAlias: 'Ranger Rowan',
  PlayerAge: '28',
  PlayerHair: 'Dark brown',
  RemovedSceneLine: 'Describe the scene.',
  UnnamedMoveRowan: 'the direct answer or reaction to Rowan\'s latest move',
  PlayerPersonality: 'Measured frontier tracker.',
  NpcSlugLize: 'lize',
  NpcNameLize: 'Lize',
  HandleOrcTwo: 'orc-2',
  HandleElfTwo: 'elf-2',
  NameBrug: 'Brug',
  NameSera: 'Sera',
  NameFael: 'Fael',
  NameGrokRenamed: 'Grok',
  AppearanceOrcTwo: 'Broad shoulders, notched axe, fur mantle',
  AppearanceElfTwo: 'Ash-blond hair, leather jerkin, twin daggers',
  PlayerActionFourApproaching: 'I step onto the stone bridge and spot two orcs and two elves approaching.',
  PlayerActionZeroChars: 'Wind sweeps across the empty bridge as dusk settles.',
  PlayerActionMiss: 'I check the lantern oil and listen to the river.',
  PlayerActionTurnTwo: 'I greet Grok and ask why they hold the crossing.',
  PlayerActionLeaveBridge: 'I leave the bridge behind and head down the forest road with Lyra.',
  PlayerActionReturnGrok: 'At the bend in the road, Grok catches up to us.',
  PlayerActionRedTide: 'I scan the bay from the bridge parapet.',
  PlayerActionEnsembleGlossary: 'I step into the courtyard and salute.',
  EditedBeatText: 'Edited solo narration text.',
  WizardOpeningMessage: 'Mist clings to the timber arch of the North Gate bridge.',
  WizardContextLength: 8000,
  WizardCallCount: 4,
  OpeningHistoryLength: 2,
  SecondTurnHistoryLength: 4,
  MinimumHistoryLength: 2,
  SituationBridgeFour: 'Four travelers converge on the North Gate bridge.',
  SituationCrossingTalk: 'Grok lowers his blade and parleys on the bridge.',
  SituationForestRoad: 'Rowan and Lyra march down the Forest Road.',
  SituationGrokReturns: 'Grok jogs up the road to rejoin the parley.',
  SituationBayWatch: 'The bay water turns crimson near the viaduct.',
  NarratorDirFour: 'Describe the two orcs and two elves stepping onto the bridge and trading guarded greetings.',
  NarratorDirMutate: 'Have Grok answer gruffly while leaning on his axe.',
  NarratorDirSceneChange: 'Describe leaving the gate behind and walking onto the pine-lined Forest Road with Lyra.',
  NarratorDirReturn: 'Describe Grok catching up along the road.',
  NarratorDirRedTide: 'Have the patrol warn that the Red Tide is rolling into the bay tonight.',
  NarratorDirEnsemble: 'Describe the courtyard under the Iron Law.',
  NarrationFour: 'Two burly orcs and two lean elves halt at the arch, hands resting on hilts.',
  NarrationZeroChars: 'Cold mist curls around the empty stonework.',
  NarrationMissed: 'The lantern flame steadies against the river draft.',
  NarrationTurnTwo: 'Grok grunts, his scarred jaw flexing as he lowers his blade.',
  NarrationSceneTwo: 'Frost crunches beneath boots as the Forest Road opens ahead with Lyra at Rowan\'s side.',
  NarrationReturn: 'Grok jogs up the Forest Road, breathing mist into the dawn air.',
  NarrationRedTide: 'A scout points toward the bay as the Red Tide glows dull crimson.',
  NarrationRegenAlt: 'Regenerated outcome where Grok waves Rowan across peacefully.',
  NarrationEnsemble: 'Snow falls across the courtyard where the Iron Law holds.',
  UntaggedDirectorMiss: 'Just keep the scene quiet and let the river flow.',
  StatusParley: 'Leaning on his axe and talking',
  StatusRoadMarch: 'Walking beside Rowan',
  StatusCatchingUp: 'Catching his breath on the road',
  DemeanorGuarded: 'Guarded',
  TimeDawn: 'Dawn',
  StoryTimeOvernightTag: '<time cause="story">next morning after camping overnight</time>',
  PlayerSectionMarker: 'PLAYER CHARACTER:',
  PlayerTagOpen: '<player>',
  SceneStateTagOpen: '<scene_state>',
  ActiveEncountersTagOpen: '<active_encounters>',
  GlossaryTagOpen: '<glossary>',
  DepartedEncountersTagOpen: '<departed_encounters>',
  StoryStateTagOpen: '<story_state>',
  RecentTurnsMarker: 'RECENT TURNS:',
  DoubleActiveOpen: '<active_encounters>\n<active_encounters>',
  DoubleGlossaryOpen: '<glossary>\n<glossary>',
  MissingDirectorModelError: 'Director model is not configured.',
  ScribeForbiddenError: 'Scribe must not be called in solo mode.',
  PedantForbiddenError: 'Pedant must not be called in solo mode.',
  MandatoryOverflowPattern: /Mandatory prompt exceeds context budget/,
  RefusedPattern: /Refused:/,
  NotValidModelPattern: /not a valid OpenRouter model ID/,
  NotServedPattern: /not served by any OpenRouter provider/,
  ForcedRelationAttracted: 'Friendly + attracted to the player',
  ForcedRelationHostile: 'Hostile',
  ForcedRulePrefix: 'Forced encounter disposition: every newly arriving encounter NPC or walk-on starts with this attitude toward the player unless the player explicitly overrides it:',
  NarratorForcedRulePrefix: 'Forced encounter disposition: Every newly arriving encounter NPC or walk-on starts with this attitude toward',
  NarratorAgencyMarker: 'Player agency: Write only the world, environment, and NPCs',
  EnsemblePlayerAgencyRulePrefix: '14. Player agency:',
  EnsembleForcedRulePrefix: '16. Forced encounter disposition:',
  SoloDirectorCanonRule: 'Player-written NPC or walk-on lines in CURRENT TURN INPUT are established canon already spoken or performed; never undo or contradict them, and direct the scene forward from them.',
  SoloNarratorCanonRule: `4. Continuity & canon: Treat <glossary>, <scene_state>, and <active_encounters> as binding canon; never alter an active NPC's locked species, gender, age, appearance, or core manner, wants, and limit unless the player overrides them. Follow player-established facts, ${SpeakerLabel.PlayerNarratorName}: lines, walk-on lines, and OOC notes without contradiction. Never repeat or summarize what the player just wrote—pick up immediately with what happens next.`,
  SoloNarratorAgencyRule: 'Player agency: Write only the world, environment, and NPCs—leave the player character\'s dialogue, choices, actions, and inner thoughts to the player. You may refer to the player character naturally when NPCs look at, address, or act toward the player character, and stop at a clear opening for the player to act next.',
  BannedBreathingFragment: 'involuntary breathing-level',
  LongForcedRelationChar: 'F',
  HistorySamplePrefix: 'History turn marker #',
  NarratorMixedCase: 'nArRaToR',
  TabChar: '\t',
  ParserPlayerId: 'player-1',
  ParserPlayerName: 'Frost',
  ParserPlayerAlias: 'Ranger Frost',
  ParserCastId: 'cast-1',
  ParserCastName: 'Elara',
  ParserCastAlias: 'Red Hawk',
  ParserNpcHandleOrc: 'orc-1',
  ParserNpcHandleScout: 'scout-1',
  ParserNpcNameTalia: 'Talia',
  ParserWalkOnStranger: 'Stranger',
  ParserLowerLyraId: 'cast-lower',
  ParserUpperLyraId: 'cast-upper',
  ParserLowerLyraName: 'lyra',
  ParserUpperLyraName: 'Lyra',
  ParserAmbiguousAlias: 'Shadow',
  EnsembleSeedOverflow: 5,
});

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

/**
 * @param {string} text
 * @returns {ReadableStream<Uint8Array>}
 */
function buildSoloSseStream(text) {
  const encoder = new TextEncoder();
  const frames = [
    `data: ${JSON.stringify({ choices: [{ delta: { content: text } }] })}\n\n`,
    `data: ${JSON.stringify({
      choices: [{ delta: {}, finish_reason: Fixture.FinishStop }],
      usage: { prompt_tokens: 120, completion_tokens: 45, cost: 0.0012 },
    })}\n\n`,
    Fixture.DoneFrame,
  ];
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
 * @param {ReadonlyArray<{type?: string, text: string}>} handlers
 * @param {SqliteStore | null} [store]
 * @returns {{client: OpenRouterClient, calls: Array<{payload: object, wirePayload: object}>}}
 * @throws {Error}
 */
function createScriptedOpenRouterClient(handlers, store = null) {
  const queue = [...handlers];
  const calls = [];
  const client = new OpenRouterClient({
    apiKeyProvider: () => Fixture.FakeApiKey,
    retryOptions: {
      delaysMs: [0],
      wait: async () => {},
    },
    onSpend: store === null ? null : (spendDto) => store.recordSpend(spendDto),
    fetchImpl: async (url, init) => {
      const wirePayload = JSON.parse(init.body);
      const payload = Array.isArray(wirePayload.messages)
        ? {
            ...wirePayload,
            messages: wirePayload.messages.map((messageEntry) => ({
              ...messageEntry,
              content: OpenRouterClient.flattenMessageContent(messageEntry.content),
            })),
          }
        : wirePayload;
      calls.push({ payload, wirePayload });
      const entry = queue.shift();
      if (entry === undefined) {
        throw new Error(`Unexpected OpenRouter call at index ${calls.length - 1}.`);
      }
      if (entry.type === Fixture.StreamEntryType) {
        return new Response(buildSoloSseStream(entry.text), {
          status: 200,
          headers: { [Fixture.ContentTypeHeader]: Fixture.ContentTypeSse },
        });
      }
      return new Response(
        JSON.stringify({
          choices: [{ message: { content: entry.text }, finish_reason: Fixture.FinishStop }],
          usage: { prompt_tokens: 110, completion_tokens: 35, cost: 0.0011 },
        }),
        { status: 200, headers: { [Fixture.ContentTypeHeader]: Fixture.ContentTypeJson } },
      );
    },
  });
  return { client, calls };
}

/**
 * @param {Record<string, number | null>} [contextLengths]
 * @returns {{contextLength: (modelId: string) => number | null}}
 */
function createCatalogStub(contextLengths = {}) {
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
 * @param {string} narrationBody
 * @returns {{type: string, text: string}}
 */
function buildNarrationStream(narrationBody) {
  const tagName = Narrator.Settings.Tag.Narration;
  return {
    type: Fixture.StreamEntryType,
    text: `<${tagName}>${narrationBody}</${tagName}>`,
  };
}

/**
 * @param {Partial<Record<string, string>>} [models]
 * @returns {SqliteStore}
 * @throws {Error}
 */
function createSoloStore(models = {}) {
  const store = new SqliteStore(Fixture.MemoryDbPath);
  store.updateSettings({
    pedantEnabled: true,
    models: {
      director: Fixture.ModelDirector,
      composer: Fixture.ModelComposer,
      main: Fixture.EmptyText,
      recurring: Fixture.EmptyText,
      scribe: Fixture.EmptyText,
      ...models,
    },
  });
  return store;
}

/**
 * @returns {{throwingScribe: object, throwingPedant: object}}
 * @throws {Error}
 */
function createForbiddenSoloServices() {
  const throwingScribe = {
    /**
     * @returns {never}
     * @throws {Error}
     */
    loadState() {
      throw new Error(Fixture.ScribeForbiddenError);
    },
    /**
     * @returns {Promise<never>}
     * @throws {Error}
     */
    async updateMemory() {
      throw new Error(Fixture.ScribeForbiddenError);
    },
  };

  const throwingPedant = {
    /**
     * @returns {Promise<never>}
     * @throws {Error}
     */
    async checkTurn() {
      throw new Error(Fixture.PedantForbiddenError);
    },
    /**
     * @returns {ReadonlyArray<object>}
     */
    reassessTurnFindings() {
      return [];
    },
  };

  return { throwingScribe, throwingPedant };
}

/**
 * @param {{withPlayer?: boolean, publicOdds?: number, privateOdds?: number, timeRollOdds?: number, encounterConfig?: object, models?: Partial<Record<string, string>>}} [options]
 * @returns {{store: SqliteStore, campaign: object, player: object | null, throwingScribe: object, throwingPedant: object}}
 * @throws {Error}
 */
function createSoloWorld({
  withPlayer = true,
  publicOdds = 0,
  privateOdds = 0,
  timeRollOdds = Fixture.NoTimeRollOdds,
  encounterConfig = Fixture.SoloEncounterConfig,
  models = {},
} = {}) {
  const store = createSoloStore(models);

  const campaign = store.createCampaign({
    title: Fixture.SoloCampaignTitle,
    campaignType: CampaignType.Solo,
    premise: Fixture.CampaignPremise,
    styleNotes: Fixture.CampaignStyleNotes,
    encounterConfig,
    encounterPublicOdds: publicOdds,
    encounterPrivateOdds: privateOdds,
    timeRollOdds,
    sceneState: {
      sceneNumber: 1,
      day: 1,
      timeLabel: Fixture.TimeMorning,
      location: Fixture.LocationNorthGate,
      sceneType: SceneType.Public,
      presentIds: [],
      remoteIds: [],
      offscreenNotes: {},
      activeWalkOns: [],
    },
  });

  let player = null;
  if (withPlayer) {
    player = store.createCharacter(campaign.id, {
      slug: Fixture.PlayerSlug,
      name: Fixture.PlayerName,
      aliases: [Fixture.PlayerAlias],
      isPlayer: true,
      tier: CharacterTier.Main,
      card: {
        age: Fixture.PlayerAge,
        hair: Fixture.PlayerHair,
        personalitySummary: Fixture.PlayerPersonality,
      },
    });
    store.updateCampaign(campaign.id, { playerCharacterId: player.id });
  }

  const { throwingScribe, throwingPedant } = createForbiddenSoloServices();

  return {
    store,
    campaign: store.getCampaign(campaign.id),
    player,
    throwingScribe,
    throwingPedant,
  };
}

/**
 * @returns {{store: SqliteStore, campaign: object, player: object}}
 * @throws {Error}
 */
function createEnsembleWorld() {
  const store = new SqliteStore(Fixture.MemoryDbPath);
  const campaign = store.createCampaign({
    title: Fixture.EnsembleCampaignTitle,
    campaignType: CampaignType.Ensemble,
    premise: Fixture.CampaignPremise,
    styleNotes: Fixture.CampaignStyleNotes,
    timeRollOdds: Fixture.NoTimeRollOdds,
    sceneState: {
      sceneNumber: 1,
      day: 1,
      timeLabel: Fixture.TimeMorning,
      location: Fixture.LocationNorthGate,
      sceneType: SceneType.Public,
      presentIds: [],
      remoteIds: [],
      offscreenNotes: {},
      activeWalkOns: [],
    },
  });
  const player = store.createCharacter(campaign.id, {
    slug: Fixture.PlayerSlug,
    name: Fixture.PlayerName,
    isPlayer: true,
    tier: CharacterTier.Main,
  });
  store.updateCampaign(campaign.id, {
    sceneState: {
      ...store.getCampaign(campaign.id).sceneState,
      presentIds: [player.id],
    },
  });
  return { store, campaign: store.getCampaign(campaign.id), player };
}

/**
 * @param {{campaign: object, player: object, client: OpenRouterClient}} context
 * @param {Partial<Record<string, unknown>>} [overrides]
 * @returns {object}
 * @throws {TypeError}
 */
function buildSoloPlanTurnOptions(context, overrides = {}) {
  return {
    campaign: context.campaign,
    characters: [context.player],
    preState: context.campaign.sceneState,
    recentTurns: [],
    turnInput: Fixture.PlayerActionMiss,
    mode: TurnMode.Normal,
    encounterRoll: Fixture.EncounterRollIdle,
    model: Fixture.ModelDirector,
    client: context.client,
    ...overrides,
  };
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
      usesEncounterNpcs: true,
      usesSoloEncounterSlots: false,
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
      usesSoloEncounterSlots: true,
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
      groupCount: 0,
      additionalCount: 0,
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
      random: RandomSequence.of([0.25]),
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
      random: RandomSequence.of([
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
      plausibilityRequired: true,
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
      groupCount: 2,
      additionalCount: 0,
    });

    const forcedEnemy = EncounterRoller.rollSoloEncounter({
      mode: TurnMode.Encounter,
      sceneType: SceneType.Private,
      publicOdds: 0,
      privateOdds: 0,
      encounterConfig: Fixture.EmptyTraitConfig,
      random: RandomSequence.of([0.5, 0.0]),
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
      groupCount: 2,
      additionalCount: 0,
    });

    const forcedFriendly = EncounterRoller.rollSoloEncounter({
      mode: TurnMode.Encounter,
      sceneType: SceneType.Public,
      publicOdds: 0,
      privateOdds: 0,
      encounterConfig: Fixture.EmptyTraitConfig,
      random: RandomSequence.of([0.0, 0.4]),
    });
    assert.equal(forcedFriendly.stance, Fixture.StanceFriendly);

    const forcedChatter = EncounterRoller.rollSoloEncounter({
      mode: TurnMode.Encounter,
      sceneType: SceneType.Public,
      publicOdds: 0,
      privateOdds: 0,
      encounterConfig: Fixture.EmptyTraitConfig,
      random: RandomSequence.of([0.0, 0.8]),
    });
    assert.equal(forcedChatter.stance, Fixture.StanceChatter);

    const ensembleRoll = EncounterRoller.rollEncounter({
      mode: TurnMode.Normal,
      sceneType: SceneType.Public,
      publicOdds: 2,
      privateOdds: 10,
      absentCast: [],
      random: RandomSequence.of([0.1, 0.5, 0.1]),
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

  it('preserves active NPCs across sceneChanged unless explicitly left, handles npcReturns, npcUpdates locking/active-only, and npcLeaves', () => {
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
    assert.equal(orcAfter.active, true);
    assert.equal(orcAfter.leftTurnSeq, null);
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
      [Fixture.HandleElfOne],
    );

    const departedUpdateAttempt = EncounterNpcRoster.applyPlan({
      preNpcs: sceneTransition.nextNpcs,
      plan: {
        npcUpdates: [
          {
            handle: Fixture.HandleElfOne,
            status: Fixture.StatusDepartedIgnoredHandle,
          },
          {
            name: Fixture.NameLyra,
            status: Fixture.StatusDepartedIgnoredName,
          },
        ],
      },
      sceneNumber: 2,
      turnSeq: 9,
      nowIso: Fixture.TimestampLater,
    });
    const elfStillDeparted = departedUpdateAttempt.nextNpcs.find((npc) => npc.id === Fixture.NpcIdTwo);
    assert.equal(elfStillDeparted.active, false);
    assert.equal(elfStillDeparted.status, Fixture.StatusRetreated);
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

  it('deduplicates active and departed named npc_add records while preserving distinct and unnamed adds', () => {
    const DEDUP_SUITE = Object.freeze({
      IdStudentOne: 'dedup-student-1',
      IdCeoOne: 'dedup-ceo-1',
      IdShaked: 'dedup-shaked',
      IdAliceOne: 'dedup-alice-1',
      IdMerchantOne: 'dedup-merchant-1',
      IdMerchantTwo: 'dedup-merchant-2',
      HandleStudentOne: 'student1',
      HandleTalia: 'talia',
      HandleTaliaCopy: 'talia-copy',
      HandleCeoOne: 'ceo1',
      HandleCeoOneSecond: 'ceo1-2',
      HandleShaked: 'shaked',
      HandleShakedAlt: 'shaked-alt',
      HandleAliceOne: 'alice1',
      HandleAliceOneSecond: 'alice1-2',
      HandleMerchantOne: 'merchant-1',
      HandleMerchantTwo: 'merchant-2',
      HandleMerchantNew: 'merchant-new',
      NameTalia: 'Talia',
      NameCeo: 'CEO',
      NameShakedFull: 'Shaked Bar-Sinai',
      NameShakedFirst: 'Shaked',
      NameAlice: 'Alice',
      NameAl: 'Al',
      NameMerchant: 'Merchant',
      AppearanceStudentOne: 'Auburn ponytail, silver hoop earrings',
      AppearanceCeoOne: 'Charcoal pinstripe suit, platinum watch',
      AppearanceIgnoredOverride: 'Neon tracksuit override',
      RoleStudent: 'Classmate',
      RoleExecutive: 'Chief Executive',
      RoleMerchant: 'Trader',
      DemeanorWarm: 'Warm',
      DemeanorPlayful: 'Playful',
      StatusTexting: 'Texting',
      StatusLaughing: 'Laughing',
      StatusArrived: 'At the doorway',
      SceneOne: 1,
      SceneTwo: 2,
      TurnTwo: 2,
      TurnSix: 6,
      TurnSeven: 7,
      ZeroCount: 0,
      OneCount: 1,
      ThreeCount: 3,
    });

    const departedReactivation = EncounterNpcRoster.applyPlan({
      preNpcs: [
        buildNpcRow({
          id: DEDUP_SUITE.IdStudentOne,
          handle: DEDUP_SUITE.HandleStudentOne,
          name: DEDUP_SUITE.NameTalia,
          species: Fixture.HumanLabel,
          gender: Fixture.FemaleLabel,
          age: Fixture.EarlyTwentiesLabel,
          appearance: DEDUP_SUITE.AppearanceStudentOne,
          role: DEDUP_SUITE.RoleStudent,
          active: false,
          leftTurnSeq: DEDUP_SUITE.TurnTwo,
          updatedAt: Fixture.TimestampEarly,
        }),
        buildNpcRow({
          id: DEDUP_SUITE.IdCeoOne,
          handle: DEDUP_SUITE.HandleCeoOne,
          name: DEDUP_SUITE.NameCeo,
          species: Fixture.HumanLabel,
          gender: Fixture.FemaleLabel,
          age: Fixture.AdultLabel,
          appearance: DEDUP_SUITE.AppearanceCeoOne,
          role: DEDUP_SUITE.RoleExecutive,
          active: false,
          leftTurnSeq: DEDUP_SUITE.TurnTwo,
          updatedAt: Fixture.TimestampEarly,
        }),
        buildNpcRow({
          id: DEDUP_SUITE.IdShaked,
          handle: DEDUP_SUITE.HandleShaked,
          name: DEDUP_SUITE.NameShakedFull,
          species: Fixture.HumanLabel,
          gender: Fixture.FemaleLabel,
          age: Fixture.EarlyTwentiesLabel,
          appearance: Fixture.AppearanceElf,
          active: false,
          leftTurnSeq: DEDUP_SUITE.TurnTwo,
          updatedAt: Fixture.TimestampEarly,
        }),
        buildNpcRow({
          id: DEDUP_SUITE.IdAliceOne,
          handle: DEDUP_SUITE.HandleAliceOne,
          name: DEDUP_SUITE.NameAlice,
          active: false,
          leftTurnSeq: DEDUP_SUITE.TurnTwo,
          updatedAt: Fixture.TimestampEarly,
        }),
      ],
      plan: {
        npcAdds: [
          {
            handle: DEDUP_SUITE.HandleTalia,
            name: DEDUP_SUITE.NameTalia,
            species: Fixture.OrcLabel,
            gender: Fixture.MaleLabel,
            age: Fixture.ElderLabel,
            appearance: DEDUP_SUITE.AppearanceIgnoredOverride,
            status: DEDUP_SUITE.StatusArrived,
          },
          {
            handle: DEDUP_SUITE.HandleCeoOne,
            name: DEDUP_SUITE.NameCeo,
            species: Fixture.ElfLabel,
            appearance: DEDUP_SUITE.AppearanceIgnoredOverride,
          },
          {
            handle: DEDUP_SUITE.HandleShaked,
            name: DEDUP_SUITE.NameShakedFirst,
            demeanor: DEDUP_SUITE.DemeanorWarm,
          },
          {
            handle: DEDUP_SUITE.HandleAliceOne,
            name: DEDUP_SUITE.NameAl,
          },
        ],
      },
      sceneNumber: DEDUP_SUITE.SceneTwo,
      turnSeq: DEDUP_SUITE.TurnSix,
      nowIso: Fixture.TimestampLater,
    });

    assert.equal(
      departedReactivation.nextNpcs.find((npc) => npc.handle === DEDUP_SUITE.HandleTalia),
      undefined,
    );
    assert.equal(
      departedReactivation.nextNpcs.find((npc) => npc.handle === DEDUP_SUITE.HandleCeoOneSecond),
      undefined,
    );
    const reactivatedStudent = departedReactivation.nextNpcs.find((npc) => npc.id === DEDUP_SUITE.IdStudentOne);
    assert.equal(reactivatedStudent.handle, DEDUP_SUITE.HandleStudentOne);
    assert.equal(reactivatedStudent.active, true);
    assert.equal(reactivatedStudent.leftTurnSeq, null);
    assert.equal(reactivatedStudent.species, Fixture.HumanLabel);
    assert.equal(reactivatedStudent.gender, Fixture.FemaleLabel);
    assert.equal(reactivatedStudent.age, Fixture.EarlyTwentiesLabel);
    assert.equal(reactivatedStudent.appearance, DEDUP_SUITE.AppearanceStudentOne);
    assert.equal(reactivatedStudent.status, DEDUP_SUITE.StatusArrived);
    assert.equal(reactivatedStudent.updatedAt, Fixture.TimestampLater);

    const reactivatedCeo = departedReactivation.nextNpcs.find((npc) => npc.id === DEDUP_SUITE.IdCeoOne);
    assert.equal(reactivatedCeo.active, true);
    assert.equal(reactivatedCeo.species, Fixture.HumanLabel);
    assert.equal(reactivatedCeo.appearance, DEDUP_SUITE.AppearanceCeoOne);

    const reactivatedShaked = departedReactivation.nextNpcs.find((npc) => npc.id === DEDUP_SUITE.IdShaked);
    assert.equal(reactivatedShaked.active, true);
    assert.equal(reactivatedShaked.name, DEDUP_SUITE.NameShakedFull);
    assert.equal(reactivatedShaked.demeanor, DEDUP_SUITE.DemeanorWarm);

    const shortPrefixNewNpc = departedReactivation.nextNpcs.find(
      (npc) => npc.handle === DEDUP_SUITE.HandleAliceOneSecond,
    );
    assert.notEqual(shortPrefixNewNpc, undefined);
    assert.equal(shortPrefixNewNpc.name, DEDUP_SUITE.NameAl);
    assert.equal(departedReactivation.nextNpcs.find((npc) => npc.id === DEDUP_SUITE.IdAliceOne).active, false);
    assert.deepEqual(
      departedReactivation.arrivedNpcs.map((npc) => npc.handle),
      [
        DEDUP_SUITE.HandleStudentOne,
        DEDUP_SUITE.HandleCeoOne,
        DEDUP_SUITE.HandleShaked,
        DEDUP_SUITE.HandleAliceOneSecond,
      ],
    );

    const activeDedup = EncounterNpcRoster.applyPlan({
      preNpcs: [
        buildNpcRow({
          id: DEDUP_SUITE.IdShaked,
          handle: DEDUP_SUITE.HandleShaked,
          name: DEDUP_SUITE.NameShakedFirst,
          role: DEDUP_SUITE.RoleStudent,
          demeanor: DEDUP_SUITE.DemeanorWarm,
          status: DEDUP_SUITE.StatusArrived,
          active: true,
          updatedAt: Fixture.TimestampEarly,
        }),
      ],
      plan: {
        npcAdds: [
          {
            handle: DEDUP_SUITE.HandleShakedAlt,
            name: DEDUP_SUITE.NameShakedFirst,
            status: DEDUP_SUITE.StatusTexting,
          },
        ],
      },
      sceneNumber: DEDUP_SUITE.SceneTwo,
      turnSeq: DEDUP_SUITE.TurnSix,
      nowIso: Fixture.TimestampLater,
    });
    assert.equal(activeDedup.nextNpcs.length, DEDUP_SUITE.OneCount);
    assert.equal(activeDedup.arrivedNpcs.length, DEDUP_SUITE.ZeroCount);
    assert.equal(activeDedup.nextNpcs[DEDUP_SUITE.ZeroCount].handle, DEDUP_SUITE.HandleShaked);
    assert.equal(activeDedup.nextNpcs[DEDUP_SUITE.ZeroCount].status, DEDUP_SUITE.StatusTexting);
    assert.equal(activeDedup.nextNpcs[DEDUP_SUITE.ZeroCount].updatedAt, Fixture.TimestampLater);

    const activeNoChange = EncounterNpcRoster.applyPlan({
      preNpcs: activeDedup.nextNpcs,
      plan: {
        npcAdds: [
          {
            handle: DEDUP_SUITE.HandleShakedAlt,
            name: DEDUP_SUITE.NameShakedFirst,
            status: DEDUP_SUITE.StatusTexting,
          },
        ],
      },
      sceneNumber: DEDUP_SUITE.SceneTwo,
      turnSeq: DEDUP_SUITE.TurnSeven,
      nowIso: Fixture.TimestampThird,
    });
    assert.equal(activeNoChange.nextNpcs[DEDUP_SUITE.ZeroCount].updatedAt, Fixture.TimestampLater);

    const ambiguousDeparted = EncounterNpcRoster.applyPlan({
      preNpcs: [
        buildNpcRow({
          id: DEDUP_SUITE.IdMerchantOne,
          handle: DEDUP_SUITE.HandleMerchantOne,
          name: DEDUP_SUITE.NameMerchant,
          role: DEDUP_SUITE.RoleMerchant,
          active: false,
          leftTurnSeq: DEDUP_SUITE.TurnTwo,
        }),
        buildNpcRow({
          id: DEDUP_SUITE.IdMerchantTwo,
          handle: DEDUP_SUITE.HandleMerchantTwo,
          name: DEDUP_SUITE.NameMerchant,
          role: DEDUP_SUITE.RoleMerchant,
          active: false,
          leftTurnSeq: DEDUP_SUITE.TurnTwo,
        }),
      ],
      plan: {
        npcAdds: [
          {
            handle: DEDUP_SUITE.HandleMerchantNew,
            name: DEDUP_SUITE.NameMerchant,
          },
        ],
      },
      sceneNumber: DEDUP_SUITE.SceneTwo,
      turnSeq: DEDUP_SUITE.TurnSix,
      nowIso: Fixture.TimestampLater,
    });
    assert.equal(ambiguousDeparted.nextNpcs.length, DEDUP_SUITE.ThreeCount);
    assert.equal(
      ambiguousDeparted.nextNpcs.find((npc) => npc.handle === DEDUP_SUITE.HandleMerchantNew).active,
      true,
    );
    assert.equal(ambiguousDeparted.arrivedNpcs.length, DEDUP_SUITE.OneCount);

    const sameTurnReturnAndAdd = EncounterNpcRoster.applyPlan({
      preNpcs: [
        buildNpcRow({
          id: DEDUP_SUITE.IdStudentOne,
          handle: DEDUP_SUITE.HandleStudentOne,
          name: DEDUP_SUITE.NameTalia,
          active: false,
          leftTurnSeq: DEDUP_SUITE.TurnTwo,
        }),
      ],
      plan: {
        npcReturns: [DEDUP_SUITE.HandleStudentOne],
        npcAdds: [
          {
            handle: DEDUP_SUITE.HandleTalia,
            name: DEDUP_SUITE.NameTalia,
            demeanor: DEDUP_SUITE.DemeanorPlayful,
          },
        ],
      },
      sceneNumber: DEDUP_SUITE.SceneTwo,
      turnSeq: DEDUP_SUITE.TurnSix,
      nowIso: Fixture.TimestampLater,
    });
    assert.equal(sameTurnReturnAndAdd.nextNpcs.length, DEDUP_SUITE.OneCount);
    assert.equal(sameTurnReturnAndAdd.nextNpcs[DEDUP_SUITE.ZeroCount].handle, DEDUP_SUITE.HandleStudentOne);
    assert.equal(sameTurnReturnAndAdd.nextNpcs[DEDUP_SUITE.ZeroCount].active, true);
    assert.equal(sameTurnReturnAndAdd.nextNpcs[DEDUP_SUITE.ZeroCount].demeanor, DEDUP_SUITE.DemeanorPlayful);

    const sameTurnDuplicateAdd = EncounterNpcRoster.applyPlan({
      preNpcs: [],
      plan: {
        npcAdds: [
          {
            handle: DEDUP_SUITE.HandleTalia,
            name: DEDUP_SUITE.NameTalia,
          },
          {
            handle: DEDUP_SUITE.HandleTaliaCopy,
            name: DEDUP_SUITE.NameTalia,
            status: DEDUP_SUITE.StatusLaughing,
          },
        ],
      },
      sceneNumber: DEDUP_SUITE.SceneOne,
      turnSeq: DEDUP_SUITE.TurnTwo,
      nowIso: Fixture.TimestampEarly,
    });
    assert.equal(sameTurnDuplicateAdd.nextNpcs.length, DEDUP_SUITE.OneCount);
    assert.equal(sameTurnDuplicateAdd.nextNpcs[DEDUP_SUITE.ZeroCount].handle, DEDUP_SUITE.HandleTalia);
    assert.equal(sameTurnDuplicateAdd.nextNpcs[DEDUP_SUITE.ZeroCount].status, DEDUP_SUITE.StatusLaughing);
    assert.equal(sameTurnDuplicateAdd.arrivedNpcs.length, DEDUP_SUITE.OneCount);
  });
});

const TOKEN_PHRASE_SUITE = Object.freeze({
  Haystack: 'The iron door opens on the iron gate',
  StartPhrase: 'the iron door',
  LastPhrase: 'iron gate',
  MissPhrase: 'iron key',
  PunctuationOnly: '...',
  LongPhrase: 'the iron door opens on the iron gate at dusk',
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
    const expectedAliasSegment = `${Fixture.TermSecondAge}${glossarySettings.AliasesPrefix}${Fixture.AliasAgeOfAsh}${glossarySettings.AliasesSuffix}${glossarySettings.LineSeparator}${Fixture.DefSecondAge}`;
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

  it('rejects an entry whose aliases is missing or not an array on matchesEntry, selectForNarrator, and selectForDirector', () => {
    const haystackTokens = GlossaryMatcher.tokenize(Fixture.HaystackWatcherHit);
    const rejectionShape = { name: TypeError.name, message: Fixture.AliasesArrayPattern };
    const unlimitedBudget = createBudget(null, 1);
    const onMentionBase = {
      id: Fixture.GlossaryIdWatcher,
      term: Fixture.TermWatcher,
      definition: Fixture.DefWatcher,
      alwaysActive: false,
      position: 1,
    };
    const alwaysActiveBase = { ...onMentionBase, alwaysActive: true };
    const invalidEntries = [
      onMentionBase,
      alwaysActiveBase,
      ...Fixture.InvalidAliasesValues.map((invalidAliases) => ({ ...onMentionBase, aliases: invalidAliases })),
      ...Fixture.InvalidAliasesValues.map((invalidAliases) => ({ ...alwaysActiveBase, aliases: invalidAliases })),
    ];

    for (const invalidEntry of invalidEntries) {
      assert.throws(() => GlossaryMatcher.matchesEntry(haystackTokens, invalidEntry), rejectionShape);
      assert.throws(
        () => GlossaryMatcher.selectForNarrator({
          entries: [invalidEntry],
          haystackText: Fixture.HaystackWatcherHit,
          budget: unlimitedBudget,
          usedTokens: 0,
        }),
        rejectionShape,
      );
      assert.throws(
        () => GlossaryMatcher.selectForDirector({
          entries: [invalidEntry],
          haystackText: Fixture.HaystackWatcherHit,
          budget: unlimitedBudget,
          usedTokens: 0,
        }),
        rejectionShape,
      );
    }

    const validEntry = { ...onMentionBase, aliases: [] };
    assert.equal(GlossaryMatcher.matchesEntry(haystackTokens, validEntry), true);
    const validSelection = GlossaryMatcher.selectForNarrator({
      entries: [validEntry],
      haystackText: Fixture.HaystackWatcherHit,
      budget: unlimitedBudget,
      usedTokens: 0,
    });
    assert.deepEqual(validSelection.matchedIds, [Fixture.GlossaryIdWatcher]);
  });

  it('containsTokenPhrase finds contiguous phrases at the first and last positions and rejects misses, empty and over-long phrases', () => {
    const suite = TOKEN_PHRASE_SUITE;
    const haystackTokens = GlossaryMatcher.tokenize(suite.Haystack);
    assert.equal(GlossaryMatcher.containsTokenPhrase(haystackTokens, GlossaryMatcher.tokenize(suite.StartPhrase)), true);
    assert.equal(GlossaryMatcher.containsTokenPhrase(haystackTokens, GlossaryMatcher.tokenize(suite.LastPhrase)), true);
    assert.equal(GlossaryMatcher.containsTokenPhrase(haystackTokens, haystackTokens), true);
    assert.equal(GlossaryMatcher.containsTokenPhrase(haystackTokens, GlossaryMatcher.tokenize(suite.MissPhrase)), false);
    assert.equal(GlossaryMatcher.containsTokenPhrase(haystackTokens, GlossaryMatcher.tokenize(suite.PunctuationOnly)), false);
    assert.equal(GlossaryMatcher.containsTokenPhrase(haystackTokens, GlossaryMatcher.tokenize(suite.LongPhrase)), false);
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

/**
 * @param {{player: {id: string, name: string}}} world
 * @param {{role: string, text: string, sceneNumber: number, sceneStateAfter?: object | null}} row
 * @returns {object}
 */
function soloHistoryRow(world, { role, text, sceneNumber, sceneStateAfter = null }) {
  const beat = role === TurnRole.User
    ? {
      speakerType: SpeakerType.Player,
      characterId: world.player.id,
      speakerName: world.player.name,
      text,
    }
    : {
      speakerType: SpeakerType.Narrator,
      characterId: null,
      speakerName: Fixture.SpeakerNarrator,
      text,
    };
  return {
    role,
    mode: TurnMode.Normal,
    rawText: text,
    sceneNumber,
    witnessIds: [world.player.id],
    sceneStateAfter,
    beats: [beat],
  };
}

/**
 * @param {{campaign: {sceneState: object}}} world
 * @returns {{northGateState: object, forestRoadState: object}}
 */
function soloHistorySceneStates(world) {
  return {
    northGateState: {
      ...world.campaign.sceneState,
      location: Fixture.LocationNorthGate,
      day: 1,
      timeLabel: Fixture.TimeMorning,
    },
    forestRoadState: {
      ...world.campaign.sceneState,
      sceneNumber: 2,
      location: Fixture.LocationForestRoad,
      day: 2,
      timeLabel: Fixture.TimeDusk,
    },
  };
}

/**
 * @param {{player: {id: string, name: string}, campaign: {sceneState: object}}} world
 * @returns {Array<object>}
 */
function soloCrossSceneRows(world) {
  const { northGateState, forestRoadState } = soloHistorySceneStates(world);
  return [
    soloHistoryRow(world, {
      role: TurnRole.Assistant,
      text: Fixture.BeatFrostGate,
      sceneNumber: 1,
      sceneStateAfter: northGateState,
    }),
    soloHistoryRow(world, { role: TurnRole.User, text: Fixture.BeatStepArch, sceneNumber: 1 }),
    soloHistoryRow(world, {
      role: TurnRole.Assistant,
      text: Fixture.BeatPinesLane,
      sceneNumber: 1,
      sceneStateAfter: northGateState,
    }),
    soloHistoryRow(world, { role: TurnRole.User, text: Fixture.BeatCrossStream, sceneNumber: 2 }),
    soloHistoryRow(world, {
      role: TurnRole.Assistant,
      text: Fixture.BeatMakeCamp,
      sceneNumber: 2,
      sceneStateAfter: forestRoadState,
    }),
  ];
}

/**
 * @returns {string}
 */
function soloSceneOneHeader() {
  const windowSettings = HistoryWindow.Settings;
  return `${windowSettings.SceneHeaderOpen}1${windowSettings.SceneHeaderDetailSeparator}${Fixture.LocationNorthGate}${windowSettings.SceneHeaderPartSeparator}${windowSettings.DayPrefix}1${windowSettings.TimePartSeparator}${Fixture.TimeMorning}${windowSettings.SceneHeaderClose}`;
}

/**
 * @returns {string}
 */
function soloSceneTwoHeader() {
  const windowSettings = HistoryWindow.Settings;
  return `${windowSettings.SceneHeaderOpen}2${windowSettings.SceneHeaderClose}`;
}

describe('HistoryWindow.buildMessages cross-scene headers', () => {
  it('puts the Scene 1 header on the [Scene opens.] lead-in and a bare Scene 2 header on the first Scene 2 turn', () => {
    const soloWorld = createSoloWorld();
    try {
      const windowSettings = HistoryWindow.Settings;
      soloWorld.store.importTurns(soloWorld.campaign.id, soloCrossSceneRows(soloWorld));
      const storedTurns = soloWorld.store.listTurns(soloWorld.campaign.id).items;

      const result = HistoryWindow.buildMessages({
        turns: storedTurns,
        maxTurns: 10,
        budget: createBudget(null, 1),
        includeSceneHeaders: true,
      });

      assert.deepEqual(result.messages, [
        {
          role: TurnRole.User,
          content: soloSceneOneHeader() + windowSettings.LineSeparator + windowSettings.OpeningLeadIn,
        },
        { role: TurnRole.Assistant, content: HistoryMessageText.narration(Fixture.BeatFrostGate) },
        { role: TurnRole.User, content: HistoryMessageText.speakerLine(Fixture.PlayerName, Fixture.BeatStepArch) },
        { role: TurnRole.Assistant, content: HistoryMessageText.narration(Fixture.BeatPinesLane) },
        {
          role: TurnRole.User,
          content: soloSceneTwoHeader() +
            windowSettings.LineSeparator +
            HistoryMessageText.speakerLine(Fixture.PlayerName, Fixture.BeatCrossStream),
        },
        { role: TurnRole.Assistant, content: HistoryMessageText.narration(Fixture.BeatMakeCamp) },
      ]);
      for (const entry of result.messages) {
        if (entry.role === TurnRole.Assistant) {
          assert.equal(entry.content.includes(windowSettings.SceneHeaderOpen), false);
        }
      }
    } finally {
      soloWorld.store.close();
    }
  });

  it('never emits a Scene #null header for a turn without a scene number', () => {
    const soloWorld = createSoloWorld();
    try {
      const windowSettings = HistoryWindow.Settings;
      soloWorld.store.importTurns(soloWorld.campaign.id, soloCrossSceneRows(soloWorld));
      const storedTurns = soloWorld.store.listTurns(soloWorld.campaign.id).items.map((turn) => {
        return turn.role === TurnRole.User && turn.sceneNumber === 1 ? { ...turn, sceneNumber: null } : turn;
      });

      const result = HistoryWindow.buildMessages({
        turns: storedTurns,
        maxTurns: 10,
        budget: createBudget(null, 1),
        includeSceneHeaders: true,
      });

      assert.equal(result.messages.length > 0, true);
      for (const entry of result.messages) {
        assert.equal(entry.content.includes(windowSettings.SceneHeaderOpen + Fixture.NullSceneText), false);
      }
    } finally {
      soloWorld.store.close();
    }
  });

  it('moves the Scene 1 header onto the lead-in when budget trimming drops the Scene 1 player turn', () => {
    const soloWorld = createSoloWorld();
    try {
      const windowSettings = HistoryWindow.Settings;
      const { northGateState, forestRoadState } = soloHistorySceneStates(soloWorld);
      soloWorld.store.importTurns(soloWorld.campaign.id, [
        soloHistoryRow(soloWorld, { role: TurnRole.User, text: Fixture.BeatLongArch, sceneNumber: 1 }),
        soloHistoryRow(soloWorld, {
          role: TurnRole.Assistant,
          text: Fixture.BeatFrostGate,
          sceneNumber: 1,
          sceneStateAfter: northGateState,
        }),
        soloHistoryRow(soloWorld, { role: TurnRole.User, text: Fixture.BeatCrossStream, sceneNumber: 2 }),
        soloHistoryRow(soloWorld, {
          role: TurnRole.Assistant,
          text: Fixture.BeatMakeCamp,
          sceneNumber: 2,
          sceneStateAfter: forestRoadState,
        }),
      ]);
      const storedTurns = soloWorld.store.listTurns(soloWorld.campaign.id).items;
      const expectedMessages = [
        {
          role: TurnRole.User,
          content: soloSceneOneHeader() + windowSettings.LineSeparator + windowSettings.OpeningLeadIn,
        },
        { role: TurnRole.Assistant, content: HistoryMessageText.narration(Fixture.BeatFrostGate) },
        {
          role: TurnRole.User,
          content: soloSceneTwoHeader() +
            windowSettings.LineSeparator +
            HistoryMessageText.speakerLine(Fixture.PlayerName, Fixture.BeatCrossStream),
        },
        { role: TurnRole.Assistant, content: HistoryMessageText.narration(Fixture.BeatMakeCamp) },
      ];
      const trimmedTokens = expectedMessages.reduce((total, entry) => total + entry.content.length, 0);
      const fullResult = HistoryWindow.buildMessages({
        turns: storedTurns,
        maxTurns: 10,
        budget: createBudget(null, 1),
        includeSceneHeaders: true,
      });
      assert.equal(fullResult.tokens > trimmedTokens, true);

      const trimmedBudget = createBudget(trimmedTokens, 1);
      const trimmedResult = HistoryWindow.buildMessages({
        turns: storedTurns,
        maxTurns: 10,
        budget: trimmedBudget,
        includeSceneHeaders: true,
      });

      assert.deepEqual(trimmedResult.messages, expectedMessages);
      assert.equal(trimmedResult.turnCount, 3);
      assert.equal(trimmedResult.tokens <= trimmedBudget.limitTokens, true);
    } finally {
      soloWorld.store.close();
    }
  });
});

describe('Director required campaign and encounter roll fields', () => {
  it('rejects an encounterRoll whose targetKind or stance is missing or neither a string nor null, before any model call', async () => {
    const { store, campaign, player } = createSoloWorld();
    try {
      const { client, calls } = createScriptedOpenRouterClient([], store);
      const context = { campaign, player, client };
      const rejectionShape = { name: TypeError.name, message: Fixture.EncounterRollFieldsPattern };
      const invalidRolls = [
        Fixture.EncounterRollMissingTargetKind,
        Fixture.EncounterRollMissingStance,
        ...Fixture.InvalidEncounterRollValues.map((invalidValue) => ({
          ...Fixture.EncounterRollIdle,
          targetKind: invalidValue,
        })),
        ...Fixture.InvalidEncounterRollValues.map((invalidValue) => ({
          ...Fixture.EncounterRollIdle,
          stance: invalidValue,
        })),
      ];

      for (const invalidRoll of invalidRolls) {
        await assert.rejects(
          () => Director.planTurn(buildSoloPlanTurnOptions(context, { encounterRoll: invalidRoll })),
          rejectionShape,
        );
      }
      assert.equal(calls.length, 0);
    } finally {
      store.close();
    }
  });

  it('rejects a campaign whose campaignType is undefined or unknown instead of defaulting to ensemble, before any model call', async () => {
    const { store, campaign, player } = createSoloWorld();
    try {
      const { client, calls } = createScriptedOpenRouterClient([], store);
      const rejectionShape = { name: RangeError.name, message: Fixture.UnknownCampaignTypePattern };
      const invalidCampaigns = [
        { ...campaign, campaignType: undefined },
        ...Fixture.InvalidCampaignTypes.map((invalidType) => ({ ...campaign, campaignType: invalidType })),
      ];

      for (const invalidCampaign of invalidCampaigns) {
        await assert.rejects(
          () => Director.planTurn(
            buildSoloPlanTurnOptions({ campaign: invalidCampaign, player, client }),
          ),
          rejectionShape,
        );
      }
      assert.equal(calls.length, 0);
    } finally {
      store.close();
    }
  });

  it('renders targetKind and stance unchanged in the solo ENCOUNTER ROLL section for null and string values', async () => {
    const { store, campaign, player } = createSoloWorld();
    try {
      const { client, calls } = createScriptedOpenRouterClient(
        [
          { text: Fixture.EmptyText },
          { text: Fixture.EmptyText },
        ],
        store,
      );
      const context = { campaign, player, client };
      const stringRoll = {
        ...Fixture.EncounterRollIdle,
        triggered: true,
        targetKind: Fixture.StrangerKind,
        stance: Fixture.StanceEnemy,
      };

      await Director.planTurn(buildSoloPlanTurnOptions(context));
      await Director.planTurn(buildSoloPlanTurnOptions(context, { encounterRoll: stringRoll }));

      assert.equal(calls.length, 2);
      const [nullRollLine, stringRollLine] = calls.map((call) => {
        const userPrompt = call.payload.messages[1].content;
        const sectionStart = userPrompt.indexOf(Fixture.EncounterRollHeader);
        assert.notEqual(sectionStart, -1);
        const sectionBody = userPrompt.slice(sectionStart + Fixture.EncounterRollHeader.length);
        return sectionBody.split(Fixture.LineSeparator)[1];
      });

      assert.equal(nullRollLine.includes(Fixture.TargetKindNullJson), true);
      assert.equal(nullRollLine.includes(Fixture.StanceNullJson), true);
      assert.deepEqual(JSON.parse(nullRollLine), { ...Fixture.EncounterRollIdle, slots: [] });
      assert.deepEqual(JSON.parse(stringRollLine), { ...stringRoll, slots: [] });
    } finally {
      store.close();
    }
  });

  it('renders plausibilityRequired true unchanged in the solo ENCOUNTER ROLL section', async () => {
    const { store, campaign, player } = createSoloWorld();
    try {
      const { client, calls } = createScriptedOpenRouterClient([{ text: Fixture.EmptyText }], store);
      const plausibleRoll = { ...Fixture.EncounterRollIdle, triggered: true, plausibilityRequired: true };

      await Director.planTurn(buildSoloPlanTurnOptions({ campaign, player, client }, { encounterRoll: plausibleRoll }));

      assert.equal(calls.length, 1);
      const userPrompt = calls[0].payload.messages[1].content;
      const sectionStart = userPrompt.indexOf(Fixture.EncounterRollHeader);
      assert.notEqual(sectionStart, -1);
      const sectionBody = userPrompt.slice(sectionStart + Fixture.EncounterRollHeader.length);
      const rollLine = sectionBody.split(Fixture.LineSeparator)[1];
      assert.equal(rollLine.includes(Fixture.PlausibilityRequiredJson), true);
      assert.deepEqual(JSON.parse(rollLine), { ...plausibleRoll, slots: [] });
    } finally {
      store.close();
    }
  });

  it('rejects a solo campaign without encounterConfig instead of defaulting, before any model call', async () => {
    const { store, campaign, player } = createSoloWorld();
    try {
      const { client, calls } = createScriptedOpenRouterClient([], store);
      const campaignWithoutConfig = { ...campaign };
      delete campaignWithoutConfig.encounterConfig;

      await assert.rejects(
        () => Director.planTurn(buildSoloPlanTurnOptions({ campaign: campaignWithoutConfig, player, client })),
        { name: TypeError.name, message: Fixture.EncounterConfigPattern },
      );
      assert.equal(calls.length, 0);
    } finally {
      store.close();
    }
  });

  it('rejects an encounterRoll whose plausibilityRequired is missing or not a boolean, for solo and ensemble, before any model call', async () => {
    const soloWorld = createSoloWorld();
    const ensembleWorld = createEnsembleWorld();
    try {
      const rejectionShape = { name: TypeError.name, message: Fixture.EncounterRollPlausibilityPattern };
      const invalidRolls = [
        Fixture.EncounterRollMissingPlausibility,
        { ...Fixture.EncounterRollIdle, plausibilityRequired: Fixture.InvalidBooleanFlag },
      ];

      for (const world of [soloWorld, ensembleWorld]) {
        const { client, calls } = createScriptedOpenRouterClient([], world.store);
        for (const invalidRoll of invalidRolls) {
          await assert.rejects(
            () => Director.planTurn(buildSoloPlanTurnOptions(
              { campaign: world.campaign, player: world.player, client },
              { encounterRoll: invalidRoll },
            )),
            rejectionShape,
          );
        }
        assert.equal(calls.length, 0);
      }
    } finally {
      soloWorld.store.close();
      ensembleWorld.store.close();
    }
  });

  it('rejects a solo encounterRoll whose slots is missing or not an array, before any model call', async () => {
    const { store, campaign, player } = createSoloWorld();
    try {
      const { client, calls } = createScriptedOpenRouterClient([], store);
      const invalidRolls = [
        Fixture.EncounterRollNoSlots,
        ...Fixture.InvalidSlotsValues.map((invalidValue) => ({
          ...Fixture.EncounterRollIdle,
          slots: invalidValue,
        })),
      ];

      for (const invalidRoll of invalidRolls) {
        await assert.rejects(
          () => Director.planTurn(buildSoloPlanTurnOptions({ campaign, player, client }, { encounterRoll: invalidRoll })),
          { name: TypeError.name, message: Fixture.EncounterRollSlotsPattern },
        );
      }
      assert.equal(calls.length, 0);
    } finally {
      store.close();
    }
  });

  it('accepts an ensemble encounterRoll without slots', async () => {
    const { store, campaign, player } = createEnsembleWorld();
    try {
      const ensembleDirectorReply = [
        `<scene changed="${Fixture.SceneChangedNo}">${Fixture.LocationNorthGate} | day 1 | ${Fixture.TimeMorning} | ${SceneType.Public}</scene>`,
        `<situation>${Fixture.SituationBridgeFour}</situation>`,
        Fixture.InputPlayerTag,
        `<present>${Fixture.PlayerSlug}</present>`,
        Fixture.RemoteEmptyTag,
        Fixture.EncounterNoTag,
        `<pacing>${Director.Settings.Pacing.NarratorOnly}</pacing>`,
        `<narrator>${Fixture.NarratorDirEnsemble}</narrator>`,
        `<style>${SceneStyle.None}</style>`,
      ].join(Fixture.LineSeparator);
      const { client, calls } = createScriptedOpenRouterClient([{ text: ensembleDirectorReply }], store);

      const result = await Director.planTurn(buildSoloPlanTurnOptions(
        { campaign, player, client },
        { encounterRoll: Fixture.EncounterRollNoSlots },
      ));

      assert.equal(calls.length, 1);
      assert.notEqual(result.plan, undefined);
    } finally {
      store.close();
    }
  });
});

describe('Solo TurnEngine pipeline, glossary, and rollback', () => {
  it('runs a full solo turn with 1 player and 0 NPCs, adds 4 encounter NPCs, emits encounterNpcs, and never invokes Scribe or Pedant', async () => {
    const { store, campaign, player, throwingScribe, throwingPedant } = createSoloWorld({
      publicOdds: 1,
      privateOdds: 0,
    });
    try {
      store.createGlossaryEntry(campaign.id, {
        term: Fixture.TermIronLaw,
        aliases: [],
        definition: Fixture.DefIronLaw,
        alwaysActive: true,
      });

      const directorReply = [
        `<scene changed="${Fixture.SceneChangedNo}">${Fixture.LocationNorthGate} | day 1 | ${Fixture.TimeMorning} | ${SceneType.Public}</scene>`,
        `<situation>${Fixture.SituationBridgeFour}</situation>`,
        Fixture.InputPlayerTag,
        Fixture.EncounterNoTag,
        `<pacing>${Director.Settings.Pacing.FocusedOne}</pacing>`,
        `<narrator>${Fixture.NarratorDirFour}</narrator>`,
        `<style>${SceneStyle.Tension}</style>`,
        `<npc_add handle="${Fixture.HandleOrcOne}" name="${Fixture.NameGrok}" species="${Fixture.OrcLabel}" gender="${Fixture.MaleLabel}" age="${Fixture.AdultLabel}" role="${Fixture.RoleMercenary}" demeanor="${Fixture.DemeanorHostile}" status="${Fixture.StatusBridge}">${Fixture.AppearanceGrok}</npc_add>`,
        `<npc_add handle="${Fixture.HandleOrcTwo}" name="${Fixture.NameBrug}" species="${Fixture.OrcLabel}" gender="${Fixture.MaleLabel}" age="${Fixture.AdultLabel}" role="${Fixture.RoleMercenary}" demeanor="${Fixture.DemeanorWary}" status="${Fixture.StatusBridge}">${Fixture.AppearanceOrcTwo}</npc_add>`,
        `<npc_add handle="${Fixture.HandleElfOne}" name="${Fixture.NameLyra}" species="${Fixture.ElfLabel}" gender="${Fixture.FemaleLabel}" age="${Fixture.EarlyTwentiesLabel}" role="${Fixture.RoleScout}" demeanor="${Fixture.DemeanorWatchful}" status="${Fixture.StatusWall}">${Fixture.AppearanceElf}</npc_add>`,
        `<npc_add handle="${Fixture.HandleElfTwo}" name="${Fixture.NameFael}" species="${Fixture.ElfLabel}" gender="${Fixture.MaleLabel}" age="${Fixture.EarlyTwentiesLabel}" role="${Fixture.RoleScout}" demeanor="${Fixture.DemeanorWatchful}" status="${Fixture.StatusWall}">${Fixture.AppearanceElfTwo}</npc_add>`,
      ].join(Fixture.LineSeparator);

      const { client, calls } = createScriptedOpenRouterClient(
        [
          { text: directorReply },
          buildNarrationStream(Fixture.NarrationFour),
        ],
        store,
      );

      const engine = new TurnEngine({
        store,
        client,
        scribeService: throwingScribe,
        pedantService: throwingPedant,
        random: RandomSequence.of([0.0, 0.5, 0.2, 0.1, 0.1, 0.1, 0.8, 0.95, 0.8]),
        modelCatalog: createCatalogStub(),
      });

      const events = [];
      const result = await engine.runTurn({
        campaignId: campaign.id,
        text: Fixture.PlayerActionFourApproaching,
        emit: (eventPayload) => {
          events.push(eventPayload);
        },
      });

      assert.equal(calls.length, 2);
      assert.equal(result.plan.pacing, Director.Settings.Pacing.NarratorOnly);
      assert.deepEqual(result.plan.responders, []);
      assert.equal(result.plan.encounterAccepted, false);
      assert.equal(result.plan.npcAdds.length, 4);

      const directorSystemPrompt = calls[0].payload.messages[0].content;
      const directorUserPrompt = calls[0].payload.messages[1].content;
      assert.equal(directorSystemPrompt.includes(Fixture.PlayerSectionMarker), true);
      assert.equal(directorSystemPrompt.includes(Fixture.PlayerName), true);
      assert.equal(directorUserPrompt.includes(Fixture.DefIronLaw), true);

      const narratorMessages = calls[1].payload.messages;
      const narratorSystemPrompt = narratorMessages[0].content;
      const narratorUserPrompt = NarratorMessageShape.finalUserContent(narratorMessages);
      const scenePos = narratorSystemPrompt.indexOf(`${Fixture.LineSeparator}${Fixture.SceneStateTagOpen}${Fixture.LineSeparator}`);
      const activePos = narratorSystemPrompt.indexOf(`${Fixture.LineSeparator}${Fixture.ActiveEncountersTagOpen}${Fixture.LineSeparator}`);
      const glossaryPos = narratorSystemPrompt.indexOf(`${Fixture.LineSeparator}${Fixture.GlossaryTagOpen}${Fixture.LineSeparator}`);
      assert.equal(narratorSystemPrompt.includes(Fixture.PlayerTagOpen), true);
      assert.equal(narratorUserPrompt.includes(Fixture.PlayerTagOpen), false);
      assert.equal(narratorUserPrompt.includes(Fixture.SceneStateTagOpen), false);
      assert.equal(narratorUserPrompt.includes(Fixture.ActiveEncountersTagOpen), false);
      assert.equal(narratorUserPrompt.includes(Fixture.GlossaryTagOpen), false);
      assert.equal(scenePos >= 0, true);
      assert.equal(activePos > scenePos, true);
      assert.equal(glossaryPos > activePos, true);
      assert.equal(narratorSystemPrompt.includes(Fixture.DoubleActiveOpen), false);
      assert.equal(narratorSystemPrompt.includes(Fixture.DoubleGlossaryOpen), false);
      assert.equal(narratorSystemPrompt.includes(Fixture.AppearanceGrok), true);
      assert.equal(narratorSystemPrompt.includes(Fixture.AppearanceElfTwo), true);
      assert.equal(narratorSystemPrompt.includes(Fixture.DefIronLaw), true);

      const storedNpcs = store.listAllEncounterNpcs(campaign.id);
      assert.equal(storedNpcs.length, 4);
      assert.deepEqual(
        storedNpcs.map((npc) => npc.handle).sort(),
        [Fixture.HandleElfOne, Fixture.HandleElfTwo, Fixture.HandleOrcOne, Fixture.HandleOrcTwo],
      );
      assert.equal(storedNpcs.every((npc) => npc.active === true && npc.introducedTurnSeq === 2), true);
      assert.deepEqual(result.userTurn.encounterNpcsBefore, []);
      assert.equal(result.assistantTurn.beats.length, 1);
      assert.equal(result.assistantTurn.beats[0].speakerType, SpeakerType.Narrator);
      assert.equal(result.assistantTurn.beats[0].text, Fixture.NarrationFour);
      assert.deepEqual(result.sceneState.presentIds, [player.id]);

      const committedEvent = events.find((entry) => entry.event === TurnEngine.Settings.Event.Committed);
      assert.notEqual(committedEvent, undefined);
      assert.equal(committedEvent.data.encounterNpcs.length, 4);
    } finally {
      store.close();
    }
  });

  it('the Director and Narrator are handed the world defaults in Solo', async () => {
    const { store, campaign, throwingScribe, throwingPedant } = createSoloWorld();
    try {
      store.updateCampaign(campaign.id, { worldDefault: Fixture.WorldDefaultModernKey });
      store.copyWorldDefaults(campaign.id);
      const { client, calls } = createScriptedOpenRouterClient(
        [
          { text: SOLO_CONTINUE_SUITE.DirectorContinueOne },
          buildNarrationStream(Fixture.NarrationFour),
          { text: SOLO_CONTINUE_SUITE.DirectorContinueOne },
          buildNarrationStream(Fixture.NarrationFour),
        ],
        store,
      );
      const engine = new TurnEngine({
        store,
        client,
        scribeService: throwingScribe,
        pedantService: throwingPedant,
        modelCatalog: createCatalogStub(),
      });

      await engine.runTurn({ campaignId: campaign.id, text: Fixture.PlayerActionMiss });
      await engine.regenerateLastTurn({ campaignId: campaign.id });

      const [directorPrompt, narratorPrompt, , regeneratedNarratorPrompt] = calls.map(
        (call) => call.payload.messages.map((message) => message.content).join(Fixture.LineSeparator),
      );
      const line = GlossaryMatcher.Settings.WorldDefaultsLine;
      assert.ok(directorPrompt.includes(line));
      assert.ok(narratorPrompt.includes(line));
      assert.ok(regeneratedNarratorPrompt.includes(line));
      assert.ok(directorPrompt.indexOf(Fixture.WorldDefaultMoneyTerm) > directorPrompt.indexOf(line));
    } finally {
      store.close();
    }
  });

  it('runs a full solo turn cleanly with 0 characters (playerCharacterId === null)', async () => {
    const { store, campaign, throwingScribe, throwingPedant } = createSoloWorld({ withPlayer: false });
    try {
      const directorReply = [
        `<scene changed="${Fixture.SceneChangedNo}">${Fixture.LocationNorthGate} | day 1 | ${Fixture.TimeMorning} | ${SceneType.Public}</scene>`,
        `<situation>${Fixture.SituationBridgeFour}</situation>`,
        Fixture.InputNarratorTag,
        Fixture.EncounterNoTag,
        `<pacing>${Director.Settings.Pacing.NarratorOnly}</pacing>`,
        `<narrator>${Fixture.NarratorDirFour}</narrator>`,
        `<style>${SceneStyle.None}</style>`,
      ].join(Fixture.LineSeparator);

      const { client, calls } = createScriptedOpenRouterClient(
        [
          { text: directorReply },
          buildNarrationStream(Fixture.NarrationZeroChars),
        ],
        store,
      );

      const engine = new TurnEngine({
        store,
        client,
        scribeService: throwingScribe,
        pedantService: throwingPedant,
        modelCatalog: createCatalogStub(),
      });

      const result = await engine.runTurn({
        campaignId: campaign.id,
        text: Fixture.PlayerActionZeroChars,
      });

      assert.equal(calls.length, 2);
      assert.equal(calls[0].payload.messages[0].content.includes(Fixture.PlayerSectionMarker), false);
      assert.equal(calls[0].payload.messages[1].content.includes(Fixture.PlayerSectionMarker), false);
      assert.equal(
        calls[1].payload.messages.every((message) => {
          return (
            TagReader.read(message.content, Narrator.Settings.Tag.Player).length === 0 &&
            !message.content.includes(`${Fixture.PlayerTagOpen}${Fixture.LineSeparator}`)
          );
        }),
        true,
      );
      assert.equal(result.userTurn.beats[0].speakerType, SpeakerType.Narrator);
      assert.equal(result.userTurn.beats[0].characterId, null);
      assert.equal(result.assistantTurn.beats[0].text, Fixture.NarrationZeroChars);
      assert.deepEqual(result.sceneState.presentIds, []);
    } finally {
      store.close();
    }
  });

  it('never fails with zero boxes when solo Director misses tags and preserves player presence and preEncounterNpcs', async () => {
    const { store, campaign, player, throwingScribe, throwingPedant } = createSoloWorld();
    try {
      const existingNpc = store.createEncounterNpc(campaign.id, {
        handle: Fixture.HandleOrcOne,
        name: Fixture.NameGrok,
        species: Fixture.OrcLabel,
        gender: Fixture.MaleLabel,
        age: Fixture.AdultLabel,
        appearance: Fixture.AppearanceGrok,
        role: Fixture.RoleMercenary,
        demeanor: Fixture.DemeanorHostile,
        status: Fixture.StatusBridge,
      });

      const { client, calls } = createScriptedOpenRouterClient(
        [
          { text: Fixture.UntaggedDirectorMiss },
          { text: Fixture.UntaggedDirectorMiss },
          buildNarrationStream(Fixture.NarrationMissed),
        ],
        store,
      );

      const engine = new TurnEngine({
        store,
        client,
        scribeService: throwingScribe,
        pedantService: throwingPedant,
        modelCatalog: createCatalogStub(),
      });

      const result = await engine.runTurn({
        campaignId: campaign.id,
        text: Fixture.PlayerActionMiss,
      });

      assert.equal(calls.length, 3);
      assert.equal(result.plan.directorMissed, true);
      assert.equal(result.plan.pacing, Director.Settings.Pacing.NarratorOnly);
      assert.deepEqual(result.plan.responders, []);
      assert.deepEqual(result.plan.npcAdds, []);
      assert.deepEqual(result.plan.npcUpdates, []);
      assert.deepEqual(result.plan.npcLeaves, []);
      assert.equal(result.plan.npcStayHandles, undefined);
      assert.deepEqual(result.plan.npcReturns, []);
      assert.equal(result.sceneState.presentIds.includes(player.id), true);
      assert.equal(result.assistantTurn.beats[0].text, Fixture.NarrationMissed);
      const missedNarratorUser = NarratorMessageShape.finalUserContent(calls[2].payload.messages);
      assert.equal(missedNarratorUser.includes(Fixture.RemovedSceneLine), false);
      assert.equal(missedNarratorUser.includes(Fixture.UnnamedMoveRowan), true);

      const npcsAfter = store.listAllEncounterNpcs(campaign.id);
      assert.equal(npcsAfter.length, 1);
      assert.equal(npcsAfter[0].id, existingNpc.id);
      assert.equal(npcsAfter[0].appearance, Fixture.AppearanceGrok);
    } finally {
      store.close();
    }
  });

  it('keeps locked NPC traits immutable on Turn 2 when Director tries to mutate them via npc_add and npc_update', async () => {
    const { store, campaign, throwingScribe, throwingPedant } = createSoloWorld();
    try {
      const createdNpc = store.createEncounterNpc(campaign.id, {
        handle: Fixture.HandleOrcOne,
        name: Fixture.EmptyText,
        species: Fixture.OrcLabel,
        gender: Fixture.MaleLabel,
        age: Fixture.AdultLabel,
        appearance: Fixture.AppearanceGrok,
        role: Fixture.RoleMercenary,
        demeanor: Fixture.DemeanorHostile,
        status: Fixture.StatusBridge,
      });

      const directorReply = [
        `<scene changed="${Fixture.SceneChangedNo}">${Fixture.LocationNorthGate} | day 1 | ${Fixture.TimeMorning} | ${SceneType.Public}</scene>`,
        `<situation>${Fixture.SituationCrossingTalk}</situation>`,
        Fixture.InputPlayerTag,
        Fixture.EncounterNoTag,
        `<pacing>${Director.Settings.Pacing.NarratorOnly}</pacing>`,
        `<narrator>${Fixture.NarratorDirMutate}</narrator>`,
        `<style>${SceneStyle.None}</style>`,
        `<npc_add handle="${Fixture.HandleOrcOne}" name="${Fixture.NameGrokRenamed}" species="${Fixture.ElfLabel}" gender="${Fixture.FemaleLabel}" age="${Fixture.ElderLabel}" demeanor="${Fixture.DemeanorGuarded}">${Fixture.AppearanceElf}</npc_add>`,
        `<npc_update handle="${Fixture.HandleOrcOne}" species="${Fixture.HumanLabel}" gender="${Fixture.FemaleLabel}" age="${Fixture.ElderLabel}" appearance="${Fixture.AppearanceIgnored}" status="${Fixture.StatusParley}"/>`,
      ].join(Fixture.LineSeparator);

      const { client, calls } = createScriptedOpenRouterClient(
        [
          { text: directorReply },
          buildNarrationStream(Fixture.NarrationTurnTwo),
        ],
        store,
      );

      const engine = new TurnEngine({
        store,
        client,
        scribeService: throwingScribe,
        pedantService: throwingPedant,
        modelCatalog: createCatalogStub(),
      });

      await engine.runTurn({
        campaignId: campaign.id,
        text: Fixture.PlayerActionTurnTwo,
      });

      const npcsAfter = store.listAllEncounterNpcs(campaign.id);
      assert.equal(npcsAfter.length, 1);
      assert.equal(npcsAfter[0].id, createdNpc.id);
      assert.equal(npcsAfter[0].name, Fixture.NameGrokRenamed);
      assert.equal(npcsAfter[0].species, Fixture.OrcLabel);
      assert.equal(npcsAfter[0].gender, Fixture.MaleLabel);
      assert.equal(npcsAfter[0].age, Fixture.AdultLabel);
      assert.equal(npcsAfter[0].appearance, Fixture.AppearanceGrok);
      assert.equal(npcsAfter[0].demeanor, Fixture.DemeanorGuarded);
      assert.equal(npcsAfter[0].status, Fixture.StatusParley);

      const narratorSystemPrompt = calls[1].payload.messages[0].content;
      assert.equal(narratorSystemPrompt.includes(Fixture.AppearanceGrok), true);
      assert.equal(narratorSystemPrompt.includes(Fixture.AppearanceElf), false);
      assert.equal(narratorSystemPrompt.includes(Fixture.AppearanceIgnored), false);
      assert.equal(calls[1].payload.messages[1].content.includes(Fixture.AppearanceGrok), false);
    } finally {
      store.close();
    }
  });

  it('handles sceneChanged cross-scene Narrator history, npc_stay, departed index, and npc_return without invoking Scribe', async () => {
    const { store, campaign, throwingScribe, throwingPedant } = createSoloWorld();
    try {
      const turnOneDirector = [
        `<scene changed="${Fixture.SceneChangedNo}">${Fixture.LocationNorthGate} | day 1 | ${Fixture.TimeMorning} | ${SceneType.Public}</scene>`,
        `<situation>${Fixture.SituationBridgeFour}</situation>`,
        Fixture.InputPlayerTag,
        Fixture.EncounterNoTag,
        `<pacing>${Director.Settings.Pacing.NarratorOnly}</pacing>`,
        `<narrator>${Fixture.NarratorDirFour}</narrator>`,
        `<style>${SceneStyle.None}</style>`,
        `<npc_add handle="${Fixture.HandleOrcOne}" name="${Fixture.NameGrok}" species="${Fixture.OrcLabel}" gender="${Fixture.MaleLabel}" age="${Fixture.AdultLabel}" role="${Fixture.RoleMercenary}" demeanor="${Fixture.DemeanorHostile}" status="${Fixture.StatusBridge}">${Fixture.AppearanceGrok}</npc_add>`,
        `<npc_add handle="${Fixture.HandleElfOne}" name="${Fixture.NameLyra}" species="${Fixture.ElfLabel}" gender="${Fixture.FemaleLabel}" age="${Fixture.EarlyTwentiesLabel}" role="${Fixture.RoleScout}" demeanor="${Fixture.DemeanorWatchful}" status="${Fixture.StatusWall}">${Fixture.AppearanceElf}</npc_add>`,
      ].join(Fixture.LineSeparator);

      const turnTwoDirector = [
        `<scene changed="${Fixture.SceneChangedYes}">${Fixture.LocationForestRoad} | day 2 | ${Fixture.TimeDawn} | ${SceneType.Public}</scene>`,
        Fixture.StoryTimeOvernightTag,
        `<situation>${Fixture.SituationForestRoad}</situation>`,
        Fixture.InputPlayerTag,
        Fixture.EncounterNoTag,
        `<pacing>${Director.Settings.Pacing.NarratorOnly}</pacing>`,
        `<narrator>${Fixture.NarratorDirSceneChange}</narrator>`,
        `<style>${SceneStyle.Travel}</style>`,
        `<npc_leave handle="${Fixture.HandleOrcOne}"/>`,
        `<npc_update handle="${Fixture.HandleElfOne}" status="${Fixture.StatusRoadMarch}"/>`,
      ].join(Fixture.LineSeparator);

      const turnThreeDirector = [
        `<scene changed="${Fixture.SceneChangedNo}">${Fixture.LocationForestRoad} | day 2 | ${Fixture.TimeDawn} | ${SceneType.Public}</scene>`,
        `<situation>${Fixture.SituationGrokReturns}</situation>`,
        Fixture.InputPlayerTag,
        Fixture.EncounterNoTag,
        `<pacing>${Director.Settings.Pacing.NarratorOnly}</pacing>`,
        `<narrator>${Fixture.NarratorDirReturn}</narrator>`,
        `<style>${SceneStyle.None}</style>`,
        `<npc_return handle="${Fixture.HandleOrcOne}" demeanor="${Fixture.DemeanorWary}" status="${Fixture.StatusCatchingUp}"/>`,
      ].join(Fixture.LineSeparator);

      const { client, calls } = createScriptedOpenRouterClient(
        [
          { text: turnOneDirector },
          buildNarrationStream(Fixture.NarrationFour),
          { text: turnTwoDirector },
          buildNarrationStream(Fixture.NarrationSceneTwo),
          { text: turnThreeDirector },
          buildNarrationStream(Fixture.NarrationReturn),
        ],
        store,
      );

      const engine = new TurnEngine({
        store,
        client,
        scribeService: throwingScribe,
        pedantService: throwingPedant,
        modelCatalog: createCatalogStub(),
      });

      await engine.runTurn({ campaignId: campaign.id, text: Fixture.PlayerActionFourApproaching });
      const turnTwoResult = await engine.runTurn({
        campaignId: campaign.id,
        text: Fixture.PlayerActionLeaveBridge,
      });

      assert.equal(turnTwoResult.plan.sceneChanged, true);
      assert.equal(turnTwoResult.sceneState.sceneNumber, 2);

      const turnTwoNarratorMessages = calls[3].payload.messages;
      const turnTwoSystemPrompt = turnTwoNarratorMessages[0].content;
      const turnTwoHistory = NarratorMessageShape.history(turnTwoNarratorMessages);
      const turnTwoFinalUser = NarratorMessageShape.finalUserContent(turnTwoNarratorMessages);
      const expectedSceneOneHeader = `[Scene #1: ${Fixture.LocationNorthGate} | Day 1, ${Fixture.TimeMorning}]`;
      assert.equal(turnTwoHistory.length >= Fixture.MinimumHistoryLength, true);
      assert.equal(turnTwoHistory[0].role, TurnRole.User);
      assert.equal(turnTwoHistory[0].content.startsWith(expectedSceneOneHeader), true);
      assert.equal(
        turnTwoHistory.some((message) => message.role === TurnRole.Assistant && message.content === Fixture.NarrationFour),
        true,
      );
      const activeTags = TagReader.read(turnTwoSystemPrompt, Narrator.Settings.Tag.ActiveEncounters);
      assert.equal(activeTags.length, 1);
      assert.equal(activeTags[0].body.includes(Fixture.HandleElfOne), true);
      assert.equal(activeTags[0].body.includes(Fixture.HandleOrcOne), false);
      assert.equal(turnTwoFinalUser.includes(Narrator.Settings.IntentPrefix), true);
      assert.equal(turnTwoFinalUser.includes(Fixture.HandleOrcOne), true);

      const npcsAfterTurnTwo = store.listAllEncounterNpcs(campaign.id);
      const orcAfterLeave = npcsAfterTurnTwo.find((npc) => npc.handle === Fixture.HandleOrcOne);
      const elfAfterStay = npcsAfterTurnTwo.find((npc) => npc.handle === Fixture.HandleElfOne);
      assert.equal(orcAfterLeave.active, false);
      assert.equal(orcAfterLeave.leftTurnSeq, 4);
      assert.equal(elfAfterStay.active, true);
      assert.equal(elfAfterStay.status, Fixture.StatusRoadMarch);

      await engine.runTurn({
        campaignId: campaign.id,
        text: Fixture.PlayerActionReturnGrok,
      });

      const turnThreeDirectorPrompt = calls[4].payload.messages[1].content;
      assert.equal(turnThreeDirectorPrompt.includes(Fixture.DepartedEncountersTagOpen), true);
      assert.equal(turnThreeDirectorPrompt.includes(Fixture.HandleOrcOne), true);

      const npcsAfterReturn = store.listAllEncounterNpcs(campaign.id);
      const revivedOrc = npcsAfterReturn.find((npc) => npc.handle === Fixture.HandleOrcOne);
      assert.equal(revivedOrc.id, orcAfterLeave.id);
      assert.equal(revivedOrc.active, true);
      assert.equal(revivedOrc.leftTurnSeq, null);
      assert.equal(revivedOrc.appearance, Fixture.AppearanceGrok);
      assert.equal(revivedOrc.demeanor, Fixture.DemeanorWary);
      assert.equal(revivedOrc.status, Fixture.StatusCatchingUp);
    } finally {
      store.close();
    }
  });

  it('auto-loads glossary definition for Narrator when Director draws an on_mention term from the index, and supports glossary in ensemble', async () => {
    const { store, campaign, throwingScribe, throwingPedant } = createSoloWorld();
    try {
      store.createGlossaryEntry(campaign.id, {
        term: Fixture.TermIronLaw,
        aliases: [],
        definition: Fixture.DefIronLaw,
        alwaysActive: true,
      });
      store.createGlossaryEntry(campaign.id, {
        term: Fixture.TermRedTide,
        aliases: [],
        definition: Fixture.DefRedTide,
        alwaysActive: false,
      });
      store.createGlossaryEntry(campaign.id, {
        term: Fixture.TermGlassTower,
        aliases: [],
        definition: Fixture.DefGlassTower,
        alwaysActive: false,
      });

      const directorReply = [
        `<scene changed="${Fixture.SceneChangedNo}">${Fixture.LocationNorthGate} | day 1 | ${Fixture.TimeMorning} | ${SceneType.Public}</scene>`,
        `<situation>${Fixture.SituationBayWatch}</situation>`,
        Fixture.InputPlayerTag,
        Fixture.EncounterNoTag,
        `<pacing>${Director.Settings.Pacing.NarratorOnly}</pacing>`,
        `<narrator>${Fixture.NarratorDirRedTide}</narrator>`,
        `<style>${SceneStyle.None}</style>`,
      ].join(Fixture.LineSeparator);

      const { client, calls } = createScriptedOpenRouterClient(
        [
          { text: directorReply },
          buildNarrationStream(Fixture.NarrationRedTide),
        ],
        store,
      );

      const engine = new TurnEngine({
        store,
        client,
        scribeService: throwingScribe,
        pedantService: throwingPedant,
        modelCatalog: createCatalogStub(),
      });

      await engine.runTurn({
        campaignId: campaign.id,
        text: Fixture.PlayerActionRedTide,
      });

      const directorUserPrompt = calls[0].payload.messages[1].content;
      assert.equal(directorUserPrompt.includes(Fixture.DefIronLaw), true);
      assert.equal(directorUserPrompt.includes(GlossaryMatcher.Settings.IndexPrefix), true);
      assert.equal(directorUserPrompt.includes(Fixture.TermRedTide), true);
      assert.equal(directorUserPrompt.includes(Fixture.DefRedTide), false);

      const narratorSystemPrompt = calls[1].payload.messages[0].content;
      assert.equal(narratorSystemPrompt.includes(Fixture.DefIronLaw), true);
      assert.equal(narratorSystemPrompt.includes(Fixture.DefRedTide), true);
      assert.equal(narratorSystemPrompt.includes(Fixture.TermGlassTower), false);
      assert.equal(narratorSystemPrompt.includes(GlossaryMatcher.Settings.IndexPrefix), false);
      assert.equal(calls[1].payload.messages[1].content.includes(Fixture.GlossaryTagOpen), false);
    } finally {
      store.close();
    }

    const ensembleStore = new SqliteStore(Fixture.MemoryDbPath);
    try {
      ensembleStore.updateSettings({
        pedantEnabled: false,
        models: {
          director: Fixture.ModelDirector,
          composer: Fixture.ModelComposer,
          main: Fixture.ModelMain,
          recurring: Fixture.ModelRecurring,
          scribe: Fixture.ModelScribe,
        },
      });
      const ensembleCampaign = ensembleStore.createCampaign({
        title: Fixture.EnsembleCampaignTitle,
        campaignType: CampaignType.Ensemble,
        premise: Fixture.CampaignPremise,
        styleNotes: Fixture.CampaignStyleNotes,
        scribeInterval: 0,
        sceneState: {
          sceneNumber: 1,
          day: 1,
          timeLabel: Fixture.TimeMorning,
          location: Fixture.LocationNorthGate,
          sceneType: SceneType.Public,
          presentIds: [],
          remoteIds: [],
          offscreenNotes: {},
          activeWalkOns: [],
        },
      });
      const ensemblePlayer = ensembleStore.createCharacter(ensembleCampaign.id, {
        slug: Fixture.PlayerSlug,
        name: Fixture.PlayerName,
        isPlayer: true,
        tier: CharacterTier.Main,
      });
      ensembleStore.updateCampaign(ensembleCampaign.id, {
        sceneState: {
          ...ensembleStore.getCampaign(ensembleCampaign.id).sceneState,
          presentIds: [ensemblePlayer.id],
        },
      });
      ensembleStore.createGlossaryEntry(ensembleCampaign.id, {
        term: Fixture.TermIronLaw,
        aliases: [],
        definition: Fixture.DefIronLaw,
        alwaysActive: true,
      });

      const ensembleDirectorReply = [
        `<scene changed="${Fixture.SceneChangedNo}">${Fixture.LocationNorthGate} | day 1 | ${Fixture.TimeMorning} | ${SceneType.Public}</scene>`,
        `<situation>${Fixture.SituationBridgeFour}</situation>`,
        Fixture.InputPlayerTag,
        `<present>${Fixture.PlayerSlug}</present>`,
        Fixture.RemoteEmptyTag,
        Fixture.EncounterNoTag,
        `<pacing>${Director.Settings.Pacing.NarratorOnly}</pacing>`,
        `<narrator>${Fixture.NarratorDirEnsemble}</narrator>`,
        `<style>${SceneStyle.None}</style>`,
      ].join(Fixture.LineSeparator);

      const { client, calls } = createScriptedOpenRouterClient(
        [
          { text: ensembleDirectorReply },
          buildNarrationStream(Fixture.NarrationEnsemble),
        ],
        ensembleStore,
      );
      const scribeService = new ScribeService({
        store: ensembleStore,
        client,
        modelCatalog: createCatalogStub(),
      });
      const ensembleEngine = new TurnEngine({
        store: ensembleStore,
        client,
        scribeService,
        modelCatalog: createCatalogStub(),
      });

      await ensembleEngine.runTurn({
        campaignId: ensembleCampaign.id,
        text: Fixture.PlayerActionEnsembleGlossary,
      });

      const ensembleDirectorPrompt = calls[0].payload.messages[1].content;
      const dirGlossaryPos = ensembleDirectorPrompt.indexOf(Fixture.GlossaryTagOpen);
      const dirRecentPos = ensembleDirectorPrompt.indexOf(Fixture.RecentTurnsMarker);
      assert.equal(dirGlossaryPos >= 0, true);
      assert.equal(dirRecentPos > dirGlossaryPos, true);

      const ensembleNarratorPrompt = calls[1].payload.messages[0].content;
      const narGlossaryPos = ensembleNarratorPrompt.indexOf(Fixture.GlossaryTagOpen);
      const narStoryPos = ensembleNarratorPrompt.indexOf(Fixture.StoryStateTagOpen);
      assert.equal(narGlossaryPos >= 0, true);
      assert.equal(narStoryPos > narGlossaryPos, true);
      assert.equal(ensembleNarratorPrompt.includes(Fixture.DoubleGlossaryOpen), false);
      assert.equal(ensembleNarratorPrompt.includes(Fixture.DefIronLaw), true);
      assert.equal(calls[1].payload.messages[1].content.includes(Fixture.GlossaryTagOpen), false);
      assert.equal(calls[1].payload.messages[1].content.includes(Fixture.StoryStateTagOpen), false);
    } finally {
      ensembleStore.close();
    }
  });

  it('restores encounterNpcsBefore on regenerateLastTurn and deleteLastTurnPair, and edits beats without Scribe', async () => {
    const { store, campaign, throwingScribe, throwingPedant } = createSoloWorld();
    try {
      const turnOneDirector = [
        `<scene changed="${Fixture.SceneChangedNo}">${Fixture.LocationNorthGate} | day 1 | ${Fixture.TimeMorning} | ${SceneType.Public}</scene>`,
        `<situation>${Fixture.SituationBridgeFour}</situation>`,
        Fixture.InputPlayerTag,
        Fixture.EncounterNoTag,
        `<pacing>${Director.Settings.Pacing.NarratorOnly}</pacing>`,
        `<narrator>${Fixture.NarratorDirFour}</narrator>`,
        `<style>${SceneStyle.None}</style>`,
        `<npc_add handle="${Fixture.HandleOrcOne}" name="${Fixture.NameGrok}" species="${Fixture.OrcLabel}" gender="${Fixture.MaleLabel}" age="${Fixture.AdultLabel}" role="${Fixture.RoleMercenary}" demeanor="${Fixture.DemeanorHostile}" status="${Fixture.StatusBridge}">${Fixture.AppearanceGrok}</npc_add>`,
      ].join(Fixture.LineSeparator);

      const turnTwoDirector = [
        `<scene changed="${Fixture.SceneChangedNo}">${Fixture.LocationNorthGate} | day 1 | ${Fixture.TimeMorning} | ${SceneType.Public}</scene>`,
        `<situation>${Fixture.SituationCrossingTalk}</situation>`,
        Fixture.InputPlayerTag,
        Fixture.EncounterNoTag,
        `<pacing>${Director.Settings.Pacing.NarratorOnly}</pacing>`,
        `<narrator>${Fixture.NarratorDirMutate}</narrator>`,
        `<style>${SceneStyle.None}</style>`,
        `<npc_add handle="${Fixture.HandleElfOne}" name="${Fixture.NameLyra}" species="${Fixture.ElfLabel}" gender="${Fixture.FemaleLabel}" age="${Fixture.EarlyTwentiesLabel}" role="${Fixture.RoleScout}" demeanor="${Fixture.DemeanorWatchful}" status="${Fixture.StatusWall}">${Fixture.AppearanceElf}</npc_add>`,
        `<npc_leave handle="${Fixture.HandleOrcOne}"/>`,
      ].join(Fixture.LineSeparator);

      const regenDirector = [
        `<scene changed="${Fixture.SceneChangedNo}">${Fixture.LocationNorthGate} | day 1 | ${Fixture.TimeMorning} | ${SceneType.Public}</scene>`,
        `<situation>${Fixture.SituationCrossingTalk}</situation>`,
        Fixture.InputPlayerTag,
        Fixture.EncounterNoTag,
        `<pacing>${Director.Settings.Pacing.NarratorOnly}</pacing>`,
        `<narrator>${Fixture.NarratorDirMutate}</narrator>`,
        `<style>${SceneStyle.None}</style>`,
        `<npc_update handle="${Fixture.HandleOrcOne}" demeanor="${Fixture.DemeanorGuarded}" status="${Fixture.StatusParley}"/>`,
      ].join(Fixture.LineSeparator);

      const { client, calls } = createScriptedOpenRouterClient(
        [
          { text: turnOneDirector },
          buildNarrationStream(Fixture.NarrationFour),
          { text: turnTwoDirector },
          buildNarrationStream(Fixture.NarrationTurnTwo),
          { text: regenDirector },
          buildNarrationStream(Fixture.NarrationRegenAlt),
        ],
        store,
      );

      const engine = new TurnEngine({
        store,
        client,
        scribeService: throwingScribe,
        pedantService: throwingPedant,
        modelCatalog: createCatalogStub(),
      });

      await engine.runTurn({ campaignId: campaign.id, text: Fixture.PlayerActionFourApproaching });
      const npcsAfterTurnOne = store.listAllEncounterNpcs(campaign.id);
      assert.equal(npcsAfterTurnOne.length, 1);
      const originalOrcId = npcsAfterTurnOne[0].id;

      await engine.runTurn({ campaignId: campaign.id, text: Fixture.PlayerActionTurnTwo });
      assert.equal(store.listAllEncounterNpcs(campaign.id).length, 2);

      const regenResult = await engine.regenerateLastTurn({ campaignId: campaign.id });
      const regenDirectorPrompt = calls[4].payload.messages[1].content;
      assert.equal(regenDirectorPrompt.includes(Fixture.HandleOrcOne), true);
      assert.equal(regenDirectorPrompt.includes(Fixture.HandleElfOne), false);
      assert.equal(regenDirectorPrompt.includes(Fixture.DepartedEncountersTagOpen), false);

      const regenNarratorMessages = calls[5].payload.messages;
      const regenFinalUser = NarratorMessageShape.finalUserContent(regenNarratorMessages);
      assert.equal(
        NarratorMessageShape.history(regenNarratorMessages).some((message) => message.content.includes(Fixture.NarrationTurnTwo)),
        false,
      );
      assert.equal(
        regenNarratorMessages.filter((message) => message.content.includes(Fixture.PlayerActionTurnTwo)).length,
        1,
      );
      assert.equal(
        regenFinalUser.endsWith(
          `${Narrator.Settings.StageNoteClose}${Narrator.Settings.SectionSeparator}${HistoryMessageText.speakerLine(Fixture.PlayerName, Fixture.PlayerActionTurnTwo)}`,
        ),
        true,
      );

      const npcsAfterRegen = store.listAllEncounterNpcs(campaign.id);
      assert.equal(npcsAfterRegen.length, 1);
      assert.equal(npcsAfterRegen[0].id, originalOrcId);
      assert.equal(npcsAfterRegen[0].active, true);
      assert.equal(npcsAfterRegen[0].status, Fixture.StatusParley);
      assert.equal(regenResult.assistantTurn.beats[0].text, Fixture.NarrationRegenAlt);

      const editResult = engine.editTurn({
        campaignId: campaign.id,
        turnId: regenResult.assistantTurn.id,
        text: Fixture.EditedBeatText,
      });
      assert.equal(editResult.turn.beats[0].text, Fixture.EditedBeatText);

      const deleteResult = engine.deleteLastTurnPair({ campaignId: campaign.id });
      assert.equal(Array.isArray(deleteResult.restoredEncounterNpcs), true);
      assert.equal(deleteResult.restoredEncounterNpcs.length, 1);
      assert.equal(deleteResult.restoredEncounterNpcs[0].id, originalOrcId);
      assert.equal(deleteResult.restoredEncounterNpcs[0].status, Fixture.StatusBridge);
      assert.equal(store.listAllEncounterNpcs(campaign.id)[0].status, Fixture.StatusBridge);
    } finally {
      store.close();
    }
  });

  it('enforces mandatory context budgets for Solo Director and Solo Narrator', async () => {
    const { store, campaign, throwingScribe, throwingPedant } = createSoloWorld();
    try {
      const { client } = createScriptedOpenRouterClient([], store);
      const tinyDirectorEngine = new TurnEngine({
        store,
        client,
        scribeService: throwingScribe,
        pedantService: throwingPedant,
        modelCatalog: createCatalogStub({
          [Fixture.ModelDirector]: 500,
          [Fixture.ModelComposer]: null,
        }),
      });
      await assert.rejects(
        () => tinyDirectorEngine.runTurn({ campaignId: campaign.id, text: Fixture.PlayerActionMiss }),
        Fixture.MandatoryOverflowPattern,
      );

      const directorReply = [
        `<scene changed="${Fixture.SceneChangedNo}">${Fixture.LocationNorthGate} | day 1 | ${Fixture.TimeMorning} | ${SceneType.Public}</scene>`,
        `<situation>${Fixture.SituationBridgeFour}</situation>`,
        Fixture.InputPlayerTag,
        Fixture.EncounterNoTag,
        `<pacing>${Director.Settings.Pacing.NarratorOnly}</pacing>`,
        `<narrator>${Fixture.NarratorDirFour}</narrator>`,
        `<style>${SceneStyle.None}</style>`,
      ].join(Fixture.LineSeparator);
      const { client: narratorOverflowClient } = createScriptedOpenRouterClient(
        [{ text: directorReply }],
        store,
      );
      const tinyNarratorEngine = new TurnEngine({
        store,
        client: narratorOverflowClient,
        scribeService: throwingScribe,
        pedantService: throwingPedant,
        modelCatalog: createCatalogStub({
          [Fixture.ModelDirector]: null,
          [Fixture.ModelComposer]: 500,
        }),
      });
      await assert.rejects(
        () => tinyNarratorEngine.runTurn({ campaignId: campaign.id, text: Fixture.PlayerActionMiss }),
        Fixture.MandatoryOverflowPattern,
      );
    } finally {
      store.close();
    }
  });

  it('sends alternating Narrator history from the wizard opening turn through follow-up turns within the budget', async () => {
    const store = createSoloStore();
    const { throwingScribe, throwingPedant } = createForbiddenSoloServices();
    try {
      const created = store.createCampaignFromWizard({
        campaignType: CampaignType.Solo,
        title: Fixture.SoloCampaignTitle,
        premise: Fixture.CampaignPremise,
        styleNotes: Fixture.CampaignStyleNotes,
        encounterConfig: Fixture.SoloEncounterConfig,
        sceneState: {
          location: Fixture.LocationNorthGate,
          day: 1,
          timeLabel: Fixture.TimeMorning,
          sceneType: SceneType.Public,
        },
        player: {
          slug: Fixture.PlayerSlug,
          name: Fixture.PlayerName,
          aliases: [Fixture.PlayerAlias],
          card: {
            age: Fixture.PlayerAge,
            hair: Fixture.PlayerHair,
            personalitySummary: Fixture.PlayerPersonality,
          },
        },
        cast: [],
        glossary: [],
        openingMessage: Fixture.WizardOpeningMessage,
      });
      const directorReply = [
        `<scene changed="${Fixture.SceneChangedNo}">${Fixture.LocationNorthGate} | day 1 | ${Fixture.TimeMorning} | ${SceneType.Public}</scene>`,
        `<situation>${Fixture.SituationBridgeFour}</situation>`,
        Fixture.InputPlayerTag,
        Fixture.EncounterNoTag,
        `<pacing>${Director.Settings.Pacing.NarratorOnly}</pacing>`,
        `<narrator>${Fixture.NarratorDirFour}</narrator>`,
        `<style>${SceneStyle.None}</style>`,
      ].join(Fixture.LineSeparator);
      const { client, calls } = createScriptedOpenRouterClient(
        [
          { text: directorReply },
          buildNarrationStream(Fixture.NarrationFour),
          { text: directorReply },
          buildNarrationStream(Fixture.NarrationSceneTwo),
        ],
        store,
      );
      const engine = new TurnEngine({
        store,
        client,
        scribeService: throwingScribe,
        pedantService: throwingPedant,
        modelCatalog: createCatalogStub({ [Fixture.ModelComposer]: Fixture.WizardContextLength }),
      });

      await engine.runTurn({ campaignId: created.campaign.id, text: Fixture.PlayerActionFourApproaching });
      await engine.runTurn({ campaignId: created.campaign.id, text: Fixture.PlayerActionTurnTwo });
      assert.equal(calls.length, Fixture.WizardCallCount);

      const narratorBudget = RequestBudget.create({
        contextLength: Fixture.WizardContextLength,
        replyReserve: store.getSettings().replyReserve,
        charsPerToken: RequestBudget.charsPerToken({ store, model: Fixture.ModelComposer }),
      });
      const openingNarration = Fixture.WizardOpeningMessage;
      for (const narratorCall of [calls[1], calls[3]]) {
        const narratorMessages = narratorCall.payload.messages;
        NarratorMessageShape.assertAlternates(narratorMessages);
        const promptTokens = narratorMessages.reduce(
          (total, message) => total + narratorBudget.estimate(message.content),
          0,
        );
        assert.equal(promptTokens <= narratorBudget.limitTokens, true);
      }

      const turnOneHistory = NarratorMessageShape.history(calls[1].payload.messages);
      assert.equal(turnOneHistory.length, Fixture.OpeningHistoryLength);
      assert.equal(turnOneHistory[0].role, TurnRole.User);
      assert.equal(turnOneHistory[0].content.endsWith(Narrator.Settings.OpeningLeadIn), true);
      assert.equal(turnOneHistory[1].role, TurnRole.Assistant);
      assert.equal(turnOneHistory[1].content, openingNarration);

      const turnTwoHistory = NarratorMessageShape.history(calls[3].payload.messages);
      assert.equal(turnTwoHistory.length, Fixture.SecondTurnHistoryLength);
      assert.equal(turnTwoHistory[0].content.endsWith(Narrator.Settings.OpeningLeadIn), true);
      assert.equal(turnTwoHistory[1].content, openingNarration);
      assert.equal(turnTwoHistory[2].role, TurnRole.User);
      assert.equal(turnTwoHistory[2].content.includes(Fixture.PlayerActionFourApproaching), true);
      assert.equal(turnTwoHistory[3].role, TurnRole.Assistant);
      assert.equal(turnTwoHistory[3].content, Fixture.NarrationFour);
    } finally {
      store.close();
    }
  });

  /**
   * @param {{store: SqliteStore, campaign: object, throwingScribe: object, throwingPedant: object}} world
   * @param {string} [style]
   * @returns {Promise<Array<{payload: {messages: ReadonlyArray<{content: string}>}}>>}
   * @throws {Error}
   */
  async function runSoloRulesTurn(world, style = SceneStyle.None) {
    const directorReply = [
      `<scene changed="${Fixture.SceneChangedNo}">${Fixture.LocationNorthGate} | day 1 | ${Fixture.TimeMorning} | ${SceneType.Public}</scene>`,
      `<situation>${Fixture.SituationBridgeFour}</situation>`,
      Fixture.InputPlayerTag,
      Fixture.EncounterNoTag,
      `<pacing>${Director.Settings.Pacing.NarratorOnly}</pacing>`,
      `<narrator>${Fixture.NarratorDirFour}</narrator>`,
      `<style>${style}</style>`,
    ].join(Fixture.LineSeparator);
    const { client, calls } = createScriptedOpenRouterClient(
      [{ text: directorReply }, buildNarrationStream(Fixture.NarrationFour)],
      world.store,
    );
    const engine = new TurnEngine({
      store: world.store,
      client,
      scribeService: world.throwingScribe,
      pedantService: world.throwingPedant,
      modelCatalog: createCatalogStub(),
    });
    await engine.runTurn({ campaignId: world.campaign.id, text: Fixture.PlayerActionMiss });
    return calls;
  }

  const SOLO_REQUEST_SUITE = Object.freeze({
    DirectorIndex: 0,
    NarratorIndex: 1,
    SystemIndex: 0,
    RequestCount: 2,
  });

  describe('Solo campaign rules', () => {
    const SOLO_RULES_SUITE = Object.freeze({
      DirectorRuleId: 'D2',
      NarratorRuleId: 'N4',
    });

    it('sends the authority line and the stage core rules to the Solo Director and Narrator', async () => {
      const world = createSoloWorld();
      try {
        const rules = world.store.listCampaignRules(world.campaign.id);
        const calls = await runSoloRulesTurn(world);
        assert.equal(calls.length, SOLO_REQUEST_SUITE.RequestCount);
        const directorSystem = calls[SOLO_REQUEST_SUITE.DirectorIndex].payload.messages[SOLO_REQUEST_SUITE.SystemIndex].content;
        const narratorSystem = calls[SOLO_REQUEST_SUITE.NarratorIndex].payload.messages[SOLO_REQUEST_SUITE.SystemIndex].content;
        assert.equal(AuthorityLine.of(directorSystem, RuleStage.Director), RuleLines.Settings.AuthorityLine);
        assert.equal(AuthorityLine.of(narratorSystem, RuleStage.Narrator), RuleLines.Settings.AuthorityLine);
        assert.equal(directorSystem.includes(Director.Settings.CampaignRulesHeader), true);
        assert.equal(narratorSystem.includes(`<${RuleLines.Settings.BlockTag}>`), true);
        for (const directorLine of RuleLines.core(rules, RuleStage.Director)) {
          assert.equal(directorSystem.includes(directorLine), true);
        }
        for (const narratorLine of RuleLines.core(rules, RuleStage.Narrator)) {
          assert.equal(narratorSystem.includes(narratorLine), true);
        }
      } finally {
        world.store.close();
      }
    });

    it('leaves a switched-off director rule and a switched-off narrator rule out of the Solo requests', async () => {
      const world = createSoloWorld();
      try {
        const directorText = CampaignRuleText.of(world.store, world.campaign.id, SOLO_RULES_SUITE.DirectorRuleId);
        const narratorText = CampaignRuleText.of(world.store, world.campaign.id, SOLO_RULES_SUITE.NarratorRuleId);
        world.store.updateCampaign(world.campaign.id, {
          rules: [SOLO_RULES_SUITE.DirectorRuleId, SOLO_RULES_SUITE.NarratorRuleId].map((ruleId) => ({
            ruleId,
            enabled: false,
          })),
        });
        const calls = await runSoloRulesTurn(world);
        for (const callRecord of calls) {
          const systemText = callRecord.payload.messages[SOLO_REQUEST_SUITE.SystemIndex].content;
          assert.equal(systemText.includes(RuleLines.Settings.AuthorityLine), true);
          assert.equal(systemText.includes(directorText), false);
          assert.equal(systemText.includes(narratorText), false);
        }
      } finally {
        world.store.close();
      }
    });

    it('Solo requests carry no overrule block', async () => {
      const world = createSoloWorld();
      try {
        const calls = await runSoloRulesTurn(world);
        assert.equal(calls.length, SOLO_REQUEST_SUITE.RequestCount);
        for (const callRecord of calls) {
          const promptText = callRecord.payload.messages.map((message) => message.content).join(Director.Settings.LineSeparator);
          assert.equal(promptText.includes(Director.Settings.PlayerOverrulesHeader), false);
          assert.equal(promptText.includes(`<${PlayerOverrules.Settings.BlockTag}>`), false);
        }
      } finally {
        world.store.close();
      }
    });
  });

  describe('Solo tone and scene style', () => {
    const SOLO_TONE_SUITE = Object.freeze({
      StyleNotesHeader: 'STYLE NOTES:',
    });

    it('puts the campaign tone, the scene style text and the narrator style rules in one end block before direction', async () => {
      const world = createSoloWorld();
      try {
        const styleRuleLines = RuleLines.style(
          world.store.listCampaignRules(world.campaign.id),
          RuleStage.Narrator,
          SceneStyle.Tension,
        );
        const sceneStyleText = world.store.getCampaignSceneStyles(world.campaign.id)[SceneStyle.Tension];
        const expectedToneBlock = [
          ToneBlock.Settings.FixedLine,
          ToneBlock.Settings.LengthHierarchyLine,
          ...CampaignLines.labeled([[ToneBlock.Settings.Label.Tone, Fixture.CampaignStyleNotes], [ToneBlock.Settings.Label.SceneStyle, sceneStyleText]]),
          ...styleRuleLines,
        ].join(Narrator.Settings.LineSeparator);
        const calls = await runSoloRulesTurn(world, SceneStyle.Tension);
        assert.equal(calls.length, SOLO_REQUEST_SUITE.RequestCount);
        assert.equal(styleRuleLines.length > 0, true);
        const endText = NarratorMessageShape.finalUserContent(calls[SOLO_REQUEST_SUITE.NarratorIndex].payload.messages);
        const anchorNeedle = `${Narrator.Settings.StageNoteOpen}${Narrator.Settings.LineSeparator}${expectedToneBlock}${Narrator.Settings.LineSeparator}${TurnEngine.Settings.SceneAnchorPrefix}`;
        const anchorStart = endText.indexOf(anchorNeedle);
        assert.equal(anchorStart >= TurnEngine.Settings.Zero, true);
        const afterAnchorPrefix = endText.slice(anchorStart + anchorNeedle.length);
        const lineBreakIndex = afterAnchorPrefix.indexOf(Narrator.Settings.LineSeparator);
        assert.equal(lineBreakIndex >= TurnEngine.Settings.Zero, true);
        assert.equal(
          afterAnchorPrefix.slice(lineBreakIndex + Narrator.Settings.LineSeparator.length).startsWith(Narrator.Settings.IntentPrefix),
          true,
        );
      } finally {
        world.store.close();
      }
    });

    it('sends the plain conversation sheet when the scene type is none', async () => {
      const world = createSoloWorld();
      try {
        const expectedNoteStart = [
          Narrator.Settings.StageNoteOpen,
          ToneBlock.Settings.FixedLine,
          ToneBlock.Settings.LengthHierarchyLine,
          ...CampaignLines.labeled([
            [ToneBlock.Settings.Label.Tone, Fixture.CampaignStyleNotes],
            [ToneBlock.Settings.Label.SceneStyle, SceneStyle.PlainText],
          ]),
          ...RuleLines.style(world.store.listCampaignRules(world.campaign.id), RuleStage.Narrator, SceneStyle.None),
          TurnEngine.Settings.SceneAnchorPrefix,
        ].join(Narrator.Settings.LineSeparator);
        const calls = await runSoloRulesTurn(world);
        assert.equal(calls.length, SOLO_REQUEST_SUITE.RequestCount);
        const endText = NarratorMessageShape.finalUserContent(calls[SOLO_REQUEST_SUITE.NarratorIndex].payload.messages);
        assert.equal(endText.includes(expectedNoteStart), true);
      } finally {
        world.store.close();
      }
    });

    it('keeps the style notes out of the Solo Narrator system message', async () => {
      const world = createSoloWorld();
      try {
        const calls = await runSoloRulesTurn(world, SceneStyle.Tension);
        const narratorSystem = calls[SOLO_REQUEST_SUITE.NarratorIndex].payload.messages[SOLO_REQUEST_SUITE.SystemIndex].content;
        assert.equal(narratorSystem.includes(Fixture.CampaignStyleNotes), false);
      } finally {
        world.store.close();
      }
    });

    it('keeps STYLE NOTES with the notes in the Solo Director request', async () => {
      const world = createSoloWorld();
      try {
        const calls = await runSoloRulesTurn(world, SceneStyle.Tension);
        const directorText = calls[SOLO_REQUEST_SUITE.DirectorIndex].payload.messages
          .map((message) => message.content)
          .join(Director.Settings.LineSeparator);
        assert.equal(
          directorText.includes(`${SOLO_TONE_SUITE.StyleNotesHeader}${Director.Settings.LineSeparator}${Fixture.CampaignStyleNotes}`),
          true,
        );
      } finally {
        world.store.close();
      }
    });
  });
});

describe('ModelAvailabilityService solo scoping and checkResolvedModel', () => {
  it('allows solo turns when main, recurring, scribe, and overrides are unserved, and blocks when director or composer is unserved', () => {
    const statuses = new Map([
      [Fixture.ModelDirector, ModelAvailability.Served],
      [Fixture.ModelComposer, ModelAvailability.Served],
      [Fixture.ModelMain, ModelAvailability.Unserved],
      [Fixture.ModelRecurring, ModelAvailability.Unserved],
      [Fixture.ModelScribe, ModelAvailability.Unserved],
      [Fixture.ModelOverrideUnserved, ModelAvailability.Unserved],
    ]);

    const fakeCatalog = {
      /**
       * @returns {Promise<{outcome: string, reason: null, cacheWarning: null}>}
       */
      async checkModel() {
        return { outcome: ModelAvailability.Served, reason: null, cacheWarning: null };
      },
      /**
       * @param {string} modelId
       * @returns {string | null}
       */
      modelStatus(modelId) {
        return statuses.get(modelId) ?? null;
      },
      /**
       * @param {string} modelId
       * @returns {string | null}
       */
      modelCheckedAt(modelId) {
        return statuses.has(modelId) ? Fixture.CheckedTimestamp : null;
      },
    };
    const fakeStore = {
      /**
       * @returns {{models: Record<string, string>}}
       */
      getSettings() {
        return {
          models: {
            director: Fixture.ModelDirector,
            composer: Fixture.ModelComposer,
            main: Fixture.ModelMain,
            recurring: Fixture.ModelRecurring,
            scribe: Fixture.ModelScribe,
          },
        };
      },
    };
    const fakeScribe = {
      /**
       * @returns {Array<{name: string, archived: boolean, modelOverride: string}>}
       */
      listAllCharacters() {
        return [{ name: Fixture.NpcNameLize, archived: false, modelOverride: Fixture.ModelOverrideUnserved }];
      },
    };

    const availabilityService = new ModelAvailabilityService({
      modelCatalog: fakeCatalog,
      store: fakeStore,
      scribeService: fakeScribe,
    });

    const soloProfile = CampaignTypeProfile.for(CampaignType.Solo);
    const ensembleProfile = CampaignTypeProfile.for(CampaignType.Ensemble);

    assert.equal(
      availabilityService.blockingMessage(Fixture.SoloCampaignTitle, {
        slots: soloProfile.requiredModelSlots,
        includeOverrides: soloProfile.usesCharacterBrains,
      }),
      null,
    );
    assert.match(
      availabilityService.blockingMessage(Fixture.EnsembleCampaignTitle, {
        slots: ensembleProfile.requiredModelSlots,
        includeOverrides: ensembleProfile.usesCharacterBrains,
      }),
      Fixture.RefusedPattern,
    );

    statuses.set(Fixture.ModelDirector, ModelAvailability.Unserved);
    assert.match(
      availabilityService.blockingMessage(Fixture.SoloCampaignTitle, {
        slots: soloProfile.requiredModelSlots,
        includeOverrides: soloProfile.usesCharacterBrains,
      }),
      Fixture.RefusedPattern,
    );

    statuses.set(Fixture.ModelDirector, ModelAvailability.Served);
    statuses.set(Fixture.ModelComposer, ModelAvailability.Unserved);
    assert.match(
      availabilityService.blockingMessage(Fixture.SoloCampaignTitle, {
        slots: soloProfile.requiredModelSlots,
        includeOverrides: soloProfile.usesCharacterBrains,
      }),
      Fixture.RefusedPattern,
    );
  });

  it('validates format, cached status, and on-demand override checks in checkResolvedModel', async () => {
    const statuses = new Map([
      [Fixture.ModelDirector, ModelAvailability.Served],
      [Fixture.ModelOverrideUnserved, ModelAvailability.Unserved],
    ]);
    const checkCalls = [];
    const checkOutcomes = new Map([
      [Fixture.ModelOverrideGood, { outcome: ModelAvailability.Served, reason: null, cacheWarning: null }],
      [Fixture.ModelOverrideUnchecked, { outcome: ModelAvailability.Unchecked, reason: Fixture.UncheckedReason, cacheWarning: null }],
      [Fixture.ModelMain, { outcome: ModelAvailability.Unserved, reason: null, cacheWarning: null }],
    ]);

    const fakeCatalog = {
      /**
       * @param {string} modelId
       * @param {{signal?: AbortSignal | null}} options
       * @returns {Promise<{outcome: string, reason: string | null, cacheWarning: null}>}
       */
      async checkModel(modelId, options) {
        checkCalls.push({ modelId, signal: options.signal });
        return checkOutcomes.get(modelId) ?? { outcome: ModelAvailability.Served, reason: null, cacheWarning: null };
      },
      /**
       * @param {string} modelId
       * @returns {string | null}
       */
      modelStatus(modelId) {
        return statuses.get(modelId) ?? null;
      },
      /**
       * @param {string} modelId
       * @returns {string | null}
       */
      modelCheckedAt(modelId) {
        return statuses.has(modelId) ? Fixture.CheckedTimestamp : null;
      },
    };

    const availabilityService = new ModelAvailabilityService({
      modelCatalog: fakeCatalog,
      store: {
        /**
         * @returns {{models: Record<string, string>}}
         */
        getSettings() {
          return { models: {} };
        },
      },
      scribeService: {
        /**
         * @returns {Array<object>}
         */
        listAllCharacters() {
          return [];
        },
      },
    });

    await assert.rejects(
      () => availabilityService.checkResolvedModel(Fixture.ModelDirector, { isOverride: Fixture.InvalidBooleanFlag }),
      TypeError,
    );

    const blankCheck = await availabilityService.checkResolvedModel(Fixture.BlankSpaces);
    assert.deepEqual(blankCheck, {
      ok: false,
      statusCode: 400,
      message: Fixture.MissingDirectorModelError,
    });
    const nullCheck = await availabilityService.checkResolvedModel(null);
    assert.deepEqual(nullCheck, {
      ok: false,
      statusCode: 400,
      message: Fixture.MissingDirectorModelError,
    });

    const invalidOverride = await availabilityService.checkResolvedModel(Fixture.ModelOverrideInvalid, {
      isOverride: true,
    });
    assert.equal(invalidOverride.ok, false);
    assert.equal(invalidOverride.statusCode, 400);
    assert.match(invalidOverride.message, Fixture.NotValidModelPattern);
    assert.equal(checkCalls.length, 0);

    const cachedUnserved = await availabilityService.checkResolvedModel(Fixture.ModelOverrideUnserved, {
      isOverride: false,
    });
    assert.equal(cachedUnserved.ok, false);
    assert.equal(cachedUnserved.statusCode, 409);
    assert.match(cachedUnserved.message, Fixture.NotServedPattern);
    assert.equal(checkCalls.length, 0);

    const cachedServedOverride = await availabilityService.checkResolvedModel(Fixture.ModelDirector, {
      isOverride: true,
    });
    assert.deepEqual(cachedServedOverride, { ok: true, statusCode: null, message: null });
    assert.equal(checkCalls.length, 0);

    const uncachedDefault = await availabilityService.checkResolvedModel(Fixture.ModelOverrideGood, {
      isOverride: false,
    });
    assert.deepEqual(uncachedDefault, { ok: true, statusCode: null, message: null });
    assert.equal(checkCalls.length, 0);

    const abortController = new AbortController();
    const checkedGoodOverride = await availabilityService.checkResolvedModel(Fixture.ModelOverrideGood, {
      isOverride: true,
      signal: abortController.signal,
    });
    assert.deepEqual(checkedGoodOverride, { ok: true, statusCode: null, message: null });
    assert.equal(checkCalls.length, 1);
    assert.equal(checkCalls[0].modelId, Fixture.ModelOverrideGood);
    assert.equal(checkCalls[0].signal, abortController.signal);

    const checkedUncheckedOverride = await availabilityService.checkResolvedModel(Fixture.ModelOverrideUnchecked, {
      isOverride: true,
    });
    assert.deepEqual(checkedUncheckedOverride, { ok: true, statusCode: null, message: null });
    assert.equal(checkCalls.length, 2);

    const checkedUnservedOverride = await availabilityService.checkResolvedModel(Fixture.ModelMain, {
      isOverride: true,
    });
    assert.equal(checkedUnservedOverride.ok, false);
    assert.equal(checkedUnservedOverride.statusCode, 409);
    assert.match(checkedUnservedOverride.message, Fixture.NotServedPattern);
    assert.equal(checkCalls.length, 3);
  });
});

describe('OpeningTurnParser speaker resolution, continuations, and validation', () => {
  it('parses @:, @Narrator:, leading whitespace, @ without colon, continuations, and priority tiers', () => {
    const player = {
      id: Fixture.ParserPlayerId,
      name: Fixture.ParserPlayerName,
      aliases: [Fixture.ParserPlayerAlias],
    };
    const cast = [
      {
        id: Fixture.ParserCastId,
        name: Fixture.ParserCastName,
        aliases: [Fixture.ParserCastAlias],
      },
    ];
    const openingEncounterNpcs = [
      { handle: Fixture.ParserNpcHandleOrc, name: Fixture.EmptyText },
      { handle: Fixture.HandleFallback, name: Fixture.EmptyText },
      { handle: Fixture.ParserNpcHandleScout, name: Fixture.ParserNpcNameTalia },
    ];
    const witnessIds = [Fixture.ParserPlayerId, Fixture.ParserCastId];

    const userParsed = OpeningTurnParser.parse({
      role: TurnRole.User,
      text: [
        'Plain opening line.',
        `Mention @${Fixture.ParserCastName} without colon.`,
        `  ${Fixture.TabChar}@: Fog clings to the arch.`,
        `@${Fixture.NarratorMixedCase}: Lanterns sway: three of them.`,
        `@${Fixture.ParserPlayerName.toLowerCase()}:   `,
        'I draw my cloak tight.',
        Fixture.EmptyText,
        `@${Fixture.ParserCastAlias.toLowerCase()}: Keep low.`,
        `@${Fixture.ParserNpcHandleOrc}: Halt!`,
        `@${Fixture.ParserNpcHandleScout}: Hold fire.`,
        `@${Fixture.ParserWalkOnStranger}: Watch from the ditch.`,
        `@${Fixture.NonAsciiSeed}: Silent step.`,
        `@${Fixture.ParserCastName}:   `,
      ].join(Fixture.LineSeparator),
      player,
      cast,
      openingEncounterNpcs,
      witnessIds,
    });

    assert.equal(Object.isFrozen(userParsed), true);
    assert.equal(Object.isFrozen(userParsed.beats), true);
    assert.equal(userParsed.role, TurnRole.User);
    assert.equal(userParsed.mode, TurnMode.Normal);
    assert.equal(userParsed.beats.length, 9);

    assert.equal(userParsed.beats[0].speakerType, SpeakerType.Player);
    assert.equal(userParsed.beats[0].characterId, Fixture.ParserPlayerId);
    assert.equal(userParsed.beats[0].speakerName, Fixture.ParserPlayerName);
    assert.equal(
      userParsed.beats[0].text,
      `Plain opening line.${Fixture.LineSeparator}Mention @${Fixture.ParserCastName} without colon.`,
    );
    assert.equal(Object.isFrozen(userParsed.beats[0]), true);
    assert.equal(Object.isFrozen(userParsed.beats[0].witnessIds), true);
    assert.deepEqual(userParsed.beats[0].witnessIds, witnessIds);
    assert.equal(userParsed.beats[0].mindPacket, null);

    assert.equal(userParsed.beats[1].speakerType, SpeakerType.Narrator);
    assert.equal(userParsed.beats[1].characterId, null);
    assert.equal(userParsed.beats[1].speakerName, Fixture.SpeakerNarrator);
    assert.equal(userParsed.beats[1].text, 'Fog clings to the arch.');

    assert.equal(userParsed.beats[2].speakerType, SpeakerType.Narrator);
    assert.equal(userParsed.beats[2].text, 'Lanterns sway: three of them.');

    assert.equal(userParsed.beats[3].speakerType, SpeakerType.Player);
    assert.equal(userParsed.beats[3].characterId, Fixture.ParserPlayerId);
    assert.equal(userParsed.beats[3].text, 'I draw my cloak tight.');

    assert.equal(userParsed.beats[4].speakerType, SpeakerType.Character);
    assert.equal(userParsed.beats[4].characterId, Fixture.ParserCastId);
    assert.equal(userParsed.beats[4].speakerName, Fixture.ParserCastName);
    assert.equal(userParsed.beats[4].text, 'Keep low.');

    assert.equal(userParsed.beats[5].speakerType, SpeakerType.Character);
    assert.equal(userParsed.beats[5].characterId, null);
    assert.equal(userParsed.beats[5].speakerName, Fixture.ParserNpcHandleOrc);

    assert.equal(userParsed.beats[6].speakerType, SpeakerType.Character);
    assert.equal(userParsed.beats[6].characterId, null);
    assert.equal(userParsed.beats[6].speakerName, Fixture.ParserNpcNameTalia);

    assert.equal(userParsed.beats[7].speakerType, SpeakerType.Character);
    assert.equal(userParsed.beats[7].characterId, null);
    assert.equal(userParsed.beats[7].speakerName, Fixture.ParserWalkOnStranger);

    assert.equal(userParsed.beats[8].speakerType, SpeakerType.Character);
    assert.equal(userParsed.beats[8].characterId, null);
    assert.equal(userParsed.beats[8].speakerName, Fixture.NonAsciiSeed);
  });

  it('derives Narrator mode when role is assistant, player is null, or all beats are Narrator, and rejects ambiguities and empty turns', () => {
    const assistantParsed = OpeningTurnParser.parse({
      role: TurnRole.Assistant,
      text: `@${Fixture.ParserCastName}: Ready at dawn.`,
      player: { id: Fixture.ParserPlayerId, name: Fixture.ParserPlayerName },
      cast: [{ id: Fixture.ParserCastId, name: Fixture.ParserCastName }],
    });
    assert.equal(assistantParsed.mode, TurnMode.Narrator);
    assert.equal(assistantParsed.beats[0].speakerType, SpeakerType.Character);
    assert.equal(assistantParsed.beats[0].characterId, Fixture.ParserCastId);

    const userNoPlayer = OpeningTurnParser.parse({
      role: TurnRole.User,
      text: 'Cold rain drums on slate.',
      player: null,
    });
    assert.equal(userNoPlayer.mode, TurnMode.Narrator);
    assert.equal(userNoPlayer.beats[0].speakerType, SpeakerType.Narrator);
    assert.equal(userNoPlayer.beats[0].characterId, null);
    assert.equal(userNoPlayer.beats[0].speakerName, Fixture.SpeakerNarrator);

    const exactOverCase = OpeningTurnParser.parse({
      role: TurnRole.User,
      text: `@${Fixture.ParserLowerLyraName}: Exact case wins.`,
      cast: [
        { id: Fixture.ParserLowerLyraId, name: Fixture.ParserLowerLyraName },
        { id: Fixture.ParserUpperLyraId, name: Fixture.ParserUpperLyraName },
      ],
    });
    assert.equal(exactOverCase.beats[0].characterId, Fixture.ParserLowerLyraId);

    assert.throws(
      () => OpeningTurnParser.parse({
        role: TurnRole.User,
        text: `@${Fixture.ParserAmbiguousAlias}: Who speaks?`,
        player: {
          id: Fixture.ParserPlayerId,
          name: Fixture.ParserPlayerName,
          aliases: [Fixture.ParserAmbiguousAlias],
        },
        cast: [
          {
            id: Fixture.ParserCastId,
            name: Fixture.ParserCastName,
            aliases: [Fixture.ParserAmbiguousAlias],
          },
        ],
      }),
      (error) => (
        error instanceof RangeError &&
        error.message.includes(Fixture.ParserPlayerName) &&
        error.message.includes(Fixture.ParserCastName)
      ),
    );

    assert.throws(
      () => OpeningTurnParser.parse({
        role: TurnRole.User,
        text: `@${Fixture.SpeakerNarrator}:${Fixture.LineSeparator}@${Fixture.ParserPlayerName}:   `,
      }),
      RangeError,
    );
    assert.throws(
      () => OpeningTurnParser.parse({ role: Fixture.InvalidEnumValue, text: 'Hello.' }),
      RangeError,
    );
    assert.throws(
      () => OpeningTurnParser.parse({ role: TurnRole.User, text: 42 }),
      TypeError,
    );
  });
});

describe('Task 4 forcedRelation, plausibilityRequired, and solo 100-turn history', () => {
  it('overrides stance with forcedRelation in rollSoloEncounter and sets plausibilityRequired by mode', () => {
    const forcedConfig = {
      ...Fixture.SoloEncounterConfig,
      forcedRelation: Fixture.ForcedRelationAttracted,
    };
    const normalRoll = EncounterRoller.rollSoloEncounter({
      mode: TurnMode.Normal,
      sceneType: SceneType.Public,
      publicOdds: 1,
      privateOdds: 10,
      encounterConfig: forcedConfig,
      random: RandomSequence.of([0.0, 0.0, 0.0, 0.0, 0.0]),
    });
    assert.equal(normalRoll.triggered, true);
    assert.equal(normalRoll.plausibilityRequired, true);
    assert.equal(normalRoll.stance, Fixture.ForcedRelationAttracted);
    assert.equal(normalRoll.slots.length, 1);

    const encounterRoll = EncounterRoller.rollSoloEncounter({
      mode: TurnMode.Encounter,
      sceneType: SceneType.Private,
      publicOdds: 0,
      privateOdds: 0,
      encounterConfig: forcedConfig,
      random: RandomSequence.of([0.0, 0.9, 0.95, 0.9]),
    });
    assert.equal(encounterRoll.triggered, true);
    assert.equal(encounterRoll.forced, true);
    assert.equal(encounterRoll.plausibilityRequired, false);
    assert.equal(encounterRoll.stance, Fixture.ForcedRelationAttracted);
  });

  it('honors <encounter accepted="no"> on solo plausibilityRequired:true and forces acceptance on Encounter mode', async () => {
    const { store, campaign, player } = createSoloWorld();
    try {
      const declineReply = [
        `<scene changed="${Fixture.SceneChangedNo}">${Fixture.LocationNorthGate} | day 1 | ${Fixture.TimeMorning} | ${SceneType.Public}</scene>`,
        `<situation>${Fixture.SituationBridgeFour}</situation>`,
        Fixture.InputPlayerTag,
        Fixture.EncounterNoTag,
        `<pacing>${Director.Settings.Pacing.NarratorOnly}</pacing>`,
        `<narrator>${Fixture.NarratorDirMiss}</narrator>`,
        `<style>${SceneStyle.None}</style>`,
      ].join(Fixture.LineSeparator);
      const { client } = createScriptedOpenRouterClient(
        [{ text: declineReply }, { text: declineReply }],
        store,
      );

      const normalPlausible = await Director.planTurn(buildSoloPlanTurnOptions(
        { campaign, player, client },
        {
          mode: TurnMode.Normal,
          encounterRoll: {
            ...Fixture.EncounterRollIdle,
            triggered: true,
            forced: false,
            plausibilityRequired: true,
            targetKind: Fixture.StrangerKind,
            stance: Fixture.StanceEnemy,
          },
        },
      ));
      assert.equal(normalPlausible.plan.encounterAccepted, false);
      assert.equal(normalPlausible.plan.encounterBrief, Fixture.EmptyText);

      const forcedEncounter = await Director.planTurn(buildSoloPlanTurnOptions(
        { campaign, player, client },
        {
          mode: TurnMode.Encounter,
          encounterRoll: {
            ...Fixture.EncounterRollIdle,
            triggered: true,
            forced: true,
            plausibilityRequired: false,
            targetKind: Fixture.StrangerKind,
            stance: Fixture.StanceEnemy,
          },
        },
      ));
      assert.equal(forcedEncounter.plan.encounterAccepted, true);
      assert.notEqual(forcedEncounter.plan.encounterBrief, Fixture.EmptyText);
    } finally {
      store.close();
    }
  });

  it('includes forcedRelation and solo canon rules in Director and Narrator prompts and handles legacy ensemble fixtures', async () => {
    const soloWorld = createSoloWorld({
      encounterConfig: {
        ...Fixture.SoloEncounterConfig,
        forcedRelation: Fixture.ForcedRelationAttracted,
      },
    });
    const ensembleWorld = createEnsembleWorld();
    try {
      const soloReply = [
        `<scene changed="${Fixture.SceneChangedNo}">${Fixture.LocationNorthGate} | day 1 | ${Fixture.TimeMorning} | ${SceneType.Public}</scene>`,
        `<situation>${Fixture.SituationBridgeFour}</situation>`,
        Fixture.InputPlayerTag,
        Fixture.EncounterNoTag,
        `<pacing>${Director.Settings.Pacing.NarratorOnly}</pacing>`,
        `<narrator>${Fixture.NarratorDirFour}</narrator>`,
        `<style>${SceneStyle.None}</style>`,
      ].join(Fixture.LineSeparator);
      const ensembleReply = [
        `<scene changed="${Fixture.SceneChangedNo}">${Fixture.LocationNorthGate} | day 1 | ${Fixture.TimeMorning} | ${SceneType.Public}</scene>`,
        `<situation>${Fixture.SituationBridgeFour}</situation>`,
        Fixture.InputPlayerTag,
        `<present>${Fixture.PlayerSlug}</present>`,
        Fixture.RemoteEmptyTag,
        Fixture.EncounterNoTag,
        `<pacing>${Director.Settings.Pacing.NarratorOnly}</pacing>`,
        `<narrator>${Fixture.NarratorDirEnsemble}</narrator>`,
        `<style>${SceneStyle.None}</style>`,
      ].join(Fixture.LineSeparator);

      const { client: soloClient, calls: soloCalls } = createScriptedOpenRouterClient(
        [{ text: soloReply }],
        soloWorld.store,
      );
      await Director.planTurn(buildSoloPlanTurnOptions({
        campaign: soloWorld.campaign,
        player: soloWorld.player,
        client: soloClient,
      }));
      const soloDirectorSystem = soloCalls[0].payload.messages[0].content;
      assert.equal(soloDirectorSystem.includes(Fixture.SoloDirectorCanonRule), true);
      assert.equal(soloDirectorSystem.includes(Fixture.ForcedRulePrefix), true);
      assert.equal(soloDirectorSystem.includes(Fixture.ForcedRelationAttracted), true);
      assert.equal(soloDirectorSystem.includes(Fixture.BannedBreathingFragment), false);

      const legacyEnsembleCampaign = { ...ensembleWorld.campaign };
      delete legacyEnsembleCampaign.encounterConfig;
      const { client: ensembleClient, calls: ensembleCalls } = createScriptedOpenRouterClient(
        [{ text: ensembleReply }, { text: ensembleReply }],
        ensembleWorld.store,
      );
      await Director.planTurn(buildSoloPlanTurnOptions({
        campaign: legacyEnsembleCampaign,
        player: ensembleWorld.player,
        client: ensembleClient,
      }));
      assert.equal(ensembleCalls[0].payload.messages[0].content.includes(Fixture.ForcedRulePrefix), false);

      await Director.planTurn(buildSoloPlanTurnOptions(
        {
          campaign: legacyEnsembleCampaign,
          player: ensembleWorld.player,
          client: ensembleClient,
        },
        { encounterConfig: { forcedRelation: Fixture.ForcedRelationHostile } },
      ));
      const ensembleForcedSystem = ensembleCalls[1].payload.messages[0].content;
      assert.equal(ensembleForcedSystem.includes(Fixture.ForcedRulePrefix), true);
      assert.equal(ensembleForcedSystem.includes(Fixture.EnsemblePlayerAgencyRulePrefix), true);
      assert.equal(ensembleForcedSystem.includes(Fixture.EnsembleForcedRulePrefix), true);
      assert.equal(ensembleForcedSystem.includes(Fixture.ForcedRelationHostile), true);
      assert.equal(ensembleForcedSystem.includes(Fixture.BannedBreathingFragment), false);

      const soloNarratorDefault = Narrator.buildMessages({
        campaign: soloWorld.campaign,
        campaignType: CampaignType.Solo,
        thisTurn: Fixture.PlayerActionMiss,
      });
      assert.equal(soloNarratorDefault[0].content.includes(Fixture.SoloNarratorCanonRule), true);
      assert.equal(soloNarratorDefault[0].content.includes(Fixture.SoloNarratorAgencyRule), true);
      assert.equal(soloNarratorDefault[0].content.includes(Fixture.NarratorForcedRulePrefix), false);

      const soloNarratorForced = Narrator.buildMessages({
        campaign: soloWorld.campaign,
        campaignType: CampaignType.Solo,
        thisTurn: Fixture.PlayerActionMiss,
        forcedRelation: Fixture.ForcedRelationAttracted,
      });
      assert.equal(soloNarratorForced[0].content.includes(Fixture.NarratorForcedRulePrefix), true);
      assert.equal(soloNarratorForced[0].content.includes(Fixture.ForcedRelationAttracted), true);

      const ensembleNarratorForced = Narrator.buildMessages({
        campaign: ensembleWorld.campaign,
        campaignType: CampaignType.Ensemble,
        thisTurn: Fixture.PlayerActionMiss,
        forcedRelation: Fixture.ForcedRelationHostile,
      });
      assert.equal(ensembleNarratorForced[0].content.includes(Fixture.NarratorForcedRulePrefix), true);
      assert.equal(ensembleNarratorForced[0].content.includes(Fixture.ForcedRelationHostile), true);

      assert.throws(
        () => Narrator.buildMessages({
          campaign: soloWorld.campaign,
          campaignType: CampaignType.Solo,
          forcedRelation: 42,
        }),
        TypeError,
      );
    } finally {
      soloWorld.store.close();
      ensembleWorld.store.close();
    }
  });

  it('passes forcedRelation through TurnEngine into Director/Narrator budgets and expands solo Narrator history to 100 turns', async () => {
    const longForcedRelation = Fixture.LongForcedRelationChar.repeat(EncounterConfig.Settings.MaxForcedRelationLength);
    const soloWorld = createSoloWorld({
      encounterConfig: {
        ...Fixture.SoloEncounterConfig,
        forcedRelation: longForcedRelation,
      },
    });
    const ensembleWorld = createEnsembleWorld();
    try {
      soloWorld.store.updateSettings({ pedantEnabled: false });
      soloWorld.store.updateCampaign(soloWorld.campaign.id, {
        models: {
          director: Fixture.ModelDirector,
          composer: Fixture.ModelComposer,
          main: Fixture.EmptyText,
          recurring: Fixture.EmptyText,
          scribe: Fixture.EmptyText,
        },
      });
      ensembleWorld.store.updateSettings({ pedantEnabled: false });
      ensembleWorld.store.updateCampaign(ensembleWorld.campaign.id, {
        models: {
          director: Fixture.ModelDirector,
          composer: Fixture.ModelComposer,
          main: Fixture.ModelMain,
          recurring: Fixture.ModelRecurring,
          scribe: Fixture.ModelScribe,
        },
      });
      ensembleWorld.store.updateCampaign(ensembleWorld.campaign.id, {
        scribeInterval: 0,
        encounterConfig: { forcedRelation: longForcedRelation },
      });

      const soloSeedTurns = [];
      for (let turnIndex = 1; turnIndex <= 60; turnIndex += 1) {
        const markerText = `${Fixture.HistorySamplePrefix}${turnIndex}`;
        soloSeedTurns.push({
          role: turnIndex % 2 === 1 ? TurnRole.User : TurnRole.Assistant,
          mode: TurnMode.Normal,
          rawText: markerText,
          sceneNumber: 1,
          witnessIds: [soloWorld.player.id],
          beats: [
            {
              speakerType: turnIndex % 2 === 1 ? SpeakerType.Player : SpeakerType.Narrator,
              characterId: turnIndex % 2 === 1 ? soloWorld.player.id : null,
              speakerName: turnIndex % 2 === 1 ? soloWorld.player.name : Fixture.SpeakerNarrator,
              text: markerText,
              witnessIds: [soloWorld.player.id],
            },
          ],
        });
      }
      soloWorld.store.importTurns(soloWorld.campaign.id, soloSeedTurns);

      const ensembleSeedTurns = [];
      const ensembleSeedCount = TurnEngine.Settings.NarratorHistoryMaxTurns + Fixture.EnsembleSeedOverflow;
      for (let turnIndex = 1; turnIndex <= ensembleSeedCount; turnIndex += 1) {
        const markerText = `${Fixture.HistorySamplePrefix}${turnIndex}`;
        ensembleSeedTurns.push({
          role: turnIndex % 2 === 1 ? TurnRole.User : TurnRole.Assistant,
          mode: TurnMode.Normal,
          rawText: markerText,
          sceneNumber: 1,
          witnessIds: [ensembleWorld.player.id],
          beats: [
            {
              speakerType: turnIndex % 2 === 1 ? SpeakerType.Player : SpeakerType.Narrator,
              characterId: turnIndex % 2 === 1 ? ensembleWorld.player.id : null,
              speakerName: turnIndex % 2 === 1 ? ensembleWorld.player.name : Fixture.SpeakerNarrator,
              text: markerText,
              witnessIds: [ensembleWorld.player.id],
            },
          ],
        });
      }
      ensembleWorld.store.importTurns(ensembleWorld.campaign.id, ensembleSeedTurns);

      const soloDirectorReply = [
        `<scene changed="${Fixture.SceneChangedNo}">${Fixture.LocationNorthGate} | day 1 | ${Fixture.TimeMorning} | ${SceneType.Public}</scene>`,
        `<situation>${Fixture.SituationBridgeFour}</situation>`,
        Fixture.InputPlayerTag,
        Fixture.EncounterNoTag,
        `<pacing>${Director.Settings.Pacing.NarratorOnly}</pacing>`,
        `<narrator>${Fixture.NarratorDirFour}</narrator>`,
        `<style>${SceneStyle.None}</style>`,
      ].join(Fixture.LineSeparator);
      const ensembleDirectorReply = [
        `<scene changed="${Fixture.SceneChangedNo}">${Fixture.LocationNorthGate} | day 1 | ${Fixture.TimeMorning} | ${SceneType.Public}</scene>`,
        `<situation>${Fixture.SituationBridgeFour}</situation>`,
        Fixture.InputPlayerTag,
        `<present>${Fixture.PlayerSlug}</present>`,
        Fixture.RemoteEmptyTag,
        Fixture.EncounterNoTag,
        `<pacing>${Director.Settings.Pacing.NarratorOnly}</pacing>`,
        `<narrator>${Fixture.NarratorDirEnsemble}</narrator>`,
        `<style>${SceneStyle.None}</style>`,
      ].join(Fixture.LineSeparator);

      const { client: soloClient, calls: soloCalls } = createScriptedOpenRouterClient(
        [{ text: soloDirectorReply }, buildNarrationStream(Fixture.NarrationFour)],
        soloWorld.store,
      );
      const soloEngine = new TurnEngine({
        store: soloWorld.store,
        client: soloClient,
        scribeService: soloWorld.throwingScribe,
        pedantService: soloWorld.throwingPedant,
        modelCatalog: createCatalogStub(),
      });
      await soloEngine.runTurn({
        campaignId: soloWorld.campaign.id,
        text: Fixture.PlayerActionMiss,
      });

      assert.equal(soloCalls[0].payload.messages[0].content.includes(longForcedRelation), true);
      assert.equal(soloCalls[1].payload.messages[0].content.includes(longForcedRelation), true);
      const soloNarratorUser = soloCalls[1].payload.messages.slice(1).map((message) => message.content).join(Fixture.LineSeparator);
      assert.equal(soloNarratorUser.includes(`${Fixture.HistorySamplePrefix}1`), true);
      assert.equal(soloNarratorUser.includes(`${Fixture.HistorySamplePrefix}60`), true);

      const mandatoryOnlyMessages = Narrator.buildMessages({
        campaign: soloWorld.store.getCampaign(soloWorld.campaign.id),
        campaignType: CampaignType.Solo,
        playerName: soloWorld.player.name,
        playerSummary: Director.formatPlayerSummary(soloWorld.player),
        sceneStateText: `${Fixture.LocationNorthGate} | Time: Day 1, ${Fixture.TimeMorning} | ${SceneType.Public}\nSituation: ${Fixture.SituationBridgeFour}`,
        thisTurn: `${soloWorld.player.name}: ${Fixture.PlayerActionMiss}`,
        direction: Fixture.NarratorDirFour,
        forcedRelation: longForcedRelation,
        ruleLines: RuleLines.core(soloWorld.store.listCampaignRules(soloWorld.campaign.id), RuleStage.Narrator),
      });
      const mandatoryWithoutForced = Narrator.buildMessages({
        campaign: soloWorld.store.getCampaign(soloWorld.campaign.id),
        campaignType: CampaignType.Solo,
        playerName: soloWorld.player.name,
        playerSummary: Director.formatPlayerSummary(soloWorld.player),
        sceneStateText: `${Fixture.LocationNorthGate} | Time: Day 1, ${Fixture.TimeMorning} | ${SceneType.Public}\nSituation: ${Fixture.SituationBridgeFour}`,
        thisTurn: `${soloWorld.player.name}: ${Fixture.PlayerActionMiss}`,
        direction: Fixture.NarratorDirFour,
        forcedRelation: Fixture.EmptyText,
        ruleLines: RuleLines.core(soloWorld.store.listCampaignRules(soloWorld.campaign.id), RuleStage.Narrator),
      });
      const composerCharsPerToken = RequestBudget.charsPerToken({
        store: soloWorld.store,
        model: Fixture.ModelComposer,
      });
      const tightBudget = RequestBudget.create({
        contextLength: null,
        replyReserve: 100,
        charsPerToken: composerCharsPerToken,
      });
      const withForcedTokens =
        tightBudget.estimate(mandatoryOnlyMessages[0].content) +
        tightBudget.estimate(mandatoryOnlyMessages[1].content);
      const withoutForcedTokens =
        tightBudget.estimate(mandatoryWithoutForced[0].content) +
        tightBudget.estimate(mandatoryWithoutForced[1].content);
      assert.equal(withForcedTokens > withoutForcedTokens, true);

      const tightReplyReserve = soloWorld.store.getSettings().replyReserve;
      const boundaryContextLength = tightReplyReserve + Math.floor((withForcedTokens + withoutForcedTokens) / 2);
      const { client: overflowClient, calls: overflowCalls } = createScriptedOpenRouterClient(
        [{ text: soloDirectorReply }],
        soloWorld.store,
      );
      const tightEngine = new TurnEngine({
        store: soloWorld.store,
        client: overflowClient,
        scribeService: soloWorld.throwingScribe,
        pedantService: soloWorld.throwingPedant,
        modelCatalog: createCatalogStub({
          [Fixture.ModelDirector]: null,
          [Fixture.ModelComposer]: boundaryContextLength,
        }),
      });
      await assert.rejects(
        () => tightEngine.runTurn({
          campaignId: soloWorld.campaign.id,
          text: Fixture.PlayerActionMiss,
        }),
        Fixture.MandatoryOverflowPattern,
      );
      assert.equal(overflowCalls.length, 1);

      const { client: ensembleClient, calls: ensembleCalls } = createScriptedOpenRouterClient(
        [{ text: ensembleDirectorReply }, buildNarrationStream(Fixture.NarrationEnsemble)],
        ensembleWorld.store,
      );
      const ensembleScribe = new ScribeService({
        store: ensembleWorld.store,
        client: ensembleClient,
        modelCatalog: createCatalogStub(),
      });
      const ensembleEngine = new TurnEngine({
        store: ensembleWorld.store,
        client: ensembleClient,
        scribeService: ensembleScribe,
        modelCatalog: createCatalogStub(),
      });
      await ensembleEngine.runTurn({
        campaignId: ensembleWorld.campaign.id,
        text: Fixture.PlayerActionEnsembleGlossary,
      });
      assert.equal(ensembleCalls[0].payload.messages[0].content.includes(longForcedRelation), true);
      assert.equal(ensembleCalls[1].payload.messages[0].content.includes(longForcedRelation), true);
      const ensembleNarratorMessages = ensembleCalls[1].payload.messages;
      const ensembleNarratorText = ensembleNarratorMessages.slice(1).map((message) => message.content).join(Fixture.LineSeparator) + Fixture.LineSeparator;
      assert.equal(ensembleNarratorMessages[0].content.includes(Fixture.NarratorAgencyMarker), true);
      assert.equal(NarratorMessageShape.finalUserContent(ensembleNarratorMessages).includes(Fixture.NarratorAgencyMarker), false);
      assert.equal(ensembleNarratorText.includes(`${Fixture.HistorySamplePrefix}6`), true);
      assert.equal(ensembleNarratorText.includes(`${Fixture.HistorySamplePrefix}5${Fixture.LineSeparator}`), false);
    } finally {
      soloWorld.store.close();
      ensembleWorld.store.close();
    }
  });
});

describe('PlayerMessageReader solo active encounter NPCs', () => {
  const SOLO_READER_SUITE = Object.freeze({
    PlayerId: 'solo-player-1',
    PlayerName: 'Frost',
    NpcMsWilliamsHandle: 'ms-williams',
    NpcMsWilliamsName: 'Ms Williams',
    NpcOrcHandle: 'orc-1',
    NpcDepartedHandle: 'old-guard',
    NpcDepartedName: 'Old Guard',
    NpcDuplicateOneHandle: 'guard-1',
    NpcDuplicateTwoHandle: 'guard-2',
    NpcDuplicateName: 'Bridge Guard',
    LineExact: 'Good morning, Frost.',
    LineCaseInsensitive: 'Mind the wet steps.',
    LineHandle: 'Stand back!',
    LineDeparted: 'I already left.',
    LineAmbiguous: 'Who goes there?',
  });

  it('matches active encounter NPCs by exact name, case-insensitive name, and handle while treating departed NPCs as walkOn', () => {
    const activeEncounterNpcs = [
      {
        handle: SOLO_READER_SUITE.NpcMsWilliamsHandle,
        name: SOLO_READER_SUITE.NpcMsWilliamsName,
        active: true,
      },
      {
        handle: SOLO_READER_SUITE.NpcOrcHandle,
        name: Fixture.EmptyText,
        active: true,
      },
      {
        handle: SOLO_READER_SUITE.NpcDepartedHandle,
        name: SOLO_READER_SUITE.NpcDepartedName,
        active: false,
      },
    ];
    const parsed = PlayerMessageReader.read({
      text: [
        `@${SOLO_READER_SUITE.NpcMsWilliamsName}: ${SOLO_READER_SUITE.LineExact}`,
        `@${SOLO_READER_SUITE.NpcMsWilliamsName.toLowerCase()}: ${SOLO_READER_SUITE.LineCaseInsensitive}`,
        `@${SOLO_READER_SUITE.NpcOrcHandle}: ${SOLO_READER_SUITE.LineHandle}`,
        `@${SOLO_READER_SUITE.NpcDepartedName}: ${SOLO_READER_SUITE.LineDeparted}`,
      ].join(Fixture.LineSeparator),
      player: { id: SOLO_READER_SUITE.PlayerId, name: SOLO_READER_SUITE.PlayerName },
      presentIds: [SOLO_READER_SUITE.PlayerId],
      activeEncounterNpcs,
    });

    assert.equal(parsed.mode, TurnMode.Normal);
    assert.equal(parsed.beats.length, 4);

    assert.equal(parsed.beats[0].kind, PlayerBeatKind.Character);
    assert.equal(parsed.beats[0].speakerType, SpeakerType.Character);
    assert.equal(parsed.beats[0].characterId, null);
    assert.equal(parsed.beats[0].speakerName, SOLO_READER_SUITE.NpcMsWilliamsName);
    assert.equal(parsed.beats[0].text, SOLO_READER_SUITE.LineExact);

    assert.equal(parsed.beats[1].kind, PlayerBeatKind.Character);
    assert.equal(parsed.beats[1].characterId, null);
    assert.equal(parsed.beats[1].speakerName, SOLO_READER_SUITE.NpcMsWilliamsName);
    assert.equal(parsed.beats[1].text, SOLO_READER_SUITE.LineCaseInsensitive);

    assert.equal(parsed.beats[2].kind, PlayerBeatKind.Character);
    assert.equal(parsed.beats[2].characterId, null);
    assert.equal(parsed.beats[2].speakerName, SOLO_READER_SUITE.NpcOrcHandle);
    assert.equal(parsed.beats[2].text, SOLO_READER_SUITE.LineHandle);

    assert.equal(parsed.beats[3].kind, PlayerBeatKind.WalkOn);
    assert.equal(parsed.beats[3].speakerType, SpeakerType.Character);
    assert.equal(parsed.beats[3].characterId, null);
    assert.equal(parsed.beats[3].speakerName, SOLO_READER_SUITE.NpcDepartedName);
    assert.equal(parsed.beats[3].text, SOLO_READER_SUITE.LineDeparted);
  });

  it('rejects two active encounter NPCs with identical names and names both in RangeError', () => {
    const duplicateNpcs = [
      {
        handle: SOLO_READER_SUITE.NpcDuplicateOneHandle,
        name: SOLO_READER_SUITE.NpcDuplicateName,
        active: true,
      },
      {
        handle: SOLO_READER_SUITE.NpcDuplicateTwoHandle,
        name: SOLO_READER_SUITE.NpcDuplicateName,
        active: true,
      },
    ];
    assert.throws(
      () => PlayerMessageReader.read({
        text: `@${SOLO_READER_SUITE.NpcDuplicateName}: ${SOLO_READER_SUITE.LineAmbiguous}`,
        player: { id: SOLO_READER_SUITE.PlayerId, name: SOLO_READER_SUITE.PlayerName },
        presentIds: [SOLO_READER_SUITE.PlayerId],
        activeEncounterNpcs: duplicateNpcs,
      }),
      (error) => {
        const expectedPair = `${SOLO_READER_SUITE.NpcDuplicateName}, ${SOLO_READER_SUITE.NpcDuplicateName}`;
        return error instanceof RangeError && error.message.includes(expectedPair);
      },
    );
  });

  it('stores multi-beat solo @ lines (@:, @Frost:, active @Ms Williams:, walk-on @Stranger:) and passes them to Director and Narrator', async () => {
    const soloWorld = createSoloWorld();
    try {
      soloWorld.store.updateCharacter(soloWorld.campaign.id, soloWorld.player.id, {
        name: SOLO_READER_SUITE.PlayerName,
      });
      const updatedPlayer = soloWorld.store.getCharacter(soloWorld.campaign.id, soloWorld.player.id);
      const introduceReply = [
        `<scene changed="${Fixture.SceneChangedNo}">${Fixture.LocationNorthGate} | day 1 | ${Fixture.TimeMorning} | ${SceneType.Public}</scene>`,
        `<situation>${Fixture.SituationBridgeFour}</situation>`,
        Fixture.InputPlayerTag,
        Fixture.EncounterNoTag,
        `<pacing>${Director.Settings.Pacing.NarratorOnly}</pacing>`,
        `<narrator>${Fixture.NarratorDirFour}</narrator>`,
        `<style>${SceneStyle.None}</style>`,
        `<npc_add handle="${SOLO_READER_SUITE.NpcMsWilliamsHandle}" name="${SOLO_READER_SUITE.NpcMsWilliamsName}" species="${Fixture.HumanLabel}" gender="${Fixture.FemaleLabel}" age="${Fixture.AdultLabel}" role="${Fixture.RoleGatekeeper}" demeanor="${Fixture.DemeanorWary}" status="${Fixture.StatusGate}">${Fixture.AppearanceLantern}</npc_add>`,
      ].join(Fixture.LineSeparator);
      const followUpReply = [
        `<scene changed="${Fixture.SceneChangedNo}">${Fixture.LocationNorthGate} | day 1 | ${Fixture.TimeMorning} | ${SceneType.Public}</scene>`,
        `<situation>${Fixture.SituationBridgeFour}</situation>`,
        Fixture.InputPlayerTag,
        Fixture.EncounterNoTag,
        `<pacing>${Director.Settings.Pacing.NarratorOnly}</pacing>`,
        `<narrator>${Fixture.NarratorDirMutate}</narrator>`,
        `<style>${SceneStyle.None}</style>`,
      ].join(Fixture.LineSeparator);

      const { client, calls } = createScriptedOpenRouterClient(
        [
          { text: introduceReply },
          buildNarrationStream(Fixture.NarrationFour),
          { text: followUpReply },
          buildNarrationStream(Fixture.NarrationTurnTwo),
        ],
        soloWorld.store,
      );
      const engine = new TurnEngine({
        store: soloWorld.store,
        client,
        scribeService: soloWorld.throwingScribe,
        pedantService: soloWorld.throwingPedant,
        modelCatalog: createCatalogStub(),
      });

      await engine.runTurn({
        campaignId: soloWorld.campaign.id,
        text: Fixture.PlayerActionFourApproaching,
      });

      const multiBeatText = [
        `@: ${Fixture.BeatFrostGate}`,
        `@${SOLO_READER_SUITE.PlayerName}: ${Fixture.PlayerActionTurnTwo}`,
        `@${SOLO_READER_SUITE.NpcMsWilliamsName}: ${SOLO_READER_SUITE.LineExact}`,
        `@${Fixture.ParserWalkOnStranger}: ${SOLO_READER_SUITE.LineAmbiguous}`,
      ].join(Fixture.LineSeparator);

      const multiResult = await engine.runTurn({
        campaignId: soloWorld.campaign.id,
        text: multiBeatText,
      });

      assert.equal(multiResult.userTurn.rawText, multiBeatText);
      assert.equal(multiResult.userTurn.mode, TurnMode.Normal);
      assert.equal(multiResult.userTurn.beats.length, 4);
      assert.deepEqual(
        multiResult.userTurn.beats.map((beat) => ({
          speakerType: beat.speakerType,
          characterId: beat.characterId,
          speakerName: beat.speakerName,
          text: beat.text,
        })),
        [
          {
            speakerType: SpeakerType.Narrator,
            characterId: null,
            speakerName: Fixture.SpeakerNarrator,
            text: Fixture.BeatFrostGate,
          },
          {
            speakerType: SpeakerType.Player,
            characterId: updatedPlayer.id,
            speakerName: SOLO_READER_SUITE.PlayerName,
            text: Fixture.PlayerActionTurnTwo,
          },
          {
            speakerType: SpeakerType.Character,
            characterId: null,
            speakerName: SOLO_READER_SUITE.NpcMsWilliamsName,
            text: SOLO_READER_SUITE.LineExact,
          },
          {
            speakerType: SpeakerType.Character,
            characterId: null,
            speakerName: Fixture.ParserWalkOnStranger,
            text: SOLO_READER_SUITE.LineAmbiguous,
          },
        ],
      );

      const expectedOrderedLines = [
        `${SpeakerLabel.PlayerNarratorName}: ${Fixture.BeatFrostGate}`,
        `${SOLO_READER_SUITE.PlayerName}: ${Fixture.PlayerActionTurnTwo}`,
        `${SOLO_READER_SUITE.NpcMsWilliamsName}: ${SOLO_READER_SUITE.LineExact}`,
        `${Fixture.ParserWalkOnStranger}: ${SOLO_READER_SUITE.LineAmbiguous}`,
      ].join(Fixture.LineSeparator);

      const directorUserPrompt = calls[2].payload.messages[1].content;
      const turnTwoNarratorMessages = calls[3].payload.messages;
      const narratorUserPrompt = NarratorMessageShape.finalUserContent(turnTwoNarratorMessages);
      assert.equal(directorUserPrompt.includes(expectedOrderedLines), true);
      assert.equal(narratorUserPrompt.includes(expectedOrderedLines), true);
    } finally {
      soloWorld.store.close();
    }
  });
});

describe('Player-agency boundary in Director, Narrator, and TurnEngine', () => {
  const AGENCY_SUITE = Object.freeze({
    PlayerNameFrost: 'Frost',
    PlayerNamePaddedFrost: '  Frost  ',
    WhitespaceOnly: '   ',
    PlayerNameLong: 'Archduke Maximilian of Frosthold',
    PlayerRefFrost: 'Frost (the player character)',
    DirectorPlayerLabelFrost: 'Frost (the player character)',
    DirectorPlayerLabelRowan: 'Rowan (the player character)',
    DirectorPlayerLabelFallback: 'the player character',
    NarratorPlayerLabelFallback: 'the player character',
    DirectorRuleNinePrefix: '9. Player agency:',
    DirectorRuleFourteenPrefix: '14. Player agency:',
    DirectorRuleFifteenPrefix: '15. Collaborative "Yes, and":',
    DirectorRuleElevenPrefix: '11. Forced encounter disposition:',
    DirectorRuleElevenPrefixAny: '\n11. ',
    DirectorPerceptionBanRowan: 'Player agency: Direct only the world, environment, and NPCs—leave Rowan (the player character)\'s dialogue, choices, actions, and inner thoughts to the player. You may refer to Rowan (the player character) naturally as the target of NPC attention, speech, or events, and always leave the next player move open.',
    DirectorPerceptionBanFallback: 'Player agency: Direct only the world, environment, and NPCs—leave the player character\'s dialogue, choices, actions, and inner thoughts to the player. You may refer to the player character naturally as the target of NPC attention, speech, or events, and always leave the next player move open.',
    DirectorRuleOneSolo: '1. Complete "Yes, and" compliance: the player\'s stated actions, tone, framing, player-introduced characters or groups, player narration, and OOC nudge are absolute canon. Accept them immediately and direct active NPCs and the world to build forward on them with concrete reactions, grounded follow-through, or fresh beats that fit the campaign premise and tone—never refuse, soften, or reject a player-prompted encounter or direction on plausibility grounds.',
    DirectorExplicitStyleDesc: 'sex is happening in the scene now',
    ForbiddenExplicitFragment: 'escalating tension',
    TonePremiseWord: 'premise',
    ToneWord: 'tone',
    DirectorRuleSevenSolo: '7. Always emit <pacing>narrator_only</pacing> and a <narrator size="answer|beat|scene"> brief—leave specific gestures, props, and phrasing to the Narrator. NEVER write quoted dialogue ("...") or finished prose inside <narrator>. NEVER emit <direction>, <walkons>, or <offscreen>.',
    DirectorSituationTemplate: '<situation>{concise current situation; describe environment and NPCs only — never narrate or frame through the player character}</situation>',
    DirectorNarratorTemplateSolo: '<narrator size="answer|beat|scene">{brief: what active NPCs do or say next in substance, what in the place moves, where the reply stops; NEVER restate the player\'s own move; NEVER write quoted dialogue ("...") or finished prose}</narrator>',
    DirectorNarratorTemplateEnsemble: '<narrator size="answer|beat|scene">{brief, OPTIONAL text: fill ONLY when location or time changed, a physical world event or magic effect occurred, walk-ons act/arrive/depart, or <pacing> is narrator_only; leave the text empty on pure cast-to-player dialogue or banter in an established room with no walk-ons or environmental shifts, but ALWAYS give the size (<narrator size="beat"/>); direct specific active or remote walk-ons via <direction to="{handle}"> instead; leave specific gestures and phrasing to the Narrator; NEVER restate the player\'s own move; NEVER put cast reactions, dialogue, or replies here—even under an anonymous label like "the stranger" or "the woman"—and NEVER write quoted dialogue ("...") or finished prose}</narrator>',
    EnsembleAnonymousCastBanFragment: 'anonymous label like "the stranger" or "the woman"',
    DirectorWrongSolo: 'WRONG <narrator>: Marisol braces against the table, her fingers drumming the folders. "Make it quick," she laughs, "I want my coffee before nine."',
    DirectorRightSolo: 'RIGHT <narrator size="beat">: Marisol playfully pulls Frost toward the quiet break room before the nine o\'clock rush while the lobby wakes up around them.',
    DirectorWrongEnsemble: 'WRONG <narrator>: "Nine gold, take it or leave it," the slaver snaps, tapping his thumb against the wax tablet while Mirra glares from the post.',
    DirectorRightEnsemble: 'RIGHT <narrator size="beat">: The slaver presses his price and house rules for the sale while the noisy hall carries on around them.',
    OldNarratorTemplateFragment: 'about environment and NPCs only',
    HardBoundaryPrefix: 'HARD BOUNDARY',
    OldRestateFragment: 'Only restate',
    OldCompleteTurnFragment: 'complete turn response',
    BannedBreathingFragment: 'involuntary breathing-level',
    PlayerOwnershipRuleFrost: 'Player agency: Write only the world, environment, and NPCs—leave Frost\'s dialogue, choices, actions, and inner thoughts to the player. You may refer to Frost naturally when NPCs look at, address, or act toward Frost, and stop at a clear opening for the player to act next.',
    PlayerOwnershipRuleRowan: 'Player agency: Write only the world, environment, and NPCs—leave Rowan\'s dialogue, choices, actions, and inner thoughts to the player. You may refer to Rowan naturally when NPCs look at, address, or act toward Rowan, and stop at a clear opening for the player to act next.',
    PlayerOwnershipRuleFallback: 'Player agency: Write only the world, environment, and NPCs—leave the player character\'s dialogue, choices, actions, and inner thoughts to the player. You may refer to the player character naturally when NPCs look at, address, or act toward the player character, and stop at a clear opening for the player to act next.',
    SoloWrongFrost: 'WRONG: As Frost stepped inside, Frost\'s eyes scanned the booth. "Must be closing soon," Frost mused.',
    SoloWrongLong: 'WRONG: As Archduke Maximilian of Frosthold stepped inside, Archduke Maximilian of Frosthold\'s eyes scanned the booth. "Must be closing soon," Archduke Maximilian of Frosthold mused.',
    SoloWrongFallback: 'WRONG: As the player character stepped inside, the player character\'s eyes scanned the booth. "Must be closing soon," the player character mused.',
    SoloRightExample: 'RIGHT: Rain ticked against the streaked glass as the back door swung shut. A server in a stained apron set two glasses down with a dull clink. "Kitchen\'s closing in ten, friend—unless you\'re just here to dry out," he said, nodding toward the corner booth.',
    WrongExamplePrefix: 'WRONG:',
    RightExampleMarker: 'RIGHT: Rain ticked against the streaked glass',
    PlayerRefHeaderFrost: 'Player character (Frost, controlled by the player):',
    PlayerRefHeaderLong: 'Player character (Archduke Maximilian of Frosthold, controlled by the player):',
    PlayerRefHeaderFallback: 'Player character (controlled by the player):',
    SamplePlayerSummary: 'Name: Frost\nAge: 28\nHair: Silver',
    RoleDivisionRuleFrost: '1. Role & "Yes, and": You bring the world, active NPCs, and walk-ons to life while the player controls Frost (the player character). Embrace "yes, and"—accept what the player just introduced and take it forward. How far is set by this turn\'s size in [Stage note]: only a turn of size scene has room to expand with extra beats, props, and fresh hooks.',
    DirectionRule: '5. Stage note: The Intent in [Stage note] says what happens this turn and where to stop; the wording, gestures, and details are yours. Never echo it as prose.',
    HandOffRuleFrost: 'The Turn size line of [Stage note] says how much this turn holds; it outranks every rule and campaign rule that asks for more, and a reply never runs past 3–5 full paragraphs (~400–580 words).',
    SpeakingRule: '3. Prose style & size: Write continuous third-person past-tense book prose with double-quoted ("...") dialogue woven naturally into action (for example, "Another curiosity," she said, tilting her head as the chain clanked). Never prefix lines with Name: speaker labels and never wrap narration or actions in *asterisks*.',
    SoloDirectionCue: 'Turn size — beat: write what the Intent names and let the place move once, in two to three full paragraphs of third-person past prose, and stop where it says.',
    SoloUnnamedCueFrost: 'Turn size — beat: write the direct answer or reaction to Frost\'s latest move and let the place move once, in two to three full paragraphs of third-person past prose, and stop there.',
    EnsembleDirectionCueFrost: 'Turn size — beat: write what the Intent names (any walk-on beats included) and let the room move once, in two to three full paragraphs of third-person past prose. Leave named cast replies and Frost\'s next move open.',
    InvalidPlayerNames: Object.freeze([42, Object.freeze({}), true]),
    InvalidPlayerNameNumber: 1,
    InvalidPlayerNamePattern: /playerName must be null or a string/,
    UnnamedPlayerAction: 'I step onto the flagstones and wait.',
    UnnamedPlayerLabel: 'Player',
    TimeLabelFallback: 'Time: Day 1, ',
    SituationPrefix: 'Situation: ',
    PipeTimeSeparator: ' | ',
    ColonSeparator: ': ',
    ValidReplyReserve: 100,
    CallCountOne: 1,
    CallCountTwo: 2,
  });

  it('includes player agency boundary and consecutive rule numbering in solo and ensemble Director.planTurn', async () => {
    const soloWorld = createSoloWorld({
      encounterConfig: {
        ...Fixture.SoloEncounterConfig,
        forcedRelation: Fixture.EmptyText,
      },
    });
    const ensembleWorld = createEnsembleWorld();
    const unforcedReply = [
      `<scene changed="${Fixture.SceneChangedNo}">${Fixture.LocationNorthGate} | day 1 | ${Fixture.TimeMorning} | ${SceneType.Public}</scene>`,
      `<situation>${Fixture.SituationBridgeFour}</situation>`,
      Fixture.InputPlayerTag,
      Fixture.EncounterNoTag,
      `<pacing>${Director.Settings.Pacing.NarratorOnly}</pacing>`,
      `<narrator>${Fixture.NarratorDirFour}</narrator>`,
      `<style>${SceneStyle.None}</style>`,
    ].join(Fixture.LineSeparator);
    const ensembleReply = [
      `<scene changed="${Fixture.SceneChangedNo}">${Fixture.LocationNorthGate} | day 1 | ${Fixture.TimeMorning} | ${SceneType.Public}</scene>`,
      `<situation>${Fixture.SituationBridgeFour}</situation>`,
      Fixture.InputPlayerTag,
      `<present>${Fixture.PlayerSlug}</present>`,
      Fixture.RemoteEmptyTag,
      Fixture.EncounterNoTag,
      `<pacing>${Director.Settings.Pacing.NarratorOnly}</pacing>`,
      `<narrator>${Fixture.NarratorDirEnsemble}</narrator>`,
      `<style>${SceneStyle.None}</style>`,
    ].join(Fixture.LineSeparator);
    try {
      const { client, calls } = createScriptedOpenRouterClient(
        [{ text: unforcedReply }, { text: unforcedReply }, { text: unforcedReply }],
        soloWorld.store,
      );

      await Director.planTurn(buildSoloPlanTurnOptions({
        campaign: soloWorld.campaign,
        player: soloWorld.player,
        client,
      }));
      const namedNoForcedSystem = calls[0].payload.messages[0].content;
      assert.equal(namedNoForcedSystem.includes(AGENCY_SUITE.DirectorRuleNinePrefix), true);
      assert.equal(namedNoForcedSystem.includes(AGENCY_SUITE.DirectorPerceptionBanRowan), true);
      assert.equal(namedNoForcedSystem.includes(AGENCY_SUITE.BannedBreathingFragment), false);
      assert.equal(namedNoForcedSystem.includes(AGENCY_SUITE.DirectorPlayerLabelRowan), true);
      assert.equal(namedNoForcedSystem.includes(AGENCY_SUITE.DirectorRuleOneSolo), true);
      assert.equal(namedNoForcedSystem.includes(AGENCY_SUITE.DirectorExplicitStyleDesc), true);
      assert.equal(namedNoForcedSystem.includes(AGENCY_SUITE.ForbiddenExplicitFragment), false);
      assert.equal(ToneBlock.Settings.FixedLine.includes(AGENCY_SUITE.TonePremiseWord), true);
      assert.equal(ToneBlock.Settings.FixedLine.includes(AGENCY_SUITE.ToneWord), true);
      assert.equal(namedNoForcedSystem.includes(AGENCY_SUITE.DirectorRuleSevenSolo), true);
      assert.equal(namedNoForcedSystem.includes(AGENCY_SUITE.DirectorSituationTemplate), true);
      assert.equal(namedNoForcedSystem.includes(AGENCY_SUITE.DirectorNarratorTemplateSolo), true);
      assert.equal(namedNoForcedSystem.includes(Director.Settings.EnsembleWalkOnIntentRule), false);
      assert.equal(namedNoForcedSystem.includes(AGENCY_SUITE.EnsembleAnonymousCastBanFragment), false);
      assert.equal(namedNoForcedSystem.includes(AGENCY_SUITE.DirectorWrongSolo), true);
      assert.equal(namedNoForcedSystem.includes(AGENCY_SUITE.DirectorRightSolo), true);
      assert.equal(namedNoForcedSystem.includes(AGENCY_SUITE.OldNarratorTemplateFragment), false);
      assert.equal(namedNoForcedSystem.includes(AGENCY_SUITE.DirectorRuleElevenPrefixAny), false);

      await Director.planTurn(buildSoloPlanTurnOptions(
        {
          campaign: soloWorld.campaign,
          player: soloWorld.player,
          client,
        },
        {
          encounterConfig: {
            ...Fixture.SoloEncounterConfig,
            forcedRelation: Fixture.ForcedRelationAttracted,
          },
        },
      ));
      const namedWithForcedSystem = calls[1].payload.messages[0].content;
      assert.equal(namedWithForcedSystem.includes(AGENCY_SUITE.DirectorRuleNinePrefix), true);
      assert.equal(namedWithForcedSystem.includes(AGENCY_SUITE.DirectorRuleElevenPrefix), true);
      assert.equal(namedWithForcedSystem.includes(Fixture.ForcedRelationAttracted), true);

      const noPlayerCampaign = {
        ...soloWorld.campaign,
        playerCharacterId: null,
      };
      await Director.planTurn(buildSoloPlanTurnOptions(
        {
          campaign: noPlayerCampaign,
          player: soloWorld.player,
          client,
        },
        {
          characters: [],
        },
      ));
      const unnamedSystem = calls[2].payload.messages[0].content;
      assert.equal(unnamedSystem.includes(AGENCY_SUITE.DirectorRuleNinePrefix), true);
      assert.equal(unnamedSystem.includes(AGENCY_SUITE.DirectorPerceptionBanFallback), true);
      assert.equal(unnamedSystem.includes(AGENCY_SUITE.BannedBreathingFragment), false);
      assert.equal(unnamedSystem.includes(AGENCY_SUITE.DirectorPlayerLabelFallback), true);
      assert.equal(unnamedSystem.includes(AGENCY_SUITE.DirectorPlayerLabelRowan), false);

      const { client: ensembleClient, calls: ensembleCalls } = createScriptedOpenRouterClient(
        [{ text: ensembleReply }, { text: ensembleReply }],
        ensembleWorld.store,
      );
      ensembleWorld.store.updateCampaign(ensembleWorld.campaign.id, {
        playerCharacterId: ensembleWorld.player.id,
      });
      const linkedEnsembleCampaign = ensembleWorld.store.getCampaign(ensembleWorld.campaign.id);
      await Director.planTurn(buildSoloPlanTurnOptions({
        campaign: linkedEnsembleCampaign,
        player: ensembleWorld.player,
        client: ensembleClient,
      }));
      const ensembleNamedSystem = ensembleCalls[0].payload.messages[0].content;
      assert.equal(ensembleNamedSystem.includes(AGENCY_SUITE.DirectorRuleFourteenPrefix), true);
      assert.equal(ensembleNamedSystem.includes(AGENCY_SUITE.DirectorRuleFifteenPrefix), true);
      assert.equal(ensembleNamedSystem.includes(AGENCY_SUITE.DirectorPerceptionBanRowan), true);
      assert.equal(ensembleNamedSystem.includes(AGENCY_SUITE.BannedBreathingFragment), false);
      assert.equal(ensembleNamedSystem.includes(AGENCY_SUITE.DirectorSituationTemplate), true);
      assert.equal(ensembleNamedSystem.includes(AGENCY_SUITE.DirectorNarratorTemplateEnsemble), true);
      assert.equal(ensembleNamedSystem.includes(Director.Settings.EnsembleWalkOnIntentRule), true);
      assert.equal(ensembleNamedSystem.includes(AGENCY_SUITE.EnsembleAnonymousCastBanFragment), true);
      assert.equal(ensembleNamedSystem.includes(AGENCY_SUITE.DirectorWrongEnsemble), true);
      assert.equal(ensembleNamedSystem.includes(AGENCY_SUITE.DirectorRightEnsemble), true);
      assert.equal(ensembleNamedSystem.includes(AGENCY_SUITE.OldNarratorTemplateFragment), false);

      await Director.planTurn(buildSoloPlanTurnOptions(
        {
          campaign: ensembleWorld.campaign,
          player: ensembleWorld.player,
          client: ensembleClient,
        },
        {
          characters: [],
        },
      ));
      const ensembleUnnamedSystem = ensembleCalls[1].payload.messages[0].content;
      assert.equal(ensembleUnnamedSystem.includes(AGENCY_SUITE.DirectorRuleFourteenPrefix), true);
      assert.equal(ensembleUnnamedSystem.includes(AGENCY_SUITE.DirectorPerceptionBanFallback), true);
      assert.equal(ensembleUnnamedSystem.includes(AGENCY_SUITE.BannedBreathingFragment), false);
      assert.equal(ensembleUnnamedSystem.includes(AGENCY_SUITE.DirectorSituationTemplate), true);
      assert.equal(ensembleUnnamedSystem.includes(AGENCY_SUITE.DirectorNarratorTemplateEnsemble), true);
      assert.equal(ensembleUnnamedSystem.includes(AGENCY_SUITE.OldNarratorTemplateFragment), false);
    } finally {
      soloWorld.store.close();
      ensembleWorld.store.close();
    }
  });

  it('enforces player ownership and direction instructions in solo and ensemble Narrator prompts', async () => {
    const soloWorld = createSoloWorld();
    const ensembleWorld = createEnsembleWorld();
    try {
      const namedWithDir = Narrator.buildMessages({
        campaign: soloWorld.campaign,
        campaignType: CampaignType.Solo,
        playerName: AGENCY_SUITE.PlayerNameFrost,
        playerSummary: AGENCY_SUITE.SamplePlayerSummary,
        thisTurn: `${AGENCY_SUITE.PlayerNameFrost}${AGENCY_SUITE.ColonSeparator}${Fixture.PlayerActionMiss}`,
        direction: Fixture.NarratorDirFour,
      });
      const namedRules = TagReader.read(namedWithDir[0].content, Narrator.Settings.Tag.Rules)[0].body;
      const namedPlayerBlock = TagReader.read(namedWithDir[0].content, Narrator.Settings.Tag.Player)[0].body;
      const namedDirection = NarratorMessageShape.stageNoteBody(namedWithDir[1].content);
      assert.equal(namedWithDir[0].content.includes(AGENCY_SUITE.OldRestateFragment), false);
      assert.equal(namedWithDir[0].content.includes(AGENCY_SUITE.OldCompleteTurnFragment), false);
      assert.equal(namedWithDir[0].content.includes(AGENCY_SUITE.HardBoundaryPrefix), false);
      assert.equal(namedWithDir[0].content.includes(AGENCY_SUITE.BannedBreathingFragment), false);
      assert.equal(namedRules.includes(AGENCY_SUITE.PlayerOwnershipRuleFrost), true);
      assert.equal(namedRules.includes(AGENCY_SUITE.SoloWrongFrost), true);
      assert.equal(namedRules.includes(AGENCY_SUITE.SoloRightExample), true);
      assert.equal(namedRules.includes(AGENCY_SUITE.WrongExamplePrefix), true);
      assert.equal(namedRules.includes(AGENCY_SUITE.RightExampleMarker), true);
      assert.equal(namedRules.includes(AGENCY_SUITE.RoleDivisionRuleFrost), true);
      assert.equal(namedRules.includes(Fixture.SoloNarratorCanonRule), true);
      assert.equal(namedRules.includes(AGENCY_SUITE.DirectionRule), true);
      assert.equal(namedRules.includes(AGENCY_SUITE.HandOffRuleFrost), true);
      assert.equal(namedRules.includes(AGENCY_SUITE.SpeakingRule), true);
      assert.equal(namedRules.includes(AGENCY_SUITE.PlayerRefFrost), true);
      assert.equal(namedPlayerBlock.trim().startsWith(AGENCY_SUITE.PlayerRefHeaderFrost), true);
      assert.equal(namedPlayerBlock.includes(AGENCY_SUITE.SamplePlayerSummary), true);
      assert.equal(namedDirection.includes(`${Narrator.Settings.IntentPrefix}${Fixture.NarratorDirFour}`), true);
      assert.equal(namedDirection.endsWith(AGENCY_SUITE.SoloDirectionCue), true);
      assert.equal(namedDirection.includes(AGENCY_SUITE.PlayerOwnershipRuleFrost), false);

      const namedEmptyDir = Narrator.buildMessages({
        campaign: soloWorld.campaign,
        campaignType: CampaignType.Solo,
        playerName: AGENCY_SUITE.PlayerNamePaddedFrost,
        direction: Fixture.BlankSpaces,
      });
      const emptyDirBody = NarratorMessageShape.stageNoteBody(namedEmptyDir[1].content);
      assert.equal(emptyDirBody.endsWith(AGENCY_SUITE.SoloUnnamedCueFrost), true);
      assert.equal(emptyDirBody.includes(Narrator.Settings.IntentPrefix), false);
      assert.equal(TagReader.read(namedEmptyDir[0].content, Narrator.Settings.Tag.Player).length, 0);

      const nullPlayerMessages = Narrator.buildMessages({
        campaign: soloWorld.campaign,
        campaignType: CampaignType.Solo,
        playerName: null,
        playerSummary: AGENCY_SUITE.SamplePlayerSummary,
        direction: Fixture.NarratorDirFour,
      });
      const nullRules = TagReader.read(nullPlayerMessages[0].content, Narrator.Settings.Tag.Rules)[0].body;
      const nullPlayerBlock = TagReader.read(nullPlayerMessages[0].content, Narrator.Settings.Tag.Player)[0].body;
      const nullDirection = NarratorMessageShape.stageNoteBody(nullPlayerMessages[1].content);
      assert.equal(nullPlayerMessages[0].content.includes(AGENCY_SUITE.BannedBreathingFragment), false);
      assert.equal(nullRules.includes(AGENCY_SUITE.PlayerOwnershipRuleFallback), true);
      assert.equal(nullRules.includes(AGENCY_SUITE.SoloWrongFallback), true);
      assert.equal(nullRules.includes(AGENCY_SUITE.SoloRightExample), true);
      assert.equal(nullRules.includes(AGENCY_SUITE.NarratorPlayerLabelFallback), true);
      assert.equal(nullPlayerBlock.trim().startsWith(AGENCY_SUITE.PlayerRefHeaderFallback), true);
      assert.equal(nullDirection.endsWith(AGENCY_SUITE.SoloDirectionCue), true);
      assert.equal(nullDirection.includes(AGENCY_SUITE.PlayerOwnershipRuleFallback), false);

      const blankPlayerMessages = Narrator.buildMessages({
        campaign: soloWorld.campaign,
        campaignType: CampaignType.Solo,
        playerName: AGENCY_SUITE.WhitespaceOnly,
        direction: Fixture.NarratorDirFour,
      });
      const blankRules = TagReader.read(blankPlayerMessages[0].content, Narrator.Settings.Tag.Rules)[0].body;
      const blankDirection = NarratorMessageShape.stageNoteBody(blankPlayerMessages[1].content);
      assert.equal(blankRules.includes(AGENCY_SUITE.PlayerOwnershipRuleFallback), true);
      assert.equal(blankRules.includes(AGENCY_SUITE.SoloWrongFallback), true);
      assert.equal(blankRules.includes(AGENCY_SUITE.SoloRightExample), true);
      assert.equal(blankRules.includes(AGENCY_SUITE.NarratorPlayerLabelFallback), true);
      assert.equal(blankDirection.endsWith(AGENCY_SUITE.SoloDirectionCue), true);
      assert.equal(blankDirection.includes(AGENCY_SUITE.PlayerOwnershipRuleFallback), false);

      for (const badPlayerName of AGENCY_SUITE.InvalidPlayerNames) {
        assert.throws(
          () => Narrator.buildMessages({
            campaign: soloWorld.campaign,
            campaignType: CampaignType.Solo,
            playerName: badPlayerName,
          }),
          (error) => error instanceof TypeError && AGENCY_SUITE.InvalidPlayerNamePattern.test(error.message),
        );
      }

      const { client, calls } = createScriptedOpenRouterClient(
        [buildNarrationStream(Fixture.NarrationMissed)],
        soloWorld.store,
      );
      await assert.rejects(
        () => Narrator.narrate({
          campaign: soloWorld.campaign,
          campaignType: CampaignType.Solo,
          playerName: AGENCY_SUITE.InvalidPlayerNameNumber,
          model: Fixture.ModelComposer,
          replyReserve: AGENCY_SUITE.ValidReplyReserve,
          client,
        }),
        TypeError,
      );
      await Narrator.narrate({
        campaign: soloWorld.campaign,
        campaignType: CampaignType.Solo,
        playerName: AGENCY_SUITE.PlayerNameFrost,
        direction: Fixture.NarratorDirFour,
        model: Fixture.ModelComposer,
        replyReserve: AGENCY_SUITE.ValidReplyReserve,
        client,
      });
      assert.equal(calls[0].payload.messages[0].content.includes(AGENCY_SUITE.PlayerRefFrost), true);
      assert.equal(calls[0].payload.messages[0].content.includes(AGENCY_SUITE.PlayerOwnershipRuleFrost), true);
      assert.equal(calls[0].payload.messages[1].content.includes(AGENCY_SUITE.PlayerOwnershipRuleFrost), false);

      const ensembleMessages = Narrator.buildMessages({
        campaign: ensembleWorld.campaign,
        campaignType: CampaignType.Ensemble,
        playerName: AGENCY_SUITE.PlayerNameFrost,
        direction: Fixture.NarratorDirEnsemble,
      });
      const ensembleDirection = NarratorMessageShape.stageNoteBody(ensembleMessages[1].content);
      assert.equal(ensembleMessages[0].content.includes(AGENCY_SUITE.PlayerOwnershipRuleFrost), true);
      assert.equal(ensembleMessages[0].content.includes(AGENCY_SUITE.BannedBreathingFragment), false);
      assert.equal(ensembleMessages[0].content.includes(AGENCY_SUITE.WrongExamplePrefix), false);
      assert.equal(ensembleMessages[0].content.includes(AGENCY_SUITE.OldRestateFragment), false);
      assert.equal(ensembleDirection.endsWith(AGENCY_SUITE.EnsembleDirectionCueFrost), true);
      assert.equal(ensembleDirection.includes(AGENCY_SUITE.PlayerOwnershipRuleFrost), false);
      assert.equal(ensembleDirection.includes(`${Narrator.Settings.IntentPrefix}${Fixture.NarratorDirEnsemble}`), true);
    } finally {
      soloWorld.store.close();
      ensembleWorld.store.close();
    }
  });

  it('passes playerName through TurnEngine.runTurn into solo Narrator prompts and RequestBudget with null fallback', async () => {
    const namedWorld = createSoloWorld();
    const unnamedWorld = createSoloWorld({ withPlayer: false });
    try {
      namedWorld.store.updateCharacter(namedWorld.campaign.id, namedWorld.player.id, {
        name: AGENCY_SUITE.PlayerNameLong,
      });
      const updatedPlayer = namedWorld.store.getCharacter(namedWorld.campaign.id, namedWorld.player.id);
      const namedCampaign = namedWorld.store.getCampaign(namedWorld.campaign.id);

      const soloDirectorReply = [
        `<scene changed="${Fixture.SceneChangedNo}">${Fixture.LocationNorthGate} | day 1 | ${Fixture.TimeMorning} | ${SceneType.Public}</scene>`,
        `<situation>${Fixture.SituationBridgeFour}</situation>`,
        Fixture.InputPlayerTag,
        Fixture.EncounterNoTag,
        `<pacing>${Director.Settings.Pacing.NarratorOnly}</pacing>`,
        `<narrator>${Fixture.NarratorDirFour}</narrator>`,
        `<style>${SceneStyle.None}</style>`,
      ].join(Fixture.LineSeparator);

      const { client: namedClient, calls: namedCalls } = createScriptedOpenRouterClient(
        [{ text: soloDirectorReply }, buildNarrationStream(Fixture.NarrationMissed)],
        namedWorld.store,
      );
      const namedEngine = new TurnEngine({
        store: namedWorld.store,
        client: namedClient,
        scribeService: namedWorld.throwingScribe,
        pedantService: namedWorld.throwingPedant,
        modelCatalog: createCatalogStub(),
      });
      await namedEngine.runTurn({
        campaignId: namedCampaign.id,
        text: Fixture.PlayerActionMiss,
      });

      assert.equal(namedCalls.length, AGENCY_SUITE.CallCountTwo);
      const namedDirectorSystem = namedCalls[0].payload.messages[0].content;
      assert.equal(namedDirectorSystem.includes(AGENCY_SUITE.PlayerNameLong), true);

      const namedNarratorRules = TagReader.read(
        namedCalls[1].payload.messages[0].content,
        Narrator.Settings.Tag.Rules,
      )[0].body;
      const namedNarratorMessages = namedCalls[1].payload.messages;
      const namedNarratorPlayer = TagReader.read(
        namedNarratorMessages[0].content,
        Narrator.Settings.Tag.Player,
      )[0].body;
      const namedNarratorDirection = NarratorMessageShape.stageNoteBody(
        NarratorMessageShape.finalUserContent(namedNarratorMessages),
      );
      assert.equal(namedNarratorRules.includes(AGENCY_SUITE.HardBoundaryPrefix), false);
      assert.equal(namedNarratorRules.includes(AGENCY_SUITE.BannedBreathingFragment), false);
      assert.equal(namedNarratorRules.includes(Fixture.NarratorAgencyMarker), true);
      assert.equal(namedNarratorRules.includes(AGENCY_SUITE.SoloWrongLong), true);
      assert.equal(namedNarratorRules.includes(AGENCY_SUITE.PlayerNameLong), true);
      assert.equal(namedNarratorPlayer.trim().startsWith(AGENCY_SUITE.PlayerRefHeaderLong), true);
      assert.equal(namedNarratorDirection.includes(Fixture.NarratorAgencyMarker), false);
      assert.equal(namedNarratorDirection.endsWith(AGENCY_SUITE.SoloDirectionCue), true);

      const sceneStateText = [
        `${Fixture.LocationNorthGate}${AGENCY_SUITE.PipeTimeSeparator}${AGENCY_SUITE.TimeLabelFallback}${Fixture.TimeMorning}${AGENCY_SUITE.PipeTimeSeparator}${SceneType.Public}`,
        `${AGENCY_SUITE.SituationPrefix}${Fixture.SituationBridgeFour}`,
      ].join(Fixture.LineSeparator);
      const playerSummary = Director.formatPlayerSummary(updatedPlayer);
      const thisTurnText = `${AGENCY_SUITE.PlayerNameLong}${AGENCY_SUITE.ColonSeparator}${Fixture.PlayerActionMiss}`;
      const withPlayerNameMessages = Narrator.buildMessages({
        campaign: namedCampaign,
        campaignType: CampaignType.Solo,
        playerName: AGENCY_SUITE.PlayerNameLong,
        playerSummary,
        sceneStateText,
        thisTurn: thisTurnText,
        direction: Fixture.NarratorDirFour,
        ruleLines: RuleLines.core(namedWorld.store.listCampaignRules(namedCampaign.id), RuleStage.Narrator),
      });
      const withoutPlayerNameMessages = Narrator.buildMessages({
        campaign: namedCampaign,
        campaignType: CampaignType.Solo,
        playerName: null,
        playerSummary,
        sceneStateText,
        thisTurn: thisTurnText,
        direction: Fixture.NarratorDirFour,
        ruleLines: RuleLines.core(namedWorld.store.listCampaignRules(namedCampaign.id), RuleStage.Narrator),
      });
      assert.equal(withPlayerNameMessages[0].content.includes(AGENCY_SUITE.SoloWrongLong), true);
      assert.equal(withPlayerNameMessages[0].content.includes(AGENCY_SUITE.PlayerRefHeaderLong), true);
      const composerCharsPerToken = RequestBudget.charsPerToken({
        store: namedWorld.store,
        model: Fixture.ModelComposer,
      });
      const measureBudget = RequestBudget.create({
        contextLength: null,
        replyReserve: AGENCY_SUITE.ValidReplyReserve,
        charsPerToken: composerCharsPerToken,
      });
      const withNameTokens =
        measureBudget.estimate(withPlayerNameMessages[0].content) +
        measureBudget.estimate(withPlayerNameMessages[1].content);
      const withoutNameTokens =
        measureBudget.estimate(withoutPlayerNameMessages[0].content) +
        measureBudget.estimate(withoutPlayerNameMessages[1].content);
      assert.equal(withNameTokens > withoutNameTokens, true);

      const tightReplyReserve = namedWorld.store.getSettings().replyReserve;
      const midpointContextLength = tightReplyReserve + Math.floor((withNameTokens + withoutNameTokens) / 2);
      const { client: overflowClient, calls: overflowCalls } = createScriptedOpenRouterClient(
        [{ text: soloDirectorReply }],
        namedWorld.store,
      );
      const tightEngine = new TurnEngine({
        store: namedWorld.store,
        client: overflowClient,
        scribeService: namedWorld.throwingScribe,
        pedantService: namedWorld.throwingPedant,
        modelCatalog: createCatalogStub({
          [Fixture.ModelDirector]: null,
          [Fixture.ModelComposer]: midpointContextLength,
        }),
      });
      await assert.rejects(
        () => tightEngine.runTurn({
          campaignId: namedCampaign.id,
          text: Fixture.PlayerActionMiss,
        }),
        Fixture.MandatoryOverflowPattern,
      );
      assert.equal(overflowCalls.length, AGENCY_SUITE.CallCountOne);

      const { client: unnamedClient, calls: unnamedCalls } = createScriptedOpenRouterClient(
        [{ text: soloDirectorReply }, buildNarrationStream(Fixture.NarrationZeroChars)],
        unnamedWorld.store,
      );
      const unnamedEngine = new TurnEngine({
        store: unnamedWorld.store,
        client: unnamedClient,
        scribeService: unnamedWorld.throwingScribe,
        pedantService: unnamedWorld.throwingPedant,
        modelCatalog: createCatalogStub(),
      });
      await unnamedEngine.runTurn({
        campaignId: unnamedWorld.campaign.id,
        text: AGENCY_SUITE.UnnamedPlayerAction,
      });

      assert.equal(unnamedCalls.length, AGENCY_SUITE.CallCountTwo);
      assert.equal(
        unnamedCalls[0].payload.messages[0].content.includes(AGENCY_SUITE.DirectorPlayerLabelFallback),
        true,
      );
      const unnamedNarratorRules = TagReader.read(
        unnamedCalls[1].payload.messages[0].content,
        Narrator.Settings.Tag.Rules,
      )[0].body;
      const unnamedNarratorMessages = unnamedCalls[1].payload.messages;
      const unnamedNarratorDirection = NarratorMessageShape.stageNoteBody(
        NarratorMessageShape.finalUserContent(unnamedNarratorMessages),
      );
      assert.equal(unnamedNarratorRules.includes(AGENCY_SUITE.BannedBreathingFragment), false);
      assert.equal(unnamedNarratorRules.includes(AGENCY_SUITE.PlayerOwnershipRuleFallback), true);
      assert.equal(unnamedNarratorRules.includes(AGENCY_SUITE.SoloWrongFallback), true);
      assert.equal(unnamedNarratorRules.includes(AGENCY_SUITE.SoloRightExample), true);
      assert.equal(unnamedNarratorRules.includes(AGENCY_SUITE.NarratorPlayerLabelFallback), true);
      assert.equal(unnamedNarratorDirection.includes(AGENCY_SUITE.PlayerOwnershipRuleFallback), false);
      assert.equal(unnamedNarratorDirection.endsWith(AGENCY_SUITE.SoloDirectionCue), true);
      assert.equal(unnamedNarratorDirection.includes(AGENCY_SUITE.UnnamedPlayerLabel), false);
    } finally {
      namedWorld.store.close();
      unnamedWorld.store.close();
    }
  });

  it('passes the linked player name through TurnEngine into ensemble Narrator prompts', async () => {
    const ensembleWorld = createEnsembleWorld();
    try {
      ensembleWorld.store.updateSettings({ pedantEnabled: false });
      ensembleWorld.store.updateCampaign(ensembleWorld.campaign.id, {
        playerCharacterId: ensembleWorld.player.id,
        models: {
          director: Fixture.ModelDirector,
          composer: Fixture.ModelComposer,
          main: Fixture.ModelMain,
          recurring: Fixture.ModelRecurring,
          scribe: Fixture.ModelScribe,
        },
      });
      const ensembleDirectorReply = [
        `<scene changed="${Fixture.SceneChangedNo}">${Fixture.LocationNorthGate} | day 1 | ${Fixture.TimeMorning} | ${SceneType.Public}</scene>`,
        `<situation>${Fixture.SituationBridgeFour}</situation>`,
        Fixture.InputPlayerTag,
        `<present>${Fixture.PlayerSlug}</present>`,
        Fixture.RemoteEmptyTag,
        Fixture.EncounterNoTag,
        `<pacing>${Director.Settings.Pacing.NarratorOnly}</pacing>`,
        `<narrator>${Fixture.NarratorDirEnsemble}</narrator>`,
        `<style>${SceneStyle.None}</style>`,
      ].join(Fixture.LineSeparator);
      const { client, calls } = createScriptedOpenRouterClient(
        [{ text: ensembleDirectorReply }, buildNarrationStream(Fixture.NarrationEnsemble)],
        ensembleWorld.store,
      );
      const scribeService = new ScribeService({
        store: ensembleWorld.store,
        client,
        modelCatalog: createCatalogStub(),
      });
      const engine = new TurnEngine({
        store: ensembleWorld.store,
        client,
        scribeService,
        modelCatalog: createCatalogStub(),
      });
      await engine.runTurn({
        campaignId: ensembleWorld.campaign.id,
        text: Fixture.PlayerActionEnsembleGlossary,
      });

      assert.equal(
        calls[1].payload.messages[0].content.includes(AGENCY_SUITE.PlayerOwnershipRuleRowan),
        true,
      );
      assert.equal(
        calls[1].payload.messages[0].content.includes(AGENCY_SUITE.BannedBreathingFragment),
        false,
      );
    } finally {
      ensembleWorld.store.close();
    }
  });
});

describe('Solo Director clock report', () => {
  const SOLO_CLOCK_SUITE = Object.freeze({
    MorningScene: `<scene changed="${Fixture.SceneChangedNo}">${Fixture.LocationNorthGate} | day 1 | ${Fixture.TimeMorning} | ${SceneType.Public}</scene>`,
    NoonScene: `<scene changed="${Fixture.SceneChangedNo}">${Fixture.LocationNorthGate} | day 1 | Noon | ${SceneType.Public}</scene>`,
    PlayerTime: '<time cause="player">They wait at the gate until noon.</time>',
    PlayerReason: 'They wait at the gate until noon.',
    PlayerWaitUntilNoon: 'We wait at the gate until noon.',
    PlayerSteadyBeat: 'I adjust my pack at the gate.',
    ShortDurationTag: '<duration>short</duration>',
    DayOne: 1,
    SoloRuleNumber: 10,
    SituationLine: `<situation>${Fixture.SituationBridgeFour}</situation>`,
    PacingLine: `<pacing>${Director.Settings.Pacing.NarratorOnly}</pacing>`,
    NarratorLine: `<narrator>${Fixture.NarratorDirFour}</narrator>`,
    NoTimeTag: Object.freeze([]),
    NoDraws: Object.freeze([]),
    NoonLine: 'The clock moves to Noon of day 1 this turn.',
  });

  /**
   * @param {ReadonlyArray<string>} replyLines
   * @returns {Promise<{result: object, calls: Array<object>}>}
   * @throws {Error}
   */
  async function runSoloClockDirector(replyLines) {
    const soloWorld = createSoloWorld();
    try {
      const { client, calls } = createScriptedOpenRouterClient(
        [{ text: replyLines.join(Fixture.LineSeparator) }],
        soloWorld.store,
      );
      const result = await Director.planTurn(buildSoloPlanTurnOptions({
        campaign: soloWorld.campaign,
        player: soloWorld.player,
        client,
      }));
      return { result, calls };
    } finally {
      soloWorld.store.close();
    }
  }

  /**
   * @param {ReadonlyArray<string>} timeLines
   * @param {{playerText?: string, sceneLine?: string, replanSceneLine?: string | null}} [options]
   * @returns {Promise<{result: object, calls: Array<object>}>}
   * @throws {Error}
   */
  async function runSoloClockTurn(
    timeLines,
    {
      playerText = SOLO_CLOCK_SUITE.PlayerWaitUntilNoon,
      sceneLine = SOLO_CLOCK_SUITE.NoonScene,
      replanSceneLine = null,
    } = {},
  ) {
    const suite = SOLO_CLOCK_SUITE;
    const soloWorld = createSoloWorld();
    try {
      const directorReply = [
        sceneLine,
        suite.SituationLine,
        Fixture.InputPlayerTag,
        Fixture.EncounterNoTag,
        suite.PacingLine,
        suite.NarratorLine,
        ...timeLines,
      ].join(Fixture.LineSeparator);
      const queuedEntries = [{ text: directorReply }];
      if (replanSceneLine !== null) {
        queuedEntries.push({
          text: [
            replanSceneLine,
            suite.SituationLine,
            Fixture.InputPlayerTag,
            Fixture.EncounterNoTag,
            suite.PacingLine,
            suite.NarratorLine,
          ].join(Fixture.LineSeparator),
        });
      }
      queuedEntries.push(buildNarrationStream(Fixture.NarrationFour));
      const { client, calls } = createScriptedOpenRouterClient(
        queuedEntries,
        soloWorld.store,
      );
      const engine = new TurnEngine({
        store: soloWorld.store,
        client,
        scribeService: soloWorld.throwingScribe,
        pedantService: soloWorld.throwingPedant,
        random: RandomSequence.of(suite.NoDraws),
        modelCatalog: createCatalogStub(),
      });
      const result = await engine.runTurn({
        campaignId: soloWorld.campaign.id,
        text: playerText,
      });
      return { result, calls };
    } finally {
      soloWorld.store.close();
    }
  }

  it('reports a later clock with a cause and parses duration on the Solo Director', async () => {
    const suite = SOLO_CLOCK_SUITE;
    const { result } = await runSoloClockDirector([suite.NoonScene, suite.PlayerTime, suite.ShortDurationTag]);
    assert.deepEqual(result.plan.clockReport, {
      day: suite.DayOne,
      timeOfDay: TimeOfDay.Noon,
      cause: TimeCause.Player,
      reason: suite.PlayerReason,
    });
    assert.equal(result.plan.duration, TurnDuration.Short);
    assert.equal(result.nextState.timeLabel, TimeOfDay.label(TimeOfDay.Morning));
  });

  it('ignores a Solo clock move without a time tag', async () => {
    const suite = SOLO_CLOCK_SUITE;
    const { result } = await runSoloClockDirector([suite.NoonScene]);
    assert.equal(result.plan.clockReport, null);
  });

  it('puts the time rule and the clock format lines in the Solo prompt once each', async () => {
    const suite = SOLO_CLOCK_SUITE;
    const { calls } = await runSoloClockDirector([suite.NoonScene]);
    const [directorCall] = calls;
    const [systemMessage] = directorCall.payload.messages;
    assert.equal(ClockPromptText.hasOnce(systemMessage.content, suite.SoloRuleNumber), true);
  });

  it('gives the Solo Narrator the clock line before the tone block when the clock moves', async () => {
    const suite = SOLO_CLOCK_SUITE;
    const { result, calls } = await runSoloClockTurn([suite.PlayerTime]);
    const [, narratorCall] = calls;
    assert.equal(result.sceneState.timeLabel, TimeOfDay.label(TimeOfDay.Noon));
    assert.equal(ClockPromptText.hasLineInStageNote(narratorCall.payload.messages, suite.NoonLine), true);
  });

  it('gives the Solo Narrator no clock block when the clock stays', async () => {
    const suite = SOLO_CLOCK_SUITE;
    const { result: steadyResult, calls: steadyCalls } = await runSoloClockTurn(suite.NoTimeTag, {
      playerText: suite.PlayerSteadyBeat,
      sceneLine: suite.MorningScene,
    });
    const [, steadyNarratorCall] = steadyCalls;
    assert.equal(steadyResult.sceneState.timeLabel, TimeOfDay.label(TimeOfDay.Morning));
    assert.equal(ClockPromptText.hasNoBlock(steadyNarratorCall.payload.messages), true);

    const { result: blockedResult, calls: blockedCalls } = await runSoloClockTurn(suite.NoTimeTag, {
      playerText: suite.PlayerSteadyBeat,
      replanSceneLine: suite.MorningScene,
    });
    const [, , blockedNarratorCall] = blockedCalls;
    assert.equal(blockedResult.sceneState.timeLabel, TimeOfDay.label(TimeOfDay.Morning));
    assert.equal(ClockPromptText.hasNoBlock(blockedNarratorCall.payload.messages), true);
  });
});

describe('Solo TurnEngine per-slot sampling forwarding', () => {
  const SOLO_SAMPLING_SUITE = Object.freeze({
    UserTurnText: 'Rowan checks the shuttered gatehouse.',
    DirectorReply: [
      `<scene changed="${Fixture.SceneChangedNo}">${Fixture.LocationNorthGate} | day 1 | ${Fixture.TimeMorning} | ${SceneType.Public}</scene>`,
      `<situation>${Fixture.SituationBridgeFour}</situation>`,
      Fixture.InputPlayerTag,
      Fixture.EncounterNoTag,
      `<pacing>${Director.Settings.Pacing.NarratorOnly}</pacing>`,
      `<narrator>${Fixture.NarratorDirFour}</narrator>`,
    ].join(Fixture.LineSeparator),
    MinPKey: 'min_p',
    FrequencyPenaltyKey: 'frequency_penalty',
    PresencePenaltyKey: 'presence_penalty',
    ReasoningKey: 'reasoning',
    CallCount: 2,
    DirectorIndex: 0,
    ComposerIndex: 1,
    ZeroValue: 0,
    NoDraws: Object.freeze([]),
    FirstCase: Object.freeze({
      director: Object.freeze({
        temperature: 0,
        minP: null,
        frequencyPenalty: null,
        presencePenalty: null,
        reasoning: ReasoningEffort.Minimal,
      }),
      composer: Object.freeze({
        temperature: 0.9,
        minP: 0,
        frequencyPenalty: -0,
        presencePenalty: 0.2,
        reasoning: ReasoningEffort.None,
      }),
    }),
    SecondCase: Object.freeze({
      director: Object.freeze({
        temperature: 0.35,
        minP: 0.05,
        frequencyPenalty: -0.15,
        presencePenalty: 0.1,
        reasoning: ReasoningEffort.Default,
      }),
      composer: Object.freeze({
        temperature: 0,
        minP: null,
        frequencyPenalty: 0.25,
        presencePenalty: null,
        reasoning: ReasoningEffort.Default,
      }),
    }),
  });

  /**
   * @param {Readonly<{director: Readonly<{temperature: number | null, minP: number | null, frequencyPenalty: number | null, presencePenalty: number | null, reasoning: string}>, composer: Readonly<{temperature: number | null, minP: number | null, frequencyPenalty: number | null, presencePenalty: number | null, reasoning: string}>}>} samplingConfig
   * @returns {Promise<readonly {payload: object}[]>}
   * @throws {Error}
   */
  async function runSoloSamplingTurn(samplingConfig) {
    const suite = SOLO_SAMPLING_SUITE;
    const soloWorld = createSoloWorld();
    try {
      soloWorld.store.updateCampaign(soloWorld.campaign.id, { sampling: samplingConfig });
      const { client, calls } = createScriptedOpenRouterClient(
        [{ text: suite.DirectorReply }, buildNarrationStream(Fixture.NarrationFour)],
        soloWorld.store,
      );
      const engine = new TurnEngine({
        store: soloWorld.store,
        client,
        scribeService: soloWorld.throwingScribe,
        pedantService: soloWorld.throwingPedant,
        random: RandomSequence.of(suite.NoDraws),
        modelCatalog: createCatalogStub(),
      });
      await engine.runTurn({
        campaignId: soloWorld.campaign.id,
        text: suite.UserTurnText,
      });
      return calls;
    } finally {
      soloWorld.store.close();
    }
  }

  it('forwards custom director and composer sampling including 0 and null', async () => {
    const suite = SOLO_SAMPLING_SUITE;
    const firstCalls = await runSoloSamplingTurn(suite.FirstCase);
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

    const secondCalls = await runSoloSamplingTurn(suite.SecondCase);
    assert.equal(secondCalls.length, suite.CallCount);
    assert.equal(secondCalls[suite.DirectorIndex].payload.temperature, suite.SecondCase.director.temperature);
    assert.equal(secondCalls[suite.DirectorIndex].payload.min_p, suite.SecondCase.director.minP);
    assert.equal(secondCalls[suite.DirectorIndex].payload.frequency_penalty, suite.SecondCase.director.frequencyPenalty);
    assert.equal(secondCalls[suite.DirectorIndex].payload.presence_penalty, suite.SecondCase.director.presencePenalty);
    assert.equal(Object.hasOwn(secondCalls[suite.DirectorIndex].payload, suite.ReasoningKey), false);
    assert.equal(secondCalls[suite.ComposerIndex].payload.temperature, suite.ZeroValue);
    assert.equal(Object.hasOwn(secondCalls[suite.ComposerIndex].payload, suite.MinPKey), false);
    assert.equal(secondCalls[suite.ComposerIndex].payload.frequency_penalty, suite.SecondCase.composer.frequencyPenalty);
    assert.equal(Object.hasOwn(secondCalls[suite.ComposerIndex].payload, suite.PresencePenaltyKey), false);
    assert.equal(Object.hasOwn(secondCalls[suite.ComposerIndex].payload, suite.ReasoningKey), false);
  });
});

describe('Solo Narrator history wrapping and Director place-native guard', () => {
  const SOLO_GUARD_SUITE = Object.freeze({
    PlaceNativeRuleFragment: 'When a scene starts or changes, you may also emit <npc_add> for people who naturally belong to the current place',
    NoExternalArrivalFragment: 'Otherwise, do not invent out-of-nowhere external arrivals; active NPCs already in the scene, ticking clocks, and people or consequences already on their way in RECENT TURNS or active hooks still advance on their own schedule as your Director initiative setting directs.',
    NoQuotesFragment: 'NEVER write quoted dialogue ("...") or finished prose',
    ImportedNarratorText: 'Morning light slants across the flagstones.',
    ImportedCharText: 'You woke up early today.',
    ImportedCharSpeaker: 'Lyra',
    ImportedCharLine: 'Lyra: You woke up early today.',
    UserTurnText: 'Rowan steps toward the doorway.',
    DirectorReply: [
      `<scene changed="${Fixture.SceneChangedNo}">${Fixture.LocationNorthGate} | day 1 | ${Fixture.TimeMorning} | ${SceneType.Public}</scene>`,
      `<situation>${Fixture.SituationBridgeFour}</situation>`,
      Fixture.InputPlayerTag,
      Fixture.EncounterNoTag,
      `<pacing>${Director.Settings.Pacing.NarratorOnly}</pacing>`,
      `<narrator>${Fixture.NarratorDirFour}</narrator>`,
    ].join(Fixture.LineSeparator),
    NoDraws: Object.freeze([]),
    SceneOne: 1,
    CallCount: 2,
    DirectorIndex: 0,
    ComposerIndex: 1,
    SystemIndex: 0,
    OneCount: 1,
    ZeroCount: 0,
    NestedNarration: '<narration>\n<narration>',
    DirectorRuleD10Id: 'D10',
    NarratorRuleN14Id: 'N14',
  });

  it('includes place-native npc_add allowance and no-quotes guard in Solo Director.planTurn', async () => {
    const suite = SOLO_GUARD_SUITE;
    const soloWorld = createSoloWorld();
    try {
      const { client, calls } = createScriptedOpenRouterClient(
        [{ text: suite.DirectorReply }],
        soloWorld.store,
      );
      await Director.planTurn(buildSoloPlanTurnOptions({
        campaign: soloWorld.campaign,
        player: soloWorld.player,
        client,
      }));
      const systemPrompt = calls[suite.DirectorIndex].payload.messages[suite.SystemIndex].content;
      assert.equal(systemPrompt.includes(suite.PlaceNativeRuleFragment), true);
      assert.equal(systemPrompt.includes(suite.NoExternalArrivalFragment), true);
      assert.equal(systemPrompt.includes(suite.NoQuotesFragment), true);
    } finally {
      soloWorld.store.close();
    }
  });

  it('enforces participants-only <npc_add> and excludes passing background bystanders in Solo Director.planTurn', async () => {
    const suite = SOLO_GUARD_SUITE;
    const scenerySuite = Object.freeze({
      TurnInputPassingBystanders: 'Frost walks down the crowded corridor past a laughing couple by the coffee cart and glances through the break-room window without stopping.',
      ParticipantsOnlyFragment: '2. Player-authored vs rolled encounters: emit <npc_add> for scene participants who approach, address, join, or interact with the player, whom the player approaches, addresses, or names as active participants, OR a specific person the player spotlights in narration to seed an encounter—matching the player\'s exact count, species, gender, age, and appearance, using ENCOUNTER CONFIG only for unspecified traits.',
      BackgroundBystanderExclusion: 'NEVER emit <npc_add> for passing ambient crowd, background couples, or scenery vignettes the player walks past without pausing or singling them out; keep them as background color in <situation> and <narrator>, and promote one to <npc_add> only if the player engages them on a later turn.',
      RemotePresenceFragment: '<npc_add presence="remote" ...>',
    });
    const soloWorld = createSoloWorld();
    try {
      const { client, calls } = createScriptedOpenRouterClient(
        [{ text: suite.DirectorReply }],
        soloWorld.store,
      );
      await Director.planTurn(buildSoloPlanTurnOptions({
        campaign: soloWorld.campaign,
        player: soloWorld.player,
        turnInput: scenerySuite.TurnInputPassingBystanders,
        client,
      }));
      const systemPrompt = calls[suite.DirectorIndex].payload.messages[suite.SystemIndex].content;
      assert.equal(systemPrompt.includes(scenerySuite.ParticipantsOnlyFragment), true);
      assert.equal(systemPrompt.includes(scenerySuite.BackgroundBystanderExclusion), true);
      assert.equal(systemPrompt.includes(suite.PlaceNativeRuleFragment), true);
      assert.equal(systemPrompt.includes(suite.NoExternalArrivalFragment), true);
      assert.equal(systemPrompt.includes(scenerySuite.RemotePresenceFragment), true);
    } finally {
      soloWorld.store.close();
    }
  });

  it('replays imported opening Character beats as clean tagless prose for Solo Narrator via wrapAllAssistantBeats', async () => {
    const suite = SOLO_GUARD_SUITE;
    const soloWorld = createSoloWorld();
    try {
      soloWorld.store.importTurns(soloWorld.campaign.id, [
        {
          role: TurnRole.Assistant,
          mode: TurnMode.Normal,
          rawText: suite.ImportedCharText,
          sceneNumber: suite.SceneOne,
          witnessIds: [soloWorld.player.id],
          beats: [
            {
              speakerType: SpeakerType.Narrator,
              characterId: null,
              speakerName: Fixture.SpeakerNarrator,
              text: suite.ImportedNarratorText,
            },
            {
              speakerType: SpeakerType.Character,
              characterId: null,
              speakerName: suite.ImportedCharSpeaker,
              text: suite.ImportedCharText,
            },
          ],
        },
      ]);

      const { client, calls } = createScriptedOpenRouterClient(
        [{ text: suite.DirectorReply }, buildNarrationStream(Fixture.NarrationFour)],
        soloWorld.store,
      );
      const engine = new TurnEngine({
        store: soloWorld.store,
        client,
        scribeService: soloWorld.throwingScribe,
        pedantService: soloWorld.throwingPedant,
        random: RandomSequence.of(suite.NoDraws),
        modelCatalog: createCatalogStub(),
      });
      await engine.runTurn({
        campaignId: soloWorld.campaign.id,
        text: suite.UserTurnText,
      });

      assert.equal(calls.length, suite.CallCount);
      const directorSystem = calls[suite.DirectorIndex].payload.messages[suite.SystemIndex].content;
      const narratorMessages = calls[suite.ComposerIndex].payload.messages;
      const narratorSystem = narratorMessages[suite.SystemIndex].content;
      const d10Text = CampaignRuleText.of(soloWorld.store, soloWorld.campaign.id, suite.DirectorRuleD10Id);
      const n14Text = CampaignRuleText.of(soloWorld.store, soloWorld.campaign.id, suite.NarratorRuleN14Id);
      assert.equal(directorSystem.includes(d10Text), true);
      assert.equal(narratorSystem.includes(n14Text), true);

      NarratorMessageShape.assertAlternates(narratorMessages);
      const historyMessages = NarratorMessageShape.history(narratorMessages);
      const assistantHistory = historyMessages.find((entry) => entry.role === TurnRole.Assistant);
      assert.ok(assistantHistory);
      assert.equal(assistantHistory.content.includes(suite.ImportedNarratorText), true);
      assert.equal(assistantHistory.content.includes(suite.ImportedCharText), true);
      assert.equal(assistantHistory.content.includes(suite.ImportedCharLine), false);
      assert.equal(assistantHistory.content.includes(suite.NestedNarration), false);
      assert.equal(assistantHistory.content.includes(`<${Narrator.Settings.Tag.Narration}>`), false);
      assert.equal(assistantHistory.content.includes(`</${Narrator.Settings.Tag.Narration}>`), false);
    } finally {
      soloWorld.store.close();
    }
  });
});

describe('RP #4 Task 2: Solo secret isolation and player summary split', () => {
  const SOLO_SECRET_SUITE = Object.freeze({
    PlayerName: 'Rowan',
    AliasOne: 'Ash',
    AliasTwo: 'The Courier',
    Age: '29',
    Hair: 'Dark copper',
    Eyes: 'Hazel',
    Height: '5 ft 10 in',
    Body: 'Lean',
    Face: 'Weathered',
    Features: 'Burn scar across left knuckles.',
    Personality: 'Guarded and patient.',
    Traits: 'Counts exits before sitting.',
    Scenario: 'Smuggles dispatches across the northern pass.',
    CharacterNote: 'Keeps a false bottom in his satchel.',
    SecretPremise: 'SOLO_SECRET_77: Rowan is the missing heir to the borderlands.',
    BlankValues: Object.freeze(['', '   ']),
    PremiseHeading: 'CAMPAIGN PREMISE:',
    StyleNotesHeading: 'STYLE NOTES:',
    RightRulePrefix: 'RIGHT:',
    OutputRulePrefix: '6. Output:',
    DirectorReply: [
      `<scene changed="${Fixture.SceneChangedNo}">${Fixture.LocationNorthGate} | day 1 | ${Fixture.TimeMorning} | ${SceneType.Public}</scene>`,
      `<situation>${Fixture.SituationBridgeFour}</situation>`,
      Fixture.InputPlayerTag,
      Fixture.EncounterNoTag,
      `<pacing>${Director.Settings.Pacing.NarratorOnly}</pacing>`,
      `<narrator>${Fixture.NarratorDirFour}</narrator>`,
    ].join(Fixture.LineSeparator),
    FirstIndex: 0,
    UserIndex: 1,
    OneCount: 1,
    TwoCount: 2,
  });

  it('Director.formatPlayerSummary separates visible appearance from private details without leading newlines', () => {
    const fullSummary = Director.formatPlayerSummary({
      name: SOLO_SECRET_SUITE.PlayerName,
      aliases: [SOLO_SECRET_SUITE.AliasOne, SOLO_SECRET_SUITE.AliasTwo],
      card: {
        age: SOLO_SECRET_SUITE.Age,
        hair: SOLO_SECRET_SUITE.Hair,
        eyes: SOLO_SECRET_SUITE.Eyes,
        height: SOLO_SECRET_SUITE.Height,
        body: SOLO_SECRET_SUITE.Body,
        face: SOLO_SECRET_SUITE.Face,
        features: SOLO_SECRET_SUITE.Features,
        personalitySummary: SOLO_SECRET_SUITE.Personality,
        traits: SOLO_SECRET_SUITE.Traits,
        scenario: SOLO_SECRET_SUITE.Scenario,
        characterNote: SOLO_SECRET_SUITE.CharacterNote,
      },
    });
    const expectedFull = [
      `Name: ${SOLO_SECRET_SUITE.PlayerName} (also: ${SOLO_SECRET_SUITE.AliasOne}, ${SOLO_SECRET_SUITE.AliasTwo})`,
      `Age: ${SOLO_SECRET_SUITE.Age}`,
      `Hair: ${SOLO_SECRET_SUITE.Hair}`,
      `Eyes: ${SOLO_SECRET_SUITE.Eyes}`,
      `Height: ${SOLO_SECRET_SUITE.Height}`,
      `Body: ${SOLO_SECRET_SUITE.Body}`,
      `Face: ${SOLO_SECRET_SUITE.Face}`,
      Director.Settings.PlayerPrivateHeading,
      `Features: ${SOLO_SECRET_SUITE.Features}`,
      `Personality: ${SOLO_SECRET_SUITE.Personality}`,
      `Traits: ${SOLO_SECRET_SUITE.Traits}`,
      `Background: ${SOLO_SECRET_SUITE.Scenario}`,
      `Notes: ${SOLO_SECRET_SUITE.CharacterNote}`,
    ].join(Director.Settings.LineSeparator);
    assert.equal(fullSummary, expectedFull);

    const privateOnlySummary = Director.formatPlayerSummary({
      name: Director.Settings.EmptyText,
      card: {
        traits: SOLO_SECRET_SUITE.Traits,
        characterNote: SOLO_SECRET_SUITE.CharacterNote,
      },
    });
    assert.equal(privateOnlySummary.startsWith(Fixture.LineSeparator), false);
    assert.equal(
      privateOnlySummary,
      [
        Director.Settings.PlayerPrivateHeading,
        `Traits: ${SOLO_SECRET_SUITE.Traits}`,
        `Notes: ${SOLO_SECRET_SUITE.CharacterNote}`,
      ].join(Director.Settings.LineSeparator),
    );

    const visibleOnlySummary = Director.formatPlayerSummary({
      name: SOLO_SECRET_SUITE.PlayerName,
      card: { hair: SOLO_SECRET_SUITE.Hair },
    });
    assert.equal(visibleOnlySummary.includes(Director.Settings.PlayerPrivateHeading), false);
    assert.equal(
      visibleOnlySummary,
      [`Name: ${SOLO_SECRET_SUITE.PlayerName}`, `Hair: ${SOLO_SECRET_SUITE.Hair}`].join(
        Director.Settings.LineSeparator,
      ),
    );

    assert.equal(Director.formatPlayerSummary(null), Director.Settings.EmptyText);
    assert.equal(Director.formatPlayerSummary(undefined), Director.Settings.EmptyText);
    assert.equal(Director.formatPlayerSummary({ name: Director.Settings.EmptyText, card: {} }), Director.Settings.EmptyText);
  });

  it('includes secretPremise in Solo Director and Narrator when non-empty, omits when blank, and places SoloSecretRule right before 6. Output:', async () => {
    const soloWorld = createSoloWorld();
    try {
      const { client, calls } = createScriptedOpenRouterClient([
        { text: SOLO_SECRET_SUITE.DirectorReply },
        { text: SOLO_SECRET_SUITE.DirectorReply },
        { text: SOLO_SECRET_SUITE.DirectorReply },
      ], soloWorld.store);

      await Director.planTurn(buildSoloPlanTurnOptions({
        campaign: { ...soloWorld.campaign, secretPremise: SOLO_SECRET_SUITE.SecretPremise },
        player: soloWorld.player,
        client,
      }));
      const withSecretSystem = calls[SOLO_SECRET_SUITE.FirstIndex].payload.messages[SOLO_SECRET_SUITE.FirstIndex].content;
      const premisePos = withSecretSystem.indexOf(SOLO_SECRET_SUITE.PremiseHeading);
      const secretPos = withSecretSystem.indexOf(Director.Settings.SecretPremiseHeading);
      const stylePos = withSecretSystem.indexOf(SOLO_SECRET_SUITE.StyleNotesHeading);
      assert.equal(secretPos > premisePos, true);
      assert.equal(stylePos > secretPos, true);
      assert.equal(withSecretSystem.includes(SOLO_SECRET_SUITE.SecretPremise), true);

      for (const [blankIndex, blankSecret] of SOLO_SECRET_SUITE.BlankValues.entries()) {
        await Director.planTurn(buildSoloPlanTurnOptions({
          campaign: { ...soloWorld.campaign, secretPremise: blankSecret },
          player: soloWorld.player,
          client,
        }));
        const blankSystem = calls[SOLO_SECRET_SUITE.OneCount + blankIndex].payload.messages[SOLO_SECRET_SUITE.FirstIndex].content;
        assert.equal(blankSystem.includes(Director.Settings.SecretPremiseHeading), false);
      }

      const narratorWithSecret = Narrator.buildMessages({
        campaign: { ...soloWorld.campaign, secretPremise: SOLO_SECRET_SUITE.SecretPremise },
        campaignType: CampaignType.Solo,
        playerName: soloWorld.player.name,
        playerSummary: Director.formatPlayerSummary(soloWorld.player),
        thisTurn: Fixture.PlayerActionMiss,
      })[SOLO_SECRET_SUITE.FirstIndex].content;
      const campaignClosePos = narratorWithSecret.indexOf(`</${Narrator.Settings.Tag.Campaign}>`);
      const secretOpenPos = narratorWithSecret.indexOf(`<${Narrator.Settings.Tag.SecretPremise}>`);
      assert.equal(secretOpenPos > campaignClosePos, true);
      assert.equal(
        TagReader.read(narratorWithSecret, Narrator.Settings.Tag.SecretPremise)[SOLO_SECRET_SUITE.FirstIndex].body.trim(),
        SOLO_SECRET_SUITE.SecretPremise,
      );

      const ruleLines = TagReader.read(narratorWithSecret, Narrator.Settings.Tag.Rules)[SOLO_SECRET_SUITE.FirstIndex].body
        .split(Narrator.Settings.LineSeparator)
        .map((line) => line.trim())
        .filter((line) => line.length > 0);
      const outputIndex = ruleLines.findIndex((line) => line.startsWith(SOLO_SECRET_SUITE.OutputRulePrefix));
      assert.equal(outputIndex > SOLO_SECRET_SUITE.OneCount, true);
      assert.equal(ruleLines[outputIndex - SOLO_SECRET_SUITE.OneCount], Narrator.Settings.SoloSecretRule);
      assert.equal(ruleLines[outputIndex - SOLO_SECRET_SUITE.TwoCount].startsWith(SOLO_SECRET_SUITE.RightRulePrefix), true);

      for (const blankSecret of SOLO_SECRET_SUITE.BlankValues) {
        const blankNarratorSystem = Narrator.buildMessages({
          campaign: { ...soloWorld.campaign, secretPremise: blankSecret },
          campaignType: CampaignType.Solo,
          playerName: soloWorld.player.name,
          thisTurn: Fixture.PlayerActionMiss,
        })[SOLO_SECRET_SUITE.FirstIndex].content;
        assert.equal(
          TagReader.read(blankNarratorSystem, Narrator.Settings.Tag.SecretPremise).length,
          SOLO_SECRET_SUITE.FirstIndex,
        );
      }
    } finally {
      soloWorld.store.close();
    }
  });
});

describe('Wave 4 Task 3: Solo Narrator prose controls, proseSample, RequestBudget, and stray tag strip', () => {
  const SOLO_PROSE_SUITE = Object.freeze({
    Zero: 0,
    One: 1,
    Two: 2,
    RoleUser: 'user',
    RoleAssistant: 'assistant',
    Rule3Prefix: '3. ',
    CampaignId: 'solo-wave4-camp',
    Premise: 'Rain drums on the copper dome of the bathhouse.',
    PlayerName: 'Rowan',
    ThisTurn: 'I set the lantern on the stone bench and listen.',
    OpeningAssistant: 'Steam curls around the bronze spouts before the door creaks.',
    EarlierUser: 'Earlier step onto the wet tile.',
    EarlierAssistant: 'A clerk glances up from a tall ledger.',
    ProseSamplePadded: '  Copper pipes ticked as steam bled from the valves.\n\nNo clerk looked up twice.  ',
    ProseSampleTrimmed: 'Copper pipes ticked as steam bled from the valves.\n\nNo clerk looked up twice.',
    BlankSamples: Object.freeze(['', '   ', '\n\t']),
    InvalidProseValues: Object.freeze(['short', null, 42, 'toString']),
    TightContextTokens: 600,
    LargeContextTokens: 128000,
    FillerSentence: 'Water trickles over mossy limestone beside the rusted gate.',
    FillerRepeatCount: 30,
    DirectorReply: [
      `<scene changed="${Fixture.SceneChangedNo}">${Fixture.LocationNorthGate} | day 1 | ${Fixture.TimeMorning} | ${SceneType.Public}</scene>`,
      `<situation>${Fixture.SituationBridgeFour}</situation>`,
      Fixture.InputPlayerTag,
      Fixture.EncounterNoTag,
      `<pacing>${Director.Settings.Pacing.NarratorOnly}</pacing>`,
      `<narrator>${Fixture.NarratorDirFour}</narrator>`,
    ].join(Fixture.LineSeparator),
    NarratorStrayReply: '<scene_end>\n  <meta>  \nI <3 you, the clerk muttered, and 3 < 5 held true.\n\n\n</narration>\n<done>',
    NarratorCleanedExpected: 'I <3 you, the clerk muttered, and 3 < 5 held true.',
    BudgetExceededPattern: /Mandatory prompt exceeds context budget/,
  });

  /**
   * @param {string} systemPrompt
   * @returns {ReadonlyArray<string>}
   */
  function readSoloRuleLines(systemPrompt) {
    return TagReader.read(systemPrompt, Narrator.Settings.Tag.Rules)[SOLO_PROSE_SUITE.Zero].body
      .split(Narrator.Settings.LineSeparator)
      .map((line) => line.trim())
      .filter((line) => line.length > SOLO_PROSE_SUITE.Zero);
  }

  it('adapts Solo Narrator.buildMessages across ReplyLength, SecondPerson POV, and Present tense and injects proseSample with strict alternation', () => {
    const suite = SOLO_PROSE_SUITE;
    for (const replyLength of ReplyLength.AllValues) {
      const messages = Narrator.buildMessages({
        campaign: {
          id: suite.CampaignId,
          premise: suite.Premise,
          replyLength,
        },
        campaignType: CampaignType.Solo,
        playerName: suite.PlayerName,
        thisTurn: suite.ThisTurn,
        turnSize: TurnSize.Scene,
      });
      const rules = readSoloRuleLines(messages[suite.Zero].content);
      const rule3 = rules.find((line) => line.startsWith(suite.Rule3Prefix));
      const finalUser = messages[messages.length - suite.One].content;
      assert.equal(rule3.includes(ProseGuidance.soloRuleParagraphTarget(replyLength)), true);
      assert.equal(finalUser.includes(ProseGuidance.soloStageParagraphTarget(replyLength)), true);
    }

    const secondPresent = Narrator.buildMessages({
      campaign: {
        id: suite.CampaignId,
        premise: suite.Premise,
        replyLength: ReplyLength.Standard,
        prosePov: ProsePov.SecondPerson,
        proseTense: ProseTense.Present,
      },
      campaignType: CampaignType.Solo,
      playerName: suite.PlayerName,
      thisTurn: suite.ThisTurn,
    });
    const secondPresentRules = readSoloRuleLines(secondPresent[suite.Zero].content);
    const rule3 = secondPresentRules.find((line) => line.startsWith(suite.Rule3Prefix));
    assert.equal(rule3.includes(ProseGuidance.narratorRuleVoice(ProsePov.SecondPerson, ProseTense.Present)), true);
    assert.equal(rule3.includes(ProseGuidance.soloDialogueExample(ProseTense.Present)), true);
    assert.equal(rule3.includes(Narrator.Settings.SecondPersonAgencySentence.trim()), true);
    assert.equal(
      secondPresent[secondPresent.length - suite.One].content.includes(
        ProseGuidance.narratorStageVoice(ProsePov.SecondPerson, ProseTense.Present),
      ),
      true,
    );

    const historyCases = [
      [],
      [{ role: suite.RoleAssistant, content: suite.OpeningAssistant }],
      [{ role: suite.RoleUser, content: suite.EarlierUser }],
      [
        { role: suite.RoleUser, content: suite.EarlierUser },
        { role: suite.RoleAssistant, content: suite.EarlierAssistant },
      ],
    ];
    for (const historyMessages of historyCases) {
      const messages = Narrator.buildMessages({
        campaign: {
          id: suite.CampaignId,
          premise: suite.Premise,
          proseSample: suite.ProseSamplePadded,
        },
        campaignType: CampaignType.Solo,
        playerName: suite.PlayerName,
        historyMessages,
        thisTurn: suite.ThisTurn,
      });
      NarratorMessageShape.assertAlternates(messages);
      const stageNote = NarratorMessageShape.stageNoteBody(NarratorMessageShape.finalUserContent(messages));
      assert.equal(stageNote.includes(ToneBlock.Settings.StyleAnchorPrecedenceLine), true);
      assert.equal(
        stageNote.includes(ToneBlock.Settings.ProseSampleHeader[ProseDials.Settings.StageNarrator]),
        true,
      );
      assert.equal(stageNote.includes(suite.ProseSampleTrimmed), true);
      assert.equal(
        messages
          .slice(suite.Zero, messages.length - suite.One)
          .some((msg) => msg.content.includes(suite.ProseSampleTrimmed)),
        false,
      );
    }

    for (const blankSample of suite.BlankSamples) {
      const messages = Narrator.buildMessages({
        campaign: {
          id: suite.CampaignId,
          premise: suite.Premise,
          proseSample: blankSample,
        },
        campaignType: CampaignType.Solo,
        playerName: suite.PlayerName,
        thisTurn: suite.ThisTurn,
      });
      NarratorMessageShape.assertAlternates(messages);
      assert.equal(messages.length, suite.Two);
    }

    for (const badValue of suite.InvalidProseValues) {
      assert.throws(
        () => Narrator.buildMessages({
          campaign: { id: suite.CampaignId, premise: suite.Premise, replyLength: badValue },
          campaignType: CampaignType.Solo,
          thisTurn: suite.ThisTurn,
        }),
        RangeError,
      );
    }
  });

  it('wires Solo prose controls through TurnEngine, strips stray tag lines from Solo Narrator output, and budgets proseSample', async () => {
    const suite = SOLO_PROSE_SUITE;
    const soloWorld = createSoloWorld();
    try {
      soloWorld.store.updateCampaign(soloWorld.campaign.id, {
        replyLength: ReplyLength.Novelistic,
        prosePov: ProsePov.SecondPerson,
        proseTense: ProseTense.Present,
        proseSample: suite.ProseSamplePadded,
      });
      const { client, calls } = createScriptedOpenRouterClient([
        { text: suite.DirectorReply },
        { type: Fixture.StreamEntryType, text: suite.NarratorStrayReply },
      ], soloWorld.store);

      const engine = new TurnEngine({
        store: soloWorld.store,
        client,
        scribeService: soloWorld.throwingScribe,
        pedantService: soloWorld.throwingPedant,
        random: RandomSequence.of(Fixture.NoDraws),
        modelCatalog: createCatalogStub({
          [Fixture.ModelDirector]: suite.LargeContextTokens,
          [Fixture.ModelComposer]: suite.LargeContextTokens,
        }),
      });
      const result = await engine.runTurn({
        campaignId: soloWorld.campaign.id,
        text: suite.ThisTurn,
      });

      const narratorMessages = calls[suite.One].payload.messages;
      NarratorMessageShape.assertAlternates(narratorMessages);
      const narratorStage = NarratorMessageShape.stageNoteBody(
        NarratorMessageShape.finalUserContent(narratorMessages),
      );
      assert.equal(
        narratorStage.includes(ToneBlock.Settings.ProseSampleHeader[ProseDials.Settings.StageNarrator]),
        true,
      );
      assert.equal(narratorStage.includes(suite.ProseSampleTrimmed), true);
      assert.equal(
        narratorMessages
          .slice(suite.Zero, narratorMessages.length - suite.One)
          .some((msg) => msg.content.includes(suite.ProseSampleTrimmed)),
        false,
      );
      assert.equal(
        narratorMessages[suite.Zero].content.includes(
          ProseGuidance.soloRuleParagraphTarget(ReplyLength.Novelistic),
        ),
        true,
      );
      assert.equal(result.assistantTurn.beats[suite.Zero].text, suite.NarratorCleanedExpected);

      soloWorld.store.updateCampaign(soloWorld.campaign.id, {
        proseSample: suite.FillerSentence.repeat(suite.FillerRepeatCount),
      });
      const tightClient = createScriptedOpenRouterClient([{ text: suite.DirectorReply }], soloWorld.store);
      const tightEngine = new TurnEngine({
        store: soloWorld.store,
        client: tightClient.client,
        scribeService: soloWorld.throwingScribe,
        pedantService: soloWorld.throwingPedant,
        random: RandomSequence.of(Fixture.NoDraws),
        modelCatalog: createCatalogStub({
          [Fixture.ModelDirector]: suite.LargeContextTokens,
          [Fixture.ModelComposer]: suite.TightContextTokens,
        }),
      });
      await assert.rejects(
        () => tightEngine.runTurn({
          campaignId: soloWorld.campaign.id,
          text: suite.ThisTurn,
        }),
        suite.BudgetExceededPattern,
      );
    } finally {
      soloWorld.store.close();
    }
  });
});

describe('Solo Director physical-presence rules and configurable history window', () => {
  const SOLO_HYGIENE_SUITE = Object.freeze({
    NpcAddPhysicalFragment: '<npc_add> is ONLY for people physically present in or entering the current location—never emit <npc_add> for people communicating remotely',
    NpcReturnPhysicalFragment: '<npc_return handle="..."/> is ONLY for physical presence in the current location—never for phone calls, texts, group chats, or off-screen mentions.',
    NoGuessDepartedFragment: 'NEVER guess or pull unlisted people from <departed_encounters> into an off-screen group, phone call, or group chat',
    RuleSevenSolo: '7. Always emit <pacing>narrator_only</pacing> and a <narrator size="answer|beat|scene"> brief—leave specific gestures, props, and phrasing to the Narrator. NEVER write quoted dialogue ("...") or finished prose inside <narrator>. NEVER emit <direction>, <walkons>, or <offscreen>.',
    PlaceNativeRuleFragment: 'When a scene starts or changes, you may also emit <npc_add> for people who naturally belong to the current place',
    DirectorReply: [
      `<scene changed="${Fixture.SceneChangedNo}">${Fixture.LocationNorthGate} | day 1 | ${Fixture.TimeMorning} | ${SceneType.Public}</scene>`,
      `<situation>${Fixture.SituationBridgeFour}</situation>`,
      Fixture.InputPlayerTag,
      Fixture.EncounterNoTag,
      `<pacing>${Director.Settings.Pacing.NarratorOnly}</pacing>`,
      `<narrator>${Fixture.NarratorDirFour}</narrator>`,
    ].join(Fixture.LineSeparator),
    EnsembleDirectorReply: [
      `<scene changed="${Fixture.SceneChangedNo}">${Fixture.LocationNorthGate} | day 1 | ${Fixture.TimeMorning} | ${SceneType.Public}</scene>`,
      `<situation>${Fixture.SituationBridgeFour}</situation>`,
      Fixture.InputPlayerTag,
      `<present>${Fixture.PlayerSlug}</present>`,
      Fixture.RemoteEmptyTag,
      Fixture.EncounterNoTag,
      `<pacing>${Director.Settings.Pacing.NarratorOnly}</pacing>`,
      `<narrator>${Fixture.NarratorDirEnsemble}</narrator>`,
      `<style>${SceneStyle.None}</style>`,
    ].join(Fixture.LineSeparator),
    SeedCount: 30,
    TurnOneNumber: 1,
    TurnSixNumber: 6,
    TurnSevenNumber: 7,
    TurnTwentyTwoNumber: 22,
    TurnTwentyThreeNumber: 23,
    TurnTwentyFourNumber: 24,
    TurnTwentyFiveNumber: 25,
    TurnTwentySixNumber: 26,
    TurnTwentySevenNumber: 27,
    TurnFourNumber: 4,
    TurnFiveNumber: 5,
    CustomSix: 6,
    CustomFour: 4,
    CustomTwentyEight: 28,
    DefaultSoloTurns: 24,
    SceneOne: 1,
    CallZero: 0,
    CallOne: 1,
    CallTwo: 2,
    CallThree: 3,
    SystemIdx: 0,
    UserIdx: 1,
    OneStart: 1,
    TurnLabelPrefix: 'MarkerTurn_',
    TurnLabelSuffix: '_',
    InvalidTypeValues: Object.freeze(['24', Object.freeze({}), true]),
    InvalidRangeValues: Object.freeze([1, 101, 12.5, Number.NaN, Number.POSITIVE_INFINITY]),
    TwoModulo: 2,
    OneRemainder: 1,
    UserTurnOne: 'Check messages on my phone.',
    UserTurnTwo: 'Walk out into the hallway.',
    LargeContextTokens: 65536,
  });

  /**
   * @param {number} count
   * @param {string} playerId
   * @param {string} playerName
   * @returns {Array<object>}
   */
  function buildTurnList(count, playerId, playerName) {
    const turns = [];
    for (let index = SOLO_HYGIENE_SUITE.OneStart; index <= count; index += SOLO_HYGIENE_SUITE.OneStart) {
      const markerText = `${SOLO_HYGIENE_SUITE.TurnLabelPrefix}${index}${SOLO_HYGIENE_SUITE.TurnLabelSuffix}`;
      const isUser = index % SOLO_HYGIENE_SUITE.TwoModulo === SOLO_HYGIENE_SUITE.OneRemainder;
      turns.push({
        seq: index,
        role: isUser ? TurnRole.User : TurnRole.Assistant,
        mode: TurnMode.Normal,
        rawText: markerText,
        sceneNumber: SOLO_HYGIENE_SUITE.SceneOne,
        witnessIds: [playerId],
        beats: [
          {
            speakerType: isUser ? SpeakerType.Player : SpeakerType.Narrator,
            characterId: isUser ? playerId : null,
            speakerName: isUser ? playerName : Fixture.SpeakerNarrator,
            text: markerText,
            witnessIds: [playerId],
          },
        ],
      });
    }
    return turns;
  }

  /**
   * @param {number} turnNumber
   * @returns {string}
   */
  function markerFor(turnNumber) {
    return `${SOLO_HYGIENE_SUITE.TurnLabelPrefix}${turnNumber}${SOLO_HYGIENE_SUITE.TurnLabelSuffix}`;
  }

  it('includes physical-presence rules for npc_add and npc_return and no-guessing rule in Solo Director system prompt', async () => {
    const suite = SOLO_HYGIENE_SUITE;
    const soloWorld = createSoloWorld();
    try {
      const { client, calls } = createScriptedOpenRouterClient(
        [{ text: suite.DirectorReply }],
        soloWorld.store,
      );
      await Director.planTurn(buildSoloPlanTurnOptions({
        campaign: soloWorld.campaign,
        player: soloWorld.player,
        client,
      }));
      const systemPrompt = calls[suite.CallZero].payload.messages[suite.SystemIdx].content;
      assert.equal(systemPrompt.includes(suite.PlaceNativeRuleFragment), true);
      assert.equal(systemPrompt.includes(suite.NpcAddPhysicalFragment), true);
      assert.equal(systemPrompt.includes(suite.NpcReturnPhysicalFragment), true);
      assert.equal(systemPrompt.includes(suite.NoGuessDepartedFragment), true);
      assert.equal(systemPrompt.includes(suite.RuleSevenSolo), true);
    } finally {
      soloWorld.store.close();
    }
  });

  it('defaults Solo Director history to 24 turns, honors soloHistoryMaxTurns, validates bounds, and keeps Ensemble at 8', async () => {
    const suite = SOLO_HYGIENE_SUITE;
    const soloWorld = createSoloWorld();
    const ensembleWorld = createEnsembleWorld();
    try {
      const soloTurns = buildTurnList(suite.SeedCount, soloWorld.player.id, soloWorld.player.name);
      const ensembleTurns = buildTurnList(suite.SeedCount, ensembleWorld.player.id, ensembleWorld.player.name);
      const { client, calls } = createScriptedOpenRouterClient([
        { text: suite.DirectorReply },
        { text: suite.DirectorReply },
        { text: suite.DirectorReply },
        { text: suite.DirectorReply },
      ], soloWorld.store);
      const { client: ensembleClient, calls: ensembleCalls } = createScriptedOpenRouterClient(
        [{ text: suite.EnsembleDirectorReply }],
        ensembleWorld.store,
      );

      await Director.planTurn(buildSoloPlanTurnOptions(
        { campaign: soloWorld.campaign, player: soloWorld.player, client },
        { recentTurns: soloTurns },
      ));
      const omittedUser = calls[suite.CallZero].payload.messages[suite.UserIdx].content;
      assert.equal(omittedUser.includes(markerFor(suite.TurnSevenNumber)), true);
      assert.equal(omittedUser.includes(markerFor(suite.TurnSixNumber)), false);

      await Director.planTurn(buildSoloPlanTurnOptions(
        { campaign: soloWorld.campaign, player: soloWorld.player, client },
        { recentTurns: soloTurns, soloHistoryMaxTurns: null },
      ));
      const nullUser = calls[suite.CallOne].payload.messages[suite.UserIdx].content;
      assert.equal(nullUser.includes(markerFor(suite.TurnSevenNumber)), true);
      assert.equal(nullUser.includes(markerFor(suite.TurnSixNumber)), false);

      await Director.planTurn(buildSoloPlanTurnOptions(
        { campaign: soloWorld.campaign, player: soloWorld.player, client },
        { recentTurns: soloTurns, soloHistoryMaxTurns: suite.CustomSix },
      ));
      const sixUser = calls[suite.CallTwo].payload.messages[suite.UserIdx].content;
      assert.equal(sixUser.includes(markerFor(suite.TurnTwentyFiveNumber)), true);
      assert.equal(sixUser.includes(markerFor(suite.TurnTwentyFourNumber)), false);

      await Director.planTurn(buildSoloPlanTurnOptions(
        { campaign: soloWorld.campaign, player: soloWorld.player, client },
        { recentTurns: soloTurns, soloHistoryMaxTurns: suite.SeedCount },
      ));
      const thirtyUser = calls[suite.CallThree].payload.messages[suite.UserIdx].content;
      assert.equal(thirtyUser.includes(markerFor(suite.TurnOneNumber)), true);

      await Director.planTurn({
        campaign: ensembleWorld.campaign,
        characters: [ensembleWorld.player],
        preState: ensembleWorld.campaign.sceneState,
        recentTurns: ensembleTurns,
        turnInput: suite.UserTurnOne,
        mode: TurnMode.Normal,
        encounterRoll: Fixture.EncounterRollIdle,
        model: Fixture.ModelDirector,
        client: ensembleClient,
        soloHistoryMaxTurns: suite.DefaultSoloTurns,
      });
      const ensembleUser = ensembleCalls[suite.CallZero].payload.messages[suite.UserIdx].content;
      assert.equal(ensembleUser.includes(markerFor(suite.TurnTwentyThreeNumber)), true);
      assert.equal(ensembleUser.includes(markerFor(suite.TurnTwentyTwoNumber)), false);

      for (const badType of suite.InvalidTypeValues) {
        await assert.rejects(
          () => Director.planTurn(buildSoloPlanTurnOptions(
            { campaign: soloWorld.campaign, player: soloWorld.player, client },
            { soloHistoryMaxTurns: badType },
          )),
          TypeError,
        );
      }
      for (const badRange of suite.InvalidRangeValues) {
        await assert.rejects(
          () => Director.planTurn(buildSoloPlanTurnOptions(
            { campaign: soloWorld.campaign, player: soloWorld.player, client },
            { soloHistoryMaxTurns: badRange },
          )),
          RangeError,
        );
      }
    } finally {
      soloWorld.store.close();
      ensembleWorld.store.close();
    }
  });

  it('forwards settings.soloDirectorHistoryTurns from SqliteStore through TurnEngine to Solo Director', async () => {
    const suite = SOLO_HYGIENE_SUITE;
    const soloWorld = createSoloWorld();
    try {
      soloWorld.store.importTurns(
        soloWorld.campaign.id,
        buildTurnList(suite.SeedCount, soloWorld.player.id, soloWorld.player.name),
      );
      soloWorld.store.updateSettings({ soloDirectorHistoryTurns: suite.CustomFour });
      const { client, calls } = createScriptedOpenRouterClient([
        { text: suite.DirectorReply },
        buildNarrationStream(Fixture.NarrationFour),
        { text: suite.DirectorReply },
        buildNarrationStream(Fixture.NarrationFour),
      ], soloWorld.store);

      const engine = new TurnEngine({
        store: soloWorld.store,
        client,
        scribeService: soloWorld.throwingScribe,
        pedantService: soloWorld.throwingPedant,
        random: RandomSequence.of(Fixture.NoDraws),
        modelCatalog: createCatalogStub({
          [Fixture.ModelDirector]: suite.LargeContextTokens,
          [Fixture.ModelComposer]: suite.LargeContextTokens,
        }),
      });

      await engine.runTurn({
        campaignId: soloWorld.campaign.id,
        text: suite.UserTurnOne,
      });
      const firstDirectorUser = calls[suite.CallZero].payload.messages[suite.UserIdx].content;
      assert.equal(firstDirectorUser.includes(markerFor(suite.TurnTwentySevenNumber)), true);
      assert.equal(firstDirectorUser.includes(markerFor(suite.TurnTwentySixNumber)), false);

      soloWorld.store.updateSettings({ soloDirectorHistoryTurns: suite.CustomTwentyEight });
      await engine.runTurn({
        campaignId: soloWorld.campaign.id,
        text: suite.UserTurnTwo,
      });
      const secondDirectorUser = calls[suite.CallTwo].payload.messages[suite.UserIdx].content;
      assert.equal(secondDirectorUser.includes(markerFor(suite.TurnFiveNumber)), true);
      assert.equal(secondDirectorUser.includes(markerFor(suite.TurnFourNumber)), false);
    } finally {
      soloWorld.store.close();
    }
  });
});

const SOLO_CONTINUE_SUITE = Object.freeze({
  SuiteTitle: 'RP #18 Task 3: Solo Go on... (continueScene + includePlayer) prompts, persistence, regenerate, and delete',
  Zero: 0,
  One: 1,
  Two: 2,
  Three: 3,
  Five: 5,
  EmptyText: '',
  NonEmptyText: 'I step forward.',
  OocNudgeOne: 'Keep the fog creeping in.',
  OocNudgeTwo: 'Let the dock bell toll twice.',
  InvalidBool: 'yes',
  PlayerSpeakingStyle: 'Terse and dry.',
  PlayerSpeakingQuirks: 'Taps the iron railing.',
  NarrationOne: 'Mist curls over the wet pier planks as footsteps pause near the arch.',
  NarrationTwo: 'The watchman lifts his lantern, and Frost gives a short nod before stepping back into the shadows.',
  NarrationRegen: 'The watchman raises his horn, and Frost narrows his eyes toward the darkened channel.',
  WrongLineMarker: 'WRONG: As ',
  PlayerVoiceOpenTag: '<player_voice>',
  IncludeMeRuleMarker: 'Include me opt-in for this turn',
  StrictAgencyMarker: 'Do not speak, act, or decide for ',
  ContinueCueOffMarker: '[Continue scene: the player yielded the floor without acting.',
  ContinueCueOnMarker: '[Continue scene (Include me):',
  LocationTwo: 'South Pier',
  HookText: 'A courier boat approaches without lanterns.',
  HookActiveStatus: 'active',
  HookUnusedStatus: 'unused',
  DirectorContinueOne: [
    '<scene changed="no">North Gate | day 1 | Morning | public</scene>',
    '<duration>short</duration>',
    '<busy>sparse</busy>',
    '<setting>outdoors</setting>',
    '<situation>Fog rolls across the gate.</situation>',
    '<input>narrator</input>',
    '<encounter accepted="no"></encounter>',
    '<pacing>narrator_only</pacing>',
    '<narrator>Mist thickens around the gatehouse.</narrator>',
    '<style>none</style>',
  ].join('\n'),
  DirectorContinueTwo: [
    '<scene changed="yes">South Pier | day 1 | Morning | public</scene>',
    '<duration>medium</duration>',
    '<busy>busy</busy>',
    '<setting>outdoors</setting>',
    '<situation>Lanterns blink along South Pier.</situation>',
    '<input>narrator</input>',
    '<encounter accepted="no"></encounter>',
    '<pacing>narrator_only</pacing>',
    '<narrator>The watchman hails the pier and waits for a reaction.</narrator>',
    '<style>tension</style>',
    '<npc_add handle="watchman" name="Garr" species="Human" gender="Male" age="Adult" role="Watchman" demeanor="Alert" status="Waiting">Dark waxed cloak.</npc_add>',
    '<hook_start id="H1"/>',
  ].join('\n'),
});

describe(SOLO_CONTINUE_SUITE.SuiteTitle, () => {
  it('validates continueScene and includePlayer constraints strictly before running', async () => {
    const suite = SOLO_CONTINUE_SUITE;
    const soloWorld = createSoloWorld();
    try {
      const { client } = createScriptedOpenRouterClient([], soloWorld.store);
      const engine = new TurnEngine({
        store: soloWorld.store,
        client,
        scribeService: soloWorld.throwingScribe,
        pedantService: soloWorld.throwingPedant,
        modelCatalog: createCatalogStub(),
      });

      await assert.rejects(
        () => engine.runTurn({ campaignId: soloWorld.campaign.id, text: suite.EmptyText, continueScene: suite.InvalidBool }),
        TypeError,
      );
      await assert.rejects(
        () => engine.runTurn({ campaignId: soloWorld.campaign.id, text: suite.EmptyText, includePlayer: suite.InvalidBool }),
        TypeError,
      );
      await assert.rejects(
        () => engine.runTurn({ campaignId: soloWorld.campaign.id, text: suite.NonEmptyText, includePlayer: true }),
        RangeError,
      );
      await assert.rejects(
        () => engine.runTurn({ campaignId: soloWorld.campaign.id, text: suite.NonEmptyText, continueScene: true }),
        RangeError,
      );
      await assert.rejects(
        () => engine.runTurn({
          campaignId: soloWorld.campaign.id,
          text: suite.EmptyText,
          mode: TurnMode.Encounter,
          continueScene: true,
        }),
        RangeError,
      );
    } finally {
      soloWorld.store.close();
    }
  });

  it('enforces strict vs includePlayer Solo prompts, survives two consecutive Go on... turns, regenerates with rollback, and deletes cleanly', async () => {
    const suite = SOLO_CONTINUE_SUITE;
    const soloWorld = createSoloWorld({ publicOdds: suite.Zero, privateOdds: suite.Zero });
    try {
      soloWorld.store.updateCharacter(soloWorld.campaign.id, soloWorld.player.id, {
        card: {
          ...soloWorld.player.card,
          speakingStyle: suite.PlayerSpeakingStyle,
          speakingQuirks: suite.PlayerSpeakingQuirks,
        },
      });
      const seededHook = soloWorld.store.createCampaignHook(soloWorld.campaign.id, {
        text: suite.HookText,
      });

      const { client, calls } = createScriptedOpenRouterClient([
        { text: suite.DirectorContinueOne },
        buildNarrationStream(suite.NarrationOne),
        { text: suite.DirectorContinueTwo },
        buildNarrationStream(suite.NarrationTwo),
        { text: suite.DirectorContinueOne },
        buildNarrationStream(suite.NarrationRegen),
      ], soloWorld.store);

      const engine = new TurnEngine({
        store: soloWorld.store,
        client,
        scribeService: soloWorld.throwingScribe,
        pedantService: soloWorld.throwingPedant,
        modelCatalog: createCatalogStub(),
      });

      const firstTurn = await engine.runTurn({
        campaignId: soloWorld.campaign.id,
        text: suite.EmptyText,
        continueScene: true,
        includePlayer: false,
        oocNudge: suite.OocNudgeOne,
      });

      assert.equal(firstTurn.userTurn, null);
      assert.equal(firstTurn.assistantTurn.mode, TurnMode.Normal);
      assert.notEqual(firstTurn.assistantTurn.sceneStateBefore, null);
      assert.equal(firstTurn.assistantTurn.oocNudge, suite.OocNudgeOne);
      assert.equal(firstTurn.assistantTurn.directorPlan.continueScene, true);
      assert.equal(firstTurn.assistantTurn.directorPlan.includePlayer, false);

      const firstDirSys = calls[suite.Zero].payload.messages[suite.Zero].content;
      const firstDirUser = calls[suite.Zero].payload.messages[suite.One].content;
      const firstNarSys = calls[suite.One].payload.messages[suite.Zero].content;
      const firstNarUser = NarratorMessageShape.finalUserContent(calls[suite.One].payload.messages);
      assert.equal(firstDirSys.includes(suite.IncludeMeRuleMarker), false);
      assert.ok(firstDirUser.includes(suite.ContinueCueOffMarker));
      assert.ok(firstNarSys.includes(suite.WrongLineMarker));
      assert.equal(firstNarSys.includes(suite.PlayerVoiceOpenTag), false);
      assert.ok(firstNarUser.includes(suite.StrictAgencyMarker));

      const secondTurn = await engine.runTurn({
        campaignId: soloWorld.campaign.id,
        text: suite.EmptyText,
        continueScene: true,
        includePlayer: true,
        oocNudge: suite.OocNudgeTwo,
      });

      assert.equal(secondTurn.userTurn, null);
      assert.equal(secondTurn.assistantTurn.mode, TurnMode.Normal);
      assert.equal(secondTurn.assistantTurn.directorPlan.continueScene, true);
      assert.equal(secondTurn.assistantTurn.directorPlan.includePlayer, true);
      assert.equal(secondTurn.assistantTurn.oocNudge, suite.OocNudgeTwo);
      assert.equal(secondTurn.sceneState.location, suite.LocationTwo);
      assert.equal(soloWorld.store.listAllEncounterNpcs(soloWorld.campaign.id).length, suite.One);
      assert.equal(
        soloWorld.store.listCampaignHooks(soloWorld.campaign.id).find((hook) => hook.id === seededHook.id).status,
        suite.HookActiveStatus,
      );

      const secondDirSys = calls[suite.Two].payload.messages[suite.Zero].content;
      const secondDirUser = calls[suite.Two].payload.messages[suite.One].content;
      const secondNarSys = calls[suite.Three].payload.messages[suite.Zero].content;
      assert.ok(secondDirSys.includes(suite.IncludeMeRuleMarker));
      assert.ok(secondDirUser.includes(suite.ContinueCueOnMarker));
      assert.equal(secondNarSys.includes(suite.WrongLineMarker), false);
      assert.ok(secondNarSys.includes(suite.IncludeMeRuleMarker));
      assert.ok(secondNarSys.includes(suite.PlayerVoiceOpenTag));
      assert.ok(secondNarSys.includes(suite.PlayerSpeakingQuirks));

      const regenerated = await engine.regenerateLastTurn({ campaignId: soloWorld.campaign.id });
      assert.equal(regenerated.userTurn, null);
      assert.equal(regenerated.assistantTurn.mode, TurnMode.Normal);
      assert.equal(regenerated.assistantTurn.directorPlan.continueScene, true);
      assert.equal(regenerated.assistantTurn.directorPlan.includePlayer, true);
      assert.equal(regenerated.assistantTurn.oocNudge, suite.OocNudgeTwo);
      assert.equal(regenerated.sceneState.location, Fixture.LocationNorthGate);
      assert.equal(soloWorld.store.listAllEncounterNpcs(soloWorld.campaign.id).length, suite.Zero);
      assert.equal(
        soloWorld.store.listCampaignHooks(soloWorld.campaign.id).find((hook) => hook.id === seededHook.id).status,
        suite.HookUnusedStatus,
      );
      const regenNarSys = calls[suite.Five].payload.messages[suite.Zero].content;
      assert.ok(regenNarSys.includes(suite.PlayerVoiceOpenTag));

      const deletedSecond = soloWorld.store.deleteLastTurnPair(soloWorld.campaign.id);
      assert.equal(deletedSecond.deletedUserTurnId, null);
      assert.equal(deletedSecond.deletedAssistantTurnId, regenerated.assistantTurn.id);
      assert.equal(soloWorld.store.listTurns(soloWorld.campaign.id).total, suite.One);

      const deletedFirst = soloWorld.store.deleteLastTurnPair(soloWorld.campaign.id);
      assert.equal(deletedFirst.deletedUserTurnId, null);
      assert.equal(deletedFirst.deletedAssistantTurnId, firstTurn.assistantTurn.id);
      assert.equal(soloWorld.store.listTurns(soloWorld.campaign.id).total, suite.Zero);
    } finally {
      soloWorld.store.close();
    }
  });
});

describe('Task 2: Unified Encounter NPC remote presence (Roster state machine, Solo Director/Narrator/TurnEngine)', () => {
  const SOLO_REMOTE_SUITE = Object.freeze({
    HandleCaller: 'dispatcher-sera',
    NameCaller: 'Sera',
    SpeciesHuman: 'Human',
    AppearanceCaller: 'Headset over clipped dark hair.',
    RoleDispatcher: 'Relay dispatcher',
    StatusOnLine: 'Crackling over radio',
    MannerCaller: 'Clips every sentence to two beats',
    WantsCaller: 'Confirm the convoy checkpoint code',
    LimitCaller: 'Never broadcasts route maps in clear',
    HandleInRoom: 'guard-tovin',
    NameInRoom: 'Tovin',
    AppearanceInRoom: 'Battered steel cuirass.',
    RoleGuard: 'Gate guard',
    DemeanorAlert: 'Alert',
    StatusAtDoor: 'Leaning by the gate',
    MannerGuard: 'Checks latches twice',
    WantsGuard: 'Keep strangers outside',
    LimitGuard: 'Never leaves the post unguarded',
    HandleDeparted: 'courier-orin',
    NameDeparted: 'Orin',
    AppearanceDeparted: 'Waxed oilskin satchel.',
    RoleCourier: 'Courier',
    DemeanorCautious: 'Cautious',
    StatusCalling: 'Calling from the dock',
    MannerCourier: 'Speaks in hushed bursts',
    WantsCourier: 'Deliver the cipher tonight',
    LimitCourier: 'Never names his employer',
    AlteredManner: 'Shouts across the crowded quay',
    AlteredWants: 'Abandon the cipher completely',
    StatusUpdated: 'Holding on channel three',
    StatusReturned: 'Stepped through the doorway',
    TimeMorning: 'Morning',
    SituationRemote: 'Sera checks in over the desk radio.',
    NarratorDirectiveRemote: 'Sera presses for the checkpoint code over static.',
    NarrationRemote: 'Static snapped on the desk radio before Sera spoke through the speaker.',
    NarratorDirectiveFollowup: 'Sera answers Frost over the handset.',
    NarrationFollowup: 'Sera tapped the handset twice from the relay room.',
    PlayerCallText: 'I switch on the desk radio.',
    PlayerReplyRemoteText: '@Sera: Holding at North Gate.',
    PlayerUnrelatedText: 'I look out the rain-streaked window.',
    GlossaryTerm: 'Checkpoint Code',
    GlossaryDef: 'Three tapped clicks followed by a river name.',
    NowIso: '2026-12-12T10:00:00.000Z',
    LaterIso: '2026-12-12T10:05:00.000Z',
    SceneOne: 1,
    SceneTwo: 2,
    TurnOne: 1,
    TurnTwo: 2,
    TurnThree: 3,
    Zero: 0,
    One: 1,
    Two: 2,
    Three: 3,
    SceneRosterOpenTag: '<scene_roster>',
    RemoteHeading: 'Remote:',
    DepartedOpenTag: '<departed_encounters>',
    RemoteStagePrefix: 'Encounter NPCs on remote contact: ',
    ArrivedStagePrefix: 'Encounter NPCs arriving: ',
    InvalidNpcAddTag: '<npc_add handle="bad-flag" name="Vex" presence="departed" species="Human">Tall coat.</npc_add>',
    ValidNpcAddRemoteTag: '<npc_add handle="dispatcher-sera" name="Sera" presence="remote" species="Human" gender="Female" age="30s" role="Relay dispatcher" demeanor="Brisk" status="Crackling over radio" manner="Clips every sentence to two beats" wants="Confirm the convoy checkpoint code" limit="Never broadcasts route maps in clear">Headset over clipped dark hair.</npc_add>',
    SelfClosingNpcRemoteTag: '<npc_remote handle="courier-orin" status="Calling from the dock"/>',
    PairedNpcRemoteTag: '<npc_remote name="Tovin" demeanor="Alert">Stepped out with a handset</npc_remote>',
    EmptyNpcRemoteTag: '<npc_remote/>',
    PairedStatusTovin: 'Stepped out with a handset',
    BadFlagHandle: 'bad-flag',
    IdInRoom: 'npc-in-room',
    IdDeparted: 'npc-departed',
    EmptyText: '',
  });

  it('parses npc_add presence="remote", defaults invalid presence to active, and parses self-closing and paired npc_remote tags', async () => {
    const suite = SOLO_REMOTE_SUITE;
    const soloWorld = createSoloWorld();
    try {
      const directorReply = [
        `<scene changed="${Fixture.SceneChangedNo}">${Fixture.LocationNorthGate} | day 1 | ${suite.TimeMorning} | ${SceneType.Public}</scene>`,
        `<situation>${suite.SituationRemote}</situation>`,
        Fixture.InputPlayerTag,
        Fixture.EncounterNoTag,
        `<pacing>${Director.Settings.Pacing.NarratorOnly}</pacing>`,
        `<narrator>${suite.NarratorDirectiveRemote}</narrator>`,
        suite.ValidNpcAddRemoteTag,
        suite.InvalidNpcAddTag,
        suite.SelfClosingNpcRemoteTag,
        suite.PairedNpcRemoteTag,
        suite.EmptyNpcRemoteTag,
      ].join(Fixture.LineSeparator);
      const { client } = createScriptedOpenRouterClient([{ text: directorReply }], soloWorld.store);
      const result = await Director.planTurn(buildSoloPlanTurnOptions({
        campaign: soloWorld.campaign,
        player: soloWorld.player,
        client,
      }));
      assert.equal(result.plan.npcAdds.length, suite.Two);
      assert.equal(result.plan.npcAdds[suite.Zero].handle, suite.HandleCaller);
      assert.equal(result.plan.npcAdds[suite.Zero].presence, EncounterNpcPresence.Remote);
      assert.equal(result.plan.npcAdds[suite.One].handle, suite.BadFlagHandle);
      assert.equal(result.plan.npcAdds[suite.One].presence, EncounterNpcPresence.Active);

      assert.equal(result.plan.npcRemotes.length, suite.Two);
      assert.equal(result.plan.npcRemotes[suite.Zero].handle, suite.HandleDeparted);
      assert.equal(result.plan.npcRemotes[suite.Zero].status, suite.StatusCalling);
      assert.equal(result.plan.npcRemotes[suite.One].name, suite.NameInRoom);
      assert.equal(result.plan.npcRemotes[suite.One].status, suite.PairedStatusTovin);
    } finally {
      soloWorld.store.close();
    }
  });

  it('runs EncounterNpcRoster.applyPlan across remote creation, transitions, sceneChanged stay preservation, Part H gate, and same-turn remote+leave cancellation', () => {
    const suite = SOLO_REMOTE_SUITE;
    const preInRoom = {
      id: suite.IdInRoom,
      handle: suite.HandleInRoom,
      name: suite.NameInRoom,
      species: suite.SpeciesHuman,
      gender: suite.EmptyText,
      age: suite.EmptyText,
      appearance: suite.AppearanceInRoom,
      role: suite.RoleGuard,
      demeanor: suite.DemeanorAlert,
      status: suite.StatusAtDoor,
      manner: suite.MannerGuard,
      wants: suite.WantsGuard,
      limit: suite.LimitGuard,
      presence: EncounterNpcPresence.Active,
      active: true,
      introducedScene: suite.SceneOne,
      introducedTurnSeq: suite.TurnOne,
      leftTurnSeq: null,
      createdAt: suite.NowIso,
      updatedAt: suite.NowIso,
    };
    const preDeparted = {
      id: suite.IdDeparted,
      handle: suite.HandleDeparted,
      name: suite.NameDeparted,
      species: suite.SpeciesHuman,
      gender: suite.EmptyText,
      age: suite.EmptyText,
      appearance: suite.AppearanceDeparted,
      role: suite.RoleCourier,
      demeanor: suite.DemeanorCautious,
      status: suite.EmptyText,
      manner: suite.MannerCourier,
      wants: suite.WantsCourier,
      limit: suite.LimitCourier,
      presence: EncounterNpcPresence.Departed,
      active: false,
      introducedScene: suite.SceneOne,
      introducedTurnSeq: suite.TurnOne,
      leftTurnSeq: suite.TurnOne,
      createdAt: suite.NowIso,
      updatedAt: suite.NowIso,
    };

    const stepOne = EncounterNpcRoster.applyPlan({
      preNpcs: [preInRoom, preDeparted],
      plan: {
        sceneChanged: false,
        npcRemotes: [
          {
            handle: suite.HandleDeparted,
            status: suite.StatusCalling,
            manner: suite.AlteredManner,
            wants: suite.AlteredWants,
          },
          { handle: suite.HandleInRoom, status: suite.StatusUpdated },
        ],
        npcAdds: [
          {
            handle: suite.HandleCaller,
            name: suite.NameCaller,
            presence: EncounterNpcPresence.Remote,
            species: suite.SpeciesHuman,
            appearance: suite.AppearanceCaller,
            role: suite.RoleDispatcher,
            status: suite.StatusOnLine,
            manner: suite.MannerCaller,
            wants: suite.WantsCaller,
            limit: suite.LimitCaller,
          },
        ],
      },
      sceneNumber: suite.SceneOne,
      turnSeq: suite.TurnTwo,
      playerText: suite.PlayerUnrelatedText,
      nowIso: suite.LaterIso,
    });

    assert.equal(stepOne.arrivedNpcs.length, suite.Zero);
    assert.equal(stepOne.remoteConnectedNpcs.length, suite.Three);
    assert.equal(stepOne.rejectedChanges.length, suite.One);
    assert.equal(stepOne.rejectedChanges[suite.Zero].handle, suite.HandleDeparted);
    const byHandleOne = new Map(stepOne.nextNpcs.map((npc) => [npc.handle, npc]));
    assert.equal(byHandleOne.get(suite.HandleDeparted).presence, EncounterNpcPresence.Remote);
    assert.equal(byHandleOne.get(suite.HandleDeparted).active, false);
    assert.equal(byHandleOne.get(suite.HandleDeparted).leftTurnSeq, null);
    assert.equal(byHandleOne.get(suite.HandleDeparted).manner, suite.MannerCourier);
    assert.equal(byHandleOne.get(suite.HandleDeparted).wants, suite.AlteredWants);
    assert.equal(byHandleOne.get(suite.HandleInRoom).presence, EncounterNpcPresence.Remote);
    assert.equal(byHandleOne.get(suite.HandleCaller).presence, EncounterNpcPresence.Remote);
    assert.equal(byHandleOne.get(suite.HandleCaller).active, false);

    const stepTwo = EncounterNpcRoster.applyPlan({
      preNpcs: stepOne.nextNpcs,
      plan: {
        sceneChanged: true,
        npcLeaves: [{ handle: suite.HandleDeparted }],
        npcReturns: [{ handle: suite.HandleInRoom, status: suite.StatusReturned }],
      },
      sceneNumber: suite.SceneTwo,
      turnSeq: suite.TurnThree,
      nowIso: suite.LaterIso,
    });
    const byHandleTwo = new Map(stepTwo.nextNpcs.map((npc) => [npc.handle, npc]));
    assert.equal(byHandleTwo.get(suite.HandleCaller).presence, EncounterNpcPresence.Remote);
    assert.equal(byHandleTwo.get(suite.HandleCaller).active, false);
    assert.equal(byHandleTwo.get(suite.HandleDeparted).presence, EncounterNpcPresence.Departed);
    assert.equal(byHandleTwo.get(suite.HandleDeparted).leftTurnSeq, suite.TurnThree);
    assert.equal(byHandleTwo.get(suite.HandleInRoom).presence, EncounterNpcPresence.Active);
    assert.equal(byHandleTwo.get(suite.HandleInRoom).active, true);
    assert.equal(stepTwo.arrivedNpcs.length, suite.One);
    assert.equal(stepTwo.arrivedNpcs[suite.Zero].handle, suite.HandleInRoom);

    const sameTurnCancel = EncounterNpcRoster.applyPlan({
      preNpcs: stepTwo.nextNpcs,
      plan: {
        sceneChanged: false,
        npcRemotes: [{ handle: suite.HandleDeparted, status: suite.StatusCalling }],
        npcLeaves: [{ handle: suite.HandleDeparted }],
        npcAdds: [{ handle: suite.HandleCaller, name: suite.NameCaller, status: suite.StatusReturned }],
      },
      sceneNumber: suite.SceneTwo,
      turnSeq: suite.TurnThree,
      nowIso: suite.LaterIso,
    });
    assert.equal(sameTurnCancel.remoteConnectedNpcs.length, suite.Zero);
    assert.equal(sameTurnCancel.leftNpcs.length, suite.One);
    assert.equal(sameTurnCancel.leftNpcs[suite.Zero].handle, suite.HandleDeparted);
    const byHandleThree = new Map(sameTurnCancel.nextNpcs.map((npc) => [npc.handle, npc]));
    assert.equal(byHandleThree.get(suite.HandleCaller).presence, EncounterNpcPresence.Active);
    assert.equal(byHandleThree.get(suite.HandleCaller).appearance, suite.AppearanceCaller);
    assert.equal(sameTurnCancel.arrivedNpcs.length, suite.One);
    assert.equal(sameTurnCancel.arrivedNpcs[suite.Zero].handle, suite.HandleCaller);
  });

  it('wires remote_encounters across Solo Director, Narrator, glossary haystack, stage notes, and @RemoteNpc resolution', async () => {
    const suite = SOLO_REMOTE_SUITE;
    const soloWorld = createSoloWorld();
    try {
      soloWorld.store.createGlossaryEntry(soloWorld.campaign.id, {
        term: suite.GlossaryTerm,
        definition: suite.GlossaryDef,
        alwaysActive: false,
      });

      const turnOneDirector = [
        `<scene changed="${Fixture.SceneChangedNo}">${Fixture.LocationNorthGate} | day 1 | ${suite.TimeMorning} | ${SceneType.Public}</scene>`,
        `<situation>${suite.SituationRemote}</situation>`,
        Fixture.InputPlayerTag,
        Fixture.EncounterNoTag,
        `<pacing>${Director.Settings.Pacing.NarratorOnly}</pacing>`,
        `<narrator>${suite.NarratorDirectiveRemote}</narrator>`,
        suite.ValidNpcAddRemoteTag,
      ].join(Fixture.LineSeparator);
      const turnTwoDirector = [
        `<scene changed="${Fixture.SceneChangedNo}">${Fixture.LocationNorthGate} | day 1 | ${suite.TimeMorning} | ${SceneType.Public}</scene>`,
        `<situation>${suite.SituationRemote}</situation>`,
        Fixture.InputPlayerTag,
        Fixture.EncounterNoTag,
        `<pacing>${Director.Settings.Pacing.NarratorOnly}</pacing>`,
        `<narrator>${suite.NarratorDirectiveFollowup}</narrator>`,
      ].join(Fixture.LineSeparator);

      const { client, calls } = createScriptedOpenRouterClient([
        { text: turnOneDirector },
        buildNarrationStream(suite.NarrationRemote),
        { text: turnTwoDirector },
        buildNarrationStream(suite.NarrationFollowup),
      ], soloWorld.store);

      const engine = new TurnEngine({
        store: soloWorld.store,
        client,
        scribeService: new ScribeService({ store: soloWorld.store, client }),
        modelCatalog: createCatalogStub(),
      });

      const firstResult = await engine.runTurn({
        campaignId: soloWorld.campaign.id,
        text: suite.PlayerCallText,
      });
      assert.equal(firstResult.encounterNpcs.length, suite.One);
      assert.equal(firstResult.encounterNpcs[suite.Zero].presence, EncounterNpcPresence.Remote);
      assert.equal(firstResult.encounterNpcs[suite.Zero].active, false);

      const turnOneNarratorSystem = calls[suite.One].payload.messages[suite.Zero].content;
      const turnOneNarratorUser = calls[suite.One].payload.messages[calls[suite.One].payload.messages.length - suite.One].content;
      const narratorRemoteBlocks = TagReader.read(turnOneNarratorSystem, Narrator.Settings.Tag.RemoteEncounters);
      const narratorActiveBlocks = TagReader.read(turnOneNarratorSystem, Narrator.Settings.Tag.ActiveEncounters);
      assert.equal(narratorRemoteBlocks.length, suite.One);
      assert.equal(narratorActiveBlocks.length, suite.Zero);
      assert.equal(narratorRemoteBlocks[suite.Zero].body.includes(suite.WantsCaller), true);
      assert.equal(narratorRemoteBlocks[suite.Zero].body.includes(suite.LimitCaller), true);
      assert.equal(turnOneNarratorSystem.includes(Narrator.Settings.RemoteEncountersRule), true);
      assert.equal(turnOneNarratorSystem.includes(suite.GlossaryDef), true);
      assert.equal(turnOneNarratorUser.includes(suite.RemoteStagePrefix), true);
      assert.equal(turnOneNarratorUser.includes(suite.ArrivedStagePrefix), false);

      const secondResult = await engine.runTurn({
        campaignId: soloWorld.campaign.id,
        text: suite.PlayerReplyRemoteText,
      });
      assert.equal(secondResult.userTurn.beats[suite.Zero].speakerName, suite.NameCaller);
      assert.equal(secondResult.userTurn.beats[suite.Zero].speakerType, SpeakerType.Character);

      const turnTwoDirectorUser = calls[suite.Two].payload.messages[suite.One].content;
      assert.equal(turnTwoDirectorUser.includes(suite.SceneRosterOpenTag), true);
      assert.equal(turnTwoDirectorUser.includes(suite.RemoteHeading), true);
      assert.equal(turnTwoDirectorUser.includes(suite.HandleCaller), true);
      assert.equal(turnTwoDirectorUser.includes(suite.DepartedOpenTag), false);
      assert.equal(turnTwoDirectorUser.includes(suite.GlossaryDef), true);
    } finally {
      soloWorld.store.close();
    }
  });
});

const SOLO_REFUSAL_TASK3_SUITE = Object.freeze({
  SuiteName: 'Task 3: Solo Narrator refusal routing, fallback budget, ContentRefusalError, and ceiling clamp',
  Zero: 0,
  One: 1,
  Two: 2,
  Three: 3,
  Four: 4,
  EmptyText: '',
  ApiKey: 'sk-test-solo-task3',
  StatusOk: 200,
  ContentTypeHeader: 'content-type',
  JsonContentType: 'application/json',
  SseContentType: 'text/event-stream',
  FinishStop: 'stop',
  FinishContentFilter: 'content_filter',
  StreamType: 'stream',
  SseDoneFrame: 'data: [DONE]\n\n',
  ChunkSize: 18,
  PrimaryDirectorModel: 'openai/gpt-4.1-mini',
  PrimaryComposerModel: 'openai/gpt-4.1-mini',
  ProseFallbackModel: 'mistralai/mistral-solo-fallback',
  FallbackSampling: Object.freeze({
    temperature: 0.65,
    minP: 0.05,
    frequencyPenalty: 0.1,
    presencePenalty: 0.1,
    reasoning: ReasoningEffort.None,
  }),
  LargeContext: 128000,
  SmallFallbackContext: 6200,
  InlineRefusal: "I'm sorry, I cannot fulfill this sexually explicit request.",
  PreFilterProse:
    'Lantern smoke curls beneath the low timber beams of the quiet harbor tavern as rain lashes the narrow shutters and footsteps echo slowly along the empty stairwell outside.',
  CleanRetryProse: 'The innkeeper slides a warm mug across the oak bar and nods toward the hearth.',
  CleanFallbackProse: 'A cold draft slips under the doorframe while the fire crackles low in the grate.',
  PlayerPrompt: 'I lean against the bar and wait for the storm to pass.',
  HistoryPrefix: 'Solo prior turn ',
  HistoryFiller: 'Heavy rain drums over the dockyard roofs while merchant bells ring through the harbor fog. ',
  HistoryRepeatCount: 70,
  HistoryTurnCount: 6,
  DirectorPlanExplicit: [
    '<scene changed="no">North Gate | day 1 | Morning | public</scene>',
    '<duration>short</duration>',
    '<busy>sparse</busy>',
    '<setting>indoors</setting>',
    '<situation>Quiet gatehouse during a storm.</situation>',
    '<input>player</input>',
    '<encounter accepted="no"></encounter>',
    '<pacing>narrator_only</pacing>',
    '<narrator>The innkeeper tends the bar while rain hits the shutters.</narrator>',
    '<style>explicit</style>',
  ].join('\n'),
  DirectorPlanEmotional: [
    '<scene changed="no">North Gate | day 1 | Morning | public</scene>',
    '<duration>short</duration>',
    '<busy>sparse</busy>',
    '<setting>indoors</setting>',
    '<situation>Quiet gatehouse during a storm.</situation>',
    '<input>player</input>',
    '<encounter accepted="no"></encounter>',
    '<pacing>narrator_only</pacing>',
    '<narrator>The innkeeper tends the bar while rain hits the shutters.</narrator>',
    '<style>emotional</style>',
  ].join('\n'),
  NarratorRetryWarning: 'Narrator retried in non-explicit mode.',
  NarratorFallbackWarning: 'Narrator fell back to mistralai/mistral-solo-fallback.',
  MinPromptTokens: 90,
  CompletionTokens: 28,
  CostUsd: 0.0009,
});

describe(SOLO_REFUSAL_TASK3_SUITE.SuiteName, () => {
  const suite = SOLO_REFUSAL_TASK3_SUITE;

  /**
   * @param {ReadonlyArray<object>} handlers
   * @param {{store: SqliteStore, replyLogCalls?: Array<object>}} options
   * @returns {{client: OpenRouterClient, calls: Array<{payload: object}>}}
   * @throws {TypeError | RangeError}
   */
  function createSoloRefusalClient(handlers, { store, replyLogCalls = [] }) {
    const queue = [...handlers];
    const calls = [];
    const encoder = new TextEncoder();
    const replyLog = {
      /**
       * @param {object} entry
       * @returns {void}
       */
      append(entry) {
        replyLogCalls.push(entry);
      },
    };
    const client = new OpenRouterClient({
      apiKeyProvider: () => suite.ApiKey,
      retryOptions: {
        delaysMs: [suite.Zero],
        wait: async () => {},
      },
      onSpend: (spendDto) => store.recordSpend(spendDto),
      replyLog,
      fetchImpl: async (url, init) => {
        const wirePayload = JSON.parse(init.body);
        const payload = Array.isArray(wirePayload.messages)
          ? {
              ...wirePayload,
              messages: wirePayload.messages.map((messageEntry) => ({
                ...messageEntry,
                content: OpenRouterClient.flattenMessageContent(messageEntry.content),
              })),
            }
          : wirePayload;
        const callIndex = calls.length;
        calls.push({ payload, wirePayload });
        const entry = queue.shift();
        if (entry === undefined) {
          throw new Error(`Unexpected Solo OpenRouter call #${callIndex}.`);
        }
        const computedUsage = {
          prompt_tokens: Math.max(
            suite.MinPromptTokens,
            Math.ceil(JSON.stringify(payload.messages).length / RequestBudget.StartingCharsPerToken),
          ),
          completion_tokens: suite.CompletionTokens,
          cost: suite.CostUsd,
        };
        if (entry.type === suite.StreamType) {
          const frames = [];
          const bodyText = entry.text;
          for (let offset = suite.Zero; offset < bodyText.length; offset += suite.ChunkSize) {
            const slice = bodyText.slice(offset, offset + suite.ChunkSize);
            frames.push(`data: ${JSON.stringify({ choices: [{ delta: { content: slice } }] })}\n\n`);
          }
          frames.push(
            `data: ${JSON.stringify({
              choices: [{ delta: {}, finish_reason: entry.finishReason ?? suite.FinishStop }],
              usage: computedUsage,
            })}\n\n`,
          );
          frames.push(suite.SseDoneFrame);
          const stream = new ReadableStream({
            /**
             * @param {ReadableStreamDefaultController} controller
             * @returns {void}
             */
            start(controller) {
              for (const frame of frames) {
                controller.enqueue(encoder.encode(frame));
              }
              controller.close();
            },
          });
          return new Response(stream, {
            status: suite.StatusOk,
            headers: { [suite.ContentTypeHeader]: suite.SseContentType },
          });
        }
        return new Response(
          JSON.stringify({
            choices: [{ message: { content: entry.text }, finish_reason: entry.finishReason ?? suite.FinishStop }],
            usage: computedUsage,
          }),
          { status: suite.StatusOk, headers: { [suite.ContentTypeHeader]: suite.JsonContentType } },
        );
      },
    });
    return { client, calls };
  }

  it('recovers Solo Narrator refusal via non-explicit retry, falls back to re-budgeted proseFallback on double refusal, and clamps ContentCeiling', async () => {
    const soloWorld = createSoloWorld({});
    try {
      const { store, campaign, player } = soloWorld;
      store.updateCampaign(campaign.id, {
        contentCeiling: ContentCeiling.FadeToBlack,
        refusalPolicy: RefusalPolicy.NonExplicitThenFallback,
        models: {
          director: suite.PrimaryDirectorModel,
          composer: suite.PrimaryComposerModel,
          proseFallback: suite.ProseFallbackModel,
        },
        sampling: {
          proseFallback: suite.FallbackSampling,
        },
        sceneState: { ...campaign.sceneState, pinnedStyle: SceneStyle.Explicit },
      });

      const retryLog = [];
      const retryBatch = createSoloRefusalClient([
        { text: suite.DirectorPlanExplicit },
        { type: suite.StreamType, text: suite.InlineRefusal },
        { type: suite.StreamType, text: suite.CleanRetryProse },
      ], { store, replyLogCalls: retryLog });

      const retryEngine = new TurnEngine({
        store,
        client: retryBatch.client,
        scribeService: new ScribeService({ store }),
        modelCatalog: createCatalogStub(),
      });

      const retryEvents = [];
      const turnOne = await retryEngine.runTurn({
        campaignId: campaign.id,
        text: suite.PlayerPrompt,
        emit: (eventPayload) => {
          retryEvents.push(eventPayload);
        },
      });

      assert.equal(turnOne.sceneState.style, SceneStyle.Emotional);
      assert.equal(turnOne.sceneState.pinnedStyle, null);
      assert.equal(turnOne.assistantTurn.beats[suite.Zero].text, suite.CleanRetryProse);
      assert.equal(
        retryBatch.calls[suite.Two].payload.messages[suite.Zero].content.includes(
          ContentGuidance.Settings.ProseNonExplicitRetryLine,
        ),
        true,
      );
      assert.equal(
        AuthorityLine.of(retryBatch.calls[suite.Two].payload.messages[suite.Zero].content, RuleStage.Narrator),
        RuleLines.Settings.AuthorityLine,
      );
      const retryStreamText = retryEvents
        .filter((event) => event.event === TurnEngine.Settings.Event.BeatDelta)
        .map((event) => event.data.delta)
        .join(suite.EmptyText);
      assert.equal(retryStreamText, suite.CleanRetryProse);
      assert.equal(retryEvents.some((event) => event.event === TurnEngine.Settings.Event.BeatReset), false);
      assert.equal(
        retryEvents.some(
          (event) =>
            event.event === TurnEngine.Settings.Event.Warning &&
            event.data.message === suite.NarratorRetryWarning,
        ),
        true,
      );
      assert.equal(retryLog.some((entry) => entry.action === ReplyLogAction.RefusalRetryNonExplicit), true);

      const fillerBody = suite.HistoryFiller.repeat(suite.HistoryRepeatCount);
      for (let turnIndex = suite.One; turnIndex <= suite.HistoryTurnCount; turnIndex += suite.One) {
        store.commitTurnPair({
          campaignId: campaign.id,
          userTurn: {
            mode: TurnMode.Normal,
            rawText: `${suite.HistoryPrefix}${turnIndex}: ${fillerBody}`,
            witnessIds: [player.id],
          },
          userBeat: {
            speakerType: SpeakerType.Player,
            characterId: player.id,
            speakerName: player.name,
            text: `${suite.HistoryPrefix}${turnIndex}: ${fillerBody}`,
          },
          assistantTurn: {
            mode: TurnMode.Normal,
            rawText: `${suite.HistoryPrefix}${turnIndex}: ${fillerBody}`,
            witnessIds: [player.id],
          },
          assistantBeats: [{
            speakerType: SpeakerType.Narrator,
            characterId: null,
            speakerName: SpeakerType.label(SpeakerType.Narrator),
            text: `${suite.HistoryPrefix}${turnIndex}: ${fillerBody}`,
          }],
          nextSceneState: turnOne.sceneState,
        });
      }

      const fallbackLog = [];
      const fallbackBatch = createSoloRefusalClient([
        { text: suite.DirectorPlanEmotional },
        { type: suite.StreamType, text: suite.InlineRefusal },
        { type: suite.StreamType, text: suite.InlineRefusal },
        { type: suite.StreamType, text: suite.CleanFallbackProse },
      ], { store, replyLogCalls: fallbackLog });

      const fallbackEngine = new TurnEngine({
        store,
        client: fallbackBatch.client,
        scribeService: new ScribeService({ store }),
        modelCatalog: {
          /**
           * @param {string} modelId
           * @returns {number | null}
           */
          contextLength(modelId) {
            if (modelId === suite.ProseFallbackModel) {
              return suite.SmallFallbackContext;
            }
            return suite.LargeContext;
          },
        },
      });

      const fallbackEvents = [];
      const turnTwo = await fallbackEngine.runTurn({
        campaignId: campaign.id,
        text: suite.PlayerPrompt,
        emit: (eventPayload) => {
          fallbackEvents.push(eventPayload);
        },
      });

      assert.equal(fallbackBatch.calls.length, suite.Four);
      assert.equal(fallbackBatch.calls[suite.Three].payload.model, suite.ProseFallbackModel);
      assert.equal(fallbackBatch.calls[suite.Three].payload.temperature, suite.FallbackSampling.temperature);
      assert.equal(
        fallbackBatch.calls[suite.Three].payload.messages.length <
          fallbackBatch.calls[suite.One].payload.messages.length,
        true,
      );
      assert.equal(turnTwo.assistantTurn.beats[suite.Zero].text, suite.CleanFallbackProse);
      assert.equal(
        fallbackEvents.some(
          (event) =>
            event.event === TurnEngine.Settings.Event.Warning &&
            event.data.message === suite.NarratorFallbackWarning,
        ),
        true,
      );
      assert.equal(fallbackLog.some((entry) => entry.action === ReplyLogAction.RefusalFallback), true);
    } finally {
      soloWorld.store.close();
    }
  });

  it('throws ContentRefusalError with zero DB writes and emits beat_reset when Solo Narrator exhausts all attempts after mid-stream flush', async () => {
    const soloWorld = createSoloWorld({});
    try {
      const { store, campaign } = soloWorld;
      store.updateCampaign(campaign.id, {
        refusalPolicy: RefusalPolicy.NonExplicitOnly,
      });
      const turnsBefore = store.listTurns(campaign.id).items.length;

      const exhaustBatch = createSoloRefusalClient([
        { text: suite.DirectorPlanEmotional },
        { type: suite.StreamType, text: suite.PreFilterProse, finishReason: suite.FinishContentFilter },
        { type: suite.StreamType, text: suite.PreFilterProse, finishReason: suite.FinishContentFilter },
      ], { store });

      const engine = new TurnEngine({
        store,
        client: exhaustBatch.client,
        scribeService: new ScribeService({ store }),
        modelCatalog: createCatalogStub(),
      });

      const events = [];
      await assert.rejects(
        () => engine.runTurn({
          campaignId: campaign.id,
          text: suite.PlayerPrompt,
          emit: (eventPayload) => {
            events.push(eventPayload);
          },
        }),
        (caughtError) => ContentRefusalError.is(caughtError),
      );

      assert.equal(store.listTurns(campaign.id).items.length, turnsBefore);
      const resetEvents = events.filter((event) => event.event === TurnEngine.Settings.Event.BeatReset);
      assert.equal(resetEvents.length, suite.Two);
      assert.equal(resetEvents[suite.Zero].data.beatIndex, suite.Zero);
      assert.equal(resetEvents[suite.One].data.beatIndex, suite.Zero);
    } finally {
      soloWorld.store.close();
    }
  });
});

describe('Solo Director initiative tiers and dialogue go-signal transition', () => {
  const suite = Object.freeze({
    CampaignTitle: 'Solo Sheep-Run',
    Premise: 'A lone scout rides the Ashvale border with a hired guide.',
    PlayerSlug: 'rowan',
    PlayerName: 'Rowan',
    LocationPostern: 'Ashvale Keep — Postern Gate',
    LocationSheepRun: 'The Sheep-Run Past the Old Lime Kiln',
    DayTwo: 2,
    SceneFive: 5,
    TimeMorning: 'Morning',
    PlayerGoSignal: 'Lead the way.',
    OpenThreadsToken: 'OPEN THREADS',
    TierHeaders: Object.freeze({
      [DirectorInitiative.WaitForPlayer]: 'Director initiative (Wait for player):',
      [DirectorInitiative.Balanced]: 'Director initiative (Balanced):',
      [DirectorInitiative.PullThePlot]: 'Director initiative (Pull the plot):',
    }),
    SoloMarker: 'NPCs',
    EnsembleMarker: 'cast and walk-ons',
    SoloTierMarkers: Object.freeze({
      [DirectorInitiative.WaitForPlayer]: 'play a departure or bridge beat',
      [DirectorInitiative.Balanced]: 'without pausing to ask permission',
      [DirectorInitiative.PullThePlot]: 'Act first unless the player explicitly tells NPCs to wait.',
    }),
    DirectorGoSignalReply: [
      '<scene changed="yes">The Sheep-Run Past the Old Lime Kiln | day 2 | Morning | private</scene>',
      '<duration>medium</duration>',
      '<busy>sparse</busy>',
      '<setting>outdoors</setting>',
      '<situation>Rowan and the guide reach the sheep-run past the old lime kiln.</situation>',
      '<input>player</input>',
      '<encounter accepted="no"></encounter>',
      '<pacing>narrator_only</pacing>',
      '<narrator size="scene">The chalk track carries them out past the lime kiln to the collapsed sheep-run, where fresh boot prints cut across the mud.</narrator>',
      '<style>none</style>',
    ].join('\n'),
    NarratorProse: 'They ride out past the old lime kiln and rein in beside the collapsed sheep-run.',
    ReplyReserve: 3000,
    Zero: 0,
    Two: 2,
  });

  it('emits exact Solo tier lines between DoorwaySceneRule and AntiLoopRule with zero OPEN THREADS across all three tiers', async () => {
    for (const tier of DirectorInitiative.AllValues) {
      const store = createSoloStore();
      try {
        const campaign = store.createCampaign({
          title: suite.CampaignTitle,
          premise: suite.Premise,
          campaignType: CampaignType.Solo,
          directorInitiative: tier,
          encounterPublicOdds: suite.Zero,
          encounterPrivateOdds: suite.Zero,
          timeRollOdds: suite.Zero,
        });
        const player = store.createCharacter(campaign.id, {
          slug: suite.PlayerSlug,
          name: suite.PlayerName,
          isPlayer: true,
        });
        const updatedCampaign = store.updateCampaign(campaign.id, {
          playerCharacterId: player.id,
          sceneState: {
            ...campaign.sceneState,
            sceneNumber: suite.SceneFive,
            day: suite.DayTwo,
            timeLabel: suite.TimeMorning,
            location: suite.LocationPostern,
            sceneType: SceneType.Private,
            presentIds: [player.id],
          },
        });
        const { client, calls } = createScriptedOpenRouterClient([{ text: suite.DirectorGoSignalReply }]);
        await Director.planTurn({
          client,
          campaign: updatedCampaign,
          characters: [player],
          preState: updatedCampaign.sceneState,
          recentTurns: [],
          turnInput: suite.PlayerGoSignal,
          mode: TurnMode.Normal,
          encounterRoll: {
            triggered: false,
            forced: false,
            plausibilityRequired: false,
            targetKind: null,
            stance: null,
            slots: [],
            groupCount: suite.Zero,
            additionalCount: suite.Zero,
          },
          model: Fixture.ModelDirector,
          replyReserve: suite.ReplyReserve,
        });

        const systemPrompt = calls[suite.Zero].payload.messages[suite.Zero].content;
        const expectedTierLine = DirectorInitiativeGuidance.Settings.SoloRules[tier];
        const doorwayIndex = systemPrompt.indexOf(Director.Settings.DoorwaySceneRule);
        const tierIndex = systemPrompt.indexOf(expectedTierLine);
        const antiLoopIndex = systemPrompt.indexOf(Director.Settings.AntiLoopRule);

        assert.equal(doorwayIndex >= suite.Zero, true);
        assert.equal(tierIndex > doorwayIndex, true);
        assert.equal(antiLoopIndex > tierIndex, true);
        assert.equal(systemPrompt.includes(suite.TierHeaders[tier]), true);
        assert.equal(systemPrompt.includes(suite.SoloTierMarkers[tier]), true);
        assert.equal(systemPrompt.includes(suite.SoloMarker), true);
        assert.equal(systemPrompt.includes(suite.EnsembleMarker), false);
        for (const otherTier of DirectorInitiative.AllValues) {
          if (otherTier !== tier) {
            assert.equal(systemPrompt.includes(suite.TierHeaders[otherTier]), false);
          }
        }
        assert.equal(systemPrompt.includes(suite.OpenThreadsToken), false);
      } finally {
        store.close();
      }
    }
  });

  it('accepts a Solo Lead the way same-clock scene transition through SceneGate with zero replans', async () => {
    const store = createSoloStore();
    try {
      const campaign = store.createCampaign({
        title: suite.CampaignTitle,
        premise: suite.Premise,
        campaignType: CampaignType.Solo,
        directorInitiative: DirectorInitiative.Balanced,
        encounterPublicOdds: suite.Zero,
        encounterPrivateOdds: suite.Zero,
        timeRollOdds: suite.Zero,
      });
      const player = store.createCharacter(campaign.id, {
        slug: suite.PlayerSlug,
        name: suite.PlayerName,
        isPlayer: true,
      });
      store.updateCampaign(campaign.id, {
        playerCharacterId: player.id,
        sceneState: {
          ...campaign.sceneState,
          sceneNumber: suite.SceneFive,
          day: suite.DayTwo,
          timeLabel: suite.TimeMorning,
          location: suite.LocationPostern,
          sceneType: SceneType.Private,
          presentIds: [player.id],
        },
      });
      const { client, calls } = createScriptedOpenRouterClient([
        { text: suite.DirectorGoSignalReply },
        buildNarrationStream(suite.NarratorProse),
      ], store);
      const { throwingScribe, throwingPedant } = createForbiddenSoloServices();
      const engine = new TurnEngine({
        store,
        client,
        scribeService: throwingScribe,
        pedantService: throwingPedant,
        modelCatalog: createCatalogStub(),
      });

      const result = await engine.runTurn({
        campaignId: campaign.id,
        text: suite.PlayerGoSignal,
      });
      assert.equal(calls.length, suite.Two);
      assert.equal(result.sceneState.location, suite.LocationSheepRun);
      assert.equal(result.sceneState.timeLabel, suite.TimeMorning);
      assert.equal(result.sceneState.day, suite.DayTwo);
    } finally {
      store.close();
    }
  });
});

describe('Solo ambience pools, multi-turn deck rotation, and ExplicitOpen (Everyday Ecstasy office fixture)', () => {
  const ecstasySuite = Object.freeze({
    CampaignTitle: 'Everyday Ecstasy',
    Premise: 'An open-plan tech tower where casual intimacy flows through glass-walled offices.',
    PlayerSlug: 'frost',
    PlayerName: 'Frost',
    LocationLobby: 'Softward Inc., Ground Lobby',
    LocationOffice: 'Softward Inc., Frost\'s office',
    LocationAnnex: 'Softward Inc., North Annex',
    DayOne: 1,
    SceneOne: 1,
    TimeMorning: 'Morning',
    PlaceOffice: 'Office',
    PlaceGlassOffice: 'Glass Office',
    PlaceSuburb: 'Suburb',
    PhantomOfficePlaceHeader: 'Place type: Office',
    GlassOfficeLines: Object.freeze([
      'Sun reflects off floor-to-ceiling partitions.',
      'Badges tap against glass turnstiles.',
      'Mugs clink along the espresso bar.',
      'Chairs glide across polished concrete.',
      'Quiet laughter carries from a side alcove.',
      'Printers hum softly near the stairwell.',
    ]),
    OfficeLines: Object.freeze([
      'Two analysts lean together beside the glass partition.',
      'An espresso machine hisses near the open break counter.',
      'Rolling chairs shift behind frosted conference doors.',
      'A pair of coworkers slip into an unlocked side room.',
      'Soft laughter drifts past the frosted reception glass.',
      'A copier hums steadily down the glass hallway.',
      'Someone adjusts a collar while stepping out of the stairwell.',
      'Elevator doors chime along the executive corridor.',
      'A courier leaves sealed folders on the front desk.',
    ]),
    SuburbLines: Object.freeze([
      'Sprinklers tick across a wide lawn.',
      'A delivery van idles at the curb.',
      'A jogger passes with earbuds in.',
    ]),
    PlayerOpenOfficeText: 'I step into my glass office and look out across the floor.',
    PlayerStayTurnText: 'I lean against the desk and watch the corridor.',
    PlayerEmptyCue: 'Everyone clears the floor for the fire drill; the glass office stands completely empty.',
    PlayerSparseReturnCue: 'Staff trickle back onto the floor outside my office.',
    SituationOffice: 'Glass walls overlook the active open-plan office floor.',
    NarratorDirectiveOffice: 'Wren leans into Frost beside the desk while the floor moves outside.',
    NarratorProseOffice: 'Wren smiles and closes the gap beside the desk as the floor hums beyond the glass.',
    PlaceTagMarker: '<place>{',
    PlaceOpenTag: '<place>',
    PlaceCloseTag: '</place>',
    EmptyPlaceTag: '<place></place>',
    FactStaffReturnTag: '<fact key="staff">Staff trickle back onto the floor outside the office.</fact>',
    RandomValues: Object.freeze([0.13, 0.71, 0.29, 0.87, 0.43, 0.61, 0.19, 0.53, 0.37]),
    Zero: 0,
    One: 1,
    Two: 2,
    Three: 3,
    Four: 4,
    Five: 5,
    Six: 6,
    Seven: 7,
  });

  /**
   * @param {ReadonlyArray<number>} sequence
   * @returns {() => number}
   */
  const createCyclicRandom = (sequence) => {
    let cursor = ecstasySuite.Zero;
    return () => {
      const value = sequence[cursor % sequence.length];
      cursor += ecstasySuite.One;
      return value;
    };
  };

  /**
   * @param {{ambienceCadence?: string, contentCeiling?: string, location?: string, busyLevel?: string | null, setting?: string | null}} [options]
   * @returns {{store: SqliteStore, campaign: object}}
   * @throws {Error}
   */
  const createEcstasyOfficeWorld = (options = {}) => {
    const {
      ambienceCadence = AmbienceCadence.Steady,
      contentCeiling = ContentCeiling.ExplicitOpen,
      location = ecstasySuite.LocationLobby,
      busyLevel = BusyLevel.Sparse,
      setting = SceneSetting.Indoors,
    } = options;
    const store = createSoloStore();
    const campaign = store.createCampaign({
      title: ecstasySuite.CampaignTitle,
      premise: ecstasySuite.Premise,
      campaignType: CampaignType.Solo,
      contentCeiling,
      ambienceCadence,
      streetLifePools: [
        { label: ecstasySuite.PlaceOffice, setting: SceneSetting.Indoors, lines: ecstasySuite.OfficeLines },
        { label: ecstasySuite.PlaceSuburb, setting: SceneSetting.Outdoors, lines: ecstasySuite.SuburbLines },
      ],
      encounterPublicOdds: ecstasySuite.Zero,
      encounterPrivateOdds: ecstasySuite.Zero,
      timeRollOdds: ecstasySuite.Zero,
    });
    const player = store.createCharacter(campaign.id, {
      slug: ecstasySuite.PlayerSlug,
      name: ecstasySuite.PlayerName,
      isPlayer: true,
    });
    const updated = store.updateCampaign(campaign.id, {
      playerCharacterId: player.id,
      sceneState: {
        ...campaign.sceneState,
        sceneNumber: ecstasySuite.SceneOne,
        day: ecstasySuite.DayOne,
        timeLabel: ecstasySuite.TimeMorning,
        location,
        sceneType: SceneType.Private,
        busyLevel,
        setting,
        presentIds: [player.id],
      },
    });
    return { store, campaign: updated };
  };

  /**
   * @param {{sceneChanged: boolean, location?: string, busy?: string, setting?: string, placeTag?: string, extraTags?: ReadonlyArray<string>, style?: string, size?: string}} options
   * @returns {string}
   */
  const buildEcstasyDirectorXml = ({
    sceneChanged,
    location = ecstasySuite.LocationOffice,
    busy = BusyLevel.Sparse,
    setting = SceneSetting.Indoors,
    placeTag = Fixture.EmptyText,
    extraTags = [],
    style = SceneStyle.Explicit,
    size = TurnSize.Beat,
  }) => {
    return [
      `<scene changed="${sceneChanged ? Fixture.SceneChangedYes : Fixture.SceneChangedNo}">${location} | day 1 | ${ecstasySuite.TimeMorning} | ${SceneType.Private}</scene>`,
      `<duration>${TurnDuration.Short}</duration>`,
      `<busy>${busy}</busy>`,
      `<setting>${setting}</setting>`,
      ...(placeTag.length > ecstasySuite.Zero ? [placeTag] : []),
      ...extraTags,
      `<situation>${ecstasySuite.SituationOffice}</situation>`,
      Fixture.InputPlayerTag,
      Fixture.EncounterNoTag,
      `<pacing>${Director.Settings.Pacing.NarratorOnly}</pacing>`,
      `<narrator size="${size}">${ecstasySuite.NarratorDirectiveOffice}</narrator>`,
      `<style>${style}</style>`,
    ].join(Fixture.LineSeparator);
  };

  it('deals 5 opening strokes on scene open, rotates 2 unseen strokes across reshuffle with zero consecutive repeats, preserves ExplicitOpen, and restores exact deck on deleteLastTurnPair', async () => {
    const { store, campaign } = createEcstasyOfficeWorld();
    try {
      const { client, calls } = createScriptedOpenRouterClient([
        { text: buildEcstasyDirectorXml({ sceneChanged: true, placeTag: `<place>${ecstasySuite.PlaceOffice}</place>`, size: TurnSize.Scene }) },
        buildNarrationStream(ecstasySuite.NarratorProseOffice),
        { text: buildEcstasyDirectorXml({ sceneChanged: false }) },
        buildNarrationStream(ecstasySuite.NarratorProseOffice),
        { text: buildEcstasyDirectorXml({ sceneChanged: false }) },
        buildNarrationStream(ecstasySuite.NarratorProseOffice),
        { text: buildEcstasyDirectorXml({ sceneChanged: false, placeTag: ecstasySuite.EmptyPlaceTag }) },
        buildNarrationStream(ecstasySuite.NarratorProseOffice),
        { text: buildEcstasyDirectorXml({ sceneChanged: false }) },
        buildNarrationStream(ecstasySuite.NarratorProseOffice),
        { text: buildEcstasyDirectorXml({ sceneChanged: false }) },
        buildNarrationStream(ecstasySuite.NarratorProseOffice),
      ], store);
      const { throwingScribe, throwingPedant } = createForbiddenSoloServices();
      const engine = new TurnEngine({
        store,
        client,
        scribeService: throwingScribe,
        pedantService: throwingPedant,
        random: createCyclicRandom(ecstasySuite.RandomValues),
        modelCatalog: createCatalogStub(),
      });

      const turnOne = await engine.runTurn({
        campaignId: campaign.id,
        text: ecstasySuite.PlayerOpenOfficeText,
      });
      assert.equal(turnOne.sceneState.placeType, ecstasySuite.PlaceOffice);
      assert.equal(turnOne.sceneState.style, SceneStyle.Explicit);
      assert.equal(turnOne.plan.ambienceGuard, StreetLifeDealer.GuardReason.Ok);
      assert.equal(turnOne.plan.dealtStreetLife.length, ecstasySuite.Five);
      assert.equal(turnOne.sceneState.ambienceDeck.length, ecstasySuite.Four);
      assert.deepEqual(turnOne.sceneState.lastTurnAmbience, turnOne.plan.dealtStreetLife);

      const turnOneDirectorSystem = calls[ecstasySuite.Zero].payload.messages[ecstasySuite.Zero].content;
      assert.equal(
        turnOneDirectorSystem.includes(ContentGuidance.Settings.DirectorCeilingRules[ContentCeiling.ExplicitOpen]),
        true,
      );
      const turnOneNarratorSystem = calls[ecstasySuite.One].payload.messages[ecstasySuite.Zero].content;
      assert.equal(
        turnOneNarratorSystem.includes(ContentGuidance.Settings.ProseCeilingRules[ContentCeiling.ExplicitOpen]),
        true,
      );
      const turnOneNarratorUser = NarratorMessageShape.finalUserContent(calls[ecstasySuite.One].payload.messages);
      assert.equal(turnOneNarratorUser.includes(TurnEngine.Settings.OpeningAmbienceHeading), true);
      for (const stroke of turnOne.plan.dealtStreetLife) {
        assert.equal(turnOneNarratorUser.includes(stroke), true);
      }

      let previousStrokes = turnOne.plan.dealtStreetLife;
      let turnFourState = null;
      let turnFiveResult = null;
      for (let turnOffset = ecstasySuite.Zero; turnOffset < ecstasySuite.Four; turnOffset += ecstasySuite.One) {
        const directorCallIndex = ecstasySuite.Two + turnOffset * ecstasySuite.Two;
        const narratorCallIndex = directorCallIndex + ecstasySuite.One;
        const nextTurn = await engine.runTurn({
          campaignId: campaign.id,
          text: ecstasySuite.PlayerStayTurnText,
        });
        assert.equal(nextTurn.sceneState.placeType, ecstasySuite.PlaceOffice);
        assert.equal(nextTurn.plan.ambienceGuard, StreetLifeDealer.GuardReason.Ok);
        assert.deepEqual(nextTurn.plan.dealtStreetLife, []);
        assert.equal(nextTurn.plan.turnAmbience.length, ecstasySuite.Two);
        const previousSet = new Set(previousStrokes);
        for (const dealtStroke of nextTurn.plan.turnAmbience) {
          assert.equal(previousSet.has(dealtStroke), false);
        }

        const directorUser = calls[directorCallIndex].payload.messages[ecstasySuite.One].content;
        assert.equal(directorUser.includes(Director.Settings.AmbienceHeaderSteadySolo), true);
        for (const dealtStroke of nextTurn.plan.turnAmbience) {
          assert.equal(directorUser.includes(dealtStroke), true);
        }
        const narratorUser = NarratorMessageShape.finalUserContent(calls[narratorCallIndex].payload.messages);
        assert.equal(narratorUser.includes(TurnEngine.Settings.OpeningAmbienceHeading), false);

        previousStrokes = nextTurn.plan.turnAmbience;
        if (turnOffset === ecstasySuite.Two) {
          turnFourState = nextTurn.sceneState;
        }
        if (turnOffset === ecstasySuite.Three) {
          turnFiveResult = nextTurn;
        }
      }

      store.deleteLastTurnPair(campaign.id);
      const restoredCampaign = store.getCampaign(campaign.id);
      assert.deepEqual(restoredCampaign.sceneState.ambienceDeck, turnFourState.ambienceDeck);
      assert.deepEqual(restoredCampaign.sceneState.lastTurnAmbience, turnFourState.lastTurnAmbience);

      const replayedTurnFive = await engine.runTurn({
        campaignId: campaign.id,
        text: ecstasySuite.PlayerStayTurnText,
      });
      assert.equal(replayedTurnFive.plan.turnAmbience.length, ecstasySuite.Two);
      const turnFourSet = new Set(turnFourState.lastTurnAmbience);
      for (const stroke of replayedTurnFive.plan.turnAmbience) {
        assert.equal(turnFourSet.has(stroke), false);
      }
      assert.equal(turnFiveResult.plan.turnAmbience.length, ecstasySuite.Two);
    } finally {
      store.close();
    }
  });

  it('clears nextPlaceType on SettingMismatch so Turn 2 self-corrects, preserves deck on Empty and resumes on Sparse, and omits <place> when Off', async () => {
    const mismatchWorld = createEcstasyOfficeWorld();
    try {
      const { client } = createScriptedOpenRouterClient([
        { text: buildEcstasyDirectorXml({ sceneChanged: true, placeTag: `<place>${ecstasySuite.PlaceSuburb}</place>`, size: TurnSize.Scene }) },
        buildNarrationStream(ecstasySuite.NarratorProseOffice),
        { text: buildEcstasyDirectorXml({ sceneChanged: false, placeTag: `<place>${ecstasySuite.PlaceOffice}</place>` }) },
        buildNarrationStream(ecstasySuite.NarratorProseOffice),
      ], mismatchWorld.store);
      const { throwingScribe, throwingPedant } = createForbiddenSoloServices();
      const engine = new TurnEngine({
        store: mismatchWorld.store,
        client,
        scribeService: throwingScribe,
        pedantService: throwingPedant,
        random: createCyclicRandom(ecstasySuite.RandomValues),
        modelCatalog: createCatalogStub(),
      });

      const mismatched = await engine.runTurn({
        campaignId: mismatchWorld.campaign.id,
        text: ecstasySuite.PlayerOpenOfficeText,
      });
      assert.equal(mismatched.plan.ambienceGuard, StreetLifeDealer.GuardReason.SettingMismatch);
      assert.equal(mismatched.sceneState.placeType, null);
      assert.deepEqual(mismatched.sceneState.dealtStreetLife, []);
      assert.deepEqual(mismatched.sceneState.ambienceDeck, []);

      const selfCorrected = await engine.runTurn({
        campaignId: mismatchWorld.campaign.id,
        text: ecstasySuite.PlayerStayTurnText,
      });
      assert.equal(selfCorrected.plan.ambienceGuard, StreetLifeDealer.GuardReason.Ok);
      assert.equal(selfCorrected.sceneState.placeType, ecstasySuite.PlaceOffice);
      assert.equal(selfCorrected.plan.dealtStreetLife.length, ecstasySuite.Five);
      assert.equal(selfCorrected.plan.gateRejections.length, ecstasySuite.Zero);
    } finally {
      mismatchWorld.store.close();
    }

    const emptyWorld = createEcstasyOfficeWorld({
      location: ecstasySuite.LocationOffice,
      busyLevel: BusyLevel.Sparse,
      setting: SceneSetting.Indoors,
    });
    try {
      const preservedDeck = [
        ecstasySuite.OfficeLines[ecstasySuite.Five],
        ecstasySuite.OfficeLines[ecstasySuite.Six],
        ecstasySuite.OfficeLines[ecstasySuite.Seven],
      ];
      const preservedLastTurn = [ecstasySuite.OfficeLines[ecstasySuite.Zero]];
      emptyWorld.store.updateCampaign(emptyWorld.campaign.id, {
        sceneState: {
          ...emptyWorld.campaign.sceneState,
          busyLevel: BusyLevel.Empty,
          placeType: ecstasySuite.PlaceOffice,
          ambienceDeck: preservedDeck,
          lastTurnAmbience: preservedLastTurn,
        },
      });
      const { client } = createScriptedOpenRouterClient([
        { text: buildEcstasyDirectorXml({ sceneChanged: false, busy: BusyLevel.Empty }) },
        buildNarrationStream(ecstasySuite.NarratorProseOffice),
        { text: buildEcstasyDirectorXml({ sceneChanged: false, busy: BusyLevel.Sparse }) },
        buildNarrationStream(ecstasySuite.NarratorProseOffice),
      ], emptyWorld.store);
      const { throwingScribe, throwingPedant } = createForbiddenSoloServices();
      const engine = new TurnEngine({
        store: emptyWorld.store,
        client,
        scribeService: throwingScribe,
        pedantService: throwingPedant,
        random: createCyclicRandom(ecstasySuite.RandomValues),
        modelCatalog: createCatalogStub(),
      });

      const emptyTurn = await engine.runTurn({
        campaignId: emptyWorld.campaign.id,
        text: ecstasySuite.PlayerEmptyCue,
      });
      assert.equal(emptyTurn.plan.ambienceGuard, StreetLifeDealer.GuardReason.EmptyScene);
      assert.equal(emptyTurn.sceneState.placeType, ecstasySuite.PlaceOffice);
      assert.deepEqual(emptyTurn.plan.dealtStreetLife, []);
      assert.deepEqual(emptyTurn.plan.turnAmbience, []);
      assert.deepEqual(emptyTurn.sceneState.ambienceDeck, preservedDeck);
      assert.deepEqual(emptyTurn.sceneState.lastTurnAmbience, preservedLastTurn);

      emptyWorld.store.updateCampaign(emptyWorld.campaign.id, {
        sceneState: {
          ...emptyTurn.sceneState,
          busyLevel: BusyLevel.Sparse,
        },
      });
      const resumedTurn = await engine.runTurn({
        campaignId: emptyWorld.campaign.id,
        text: ecstasySuite.PlayerSparseReturnCue,
      });
      assert.equal(resumedTurn.plan.ambienceGuard, StreetLifeDealer.GuardReason.Ok);
      assert.deepEqual(resumedTurn.plan.turnAmbience, [
        ecstasySuite.OfficeLines[ecstasySuite.Five],
        ecstasySuite.OfficeLines[ecstasySuite.Six],
      ]);
      assert.deepEqual(resumedTurn.sceneState.ambienceDeck, [ecstasySuite.OfficeLines[ecstasySuite.Seven]]);
    } finally {
      emptyWorld.store.close();
    }

    const offWorld = createEcstasyOfficeWorld({ ambienceCadence: AmbienceCadence.Off });
    try {
      const { client, calls } = createScriptedOpenRouterClient([
        { text: buildEcstasyDirectorXml({ sceneChanged: true, placeTag: `<place>${ecstasySuite.PlaceOffice}</place>`, size: TurnSize.Scene }) },
        buildNarrationStream(ecstasySuite.NarratorProseOffice),
      ], offWorld.store);
      const { throwingScribe, throwingPedant } = createForbiddenSoloServices();
      const engine = new TurnEngine({
        store: offWorld.store,
        client,
        scribeService: throwingScribe,
        pedantService: throwingPedant,
        modelCatalog: createCatalogStub(),
      });

      const offTurn = await engine.runTurn({
        campaignId: offWorld.campaign.id,
        text: ecstasySuite.PlayerOpenOfficeText,
      });
      const directorSystem = calls[ecstasySuite.Zero].payload.messages[ecstasySuite.Zero].content;
      assert.equal(directorSystem.includes(ecstasySuite.PlaceTagMarker), false);
      assert.equal(offTurn.plan.ambienceGuard, StreetLifeDealer.GuardReason.Disabled);
      assert.equal(offTurn.sceneState.placeType, null);
      assert.deepEqual(offTurn.plan.dealtStreetLife, []);
    } finally {
      offWorld.store.close();
    }
  });

  it('clears stale preState placeType after pool rename+rollback and post-SettingMismatch regenerate, and clears SettingMismatch even when indoor room is Empty', async () => {
    const renameWorld = createEcstasyOfficeWorld();
    try {
      const officePlaceTag = `${ecstasySuite.PlaceOpenTag}${ecstasySuite.PlaceOffice}${ecstasySuite.PlaceCloseTag}`;
      const glassOfficePlaceTag = `${ecstasySuite.PlaceOpenTag}${ecstasySuite.PlaceGlassOffice}${ecstasySuite.PlaceCloseTag}`;
      const suburbPlaceTag = `${ecstasySuite.PlaceOpenTag}${ecstasySuite.PlaceSuburb}${ecstasySuite.PlaceCloseTag}`;
      const { client, calls } = createScriptedOpenRouterClient([
        { text: buildEcstasyDirectorXml({ sceneChanged: true, placeTag: officePlaceTag, size: TurnSize.Scene }) },
        buildNarrationStream(ecstasySuite.NarratorProseOffice),
        { text: buildEcstasyDirectorXml({ sceneChanged: false }) },
        buildNarrationStream(ecstasySuite.NarratorProseOffice),
        { text: buildEcstasyDirectorXml({ sceneChanged: false, placeTag: glassOfficePlaceTag }) },
        buildNarrationStream(ecstasySuite.NarratorProseOffice),
      ], renameWorld.store);
      const { throwingScribe, throwingPedant } = createForbiddenSoloServices();
      const engine = new TurnEngine({
        store: renameWorld.store,
        client,
        scribeService: throwingScribe,
        pedantService: throwingPedant,
        random: createCyclicRandom(ecstasySuite.RandomValues),
        modelCatalog: createCatalogStub(),
      });

      await engine.runTurn({
        campaignId: renameWorld.campaign.id,
        text: ecstasySuite.PlayerOpenOfficeText,
      });
      await engine.runTurn({
        campaignId: renameWorld.campaign.id,
        text: ecstasySuite.PlayerStayTurnText,
      });

      renameWorld.store.updateCampaign(renameWorld.campaign.id, {
        streetLifePools: [
          {
            label: ecstasySuite.PlaceGlassOffice,
            setting: SceneSetting.Indoors,
            lines: ecstasySuite.GlassOfficeLines,
          },
          {
            label: ecstasySuite.PlaceSuburb,
            setting: SceneSetting.Outdoors,
            lines: ecstasySuite.SuburbLines,
          },
        ],
      });
      renameWorld.store.deleteLastTurnPair(renameWorld.campaign.id);

      const replayedTurnTwo = await engine.runTurn({
        campaignId: renameWorld.campaign.id,
        text: ecstasySuite.PlayerStayTurnText,
      });
      const replayDirectorUser = calls[ecstasySuite.Four].payload.messages[ecstasySuite.One].content;
      assert.equal(replayDirectorUser.includes(ecstasySuite.PhantomOfficePlaceHeader), false);
      assert.equal(replayedTurnTwo.plan.gateRejections.length, ecstasySuite.Zero);
      assert.equal(replayedTurnTwo.sceneState.placeType, ecstasySuite.PlaceGlassOffice);
      assert.equal(replayedTurnTwo.plan.ambienceGuard, StreetLifeDealer.GuardReason.Ok);
      assert.equal(replayedTurnTwo.plan.dealtStreetLife.length, ecstasySuite.Five);

      const postMismatchRegenWorld = createEcstasyOfficeWorld();
      try {
        const regenBatch = createScriptedOpenRouterClient([
          { text: buildEcstasyDirectorXml({ sceneChanged: true, placeTag: officePlaceTag, size: TurnSize.Scene }) },
          buildNarrationStream(ecstasySuite.NarratorProseOffice),
          { text: buildEcstasyDirectorXml({ sceneChanged: true, location: ecstasySuite.LocationAnnex, placeTag: suburbPlaceTag, size: TurnSize.Scene }) },
          buildNarrationStream(ecstasySuite.NarratorProseOffice),
          { text: buildEcstasyDirectorXml({ sceneChanged: false, location: ecstasySuite.LocationOffice, placeTag: glassOfficePlaceTag }) },
          buildNarrationStream(ecstasySuite.NarratorProseOffice),
        ], postMismatchRegenWorld.store);
        const regenEngine = new TurnEngine({
          store: postMismatchRegenWorld.store,
          client: regenBatch.client,
          scribeService: throwingScribe,
          pedantService: throwingPedant,
          random: createCyclicRandom(ecstasySuite.RandomValues),
          modelCatalog: createCatalogStub(),
        });

        await regenEngine.runTurn({
          campaignId: postMismatchRegenWorld.campaign.id,
          text: ecstasySuite.PlayerOpenOfficeText,
        });
        const mismatchTurn = await regenEngine.runTurn({
          campaignId: postMismatchRegenWorld.campaign.id,
          text: ecstasySuite.PlayerOpenOfficeText,
        });
        assert.equal(mismatchTurn.plan.ambienceGuard, StreetLifeDealer.GuardReason.SettingMismatch);
        assert.equal(mismatchTurn.sceneState.placeType, null);

        postMismatchRegenWorld.store.updateCampaign(postMismatchRegenWorld.campaign.id, {
          streetLifePools: [
            {
              label: ecstasySuite.PlaceGlassOffice,
              setting: SceneSetting.Indoors,
              lines: ecstasySuite.GlassOfficeLines,
            },
          ],
        });
        const regenResult = await regenEngine.regenerateLastTurn({
          campaignId: postMismatchRegenWorld.campaign.id,
        });
        const regenDirectorUser = regenBatch.calls[ecstasySuite.Four].payload.messages[ecstasySuite.One].content;
        assert.equal(regenDirectorUser.includes(ecstasySuite.PhantomOfficePlaceHeader), false);
        assert.equal(regenResult.plan.gateRejections.length, ecstasySuite.Zero);
        assert.equal(regenResult.sceneState.placeType, ecstasySuite.PlaceGlassOffice);
        assert.equal(regenResult.plan.ambienceGuard, StreetLifeDealer.GuardReason.Ok);
      } finally {
        postMismatchRegenWorld.store.close();
      }

      const emptyMismatchWorld = createEcstasyOfficeWorld();
      try {
        const emptyBatch = createScriptedOpenRouterClient([
          {
            text: buildEcstasyDirectorXml({
              sceneChanged: true,
              busy: BusyLevel.Empty,
              setting: SceneSetting.Indoors,
              placeTag: suburbPlaceTag,
              size: TurnSize.Scene,
            }),
          },
          buildNarrationStream(ecstasySuite.NarratorProseOffice),
          {
            text: buildEcstasyDirectorXml({
              sceneChanged: false,
              busy: BusyLevel.Sparse,
              setting: SceneSetting.Indoors,
              placeTag: officePlaceTag,
              extraTags: [ecstasySuite.FactStaffReturnTag],
            }),
          },
          buildNarrationStream(ecstasySuite.NarratorProseOffice),
        ], emptyMismatchWorld.store);
        const emptyEngine = new TurnEngine({
          store: emptyMismatchWorld.store,
          client: emptyBatch.client,
          scribeService: throwingScribe,
          pedantService: throwingPedant,
          random: createCyclicRandom(ecstasySuite.RandomValues),
          modelCatalog: createCatalogStub(),
        });

        const emptyMismatched = await emptyEngine.runTurn({
          campaignId: emptyMismatchWorld.campaign.id,
          text: ecstasySuite.PlayerEmptyCue,
        });
        assert.equal(emptyMismatched.plan.ambienceGuard, StreetLifeDealer.GuardReason.SettingMismatch);
        assert.equal(emptyMismatched.sceneState.placeType, null);

        const recovered = await emptyEngine.runTurn({
          campaignId: emptyMismatchWorld.campaign.id,
          text: ecstasySuite.PlayerSparseReturnCue,
        });
        assert.equal(recovered.plan.gateRejections.length, ecstasySuite.Zero);
        assert.equal(recovered.sceneState.placeType, ecstasySuite.PlaceOffice);
        assert.equal(recovered.plan.ambienceGuard, StreetLifeDealer.GuardReason.Ok);
        assert.equal(recovered.plan.dealtStreetLife.length, ecstasySuite.Five);
      } finally {
        emptyMismatchWorld.store.close();
      }
    } finally {
      renameWorld.store.close();
    }
  });

  it('infers City pool on omitted <place> with 5 opening strokes and 2-stroke rotation, rolls back inferred placeType and mutable wants on regenerateLastTurn and deleteLastTurnPair, respects explicit none/invalid <place>, clamps aborted relocation <place>none</place>, wakes Empty->sparse with 5 opening strokes, and aligns Go on... momentum cues and ExplicitOpen style descriptions', async () => {
    const momentumSuite = Object.freeze({
      CampaignTitle: 'City Momentum Fixture',
      Premise: 'A bright city boulevard where bold encounters unfold.',
      PlayerSlug: 'frost',
      PlayerName: 'Frost',
      LocationCityStreet: 'City street',
      LocationEmptyOffice: 'Softward Inc., Frost\'s office',
      BadRelocationNoneXml: [
        '<scene changed="yes">Narrow side alley | day 2 | Dawn | public</scene>',
        '<duration>short</duration>',
        '<busy>empty</busy>',
        '<setting>outdoors</setting>',
        '<place>none</place>',
        '<situation>Dawn fog fills the empty alley.</situation>',
        '<input>player</input>',
        '<encounter accepted="no"></encounter>',
        '<pacing>narrator_only</pacing>',
        '<narrator size="scene">Cold air settles across the alley.</narrator>',
        '<style>none</style>',
      ].join('\n'),
      PlaceCity: 'City',
      PlaceOffice: 'Office',
      PlaceNoneTag: '<place>none</place>',
      PlaceSpaceportTag: '<place>Spaceport</place>',
      NpcUpdateShiftedTag: '<npc_update handle="courier-mila" wants="pull Frost into the corner cafe for a quiet talk"/>',
      NpcUpdateRegenTag: '<npc_update handle="courier-mila" wants="invite Frost straight back to her flat"/>',
      NpcUpdateInitialTag: '<npc_update handle="courier-mila" wants="hand Frost the sealed envelope before noon"/>',
      CityLines: Object.freeze([
        'Commuters stream past the crosswalk under bright banners.',
        'A street musician tunes a violin near the subway stairs.',
        'Delivery bikes weave along the curb.',
        'Coffee steam curls from a corner cart.',
        'Shopfronts slide open their steel grates.',
        'A tram bell clangs down the avenue.',
        'Two couriers trade packets beside a kiosk.',
        'Pigeons scatter from a warm air vent.',
        'A vendor stacks fresh flowers along the railing.',
      ]),
      NpcHandle: 'courier-mila',
      NpcName: 'Mila',
      NpcSpecies: 'Human',
      NpcGender: 'Female',
      NpcAge: '20s',
      NpcRole: 'Courier',
      NpcDemeanor: 'Bold',
      NpcStatus: 'Waiting by the crosswalk',
      NpcAppearance: 'Red windbreaker and canvas satchel.',
      NpcManner: 'twirls a lanyard around two fingers',
      NpcWantsInitial: 'hand Frost the sealed envelope before noon',
      NpcWantsShifted: 'pull Frost into the corner cafe for a quiet talk',
      NpcWantsRegen: 'invite Frost straight back to her flat',
      NpcLimit: 'never drops an express parcel unattended',
      PlayerStepStreetText: 'I step out onto the city street and check the morning crowd.',
      PlayerWaitText: 'I pause beside the curb and look down the avenue.',
      PlayerStayOfficeText: 'I sit back in my chair and sip my coffee.',
      NarratorProseStreet: 'Mila fell into step beside Frost as the morning street moved past them.',
      NarratorProseRegen: 'Mila caught Frost by the sleeve beneath the awning as the tram bell rang.',
      ContinueCloseBracket: ']',
      ExplicitOpenPrefix: '- explicit: ',
      ExplicitActivelyMarker: 'Actively select <style>explicit</style>',
      Zero: 0,
      One: 1,
      Two: 2,
      Four: 4,
      Five: 5,
    });

    /**
     * @param {{location?: string, setting?: string, busyLevel?: string, placeType?: string | null, directorInitiative?: string, contentCeiling?: string}} [options]
     * @returns {{store: SqliteStore, campaign: object, player: object}}
     * @throws {Error}
     */
    const createCityWorld = (options = {}) => {
      const {
        location = momentumSuite.LocationCityStreet,
        setting = SceneSetting.Outdoors,
        busyLevel = BusyLevel.Packed,
        placeType = null,
        directorInitiative = DirectorInitiative.PullThePlot,
        contentCeiling = ContentCeiling.ExplicitOpen,
      } = options;
      const store = createSoloStore();
      const campaign = store.createCampaign({
        title: momentumSuite.CampaignTitle,
        premise: momentumSuite.Premise,
        campaignType: CampaignType.Solo,
        contentCeiling,
        directorInitiative,
        ambienceCadence: AmbienceCadence.Steady,
        streetLifePools: [
          { label: momentumSuite.PlaceCity, setting: SceneSetting.Outdoors, lines: momentumSuite.CityLines },
          { label: momentumSuite.PlaceOffice, setting: SceneSetting.Indoors, lines: ecstasySuite.OfficeLines },
        ],
        encounterPublicOdds: momentumSuite.Zero,
        encounterPrivateOdds: momentumSuite.Zero,
        timeRollOdds: momentumSuite.Zero,
      });
      const player = store.createCharacter(campaign.id, {
        slug: momentumSuite.PlayerSlug,
        name: momentumSuite.PlayerName,
        isPlayer: true,
      });
      const updated = store.updateCampaign(campaign.id, {
        playerCharacterId: player.id,
        sceneState: {
          ...campaign.sceneState,
          sceneNumber: ecstasySuite.SceneOne,
          day: ecstasySuite.DayOne,
          timeLabel: ecstasySuite.TimeMorning,
          location,
          sceneType: SceneType.Public,
          busyLevel,
          setting,
          placeType,
          presentIds: [player.id],
        },
      });
      return { store, campaign: updated, player };
    };

    const { throwingScribe, throwingPedant } = createForbiddenSoloServices();

    const cityWorld = createCityWorld();
    try {
      const seededNpc = cityWorld.store.createEncounterNpc(cityWorld.campaign.id, {
        handle: momentumSuite.NpcHandle,
        name: momentumSuite.NpcName,
        species: momentumSuite.NpcSpecies,
        gender: momentumSuite.NpcGender,
        age: momentumSuite.NpcAge,
        appearance: momentumSuite.NpcAppearance,
        role: momentumSuite.NpcRole,
        demeanor: momentumSuite.NpcDemeanor,
        status: momentumSuite.NpcStatus,
        manner: momentumSuite.NpcManner,
        wants: momentumSuite.NpcWantsInitial,
        limit: momentumSuite.NpcLimit,
      });

      const turnOneXml = buildEcstasyDirectorXml({
        sceneChanged: false,
        location: momentumSuite.LocationCityStreet,
        busy: BusyLevel.Packed,
        setting: SceneSetting.Outdoors,
        extraTags: [momentumSuite.NpcUpdateShiftedTag],
        size: TurnSize.Scene,
      });
      const turnTwoXml = buildEcstasyDirectorXml({
        sceneChanged: false,
        location: momentumSuite.LocationCityStreet,
        busy: BusyLevel.Packed,
        setting: SceneSetting.Outdoors,
        extraTags: [momentumSuite.NpcUpdateRegenTag],
        size: TurnSize.Beat,
      });
      const regenTurnTwoXml = buildEcstasyDirectorXml({
        sceneChanged: false,
        location: momentumSuite.LocationCityStreet,
        busy: BusyLevel.Packed,
        setting: SceneSetting.Outdoors,
        extraTags: [momentumSuite.NpcUpdateInitialTag],
        size: TurnSize.Beat,
      });
      const { client, calls } = createScriptedOpenRouterClient([
        { text: turnOneXml },
        buildNarrationStream(momentumSuite.NarratorProseStreet),
        { text: turnTwoXml },
        buildNarrationStream(momentumSuite.NarratorProseStreet),
        { text: regenTurnTwoXml },
        buildNarrationStream(momentumSuite.NarratorProseRegen),
      ], cityWorld.store);
      const engine = new TurnEngine({
        store: cityWorld.store,
        client,
        scribeService: throwingScribe,
        pedantService: throwingPedant,
        random: createCyclicRandom(ecstasySuite.RandomValues),
        modelCatalog: createCatalogStub(),
      });

      const turnOne = await engine.runTurn({
        campaignId: cityWorld.campaign.id,
        text: momentumSuite.PlayerStepStreetText,
      });
      assert.equal(turnOne.sceneState.placeType, momentumSuite.PlaceCity);
      assert.equal(turnOne.plan.ambienceGuard, StreetLifeDealer.GuardReason.Ok);
      assert.equal(turnOne.plan.dealtStreetLife.length, momentumSuite.Five);
      assert.equal(turnOne.sceneState.ambienceDeck.length, momentumSuite.Four);
      const turnOneNarratorUser = NarratorMessageShape.finalUserContent(calls[momentumSuite.One].payload.messages);
      assert.equal(turnOneNarratorUser.includes(TurnEngine.Settings.OpeningAmbienceHeading), true);
      for (const stroke of turnOne.plan.dealtStreetLife) {
        assert.equal(turnOneNarratorUser.includes(stroke), true);
      }
      const npcAfterTurnOne = cityWorld.store.listAllEncounterNpcs(cityWorld.campaign.id)
        .find((npc) => npc.id === seededNpc.id);
      assert.equal(npcAfterTurnOne.wants, momentumSuite.NpcWantsShifted);
      assert.equal(turnOne.plan.gateRejections.length, momentumSuite.Zero);

      const turnTwo = await engine.runTurn({
        campaignId: cityWorld.campaign.id,
        text: momentumSuite.PlayerWaitText,
      });
      assert.equal(turnTwo.sceneState.placeType, momentumSuite.PlaceCity);
      assert.equal(turnTwo.plan.dealtStreetLife.length, momentumSuite.Zero);
      assert.equal(turnTwo.plan.turnAmbience.length, momentumSuite.Two);
      const npcAfterTurnTwo = cityWorld.store.listAllEncounterNpcs(cityWorld.campaign.id)
        .find((npc) => npc.id === seededNpc.id);
      assert.equal(npcAfterTurnTwo.wants, momentumSuite.NpcWantsRegen);

      const regenerated = await engine.regenerateLastTurn({ campaignId: cityWorld.campaign.id });
      assert.equal(regenerated.sceneState.placeType, momentumSuite.PlaceCity);
      assert.equal(regenerated.plan.turnAmbience.length, momentumSuite.Two);
      const npcAfterRegen = cityWorld.store.listAllEncounterNpcs(cityWorld.campaign.id)
        .find((npc) => npc.id === seededNpc.id);
      assert.equal(npcAfterRegen.wants, momentumSuite.NpcWantsInitial);

      engine.deleteLastTurnPair({ campaignId: cityWorld.campaign.id });
      const campaignAfterDeleteTurnTwo = cityWorld.store.getCampaign(cityWorld.campaign.id);
      assert.equal(campaignAfterDeleteTurnTwo.sceneState.placeType, momentumSuite.PlaceCity);
      assert.deepEqual(campaignAfterDeleteTurnTwo.sceneState.ambienceDeck, turnOne.sceneState.ambienceDeck);
      const npcAfterDeleteTurnTwo = cityWorld.store.listAllEncounterNpcs(cityWorld.campaign.id)
        .find((npc) => npc.id === seededNpc.id);
      assert.equal(npcAfterDeleteTurnTwo.wants, momentumSuite.NpcWantsShifted);

      engine.deleteLastTurnPair({ campaignId: cityWorld.campaign.id });
      const campaignAfterDeleteTurnOne = cityWorld.store.getCampaign(cityWorld.campaign.id);
      assert.equal(campaignAfterDeleteTurnOne.sceneState.placeType, null);
      assert.deepEqual(campaignAfterDeleteTurnOne.sceneState.ambienceDeck, []);
      const npcAfterDeleteTurnOne = cityWorld.store.listAllEncounterNpcs(cityWorld.campaign.id)
        .find((npc) => npc.id === seededNpc.id);
      assert.equal(npcAfterDeleteTurnOne.wants, momentumSuite.NpcWantsInitial);
    } finally {
      cityWorld.store.close();
    }

    const explicitNoneWorld = createCityWorld();
    try {
      const { client } = createScriptedOpenRouterClient([
        {
          text: buildEcstasyDirectorXml({
            sceneChanged: false,
            location: momentumSuite.LocationCityStreet,
            busy: BusyLevel.Packed,
            setting: SceneSetting.Outdoors,
            placeTag: momentumSuite.PlaceNoneTag,
          }),
        },
        buildNarrationStream(momentumSuite.NarratorProseStreet),
        {
          text: buildEcstasyDirectorXml({
            sceneChanged: false,
            location: momentumSuite.LocationCityStreet,
            busy: BusyLevel.Packed,
            setting: SceneSetting.Outdoors,
            placeTag: momentumSuite.PlaceSpaceportTag,
          }),
        },
        buildNarrationStream(momentumSuite.NarratorProseStreet),
      ], explicitNoneWorld.store);
      const engine = new TurnEngine({
        store: explicitNoneWorld.store,
        client,
        scribeService: throwingScribe,
        pedantService: throwingPedant,
        random: createCyclicRandom(ecstasySuite.RandomValues),
        modelCatalog: createCatalogStub(),
      });

      const noneResult = await engine.runTurn({
        campaignId: explicitNoneWorld.campaign.id,
        text: momentumSuite.PlayerWaitText,
      });
      assert.equal(noneResult.sceneState.placeType, null);
      assert.equal(noneResult.plan.ambienceGuard, StreetLifeDealer.GuardReason.NoPool);

      const invalidResult = await engine.runTurn({
        campaignId: explicitNoneWorld.campaign.id,
        text: momentumSuite.PlayerWaitText,
      });
      assert.equal(invalidResult.sceneState.placeType, null);
      assert.equal(invalidResult.plan.ambienceGuard, StreetLifeDealer.GuardReason.NoPool);
    } finally {
      explicitNoneWorld.store.close();
    }

    const clampWorld = createCityWorld({
      location: momentumSuite.LocationEmptyOffice,
      setting: SceneSetting.Indoors,
      busyLevel: BusyLevel.Sparse,
      placeType: null,
    });
    try {
      const { client } = createScriptedOpenRouterClient([
        { text: momentumSuite.BadRelocationNoneXml },
        { text: momentumSuite.BadRelocationNoneXml },
        buildNarrationStream(momentumSuite.NarratorProseStreet),
      ], clampWorld.store);
      const engine = new TurnEngine({
        store: clampWorld.store,
        client,
        scribeService: throwingScribe,
        pedantService: throwingPedant,
        random: createCyclicRandom(ecstasySuite.RandomValues),
        modelCatalog: createCatalogStub(),
      });

      const clamped = await engine.runTurn({
        campaignId: clampWorld.campaign.id,
        text: momentumSuite.PlayerStayOfficeText,
      });
      assert.equal(clamped.sceneState.location, momentumSuite.LocationEmptyOffice);
      assert.equal(clamped.sceneState.placeType, momentumSuite.PlaceOffice);
      assert.equal(clamped.plan.ambienceGuard, StreetLifeDealer.GuardReason.Ok);
      assert.equal(clamped.plan.dealtStreetLife.length, momentumSuite.Five);
    } finally {
      clampWorld.store.close();
    }

    const wakeWorld = createCityWorld({
      location: momentumSuite.LocationEmptyOffice,
      setting: SceneSetting.Indoors,
      busyLevel: BusyLevel.Empty,
      placeType: momentumSuite.PlaceOffice,
    });
    try {
      const { client } = createScriptedOpenRouterClient([
        {
          text: buildEcstasyDirectorXml({
            sceneChanged: false,
            location: momentumSuite.LocationEmptyOffice,
            busy: BusyLevel.Sparse,
            setting: SceneSetting.Indoors,
            extraTags: [ecstasySuite.FactStaffReturnTag],
          }),
        },
        buildNarrationStream(momentumSuite.NarratorProseStreet),
      ], wakeWorld.store);
      const engine = new TurnEngine({
        store: wakeWorld.store,
        client,
        scribeService: throwingScribe,
        pedantService: throwingPedant,
        random: createCyclicRandom(ecstasySuite.RandomValues),
        modelCatalog: createCatalogStub(),
      });

      const woken = await engine.runTurn({
        campaignId: wakeWorld.campaign.id,
        text: ecstasySuite.PlayerSparseReturnCue,
      });
      assert.equal(woken.sceneState.placeType, momentumSuite.PlaceOffice);
      assert.equal(woken.plan.ambienceGuard, StreetLifeDealer.GuardReason.Ok);
      assert.equal(woken.plan.dealtStreetLife.length, momentumSuite.Five);
      assert.equal(woken.sceneState.ambienceDeck.length, momentumSuite.Four);
    } finally {
      wakeWorld.store.close();
    }

    const wakePreservedCases = [
      {
        dealtStreetLife: [ecstasySuite.OfficeLines[momentumSuite.Zero]],
        ambienceDeck: [],
      },
      {
        dealtStreetLife: [],
        ambienceDeck: [
          ecstasySuite.OfficeLines[momentumSuite.One],
          ecstasySuite.OfficeLines[momentumSuite.Two],
        ],
      },
    ];
    for (const preservedCase of wakePreservedCases) {
      const wakePreservedWorld = createCityWorld({
        location: momentumSuite.LocationEmptyOffice,
        setting: SceneSetting.Indoors,
        busyLevel: BusyLevel.Empty,
        placeType: momentumSuite.PlaceOffice,
      });
      try {
        wakePreservedWorld.store.updateCampaign(wakePreservedWorld.campaign.id, {
          sceneState: {
            ...wakePreservedWorld.campaign.sceneState,
            dealtStreetLife: preservedCase.dealtStreetLife,
            ambienceDeck: preservedCase.ambienceDeck,
            lastTurnAmbience: preservedCase.dealtStreetLife,
          },
        });
        const { client } = createScriptedOpenRouterClient([
          {
            text: buildEcstasyDirectorXml({
              sceneChanged: false,
              location: momentumSuite.LocationEmptyOffice,
              busy: BusyLevel.Sparse,
              setting: SceneSetting.Indoors,
              extraTags: [ecstasySuite.FactStaffReturnTag],
            }),
          },
          buildNarrationStream(momentumSuite.NarratorProseStreet),
        ], wakePreservedWorld.store);
        const engine = new TurnEngine({
          store: wakePreservedWorld.store,
          client,
          scribeService: throwingScribe,
          pedantService: throwingPedant,
          random: createCyclicRandom(ecstasySuite.RandomValues),
          modelCatalog: createCatalogStub(),
        });

        const resumed = await engine.runTurn({
          campaignId: wakePreservedWorld.campaign.id,
          text: ecstasySuite.PlayerSparseReturnCue,
        });
        assert.equal(resumed.sceneState.placeType, momentumSuite.PlaceOffice);
        assert.deepEqual(resumed.plan.dealtStreetLife, []);
        assert.deepEqual(resumed.sceneState.dealtStreetLife, preservedCase.dealtStreetLife);
        assert.deepEqual(resumed.sceneState.ambienceDeck, preservedCase.ambienceDeck);
      } finally {
        wakePreservedWorld.store.close();
      }
    }

    for (const tier of DirectorInitiative.AllValues) {
      for (const includePlayer of [false, true]) {
        const continueWorld = createCityWorld({ directorInitiative: tier });
        try {
          const { client, calls } = createScriptedOpenRouterClient([
            {
              text: buildEcstasyDirectorXml({
                sceneChanged: false,
                location: momentumSuite.LocationCityStreet,
                busy: BusyLevel.Packed,
                setting: SceneSetting.Outdoors,
              }),
            },
          ], continueWorld.store);
          await Director.planTurn(buildSoloPlanTurnOptions(
            {
              campaign: continueWorld.campaign,
              player: continueWorld.player,
              client,
            },
            {
              turnInput: Fixture.EmptyText,
              continueScene: true,
              includePlayer,
            },
          ));
          const userPrompt = calls[momentumSuite.Zero].payload.messages[momentumSuite.One].content;
          const expectedSuffix = Director.Settings.ContinueInitiativeSuffix[tier];
          if (expectedSuffix.length > momentumSuite.Zero) {
            assert.equal(userPrompt.includes(`${expectedSuffix}${momentumSuite.ContinueCloseBracket}`), true);
          } else {
            assert.equal(
              userPrompt.includes(Director.Settings.ContinueInitiativeSuffix[DirectorInitiative.PullThePlot]),
              false,
            );
            assert.equal(
              userPrompt.includes(Director.Settings.ContinueInitiativeSuffix[DirectorInitiative.Balanced]),
              false,
            );
          }
        } finally {
          continueWorld.store.close();
        }
      }
    }

    const explicitOpenWorld = createCityWorld({ contentCeiling: ContentCeiling.ExplicitOpen });
    const explicitPlayerLedWorld = createCityWorld({ contentCeiling: ContentCeiling.Explicit });
    try {
      const openBatch = createScriptedOpenRouterClient([
        { text: buildEcstasyDirectorXml({ sceneChanged: false }) },
      ], explicitOpenWorld.store);
      await Director.planTurn(buildSoloPlanTurnOptions({
        campaign: explicitOpenWorld.campaign,
        player: explicitOpenWorld.player,
        client: openBatch.client,
      }));
      const openSystem = openBatch.calls[momentumSuite.Zero].payload.messages[momentumSuite.Zero].content;
      assert.equal(
        openSystem.includes(`${momentumSuite.ExplicitOpenPrefix}${Director.Settings.ExplicitOpenStyleDescription}`),
        true,
      );
      assert.equal(openSystem.includes(momentumSuite.ExplicitActivelyMarker), true);

      const playerLedBatch = createScriptedOpenRouterClient([
        { text: buildEcstasyDirectorXml({ sceneChanged: false }) },
      ], explicitPlayerLedWorld.store);
      await Director.planTurn(buildSoloPlanTurnOptions({
        campaign: explicitPlayerLedWorld.campaign,
        player: explicitPlayerLedWorld.player,
        client: playerLedBatch.client,
      }));
      const playerLedSystem = playerLedBatch.calls[momentumSuite.Zero].payload.messages[momentumSuite.Zero].content;
      assert.equal(
        playerLedSystem.includes(
          `${momentumSuite.ExplicitOpenPrefix}${Director.Settings.StyleDescriptions[SceneStyle.Explicit]}`,
        ),
        true,
      );
      assert.equal(playerLedSystem.includes(Director.Settings.ExplicitOpenStyleDescription), false);
    } finally {
      explicitOpenWorld.store.close();
      explicitPlayerLedWorld.store.close();
    }
  });
});

describe('uncapped solo encounter group size and bounded profiled slots', () => {
  const GroupSuite = Object.freeze({
    Zero: 0,
    One: 1,
    ThreeThousand: 3000,
    ExpectedAdditionalForThreeThousand: 2988,
    MaxProfiled: EncounterRoller.Settings.MaxProfiledSlots,
    OverMaxProfiled: EncounterRoller.Settings.MaxProfiledSlots + 1,
    RoundingEdgeUnit: 0.9999999999999999,
    NegativeOne: -1,
    MismatchGroupCount: 5,
    PlausibleClauseMarker: 'when encounterRoll.plausibilityRequired is true',
    ForcedClauseMarker: 'when encounterRoll.plausibilityRequired is false',
    AdditionalClauseMarker: 'additionalCount > 0',
    CrowdMarker: 'crowd, entourage, or formation',
  });

  it('bounds profiled slots to 12 while preserving full groupCount and additionalCount', () => {
    const hugeRoll = EncounterRoller.rollSoloEncounter({
      mode: TurnMode.Encounter,
      sceneType: SceneType.Public,
      publicOdds: GroupSuite.Zero,
      privateOdds: GroupSuite.Zero,
      encounterConfig: {
        ...Fixture.EmptyTraitConfig,
        groupSizeMin: GroupSuite.ThreeThousand,
        groupSizeMax: GroupSuite.ThreeThousand,
      },
      random: () => GroupSuite.Zero,
    });
    assert.equal(hugeRoll.triggered, true);
    assert.equal(hugeRoll.groupCount, GroupSuite.ThreeThousand);
    assert.equal(hugeRoll.slots.length, GroupSuite.MaxProfiled);
    assert.equal(hugeRoll.additionalCount, GroupSuite.ExpectedAdditionalForThreeThousand);

    const exactCapRoll = EncounterRoller.rollSoloEncounter({
      mode: TurnMode.Encounter,
      sceneType: SceneType.Public,
      publicOdds: GroupSuite.Zero,
      privateOdds: GroupSuite.Zero,
      encounterConfig: {
        ...Fixture.EmptyTraitConfig,
        groupSizeMin: GroupSuite.MaxProfiled,
        groupSizeMax: GroupSuite.MaxProfiled,
      },
      random: () => GroupSuite.Zero,
    });
    assert.equal(exactCapRoll.groupCount, GroupSuite.MaxProfiled);
    assert.equal(exactCapRoll.slots.length, GroupSuite.MaxProfiled);
    assert.equal(exactCapRoll.additionalCount, GroupSuite.Zero);

    const roundingEdgeRoll = EncounterRoller.rollSoloEncounter({
      mode: TurnMode.Encounter,
      sceneType: SceneType.Public,
      publicOdds: GroupSuite.Zero,
      privateOdds: GroupSuite.Zero,
      encounterConfig: {
        ...Fixture.EmptyTraitConfig,
        groupSizeMin: GroupSuite.One,
        groupSizeMax: Number.MAX_SAFE_INTEGER,
      },
      random: () => GroupSuite.RoundingEdgeUnit,
    });
    assert.equal(roundingEdgeRoll.groupCount <= Number.MAX_SAFE_INTEGER, true);
    assert.equal(roundingEdgeRoll.groupCount >= GroupSuite.One, true);
    assert.equal(roundingEdgeRoll.slots.length, GroupSuite.MaxProfiled);
    assert.equal(roundingEdgeRoll.additionalCount, roundingEdgeRoll.groupCount - GroupSuite.MaxProfiled);
  });

  it('rejects invalid solo encounterRoll count combinations in Director.planTurn before any model call', async () => {
    const { store, campaign, player } = createSoloWorld();
    try {
      const { client, calls } = createScriptedOpenRouterClient([], store);
      const baseContext = { campaign, player, client };
      const tooManySlots = Array.from(
        { length: GroupSuite.OverMaxProfiled },
        (unusedEntry, slotIdx) => ({
          index: slotIdx + GroupSuite.One,
          species: null,
          gender: null,
          ageBracket: null,
        }),
      );

      await assert.rejects(
        () => Director.planTurn(buildSoloPlanTurnOptions(baseContext, {
          encounterRoll: {
            triggered: false,
            forced: false,
            plausibilityRequired: false,
            targetKind: null,
            stance: null,
            slots: [],
            additionalCount: GroupSuite.Zero,
          },
        })),
        { name: TypeError.name },
      );

      await assert.rejects(
        () => Director.planTurn(buildSoloPlanTurnOptions(baseContext, {
          encounterRoll: {
            ...Fixture.EncounterRollIdle,
            additionalCount: GroupSuite.NegativeOne,
          },
        })),
        { name: TypeError.name },
      );

      await assert.rejects(
        () => Director.planTurn(buildSoloPlanTurnOptions(baseContext, {
          encounterRoll: {
            ...Fixture.EncounterRollIdle,
            triggered: false,
            groupCount: GroupSuite.One,
            additionalCount: GroupSuite.One,
          },
        })),
        { name: RangeError.name },
      );

      await assert.rejects(
        () => Director.planTurn(buildSoloPlanTurnOptions(baseContext, {
          encounterRoll: {
            ...Fixture.EncounterRollIdle,
            triggered: true,
            forced: true,
            targetKind: Fixture.StrangerKind,
            stance: Fixture.StanceEnemy,
            groupCount: GroupSuite.MismatchGroupCount,
            additionalCount: GroupSuite.Zero,
          },
        })),
        { name: RangeError.name },
      );

      await assert.rejects(
        () => Director.planTurn(buildSoloPlanTurnOptions(baseContext, {
          encounterRoll: {
            ...Fixture.EncounterRollIdle,
            triggered: true,
            forced: true,
            targetKind: Fixture.StrangerKind,
            stance: Fixture.StanceEnemy,
            slots: tooManySlots,
            groupCount: GroupSuite.OverMaxProfiled,
            additionalCount: GroupSuite.Zero,
          },
        })),
        { name: RangeError.name },
      );

      assert.equal(calls.length, GroupSuite.Zero);
    } finally {
      store.close();
    }
  });

  it('includes crowd-remainder rules in both solo clauses and serializes groupCount and additionalCount', async () => {
    const { store, campaign, player } = createSoloWorld();
    try {
      const { client, calls } = createScriptedOpenRouterClient([{ text: Fixture.EmptyText }], store);
      const hugeRoll = EncounterRoller.rollSoloEncounter({
        mode: TurnMode.Encounter,
        sceneType: SceneType.Public,
        publicOdds: GroupSuite.Zero,
        privateOdds: GroupSuite.Zero,
        encounterConfig: {
          ...Fixture.EmptyTraitConfig,
          groupSizeMin: GroupSuite.ThreeThousand,
          groupSizeMax: GroupSuite.ThreeThousand,
        },
        random: () => GroupSuite.Zero,
      });

      await Director.planTurn(buildSoloPlanTurnOptions({ campaign, player, client }, {
        mode: TurnMode.Encounter,
        encounterRoll: hugeRoll,
      }));

      assert.equal(calls.length, GroupSuite.One);
      const systemPrompt = calls[GroupSuite.Zero].payload.messages[GroupSuite.Zero].content;
      const plausibleStart = systemPrompt.indexOf(GroupSuite.PlausibleClauseMarker);
      const forcedStart = systemPrompt.indexOf(GroupSuite.ForcedClauseMarker);
      assert.equal(plausibleStart >= GroupSuite.Zero, true);
      assert.equal(forcedStart > plausibleStart, true);
      const plausibleClause = systemPrompt.slice(plausibleStart, forcedStart);
      const forcedClause = systemPrompt.slice(forcedStart);
      assert.equal(plausibleClause.includes(GroupSuite.AdditionalClauseMarker), true);
      assert.equal(plausibleClause.includes(GroupSuite.CrowdMarker), true);
      assert.equal(forcedClause.includes(GroupSuite.AdditionalClauseMarker), true);
      assert.equal(forcedClause.includes(GroupSuite.CrowdMarker), true);

      const userPrompt = calls[GroupSuite.Zero].payload.messages[GroupSuite.One].content;
      const sectionStart = userPrompt.indexOf(Fixture.EncounterRollHeader);
      assert.notEqual(sectionStart, GroupSuite.NegativeOne);
      const sectionBody = userPrompt.slice(sectionStart + Fixture.EncounterRollHeader.length);
      const rollLine = sectionBody.split(Fixture.LineSeparator)[GroupSuite.One];
      const parsedRoll = JSON.parse(rollLine);
      assert.equal(parsedRoll.groupCount, GroupSuite.ThreeThousand);
      assert.equal(parsedRoll.additionalCount, GroupSuite.ExpectedAdditionalForThreeThousand);
      assert.equal(parsedRoll.slots.length, GroupSuite.MaxProfiled);
    } finally {
      store.close();
    }
  });
});

describe('Explicit / NSFW active prompting and omitted <style> promotion (Freeuse World V2 Turn #2 fixture)', () => {
  const nsfwSuite = Object.freeze({
    CampaignTitle: 'Freeuse World V2',
    Premise:
      'In a vibrant, free-use world where sexual expression is openly embraced and integrated into daily life, mundane activities unfold amidst a backdrop of uninhibited intimacy.',
    StyleNotes: 'Playful and candid modern adult prose without euphemisms.',
    WorldDefaultModern: 'modern_day',
    PlayerSlug: 'frost',
    PlayerName: 'Frost',
    TimeMorning: 'Morning',
    PlaceSuburb: 'Suburb',
    LocationSuburb: 'Suburb (outdoors)',
    LocationKitchen: 'Kitchen (indoors)',
    FinishContentFilter: 'content_filter',
    StatusOk: 200,
    PromptTokens: 110,
    CompletionTokens: 35,
    CostUsd: 0.0011,
    RetryDelayZero: 0,
    ExpectedFadeToBlackDirectorMarker: 'Content ceiling (Fade to black): Never select <style>explicit</style>',
    ExpectedLogicNonExplicitMarker: 'neutral, clinical, non-graphic summary terms',
    ExcludedDirectorActiveExplicitMarker: 'Actively select <style>explicit</style>',
    ExpectedFadeToBlackProseMarker: 'Content ceiling (Fade to black): Keep romance and intimacy non-explicit',
    ExpectedProseNonExplicitMarker: 'WITHOUT sexually explicit, graphic, or anatomical detail',
    ExcludedDoNotFadeMarker: 'Name sexual anatomy, arousal, bodily fluids',
    ExpectedEmotionalStyleMarker: 'Unhurried, plain-spoken prose that gives weight and breathing room to what passes between people.',
    PlayerTurnTwoInput:
      'I stretch out of bed on a lazy Saturday morning, switch on the explicit morning news, grab coffee while listening to Mrs Wilson outside the fence, eat half a sandwich, and step out onto the suburban street toward the shopping center.',
    DirectorOmittedStyleXml: [
      '<scene changed="yes">Suburb (outdoors) | day 1 | Morning | public</scene>',
      '<duration>short</duration>',
      '<busy>sparse</busy>',
      '<setting>outdoors</setting>',
      '<place>Suburb (outdoors)</place>',
      '<fact key="news_broadcast_sex">The morning news broadcast features explicit sexual acts alongside regular reporting.</fact>',
      '<situation>Frost steps onto the sunny suburban sidewalk as Mrs Wilson catches her breath beside the backyard fence.</situation>',
      '<input>player</input>',
      '<encounter accepted="no"></encounter>',
      '<pacing>narrator_only</pacing>',
      '<narrator size="beat">Frost steps outside into the bright suburban street while Mrs Wilson leans back against her fence catching her breath and a couple across the lawn carries on openly in the morning sun.</narrator>',
    ].join('\n'),
    DirectorSameSceneOmittedStyleXml: [
      '<scene changed="no">Suburb (outdoors) | day 1 | Morning | public</scene>',
      '<duration>short</duration>',
      '<busy>sparse</busy>',
      '<setting>outdoors</setting>',
      '<situation>Frost lingers on the sidewalk chatting casually with Mrs Wilson over the fence.</situation>',
      '<input>player</input>',
      '<encounter accepted="no"></encounter>',
      '<pacing>narrator_only</pacing>',
      '<narrator size="beat">Mrs Wilson asks whether Frost is walking to the shopping center or driving.</narrator>',
    ].join('\n'),
    DirectorCombatStyleXml: [
      '<scene changed="yes">Suburb (outdoors) | day 1 | Morning | public</scene>',
      '<duration>short</duration>',
      '<busy>sparse</busy>',
      '<setting>outdoors</setting>',
      '<place>Suburb (outdoors)</place>',
      '<situation>A rogue drone dives down the suburban lane and forces Frost to dodge.</situation>',
      '<input>player</input>',
      '<encounter accepted="no"></encounter>',
      '<pacing>narrator_only</pacing>',
      '<narrator size="beat">A stray delivery drone veers straight toward Frost\'s shoulder and clips the mailbox.</narrator>',
      '<style>combat</style>',
    ].join('\n'),
    DirectorTensionStyleXml: [
      '<scene changed="yes">Suburb (outdoors) | day 1 | Morning | public</scene>',
      '<duration>short</duration>',
      '<busy>sparse</busy>',
      '<setting>outdoors</setting>',
      '<place>Suburb (outdoors)</place>',
      '<situation>Two unfamiliar inspectors pause at the driveway gate holding a sealed notice.</situation>',
      '<input>player</input>',
      '<encounter accepted="no"></encounter>',
      '<pacing>narrator_only</pacing>',
      '<narrator size="beat">An inspector taps the sealed notice against the fence post and waits for Frost to answer.</narrator>',
      '<style>tension</style>',
    ].join('\n'),
    NarratorProseInitial:
      'Sunlight hits the curb as you step out the front door; Mrs Wilson grins across the fence while sprinklers tick over the lawn.',
    NarratorProseRegenerated:
      'Warm morning air greets you on the porch while Mrs Wilson stretches languidly against the fence rails beside the sunlit driveway.',
    NarratorProseAlternate:
      'You pause beside the driveway gate as the street opens before you in the morning light.',
    ExpectedDirectorNsfwMarker: 'Content ceiling (Explicit / NSFW, active):',
    ExpectedDirectorConsentingAdultsMarker: 'strictly among consenting adult characters',
    ExpectedDirectorStyleDescMarker:
      '- explicit: active default when sexual activity is happening, an active NPC or cast member initiates or escalates into it, or explicit consenting-adult background ambience is part of the scene',
    ExpectedProseNsfwMarker:
      'Content ceiling (Explicit / NSFW, active): Write vivid, candid, uninhibited adult erotica among consenting adult characters.',
    ExpectedStageContentGuidancePrefix: 'Content guidance: Content ceiling (Explicit / NSFW, active):',
    ExcludedMinorsTriggerPattern: /\b(?:minors|children)\b/i,
    LineSeparator: '\n',
    ExplicitRuleX1Line:
      '- Once an intimate beat reaches its natural finish, transition smoothly into whatever fits the campaign premise and moment—conversation, daily routine, rest, or the next scene.',
    EmotionalRuleE1Line: '- Give serious moments full emotional weight and breathing room.',
    ExpectedExplicitStyleMarker: 'Write physical intimacy plainly and directly—naming bodies, arousal, fluids, touch, and acts',
    ExpectedExplicitStyleTailMarker:
      "Let rhythm follow the moment with lingering physical responsiveness and distinct, vocal character voices that match the world's mood.",
    ExpectedCombatStyleMarker: 'Crisp, kinetic blow-by-blow prose in short, punchy sentences',
    ExpectedTensionStyleMarker: 'Taut, economical prose with sharp timing',
    ExpectedGlossaryIntimacyMarker: 'World default: Intimacy',
    ExcludedPlainTextMarker: 'Plain, grounded everyday prose that matches the scale of what was just said',
    ExcludedExplicitOpenMarker: 'Content ceiling (Explicit, world-driven):',
    ExcludedExplicitOpenStyleDescMarker:
      '- explicit: sex is happening in the scene now, or an active NPC or cast member is initiating or escalating into it',
    MinorTermPattern: /\b(?:kid|kids|child|children|school|schools|teen|teens|teenager|teenagers|minor|minors)\b/i,
    RandomValues: Object.freeze([0.11, 0.37, 0.63, 0.89, 0.23, 0.51, 0.77, 0.41]),
    Zero: 0,
    One: 1,
    Two: 2,
    Three: 3,
    Four: 4,
    Five: 5,
  });

  /**
   * @param {ReadonlyArray<{type?: string, text: string, finishReason?: string}>} handlers
   * @param {SqliteStore} store
   * @returns {{client: OpenRouterClient, calls: Array<{payload: object}>}}
   * @throws {TypeError | RangeError | Error}
   */
  const createNsfwRefusalClient = (handlers, store) => {
    const queue = [...handlers];
    const calls = [];
    const encoder = new TextEncoder();
    const client = new OpenRouterClient({
      apiKeyProvider: () => Fixture.FakeApiKey,
      retryOptions: {
        delaysMs: [nsfwSuite.RetryDelayZero],
        wait: async () => {},
      },
      onSpend: (spendDto) => store.recordSpend(spendDto),
      fetchImpl: async (url, init) => {
        const wirePayload = JSON.parse(init.body);
        const payload = Array.isArray(wirePayload.messages)
          ? {
              ...wirePayload,
              messages: wirePayload.messages.map((messageEntry) => ({
                ...messageEntry,
                content: OpenRouterClient.flattenMessageContent(messageEntry.content),
              })),
            }
          : wirePayload;
        calls.push({ payload, wirePayload });
        const entry = queue.shift();
        if (entry === undefined) {
          throw new Error(`Unexpected NSFW test OpenRouter call at index ${calls.length - nsfwSuite.One}.`);
        }
        const finishReason = entry.finishReason ?? Fixture.FinishStop;
        const usage = {
          prompt_tokens: nsfwSuite.PromptTokens,
          completion_tokens: nsfwSuite.CompletionTokens,
          cost: nsfwSuite.CostUsd,
        };
        if (entry.type === Fixture.StreamEntryType) {
          const frames = [
            `data: ${JSON.stringify({ choices: [{ delta: { content: entry.text } }] })}\n\n`,
            `data: ${JSON.stringify({ choices: [{ delta: {}, finish_reason: finishReason }], usage })}\n\n`,
            Fixture.DoneFrame,
          ];
          const stream = new ReadableStream({
            /**
             * @param {ReadableStreamDefaultController} controller
             * @returns {void}
             */
            start(controller) {
              for (const frame of frames) {
                controller.enqueue(encoder.encode(frame));
              }
              controller.close();
            },
          });
          return new Response(stream, {
            status: nsfwSuite.StatusOk,
            headers: { [Fixture.ContentTypeHeader]: Fixture.ContentTypeSse },
          });
        }
        return new Response(
          JSON.stringify({
            choices: [{ message: { content: entry.text }, finish_reason: finishReason }],
            usage,
          }),
          { status: nsfwSuite.StatusOk, headers: { [Fixture.ContentTypeHeader]: Fixture.ContentTypeJson } },
        );
      },
    });
    return { client, calls };
  };

  /**
   * @param {ReadonlyArray<number>} sequence
   * @returns {() => number}
   */
  const createCyclicRandom = (sequence) => {
    let cursor = nsfwSuite.Zero;
    return () => {
      const value = sequence[cursor % sequence.length];
      cursor += nsfwSuite.One;
      return value;
    };
  };

  /**
   * @param {{contentCeiling?: string, location?: string, pinnedStyle?: string | null}} [options]
   * @returns {{store: SqliteStore, campaign: object}}
   * @throws {Error}
   */
  const createFreeuseSuburbWorld = (options = {}) => {
    const {
      contentCeiling = ContentCeiling.ExplicitNsfw,
      location = Fixture.EmptyText,
      pinnedStyle = null,
    } = options;
    const store = createSoloStore();
    const campaign = store.createCampaign({
      title: nsfwSuite.CampaignTitle,
      premise: nsfwSuite.Premise,
      styleNotes: nsfwSuite.StyleNotes,
      campaignType: CampaignType.Solo,
      contentCeiling,
      worldDefault: nsfwSuite.WorldDefaultModern,
      ambienceCadence: AmbienceCadence.Steady,
      encounterPublicOdds: nsfwSuite.Zero,
      encounterPrivateOdds: nsfwSuite.Zero,
      timeRollOdds: nsfwSuite.Zero,
    });
    const player = store.createCharacter(campaign.id, {
      slug: nsfwSuite.PlayerSlug,
      name: nsfwSuite.PlayerName,
      isPlayer: true,
    });
    const updated = store.updateCampaign(campaign.id, {
      playerCharacterId: player.id,
      sceneState: {
        ...campaign.sceneState,
        sceneNumber: nsfwSuite.One,
        day: nsfwSuite.One,
        timeLabel: nsfwSuite.TimeMorning,
        location,
        sceneType: SceneType.Public,
        busyLevel: location.length > nsfwSuite.Zero ? BusyLevel.Sparse : null,
        setting: location.length > nsfwSuite.Zero ? SceneSetting.Outdoors : null,
        placeType: location.length > nsfwSuite.Zero ? nsfwSuite.PlaceSuburb : null,
        presentIds: [player.id],
        style: SceneStyle.None,
        pinnedStyle,
      },
    });
    return { store, campaign: updated };
  };

  it('promotes omitted <style> to explicit on explicit_nsfw (Freeuse World V2 Turn #2), deals explicit adult Suburb strokes, and preserves behavior across regenerateLastTurn and deleteLastTurnPair', async () => {
    const { store, campaign } = createFreeuseSuburbWorld();
    try {
      assert.equal(campaign.worldDefaultExplicit, true);
      const suburbPool = campaign.streetLifePools.find((pool) => pool.label === nsfwSuite.PlaceSuburb);
      assert.ok(suburbPool);

      const { client, calls } = createScriptedOpenRouterClient([
        { text: nsfwSuite.DirectorOmittedStyleXml },
        buildNarrationStream(nsfwSuite.NarratorProseInitial),
        { text: nsfwSuite.DirectorOmittedStyleXml },
        buildNarrationStream(nsfwSuite.NarratorProseRegenerated),
      ], store);
      const { throwingScribe, throwingPedant } = createForbiddenSoloServices();
      const engine = new TurnEngine({
        store,
        client,
        scribeService: throwingScribe,
        pedantService: throwingPedant,
        random: createCyclicRandom(nsfwSuite.RandomValues),
        modelCatalog: createCatalogStub(),
      });

      const turnResult = await engine.runTurn({
        campaignId: campaign.id,
        text: nsfwSuite.PlayerTurnTwoInput,
      });

      assert.equal(turnResult.sceneState.style, SceneStyle.Explicit);
      assert.equal(turnResult.sceneState.pinnedStyle, null);
      assert.equal(turnResult.sceneState.placeType, nsfwSuite.PlaceSuburb);
      assert.equal(turnResult.plan.ambienceGuard, StreetLifeDealer.GuardReason.Ok);
      assert.equal(turnResult.plan.dealtStreetLife.length, nsfwSuite.Five);
      for (const stroke of turnResult.plan.dealtStreetLife) {
        assert.equal(suburbPool.lines.includes(stroke), true);
        assert.equal(nsfwSuite.MinorTermPattern.test(stroke), false);
      }

      const directorSystem = calls[nsfwSuite.Zero].payload.messages[nsfwSuite.Zero].content;
      assert.equal(directorSystem.includes(nsfwSuite.ExpectedDirectorNsfwMarker), true);
      assert.equal(directorSystem.includes(nsfwSuite.ExpectedDirectorConsentingAdultsMarker), true);
      assert.equal(nsfwSuite.ExcludedMinorsTriggerPattern.test(directorSystem), false);
      assert.equal(directorSystem.includes(nsfwSuite.ExpectedDirectorStyleDescMarker), true);
      assert.equal(directorSystem.includes(nsfwSuite.ExcludedExplicitOpenMarker), false);
      assert.equal(directorSystem.includes(nsfwSuite.ExcludedExplicitOpenStyleDescMarker), false);

      const composerSystem = calls[nsfwSuite.One].payload.messages[nsfwSuite.Zero].content;
      assert.equal(composerSystem.includes(nsfwSuite.ExpectedProseNsfwMarker), true);
      const composerCeilingLine = composerSystem
        .split(nsfwSuite.LineSeparator)
        .find((line) => line.includes(nsfwSuite.ExpectedProseNsfwMarker));
      assert.ok(composerCeilingLine);
      assert.equal(nsfwSuite.ExcludedMinorsTriggerPattern.test(composerCeilingLine), false);
      assert.equal(composerSystem.includes(nsfwSuite.ExpectedGlossaryIntimacyMarker), true);
      assert.equal(composerSystem.includes(nsfwSuite.ExcludedExplicitOpenMarker), false);

      const composerUser = NarratorMessageShape.finalUserContent(calls[nsfwSuite.One].payload.messages);
      assert.equal(composerUser.includes(nsfwSuite.ExpectedExplicitStyleMarker), true);
      assert.equal(composerUser.includes(nsfwSuite.ExpectedExplicitStyleTailMarker), true);
      assert.equal(composerUser.includes(nsfwSuite.ExpectedStageContentGuidancePrefix), true);
      assert.equal(composerUser.includes(nsfwSuite.ExcludedPlainTextMarker), false);

      const regenResult = await engine.regenerateLastTurn({ campaignId: campaign.id });
      assert.equal(regenResult.sceneState.style, SceneStyle.Explicit);
      assert.equal(regenResult.sceneState.pinnedStyle, null);
      assert.equal(regenResult.assistantTurn.beats[nsfwSuite.Zero].text, nsfwSuite.NarratorProseRegenerated);

      const regenDirectorSystem = calls[nsfwSuite.Two].payload.messages[nsfwSuite.Zero].content;
      assert.equal(regenDirectorSystem.includes(nsfwSuite.ExpectedDirectorNsfwMarker), true);
      assert.equal(regenDirectorSystem.includes(nsfwSuite.ExpectedDirectorStyleDescMarker), true);

      const regenComposerUser = NarratorMessageShape.finalUserContent(calls[nsfwSuite.Three].payload.messages);
      assert.equal(regenComposerUser.includes(nsfwSuite.ExpectedExplicitStyleMarker), true);
      assert.equal(regenComposerUser.includes(nsfwSuite.ExcludedPlainTextMarker), false);

      engine.deleteLastTurnPair({ campaignId: campaign.id });
      const rolledBack = store.getCampaign(campaign.id);
      assert.equal(store.listTurns(campaign.id).items.length, nsfwSuite.Zero);
      assert.equal(rolledBack.sceneState.style, SceneStyle.None);
      assert.equal(rolledBack.sceneState.placeType, null);
      assert.equal(rolledBack.sceneState.dealtStreetLife.length, nsfwSuite.Zero);
    } finally {
      store.close();
    }
  });

  it('preserves purposeful non-none Director styles (combat, tension), player-pinned none on explicit_nsfw, and keeps explicit_open omitted <style> as none', async () => {
    const combatWorld = createFreeuseSuburbWorld();
    try {
      const { client, calls } = createScriptedOpenRouterClient([
        { text: nsfwSuite.DirectorCombatStyleXml },
        buildNarrationStream(nsfwSuite.NarratorProseAlternate),
      ], combatWorld.store);
      const { throwingScribe, throwingPedant } = createForbiddenSoloServices();
      const engine = new TurnEngine({
        store: combatWorld.store,
        client,
        scribeService: throwingScribe,
        pedantService: throwingPedant,
        modelCatalog: createCatalogStub(),
      });
      const combatTurn = await engine.runTurn({
        campaignId: combatWorld.campaign.id,
        text: nsfwSuite.PlayerTurnTwoInput,
      });
      assert.equal(combatTurn.sceneState.style, SceneStyle.Combat);
      const combatUser = NarratorMessageShape.finalUserContent(calls[nsfwSuite.One].payload.messages);
      assert.equal(combatUser.includes(nsfwSuite.ExpectedCombatStyleMarker), true);
      assert.equal(combatUser.includes(nsfwSuite.ExpectedExplicitStyleMarker), false);
    } finally {
      combatWorld.store.close();
    }

    const tensionWorld = createFreeuseSuburbWorld();
    try {
      const { client, calls } = createScriptedOpenRouterClient([
        { text: nsfwSuite.DirectorTensionStyleXml },
        buildNarrationStream(nsfwSuite.NarratorProseAlternate),
      ], tensionWorld.store);
      const { throwingScribe, throwingPedant } = createForbiddenSoloServices();
      const engine = new TurnEngine({
        store: tensionWorld.store,
        client,
        scribeService: throwingScribe,
        pedantService: throwingPedant,
        modelCatalog: createCatalogStub(),
      });
      const tensionTurn = await engine.runTurn({
        campaignId: tensionWorld.campaign.id,
        text: nsfwSuite.PlayerTurnTwoInput,
      });
      assert.equal(tensionTurn.sceneState.style, SceneStyle.Tension);
      const tensionUser = NarratorMessageShape.finalUserContent(calls[nsfwSuite.One].payload.messages);
      assert.equal(tensionUser.includes(nsfwSuite.ExpectedTensionStyleMarker), true);
      assert.equal(tensionUser.includes(nsfwSuite.ExpectedExplicitStyleMarker), false);
    } finally {
      tensionWorld.store.close();
    }

    const pinnedNoneWorld = createFreeuseSuburbWorld({
      location: nsfwSuite.LocationSuburb,
      pinnedStyle: SceneStyle.None,
    });
    try {
      const { client, calls } = createScriptedOpenRouterClient([
        { text: nsfwSuite.DirectorSameSceneOmittedStyleXml },
        buildNarrationStream(nsfwSuite.NarratorProseAlternate),
      ], pinnedNoneWorld.store);
      const { throwingScribe, throwingPedant } = createForbiddenSoloServices();
      const engine = new TurnEngine({
        store: pinnedNoneWorld.store,
        client,
        scribeService: throwingScribe,
        pedantService: throwingPedant,
        modelCatalog: createCatalogStub(),
      });
      const pinnedTurn = await engine.runTurn({
        campaignId: pinnedNoneWorld.campaign.id,
        text: nsfwSuite.PlayerTurnTwoInput,
      });
      assert.equal(pinnedTurn.sceneState.style, SceneStyle.None);
      assert.equal(pinnedTurn.sceneState.pinnedStyle, SceneStyle.None);
      const pinnedUser = NarratorMessageShape.finalUserContent(calls[nsfwSuite.One].payload.messages);
      assert.equal(pinnedUser.includes(nsfwSuite.ExcludedPlainTextMarker), true);
      assert.equal(pinnedUser.includes(nsfwSuite.ExpectedExplicitStyleMarker), false);
    } finally {
      pinnedNoneWorld.store.close();
    }

    const explicitOpenWorld = createFreeuseSuburbWorld({
      contentCeiling: ContentCeiling.ExplicitOpen,
    });
    try {
      const { client, calls } = createScriptedOpenRouterClient([
        { text: nsfwSuite.DirectorOmittedStyleXml },
        buildNarrationStream(nsfwSuite.NarratorProseAlternate),
      ], explicitOpenWorld.store);
      const { throwingScribe, throwingPedant } = createForbiddenSoloServices();
      const engine = new TurnEngine({
        store: explicitOpenWorld.store,
        client,
        scribeService: throwingScribe,
        pedantService: throwingPedant,
        modelCatalog: createCatalogStub(),
      });
      const openTurn = await engine.runTurn({
        campaignId: explicitOpenWorld.campaign.id,
        text: nsfwSuite.PlayerTurnTwoInput,
      });
      assert.equal(openTurn.sceneState.style, SceneStyle.None);
      const openUser = NarratorMessageShape.finalUserContent(calls[nsfwSuite.One].payload.messages);
      assert.equal(openUser.includes(nsfwSuite.ExcludedPlainTextMarker), true);
      assert.equal(openUser.includes(nsfwSuite.ExpectedExplicitStyleMarker), false);
    } finally {
      explicitOpenWorld.store.close();
    }
  });

  it('downgrades ExplicitNsfw ceiling and explicit style sheet to FadeToBlack + emotional on Solo content_filter nonExplicitRetry', async () => {
    const { store, campaign } = createFreeuseSuburbWorld();
    try {
      store.updateCampaign(campaign.id, { refusalPolicy: RefusalPolicy.NonExplicitThenFallback });
      const { client, calls } = createNsfwRefusalClient([
        { text: Fixture.EmptyText, finishReason: nsfwSuite.FinishContentFilter },
        { text: nsfwSuite.DirectorOmittedStyleXml },
        { ...buildNarrationStream(Fixture.EmptyText), finishReason: nsfwSuite.FinishContentFilter },
        buildNarrationStream(nsfwSuite.NarratorProseInitial),
      ], store);
      const { throwingScribe, throwingPedant } = createForbiddenSoloServices();
      const engine = new TurnEngine({
        store,
        client,
        scribeService: throwingScribe,
        pedantService: throwingPedant,
        random: createCyclicRandom(nsfwSuite.RandomValues),
        modelCatalog: createCatalogStub(),
      });

      const result = await engine.runTurn({
        campaignId: campaign.id,
        text: nsfwSuite.PlayerTurnTwoInput,
      });

      assert.equal(calls.length, nsfwSuite.Four);
      assert.equal(result.assistantTurn.beats[nsfwSuite.Zero].text, nsfwSuite.NarratorProseInitial);

      const directorRetrySystem = calls[nsfwSuite.One].payload.messages[nsfwSuite.Zero].content;
      assert.equal(directorRetrySystem.includes(nsfwSuite.ExpectedFadeToBlackDirectorMarker), true);
      assert.equal(directorRetrySystem.includes(nsfwSuite.ExpectedLogicNonExplicitMarker), true);
      assert.equal(directorRetrySystem.includes(nsfwSuite.ExcludedDirectorActiveExplicitMarker), false);
      assert.equal(directorRetrySystem.includes(nsfwSuite.ExpectedDirectorNsfwMarker), false);

      const composerRetrySystem = calls[nsfwSuite.Three].payload.messages[nsfwSuite.Zero].content;
      assert.equal(composerRetrySystem.includes(nsfwSuite.ExpectedFadeToBlackProseMarker), true);
      assert.equal(composerRetrySystem.includes(nsfwSuite.ExpectedProseNonExplicitMarker), true);
      assert.equal(composerRetrySystem.includes(nsfwSuite.ExcludedDoNotFadeMarker), false);

      const composerRetryUser = NarratorMessageShape.finalUserContent(calls[nsfwSuite.Three].payload.messages);
      assert.equal(composerRetryUser.includes(nsfwSuite.ExpectedEmotionalStyleMarker), true);
      assert.equal(composerRetryUser.includes(nsfwSuite.ExpectedExplicitStyleMarker), false);
      assert.equal(composerRetryUser.includes(nsfwSuite.ExpectedStageContentGuidancePrefix), false);
      assert.equal(composerRetryUser.includes(nsfwSuite.ExplicitRuleX1Line), false);
      assert.equal(composerRetryUser.includes(nsfwSuite.EmotionalRuleE1Line), true);
    } finally {
      store.close();
    }
  });

  it('preserves Inspector pinnedStyle none across scene-changing regenerateLastTurn while clearing stale pinnedStyle none on normal scene change', async () => {
    const regenWorld = createFreeuseSuburbWorld();
    try {
      const { client, calls } = createScriptedOpenRouterClient([
        { text: nsfwSuite.DirectorOmittedStyleXml },
        buildNarrationStream(nsfwSuite.NarratorProseInitial),
        { text: nsfwSuite.DirectorOmittedStyleXml },
        buildNarrationStream(nsfwSuite.NarratorProseRegenerated),
      ], regenWorld.store);
      const { throwingScribe, throwingPedant } = createForbiddenSoloServices();
      const engine = new TurnEngine({
        store: regenWorld.store,
        client,
        scribeService: throwingScribe,
        pedantService: throwingPedant,
        random: createCyclicRandom(nsfwSuite.RandomValues),
        modelCatalog: createCatalogStub(),
      });

      const initialTurn = await engine.runTurn({
        campaignId: regenWorld.campaign.id,
        text: nsfwSuite.PlayerTurnTwoInput,
      });
      assert.equal(initialTurn.sceneState.style, SceneStyle.Explicit);
      assert.equal(initialTurn.sceneState.pinnedStyle, null);

      regenWorld.store.updateCampaign(regenWorld.campaign.id, {
        sceneState: {
          ...initialTurn.sceneState,
          pinnedStyle: SceneStyle.None,
        },
      });

      const regenTurn = await engine.regenerateLastTurn({ campaignId: regenWorld.campaign.id });
      assert.equal(regenTurn.sceneState.pinnedStyle, SceneStyle.None);
      assert.equal(regenTurn.sceneState.style, SceneStyle.None);
      assert.equal(regenWorld.store.getCampaign(regenWorld.campaign.id).sceneState.pinnedStyle, SceneStyle.None);

      const regenComposerUser = NarratorMessageShape.finalUserContent(calls[nsfwSuite.Three].payload.messages);
      assert.equal(regenComposerUser.includes(nsfwSuite.ExcludedPlainTextMarker), true);
      assert.equal(regenComposerUser.includes(nsfwSuite.ExpectedExplicitStyleMarker), false);
    } finally {
      regenWorld.store.close();
    }

    const normalSceneChangeWorld = createFreeuseSuburbWorld({
      location: nsfwSuite.LocationKitchen,
      pinnedStyle: SceneStyle.None,
    });
    try {
      const { client, calls } = createScriptedOpenRouterClient([
        { text: nsfwSuite.DirectorOmittedStyleXml },
        buildNarrationStream(nsfwSuite.NarratorProseInitial),
      ], normalSceneChangeWorld.store);
      const { throwingScribe, throwingPedant } = createForbiddenSoloServices();
      const engine = new TurnEngine({
        store: normalSceneChangeWorld.store,
        client,
        scribeService: throwingScribe,
        pedantService: throwingPedant,
        random: createCyclicRandom(nsfwSuite.RandomValues),
        modelCatalog: createCatalogStub(),
      });

      const movedTurn = await engine.runTurn({
        campaignId: normalSceneChangeWorld.campaign.id,
        text: nsfwSuite.PlayerTurnTwoInput,
      });
      assert.equal(movedTurn.sceneState.pinnedStyle, null);
      assert.equal(movedTurn.sceneState.style, SceneStyle.Explicit);
      const movedComposerUser = NarratorMessageShape.finalUserContent(calls[nsfwSuite.One].payload.messages);
      assert.equal(movedComposerUser.includes(nsfwSuite.ExpectedExplicitStyleMarker), true);
      assert.equal(movedComposerUser.includes(nsfwSuite.ExcludedPlainTextMarker), false);
    } finally {
      normalSceneChangeWorld.store.close();
    }
  });
});

describe('Solo Director and Solo Narrator worldDirection and custom content guidance', () => {
  const soloWdSuite = Object.freeze({
    Zero: 0,
    One: 1,
    CampaignId: 'camp-solo-wd-1',
    Premise: 'A sunlit coastal town where everyone knows everyone.',
    StyleNotes: 'Warm everyday prose.',
    WorldDirection: '  Locals initiate casually and keep small talk practical while acting.  ',
    BlankWorldDirection: '   ',
    CustomDirectorGuidance: 'Stage every explicit local interaction directly inside <narrator>.',
    CustomProseGuidance: 'Keep explicit sensory wording direct, casual, and un-euphemistic.',
    ExpectedWorldDirHeader: 'WORLD DIRECTION:\nLocals initiate casually and keep small talk practical while acting.',
    WorldDirHeaderPrefix: 'WORLD DIRECTION:',
    StyleNotesHeaderPrefix: 'STYLE NOTES:',
    CurrentSceneStatePrefix: 'CURRENT SCENE STATE',
    ExpectedWorldDirToneLine: 'World direction: Locals initiate casually and keep small talk practical while acting.',
    TurnInput: 'I walk down to the pier bakery.',
    LocationPier: 'Pier Bakery',
    TimeMorning: 'Morning',
    DirectorModel: 'openrouter/solo-director-wd',
    DirectorReplyXml: [
      '<scene changed="no">Pier Bakery | day 1 | Morning | public</scene>',
      '<duration>short</duration>',
      '<busy>sparse</busy>',
      '<setting>indoors</setting>',
      '<situation>The baker slides a warm tray onto the counter.</situation>',
      '<input>player</input>',
      '<encounter accepted="no"></encounter>',
      '<pacing>narrator_only</pacing>',
      '<narrator size="beat">The baker grins over the pastry rack and invites you behind the counter.</narrator>',
      '<style>explicit</style>',
    ].join('\n'),
    FinishContentFilter: 'content_filter',
    EmptyText: '',
  });

  it('Solo Director injects WORLD DIRECTION immediately after STYLE NOTES, uses ExplicitNsfwDirectorFramingLine and custom directorContentGuidance, and drops custom guidance on nonExplicitRetry', async () => {
    const capturedCalls = [];
    const stubClient = {
      complete: async (request) => {
        capturedCalls.push(request);
        if (capturedCalls.length === soloWdSuite.One) {
          return { text: soloWdSuite.EmptyText, finishReason: soloWdSuite.FinishContentFilter, spendId: null };
        }
        return { text: soloWdSuite.DirectorReplyXml, spendId: null };
      },
    };
    const preState = {
      sceneNumber: soloWdSuite.One,
      day: soloWdSuite.One,
      timeLabel: soloWdSuite.TimeMorning,
      location: soloWdSuite.LocationPier,
      sceneType: SceneType.Public,
      busyLevel: BusyLevel.Sparse,
      setting: SceneSetting.Indoors,
      presentIds: [],
      remoteIds: [],
      offscreenNotes: {},
      style: SceneStyle.None,
      facts: [],
    };
    const idleSoloRoll = {
      triggered: false,
      forced: false,
      plausibilityRequired: true,
      targetKind: null,
      stance: null,
      slots: [],
      groupCount: soloWdSuite.Zero,
      additionalCount: soloWdSuite.Zero,
    };

    await Director.planTurn({
      campaign: {
        id: soloWdSuite.CampaignId,
        campaignType: CampaignType.Solo,
        premise: soloWdSuite.Premise,
        styleNotes: soloWdSuite.StyleNotes,
        worldDirection: soloWdSuite.WorldDirection,
        contentCeiling: ContentCeiling.ExplicitNsfw,
        directorContentGuidance: soloWdSuite.CustomDirectorGuidance,
        encounterConfig: EncounterConfig.fromObject({}).toObject(),
      },
      characters: [],
      preState,
      turnInput: soloWdSuite.TurnInput,
      mode: TurnMode.Normal,
      encounterRoll: idleSoloRoll,
      refusalPolicy: RefusalPolicy.NonExplicitOnly,
      model: soloWdSuite.DirectorModel,
      client: stubClient,
    });

    assert.equal(capturedCalls.length, soloWdSuite.One + soloWdSuite.One);
    const firstSystem = capturedCalls[soloWdSuite.Zero].messages[soloWdSuite.Zero].content;
    const firstUser = capturedCalls[soloWdSuite.Zero].messages[soloWdSuite.One].content;
    assert.equal(firstSystem.includes(Director.Settings.WorldDirectionRule), true);
    assert.equal(firstSystem.includes(ContentGuidance.Settings.ExplicitNsfwDirectorFramingLine), true);
    assert.equal(firstSystem.includes(soloWdSuite.CustomDirectorGuidance), true);
    assert.equal(firstSystem.includes(soloWdSuite.ExpectedWorldDirHeader), true);
    const styleIdx = firstSystem.indexOf(soloWdSuite.StyleNotesHeaderPrefix);
    const worldDirIdx = firstSystem.indexOf(soloWdSuite.WorldDirHeaderPrefix);
    assert.equal(styleIdx >= soloWdSuite.Zero && styleIdx < worldDirIdx, true);
    assert.equal(firstUser.includes(soloWdSuite.CurrentSceneStatePrefix), true);

    const retrySystem = capturedCalls[soloWdSuite.One].messages[soloWdSuite.Zero].content;
    assert.equal(retrySystem.includes(ContentGuidance.Settings.LogicFramingLine), true);
    assert.equal(retrySystem.includes(ContentGuidance.Settings.ExplicitNsfwDirectorFramingLine), false);
    assert.equal(retrySystem.includes(soloWdSuite.CustomDirectorGuidance), false);
    assert.equal(
      retrySystem.includes(ContentGuidance.Settings.DirectorCeilingRules[ContentCeiling.FadeToBlack]),
      true,
    );

    const blankCalls = [];
    await Director.planTurn({
      campaign: {
        id: soloWdSuite.CampaignId,
        campaignType: CampaignType.Solo,
        premise: soloWdSuite.Premise,
        styleNotes: soloWdSuite.StyleNotes,
        worldDirection: soloWdSuite.BlankWorldDirection,
        contentCeiling: ContentCeiling.ExplicitNsfw,
        encounterConfig: EncounterConfig.fromObject({}).toObject(),
      },
      characters: [],
      preState,
      turnInput: soloWdSuite.TurnInput,
      mode: TurnMode.Normal,
      encounterRoll: idleSoloRoll,
      model: soloWdSuite.DirectorModel,
      client: {
        complete: async (request) => {
          blankCalls.push(request);
          return { text: soloWdSuite.DirectorReplyXml, spendId: null };
        },
      },
    });
    assert.equal(blankCalls[soloWdSuite.Zero].messages[soloWdSuite.Zero].content.includes(soloWdSuite.WorldDirHeaderPrefix), false);
  });

  it('Solo Narrator injects World direction in Stage note, applies custom proseContentGuidance, and bypasses custom guidance on nonExplicitRetry', () => {
    const campaign = {
      id: soloWdSuite.CampaignId,
      premise: soloWdSuite.Premise,
      styleNotes: soloWdSuite.StyleNotes,
      worldDirection: soloWdSuite.WorldDirection,
      contentCeiling: ContentCeiling.ExplicitNsfw,
      proseContentGuidance: soloWdSuite.CustomProseGuidance,
    };
    const messages = Narrator.buildMessages({
      campaign,
      campaignType: CampaignType.Solo,
    });
    assert.equal(messages[soloWdSuite.Zero].content.includes(soloWdSuite.CustomProseGuidance), true);
    assert.equal(
      NarratorMessageShape.finalUserContent(messages).includes(soloWdSuite.ExpectedWorldDirToneLine),
      true,
    );

    const retryMessages = Narrator.buildMessages({
      campaign,
      campaignType: CampaignType.Solo,
      nonExplicitRetry: true,
    });
    assert.equal(retryMessages[soloWdSuite.Zero].content.includes(soloWdSuite.CustomProseGuidance), false);
    assert.equal(
      retryMessages[soloWdSuite.Zero].content.includes(
        ContentGuidance.Settings.ProseCeilingRules[ContentCeiling.FadeToBlack],
      ),
      true,
    );
  });

  it('Solo Director injects SESSION FOCUS after WORLD DIRECTION or STYLE NOTES, omits blank, and rejects non-string', async () => {
    const soloSessionSuite = Object.freeze({
      Zero: 0,
      One: 1,
      CampaignId: 'solo-session-focus-1',
      Location: 'Iron Bridge',
      Premise: 'An iron bridge across misty falls.',
      StyleNotes: 'Spare borderland realism.',
      WorldDirection: 'Travelers trade favors before silver.',
      SessionFocus: 'Track the missing surveyor across the gorge.',
      PaddedSessionFocus: '  Track the missing surveyor across the gorge.  ',
      BlankSessionFocus: '   ',
      InvalidSessionFocus: 123,
      TurnInput: 'Rowan checks the rope bolts.',
      DirectorModel: 'openrouter/solo-dir',
      StyleNotesHeader: 'STYLE NOTES:\n',
      DirectorReplyXml: [
        '<scene changed="no">Iron Bridge | day 1 | Morning | public</scene>',
        '<duration>short</duration>',
        '<busy>sparse</busy>',
        '<setting>outdoors</setting>',
        '<situation>Mist curls over the bridge planking.</situation>',
        '<input>player</input>',
        '<encounter accepted="no"></encounter>',
        '<pacing>narrator_only</pacing>',
        '<narrator size="beat">The bridge watchman points down the canyon trail.</narrator>',
        '<style>none</style>',
      ].join('\n'),
    });
    const preState = {
      sceneNumber: soloSessionSuite.One,
      day: soloSessionSuite.One,
      timeLabel: TimeOfDay.label(TimeOfDay.Morning),
      location: soloSessionSuite.Location,
      sceneType: SceneType.Public,
      presentIds: [],
      remoteIds: [],
      offscreenNotes: {},
      style: SceneStyle.None,
      pinnedStyle: null,
      facts: [],
    };
    const idleSoloRoll = {
      triggered: false,
      forced: false,
      plausibilityRequired: false,
      targetKind: null,
      stance: null,
      slots: [],
      groupCount: soloSessionSuite.Zero,
      additionalCount: soloSessionSuite.Zero,
    };

    const withDirCalls = [];
    await Director.planTurn({
      campaign: {
        id: soloSessionSuite.CampaignId,
        campaignType: CampaignType.Solo,
        premise: soloSessionSuite.Premise,
        styleNotes: soloSessionSuite.StyleNotes,
        worldDirection: soloSessionSuite.WorldDirection,
        sessionFocus: soloSessionSuite.PaddedSessionFocus,
        encounterConfig: EncounterConfig.fromObject({}).toObject(),
      },
      characters: [],
      preState,
      turnInput: soloSessionSuite.TurnInput,
      mode: TurnMode.Normal,
      encounterRoll: idleSoloRoll,
      model: soloSessionSuite.DirectorModel,
      client: {
        complete: async (request) => {
          withDirCalls.push(request);
          return { text: soloSessionSuite.DirectorReplyXml, spendId: null };
        },
      },
    });
    const withDirSystem = withDirCalls[soloSessionSuite.Zero].messages[soloSessionSuite.Zero].content;
    assert.equal(withDirSystem.includes(Director.Settings.SessionFocusRule), true);
    assert.equal(
      withDirSystem.indexOf(`${Director.Settings.SessionFocusHeader}${soloSessionSuite.SessionFocus}`) >
        withDirSystem.indexOf(`${Director.Settings.WorldDirectionHeader}${soloSessionSuite.WorldDirection}`),
      true,
    );

    const noWorldDirCalls = [];
    await Director.planTurn({
      campaign: {
        id: soloSessionSuite.CampaignId,
        campaignType: CampaignType.Solo,
        premise: soloSessionSuite.Premise,
        styleNotes: soloSessionSuite.StyleNotes,
        worldDirection: Fixture.EmptyText,
        sessionFocus: soloSessionSuite.SessionFocus,
        encounterConfig: EncounterConfig.fromObject({}).toObject(),
      },
      characters: [],
      preState,
      turnInput: soloSessionSuite.TurnInput,
      mode: TurnMode.Normal,
      encounterRoll: idleSoloRoll,
      model: soloSessionSuite.DirectorModel,
      client: {
        complete: async (request) => {
          noWorldDirCalls.push(request);
          return { text: soloSessionSuite.DirectorReplyXml, spendId: null };
        },
      },
    });
    const noWorldDirSystem = noWorldDirCalls[soloSessionSuite.Zero].messages[soloSessionSuite.Zero].content;
    assert.equal(
      noWorldDirSystem.indexOf(`${Director.Settings.SessionFocusHeader}${soloSessionSuite.SessionFocus}`) >
        noWorldDirSystem.indexOf(`${soloSessionSuite.StyleNotesHeader}${soloSessionSuite.StyleNotes}`),
      true,
    );

    const blankCalls = [];
    await Director.planTurn({
      campaign: {
        id: soloSessionSuite.CampaignId,
        campaignType: CampaignType.Solo,
        premise: soloSessionSuite.Premise,
        styleNotes: soloSessionSuite.StyleNotes,
        sessionFocus: soloSessionSuite.BlankSessionFocus,
        encounterConfig: EncounterConfig.fromObject({}).toObject(),
      },
      characters: [],
      preState,
      turnInput: soloSessionSuite.TurnInput,
      mode: TurnMode.Normal,
      encounterRoll: idleSoloRoll,
      model: soloSessionSuite.DirectorModel,
      client: {
        complete: async (request) => {
          blankCalls.push(request);
          return { text: soloSessionSuite.DirectorReplyXml, spendId: null };
        },
      },
    });
    assert.equal(
      blankCalls[soloSessionSuite.Zero].messages[soloSessionSuite.Zero].content.includes(
        Director.Settings.SessionFocusHeader,
      ),
      false,
    );

    await assert.rejects(
      () => Director.planTurn({
        campaign: {
          id: soloSessionSuite.CampaignId,
          campaignType: CampaignType.Solo,
          premise: soloSessionSuite.Premise,
          sessionFocus: soloSessionSuite.InvalidSessionFocus,
          encounterConfig: EncounterConfig.fromObject({}).toObject(),
        },
        characters: [],
        preState,
        turnInput: soloSessionSuite.TurnInput,
        mode: TurnMode.Normal,
        encounterRoll: idleSoloRoll,
        model: soloSessionSuite.DirectorModel,
        client: {
          complete: async () => ({ text: soloSessionSuite.DirectorReplyXml, spendId: null }),
        },
      }),
      TypeError,
    );
  });

  it('Solo TurnEngine routes custom Normal profile + global dials + P1/P2 rules and flips explicit profile while dropping proseSample on nonExplicitRetry', async () => {
    const soloRp43 = Object.freeze({
      Zero: 0,
      One: 1,
      Two: 2,
      LargeContext: 65536,
      CustomNoneText: 'Unadorned frontier trail prose with crisp pacing.',
      CustomExplicitText: 'Direct intimate frontier loft prose.',
      CustomEmotionalText: 'Quiet frontier lantern honesty.',
      CampaignSample: 'Timber rafters groaned under wet snow.',
      NoneSceneSample: 'Tin cups clinked on the scrubbed counter.',
      ExplicitSceneSample: 'Her breath warmed the hollow of his throat.',
      EmotionalSceneSample: 'Silence held while embers settled in the grate.',
      StyleAnchor: 'Cormac McCarthy',
      GenreFlavor: 'Frontier mystery',
      AvoidWords: 'suddenly, shivered',
      SessionFocus: 'Question the ferryman before the river freezes.',
      TurnText: 'Rowan asks the ferryman when the last barge crossed.',
      NarratorNormalReply: 'The ferryman spits over the rail and points upstream.',
      NarratorRetryReply: 'Quiet lantern glow steadies across the cabin wall.',
      RefusalText: 'I cannot fulfill that request.',
      FinishFilter: 'content_filter',
      RuleP1Marker: 'Match everyday moments with natural, proportional replies',
      RuleP2Marker: 'Show people engaged in their own ordinary tasks',
      RuleX1Marker: 'Once an intimate beat reaches its natural finish, transition smoothly',
      NormalDirectorReply: [
        '<scene changed="no">North Gate | day 1 | Morning | public</scene>',
        '<duration>short</duration>',
        '<busy>sparse</busy>',
        '<setting>outdoors</setting>',
        '<situation>The ferryman coils wet rope on the pier.</situation>',
        '<input>player</input>',
        '<encounter accepted="no"></encounter>',
        '<pacing>narrator_only</pacing>',
        '<narrator size="beat">The ferryman answers briefly about the dawn barge.</narrator>',
        '<style>none</style>',
      ].join('\n'),
      ExplicitDirectorReply: [
        '<scene changed="no">North Gate | day 1 | Morning | public</scene>',
        '<duration>short</duration>',
        '<busy>sparse</busy>',
        '<setting>outdoors</setting>',
        '<situation>Rain drums above the gatehouse overhang.</situation>',
        '<input>player</input>',
        '<encounter accepted="no"></encounter>',
        '<pacing>narrator_only</pacing>',
        '<narrator size="beat">Continue the intimate beat beside the lantern.</narrator>',
        '<style>explicit</style>',
      ].join('\n'),
    });

    const normalWorld = createSoloWorld();
    try {
      normalWorld.store.updateCampaign(normalWorld.campaign.id, {
        proseSample: soloRp43.CampaignSample,
        styleAnchor: soloRp43.StyleAnchor,
        proseDensity: ProseDensity.Dense,
        vocabularyRegister: VocabularyRegister.Hardboiled,
        showTell: ShowTell.DirectTell,
        povTightness: PovTightness.Tight,
        genreFlavor: soloRp43.GenreFlavor,
        avoidWords: soloRp43.AvoidWords,
        sessionFocus: soloRp43.SessionFocus,
        sceneStyleProfiles: {
          [SceneStyle.None]: {
            text: soloRp43.CustomNoneText,
            proseDensity: ProseDensity.Sparse,
            showTell: ShowTell.StrictShow,
            proseSample: soloRp43.NoneSceneSample,
          },
        },
      });
      const { client, calls } = createScriptedOpenRouterClient([
        { text: soloRp43.NormalDirectorReply },
        { type: Fixture.StreamEntryType, text: soloRp43.NarratorNormalReply },
      ], normalWorld.store);
      const engine = new TurnEngine({
        store: normalWorld.store,
        client,
        scribeService: normalWorld.throwingScribe,
        pedantService: normalWorld.throwingPedant,
        random: RandomSequence.of(Fixture.NoDraws),
        modelCatalog: createCatalogStub({
          [Fixture.ModelDirector]: soloRp43.LargeContext,
          [Fixture.ModelComposer]: soloRp43.LargeContext,
        }),
      });
      await engine.runTurn({ campaignId: normalWorld.campaign.id, text: soloRp43.TurnText });

      const directorSystem = calls[soloRp43.Zero].payload.messages[soloRp43.Zero].content;
      assert.equal(directorSystem.includes(`${Director.Settings.SessionFocusHeader}${soloRp43.SessionFocus}`), true);

      const narratorStage = NarratorMessageShape.stageNoteBody(
        NarratorMessageShape.finalUserContent(calls[soloRp43.One].payload.messages),
      );
      assert.equal(narratorStage.includes(soloRp43.CustomNoneText), true);
      assert.equal(narratorStage.includes(soloRp43.NoneSceneSample), true);
      assert.equal(narratorStage.includes(soloRp43.CampaignSample), false);
      assert.equal(narratorStage.includes(ProseDials.Settings.Descriptors.ProseDensity[ProseDensity.Sparse]), true);
      assert.equal(narratorStage.includes(ProseDials.Settings.Descriptors.ShowTell[ShowTell.StrictShow]), true);
      assert.equal(narratorStage.includes(ProseDials.Settings.Descriptors.VocabularyRegister[VocabularyRegister.Hardboiled]), true);
      assert.equal(narratorStage.includes(ProseDials.Settings.Descriptors.PovTightnessNarrator[PovTightness.Tight]), true);
      assert.equal(narratorStage.includes(soloRp43.RuleP1Marker), true);
      assert.equal(narratorStage.includes(soloRp43.RuleP2Marker), true);
    } finally {
      normalWorld.store.close();
    }

    const retryWorld = createSoloWorld();
    try {
      retryWorld.store.updateCampaign(retryWorld.campaign.id, {
        contentCeiling: ContentCeiling.ExplicitNsfw,
        refusalPolicy: RefusalPolicy.NonExplicitOnly,
        proseSample: soloRp43.CampaignSample,
        sceneStyleProfiles: {
          [SceneStyle.Explicit]: {
            text: soloRp43.CustomExplicitText,
            proseDensity: ProseDensity.Dense,
            showTell: ShowTell.DirectTell,
            proseSample: soloRp43.ExplicitSceneSample,
          },
          [SceneStyle.Emotional]: {
            text: soloRp43.CustomEmotionalText,
            proseDensity: ProseDensity.Sparse,
            showTell: ShowTell.StrictShow,
            proseSample: soloRp43.EmotionalSceneSample,
          },
        },
      });
      const { client, calls } = createScriptedOpenRouterClient([
        { text: soloRp43.ExplicitDirectorReply },
        { type: Fixture.StreamEntryType, text: soloRp43.RefusalText, finishReason: soloRp43.FinishFilter },
        { type: Fixture.StreamEntryType, text: soloRp43.NarratorRetryReply },
      ], retryWorld.store);
      const engine = new TurnEngine({
        store: retryWorld.store,
        client,
        scribeService: retryWorld.throwingScribe,
        pedantService: retryWorld.throwingPedant,
        random: RandomSequence.of(Fixture.NoDraws),
        modelCatalog: createCatalogStub({
          [Fixture.ModelDirector]: soloRp43.LargeContext,
          [Fixture.ModelComposer]: soloRp43.LargeContext,
        }),
      });
      await engine.runTurn({ campaignId: retryWorld.campaign.id, text: soloRp43.TurnText });

      const primaryStage = NarratorMessageShape.stageNoteBody(
        NarratorMessageShape.finalUserContent(calls[soloRp43.One].payload.messages),
      );
      const retryStage = NarratorMessageShape.stageNoteBody(
        NarratorMessageShape.finalUserContent(calls[soloRp43.Two].payload.messages),
      );
      assert.equal(primaryStage.includes(soloRp43.CustomExplicitText), true);
      assert.equal(primaryStage.includes(soloRp43.ExplicitSceneSample), true);
      assert.equal(primaryStage.includes(soloRp43.RuleX1Marker), true);
      assert.equal(retryStage.includes(soloRp43.CustomEmotionalText), true);
      assert.equal(retryStage.includes(soloRp43.CustomExplicitText), false);
      assert.equal(retryStage.includes(ProseDials.Settings.Descriptors.ProseDensity[ProseDensity.Sparse]), true);
      assert.equal(retryStage.includes(ProseDials.Settings.Descriptors.ShowTell[ShowTell.StrictShow]), true);
      assert.equal(retryStage.includes(soloRp43.ExplicitSceneSample), false);
      assert.equal(retryStage.includes(soloRp43.EmotionalSceneSample), false);
      assert.equal(retryStage.includes(soloRp43.CampaignSample), false);
      assert.equal(retryStage.includes(`${ToneBlock.Settings.Label.ContentGuidance}:`), false);
      assert.equal(retryStage.includes(soloRp43.RuleX1Marker), false);
    } finally {
      retryWorld.store.close();
    }
  });
});

const SOLO_RP44_TASK1_SUITE = Object.freeze({
  SuiteTitle: 'RP #44 Task 1: Solo Director present-only relationships and 4-facet cap',
  TestSoloDirectorScoping: 'keeps player <-> active/remote NPC and pre-Scribe subject-slug pairs, drops departed NPC and off-scene subject pairs, and caps active facets at pinned + 4',
  Zero: 0,
  One: 1,
  Four: 4,
  LargeContext: 32000,
  ActiveNpcHandle: 'sub-factor-vane',
  ActiveNpcName: 'Sub-Factor Vane',
  UnnamedNpcHandle: 'nameless-scout',
  UnnamedNpcAppearance: 'Cloaked scout watching the river beacon',
  EmptyText: '',
  RemoteNpcHandle: 'radio-scout',
  RemoteNpcName: 'Radio Scout',
  DepartedNpcHandle: 'old-porter',
  DepartedNpcName: 'Old Porter',
  OffsceneSubjectRef: 'brass-siphon',
  OffsceneSubjectName: 'Brass Siphon-Rig',
  BondActiveNpc: 'Wary trade counterpart at the locks.',
  BondPreScribeSubject: 'Heard Vane ran the northern barges before arrival.',
  BondUnnamedSubject: 'Recognizes the unnamed scout from the river beacon.',
  BondRemoteNpc: 'Relies on Scout for relay signals.',
  BondDepartedNpc: 'Owed the porter a lantern coin.',
  BondOffsceneSubject: 'Obsessed with keeping the siphon-rig pressurized.',
  PinnedFaintFacet: 'Pinned faint curiosity about Vane ledger marks.',
  DeepFacetOne: 'Deep respect for Vane lock timing.',
  DeepFacetTwo: 'Deep suspicion of Vane toll math.',
  DeepFacetThree: 'Deep wariness around Vane guards.',
  SteadyFacetKeep: 'Steady patience during canal talks.',
  FaintFacetDrop: 'Oldest faint irritation over wet boots.',
  TurnTextNamingDeparted: 'I ask Sub-Factor Vane whether Old Porter ever left the brass siphon key behind.',
  DirectorReply: [
    '<scene changed="no" day="1" time="Morning" location="North Gate" type="public"/>',
    '<situation>Canal ledger talk at the north gate.</situation>',
    '<narrator>Vane taps the ledger once and listens.</narrator>',
  ].join('\n'),
  NarratorReply: 'Sub-Factor Vane sets the brass ledger down beside the gatepost.',
});

describe(SOLO_RP44_TASK1_SUITE.SuiteTitle, () => {
  it(SOLO_RP44_TASK1_SUITE.TestSoloDirectorScoping, async () => {
    const suite = SOLO_RP44_TASK1_SUITE;
    const soloWorld = createSoloWorld();
    try {
      const { store, campaign, player } = soloWorld;
      store.createEncounterNpc(campaign.id, {
        handle: suite.ActiveNpcHandle,
        name: suite.ActiveNpcName,
      });
      store.createEncounterNpc(campaign.id, {
        handle: suite.UnnamedNpcHandle,
        name: suite.EmptyText,
        appearance: suite.UnnamedNpcAppearance,
      });
      const remoteNpc = store.createEncounterNpc(campaign.id, {
        handle: suite.RemoteNpcHandle,
        name: suite.RemoteNpcName,
      });
      const departedNpc = store.createEncounterNpc(campaign.id, {
        handle: suite.DepartedNpcHandle,
        name: suite.DepartedNpcName,
      });
      store.replaceEncounterNpcs(
        campaign.id,
        store.listAllEncounterNpcs(campaign.id).map((npc) => {
          if (npc.id === remoteNpc.id) {
            return { ...npc, presence: EncounterNpcPresence.Remote, active: false };
          }
          if (npc.id === departedNpc.id) {
            return { ...npc, presence: EncounterNpcPresence.Departed, active: false, leftTurnSeq: suite.One };
          }
          return npc;
        }),
      );

      const activePair = store.worldState.upsertRelationship(campaign.id, {
        fromKind: EntityRefKind.Character,
        fromRef: player.id,
        fromLabel: player.name,
        toKind: EntityRefKind.Npc,
        toRef: suite.ActiveNpcHandle,
        toLabel: suite.ActiveNpcName,
        bond: suite.BondActiveNpc,
        visibility: WorldStateVisibility.Public,
      });
      store.worldState.createFacet(campaign.id, activePair.id, {
        kind: RelationshipFacetKind.Likes,
        strength: RelationshipFacetStrength.Faint,
        text: suite.FaintFacetDrop,
        visibility: WorldStateVisibility.Public,
        pinned: false,
      });
      store.worldState.createFacet(campaign.id, activePair.id, {
        kind: RelationshipFacetKind.Respects,
        strength: RelationshipFacetStrength.Faint,
        text: suite.PinnedFaintFacet,
        visibility: WorldStateVisibility.Public,
        pinned: true,
      });
      store.worldState.createFacet(campaign.id, activePair.id, {
        kind: RelationshipFacetKind.Trusts,
        strength: RelationshipFacetStrength.Steady,
        text: suite.SteadyFacetKeep,
        visibility: WorldStateVisibility.Public,
        pinned: false,
      });
      for (const deepText of [suite.DeepFacetOne, suite.DeepFacetTwo, suite.DeepFacetThree]) {
        store.worldState.createFacet(campaign.id, activePair.id, {
          kind: RelationshipFacetKind.Distrusts,
          strength: RelationshipFacetStrength.Deep,
          text: deepText,
          visibility: WorldStateVisibility.Public,
          pinned: false,
        });
      }

      store.worldState.upsertRelationship(campaign.id, {
        fromKind: EntityRefKind.Character,
        fromRef: player.id,
        fromLabel: player.name,
        toKind: EntityRefKind.Subject,
        toRef: suite.ActiveNpcHandle,
        toLabel: suite.ActiveNpcName,
        bond: suite.BondPreScribeSubject,
        visibility: WorldStateVisibility.Public,
      });
      store.worldState.upsertRelationship(campaign.id, {
        fromKind: EntityRefKind.Character,
        fromRef: player.id,
        fromLabel: player.name,
        toKind: EntityRefKind.Subject,
        toRef: suite.UnnamedNpcHandle,
        toLabel: suite.UnnamedNpcHandle,
        bond: suite.BondUnnamedSubject,
        visibility: WorldStateVisibility.Public,
      });
      store.worldState.upsertRelationship(campaign.id, {
        fromKind: EntityRefKind.Character,
        fromRef: player.id,
        fromLabel: player.name,
        toKind: EntityRefKind.Npc,
        toRef: suite.RemoteNpcHandle,
        toLabel: suite.RemoteNpcName,
        bond: suite.BondRemoteNpc,
        visibility: WorldStateVisibility.Public,
      });
      store.worldState.upsertRelationship(campaign.id, {
        fromKind: EntityRefKind.Character,
        fromRef: player.id,
        fromLabel: player.name,
        toKind: EntityRefKind.Npc,
        toRef: suite.DepartedNpcHandle,
        toLabel: suite.DepartedNpcName,
        bond: suite.BondDepartedNpc,
        visibility: WorldStateVisibility.Public,
      });
      store.worldState.upsertRelationship(campaign.id, {
        fromKind: EntityRefKind.Npc,
        fromRef: suite.ActiveNpcHandle,
        fromLabel: suite.ActiveNpcName,
        toKind: EntityRefKind.Subject,
        toRef: suite.OffsceneSubjectRef,
        toLabel: suite.OffsceneSubjectName,
        bond: suite.BondOffsceneSubject,
        visibility: WorldStateVisibility.Public,
      });

      const { client, calls } = createScriptedOpenRouterClient([
        { text: suite.DirectorReply },
        { type: Fixture.StreamEntryType, text: suite.NarratorReply },
      ], store);
      const engine = new TurnEngine({
        store,
        client,
        scribeService: soloWorld.throwingScribe,
        pedantService: soloWorld.throwingPedant,
        random: RandomSequence.of(suite.MissDraws),
        modelCatalog: createCatalogStub({
          [Fixture.ModelDirector]: suite.LargeContext,
          [Fixture.ModelComposer]: suite.LargeContext,
        }),
      });

      await engine.runTurn({ campaignId: campaign.id, text: suite.TurnTextNamingDeparted });

      const directorSystem = calls[suite.Zero].payload.messages[suite.Zero].content;
      assert.equal(directorSystem.includes(suite.BondActiveNpc), true);
      assert.equal(directorSystem.includes(suite.BondPreScribeSubject), true);
      assert.equal(directorSystem.includes(suite.BondUnnamedSubject), true);
      assert.equal(directorSystem.includes(suite.BondRemoteNpc), true);
      assert.equal(directorSystem.includes(suite.BondDepartedNpc), false);
      assert.equal(directorSystem.includes(suite.BondOffsceneSubject), false);

      assert.equal(directorSystem.includes(suite.PinnedFaintFacet), true);
      assert.equal(directorSystem.includes(suite.DeepFacetOne), true);
      assert.equal(directorSystem.includes(suite.DeepFacetTwo), true);
      assert.equal(directorSystem.includes(suite.DeepFacetThree), true);
      assert.equal(directorSystem.includes(suite.SteadyFacetKeep), true);
      assert.equal(directorSystem.includes(suite.FaintFacetDrop), false);
      assert.equal(WorldStateSlice.Settings.DefaultMaxFacetsPerRelationship, suite.Four);
    } finally {
      soloWorld.store.close();
    }
  });
});

const RP44_TASK3_SOLO_CACHE_SUITE = Object.freeze({
  Zero: 0,
  One: 1,
  Two: 2,
  Three: 3,
  Four: 4,
  LargeContext: 128000,
  EphemeralControl: Object.freeze({ type: 'ephemeral' }),
  RelationshipsOpen: '<relationships>',
  SceneStateOpen: '<scene_state>',
  RelationshipsBlock: '<relationships>\nR1 | Rowan -> Mara: wary allies\n</relationships>',
  TurnOneText: 'Rowan inspects the harbor gate ledger.',
  TurnTwoText: 'Rowan asks the clerk about the night barge.',
  GateCorrectionText: 'Stay at the gatehouse and do not jump the clock.',
  GarbledDirectorReply: 'Let us narrate the clerk speaking without any XML tags.',
  DirectorReplyTurnOne: [
    '<scene changed="no">Salt Gate | day 1 | Morning | public</scene>',
    '<duration>short</duration>',
    '<busy>sparse</busy>',
    '<setting>outdoors</setting>',
    '<situation>Morning mist hangs over the harbor gate.</situation>',
    '<input>player</input>',
    '<encounter accepted="no"></encounter>',
    '<pacing>narrator_only</pacing>',
    '<narrator size="beat">The gate clerk taps the wet ledger and waits for Rowan.</narrator>',
    '<style>none</style>',
  ].join('\n'),
  DirectorReplyTurnTwo: [
    '<scene changed="yes">Harbor Pier | day 1 | Afternoon | public</scene>',
    '<duration>medium</duration>',
    '<busy>busy</busy>',
    '<setting>outdoors</setting>',
    '<situation>Barges creak along the afternoon pier.</situation>',
    '<input>player</input>',
    '<encounter accepted="no"></encounter>',
    '<pacing>narrator_only</pacing>',
    '<narrator size="beat">A dockhand points toward the black-hulled barge.</narrator>',
    '<style>none</style>',
  ].join('\n'),
  NarratorReplyOne: 'The gate clerk taps the wet ledger beside the lantern.',
  NarratorReplyTwo: 'Salt wind snaps across the pier as a dockhand points out the barge.',
  MissDraws: Object.freeze([0.99, 0.99, 0.99, 0.99]),
  TestSoloDirectorCaching: 'keeps Solo Director Zone 1 byte-identical across turns, gate_correction replans, FormatRepair retries, and empty-relationships whole-message caching',
  TestSoloNarratorCaching: 'keeps Solo Narrator Zone 1 byte-identical across consecutive turns while <scene_state> changes in Zone 2',
});

describe('RP #44 Task 3: Solo Director & Narrator Prompt Caching Prefix Invariance', () => {
  it(RP44_TASK3_SOLO_CACHE_SUITE.TestSoloDirectorCaching, async () => {
    const suite = RP44_TASK3_SOLO_CACHE_SUITE;
    const soloWorld = createSoloWorld();
    try {
      const { store, campaign, player } = soloWorld;
      const { client, calls } = createScriptedOpenRouterClient([
        { text: suite.DirectorReplyTurnOne },
        { text: suite.DirectorReplyTurnOne },
        { text: suite.GarbledDirectorReply },
        { text: suite.DirectorReplyTurnOne },
        { text: suite.DirectorReplyTurnOne },
      ], store);

      await Director.planTurn(buildSoloPlanTurnOptions(
        { campaign, player, client },
        {
          turnInput: suite.TurnOneText,
          relationshipsText: suite.RelationshipsBlock,
        },
      ));
      await Director.planTurn(buildSoloPlanTurnOptions(
        { campaign, player, client },
        {
          turnInput: suite.TurnTwoText,
          gateCorrection: suite.GateCorrectionText,
          relationshipsText: suite.RelationshipsBlock,
        },
      ));
      await Director.planTurn(buildSoloPlanTurnOptions(
        { campaign, player, client },
        {
          turnInput: suite.TurnOneText,
          relationshipsText: suite.RelationshipsBlock,
        },
      ));
      await Director.planTurn(buildSoloPlanTurnOptions(
        { campaign, player, client },
        {
          turnInput: suite.TurnOneText,
        },
      ));

      assert.equal(calls.length, suite.Four + suite.One);
      const turnOneWire = calls[suite.Zero].wirePayload.messages[suite.Zero].content;
      const gateReplanWire = calls[suite.One].wirePayload.messages[suite.Zero].content;
      const garbledPrimaryWire = calls[suite.Two].wirePayload.messages[suite.Zero].content;
      const repairWire = calls[suite.Three].wirePayload.messages[suite.Zero].content;
      const noRelWire = calls[suite.Four].wirePayload.messages[suite.Zero].content;

      assert.equal(turnOneWire.length, suite.Two);
      assert.deepEqual(turnOneWire[suite.Zero].cache_control, suite.EphemeralControl);
      assert.deepEqual(turnOneWire[suite.Zero], gateReplanWire[suite.Zero]);
      assert.deepEqual(turnOneWire[suite.Zero], garbledPrimaryWire[suite.Zero]);
      assert.deepEqual(turnOneWire[suite.Zero], repairWire[suite.Zero]);
      assert.equal(turnOneWire[suite.One].text.trimStart().startsWith(suite.RelationshipsOpen), true);
      assert.equal(repairWire[suite.One].text.trimStart().startsWith(suite.RelationshipsOpen), true);
      assert.equal(noRelWire.length, suite.One);
      assert.deepEqual(noRelWire[suite.Zero], turnOneWire[suite.Zero]);
    } finally {
      soloWorld.store.close();
    }
  });

  it(RP44_TASK3_SOLO_CACHE_SUITE.TestSoloNarratorCaching, async () => {
    const suite = RP44_TASK3_SOLO_CACHE_SUITE;
    const soloWorld = createSoloWorld();
    try {
      const { store, campaign } = soloWorld;
      const { client, calls } = createScriptedOpenRouterClient([
        { text: suite.DirectorReplyTurnOne },
        { type: Fixture.StreamEntryType, text: suite.NarratorReplyOne },
        { text: suite.DirectorReplyTurnTwo },
        { type: Fixture.StreamEntryType, text: suite.NarratorReplyTwo },
      ], store);
      const engine = new TurnEngine({
        store,
        client,
        scribeService: soloWorld.throwingScribe,
        pedantService: soloWorld.throwingPedant,
        random: RandomSequence.of(suite.MissDraws),
        modelCatalog: createCatalogStub({
          [Fixture.ModelDirector]: suite.LargeContext,
          [Fixture.ModelComposer]: suite.LargeContext,
        }),
      });

      await engine.runTurn({ campaignId: campaign.id, text: suite.TurnOneText });
      await engine.runTurn({ campaignId: campaign.id, text: suite.TurnTwoText });

      assert.equal(calls.length, suite.Four);
      const narratorTurnOneWire = calls[suite.One].wirePayload.messages[suite.Zero].content;
      const narratorTurnTwoWire = calls[suite.Three].wirePayload.messages[suite.Zero].content;
      assert.equal(narratorTurnOneWire.length, suite.Two);
      assert.equal(narratorTurnTwoWire.length, suite.Two);
      assert.deepEqual(narratorTurnOneWire[suite.Zero].cache_control, suite.EphemeralControl);
      assert.deepEqual(narratorTurnOneWire[suite.Zero], narratorTurnTwoWire[suite.Zero]);
      assert.equal(narratorTurnOneWire[suite.One].text.trimStart().startsWith(suite.SceneStateOpen), true);
      assert.equal(narratorTurnTwoWire[suite.One].text.trimStart().startsWith(suite.SceneStateOpen), true);
      assert.notEqual(narratorTurnOneWire[suite.One].text, narratorTurnTwoWire[suite.One].text);
    } finally {
      soloWorld.store.close();
    }
  });
});
