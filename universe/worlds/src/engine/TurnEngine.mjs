import { randomUUID } from 'node:crypto';
import { ContentRefusalError } from '../openrouter/ContentRefusalError.mjs';
import { DegenerateOutputDetector } from '../openrouter/DegenerateOutputDetector.mjs';
import { DegenerateOutputError } from '../openrouter/DegenerateOutputError.mjs';
import { ProseRecoveryRunner } from '../openrouter/ProseRecoveryRunner.mjs';
import { RefusalDetector } from '../openrouter/RefusalDetector.mjs';
import { RefusalRouter } from '../openrouter/RefusalRouter.mjs';
import { RefusalStreamBuffer } from '../openrouter/RefusalStreamBuffer.mjs';
import { ReplyLog } from '../openrouter/ReplyLog.mjs';
import { ReplyLogAction } from '../openrouter/ReplyLogAction.mjs';
import { ReplyLogTurnStatus } from '../openrouter/ReplyLogTurnStatus.mjs';
import { ScribeCategory } from '../scribe/ScribeCategory.mjs';
import { ScribeIntakeAdapter } from '../scribe/ScribeIntakeAdapter.mjs';
import { ScribeKnowledge } from '../scribe/ScribeKnowledge.mjs';
import { ScribeLogCore } from '../scribe/ScribeLogCore.mjs';
import { ScribeReplay } from '../scribe/ScribeReplay.mjs';
import { ScribeText } from '../scribe/ScribeText.mjs';
import { AbortError } from '../store/AbortError.mjs';
import { CampaignModelSettings } from '../store/CampaignModelSettings.mjs';
import { CharacterCard } from '../store/CharacterCard.mjs';
import { ConflictError } from '../store/ConflictError.mjs';
import { PlainObjectCheck } from '../store/PlainObjectCheck.mjs';
import { SceneStyleProfile } from '../store/SceneStyleProfile.mjs';
import { WorldDefaults } from '../store/WorldDefaults.mjs';
import { AmbienceCadence } from '../store/enums/AmbienceCadence.mjs';
import { BusyLevel } from '../store/enums/BusyLevel.mjs';
import { CharacterTier } from '../store/enums/CharacterTier.mjs';
import { ContentCeiling } from '../store/enums/ContentCeiling.mjs';
import { EncounterNpcPresence } from '../store/enums/EncounterNpcPresence.mjs';
import { EntityRefKind } from '../store/enums/EntityRefKind.mjs';
import { FlashbackMode } from '../store/enums/FlashbackMode.mjs';
import { RefusalPolicy } from '../store/enums/RefusalPolicy.mjs';
import { RuleStage } from '../store/enums/RuleStage.mjs';
import { SceneSetting } from '../store/enums/SceneSetting.mjs';
import { SceneStyle } from '../store/enums/SceneStyle.mjs';
import { SceneType } from '../store/enums/SceneType.mjs';
import { SpeakerType } from '../store/enums/SpeakerType.mjs';
import { SpendStage } from '../store/enums/SpendStage.mjs';
import { TimeOfDay } from '../store/enums/TimeOfDay.mjs';
import { TurnMode } from '../store/enums/TurnMode.mjs';
import { TurnRole } from '../store/enums/TurnRole.mjs';
import { TurnSize } from '../store/enums/TurnSize.mjs';
import { CampaignKnowledgeDomains } from './CampaignKnowledgeDomains.mjs';
import { CampaignTypeProfile } from './CampaignTypeProfile.mjs';
import { CampaignHookRoster } from './CampaignHookRoster.mjs';
import { CastNameMatcher } from './CastNameMatcher.mjs';
import { CharacterBrain } from './CharacterBrain.mjs';
import { Clock } from './Clock.mjs';
import { Director } from './Director.mjs';
import { EncounterNpcRoster } from './EncounterNpcRoster.mjs';
import { EncounterRoller } from './EncounterRoller.mjs';
import { FlashbackSummarizer } from './FlashbackSummarizer.mjs';
import { PlayerBeatKind } from './enums/PlayerBeatKind.mjs';
import { GlossaryMatcher } from './GlossaryMatcher.mjs';
import { HistoryWindow } from './HistoryWindow.mjs';
import { Narrator } from './Narrator.mjs';
import { NarratorBeatSplitter } from './NarratorBeatSplitter.mjs';
import { PlayerMessageReader } from './PlayerMessageReader.mjs';
import { PlayerOverrules } from './PlayerOverrules.mjs';
import { PlayerSceneHeader } from './PlayerSceneHeader.mjs';
import { PrivateThoughts } from './PrivateThoughts.mjs';
import { RequestBudget } from './RequestBudget.mjs';
import { RuleLines } from './RuleLines.mjs';
import { SceneGate } from './SceneGate.mjs';
import { SceneRoster } from './SceneRoster.mjs';
import { SceneWants } from './SceneWants.mjs';
import { SpeakerLabel } from './SpeakerLabel.mjs';
import { StorySlice } from './StorySlice.mjs';
import { StreetLifeDealer } from './StreetLifeDealer.mjs';
import { WitnessFilter } from './WitnessFilter.mjs';
import { WorldStateSlice } from './WorldStateSlice.mjs';

export class TurnEngine {
  static #FailedInfix = ' failed: ';
  static #EmptyNarrationSuffix = ' returned an empty narration.';

  static Settings = Object.freeze({
    Phase: Object.freeze({
      Directing: 'directing',
      DirectorDone: 'director_done',
      Narrating: 'narrating',
      Replying: 'replying',
      Bookkeeping: 'bookkeeping',
    }),
    Event: Object.freeze({
      Phase: 'phase',
      BeatDelta: 'beat_delta',
      BeatReset: 'beat_reset',
      Committed: 'committed',
      Findings: 'findings',
      Warning: 'warning',
      MemoryUpdated: 'memory_updated',
    }),
    MainHistoryMaxTurns: 50,
    RecurringHistoryMaxTurns: 24,
    NarratorHistoryMaxTurns: 50,
    SoloNarratorHistoryMaxTurns: 100,
    NarratorSlug: 'narrator',
    EmptyText: '',
    LineSeparator: '\n',
    ParagraphSeparator: '\n\n',
    CommaSpace: ', ',
    ZeroBoxesMessage: 'Turn produced zero non-empty boxes.',
    ZeroBoxesSeparator: ' ',
    ReasonSeparator: ' | ',
    NarratorFailedPrefix: `${SpeakerType.label(SpeakerType.Narrator)}${TurnEngine.#FailedInfix}`,
    NarratorEmptyText: `${SpeakerType.label(SpeakerType.Narrator)}${TurnEngine.#EmptyNarrationSuffix}`,
    FailedInfix: TurnEngine.#FailedInfix,
    EmptyReplySuffix: ' returned an empty reply.',
    RefusalRetryWarningSuffix: ' retried in non-explicit mode.',
    RefusalFallbackWarningInfix: ' fell back to ',
    RefusalWarningPeriod: '.',
    DegenerateRetryWarningSuffix: ' returned malformed output; recovered on retry.',
    DegenerateFallbackWarningInfix: ' returned malformed output; recovered via fallback model ',
    LogEvent: Object.freeze({
      ProseDegenerateRetry: 'prose.degenerate_retry',
    }),
    DefaultArrivalDirection: 'Describe the arrival.',
    EnsembleQuietRoomNote: 'No walk-on NPCs are present; keep the scene to atmosphere and surroundings unless the player explicitly calls or introduces someone.',
    RegenerableKind: Object.freeze({
      Pair: 'pair',
      StandaloneEncounter: 'standalone_encounter',
    }),
    EmptyRosterRejections: Object.freeze([]),
    EmptyCastIds: Object.freeze([]),
    EmptyBeats: Object.freeze([]),
    EmptyWalkOnDirections: Object.freeze([]),
    EmptyOffscreenOps: Object.freeze([]),
    EmptyHooks: Object.freeze([]),
    EmptyHookRejections: Object.freeze([]),
    EmptyRelationships: Object.freeze([]),
    EmptyDirectionRefs: Object.freeze([]),
    DefaultPageLimit: 50,
    SingleTurnWindow: 1,
    SoloGlossaryHistoryTurns: 2,
    SoloScenePipeSeparator: ' | ',
    SoloSceneTimePrefix: 'Time: Day ',
    SoloSceneDayOfWeekOpen: ' (',
    SoloSceneDayOfWeekClose: ')',
    SoloSceneBusyPrefix: 'Busy: ',
    SoloSceneSettingPrefix: 'Setting: ',
    SoloSceneFactsHeading: 'Scene facts:',
    SoloSceneFactBulletPrefix: '- ',
    SoloSceneFactSeparator: ': ',
    SceneAnchorPrefix: 'Current scene: ',
    SceneAnchorDayPrefix: 'Day ',
    SceneAnchorBusyPrefix: 'Busy: ',
    SceneAnchorSettingPrefix: 'Setting: ',
    WallClockOpen: ' (',
    WallClockColon: ':',
    WallClockClose: ')',
    PadWidth: 2,
    PadChar: '0',
    SoloSceneSituationPrefix: 'Situation: ',
    SoloArrivedPrefix: 'Encounter NPCs arriving: ',
    SoloRemotePrefix: 'Encounter NPCs on remote contact: ',
    SoloLeftPrefix: 'Encounter NPCs leaving: ',
    WalkOnBeatsHeading: 'Walk-on beats:',
    WalkOnBeatBulletPrefix: '- ',
    WalkOnBeatHandleOpen: ' (',
    WalkOnBeatHandleClose: ')',
    WalkOnBeatGoalSeparator: ': ',
    GateLogScope: 'scene.gate',
    DirectorGateReplanWarnPrefix: 'Director gate re-plan failed: ',
    GateCorrectionPrefix: 'Your previous plan had a rejected ',
    GateCorrectionReasonSeparator: '/',
    GateCorrectionJoinSeparator: ', ',
    GateCorrectionClockPrefix: ' change. Stay locked on Day ',
    GateCorrectionLocationPrefix: ' at ',
    GateCorrectionStayNoScene: '. Emit <scene changed="no"> keeping that exact day, time of day, and location',
    GateCorrectionKeepLockedScene: '. Keep that exact day, time of day, and location in <scene>',
    GateCorrectionRewriteSuffix: ', and rewrite <scene>, <situation>, <narrator>, and <direction> to fit that scene without skipping time or relocating.',
    BindingSceneAnchorPrefix: 'Binding scene anchor: stay on Day ',
    BindingSceneAnchorLocationInfix: ' at ',
    BindingSceneAnchorSuffix: '; do NOT skip time or relocate.',
    FactsField: 'facts',
    DayField: 'day',
    TimeLabelField: 'timeLabel',
    DayOfWeekField: 'dayOfWeek',
    LocationField: 'location',
    SettingField: 'setting',
    PinnedStyleField: 'pinnedStyle',
    EmptyAmbienceStrokes: Object.freeze([]),
    OpeningAmbienceHeading: 'Ambient background details for this place (weave naturally where they fit; do not list them all mechanically):',
    OperatorEditableSceneFields: Object.freeze([
      'day',
      'timeLabel',
      'dayOfWeek',
      'location',
      'sceneType',
      'busyLevel',
      'setting',
      'facts',
      'pinnedStyle',
    ]),
    EmptyGlossaryEntries: Object.freeze([]),
    EmptyKnowledgeDomains: Object.freeze([]),
    EmptyEncounterNpcs: Object.freeze([]),
    EmptyCastNames: Object.freeze([]),
    HistoryTag: CharacterBrain.Settings.Tag.History,
    HistoryMode: Object.freeze({ Text: 'text', Messages: 'messages' }),
    NarrationRemovedMessage: 'The narration field has been removed. Use @: lines in text instead.',
    ContinueSceneTypeError: 'continueScene must be a boolean.',
    IncludePlayerTypeError: 'includePlayer must be a boolean.',
    RelationshipsPresentOnlyTypeError: 'relationshipsPresentOnly must be a boolean.',
    IncludePlayerRequiresContinueError: 'includePlayer can only be used with continueScene.',
    ContinueSceneTextError: 'continueScene turns must not include player message text.',
    ContinueSceneModeError: 'continueScene requires normal mode.',
    PlayerVoiceNamePrefix: 'Name: ',
    PlayerVoiceSpace: ' ',
    PlayerVoiceWhitespacePattern: /\s+/g,
    PlayerVoiceFields: Object.freeze([
      Object.freeze({ key: 'personalitySummary', label: 'Personality' }),
      Object.freeze({ key: 'traits', label: 'Traits' }),
      Object.freeze({ key: 'habits', label: 'Habits' }),
      Object.freeze({ key: 'behavior', label: 'Behaviour' }),
      Object.freeze({ key: 'speakingStyle', label: 'Speaking style' }),
      Object.freeze({ key: 'speakingQuirks', label: 'Speaking quirks' }),
      Object.freeze({ key: 'characterNote', label: 'Notes' }),
    ]),
    NarratorLabel: SpeakerType.label(SpeakerType.Narrator),
    ObjectType: 'object',
    FunctionType: 'function',
    StringType: 'string',
    BooleanType: 'boolean',
    Zero: 0,
    One: 1,
    Two: 2,
    InvalidReplyLogMessage: 'replyLog must be null or provide appendTurn().',
    InvalidServerLogMessage: 'serverLog must be null or provide info(), warn(), and error().',
    InvalidBookPassServiceMessage: 'bookPassService must be null or a valid BookPassService instance.',
    InvalidWorldStateExtractorServiceMessage: 'worldStateExtractorService must be null or a valid WorldStateExtractorService instance.',
    InvalidBrainRoundServiceMessage: 'brainRoundService must be null or a valid BrainRoundService instance.',
    EmptyWitnessedSummaries: Object.freeze([]),
    MaxWitnessedMemorySummaries: 12,
    WitnessedScenePrefix: '[Scene #',
    WitnessedTurnsPrefix: '[Turns #',
    WitnessedTurnsSeparator: '-#',
    WitnessedPrefixClose: '] ',
    BookkeepingConflictMessage: 'Post-turn bookkeeping is still running for this campaign.',
    ResetOptionsMessage: 'resetCampaignToTurnOne options must be a plain object.',
    ResetOptionKeys: Object.freeze(['campaignId']),
    ResetUnknownOptionPrefix: 'Unsupported resetCampaignToTurnOne option: ',
    ResetBrainRunningMessage: 'A brain round is still running for this campaign.',
    ResetCampaignMissingPrefix: 'Campaign not found: ',
    BookkeepingAbortMessage: 'Post-turn bookkeeping aborted.',
    BookkeepingWaitAbortMessage: 'Turn aborted while waiting for post-turn bookkeeping.',
    BookkeepingLogScope: 'turn.bookkeeping',
    AbortEvent: 'abort',
    CampaignIdRequiredMessage: 'campaignId must be a non-empty string.',
    AwaitBookkeepingOptionsMessage: 'awaitBookkeeping options must be a plain object.',
    AbortBookkeepingOptionsMessage: 'abortBookkeeping options must be a plain object.',
    ClearStatusBooleanMessage: 'clearStatus must be a boolean.',
    IdleBookkeepingStatus: Object.freeze({
      pending: false,
      lastCompletedSeq: 0,
      lastError: null,
    }),
    DefaultPedantSummary: Object.freeze({
      ran: false,
      findingsCount: 0,
      error: null,
    }),
    DefaultScribeSummary: Object.freeze({
      ran: false,
      updated: false,
      operationsAdded: 0,
      scenesAdded: 0,
      refusedCount: 0,
      error: null,
    }),
    InertEncounterRoll: Object.freeze({
      triggered: false,
      forced: false,
      targetKind: null,
      stance: null,
      plausibilityRequired: false,
    }),
    InertSoloEncounterRoll: Object.freeze({
      triggered: false,
      forced: false,
      targetKind: null,
      stance: null,
      plausibilityRequired: false,
      slots: Object.freeze([]),
      groupCount: 0,
      additionalCount: 0,
    }),
    EmptyKnowledgeEntryIds: Object.freeze([]),
    FlashbackDefaultEra: 'Past',
    FlashbackSoloFallbackPovName: 'The protagonist',
    FlashbackTimePrefix: 'Time: Flashback (',
    FlashbackAnchorPrefix: 'Flashback (',
    FlashbackAnchorSuffix: ')',
    GateCorrectionFlashbackPrefix: ' change. Stay locked in Flashback (',
    BindingFlashbackAnchorPrefix: 'Binding scene anchor: stay in Flashback (',
    BindingFlashbackAnchorClose: ') at ',
    HandleHyphen: '-',
    FlashbackStartOptionsError: 'startFlashback options must be a plain object.',
    FlashbackEndOptionsError: 'endFlashback options must be a plain object.',
    FlashbackModeTypeError: 'mode must be a string.',
    FlashbackPovIdError: 'povCharacterId must be null or a non-empty string.',
    FlashbackPovRequiredError: 'povCharacterId is required for ensemble flashbacks.',
    FlashbackPovNotFoundPrefix: 'Flashback POV character not found or archived: ',
    FlashbackEraLabelTypeError: 'eraLabel must be a string.',
    FlashbackLocationError: 'location must be a non-empty string.',
    FlashbackCastIdsError: 'castIds must be an array of non-empty strings.',
    FlashbackCastNotFoundPrefix: 'Flashback cast character not found or archived: ',
    FlashbackInitialNpcsError: 'initialNpcs must be an array.',
    FlashbackAlreadyActiveError: 'Campaign is already in flashback mode.',
    FlashbackNotActiveError: 'Campaign is not currently in flashback mode.',
    FlashbackEncounterDisabledError: 'Encounter triggers are disabled during a flashback.',
    FlashbackPlayerAbsentIncludeError: 'The player character is not in this flashback and cannot use Include me.',
    FlashbackPlayerAbsentBareInputError: 'The player character is not in this flashback. Use @: narration, @Name: lines, Go on..., or end the flashback to comment in the present.',
    FlashbackExitRegenerateError: 'Flashback summary turns cannot be regenerated; edit the beat inline or delete it to return to the flashback.',
    FlashbackSummaryModelError: 'Neither Scribe nor Director model is configured for flashback summary.',
    RegenerateBeatOptionsLabel: 'regenerateBeat options',
    RegenerateBeatOptionKeys: Object.freeze(['campaignId', 'beatId', 'signal', 'emit']),
    EmptyMergedWalkOns: Object.freeze([]),
    MergedWitnessOptionsLabel: 'mergedWitnessBeatIds options',
    MergedWitnessOptionKeys: Object.freeze(['turns', 'introducedTurnSeq', 'characterId']),
    MergedWitnessUnknownOptionPrefix: 'Unsupported mergedWitnessBeatIds option: ',
    MergedWitnessTurnsError: 'turns must be an array.',
    MergedWitnessSeqError: 'introducedTurnSeq must be a non-negative integer.',
    MergedWitnessCharacterError: 'characterId must be a non-empty string.',
    BeatIdTypeError: 'beatId must be a string.',
    BeatIdEmptyError: 'beatId must be a non-empty string.',
    EmitTypeError: 'emit must be null or a function.',
    RegenerateNoLatestTurnError: 'Cannot regenerate: latest turns do not form a regenerable turn.',
    RegenerateMissingPreStateError: 'Cannot regenerate: missing sceneStateBefore snapshot on latest turn.',
    RegenerateBeatNotFoundPrefix: 'Beat not found on latest turn: ',
    RegenerateBeatIneligibleError: 'Only cast character beats and narrator beats can be regenerated.',
    RegenerateBeatArchivedCharPrefix: 'Cannot regenerate beat for missing or archived character: ',
    RegenerateNarratorOrderError: 'Narrator beat cannot be regenerated after cast beats.',
    ComposerModelMissingError: 'Narrator model is not configured.',
  });

  #store;
  #client;
  #scribeService;
  #pedantService;
  #bookPassService;
  #worldStateExtractorService;
  #brainRoundService;
  #random;
  #modelCatalog;
  #replyLog;
  #serverLog;
  #inFlight = new Set();
  #bookkeepingJobs = new Map();
  #bookkeepingStatus = new Map();
  #worldDefaults = new WorldDefaults();

  /**
   * @param {{store: object, client: object, scribeService: object, pedantService?: object | null, bookPassService?: object | null, worldStateExtractorService?: object | null, brainRoundService?: object | null, random?: () => number, modelCatalog: {contextLength: (modelId: string) => number | null}, replyLog?: {appendTurn: (record: object) => void} | null, serverLog?: {info: (scope: string, fields?: Record<string, unknown>) => void, warn: (scope: string, fields?: Record<string, unknown>) => void, error: (scope: string, fields?: Record<string, unknown>) => void} | null}} [options]
   * @throws {TypeError}
   */
  constructor(options = {}) {
    if (options === null || typeof options !== 'object' || Array.isArray(options)) {
      throw new TypeError('TurnEngine options must be a plain object.');
    }

    const {
      store,
      client,
      scribeService,
      pedantService = null,
      bookPassService = null,
      worldStateExtractorService = null,
      brainRoundService = null,
      random = Math.random,
      modelCatalog,
      replyLog = null,
      serverLog = null,
    } = options;

    if (store === null || typeof store !== 'object') {
      throw new TypeError('store must be a valid StoryStore instance.');
    }
    if (client === null || typeof client !== 'object' || typeof client.complete !== 'function' || typeof client.stream !== 'function') {
      throw new TypeError('client must provide complete() and stream() methods.');
    }
    if (
      scribeService === null ||
      typeof scribeService !== 'object' ||
      typeof scribeService.loadState !== 'function' ||
      typeof scribeService.updateMemory !== 'function'
    ) {
      throw new TypeError('scribeService must be a valid ScribeService instance.');
    }
    if (
      pedantService !== null &&
      (
        typeof pedantService !== TurnEngine.Settings.ObjectType ||
        typeof pedantService.checkTurn !== TurnEngine.Settings.FunctionType ||
        typeof pedantService.reassessTurnFindings !== TurnEngine.Settings.FunctionType
      )
    ) {
      throw new TypeError('pedantService must be null or a valid PedantService instance.');
    }
    if (
      bookPassService !== null &&
      (
        typeof bookPassService !== TurnEngine.Settings.ObjectType ||
        Array.isArray(bookPassService) ||
        typeof bookPassService.runForScene !== TurnEngine.Settings.FunctionType
      )
    ) {
      throw new TypeError(TurnEngine.Settings.InvalidBookPassServiceMessage);
    }
    if (
      worldStateExtractorService !== null &&
      (
        typeof worldStateExtractorService !== TurnEngine.Settings.ObjectType ||
        Array.isArray(worldStateExtractorService) ||
        typeof worldStateExtractorService.extractPendingTurns !== TurnEngine.Settings.FunctionType ||
        typeof worldStateExtractorService.auditScene !== TurnEngine.Settings.FunctionType
      )
    ) {
      throw new TypeError(TurnEngine.Settings.InvalidWorldStateExtractorServiceMessage);
    }
    if (
      brainRoundService !== null &&
      (
        typeof brainRoundService !== TurnEngine.Settings.ObjectType ||
        Array.isArray(brainRoundService) ||
        typeof brainRoundService.runForScene !== TurnEngine.Settings.FunctionType
      )
    ) {
      throw new TypeError(TurnEngine.Settings.InvalidBrainRoundServiceMessage);
    }
    if (typeof random !== 'function') {
      throw new TypeError('random must be a function.');
    }
    if (
      modelCatalog === null ||
      typeof modelCatalog !== 'object' ||
      Array.isArray(modelCatalog) ||
      typeof modelCatalog.contextLength !== 'function'
    ) {
      throw new TypeError('modelCatalog must provide a contextLength() method.');
    }
    if (
      replyLog !== null &&
      (
        typeof replyLog !== TurnEngine.Settings.ObjectType ||
        Array.isArray(replyLog) ||
        typeof replyLog.appendTurn !== TurnEngine.Settings.FunctionType
      )
    ) {
      throw new TypeError(TurnEngine.Settings.InvalidReplyLogMessage);
    }
    if (
      serverLog !== null &&
      (
        typeof serverLog !== TurnEngine.Settings.ObjectType ||
        Array.isArray(serverLog) ||
        typeof serverLog.info !== TurnEngine.Settings.FunctionType ||
        typeof serverLog.warn !== TurnEngine.Settings.FunctionType ||
        typeof serverLog.error !== TurnEngine.Settings.FunctionType
      )
    ) {
      throw new TypeError(TurnEngine.Settings.InvalidServerLogMessage);
    }

    this.#store = store;
    this.#client = client;
    this.#scribeService = scribeService;
    this.#pedantService = pedantService;
    this.#bookPassService = bookPassService;
    this.#worldStateExtractorService = worldStateExtractorService;
    this.#brainRoundService = brainRoundService;
    this.#random = random;
    this.#modelCatalog = modelCatalog;
    this.#replyLog = replyLog;
    this.#serverLog = serverLog;
  }

  /**
   * @param {string} campaignId
   * @returns {boolean}
   * @throws {RangeError}
   */
  isInFlight(campaignId) {
    this.#assertCampaignId(campaignId);
    return this.#inFlight.has(campaignId);
  }

  /**
   * @param {string} campaignId
   * @returns {boolean}
   * @throws {RangeError}
   */
  isBookkeepingPending(campaignId) {
    this.#assertCampaignId(campaignId);
    return this.#bookkeepingJobs.has(campaignId);
  }

  /**
   * @param {string} campaignId
   * @returns {Readonly<{pending: boolean, lastCompletedSeq: number, lastError: string | null}>}
   * @throws {RangeError}
   */
  getBookkeepingStatus(campaignId) {
    this.#assertCampaignId(campaignId);
    return this.#bookkeepingStatus.get(campaignId) ?? TurnEngine.Settings.IdleBookkeepingStatus;
  }

  /**
   * @param {string} campaignId
   * @param {{signal?: AbortSignal | null}} [options]
   * @returns {Promise<void>}
   * @throws {TypeError | RangeError | AbortError}
   */
  async awaitBookkeeping(campaignId, options = {}) {
    this.#assertCampaignId(campaignId);
    this.#assertPlainObject(options, TurnEngine.Settings.AwaitBookkeepingOptionsMessage);
    const { signal = null } = options;
    AbortError.requireSignal(signal);
    if (signal !== null && signal.aborted) {
      throw new AbortError(TurnEngine.Settings.BookkeepingWaitAbortMessage);
    }

    const job = this.#bookkeepingJobs.get(campaignId);
    if (job === undefined) {
      return;
    }
    if (signal === null) {
      await job.promise;
      return;
    }

    let onAbort = null;
    try {
      await Promise.race([
        job.promise,
        new Promise((resolveWait, rejectWait) => {
          onAbort = () => {
            rejectWait(new AbortError(TurnEngine.Settings.BookkeepingWaitAbortMessage));
          };
          signal.addEventListener(TurnEngine.Settings.AbortEvent, onAbort, { once: true });
        }),
      ]);
    } finally {
      if (onAbort !== null) {
        signal.removeEventListener(TurnEngine.Settings.AbortEvent, onAbort);
      }
    }
  }

  /**
   * @param {string} campaignId
   * @param {{clearStatus?: boolean}} [options]
   * @returns {Promise<void>}
   * @throws {TypeError | RangeError}
   */
  async abortBookkeeping(campaignId, options = {}) {
    this.#assertCampaignId(campaignId);
    this.#assertPlainObject(options, TurnEngine.Settings.AbortBookkeepingOptionsMessage);
    const { clearStatus = false } = options;
    if (typeof clearStatus !== TurnEngine.Settings.BooleanType) {
      throw new TypeError(TurnEngine.Settings.ClearStatusBooleanMessage);
    }

    const job = this.#bookkeepingJobs.get(campaignId);
    if (job !== undefined) {
      if (!job.controller.signal.aborted) {
        job.controller.abort(new AbortError(TurnEngine.Settings.BookkeepingAbortMessage));
      }
      await job.promise;
    }
    if (clearStatus === true) {
      this.#bookkeepingStatus.delete(campaignId);
    }
  }

  /**
   * @returns {Promise<void>}
   */
  async abortAllBookkeeping() {
    const jobs = [];
    for (const campaignId of [...this.#bookkeepingJobs.keys()]) {
      const job = this.#bookkeepingJobs.get(campaignId);
      if (job !== undefined) {
        if (!job.controller.signal.aborted) {
          job.controller.abort(new AbortError(TurnEngine.Settings.BookkeepingAbortMessage));
        }
        jobs.push(job);
      }
    }
    if (jobs.length > TurnEngine.Settings.Zero) {
      await Promise.allSettled(jobs.map((job) => job.promise));
    }
  }

  /**
   * @param {{campaignId: string, text?: string, mode?: string, narration?: string | null, oocNudge?: string | null, continueScene?: boolean, includePlayer?: boolean, signal?: AbortSignal | null, emit?: ((payload: {event: string, data: unknown}) => void | Promise<void>) | null}} [options]
   * @returns {Promise<Readonly<{userTurn: object | null, assistantTurn: object, sceneState: object, plan: object, truncated: boolean}>>}
   * @throws {Error}
   */
  async runTurn(options = {}) {
    if (options === null || typeof options !== 'object' || Array.isArray(options)) {
      throw new TypeError('runTurn options must be a plain object.');
    }

    const engineSettings = TurnEngine.Settings;
    const {
      campaignId,
      text = engineSettings.EmptyText,
      mode = TurnMode.Normal,
      narration = null,
      oocNudge = null,
      continueScene = false,
      includePlayer = false,
      signal = null,
      emit = null,
    } = options;

    this.#acquireLock(campaignId);
    try {
      if (typeof text !== engineSettings.StringType) {
        throw new TypeError('text must be a string.');
      }
      if (narration !== null) {
        throw new RangeError(engineSettings.NarrationRemovedMessage);
      }
      TurnMode.label(mode);
      if (typeof continueScene !== engineSettings.BooleanType) {
        throw new TypeError(engineSettings.ContinueSceneTypeError);
      }
      if (typeof includePlayer !== engineSettings.BooleanType) {
        throw new TypeError(engineSettings.IncludePlayerTypeError);
      }
      if (includePlayer && !continueScene) {
        throw new RangeError(engineSettings.IncludePlayerRequiresContinueError);
      }
      if (continueScene && text.trim().length > engineSettings.Zero) {
        throw new RangeError(engineSettings.ContinueSceneTextError);
      }
      if (continueScene && mode !== TurnMode.Normal) {
        throw new RangeError(engineSettings.ContinueSceneModeError);
      }
      if (oocNudge !== null && typeof oocNudge !== engineSettings.StringType) {
        throw new TypeError('oocNudge must be null or a string.');
      }
      AbortError.requireSignal(signal);
      if (emit !== null && typeof emit !== engineSettings.FunctionType) {
        throw new TypeError('emit must be null or a function.');
      }

      this.#throwIfAborted(signal);
      if (this.#bookkeepingJobs.has(campaignId)) {
        await this.#emitEvent(emit, engineSettings.Event.Phase, {
          phase: engineSettings.Phase.Bookkeeping,
        });
        await this.awaitBookkeeping(campaignId, { signal });
        this.#throwIfAborted(signal);
      }

      const snapshot = this.#loadCampaignSnapshot(campaignId);
      const profile = CampaignTypeProfile.for(snapshot.campaign.campaignType);
      const scribeState = profile.runsScribe ? this.#scribeService.loadState(campaignId).state : null;
      const preEncounterNpcs = profile.usesEncounterNpcs
        ? this.#store.listAllEncounterNpcs(campaignId)
        : engineSettings.EmptyEncounterNpcs;
      const preHooks = this.#store.listCampaignHooks(snapshot.campaign.id);

      return await this.#executePipeline({
        campaign: snapshot.campaign,
        profile,
        settings: snapshot.settings,
        allCharacters: snapshot.allCharacters,
        priorTurns: snapshot.allTurns,
        preState: snapshot.campaign.sceneState,
        preEncounterNpcs,
        preHooks,
        scribeState,
        rawText: text,
        mode,
        oocNudge,
        continueScene,
        includePlayer,
        signal,
        emit,
      });
    } finally {
      this.#inFlight.delete(campaignId);
    }
  }

  /**
   * @param {{campaignId: string, signal?: AbortSignal | null, emit?: ((payload: {event: string, data: unknown}) => void | Promise<void>) | null}} options
   * @returns {Promise<Readonly<{userTurn: object | null, assistantTurn: object, sceneState: object, plan: object, truncated: boolean}>>}
   * @throws {Error}
   */
  async regenerateLastTurn(options = {}) {
    if (options === null || typeof options !== 'object' || Array.isArray(options)) {
      throw new TypeError('regenerateLastTurn options must be a plain object.');
    }

    const {
      campaignId,
      signal = null,
      emit = null,
    } = options;

    this.#acquireLock(campaignId);
    try {
      AbortError.requireSignal(signal);
      if (emit !== null && typeof emit !== 'function') {
        throw new TypeError('emit must be null or a function.');
      }

      this.#throwIfAborted(signal);
      await this.abortBookkeeping(campaignId);
      this.#throwIfAborted(signal);

      const latestRegenerable = this.#store.getLatestRegenerableTurn(campaignId);
      if (latestRegenerable === null) {
        throw new Error('Cannot regenerate: latest turns do not form a regenerable turn.');
      }

      const engineSettings = TurnEngine.Settings;
      const isStandalone = latestRegenerable.kind === engineSettings.RegenerableKind.StandaloneEncounter;
      const { userTurn, assistantTurn } = latestRegenerable;
      if (
        assistantTurn.directorPlan !== null &&
        assistantTurn.directorPlan !== undefined &&
        typeof assistantTurn.directorPlan === engineSettings.ObjectType &&
        assistantTurn.directorPlan.flashbackExit !== null &&
        assistantTurn.directorPlan.flashbackExit !== undefined
      ) {
        throw new ConflictError(engineSettings.FlashbackExitRegenerateError);
      }
      const preState = isStandalone
        ? assistantTurn.sceneStateBefore
        : (assistantTurn.sceneStateBefore ?? userTurn.sceneStateBefore);
      if (preState === null || typeof preState !== 'object') {
        throw new Error('Cannot regenerate: missing sceneStateBefore snapshot on latest turn.');
      }

      const snapshot = this.#loadCampaignSnapshot(campaignId);
      let effectiveUserPreState = preState;
      let inspectorEditedFields = null;
      const afterState = assistantTurn.sceneStateAfter;
      if (afterState !== null && afterState !== undefined && typeof afterState === engineSettings.ObjectType) {
        const currentState = snapshot.campaign.sceneState;
        const clonedPreState = structuredClone(preState);
        let clockFieldEdited = false;
        let dayOfWeekEdited = false;
        let locationEdited = false;
        let settingEdited = false;
        let pinnedStyleEdited = false;
        for (const fieldName of engineSettings.OperatorEditableSceneFields) {
          const currentValue = currentState[fieldName];
          const afterValue = afterState[fieldName];
          let fieldDiffers;
          if (fieldName === engineSettings.FactsField) {
            const currentFacts = Array.isArray(currentValue) ? currentValue : [];
            const afterFacts = Array.isArray(afterValue) ? afterValue : [];
            fieldDiffers =
              currentFacts.length !== afterFacts.length ||
              currentFacts.some((factEntry, factIndex) => {
                const afterEntry = afterFacts[factIndex];
                return (
                  afterEntry === undefined ||
                  factEntry.key !== afterEntry.key ||
                  factEntry.text !== afterEntry.text
                );
              });
          } else {
            fieldDiffers = (currentValue ?? null) !== (afterValue ?? null);
          }
          if (fieldDiffers) {
            clonedPreState[fieldName] = fieldName === engineSettings.FactsField && Array.isArray(currentValue)
              ? currentValue.map((factEntry) => Object.freeze({ key: factEntry.key, text: factEntry.text }))
              : currentValue;
            if (fieldName === engineSettings.DayField || fieldName === engineSettings.TimeLabelField) {
              clockFieldEdited = true;
            } else if (fieldName === engineSettings.DayOfWeekField) {
              dayOfWeekEdited = true;
            } else if (fieldName === engineSettings.LocationField) {
              locationEdited = true;
            } else if (fieldName === engineSettings.SettingField) {
              settingEdited = true;
            } else if (fieldName === engineSettings.PinnedStyleField) {
              pinnedStyleEdited = true;
            }
          }
        }
        if (clockFieldEdited) {
          clonedPreState.slotMinutes = engineSettings.Zero;
        }
        const placeTypeCleared =
          (currentState.placeType ?? null) === null && (afterState.placeType ?? null) !== null;
        if (locationEdited || settingEdited || placeTypeCleared) {
          clonedPreState.placeType = null;
          clonedPreState.dealtStreetLife = engineSettings.EmptyAmbienceStrokes;
          clonedPreState.ambienceDeck = engineSettings.EmptyAmbienceStrokes;
          clonedPreState.lastTurnAmbience = engineSettings.EmptyAmbienceStrokes;
        }
        if (clockFieldEdited || dayOfWeekEdited || locationEdited || pinnedStyleEdited) {
          inspectorEditedFields = Object.freeze({
            clock: clockFieldEdited,
            dayOfWeek: dayOfWeekEdited,
            location: locationEdited,
            pinnedStyle: pinnedStyleEdited,
          });
        }
        const regenCadence = AmbienceCadence.isValid(snapshot.campaign.ambienceCadence)
          ? snapshot.campaign.ambienceCadence
          : AmbienceCadence.Default;
        const regenPools = Array.isArray(snapshot.campaign.streetLifePools)
          ? snapshot.campaign.streetLifePools
          : engineSettings.EmptyAmbienceStrokes;
        const regenInFlashback =
          clonedPreState.flashback !== null && clonedPreState.flashback !== undefined;
        effectiveUserPreState = Object.freeze(
          TurnEngine.#clearStalePreStateAmbience(
            clonedPreState,
            regenPools,
            regenCadence,
            regenInFlashback,
          ),
        );
      }

      const profile = CampaignTypeProfile.for(snapshot.campaign.campaignType);
      const remainingTurns = TurnEngine.#changeBeatWitnesses(
        snapshot.allTurns.filter((turn) => turn.id !== assistantTurn.id),
        assistantTurn.directorPlan?.mergedWalkOns ?? engineSettings.EmptyMergedWalkOns,
        false,
      );
      const priorTurns = isStandalone
        ? remainingTurns
        : remainingTurns.filter((turn) => turn.id !== userTurn.id);

      let previewState = null;
      if (profile.runsScribe) {
        const scribeLoaded = this.#scribeService.loadState(campaignId);
        const previewLog = structuredClone(scribeLoaded.log);
        ScribeLogCore.withdrawSources(previewLog, new Set([assistantTurn.id]));
        previewState = this.#recoverMissingScenes(
          previewLog,
          remainingTurns,
          snapshot.allCharacters,
          snapshot.campaign,
        );
      }

      let preEncounterNpcs = engineSettings.EmptyEncounterNpcs;
      if (profile.usesEncounterNpcs) {
        const storedBeforeNpcs = isStandalone
          ? assistantTurn.encounterNpcsBefore
          : (assistantTurn.encounterNpcsBefore ?? userTurn.encounterNpcsBefore);
        if (Array.isArray(storedBeforeNpcs)) {
          preEncounterNpcs = storedBeforeNpcs;
        } else {
          preEncounterNpcs = this.#store.listAllEncounterNpcs(campaignId);
        }
      }

      const storedBeforeHooks = isStandalone
        ? assistantTurn.hooksBefore
        : (assistantTurn.hooksBefore ?? userTurn.hooksBefore);
      const preHooks = Array.isArray(storedBeforeHooks)
        ? storedBeforeHooks
        : this.#store.listCampaignHooks(campaignId);

      const isStandaloneContinue =
        isStandalone &&
        assistantTurn.mode === TurnMode.Normal &&
        assistantTurn.directorPlan !== null &&
        typeof assistantTurn.directorPlan === engineSettings.ObjectType &&
        assistantTurn.directorPlan.continueScene === true;
      const replayIncludePlayer =
        isStandaloneContinue && assistantTurn.directorPlan.includePlayer === true;

      return await this.#executePipeline({
        campaign: snapshot.campaign,
        profile,
        settings: snapshot.settings,
        allCharacters: snapshot.allCharacters,
        priorTurns,
        preState: effectiveUserPreState,
        preEncounterNpcs,
        preHooks,
        scribeState: previewState,
        rawText: isStandalone ? engineSettings.EmptyText : undefined,
        existingUserTurn: isStandalone ? null : userTurn,
        existingStandaloneTurn: isStandalone ? assistantTurn : null,
        inspectorEditedFields,
        mode: isStandalone ? (isStandaloneContinue ? TurnMode.Normal : TurnMode.Encounter) : userTurn.mode,
        oocNudge: isStandalone ? assistantTurn.oocNudge : userTurn.oocNudge,
        continueScene: isStandaloneContinue,
        includePlayer: replayIncludePlayer,
        signal,
        emit,
        beforeCommit: ({ userSceneOrWitnessesChanged = false, updatedUserTurnWitnessIds = [] } = {}) => {
          if (!isStandalone) {
            const deleted = this.#store.deleteLastAssistantTurn(campaignId);
            if (deleted === null) {
              throw new Error('Failed to delete latest assistant turn.');
            }
          }
          this.#store.reportChangedTurns(campaignId, {
            turns: [{ seq: assistantTurn.seq, witnessIds: this.#unionBeatWitnessIds(assistantTurn) }],
            removed: true,
          });
          if (!isStandalone && userSceneOrWitnessesChanged) {
            const affectedUserWitnessIds = [
              ...new Set([...this.#unionBeatWitnessIds(userTurn), ...updatedUserTurnWitnessIds]),
            ];
            this.#store.reportChangedTurns(campaignId, {
              turns: [{ seq: userTurn.seq, witnessIds: affectedUserWitnessIds }],
              removed: false,
            });
          }
          if (profile.runsScribe) {
            const withdrawIds = !isStandalone && userSceneOrWitnessesChanged
              ? [userTurn.id, assistantTurn.id]
              : [assistantTurn.id];
            const scribeRemainingTurns = !isStandalone && userSceneOrWitnessesChanged
              ? priorTurns
              : remainingTurns;
            this.#withdrawFromSavedBook(
              campaignId,
              withdrawIds,
              scribeRemainingTurns,
              snapshot.allCharacters,
              snapshot.campaign,
            );
          }
        },
      });
    } finally {
      this.#inFlight.delete(campaignId);
    }
  }

  /**
   * @param {{campaignId: string, beatId: string, signal?: AbortSignal | null, emit?: ((payload: {event: string, data: unknown}) => void | Promise<void>) | null}} [options]
   * @returns {Promise<Readonly<{userTurn: object | null, assistantTurn: object, sceneState: object, plan: object | null, truncated: boolean, bookkeepingPending: boolean, hooks: ReadonlyArray<object>, warnings: ReadonlyArray<string>, encounterNpcs?: ReadonlyArray<object>}>>}
   * @throws {TypeError | RangeError | ConflictError | Error}
   */
  async regenerateBeat(options = {}) {
    const engineSettings = TurnEngine.Settings;
    PlainObjectCheck.assert(
      options,
      engineSettings.RegenerateBeatOptionsLabel,
      engineSettings.RegenerateBeatOptionKeys,
    );
    const {
      campaignId,
      beatId,
      signal = null,
      emit = null,
    } = options;

    this.#acquireLock(campaignId);
    try {
      if (typeof beatId !== engineSettings.StringType) {
        throw new TypeError(engineSettings.BeatIdTypeError);
      }
      if (beatId.trim().length === engineSettings.Zero) {
        throw new RangeError(engineSettings.BeatIdEmptyError);
      }
      AbortError.requireSignal(signal);
      if (emit !== null && typeof emit !== engineSettings.FunctionType) {
        throw new TypeError(engineSettings.EmitTypeError);
      }

      this.#throwIfAborted(signal);
      await this.abortBookkeeping(campaignId);
      this.#throwIfAborted(signal);

      const latestRegenerable = this.#store.getLatestRegenerableTurn(campaignId);
      if (latestRegenerable === null) {
        throw new Error(engineSettings.RegenerateNoLatestTurnError);
      }

      const isStandalone = latestRegenerable.kind === engineSettings.RegenerableKind.StandaloneEncounter;
      const { userTurn, assistantTurn } = latestRegenerable;
      const directorPlan =
        assistantTurn.directorPlan !== null &&
        assistantTurn.directorPlan !== undefined &&
        typeof assistantTurn.directorPlan === engineSettings.ObjectType
          ? assistantTurn.directorPlan
          : null;
      if (
        directorPlan !== null &&
        directorPlan.flashbackExit !== null &&
        directorPlan.flashbackExit !== undefined
      ) {
        throw new ConflictError(engineSettings.FlashbackExitRegenerateError);
      }

      const preState = isStandalone
        ? assistantTurn.sceneStateBefore
        : (assistantTurn.sceneStateBefore ?? userTurn.sceneStateBefore);
      if (preState === null || typeof preState !== engineSettings.ObjectType) {
        throw new Error(engineSettings.RegenerateMissingPreStateError);
      }

      const targetIndex = assistantTurn.beats.findIndex((beat) => beat.id === beatId);
      if (targetIndex < engineSettings.Zero) {
        throw new RangeError(`${engineSettings.RegenerateBeatNotFoundPrefix}${beatId}`);
      }
      const targetBeat = assistantTurn.beats[targetIndex];
      const isEligibleNarrator = targetBeat.speakerType === SpeakerType.Narrator;
      const isEligibleCast =
        targetBeat.speakerType === SpeakerType.Character &&
        typeof targetBeat.characterId === engineSettings.StringType &&
        targetBeat.characterId.trim().length > engineSettings.Zero;
      if (!isEligibleNarrator && !isEligibleCast) {
        throw new ConflictError(engineSettings.RegenerateBeatIneligibleError);
      }

      const snapshot = this.#loadCampaignSnapshot(campaignId);
      const { campaign, settings, allCharacters, allTurns } = snapshot;
      const profile = CampaignTypeProfile.for(campaign.campaignType);
      const nonArchivedChars = allCharacters.filter((character) => !character.archived);
      const nonArchivedById = new Map(nonArchivedChars.map((character) => [character.id, character]));
      const matchedPlayer = campaign.playerCharacterId
        ? nonArchivedById.get(campaign.playerCharacterId)
        : undefined;
      const playerChar = matchedPlayer === undefined ? null : matchedPlayer;
      const playerName = playerChar === null ? null : playerChar.name;

      let targetCharacter = null;
      let brainModel = null;
      if (isEligibleCast) {
        const matchedTarget = nonArchivedById.get(targetBeat.characterId);
        if (matchedTarget === undefined) {
          throw new ConflictError(`${engineSettings.RegenerateBeatArchivedCharPrefix}${targetBeat.speakerName}`);
        }
        targetCharacter = matchedTarget;
        brainModel = this.#resolveCharacterModel(targetCharacter, settings);
      }

      const composerModel = typeof settings.models.composer === engineSettings.StringType
        ? settings.models.composer.trim()
        : engineSettings.EmptyText;
      if (isEligibleNarrator && composerModel.length === engineSettings.Zero) {
        throw new Error(engineSettings.ComposerModelMissingError);
      }

      const slotNames = CampaignModelSettings.Settings.SlotNames;
      const proseFallback = TurnEngine.#resolveFallbackSlot(settings, slotNames.ProseFallback);
      const refusalPolicy = RefusalPolicy.isValid(campaign.refusalPolicy)
        ? campaign.refusalPolicy
        : RefusalPolicy.Default;
      const contentCeiling = ContentCeiling.isValid(campaign.contentCeiling)
        ? campaign.contentCeiling
        : ContentCeiling.Default;

      const nextState = assistantTurn.sceneStateAfter ?? campaign.sceneState;
      const inFlashback = assistantTurn.flashbackId !== null && assistantTurn.flashbackId !== undefined;
      const activeFlashback = inFlashback
        ? (preState.flashback ?? nextState.flashback ?? campaign.sceneState.flashback ?? null)
        : null;
      const flashbackEraLabel = inFlashback
        ? (
            activeFlashback !== null &&
            typeof activeFlashback.eraLabel === engineSettings.StringType &&
            activeFlashback.eraLabel.trim().length > engineSettings.Zero
              ? activeFlashback.eraLabel.trim()
              : engineSettings.FlashbackDefaultEra
          )
        : null;
      const flashbackFrame = this.#buildFlashbackFrame(activeFlashback, nextState.location);

      const firstTurnOfEntry = userTurn ?? assistantTurn;
      const priorTurns = allTurns.filter((turn) => turn.seq < firstTurnOfEntry.seq);
      const effectiveFlashbackId = activeFlashback?.id ?? assistantTurn.flashbackId;
      const timelineTurns = inFlashback
        ? priorTurns.filter((turn) => turn.flashbackId === effectiveFlashbackId)
        : priorTurns.filter((turn) => TurnEngine.#isOutsideFlashback(turn));

      let scribeState = null;
      if (profile.runsScribe) {
        const scribeLoaded = this.#scribeService.loadState(campaignId);
        const previewLog = structuredClone(scribeLoaded.log);
        ScribeLogCore.withdrawSources(previewLog, new Set([assistantTurn.id]));
        const remainingTurns = allTurns.filter((turn) => turn.id !== assistantTurn.id);
        scribeState = this.#recoverMissingScenes(previewLog, remainingTurns, allCharacters, campaign);
      }

      const nextEncounterNpcs = profile.usesEncounterNpcs
        ? this.#store.listAllEncounterNpcs(campaignId)
        : engineSettings.EmptyEncounterNpcs;
      const suspendedEncounterNpcs = activeFlashback === null
        ? engineSettings.EmptyEncounterNpcs
        : activeFlashback.suspendedEncounterNpcs;
      const currentHooks = this.#store.listCampaignHooks(campaignId);

      const inSceneUserTurnLines = userTurn === null
        ? []
        : userTurn.beats
            .filter((beat) => !PlayerMessageReader.isAwayStoredBeat(userTurn, beat))
            .map((beat) => SpeakerLabel.line(beat, userTurn.role, false));
      const userTurnText = inSceneUserTurnLines.join(engineSettings.LineSeparator);
      const rawNote = userTurn === null ? assistantTurn.oocNudge : userTurn.oocNudge;
      const normalizedOocNudge =
        typeof rawNote === engineSettings.StringType && rawNote.trim().length > engineSettings.Zero
          ? rawNote.trim()
          : null;
      const playerNote = normalizedOocNudge ?? engineSettings.EmptyText;

      const preParticipantSet = new Set([...preState.presentIds, ...preState.remoteIds]);
      const autoJoinedCastIds = inFlashback && userTurn !== null
        ? this.#collectAutoJoinedCastIds(userTurn.beats, nonArchivedById, preParticipantSet)
        : engineSettings.EmptyCastIds;
      const autoJoinedCastSet = new Set(autoJoinedCastIds);
      const nextParticipantSet = new Set([...nextState.presentIds, ...nextState.remoteIds]);
      const sceneChanged = directorPlan?.sceneChanged === true;
      const thereAllAlongSet = new Set(
        [directorPlan?.describedCastIds, directorPlan?.writtenCastIds].flatMap(
          (castIds) => (Array.isArray(castIds) ? castIds : engineSettings.EmptyCastIds),
        ),
      );
      const arrivingNonPlayerSet = this.#computeArrivingNonPlayerSet({
        preParticipantSet,
        nextParticipantSet,
        sceneChanged,
        autoJoinedCastSet,
        thereAllAlongSet,
        excludePlayerId: playerChar !== null ? playerChar.id : null,
      });

      const clockMoved =
        !inFlashback &&
        (nextState.day !== preState.day || nextState.timeLabel !== preState.timeLabel);
      const clockLine = clockMoved
        ? `${SceneGate.Settings.ClockLinePrefix}${nextState.timeLabel}${SceneGate.Settings.ClockLineDayInfix}${nextState.day}${SceneGate.Settings.ClockLineSuffix}`
        : engineSettings.EmptyText;
      const parsedPlayerHeader = userTurn !== null ? PlayerSceneHeader.parse(userTurn.rawText) : null;
      const playerHeader = inFlashback ? null : parsedPlayerHeader;
      const situation =
        typeof directorPlan?.situation === engineSettings.StringType
          ? directorPlan.situation
          : engineSettings.EmptyText;
      const liveSameScene = campaign.sceneState.sceneNumber === nextState.sceneNumber;
      const pinnedStyle = liveSameScene
        ? (campaign.sceneState.pinnedStyle ?? null)
        : (nextState.pinnedStyle ?? null);
      let effectiveStyle = pinnedStyle !== null
        ? pinnedStyle
        : (SceneStyle.AllValues.includes(nextState.style) ? nextState.style : SceneStyle.None);
      if (!ContentCeiling.allowsExplicit(contentCeiling) && effectiveStyle === SceneStyle.Explicit) {
        effectiveStyle = SceneStyle.Emotional;
      } else if (
        contentCeiling === ContentCeiling.ExplicitNsfw &&
        pinnedStyle === null &&
        effectiveStyle === SceneStyle.None
      ) {
        effectiveStyle = SceneStyle.Explicit;
      }
      const effectiveSceneState = Object.freeze({
        ...(liveSameScene ? campaign.sceneState : nextState),
        style: effectiveStyle,
        pinnedStyle,
      });

      const sceneContext = this.#buildSceneContextBundle({
        campaign,
        profile,
        nextState,
        effectiveStyle,
        scribeState,
        nonArchivedById,
        timelineTurns,
        inFlashback,
        flashbackEraLabel,
        situation,
        playerHeader,
        needsFallbackAnchor: false,
      });

      const glossaryEntries = this.#store.listAllGlossaryEntries(campaignId);
      const entriesByCharacterId = profile.usesCharacterBrains
        ? this.#store.loadCurrentCardEntries(
            campaignId,
            nonArchivedChars
              .filter((character) => character.id !== campaign.playerCharacterId)
              .map((character) => character.id),
          )
        : new Map();

      const isStandaloneContinue =
        isStandalone &&
        assistantTurn.mode === TurnMode.Normal &&
        directorPlan !== null &&
        directorPlan.continueScene === true;
      const effectiveIncludePlayer = isStandaloneContinue && directorPlan.includePlayer === true;

      const runId = randomUUID();
      const turnLogContext = Object.freeze({
        runId,
        turnSeq: assistantTurn.seq,
        action: ReplyLogAction.RegenerateBeat,
        campaignTitle: campaign.title ?? null,
      });
      const storedOpeningAmbience = Array.isArray(directorPlan?.dealtStreetLife)
        ? directorPlan.dealtStreetLife
        : engineSettings.EmptyAmbienceStrokes;
      const storedTurnAmbience = Array.isArray(directorPlan?.turnAmbience)
        ? directorPlan.turnAmbience
        : engineSettings.EmptyAmbienceStrokes;
      const loggedScene = {
        number: nextState.sceneNumber,
        changed: sceneChanged,
        type: nextState.sceneType,
        location: nextState.location,
        day: nextState.day,
        timeLabel: nextState.timeLabel,
        style: effectiveStyle,
        placeType: nextState.placeType ?? directorPlan?.placeType ?? null,
        ambienceGuard: directorPlan?.ambienceGuard ?? null,
        dealtStreetLife: storedOpeningAmbience.length > engineSettings.Zero
          ? storedOpeningAmbience
          : storedTurnAmbience,
      };
      const loggedDirector = directorPlan === null
        ? null
        : {
            missed: Boolean(directorPlan.directorMissed),
            intent: directorPlan.narratorDirective ?? engineSettings.EmptyText,
            situation,
            responders: Array.isArray(directorPlan.responders)
              ? directorPlan.responders.map((responder) => responder.name ?? responder.slug)
              : [],
          };
      const loggedPlayerInput = userTurn !== null ? userTurn.rawText : engineSettings.EmptyText;
      const collectedSpendIds = new Set();
      const turnWarnings = [];
      const pedantSummary = { ...engineSettings.DefaultPedantSummary };
      const scribeSummary = { ...engineSettings.DefaultScribeSummary };
      let committedTurn = null;
      let turnLogged = false;

      try {
        let replaceStartIndex;
        let replaceCount;
        let replacementBeats;
        let updatedRawText;
        let updatedTruncated;

        if (isEligibleCast) {
          const earlierBoxes = assistantTurn.beats
            .slice(engineSettings.Zero, targetIndex)
            .map((beat) => SpeakerLabel.line(beat, TurnRole.Assistant, false));

          let brainDirection = null;
          const storedDirection = targetBeat.mindPacket?.direction;
          if (
            storedDirection !== null &&
            storedDirection !== undefined &&
            typeof storedDirection === engineSettings.ObjectType &&
            !Array.isArray(storedDirection)
          ) {
            brainDirection = TurnEngine.#normalizeBrainDirection(storedDirection);
          } else if (Array.isArray(directorPlan?.responders)) {
            let occurrenceIndex = engineSettings.Zero;
            for (let beatOffset = engineSettings.Zero; beatOffset < targetIndex; beatOffset += engineSettings.One) {
              if (assistantTurn.beats[beatOffset].characterId === targetCharacter.id) {
                occurrenceIndex += engineSettings.One;
              }
            }
            const matchingResponders = directorPlan.responders.filter((responder) => {
              return (
                responder !== null &&
                typeof responder === engineSettings.ObjectType &&
                (
                  responder.characterId === targetCharacter.id ||
                  (typeof responder.slug === engineSettings.StringType && responder.slug === targetCharacter.slug)
                )
              );
            });
            const matchedResponder = matchingResponders[occurrenceIndex];
            if (matchedResponder !== undefined) {
              brainDirection = TurnEngine.#normalizeBrainDirection(matchedResponder);
            }
          }
          if (brainDirection === null) {
            const fallbackReacting = targetIndex > engineSettings.Zero
              ? assistantTurn.beats[targetIndex - engineSettings.One].speakerName
              : (playerName || CharacterBrain.Settings.DefaultPlayerReference);
            brainDirection = Object.freeze({
              reacting: fallbackReacting,
              beatGoal: engineSettings.EmptyText,
              size: TurnSize.Default,
              refs: engineSettings.EmptyDirectionRefs,
              focus: engineSettings.EmptyText,
            });
          }

          const castBeatCount = assistantTurn.beats.filter((beat) => {
            return (
              beat.speakerType === SpeakerType.Character &&
              typeof beat.characterId === engineSettings.StringType &&
              beat.characterId.trim().length > engineSettings.Zero
            );
          }).length;
          const speakerCount = Math.max(engineSettings.One, castBeatCount);

          this.#throwIfAborted(signal);
          await this.#emitEvent(emit, engineSettings.Event.Phase, {
            phase: engineSettings.Phase.Replying,
            name: targetCharacter.name,
            slug: targetCharacter.slug,
            targetBeatId: beatId,
          });

          const brainStreamState = { emittedDelta: false, hasUnresetOutput: false };
          const { brainResult } = await this.#runCharacterBrainProse({
            campaign,
            settings,
            refusalPolicy,
            proseFallback,
            character: targetCharacter,
            brainModel,
            brainDirection,
            speakerCount,
            earlierBoxes,
            inSceneUserTurnLines,
            arrivingNonPlayerSet,
            timelineTurns,
            currentSceneTurns: sceneContext.currentSceneTurns,
            firstCurrentSceneSeq: sceneContext.firstCurrentSceneSeq,
            entriesByCharacterId,
            playerName,
            scribeState,
            nextEncounterNpcs,
            suspendedEncounterNpcs,
            allCharacters,
            sceneParticipantIds: [...nextState.presentIds, ...nextState.remoteIds],
            glossaryEntries,
            sliceScene: sceneContext.sliceScene,
            sceneNumber: nextState.sceneNumber,
            presentSubjectIds: sceneContext.presentSubjectIds,
            remoteSubjectIds: sceneContext.remoteSubjectIds,
            turnsById: sceneContext.turnsById,
            effectiveStyle,
            styleText: sceneContext.styleText,
            sceneStyleProfile: sceneContext.sceneStyleProfile,
            sceneAnchor: sceneContext.sceneAnchor,
            clockLine,
            hasSceneFacts: sceneContext.hasSceneFacts,
            isStandaloneContinue,
            effectiveIncludePlayer,
            flashbackFrame,
            characterRuleLines: sceneContext.characterRuleLines,
            characterStyleRuleLines: sceneContext.characterStyleRuleLines,
            overruleLines: sceneContext.overruleLines,
            playerNote,
            brainStreamIndex: targetIndex,
            targetBeatId: beatId,
            turnLogContext,
            turnWarnings,
            collectedSpendIds,
            emit,
            signal,
            streamState: brainStreamState,
          });

          if (brainResult.reply.length === engineSettings.Zero) {
            throw new Error(`${targetCharacter.name}${engineSettings.EmptyReplySuffix}`);
          }

          replaceStartIndex = targetIndex;
          replaceCount = engineSettings.One;
          replacementBeats = [
            {
              speakerType: SpeakerType.Character,
              characterId: targetCharacter.id,
              speakerName: targetCharacter.name,
              text: brainResult.reply,
              witnessIds: targetBeat.witnessIds,
              mindPacket: {
                thoughts: brainResult.thoughts,
                next: brainResult.next,
                direction: brainDirection,
              },
            },
          ];
          const finalPreviewBeats = [
            ...assistantTurn.beats.slice(engineSettings.Zero, targetIndex),
            replacementBeats[engineSettings.Zero],
            ...assistantTurn.beats.slice(targetIndex + engineSettings.One),
          ];
          updatedRawText = finalPreviewBeats
            .map((beat) => SpeakerLabel.line(beat, TurnRole.Assistant, false))
            .join(engineSettings.ParagraphSeparator);
          updatedTruncated = Boolean(brainResult.truncated);
        } else {
          const rawFirstCastIndex = assistantTurn.beats.findIndex((beat) => {
            return (
              beat.speakerType === SpeakerType.Character &&
              typeof beat.characterId === engineSettings.StringType &&
              beat.characterId.trim().length > engineSettings.Zero
            );
          });
          const firstCastIndex = rawFirstCastIndex < engineSettings.Zero
            ? assistantTurn.beats.length
            : rawFirstCastIndex;
          if (targetIndex >= firstCastIndex) {
            throw new ConflictError(engineSettings.RegenerateNarratorOrderError);
          }

          const arrivedEncounterNpcs = [];
          const remoteConnectedEncounterNpcs = [];
          const leftEncounterNpcs = [];
          if (profile.usesEncounterNpcs && Array.isArray(assistantTurn.encounterNpcsBefore)) {
            const preNpcById = new Map(assistantTurn.encounterNpcsBefore.map((npc) => [npc.id, npc]));
            for (const npc of nextEncounterNpcs) {
              const nextPresence = EncounterNpcRoster.presenceOf(npc);
              const priorNpc = preNpcById.get(npc.id);
              const priorPresence = priorNpc !== undefined
                ? EncounterNpcRoster.presenceOf(priorNpc)
                : EncounterNpcPresence.Departed;
              if (nextPresence === EncounterNpcPresence.Active && priorPresence !== EncounterNpcPresence.Active) {
                arrivedEncounterNpcs.push(npc);
              } else if (nextPresence === EncounterNpcPresence.Remote && priorPresence !== EncounterNpcPresence.Remote) {
                remoteConnectedEncounterNpcs.push(npc);
              } else if (
                nextPresence === EncounterNpcPresence.Departed &&
                priorPresence !== EncounterNpcPresence.Departed &&
                !EncounterNpcRoster.isMerged(npc)
              ) {
                leftEncounterNpcs.push(npc);
              }
            }
          }

          const walkOnDirections = Array.isArray(directorPlan?.walkOnDirections)
            ? directorPlan.walkOnDirections
            : engineSettings.EmptyWalkOnDirections;
          const narratorDirective = typeof directorPlan?.narratorDirective === engineSettings.StringType
            ? directorPlan.narratorDirective
            : engineSettings.EmptyText;
          const encounterAccepted = directorPlan?.encounterAccepted === true;
          const encounterBrief = typeof directorPlan?.encounterBrief === engineSettings.StringType
            ? directorPlan.encounterBrief
            : engineSettings.EmptyText;
          const {
            direction: narratorDirection,
            size: narratorSize,
            named: intentNamed,
          } = this.#buildNarratorDirection({
            narratorSize: directorPlan?.narratorSize,
            sceneChanged,
            profile,
            mode: assistantTurn.mode,
            narratorDirective,
            arrivingNonPlayerSet,
            nonArchivedById,
            encounterAccepted,
            encounterBrief,
            arrivedEncounterNpcs,
            remoteConnectedEncounterNpcs,
            leftEncounterNpcs,
            walkOnDirections,
            nextEncounterNpcs,
            nextState,
            normalizedOocNudge,
            openingAmbienceStrokes: storedOpeningAmbience,
          });
          const playerVoiceText = this.#buildPlayerVoiceText(
            playerChar,
            isStandaloneContinue && effectiveIncludePlayer,
          );
          const ensembleHasCastResponders = firstCastIndex < assistantTurn.beats.length;
          const responderCharacterIds = assistantTurn.beats
            .slice(firstCastIndex)
            .filter((beat) => {
              return (
                beat.speakerType === SpeakerType.Character &&
                typeof beat.characterId === engineSettings.StringType &&
                beat.characterId.trim().length > engineSettings.Zero
              );
            })
            .map((beat) => beat.characterId);
          const narratorContext = this.#prepareNarratorRunnerContext({
            campaign,
            profile,
            playerChar,
            playerName,
            nonArchivedById,
            allCharacters,
            nextState,
            scribeState,
            timelineTurns,
            currentSceneTurns: sceneContext.currentSceneTurns,
            inSceneUserTurnLines,
            userTurnText,
            playerNote,
            normalizedOocNudge,
            nextEncounterNpcs,
            suspendedEncounterNpcs,
            glossaryEntries,
            startedHooks: engineSettings.EmptyHooks,
            situation,
            narratorDirective,
            encounterBrief,
            narratorDirection,
            narratorSize,
            intentNamed,
            playerVoiceText,
            effectiveStyle,
            styleText: sceneContext.styleText,
            sceneStyleProfile: sceneContext.sceneStyleProfile,
            sceneAnchor: sceneContext.sceneAnchor,
            clockLine,
            forcedRelation: campaign.encounterConfig.forcedRelation,
            hasSceneFacts: sceneContext.hasSceneFacts,
            isStandaloneContinue,
            effectiveIncludePlayer,
            flashbackFrame,
            flashbackEraLabel,
            inFlashback,
            narratorRuleLines: sceneContext.narratorRuleLines,
            narratorStyleRuleLines: sceneContext.narratorStyleRuleLines,
            overruleLines: sceneContext.overruleLines,
            presentSubjectIds: sceneContext.presentSubjectIds,
            remoteSubjectIds: sceneContext.remoteSubjectIds,
            sliceScene: sceneContext.sliceScene,
            ensembleHasCastResponders,
            responderCharacterIds,
            composerModel,
            replyReserve: settings.replyReserve,
          });

          this.#throwIfAborted(signal);
          await this.#emitEvent(emit, engineSettings.Event.Phase, {
            phase: engineSettings.Phase.Narrating,
            targetBeatId: beatId,
          });

          const narratorStreamState = {
            emittedDelta: false,
            hasUnresetOutput: false,
            lastAttemptBeatSplitter: null,
          };
          const { narratorResult, winningBeatSplitter } = await this.#runNarratorProse({
            campaignId: campaign.id,
            settings,
            refusalPolicy,
            proseFallback,
            composerModel,
            profile,
            ensembleCastNames: narratorContext.ensembleCastNames,
            primaryNarratorPayload: narratorContext.primaryNarratorPayload,
            buildNarratorPayload: narratorContext.buildNarratorPayload,
            narratorStreamIndex: engineSettings.Zero,
            targetBeatId: beatId,
            turnLogContext,
            turnWarnings,
            collectedSpendIds,
            emit,
            signal,
            streamState: narratorStreamState,
          });

          if (winningBeatSplitter !== null) {
            const splitFinish = winningBeatSplitter.finish();
            if (emit !== null) {
              for (const packet of splitFinish.deltas) {
                await this.#emitBeatDelta(emit, packet, beatId);
              }
            }
            const finalizedBeats = narratorResult.narration.trim().length > engineSettings.Zero
              ? NarratorBeatSplitter.parse(narratorResult.narration, {
                  baseBeatIndex: engineSettings.Zero,
                  blockedSpeakers: narratorContext.ensembleCastNames,
                })
              : [];
            if (finalizedBeats.length === engineSettings.Zero) {
              throw new Error(engineSettings.NarratorEmptyText);
            }
            replacementBeats = finalizedBeats.map((splitBeat) => ({
              speakerType: splitBeat.speakerType,
              characterId: null,
              speakerName: splitBeat.speakerName,
              text: splitBeat.text,
              witnessIds: sceneContext.witnessIdsList,
              mindPacket: null,
            }));
          } else {
            if (narratorResult.narration.length === engineSettings.Zero) {
              throw new Error(engineSettings.NarratorEmptyText);
            }
            replacementBeats = [
              {
                speakerType: SpeakerType.Narrator,
                characterId: null,
                speakerName: SpeakerType.label(SpeakerType.Narrator),
                text: narratorResult.narration,
                witnessIds: sceneContext.witnessIdsList,
                mindPacket: null,
              },
            ];
          }

          replaceStartIndex = engineSettings.Zero;
          replaceCount = firstCastIndex;
          const finalPreviewBeats = [
            ...replacementBeats,
            ...assistantTurn.beats.slice(firstCastIndex),
          ];
          updatedRawText = finalPreviewBeats
            .map((beat) => SpeakerLabel.line(beat, TurnRole.Assistant, false))
            .join(engineSettings.ParagraphSeparator);
          updatedTruncated = Boolean(narratorResult.truncated);
        }

        this.#throwIfAborted(signal);
        const updatedAssistantTurn = this.#store.replaceAssistantBeatSegment({
          campaignId: campaign.id,
          turnId: assistantTurn.id,
          replaceStartIndex,
          replaceCount,
          replacementBeats,
          rawText: updatedRawText,
          truncated: updatedTruncated,
          spendIds: [...collectedSpendIds],
        });
        committedTurn = updatedAssistantTurn;

        this.#store.reportChangedTurns(campaign.id, {
          turns: [{ seq: updatedAssistantTurn.seq, witnessIds: updatedAssistantTurn.witnessIds }],
          removed: false,
        });

        await this.#emitEvent(emit, engineSettings.Event.Committed, {
          userTurn,
          assistantTurn: updatedAssistantTurn,
          sceneState: effectiveSceneState,
          hooks: currentHooks,
          ...(profile.usesEncounterNpcs ? { encounterNpcs: nextEncounterNpcs } : {}),
        });

        const { bookkeepingPending } = this.#schedulePostTurnBookkeeping({
          campaign,
          profile,
          settings,
          allCharacters,
          priorTurns,
          userTurn,
          assistantTurn: updatedAssistantTurn,
          preState,
          nextState,
          inFlashback,
          sceneChanged: false,
          scribeState,
          turnLogContext,
          loggedPlayerInput,
          normalizedOocNudge,
          loggedScene,
          loggedDirector,
          pedantSummary,
          scribeSummary,
          turnWarnings,
          signal,
          skipSceneBreakPasses: true,
        });
        turnLogged = true;

        return Object.freeze({
          userTurn,
          assistantTurn: updatedAssistantTurn,
          sceneState: effectiveSceneState,
          plan: directorPlan,
          truncated: updatedAssistantTurn.truncated,
          bookkeepingPending,
          hooks: currentHooks,
          warnings: turnWarnings,
          ...(profile.usesEncounterNpcs ? { encounterNpcs: nextEncounterNpcs } : {}),
        });
      } catch (turnError) {
        if (!turnLogged) {
          turnLogged = true;
          const failureStatus = AbortError.is(turnError) || signal?.aborted === true
            ? ReplyLogTurnStatus.Aborted
            : ReplyLogTurnStatus.Failed;
          this.#logTurnSummary({
            campaignId: campaign.id,
            campaignTitle: campaign.title ?? null,
            runId,
            turnSeq: assistantTurn.seq,
            userTurnId: userTurn === null ? null : userTurn.id,
            assistantTurnId: committedTurn === null ? null : committedTurn.id,
            action: ReplyLogAction.RegenerateBeat,
            status: failureStatus,
            mode: assistantTurn.mode,
            playerInput: loggedPlayerInput,
            oocNudge: normalizedOocNudge,
            scene: loggedScene,
            director: loggedDirector,
            beats: this.#mapBeatsForLog(committedTurn === null ? [] : committedTurn.beats),
            truncated: committedTurn === null ? false : committedTurn.truncated,
            pedant: pedantSummary,
            scribe: scribeSummary,
            warnings: turnWarnings,
            errorMessage: turnError instanceof Error ? turnError.message : String(turnError),
          });
        }
        throw turnError;
      }
    } finally {
      this.#inFlight.delete(campaignId);
    }
  }
  /**
   * @param {{campaignId: string}} options
   * @returns {Readonly<{deletedUserTurnId: string | null, deletedAssistantTurnId: string, deletedSeqs: Array<number>, restoredSceneState: object, restoredEncounterNpcs?: Array<object> | null, restoredHooks?: Array<object> | null}>}
   * @throws {Error}
   */
  deleteLastTurnPair(options = {}) {
    if (options === null || typeof options !== 'object' || Array.isArray(options)) {
      throw new TypeError('deleteLastTurnPair options must be a plain object.');
    }

    const { campaignId } = options;

    this.#acquireIdleLock(campaignId);
    try {
      const deleted = this.#store.runTransaction(() => {
        const latestRegenerable = this.#store.getLatestRegenerableTurn(campaignId);
        if (latestRegenerable === null) {
          throw new Error('Cannot delete: latest turns do not form a deletable turn.');
        }

        const deletedResult = this.#store.deleteLastTurnPair(campaignId);
        if (deletedResult === null) {
          throw new Error('Failed to delete latest turn pair.');
        }
        const changedTurns = latestRegenerable.userTurn === null
          ? [latestRegenerable.assistantTurn]
          : [latestRegenerable.userTurn, latestRegenerable.assistantTurn];
        this.#store.reportChangedTurns(campaignId, {
          turns: changedTurns.map((pairTurn) => ({
            seq: pairTurn.seq,
            witnessIds: this.#unionBeatWitnessIds(pairTurn),
          })),
          removed: true,
        });

        const snapshot = this.#loadCampaignSnapshot(campaignId);
        const profile = CampaignTypeProfile.for(snapshot.campaign.campaignType);
        if (profile.runsScribe) {
          const deletedTurnIds = [deletedResult.deletedUserTurnId, deletedResult.deletedAssistantTurnId]
            .filter((turnId) => turnId !== null);
          this.#withdrawFromSavedBook(
            campaignId,
            deletedTurnIds,
            snapshot.allTurns,
            snapshot.allCharacters,
            snapshot.campaign,
          );
          if (
            typeof deletedResult.deletedFlashbackExitId === TurnEngine.Settings.StringType &&
            deletedResult.deletedFlashbackExitId.trim().length > TurnEngine.Settings.Zero &&
            typeof this.#scribeService.withdrawFlashbackExit === TurnEngine.Settings.FunctionType
          ) {
            this.#scribeService.withdrawFlashbackExit(campaignId, deletedResult.deletedFlashbackExitId);
          }
        }
        return deletedResult;
      });

      const status = this.#bookkeepingStatus.get(campaignId);
      if (status !== undefined && deleted.deletedSeqs.includes(status.lastCompletedSeq)) {
        this.#bookkeepingStatus.delete(campaignId);
      }
      return Object.freeze({ ...deleted });
    } finally {
      this.#inFlight.delete(campaignId);
    }
  }

  /**
   * @param {{campaignId: string}} options
   * @returns {Readonly<{removedTurnCount: number, keptOpening: boolean, rewrittenRelationshipCharacters: string[]}>}
   * @throws {TypeError | RangeError | ConflictError | Error}
   */
  resetCampaignToTurnOne(options) {
    const engineSettings = TurnEngine.Settings;
    this.#assertPlainObject(options, engineSettings.ResetOptionsMessage);
    TurnEngine.#assertKnownOptionKeys(
      options,
      engineSettings.ResetOptionKeys,
      engineSettings.ResetUnknownOptionPrefix,
    );
    const { campaignId } = options;

    this.#acquireIdleLock(campaignId);
    try {
      if (this.#store.getRunningBrainRound(campaignId) !== null) {
        throw new ConflictError(engineSettings.ResetBrainRunningMessage);
      }
      const result = this.#store.runTransaction(() => {
        const reset = this.#store.resetCampaignToTurnOne(campaignId);
        if (reset === null) {
          throw new Error(`${engineSettings.ResetCampaignMissingPrefix}${campaignId}`);
        }
        if (CampaignTypeProfile.for(this.#store.getCampaign(campaignId).campaignType).runsScribe) {
          this.#scribeService.renewCampaignBook(campaignId);
        }
        return reset;
      });
      this.#bookkeepingStatus.delete(campaignId);
      return Object.freeze({ ...result });
    } finally {
      this.#inFlight.delete(campaignId);
    }
  }

  /**
   * @param {{campaignId: string, mode: string, povCharacterId?: string | null, eraLabel?: string, location: string, castIds?: ReadonlyArray<string>, initialNpcs?: ReadonlyArray<Record<string, unknown>>, signal?: AbortSignal | null}} [options]
   * @returns {Promise<Readonly<{campaign: object, encounterNpcs: Array<object>}>>}
   * @throws {TypeError | RangeError | ConflictError | AbortError | Error}
   */
  async startFlashback(options = {}) {
    const engineSettings = TurnEngine.Settings;
    this.#assertPlainObject(options, engineSettings.FlashbackStartOptionsError);
    const {
      campaignId,
      mode,
      povCharacterId = null,
      eraLabel = engineSettings.EmptyText,
      location,
      castIds = engineSettings.EmptyCastIds,
      initialNpcs = engineSettings.EmptyEncounterNpcs,
      signal = null,
    } = options;

    this.#acquireLock(campaignId);
    try {
      if (typeof mode !== engineSettings.StringType) {
        throw new TypeError(engineSettings.FlashbackModeTypeError);
      }
      FlashbackMode.label(mode);
      if (
        povCharacterId !== null &&
        (typeof povCharacterId !== engineSettings.StringType || povCharacterId.trim().length === engineSettings.Zero)
      ) {
        throw new RangeError(engineSettings.FlashbackPovIdError);
      }
      if (typeof eraLabel !== engineSettings.StringType) {
        throw new TypeError(engineSettings.FlashbackEraLabelTypeError);
      }
      if (typeof location !== engineSettings.StringType || location.trim().length === engineSettings.Zero) {
        throw new RangeError(engineSettings.FlashbackLocationError);
      }
      if (
        !Array.isArray(castIds) ||
        castIds.some((castId) => typeof castId !== engineSettings.StringType || castId.trim().length === engineSettings.Zero)
      ) {
        throw new RangeError(engineSettings.FlashbackCastIdsError);
      }
      if (!Array.isArray(initialNpcs)) {
        throw new TypeError(engineSettings.FlashbackInitialNpcsError);
      }
      AbortError.requireSignal(signal);
      this.#throwIfAborted(signal);

      await this.awaitBookkeeping(campaignId, { signal });
      this.#throwIfAborted(signal);

      const snapshot = this.#loadCampaignSnapshot(campaignId);
      const { campaign, allCharacters } = snapshot;
      if (campaign.sceneState.flashback !== null) {
        throw new ConflictError(engineSettings.FlashbackAlreadyActiveError);
      }

      const profile = CampaignTypeProfile.for(campaign.campaignType);
      const isEnsemble = profile.usesCharacterBrains;
      const nonArchivedChars = allCharacters.filter((character) => !character.archived);
      const nonArchivedById = new Map(nonArchivedChars.map((character) => [character.id, character]));

      let resolvedPovCharacterId = null;
      let povName = engineSettings.FlashbackSoloFallbackPovName;
      if (povCharacterId !== null) {
        const trimmedPovId = povCharacterId.trim();
        const povCharacter = nonArchivedById.get(trimmedPovId);
        if (povCharacter === undefined) {
          throw new RangeError(`${engineSettings.FlashbackPovNotFoundPrefix}${trimmedPovId}`);
        }
        resolvedPovCharacterId = povCharacter.id;
        povName = povCharacter.name;
      } else if (isEnsemble) {
        throw new RangeError(engineSettings.FlashbackPovRequiredError);
      } else if (
        typeof campaign.playerCharacterId === engineSettings.StringType &&
        campaign.playerCharacterId.length > engineSettings.Zero
      ) {
        const playerCharacter = nonArchivedById.get(campaign.playerCharacterId);
        if (playerCharacter !== undefined) {
          resolvedPovCharacterId = playerCharacter.id;
          povName = playerCharacter.name;
        }
      }

      const listenerIds = [];
      if (mode === FlashbackMode.Told && isEnsemble) {
        const seenListenerIds = new Set();
        for (const participantId of [...campaign.sceneState.presentIds, ...campaign.sceneState.remoteIds]) {
          if (
            participantId !== resolvedPovCharacterId &&
            nonArchivedById.has(participantId) &&
            !seenListenerIds.has(participantId)
          ) {
            seenListenerIds.add(participantId);
            listenerIds.push(participantId);
          }
        }
      }

      const resolvedCastIds = [];
      const seenCastIds = new Set();
      for (const rawCastId of castIds) {
        const trimmedCastId = rawCastId.trim();
        if (!nonArchivedById.has(trimmedCastId)) {
          throw new RangeError(`${engineSettings.FlashbackCastNotFoundPrefix}${trimmedCastId}`);
        }
        if (!seenCastIds.has(trimmedCastId)) {
          seenCastIds.add(trimmedCastId);
          resolvedCastIds.push(trimmedCastId);
        }
      }
      if (isEnsemble) {
        if (resolvedCastIds.length === engineSettings.Zero && resolvedPovCharacterId !== null) {
          resolvedCastIds.push(resolvedPovCharacterId);
        }
      } else if (
        typeof campaign.playerCharacterId === engineSettings.StringType &&
        nonArchivedById.has(campaign.playerCharacterId) &&
        !seenCastIds.has(campaign.playerCharacterId)
      ) {
        resolvedCastIds.push(campaign.playerCharacterId);
      }

      const started = this.#store.startFlashback({
        campaignId,
        mode,
        povCharacterId: resolvedPovCharacterId,
        povName,
        eraLabel: eraLabel.trim(),
        location: location.trim(),
        castIds: resolvedCastIds,
        listenerIds,
        initialNpcs: [...initialNpcs],
      });
      return Object.freeze({
        campaign: started.campaign,
        encounterNpcs: started.encounterNpcs,
      });
    } finally {
      this.#inFlight.delete(campaignId);
    }
  }

  /**
   * @param {{campaignId: string, signal?: AbortSignal | null}} [options]
   * @returns {Promise<Readonly<{campaign: object, encounterNpcs: Array<object>, exitTurn: object | null, knowledgeEntryIds: ReadonlyArray<string>, widenedFactCount: number}>>}
   * @throws {TypeError | RangeError | ConflictError | AbortError | Error}
   */
  async endFlashback(options = {}) {
    const engineSettings = TurnEngine.Settings;
    this.#assertPlainObject(options, engineSettings.FlashbackEndOptionsError);
    const { campaignId, signal = null } = options;

    this.#acquireLock(campaignId);
    try {
      AbortError.requireSignal(signal);
      this.#throwIfAborted(signal);

      await this.awaitBookkeeping(campaignId, { signal });
      this.#throwIfAborted(signal);

      const snapshot = this.#loadCampaignSnapshot(campaignId);
      const { campaign, settings, allCharacters } = snapshot;
      const flashback = campaign.sceneState.flashback;
      if (flashback === null) {
        throw new ConflictError(engineSettings.FlashbackNotActiveError);
      }

      const flashbackTurns = this.#store.listFlashbackTurns(campaignId, flashback.id);
      if (flashbackTurns.length === engineSettings.Zero) {
        const restored = this.#store.restoreSuspendedFlashback(campaignId);
        return Object.freeze({
          campaign: restored.campaign,
          encounterNpcs: restored.encounterNpcs,
          exitTurn: null,
          knowledgeEntryIds: engineSettings.EmptyKnowledgeEntryIds,
          widenedFactCount: engineSettings.Zero,
        });
      }

      const profile = CampaignTypeProfile.for(campaign.campaignType);
      const firstSeq = flashbackTurns[engineSettings.Zero].seq;
      const lastSeq = flashbackTurns[flashbackTurns.length - engineSettings.One].seq;

      if (flashback.mode === FlashbackMode.Private) {
        if (profile.runsScribe) {
          await this.#scribeService.updateMemory({
            campaignId,
            upToSeq: lastSeq,
            signal,
          });
          this.#throwIfAborted(signal);
        }
        const restored = this.#store.restoreSuspendedFlashback(campaignId);
        return Object.freeze({
          campaign: restored.campaign,
          encounterNpcs: restored.encounterNpcs,
          exitTurn: null,
          knowledgeEntryIds: engineSettings.EmptyKnowledgeEntryIds,
          widenedFactCount: engineSettings.Zero,
        });
      }

      let subjectIdMap = new Map();
      if (profile.runsScribe) {
        await this.#scribeService.updateMemory({
          campaignId,
          upToSeq: lastSeq,
          signal,
        });
        this.#throwIfAborted(signal);

        const subjectCharacterIds = [];
        const seenSubjectCharIds = new Set();
        for (const candidateId of [
          ...(flashback.povCharacterId !== null ? [flashback.povCharacterId] : []),
          ...flashback.listenerIds,
        ]) {
          if (!seenSubjectCharIds.has(candidateId)) {
            seenSubjectCharIds.add(candidateId);
            subjectCharacterIds.push(candidateId);
          }
        }
        if (
          subjectCharacterIds.length > engineSettings.Zero &&
          typeof this.#scribeService.ensureCharacterSubjects === engineSettings.FunctionType
        ) {
          subjectIdMap = this.#scribeService.ensureCharacterSubjects(campaignId, subjectCharacterIds);
        } else {
          for (const character of allCharacters) {
            if (
              typeof character.scribeSubjectId === engineSettings.StringType &&
              character.scribeSubjectId.trim().length > engineSettings.Zero
            ) {
              subjectIdMap.set(character.id, character.scribeSubjectId.trim());
            }
          }
        }
      }

      const slotNames = CampaignModelSettings.Settings.SlotNames;
      const rawScribeModel = typeof settings.models[slotNames.Scribe] === engineSettings.StringType
        ? settings.models[slotNames.Scribe].trim()
        : engineSettings.EmptyText;
      const rawDirectorModel = typeof settings.models[slotNames.Director] === engineSettings.StringType
        ? settings.models[slotNames.Director].trim()
        : engineSettings.EmptyText;
      const usesScribeSlot = rawScribeModel.length > engineSettings.Zero;
      const summaryModel = usesScribeSlot ? rawScribeModel : rawDirectorModel;
      if (summaryModel.length === engineSettings.Zero) {
        throw new Error(engineSettings.FlashbackSummaryModelError);
      }
      const summarySampling = usesScribeSlot
        ? settings.sampling[slotNames.Scribe]
        : settings.sampling[slotNames.Director];
      const logicFallback = TurnEngine.#resolveFallbackSlot(settings, slotNames.LogicFallback);
      const refusalPolicy = RefusalPolicy.isValid(campaign.refusalPolicy)
        ? campaign.refusalPolicy
        : RefusalPolicy.Default;

      const nonArchivedById = new Map(
        allCharacters.filter((character) => !character.archived).map((character) => [character.id, character]),
      );
      const listenerNames = flashback.listenerIds
        .map((listenerId) => nonArchivedById.get(listenerId)?.name ?? engineSettings.EmptyText)
        .filter((listenerName) => listenerName.trim().length > engineSettings.Zero);

      const summary = await FlashbackSummarizer.summarize({
        povName: flashback.povName,
        listenerNames,
        eraLabel: flashback.eraLabel,
        flashbackLocation: campaign.sceneState.location,
        presentLocation: flashback.suspendedScene.location,
        prosePov: campaign.prosePov,
        proseTense: campaign.proseTense,
        turns: flashbackTurns,
        model: summaryModel,
        fallbackModel: logicFallback.model,
        fallbackSampling: logicFallback.sampling,
        sampling: summarySampling,
        refusalPolicy,
        client: this.#client,
        modelCatalog: this.#modelCatalog,
        store: this.#store,
        campaignId,
        signal,
      });
      this.#throwIfAborted(signal);

      let scribeBookUpdate = null;
      let widenedFactCount = engineSettings.Zero;
      if (profile.runsScribe && flashback.povCharacterId !== null) {
        const povSubjectId = subjectIdMap.get(flashback.povCharacterId) ?? null;
        const listenerSubjectIds = [];
        const seenListenerSubjects = new Set();
        for (const listenerId of flashback.listenerIds) {
          const subjectId = subjectIdMap.get(listenerId);
          if (
            typeof subjectId === engineSettings.StringType &&
            subjectId.trim().length > engineSettings.Zero &&
            !seenListenerSubjects.has(subjectId)
          ) {
            seenListenerSubjects.add(subjectId);
            listenerSubjectIds.push(subjectId);
          }
        }
        if (
          povSubjectId !== null &&
          listenerSubjectIds.length > engineSettings.Zero &&
          typeof this.#scribeService.prepareFlashbackExitWidening === engineSettings.FunctionType
        ) {
          const widening = this.#scribeService.prepareFlashbackExitWidening({
            campaignId,
            flashbackId: flashback.id,
            firstSeq,
            lastSeq,
            povSubjectId,
            listenerSubjectIds,
          });
          scribeBookUpdate = widening.scribeBookUpdate;
          widenedFactCount = widening.widenedFactCount;
        }
      }

      const committed = this.#store.commitFlashbackExit({
        campaignId,
        bridgeText: summary.bridgeText,
        knowledgeText: summary.knowledgeText,
        spendIds: [...summary.spendIds],
        scribeBookUpdate,
      });
      return Object.freeze({
        campaign: committed.campaign,
        encounterNpcs: committed.encounterNpcs,
        exitTurn: committed.exitTurn,
        knowledgeEntryIds: Object.freeze([...committed.knowledgeEntryIds]),
        widenedFactCount,
      });
    } finally {
      this.#inFlight.delete(campaignId);
    }
  }

  /**
   * @param {{campaignId: string, turnId: string, text: string, beatId?: string | null}} options
   * @returns {{turn: object, fixedFindings: ReadonlyArray<object>}}
   * @throws {Error}
   */
  editTurn(options = {}) {
    if (options === null || typeof options !== 'object' || Array.isArray(options)) {
      throw new TypeError('editTurn options must be a plain object.');
    }

    const {
      campaignId,
      turnId,
      text,
      beatId = null,
    } = options;

    this.#acquireIdleLock(campaignId);
    try {
      if (typeof turnId !== 'string' || turnId.trim().length === 0) {
        throw new RangeError('turnId must be a non-empty string.');
      }
      if (typeof text !== 'string') {
        throw new TypeError('text must be a string.');
      }
      if (text.trim().length === 0) {
        throw new RangeError('text must not be empty.');
      }
      if (beatId !== null && (typeof beatId !== 'string' || beatId.trim().length === 0)) {
        throw new RangeError('beatId must be null or a non-empty string.');
      }

      return this.#store.runTransaction(() => {
        const turn = this.#store.getTurn(campaignId, turnId);
        if (turn === null) {
          throw new RangeError(`Turn not found: ${turnId}`);
        }

        let targetBeatId;
        if (beatId !== null) {
          const belongsToTurn = Array.isArray(turn.beats) && turn.beats.some((beat) => beat.id === beatId);
          if (!belongsToTurn) {
            throw new RangeError(`Beat ${beatId} does not belong to turn ${turnId}.`);
          }
          targetBeatId = beatId;
        } else if (Array.isArray(turn.beats) && turn.beats.length === 1) {
          targetBeatId = turn.beats[0].id;
        } else {
          throw new RangeError('beatId is required when editing a multi-beat turn.');
        }

        const editedBeat = turn.beats.find((beat) => beat.id === targetBeatId);
        const updatedTurn = this.#store.updateBeatText(campaignId, targetBeatId, text);
        if (updatedTurn === null) {
          throw new Error(`Failed to update beat text for beat ${targetBeatId}.`);
        }
        let fixedFindings = Object.freeze([]);
        if (editedBeat.text !== text) {
          this.#store.reportChangedTurns(campaignId, {
            turns: [{ seq: turn.seq, witnessIds: editedBeat.witnessIds }],
            removed: false,
          });
          if (this.#pedantService !== null) {
            fixedFindings = this.#pedantService.reassessTurnFindings(campaignId, turnId);
          }
        }

        const snapshot = this.#loadCampaignSnapshot(campaignId);
        const profile = CampaignTypeProfile.for(snapshot.campaign.campaignType);
        if (profile.runsScribe) {
          this.#withdrawFromSavedBook(
            campaignId,
            [turnId],
            snapshot.allTurns,
            snapshot.allCharacters,
            snapshot.campaign,
            { markDirty: true },
          );
        }

        return Object.freeze({ turn: updatedTurn, fixedFindings });
      });
    } finally {
      this.#inFlight.delete(campaignId);
    }
  }

  /**
   * @param {ReadonlyArray<string> | null | undefined} left
   * @param {ReadonlyArray<string> | null | undefined} right
   * @returns {boolean}
   */
  static #sameStringSet(left, right) {
    const leftSet = new Set(Array.isArray(left) ? left : []);
    const rightSet = new Set(Array.isArray(right) ? right : []);
    if (leftSet.size !== rightSet.size) {
      return false;
    }
    for (const item of leftSet) {
      if (!rightSet.has(item)) {
        return false;
      }
    }
    return true;
  }

  /**
   * @param {{isAway: boolean, characterId: string | null, writtenCastIdSet: ReadonlySet<string>, sceneUserWitnessIds: string[]}} line
   * @returns {{witnessIds: string[], sceneLine: boolean}}
   */
  static #playerLineAudience({ isAway, characterId, writtenCastIdSet, sceneUserWitnessIds }) {
    const sceneLine = isAway && writtenCastIdSet.has(characterId);
    return {
      witnessIds: isAway && !sceneLine ? [characterId] : sceneUserWitnessIds,
      sceneLine,
    };
  }

  /**
   * @param {object} options
   * @param {ReadonlyArray<string>} allowedKeys
   * @param {string} unknownPrefix
   * @returns {void}
   * @throws {TypeError}
   */
  static #assertKnownOptionKeys(options, allowedKeys, unknownPrefix) {
    for (const optionKey of Object.keys(options)) {
      if (!allowedKeys.includes(optionKey)) {
        throw new TypeError(`${unknownPrefix}${optionKey}`);
      }
    }
  }

  /**
   * @param {{[flashbackId]: string | null}} turn
   * @returns {boolean}
   */
  static #isOutsideFlashback(turn) {
    return turn.flashbackId === null || turn.flashbackId === undefined;
  }

  /**
   * @param {{turns: ReadonlyArray<object>, introducedTurnSeq: number, characterId: string}} options
   * @returns {ReadonlyArray<string>}
   * @throws {TypeError}
   */
  static mergedWitnessBeatIds(options) {
    const engineSettings = TurnEngine.Settings;
    PlainObjectCheck.assert(options, engineSettings.MergedWitnessOptionsLabel);
    TurnEngine.#assertKnownOptionKeys(
      options,
      engineSettings.MergedWitnessOptionKeys,
      engineSettings.MergedWitnessUnknownOptionPrefix,
    );
    const { turns, introducedTurnSeq, characterId } = options;
    if (!Array.isArray(turns)) {
      throw new TypeError(engineSettings.MergedWitnessTurnsError);
    }
    if (!Number.isInteger(introducedTurnSeq) || introducedTurnSeq < engineSettings.Zero) {
      throw new TypeError(engineSettings.MergedWitnessSeqError);
    }
    if (typeof characterId !== engineSettings.StringType || characterId.trim().length === engineSettings.Zero) {
      throw new TypeError(engineSettings.MergedWitnessCharacterError);
    }
    const playerSeq = introducedTurnSeq - engineSettings.One;
    const startsAtPlayerTurn = turns.some((turn) => turn.seq === playerSeq && turn.role === TurnRole.User);
    const firstSeq = startsAtPlayerTurn ? playerSeq : introducedTurnSeq;
    return Object.freeze(
      turns
        .filter((turn) => turn.seq >= firstSeq && TurnEngine.#isOutsideFlashback(turn))
        .flatMap((turn) => turn.beats.filter(
          (beat) => !PlayerMessageReader.isAwayStoredBeat(turn, beat) && !beat.witnessIds.includes(characterId),
        ))
        .map((beat) => beat.id),
    );
  }

  /**
   * @param {ReadonlyArray<object>} turns
   * @param {ReadonlyArray<{characterId: string, witnessBeatIds: ReadonlyArray<string>}>} merges
   * @param {boolean} isWitness
   * @returns {ReadonlyArray<object>}
   */
  static #changeBeatWitnesses(turns, merges, isWitness) {
    if (merges.length === TurnEngine.Settings.Zero) {
      return turns;
    }
    return turns.map((turn) => Object.freeze({
      ...turn,
      beats: Object.freeze(turn.beats.map((beat) => {
        let { witnessIds } = beat;
        for (const { characterId, witnessBeatIds } of merges) {
          if (witnessBeatIds.includes(beat.id)) {
            witnessIds = isWitness
              ? [...witnessIds, characterId]
              : witnessIds.filter((witnessId) => witnessId !== characterId);
          }
        }
        return witnessIds === beat.witnessIds
          ? beat
          : Object.freeze({ ...beat, witnessIds: Object.freeze(witnessIds) });
      })),
    }));
  }

  /**
   * @param {{beats: ReadonlyArray<{witnessIds: ReadonlyArray<string>}>}} turn
   * @returns {string[]}
   */
  #unionBeatWitnessIds(turn) {
    return [...new Set(turn.beats.flatMap((beat) => beat.witnessIds))];
  }

  /**
   * @param {unknown} campaignId
   * @returns {void}
   * @throws {RangeError}
   */
  #assertCampaignId(campaignId) {
    if (
      typeof campaignId !== TurnEngine.Settings.StringType ||
      campaignId.trim().length === TurnEngine.Settings.Zero
    ) {
      throw new RangeError(TurnEngine.Settings.CampaignIdRequiredMessage);
    }
  }

  /**
   * @param {unknown} options
   * @param {string} message
   * @returns {void}
   * @throws {TypeError}
   */
  #assertPlainObject(options, message) {
    if (options === null || typeof options !== TurnEngine.Settings.ObjectType || Array.isArray(options)) {
      throw new TypeError(message);
    }
  }

  /**
   * @param {string} campaignId
   * @returns {void}
   * @throws {Error}
   */
  #acquireLock(campaignId) {
    this.#assertCampaignId(campaignId);
    if (this.#inFlight.has(campaignId)) {
      throw new ConflictError(`A turn operation is already in flight for campaign ${campaignId}.`);
    }
    this.#inFlight.add(campaignId);
  }

  /**
   * @param {string} campaignId
   * @returns {void}
   * @throws {Error}
   */
  #acquireIdleLock(campaignId) {
    this.#acquireLock(campaignId);
    if (this.#bookkeepingJobs.has(campaignId)) {
      this.#inFlight.delete(campaignId);
      throw new ConflictError(TurnEngine.Settings.BookkeepingConflictMessage);
    }
  }

  /**
   * @param {AbortSignal | null} signal
   * @returns {void}
   * @throws {Error}
   */
  #throwIfAborted(signal) {
    AbortError.throwIfAborted(signal, AbortError.Settings.TurnMessage);
  }

  /**
   * @param {unknown} error
   * @param {AbortSignal | null} signal
   * @returns {void}
   * @throws {Error}
   */
  #rethrowIfAborted(error, signal) {
    if (AbortError.is(error)) {
      throw error;
    }
    this.#throwIfAborted(signal);
  }

  /**
   * @param {((payload: {event: string, data: unknown}) => void | Promise<void>) | null} emit
   * @param {string} event
   * @param {unknown} data
   * @returns {Promise<void>}
   * @throws {Error}
   */
  async #emitEvent(emit, event, data) {
    if (emit !== null) {
      await emit({ event, data });
    }
  }

  /**
   * @param {((payload: {event: string, data: unknown}) => void | Promise<void>) | null} emit
   * @param {{beatIndex: number, speakerType: string, slug: string, speakerName: string, delta: string}} packet
   * @param {string | null} [targetBeatId]
   * @returns {Promise<void>}
   * @throws {Error}
   */
  async #emitBeatDelta(emit, packet, targetBeatId = null) {
    await this.#emitEvent(emit, TurnEngine.Settings.Event.BeatDelta, {
      beatIndex: packet.beatIndex,
      speakerType: packet.speakerType,
      slug: packet.slug,
      speakerName: packet.speakerName,
      delta: packet.delta,
      ...(targetBeatId !== null ? { targetBeatId } : {}),
    });
  }

  /**
   * @param {string} campaignId
   * @returns {{campaign: object, settings: object, allCharacters: Array<object>, allTurns: Array<object>}}
   * @throws {RangeError}
   */
  #loadCampaignSnapshot(campaignId) {
    const campaign = this.#store.getCampaign(campaignId);
    if (campaign === null) {
      throw new RangeError(`Campaign not found: ${campaignId}`);
    }
    const globalSettings = this.#store.getSettings();
    const resolvedSettings = CampaignModelSettings.resolveForCampaign(this.#store, campaignId, globalSettings);
    const settings = {
      ...globalSettings,
      models: resolvedSettings.models,
      sampling: resolvedSettings.sampling,
    };
    const pageLimit = TurnEngine.Settings.DefaultPageLimit;

    const allCharacters = [];
    let charCursor = null;
    while (true) {
      const charPage = this.#store.listCharacters(campaignId, {
        includeArchived: true,
        limit: pageLimit,
        after: charCursor,
      });
      allCharacters.push(...charPage.items);
      if (charPage.nextCursor === null) {
        break;
      }
      charCursor = charPage.nextCursor;
    }

    const turnPages = [];
    let beforeSeq = null;
    while (true) {
      const turnPage = this.#store.listTurns(campaignId, {
        limit: pageLimit,
        beforeSeq,
      });
      turnPages.push(...turnPage.items);
      if (turnPage.nextCursor === null) {
        break;
      }
      beforeSeq = turnPage.nextCursor;
    }
    const allTurns = turnPages.sort((leftTurn, rightTurn) => leftTurn.seq - rightTurn.seq);

    return {
      campaign: {
        ...campaign,
        rules: this.#store.listCampaignRules(campaignId),
        sceneStyles: this.#store.getCampaignSceneStyles(campaignId),
        sceneStyleProfiles: this.#store.getCampaignSceneStyleProfiles(campaignId),
      },
      settings,
      allCharacters,
      allTurns,
    };
  }

  /**
   * @param {object} log
   * @param {readonly object[]} remainingTurns
   * @param {readonly object[]} allCharacters
   * @param {object} campaign
   * @returns {object}
   * @throws {Error}
   */
  #recoverMissingScenes(log, remainingTurns, allCharacters, campaign) {
    const sortedTurns = [...remainingTurns].sort((leftTurn, rightTurn) => leftTurn.seq - rightTurn.seq);
    const matchedPlayer = campaign.playerCharacterId
      ? allCharacters.find((character) => character.id === campaign.playerCharacterId)
      : undefined;
    const playerName = matchedPlayer === undefined ? null : matchedPlayer.name;
    const intake = ScribeIntakeAdapter.fromTurns(sortedTurns, {
      playerCharacterId: campaign.playerCharacterId,
      playerName,
    });
    const order = sortedTurns.map((turn) => ({ id: turn.id, position: turn.seq }));
    const fingerprints = new Map(intake.messages.map((message) => [message.id, message.fingerprint]));
    const domainSources = Object.freeze({
      characters: allCharacters,
      encounterNpcs:
        typeof this.#store.listAllEncounterNpcs === TurnEngine.Settings.FunctionType
          ? this.#store.listAllEncounterNpcs(campaign.id)
          : [],
    });
    let state = ScribeReplay.run(log, order, null, fingerprints, null, null, intake.messages, domainSources);

    const missingTurns = sortedTurns.filter((turn) => {
      return Object.hasOwn(log.read, turn.id) && ScribeKnowledge.sceneAt(state, turn.seq) === null;
    });
    if (missingTurns.length === 0) {
      return state;
    }

    if (typeof this.#scribeService.synthesizeSceneOperations !== 'function') {
      throw new Error('scribeService.synthesizeSceneOperations() is required for Scribe scene recovery.');
    }

    const charactersById = new Map(allCharacters.map((character) => [character.id, character]));
    const recoverySceneOps = this.#scribeService.synthesizeSceneOperations(missingTurns, charactersById);
    if (recoverySceneOps.length > 0) {
      const sourcesByPosition = new Map(intake.messages.map((message) => [message.position, message]));
      ScribeLogCore.append(log, state, recoverySceneOps, {
        messages: [],
        origin: ScribeLogCore.Origin.Story,
        sources: sourcesByPosition,
        results: new Map(),
      });
      state = ScribeReplay.run(log, order, null, fingerprints, null, null, intake.messages, domainSources);
    }

    return state;
  }

  /**
   * @param {string} campaignId
   * @param {readonly string[]} turnIds
   * @param {readonly object[]} remainingTurns
   * @param {readonly object[]} allCharacters
   * @param {object} campaign
   * @param {{markDirty?: boolean, maxLastTurnSeq?: number | null}} [options]
   * @returns {boolean}
   * @throws {Error}
   */
  #withdrawFromSavedBook(
    campaignId,
    turnIds,
    remainingTurns,
    allCharacters,
    campaign,
    { markDirty = false, maxLastTurnSeq = null } = {},
  ) {
    const bookRow = this.#store.getScribeBook(campaignId);
    if (bookRow === null) {
      return false;
    }
    const log = JSON.parse(bookRow.bookJson);
    const hasReadTurn = turnIds.some((turnId) => Object.hasOwn(log.read, turnId));
    const initialRevision = log.revision;
    ScribeLogCore.withdrawSources(log, new Set(turnIds));
    const needsSeqRewind = maxLastTurnSeq !== null && bookRow.lastTurnSeq > maxLastTurnSeq;
    if (!hasReadTurn && log.revision === initialRevision && !needsSeqRewind) {
      return false;
    }

    this.#recoverMissingScenes(log, remainingTurns, allCharacters, campaign);
    const readSeqs = remainingTurns
      .filter((turn) => Object.hasOwn(log.read, turn.id))
      .map((turn) => turn.seq);
    const computedLastTurnSeq = readSeqs.length > 0 ? Math.max(...readSeqs) : 0;
    const lastTurnSeq = maxLastTurnSeq !== null
      ? Math.min(computedLastTurnSeq, maxLastTurnSeq)
      : computedLastTurnSeq;
    this.#store.saveScribeBook(campaignId, {
      bookJson: JSON.stringify(log),
      lastTurnSeq,
      dirty: markDirty ? true : bookRow.dirty,
    });
    return true;
  }

  /**
   * @param {object} character
   * @param {object} settings
   * @returns {string}
   * @throws {Error}
   */
  #resolveCharacterModel(character, settings) {
    const engineSettings = TurnEngine.Settings;
    const overrideModel = typeof character.modelOverride === 'string'
      ? character.modelOverride.trim()
      : engineSettings.EmptyText;
    const tierModel = typeof settings.models[character.tier] === 'string'
      ? settings.models[character.tier].trim()
      : engineSettings.EmptyText;
    const resolvedModel = overrideModel.length > 0 ? overrideModel : tierModel;
    if (resolvedModel.length === 0) {
      throw new Error(`Model is not configured for ${character.name} (${character.tier}).`);
    }
    return resolvedModel;
  }

  /**
   * @param {readonly string[]} characterIds
   * @param {ReadonlyMap<string, object>} nonArchivedById
   * @returns {string[]}
   */
  #collectSubjectIds(characterIds, nonArchivedById) {
    const subjectIds = [];
    for (const characterId of characterIds) {
      const character = nonArchivedById.get(characterId);
      if (
        character !== undefined &&
        typeof character.scribeSubjectId === 'string' &&
        character.scribeSubjectId.trim().length > 0
      ) {
        subjectIds.push(character.scribeSubjectId.trim());
      }
    }
    return subjectIds;
  }

  /**
   * @param {{models: Record<string, string>, sampling: Record<string, object>}} settings
   * @param {string} slotName
   * @returns {Readonly<{model: string | null, sampling: object}>}
   */
  static #resolveFallbackSlot(settings, slotName) {
    const engineSettings = TurnEngine.Settings;
    const rawModel = settings.models[slotName];
    const model =
      typeof rawModel === engineSettings.StringType && rawModel.trim().length > engineSettings.Zero
        ? rawModel.trim()
        : null;
    const sampling = settings.sampling[slotName]
      ?? CampaignModelSettings.Settings.DefaultSampling[slotName];
    return Object.freeze({ model, sampling });
  }

  /**
   * @param {unknown} attemptError
   * @param {{discard: () => void, hasFlushed: () => boolean} | null} attemptStreamBuffer
   * @returns {void}
   */
  static #handleStreamAttemptError(attemptError, attemptStreamBuffer) {
    const engineSettings = TurnEngine.Settings;
    if (attemptStreamBuffer !== null) {
      attemptStreamBuffer.discard();
    }
    if (
      attemptError !== null &&
      typeof attemptError === engineSettings.ObjectType &&
      attemptError.isContentRefusal === true
    ) {
      attemptError.streamFlushed = attemptStreamBuffer !== null && attemptStreamBuffer.hasFlushed();
    }
  }

  /**
   * @param {string} speakerLabel
   * @param {string} recoveryKind
   * @param {string} finalModel
   * @returns {string}
   */
  static #formatProseRecoveryWarning(speakerLabel, recoveryKind, finalModel) {
    const engineSettings = TurnEngine.Settings;
    if (recoveryKind === RefusalRouter.Settings.StepKind.RetryNonExplicit) {
      return `${speakerLabel}${engineSettings.RefusalRetryWarningSuffix}`;
    }
    if (recoveryKind === ProseRecoveryRunner.Settings.RecoveryKind.DegenerateRetry) {
      return `${speakerLabel}${engineSettings.DegenerateRetryWarningSuffix}`;
    }
    if (recoveryKind === ProseRecoveryRunner.Settings.RecoveryKind.DegenerateFallback) {
      return `${speakerLabel}${engineSettings.DegenerateFallbackWarningInfix}${finalModel}${engineSettings.RefusalWarningPeriod}`;
    }
    return `${speakerLabel}${engineSettings.RefusalFallbackWarningInfix}${finalModel}${engineSettings.RefusalWarningPeriod}`;
  }

  /**
   * @param {ReadonlyArray<string>} spendIds
   * @param {Set<string>} targetSet
   * @returns {void}
   */
  static #collectSpendIds(spendIds, targetSet) {
    for (const spendId of spendIds) {
      targetSet.add(spendId);
    }
  }

  /**
   * @param {{campaignId: string, stage: string, speaker: string, model: string, action: string, reason: string | null}} info
   * @returns {void}
   */
  #logDegenerateRetry(info) {
    this.#serverLog?.warn(TurnEngine.Settings.LogEvent.ProseDegenerateRetry, info);
  }

  /**
   * @param {string} model
   * @param {number} replyReserve
   * @returns {ReturnType<typeof RequestBudget.create>}
   * @throws {TypeError | RangeError | Error}
   */
  #createModelBudget(model, replyReserve) {
    return RequestBudget.create({
      contextLength: this.#modelCatalog.contextLength(model),
      replyReserve,
      charsPerToken: RequestBudget.charsPerToken({
        store: this.#store,
        model,
      }),
    });
  }

  /**
   * @param {{estimate: (text: string) => number}} budget
   * @param {ReadonlyArray<Readonly<{role: string, content: string}>>} messages
   * @returns {number}
   * @throws {TypeError}
   */
  static #estimateMessagesTokens(budget, messages) {
    return messages.reduce((total, message) => total + budget.estimate(message.content), 0);
  }

  /**
   * @param {unknown} npc
   * @returns {boolean}
   */
  static #isNonDepartedNpc(npc) {
    if (npc === null || typeof npc !== TurnEngine.Settings.ObjectType) {
      return false;
    }
    if (EncounterNpcPresence.isValid(npc.presence)) {
      return npc.presence !== EncounterNpcPresence.Departed;
    }
    return npc.active === true;
  }

  /**
   * @param {ReadonlyArray<object>} npcs
   * @param {boolean} includePrivatePersonality
   * @returns {Array<string>}
   */
  #collectEncounterNpcHaystack(npcs, includePrivatePersonality) {
    const parts = [];
    for (const npc of npcs) {
      if (!TurnEngine.#isNonDepartedNpc(npc)) {
        continue;
      }
      const fields = [
        npc.name,
        npc.species,
        npc.appearance,
        npc.role,
        npc.demeanor,
        npc.status,
        npc.manner,
        ...(includePrivatePersonality ? [npc.wants, npc.limit] : []),
      ];
      for (const npcField of fields) {
        if (typeof npcField === 'string' && npcField.trim().length > TurnEngine.Settings.Zero) {
          parts.push(npcField.trim());
        }
      }
    }
    return parts;
  }

  /**
   * @param {{reacting?: unknown, beatGoal?: unknown, size?: unknown, refs?: unknown, focus?: unknown}} rawDirection
   * @returns {Readonly<{reacting: string, beatGoal: string, size: string, refs: readonly string[], focus: string}>}
   * @throws {TypeError}
   */
  static #normalizeBrainDirection(rawDirection) {
    const engineSettings = TurnEngine.Settings;
    const refs =
      typeof rawDirection.refs === engineSettings.StringType || Array.isArray(rawDirection.refs)
        ? WorldStateSlice.parseDirectionRefCodes(rawDirection.refs)
        : engineSettings.EmptyDirectionRefs;
    return Object.freeze({
      reacting: typeof rawDirection.reacting === engineSettings.StringType
        ? rawDirection.reacting
        : engineSettings.EmptyText,
      beatGoal: typeof rawDirection.beatGoal === engineSettings.StringType
        ? rawDirection.beatGoal
        : engineSettings.EmptyText,
      size: TurnSize.resolve(rawDirection.size),
      refs,
      focus: WorldStateSlice.normalizeDirectionFocus(rawDirection.focus),
    });
  }

  /**
   * @param {{campaignId: string, scribeState: object | null, scene: {location?: string} | null, characters: ReadonlyArray<object>, sceneParticipantIds: ReadonlyArray<string>, presentSubjectIds: ReadonlyArray<string>, remoteSubjectIds: ReadonlyArray<string>, encounterNpcs: ReadonlyArray<object>, namedText: string, viewerRef: {kind: string, ref: string} | null, relationshipsPublicOnly?: boolean, relationshipsInScopePeopleOnly?: boolean, relationshipsPresentOnly?: boolean, maxFacetsPerRelationship?: number | null, suspendedEncounterNpcs?: ReadonlyArray<object>}} options
   * @returns {object | null}
   * @throws {TypeError | RangeError}
   */
  #selectWorldStateForScene({
    campaignId,
    scribeState,
    scene,
    characters,
    sceneParticipantIds,
    presentSubjectIds,
    remoteSubjectIds,
    encounterNpcs,
    namedText,
    viewerRef,
    relationshipsPublicOnly = false,
    relationshipsInScopePeopleOnly = false,
    relationshipsPresentOnly = false,
    maxFacetsPerRelationship = null,
    suspendedEncounterNpcs = TurnEngine.Settings.EmptyEncounterNpcs,
  }) {
    const engineSettings = TurnEngine.Settings;
    if (typeof relationshipsPresentOnly !== engineSettings.BooleanType) {
      throw new TypeError(engineSettings.RelationshipsPresentOnlyTypeError);
    }
    const worldState = this.#store.worldState;
    if (
      worldState === null ||
      worldState === undefined ||
      typeof worldState !== engineSettings.ObjectType ||
      typeof worldState.hasAnyRecords !== engineSettings.FunctionType ||
      !worldState.hasAnyRecords(campaignId)
    ) {
      return null;
    }

    const subjectRefs = [];
    const seenKeys = new Set();
    const presentRelationshipRefs = [];
    const seenPresentKeys = new Set();
    const mentionedPlaceSlugs = [];

    /**
     * @param {string} kind
     * @param {string} ref
     * @returns {string}
     */
    const buildRefKey = (kind, ref) => `${kind}${engineSettings.WallClockColon}${ref}`;

    /**
     * @param {Array<{kind: string, ref: string}>} targetList
     * @param {Set<string>} targetKeys
     * @param {string} kind
     * @param {string} ref
     * @returns {void}
     */
    const addScopedRef = (targetList, targetKeys, kind, ref) => {
      if (typeof ref !== engineSettings.StringType) {
        return;
      }
      const trimmedRef = ref.trim();
      if (trimmedRef.length === engineSettings.Zero) {
        return;
      }
      const dedupeKey = buildRefKey(kind, trimmedRef);
      if (!targetKeys.has(dedupeKey)) {
        targetKeys.add(dedupeKey);
        targetList.push({ kind, ref: trimmedRef });
      }
    };

    /**
     * @param {string} kind
     * @param {string} ref
     * @returns {void}
     */
    const addRef = (kind, ref) => {
      addScopedRef(subjectRefs, seenKeys, kind, ref);
    };

    /**
     * @param {string} kind
     * @param {string} ref
     * @returns {void}
     */
    const addPresentRef = (kind, ref) => {
      addScopedRef(presentRelationshipRefs, seenPresentKeys, kind, ref);
    };

    /**
     * @param {string} rawText
     * @returns {readonly string[]}
     * @throws {TypeError}
     */
    const tokenize = (rawText) => {
      return ScribeText.words(
        ScribeText.normaliseName(rawText.replace(ScribeText.Settings.StrippedMarks, ScribeText.Settings.Space)),
      );
    };

    const namedTokens = typeof namedText === engineSettings.StringType && namedText.trim().length > engineSettings.Zero
      ? tokenize(namedText)
      : [];

    const charactersById = new Map();
    for (const character of characters) {
      if (character === null || typeof character !== engineSettings.ObjectType || typeof character.id !== engineSettings.StringType) {
        continue;
      }
      if (character.archived !== true) {
        charactersById.set(character.id, character);
        if (namedTokens.length > engineSettings.Zero) {
          const candidateNames = [character.name, ...(Array.isArray(character.aliases) ? character.aliases : [])];
          const mentioned = candidateNames.some((rawName) => {
            if (typeof rawName !== engineSettings.StringType || rawName.trim().length === engineSettings.Zero) {
              return false;
            }
            const phraseTokens = tokenize(rawName);
            return phraseTokens.length > engineSettings.Zero && GlossaryMatcher.containsTokenPhrase(namedTokens, phraseTokens);
          });
          if (mentioned) {
            addRef(EntityRefKind.Character, character.id);
          }
        }
      }
    }

    for (const participantId of sceneParticipantIds) {
      addRef(EntityRefKind.Character, participantId);
      if (relationshipsPresentOnly) {
        addPresentRef(EntityRefKind.Character, participantId);
      }
      const participantChar = charactersById.get(participantId);
      if (
        participantChar !== undefined &&
        typeof participantChar.scribeSubjectId === engineSettings.StringType &&
        participantChar.scribeSubjectId.trim().length > engineSettings.Zero
      ) {
        const survivorId = scribeState !== null
          ? ScribeKnowledge.survivor(scribeState, participantChar.scribeSubjectId.trim())
          : participantChar.scribeSubjectId.trim();
        addRef(EntityRefKind.Subject, survivorId);
        if (relationshipsPresentOnly) {
          addPresentRef(EntityRefKind.Subject, survivorId);
        }
      }
    }

    for (const rawSubjectId of [...presentSubjectIds, ...remoteSubjectIds]) {
      if (typeof rawSubjectId === engineSettings.StringType && rawSubjectId.trim().length > engineSettings.Zero) {
        const survivorId = scribeState !== null
          ? ScribeKnowledge.survivor(scribeState, rawSubjectId.trim())
          : rawSubjectId.trim();
        addRef(EntityRefKind.Subject, survivorId);
        if (relationshipsPresentOnly) {
          addPresentRef(EntityRefKind.Subject, survivorId);
        }
      }
    }

    if (viewerRef !== null) {
      addRef(viewerRef.kind, viewerRef.ref);
    }

    const npcEntries = [
      ...encounterNpcs.map((npc) => ({ npc, setAside: false })),
      ...suspendedEncounterNpcs.map((npc) => ({ npc, setAside: true })),
    ].filter(({ npc }) => (
      npc !== null && typeof npc === engineSettings.ObjectType && typeof npc.handle === engineSettings.StringType
    ));

    const activePresentNpcs = [];
    for (const { npc, setAside } of npcEntries) {
      if (!setAside && TurnEngine.#isNonDepartedNpc(npc)) {
        addRef(EntityRefKind.Npc, npc.handle);
        if (relationshipsPresentOnly) {
          addPresentRef(EntityRefKind.Npc, npc.handle);
          activePresentNpcs.push(npc);
        }
        continue;
      }
      if (namedTokens.length > engineSettings.Zero) {
        const npcNames = [npc.name, npc.handle];
        const mentioned = npcNames.some((rawName) => {
          if (typeof rawName !== engineSettings.StringType || rawName.trim().length === engineSettings.Zero) {
            return false;
          }
          const phraseTokens = tokenize(rawName);
          return phraseTokens.length > engineSettings.Zero && GlossaryMatcher.containsTokenPhrase(namedTokens, phraseTokens);
        });
        if (mentioned) {
          addRef(EntityRefKind.Npc, npc.handle);
          if (relationshipsInScopePeopleOnly && EncounterNpcRoster.isMerged(npc)) {
            addRef(EntityRefKind.Character, npc.mergedIntoCharacterId);
          }
        }
      }
    }

    if (relationshipsPresentOnly && activePresentNpcs.length > engineSettings.Zero) {
      for (const subjectRef of WorldStateSlice.resolveActiveNpcSubjectRefs({
        characters,
        scribeState,
        activeNpcs: activePresentNpcs,
      })) {
        addPresentRef(EntityRefKind.Subject, subjectRef);
      }
    }

    if (relationshipsPresentOnly) {
      for (const { npc } of npcEntries) {
        if (
          EncounterNpcRoster.isMerged(npc) &&
          seenPresentKeys.has(buildRefKey(EntityRefKind.Character, npc.mergedIntoCharacterId))
        ) {
          addPresentRef(EntityRefKind.Npc, npc.handle);
        }
      }
    }

    if (relationshipsInScopePeopleOnly) {
      for (const { npc } of npcEntries) {
        if (
          EncounterNpcRoster.isMerged(npc) &&
          seenKeys.has(buildRefKey(EntityRefKind.Character, npc.mergedIntoCharacterId))
        ) {
          addRef(EntityRefKind.Npc, npc.handle);
        }
      }
    }

    if (namedTokens.length > engineSettings.Zero && scribeState !== null && Array.isArray(scribeState.subjects)) {
      for (const subject of scribeState.subjects) {
        if (subject === null || typeof subject !== engineSettings.ObjectType || subject.mergedInto !== null) {
          continue;
        }
        const subjectNames = [subject.label, subject.name, ...(Array.isArray(subject.aka) ? subject.aka : [])];
        const mentioned = subjectNames.some((rawName) => {
          if (typeof rawName !== engineSettings.StringType || rawName.trim().length === engineSettings.Zero) {
            return false;
          }
          const phraseTokens = tokenize(rawName);
          return phraseTokens.length > engineSettings.Zero && GlossaryMatcher.containsTokenPhrase(namedTokens, phraseTokens);
        });
        if (mentioned) {
          addRef(EntityRefKind.Subject, subject.id);
          if (
            typeof subject.kind === engineSettings.StringType &&
            subject.kind.trim().toLowerCase() === ScribeCategory.SubjectKinds.Place
          ) {
            for (const placeName of subjectNames) {
              if (typeof placeName === engineSettings.StringType && placeName.trim().length > engineSettings.Zero) {
                mentionedPlaceSlugs.push(placeName);
              }
            }
          }
        }
      }
    }

    return WorldStateSlice.select({
      store: this.#store,
      campaignId,
      subjectRefs,
      relationshipScopeRefs: relationshipsPresentOnly ? presentRelationshipRefs : null,
      maxFacetsPerRelationship,
      sceneLocation: typeof scene?.location === engineSettings.StringType ? scene.location : engineSettings.EmptyText,
      mentionedPlaceSlugs,
      viewerRef,
      relationshipsPublicOnly,
      relationshipsInScopePeopleOnly,
    });
  }

  /**
   * @param {{roleLabel: string, model: string, budget: {limitTokens: number | null, estimate: (text: string) => number, fits: (usedTokens: number, text: string) => boolean}, buildMessages: (activeEncountersText: string, remoteEncountersText: string, glossaryText: string, storyState: string, history: string | ReadonlyArray<Readonly<{role: string, content: string}>>, witnessedMemory?: string) => ReadonlyArray<Readonly<{role: string, content: string}>>, scribeState: object, viewer: {subjectId: string | null, omniscient: boolean, characterId?: string | null}, scene: {location: string, day: number, timeLabel: string, sceneType: string, situation: string}, presentSubjectIds: readonly string[], remoteSubjectIds: readonly string[], namedText: string, playerName: string | null, turnsById: ReadonlyMap<string, object> | null, historyTurns: ReadonlyArray<object>, historyCharacterId: string | null, historyMaxTurns: number, awayBeatMode?: string, activeEncounterNpcs?: ReadonlyArray<object>, includePrivatePersonality?: boolean, glossaryEntries?: ReadonlyArray<object>, glossaryHaystack?: string, includeGlossarySecrets?: boolean, glossaryCharacterId?: string | null, glossaryCharacterDomains?: ReadonlyArray<string>, witnessedMemorySummaries?: ReadonlyArray<{fromSeq: number, toSeq: number, sceneNumber?: number | null, text: string}>, historyMode?: string, worldStateSelection?: object | null, suppressLegacyBelongingRelation?: boolean}} contextOptions
   * @returns {{activeEncountersText: string, remoteEncountersText: string, glossaryText: string, storyState: string, witnessedMemory: string, history?: string, historyMessages?: ReadonlyArray<Readonly<{role: string, content: string}>>}}
   * @throws {Error}
   */
  #assembleBudgetedContext({
    roleLabel,
    model,
    budget,
    buildMessages,
    scribeState,
    viewer,
    scene,
    presentSubjectIds,
    remoteSubjectIds,
    namedText,
    playerName,
    turnsById,
    historyTurns,
    historyCharacterId,
    historyMaxTurns,
    awayBeatMode = HistoryWindow.AwayBeatMode.Raw,
    activeEncounterNpcs = TurnEngine.Settings.EmptyEncounterNpcs,
    includePrivatePersonality = false,
    glossaryEntries = TurnEngine.Settings.EmptyGlossaryEntries,
    glossaryHaystack = TurnEngine.Settings.EmptyText,
    includeGlossarySecrets = true,
    glossaryCharacterId = null,
    glossaryCharacterDomains = TurnEngine.Settings.EmptyKnowledgeDomains,
    witnessedMemorySummaries = TurnEngine.Settings.EmptyWitnessedSummaries,
    historyMode = TurnEngine.Settings.HistoryMode.Text,
    worldStateSelection = null,
    suppressLegacyBelongingRelation = false,
  }) {
    const engineSettings = TurnEngine.Settings;
    const emptyHistory = historyMode === engineSettings.HistoryMode.Messages ? Narrator.Settings.EmptyHistoryMessages : engineSettings.EmptyText;
    const mandatoryMessages = buildMessages(
      engineSettings.EmptyText,
      engineSettings.EmptyText,
      engineSettings.EmptyText,
      engineSettings.EmptyText,
      emptyHistory,
      engineSettings.EmptyText,
    );
    const mandatoryTokens = TurnEngine.#estimateMessagesTokens(budget, mandatoryMessages);
    if (budget.limitTokens !== null && mandatoryTokens > budget.limitTokens) {
      throw new Error(`Mandatory prompt exceeds context budget for ${roleLabel} on model ${model}.`);
    }

    let activeEncountersText = engineSettings.EmptyText;
    if (activeEncounterNpcs.length > engineSettings.Zero) {
      const activeUsedTokens =
        TurnEngine.#estimateMessagesTokens(budget, mandatoryMessages) +
        budget.estimate(engineSettings.ParagraphSeparator);
      activeEncountersText = EncounterNpcRoster.formatActiveBlock({
        npcs: activeEncounterNpcs,
        budget,
        usedTokens: activeUsedTokens,
        includePrivatePersonality,
      }).text;
    }

    const withActiveMessages = activeEncountersText.length > engineSettings.Zero
      ? buildMessages(
          activeEncountersText,
          engineSettings.EmptyText,
          engineSettings.EmptyText,
          engineSettings.EmptyText,
          emptyHistory,
          engineSettings.EmptyText,
        )
      : mandatoryMessages;

    let remoteEncountersText = engineSettings.EmptyText;
    if (activeEncounterNpcs.length > engineSettings.Zero) {
      const remoteUsedTokens =
        TurnEngine.#estimateMessagesTokens(budget, withActiveMessages) +
        budget.estimate(engineSettings.ParagraphSeparator);
      remoteEncountersText = EncounterNpcRoster.formatRemoteBlock({
        npcs: activeEncounterNpcs,
        budget,
        usedTokens: remoteUsedTokens,
        includePrivatePersonality,
      }).text;
    }

    const withEncountersMessages = remoteEncountersText.length > engineSettings.Zero
      ? buildMessages(
          activeEncountersText,
          remoteEncountersText,
          engineSettings.EmptyText,
          engineSettings.EmptyText,
          emptyHistory,
          engineSettings.EmptyText,
        )
      : withActiveMessages;

    let glossaryText = engineSettings.EmptyText;
    if (glossaryEntries.length > engineSettings.Zero) {
      const glossaryUsedTokens =
        TurnEngine.#estimateMessagesTokens(budget, withEncountersMessages) +
        budget.estimate(engineSettings.ParagraphSeparator);
      const glossaryOptions = {
        entries: glossaryEntries,
        haystackText: glossaryHaystack,
        budget,
        usedTokens: glossaryUsedTokens,
      };
      const glossarySelection = includeGlossarySecrets
        ? GlossaryMatcher.selectForNarrator(glossaryOptions)
        : GlossaryMatcher.selectForCharacter({
            ...glossaryOptions,
            characterId: glossaryCharacterId,
            characterDomains: glossaryCharacterDomains,
          });
      glossaryText = glossarySelection.text;
    }

    const withGlossaryMessages = glossaryText.length > engineSettings.Zero
      ? buildMessages(
          activeEncountersText,
          remoteEncountersText,
          glossaryText,
          engineSettings.EmptyText,
          emptyHistory,
          engineSettings.EmptyText,
        )
      : withEncountersMessages;
    const sliceUsedTokens =
      TurnEngine.#estimateMessagesTokens(budget, withGlossaryMessages) +
      budget.estimate(engineSettings.ParagraphSeparator);
    const storySlice = StorySlice.build({
      state: scribeState,
      viewer,
      scene,
      presentSubjectIds,
      remoteSubjectIds,
      namedText,
      playerName,
      budget,
      usedTokens: sliceUsedTokens,
      turnsById,
      worldStateSelection,
      suppressLegacyBelongingRelation,
    });

    let witnessedMemory = engineSettings.EmptyText;
    if (witnessedMemorySummaries.length > engineSettings.Zero) {
      const recentMemoryLines = witnessedMemorySummaries
        .slice(-engineSettings.MaxWitnessedMemorySummaries)
        .map((summary) => {
          const trimmedText = summary.text.trim();
          const prefix = Number.isInteger(summary.sceneNumber)
            ? `${engineSettings.WitnessedScenePrefix}${summary.sceneNumber}${engineSettings.WitnessedPrefixClose}`
            : `${engineSettings.WitnessedTurnsPrefix}${summary.fromSeq}${engineSettings.WitnessedTurnsSeparator}${summary.toSeq}${engineSettings.WitnessedPrefixClose}`;
          return `${prefix}${trimmedText}`;
        });
      let selectedLines = [];
      for (let lineIndex = recentMemoryLines.length - engineSettings.One; lineIndex >= engineSettings.Zero; lineIndex -= engineSettings.One) {
        const candidateLines = [recentMemoryLines[lineIndex], ...selectedLines];
        const candidateMemory = candidateLines.join(engineSettings.LineSeparator);
        const candidateMessages = buildMessages(
          activeEncountersText,
          remoteEncountersText,
          glossaryText,
          storySlice.text,
          emptyHistory,
          candidateMemory,
        );
        if (
          budget.limitTokens !== null &&
          TurnEngine.#estimateMessagesTokens(budget, candidateMessages) > budget.limitTokens
        ) {
          break;
        }
        selectedLines = candidateLines;
        witnessedMemory = candidateMemory;
      }
    }

    const withSliceMessages = buildMessages(
      activeEncountersText,
      remoteEncountersText,
      glossaryText,
      storySlice.text,
      emptyHistory,
      witnessedMemory,
    );
    if (historyMode === engineSettings.HistoryMode.Messages) {
      const historyUsedTokens = TurnEngine.#estimateMessagesTokens(budget, withSliceMessages);
      const historyMessagesWindow = historyCharacterId !== null
        ? HistoryWindow.buildMessages({
            turns: historyTurns,
            characterId: historyCharacterId,
            maxTurns: historyMaxTurns,
            budget,
            usedTokens: historyUsedTokens,
            includeSceneHeaders: false,
          })
        : HistoryWindow.buildMessages({
            turns: historyTurns,
            maxTurns: historyMaxTurns,
            budget,
            usedTokens: historyUsedTokens,
            includeSceneHeaders: false,
            awayBeatMode,
            wrapAssistantNarration: false,
            onlyNarratorAssistant: true,
          });
      return {
        activeEncountersText,
        remoteEncountersText,
        glossaryText,
        storyState: storySlice.text,
        witnessedMemory,
        historyMessages: historyMessagesWindow.messages,
      };
    }

    const historyWrapper = `${engineSettings.ParagraphSeparator}<${engineSettings.HistoryTag}>${engineSettings.LineSeparator}${engineSettings.LineSeparator}</${engineSettings.HistoryTag}>`;
    const historyUsedTokens =
      TurnEngine.#estimateMessagesTokens(budget, withSliceMessages) +
      budget.estimate(historyWrapper);
    const historyWindow = HistoryWindow.build({
      turns: historyTurns,
      characterId: historyCharacterId,
      maxTurns: historyMaxTurns,
      budget,
      usedTokens: historyUsedTokens,
      awayBeatMode,
    });

    return {
      activeEncountersText,
      remoteEncountersText,
      glossaryText,
      storyState: storySlice.text,
      witnessedMemory,
      history: historyWindow.text,
    };
  }

  /**
   * @param {ReadonlyArray<{speakerType: string, speakerName?: string | null, text: string, mindPacket?: {thoughts?: string | null, next?: string | null} | null}>} beats
   * @returns {Array<Readonly<{speakerType: string, speakerName: string | null, text: string, thoughts: string | null, next: string | null}>>}
   */
  #mapBeatsForLog(beats) {
    const engineSettings = TurnEngine.Settings;
    return beats.map((beat) => {
      const rawThoughts = beat.mindPacket?.thoughts;
      const thoughts =
        typeof rawThoughts === engineSettings.StringType && rawThoughts.length > engineSettings.Zero
          ? rawThoughts
          : null;
      return Object.freeze({
        speakerType: beat.speakerType,
        speakerName: beat.speakerName ?? null,
        text: beat.text,
        thoughts,
        next: beat.mindPacket?.next ?? null,
      });
    });
  }

  /**
   * @param {{campaignId: string, campaignTitle: string | null, runId: string, turnSeq: number | null, userTurnId: string | null, assistantTurnId: string | null, action: string, status: string, mode: string, playerInput: string, oocNudge: string | null, scene: object | null, director: object | null, beats: readonly object[], truncated: boolean, pedant: object, scribe: object, warnings: readonly string[], errorMessage: string | null}} record
   * @returns {void}
   */
  #logTurnSummary(record) {
    if (this.#replyLog === null) {
      return;
    }
    this.#replyLog.appendTurn(record);
  }

  /**
   * @param {ReadonlyArray<object>} workingNpcs
   * @param {string} rawSpeakerName
   * @param {number} sceneNumber
   * @param {number} turnSeq
   * @returns {Array<object>}
   * @throws {TypeError}
   */
  static #seedFlashbackWalkOn(workingNpcs, rawSpeakerName, sceneNumber, turnSeq) {
    const engineSettings = TurnEngine.Settings;
    const trimmedName = typeof rawSpeakerName === engineSettings.StringType
      ? rawSpeakerName.trim()
      : engineSettings.EmptyText;
    if (trimmedName.length === engineSettings.Zero) {
      return [...workingNpcs];
    }
    const baseHandle = EncounterNpcRoster.normalizeHandle(trimmedName);
    const existingIndex = workingNpcs.findIndex((npc) => {
      if (npc === null || typeof npc !== engineSettings.ObjectType) {
        return false;
      }
      const npcHandle = typeof npc.handle === engineSettings.StringType
        ? npc.handle.trim().toLowerCase()
        : engineSettings.EmptyText;
      return npcHandle === baseHandle || EncounterNpcRoster.namesMatch(npc.name, trimmedName);
    });
    const now = new Date().toISOString();
    if (existingIndex >= engineSettings.Zero) {
      const existingNpc = workingNpcs[existingIndex];
      if (TurnEngine.#isNonDepartedNpc(existingNpc)) {
        return [...workingNpcs];
      }
      const updatedNpcs = [...workingNpcs];
      updatedNpcs[existingIndex] = Object.freeze({
        ...existingNpc,
        presence: EncounterNpcPresence.Active,
        active: true,
        leftTurnSeq: null,
        updatedAt: now,
      });
      return updatedNpcs;
    }

    const takenHandles = new Set(
      workingNpcs
        .map((npc) => (typeof npc?.handle === engineSettings.StringType ? npc.handle.trim().toLowerCase() : engineSettings.EmptyText))
        .filter((handle) => handle.length > engineSettings.Zero),
    );
    let resolvedHandle = baseHandle;
    let suffixNumber = engineSettings.Two;
    while (takenHandles.has(resolvedHandle)) {
      const suffix = `${engineSettings.HandleHyphen}${suffixNumber}`;
      const maxBaseLength = Math.max(engineSettings.One, EncounterNpcRoster.Settings.MaxHandleLength - suffix.length);
      resolvedHandle = `${baseHandle.slice(engineSettings.Zero, maxBaseLength)}${suffix}`;
      suffixNumber += engineSettings.One;
    }

    return [
      ...workingNpcs,
      Object.freeze({
        id: randomUUID(),
        handle: resolvedHandle,
        name: trimmedName,
        species: engineSettings.EmptyText,
        gender: engineSettings.EmptyText,
        age: engineSettings.EmptyText,
        appearance: engineSettings.EmptyText,
        role: engineSettings.EmptyText,
        demeanor: engineSettings.EmptyText,
        status: engineSettings.EmptyText,
        manner: engineSettings.EmptyText,
        wants: engineSettings.EmptyText,
        limit: engineSettings.EmptyText,
        knowledgeDomains: engineSettings.EmptyKnowledgeDomains,
        presence: EncounterNpcPresence.Active,
        active: true,
        introducedScene: sceneNumber,
        introducedTurnSeq: turnSeq,
        leftTurnSeq: null,
        createdAt: now,
        updatedAt: now,
      }),
    ];
  }

  /**
   * @param {{planResult: Readonly<{plan: object, nextState: object, spendIds: readonly string[]}>, initialMode: string, campaign: object, profile: Readonly<{usesCharacterBrains: boolean, usesEncounterNpcs: boolean}>, nonArchivedChars: ReadonlyArray<object>, playerChar: object | null, preState: object, effectivePreState: object, preEncounterNpcs: ReadonlyArray<object>, preHooks: ReadonlyArray<object>, existingUserTurn: object | null, isStandalone: boolean, visiblePlayerText: string, parsedBeats: ReadonlyArray<object> | null, regenBeatEntries: ReadonlyArray<{beat: object, isAway: boolean}> | null, playerHeader: object | null, headerSceneChanged: boolean, normalizedOocNudge: string | null, targetTurnSeq: number, inFlashback: boolean, nextUniqueSceneNumber: number, writtenForCastIds: ReadonlyArray<string>}} options
   * @returns {Readonly<{planResult: Readonly<{plan: object, nextState: object, spendIds: readonly string[]}>, plan: object, preRoster: SceneRoster, addressedCastIds: ReadonlyArray<string>, rosterResult: Readonly<object>, nextParticipantSet: Set<string>, nextOffscreenNotes: Readonly<Record<string, string>>, resolvedBeats: ReadonlyArray<object> | null, attemptMode: string, nextHooks: ReadonlyArray<object>, startedHooks: ReadonlyArray<object>, hookRejectedChanges: ReadonlyArray<object>, encounterArrived: boolean, autoAdvanceClock: boolean, visiblePlayerText: string, gateResult: object, clockWasRejected: boolean, locationWasRejected: boolean, hasClockOrLocationRejection: boolean, hasRosterRejection: boolean, isPairedUnrequestedRelocation: boolean}>}
   * @throws {TypeError | RangeError}
   */
  #evaluateDirectorAttempt({
    planResult,
    initialMode,
    campaign,
    profile,
    nonArchivedChars,
    playerChar,
    preState,
    effectivePreState,
    preEncounterNpcs,
    preHooks,
    existingUserTurn,
    isStandalone,
    visiblePlayerText,
    parsedBeats,
    regenBeatEntries,
    playerHeader,
    headerSceneChanged,
    normalizedOocNudge,
    targetTurnSeq,
    inFlashback,
    nextUniqueSceneNumber,
    writtenForCastIds,
  }) {
    const engineSettings = TurnEngine.Settings;
    const { plan } = planResult;

    const isSolo = !profile.usesCharacterBrains;
    const preRoster = SceneRoster.fromState({
      characters: nonArchivedChars,
      playerCharacterId: playerChar !== null ? playerChar.id : null,
      preState: effectivePreState,
      preEncounterNpcs: profile.usesEncounterNpcs ? preEncounterNpcs : engineSettings.EmptyEncounterNpcs,
      isSolo,
    });
    const attemptSceneChanged = headerSceneChanged || Boolean(plan.sceneChanged);
    const attemptSceneNumber = attemptSceneChanged
      ? nextUniqueSceneNumber
      : preState.sceneNumber;

    const addressedCastIds = isSolo || plan.directorMissed
      ? engineSettings.EmptyCastIds
      : SceneRoster.findAddressedCastIds({
          playerText: visiblePlayerText,
          characters: nonArchivedChars,
          participantIds: preRoster.candidateParticipantIds(plan),
          playerCharacterId: playerChar !== null ? playerChar.id : null,
          encounterNpcs: preRoster.encounterNpcs,
        });

    let rosterResult;
    if (plan.directorMissed) {
      const missedPresentIds = [...preRoster.presentCastIds];
      if (isSolo && playerChar !== null && !missedPresentIds.includes(playerChar.id)) {
        missedPresentIds.push(playerChar.id);
      }
      rosterResult = Object.freeze({
        nextRoster: preRoster,
        nextPresentIds: Object.freeze(missedPresentIds),
        nextRemoteIds: preRoster.remoteCastIds,
        nextEncounterNpcs: preRoster.encounterNpcs,
        arrivedCastIds: engineSettings.EmptyCastIds,
        describedCastIds: engineSettings.EmptyCastIds,
        writtenCastIds: engineSettings.EmptyCastIds,
        mergedWalkOns: engineSettings.EmptyMergedWalkOns,
        remoteConnectedCastIds: engineSettings.EmptyCastIds,
        leftCastIds: engineSettings.EmptyCastIds,
        arrivedEncounterNpcs: engineSettings.EmptyEncounterNpcs,
        remoteConnectedEncounterNpcs: engineSettings.EmptyEncounterNpcs,
        leftEncounterNpcs: engineSettings.EmptyEncounterNpcs,
        responders: plan.responders,
        walkOnDirections: engineSettings.EmptyWalkOnDirections,
        effectiveResponderCap: isSolo ? engineSettings.Zero : null,
        rosterRejections: engineSettings.EmptyRosterRejections,
        hasActionableRosterRejection: false,
      });
    } else {
      rosterResult = SceneRoster.applyPlan({
        preRoster,
        plan,
        sceneChanged: attemptSceneChanged,
        encounterAccepted: plan.encounterAccepted,
        playerText: visiblePlayerText,
        oocNudge: normalizedOocNudge,
        mode: initialMode,
        playerChar,
        userInputKind: plan.userInputKind,
        isSolo,
        addressedCastIds,
        maxResponders: null,
        pacing: plan.pacing,
        sceneNumber: attemptSceneNumber,
        turnSeq: targetTurnSeq,
        writtenForCastIds,
        inFlashback,
      });
    }

    const nextParticipantSet = new Set([...rosterResult.nextPresentIds, ...rosterResult.nextRemoteIds]);
    const convertUnmarkedToNarrator =
      initialMode === TurnMode.Narrator ||
      playerChar === null ||
      (plan.userInputKind === Director.Settings.InputKind.NarratorDirection && !nextParticipantSet.has(playerChar.id));

    const resolvedBeats = existingUserTurn === null && !isStandalone
      ? parsedBeats.map((beat) => {
          if (!beat.explicit && beat.kind === PlayerBeatKind.Player && convertUnmarkedToNarrator) {
            return Object.freeze({
              kind: PlayerBeatKind.Narration,
              speakerType: SpeakerType.Narrator,
              characterId: null,
              speakerName: engineSettings.NarratorLabel,
              text: beat.text,
              explicit: false,
            });
          }
          return beat;
        })
      : null;

    let attemptMode = initialMode;
    if (
      existingUserTurn === null &&
      !isStandalone &&
      attemptMode !== TurnMode.Encounter &&
      resolvedBeats.every((beat) => beat.speakerType === SpeakerType.Narrator)
    ) {
      attemptMode = TurnMode.Narrator;
    }

    const nextOffscreenNotes = Object.freeze(
      SceneRoster.resolveOffscreenNotes({
        preOffscreenNotes: effectivePreState.offscreenNotes,
        rawOffscreenOps: plan.rawOffscreenOps ?? engineSettings.EmptyOffscreenOps,
        nextPresentIds: rosterResult.nextPresentIds,
        nonArchivedChars,
      }),
    );

    let nextHooks = preHooks;
    let startedHooks = engineSettings.EmptyHooks;
    let hookRejectedChanges = engineSettings.EmptyHookRejections;
    if (!plan.directorMissed && !inFlashback) {
      const hookResult = CampaignHookRoster.applyPlan({
        preHooks,
        plan,
        turnSeq: targetTurnSeq,
      });
      nextHooks = hookResult.nextHooks;
      startedHooks = hookResult.startedHooks;
      hookRejectedChanges = hookResult.rejectedChanges;
    }

    const encounterArrived =
      plan.encounterAccepted ||
      this.#hasCastArrival(rosterResult, campaign.playerCharacterId) ||
      rosterResult.arrivedEncounterNpcs.length > engineSettings.Zero ||
      startedHooks.length > engineSettings.Zero;
    const autoAdvanceClock = campaign.autoAdvanceClock ?? (campaign.timeRollOdds > engineSettings.Zero);
    const gateResult = SceneGate.evaluate({
      preState,
      effectivePreState,
      playerText: visiblePlayerText,
      mode: attemptMode,
      playerHeader,
      headerSceneChanged,
      encounterArrived,
      autoAdvanceClock,
      plan,
      inFlashback,
    });
    const clockWasRejected = gateResult.rejectedChanges.some(
      (entry) => entry.kind === SceneGate.Settings.RejectionKind.Clock,
    );
    const locationWasRejected = gateResult.rejectedChanges.some(
      (entry) => entry.kind === SceneGate.Settings.RejectionKind.Location,
    );
    const hasClockOrLocationRejection = clockWasRejected || locationWasRejected;
    const hasRosterRejection = rosterResult.hasActionableRosterRejection;
    const locationDiffersFromPreState =
      plan.location.trim().toLowerCase() !== effectivePreState.location.trim().toLowerCase();
    const isPairedUnrequestedRelocation =
      clockWasRejected &&
      (plan.sceneChanged || locationDiffersFromPreState) &&
      !headerSceneChanged &&
      (playerHeader === null || playerHeader.location === null) &&
      !SceneGate.Settings.TravelCuePattern.test(visiblePlayerText);

    return Object.freeze({
      planResult,
      plan,
      preRoster,
      addressedCastIds,
      rosterResult,
      nextParticipantSet,
      nextOffscreenNotes,
      resolvedBeats,
      attemptMode,
      nextHooks,
      startedHooks,
      hookRejectedChanges,
      encounterArrived,
      autoAdvanceClock,
      visiblePlayerText,
      gateResult,
      clockWasRejected,
      locationWasRejected,
      hasClockOrLocationRejection,
      hasRosterRejection,
      isPairedUnrequestedRelocation,
    });
  }

  /**
   * @param {{arrivedCastIds: ReadonlyArray<string>, describedCastIds: ReadonlyArray<string>, writtenCastIds: ReadonlyArray<string>}} rosterResult
   * @param {string | null} playerCharacterId
   * @returns {boolean}
   */
  #hasCastArrival(rosterResult, playerCharacterId) {
    return rosterResult.arrivedCastIds.some(
      (characterId) => characterId !== playerCharacterId &&
        !rosterResult.describedCastIds.includes(characterId) &&
        !rosterResult.writtenCastIds.includes(characterId),
    );
  }

  /**
   * @param {{mode: string, povName: string, eraLabel: string} | null} activeFlashback
   * @param {string} location
   * @returns {Readonly<{mode: string, povName: string, eraLabel: string, location: string}> | null}
   */
  #buildFlashbackFrame(activeFlashback, location) {
    if (activeFlashback === null) {
      return null;
    }
    return Object.freeze({
      mode: activeFlashback.mode,
      povName: activeFlashback.povName,
      eraLabel: activeFlashback.eraLabel,
      location,
    });
  }

  /**
   * @param {ReadonlyArray<object>} beats
   * @param {ReadonlyMap<string, object>} nonArchivedById
   * @param {ReadonlySet<string>} preParticipantSet
   * @returns {Array<string>}
   */
  #collectAutoJoinedCastIds(beats, nonArchivedById, preParticipantSet) {
    const engineSettings = TurnEngine.Settings;
    const autoJoinedCastIds = [];
    const seenAutoJoinedCastIds = new Set();
    for (const beat of beats) {
      if (
        (beat.speakerType === SpeakerType.Character || beat.speakerType === SpeakerType.Player) &&
        typeof beat.characterId === engineSettings.StringType &&
        nonArchivedById.has(beat.characterId) &&
        !preParticipantSet.has(beat.characterId) &&
        !seenAutoJoinedCastIds.has(beat.characterId)
      ) {
        seenAutoJoinedCastIds.add(beat.characterId);
        autoJoinedCastIds.push(beat.characterId);
      }
    }
    return autoJoinedCastIds;
  }

  /**
   * @param {{preParticipantSet: ReadonlySet<string>, nextParticipantSet: ReadonlySet<string>, sceneChanged: boolean, autoJoinedCastSet: ReadonlySet<string>, thereAllAlongSet: ReadonlySet<string>, [excludePlayerId]: string | null}} options
   * @returns {Set<string>}
   */
  #computeArrivingNonPlayerSet({
    preParticipantSet,
    nextParticipantSet,
    sceneChanged,
    autoJoinedCastSet,
    thereAllAlongSet,
    excludePlayerId = null,
  }) {
    if (sceneChanged) {
      return new Set();
    }
    return new Set(
      [...nextParticipantSet].filter((characterId) => {
        return (
          !preParticipantSet.has(characterId) &&
          !autoJoinedCastSet.has(characterId) &&
          !thereAllAlongSet.has(characterId) &&
          characterId !== excludePlayerId
        );
      }),
    );
  }

  /**
   * @param {object} campaign
   * @param {string} style
   * @returns {Readonly<{text: string, proseDensity: string, showTell: string, proseSample: string}>}
   * @throws {TypeError | RangeError}
   */
  static #resolveSceneStyleProfile(campaign, style) {
    return (
      campaign.sceneStyleProfiles?.[style] ??
      SceneStyleProfile.fromText(style, campaign.sceneStyles?.[style] ?? SceneStyle.Defaults[style])
    );
  }

  /**
   * @param {{campaign: object, profile: Readonly<{type: string}>, nextState: object, effectiveStyle: string, scribeState: object | null, nonArchivedById: ReadonlyMap<string, object>, timelineTurns: ReadonlyArray<object>, inFlashback: boolean, flashbackEraLabel: string | null, situation: string, [playerHeader]: object | null, [needsFallbackAnchor]: boolean}} options
   * @returns {Readonly<{styleText: string, sceneStyleProfile: Readonly<{text: string, proseDensity: string, showTell: string, proseSample: string}>, narratorRuleLines: ReadonlyArray<string>, characterRuleLines: ReadonlyArray<string>, narratorStyleRuleLines: ReadonlyArray<string>, characterStyleRuleLines: ReadonlyArray<string>, overruleLines: ReadonlyArray<string>, presentSubjectIds: Array<string>, remoteSubjectIds: Array<string>, hasSceneFacts: boolean, sceneAnchor: string, sliceScene: object, turnsById: Map<string, object>, currentSceneTurns: Array<object>, firstCurrentSceneSeq: number | null, witnessIdsList: Array<string>}>}
   * @throws {TypeError | RangeError}
   */
  #buildSceneContextBundle({
    campaign,
    profile,
    nextState,
    effectiveStyle,
    scribeState,
    nonArchivedById,
    timelineTurns,
    inFlashback,
    flashbackEraLabel,
    situation,
    playerHeader = null,
    needsFallbackAnchor = false,
  }) {
    const engineSettings = TurnEngine.Settings;
    const sceneStyleProfile = TurnEngine.#resolveSceneStyleProfile(campaign, effectiveStyle);
    const styleText = sceneStyleProfile.text;
    const narratorRuleLines = RuleLines.core(campaign.rules, RuleStage.Narrator, { campaignType: profile.type });
    const characterRuleLines = RuleLines.core(campaign.rules, RuleStage.Character, { campaignType: profile.type });
    const narratorStyleRuleLines = RuleLines.style(campaign.rules, RuleStage.Narrator, effectiveStyle);
    const characterStyleRuleLines = RuleLines.style(campaign.rules, RuleStage.Character, effectiveStyle);
    const overruleLines = PlayerOverrules.lines(scribeState);

    const presentSubjectIds = this.#collectSubjectIds(nextState.presentIds, nonArchivedById);
    const remoteSubjectIds = this.#collectSubjectIds(nextState.remoteIds, nonArchivedById);
    const hasSceneFacts = Array.isArray(nextState.facts) && nextState.facts.length > engineSettings.Zero;
    const anchorDayOfWeekPart =
      typeof nextState.dayOfWeek === engineSettings.StringType && nextState.dayOfWeek.trim().length > engineSettings.Zero
        ? `${engineSettings.SoloSceneDayOfWeekOpen}${nextState.dayOfWeek.trim()}${engineSettings.SoloSceneDayOfWeekClose}`
        : engineSettings.EmptyText;
    const anchorWallClockPart =
      !inFlashback && playerHeader !== null && playerHeader.hours !== null
        ? `${engineSettings.WallClockOpen}${String(playerHeader.hours).padStart(engineSettings.PadWidth, engineSettings.PadChar)}${engineSettings.WallClockColon}${String(playerHeader.minutes).padStart(engineSettings.PadWidth, engineSettings.PadChar)}${engineSettings.WallClockClose}`
        : engineSettings.EmptyText;
    const sceneAnchorParts = [];
    if (nextState.location.trim().length > engineSettings.Zero) {
      sceneAnchorParts.push(nextState.location.trim());
    }
    if (inFlashback) {
      sceneAnchorParts.push(`${engineSettings.FlashbackAnchorPrefix}${flashbackEraLabel}${engineSettings.FlashbackAnchorSuffix}`);
    } else {
      sceneAnchorParts.push(
        `${engineSettings.SceneAnchorDayPrefix}${nextState.day}${anchorDayOfWeekPart}${engineSettings.CommaSpace}${nextState.timeLabel}${anchorWallClockPart}`,
      );
    }
    if (nextState.busyLevel !== null && nextState.busyLevel !== undefined) {
      sceneAnchorParts.push(`${engineSettings.SceneAnchorBusyPrefix}${BusyLevel.label(nextState.busyLevel)}`);
    }
    if (nextState.setting !== null && nextState.setting !== undefined) {
      sceneAnchorParts.push(`${engineSettings.SceneAnchorSettingPrefix}${SceneSetting.label(nextState.setting)}`);
    }
    const baseSceneAnchor = `${engineSettings.SceneAnchorPrefix}${sceneAnchorParts.join(engineSettings.SoloScenePipeSeparator)}`;
    const bindingAnchorLine = inFlashback
      ? `${engineSettings.BindingFlashbackAnchorPrefix}${flashbackEraLabel}${engineSettings.BindingFlashbackAnchorClose}${nextState.location}${engineSettings.BindingSceneAnchorSuffix}`
      : `${engineSettings.BindingSceneAnchorPrefix}${nextState.day}${engineSettings.CommaSpace}${nextState.timeLabel}${engineSettings.BindingSceneAnchorLocationInfix}${nextState.location}${engineSettings.BindingSceneAnchorSuffix}`;
    const sceneAnchor = needsFallbackAnchor
      ? `${baseSceneAnchor}${engineSettings.LineSeparator}${bindingAnchorLine}`
      : baseSceneAnchor;
    const sliceScene = {
      location: nextState.location,
      day: nextState.day,
      dayOfWeek: nextState.dayOfWeek ?? null,
      timeLabel: nextState.timeLabel,
      sceneType: nextState.sceneType,
      busyLevel: nextState.busyLevel ?? null,
      setting: nextState.setting ?? null,
      facts: nextState.facts ?? Object.freeze([]),
      situation,
      flashbackEraLabel,
    };
    const turnsById = new Map(timelineTurns.map((turn) => [turn.id, turn]));
    const currentSceneTurns = timelineTurns.filter((turn) => turn.sceneNumber === nextState.sceneNumber);
    const firstCurrentSceneSeq = currentSceneTurns.length > engineSettings.Zero
      ? currentSceneTurns.reduce(
          (minSeq, turn) => (turn.seq < minSeq ? turn.seq : minSeq),
          currentSceneTurns[engineSettings.Zero].seq,
        )
      : null;
    const witnessIdsList = [...new Set([...nextState.presentIds, ...nextState.remoteIds])];

    return Object.freeze({
      styleText,
      sceneStyleProfile,
      narratorRuleLines,
      characterRuleLines,
      narratorStyleRuleLines,
      characterStyleRuleLines,
      overruleLines,
      presentSubjectIds,
      remoteSubjectIds,
      hasSceneFacts,
      sceneAnchor,
      sliceScene,
      turnsById,
      currentSceneTurns,
      firstCurrentSceneSeq,
      witnessIdsList,
    });
  }

  /**
   * @param {object} state
   * @param {ReadonlyArray<{label: string, setting: string, lines: ReadonlyArray<string>}>} streetLifePools
   * @param {string} ambienceCadence
   * @param {boolean} inFlashback
   * @returns {object}
   * @throws {TypeError}
   */
  static #clearStalePreStateAmbience(state, streetLifePools, ambienceCadence, inFlashback) {
    const engineSettings = TurnEngine.Settings;
    if (
      typeof state.placeType !== engineSettings.StringType ||
      state.placeType.trim().length === engineSettings.Zero
    ) {
      return state;
    }
    const matchedPool = StreetLifeDealer.matchPool(streetLifePools, state.placeType);
    const settingConflicts =
      matchedPool !== null &&
      state.setting !== null &&
      state.setting !== undefined &&
      matchedPool.setting !== state.setting;
    if (
      inFlashback ||
      ambienceCadence === AmbienceCadence.Off ||
      matchedPool === null ||
      settingConflicts
    ) {
      return Object.freeze({
        ...state,
        placeType: null,
        dealtStreetLife: engineSettings.EmptyAmbienceStrokes,
        ambienceDeck: engineSettings.EmptyAmbienceStrokes,
        lastTurnAmbience: engineSettings.EmptyAmbienceStrokes,
      });
    }
    return state;
  }

  /**
   * @param {{narratorSize?: string, sceneChanged: boolean, profile: Readonly<{usesSoloEncounterSlots: boolean, usesEncounterNpcs: boolean}>, mode: string, narratorDirective: string, arrivingNonPlayerSet: ReadonlySet<string>, nonArchivedById: ReadonlyMap<string, object>, encounterAccepted: boolean, encounterBrief: string, arrivedEncounterNpcs: ReadonlyArray<object>, remoteConnectedEncounterNpcs: ReadonlyArray<object>, leftEncounterNpcs: ReadonlyArray<object>, walkOnDirections: ReadonlyArray<{name: string, handle: string, beatGoal: string}>, nextEncounterNpcs: ReadonlyArray<object>, nextState: object, normalizedOocNudge: string | null, openingAmbienceStrokes?: ReadonlyArray<string>}} options
   * @returns {Readonly<{direction: string, size: string, named: boolean}>}
   * @throws {TypeError}
   */
  #buildNarratorDirection({
    narratorSize,
    sceneChanged,
    profile,
    mode,
    narratorDirective,
    arrivingNonPlayerSet,
    nonArchivedById,
    encounterAccepted,
    encounterBrief,
    arrivedEncounterNpcs,
    remoteConnectedEncounterNpcs,
    leftEncounterNpcs,
    walkOnDirections,
    nextEncounterNpcs,
    nextState,
    normalizedOocNudge,
    openingAmbienceStrokes = TurnEngine.Settings.EmptyAmbienceStrokes,
  }) {
    const engineSettings = TurnEngine.Settings;
    const hasWalkOnDirections = walkOnDirections.length > engineSettings.Zero;
    const arrivingNames = [];
    for (const arrivingId of arrivingNonPlayerSet) {
      const arrivingChar = nonArchivedById.get(arrivingId);
      if (arrivingChar !== undefined) {
        arrivingNames.push(arrivingChar.name);
      }
    }

    const usedEncounterBriefAsPrimary =
      profile.usesSoloEncounterSlots &&
      narratorDirective.length === engineSettings.Zero &&
      mode === TurnMode.Encounter &&
      encounterBrief.length > engineSettings.Zero;
    const directionParts = [];
    let addsWorldEvent = false;
    if (narratorDirective.length > engineSettings.Zero) {
      directionParts.push(narratorDirective);
    } else if (arrivingNonPlayerSet.size > engineSettings.Zero) {
      addsWorldEvent = true;
      directionParts.push(
        arrivingNames.length > engineSettings.Zero
          ? `Describe the arrival of ${arrivingNames.join(engineSettings.CommaSpace)}.`
          : engineSettings.DefaultArrivalDirection,
      );
    } else if (usedEncounterBriefAsPrimary) {
      addsWorldEvent = true;
      directionParts.push(encounterBrief);
    }
    if (encounterAccepted && encounterBrief.length > engineSettings.Zero && !usedEncounterBriefAsPrimary) {
      addsWorldEvent = true;
      directionParts.push(`Encounter: ${encounterBrief}`);
    }
    if (profile.usesEncounterNpcs) {
      if (arrivedEncounterNpcs.length > engineSettings.Zero) {
        const arrivedLabels = arrivedEncounterNpcs.map((npc) => {
          return npc.name.length > engineSettings.Zero ? `${npc.name} (${npc.handle})` : npc.handle;
        });
        addsWorldEvent = true;
        directionParts.push(`${engineSettings.SoloArrivedPrefix}${arrivedLabels.join(engineSettings.CommaSpace)}`);
      }
      if (remoteConnectedEncounterNpcs.length > engineSettings.Zero) {
        const remoteLabels = remoteConnectedEncounterNpcs.map((npc) => {
          return npc.name.length > engineSettings.Zero ? `${npc.name} (${npc.handle})` : npc.handle;
        });
        addsWorldEvent = true;
        directionParts.push(`${engineSettings.SoloRemotePrefix}${remoteLabels.join(engineSettings.CommaSpace)}`);
      }
      if (leftEncounterNpcs.length > engineSettings.Zero) {
        const leftLabels = leftEncounterNpcs.map((npc) => {
          return npc.name.length > engineSettings.Zero ? `${npc.name} (${npc.handle})` : npc.handle;
        });
        addsWorldEvent = true;
        directionParts.push(`${engineSettings.SoloLeftPrefix}${leftLabels.join(engineSettings.CommaSpace)}`);
      }
    }
    if (hasWalkOnDirections) {
      const walkOnLines = walkOnDirections.map((walkOnEntry) => {
        const baseLabel = `${engineSettings.WalkOnBeatBulletPrefix}${walkOnEntry.name}${engineSettings.WalkOnBeatHandleOpen}${walkOnEntry.handle}${engineSettings.WalkOnBeatHandleClose}`;
        return walkOnEntry.beatGoal.length > engineSettings.Zero
          ? `${baseLabel}${engineSettings.WalkOnBeatGoalSeparator}${walkOnEntry.beatGoal}`
          : baseLabel;
      });
      addsWorldEvent = true;
      directionParts.push([engineSettings.WalkOnBeatsHeading, ...walkOnLines].join(engineSettings.LineSeparator));
    }
    if (!profile.usesSoloEncounterSlots) {
      const activeNpcCount = nextEncounterNpcs.filter((npc) => TurnEngine.#isNonDepartedNpc(npc) && (
        EncounterNpcPresence.isValid(npc.presence)
          ? npc.presence === EncounterNpcPresence.Active
          : npc.active === true
      )).length;
      if (
        activeNpcCount === engineSettings.Zero &&
        arrivedEncounterNpcs.length === engineSettings.Zero &&
        !hasWalkOnDirections &&
        !encounterAccepted &&
        (nextState.sceneType === SceneType.Private || nextState.busyLevel === BusyLevel.Empty)
      ) {
        directionParts.push(engineSettings.EnsembleQuietRoomNote);
      }
    }
    if (Array.isArray(openingAmbienceStrokes) && openingAmbienceStrokes.length > engineSettings.Zero) {
      const ambienceLines = openingAmbienceStrokes
        .filter((stroke) => typeof stroke === engineSettings.StringType && stroke.trim().length > engineSettings.Zero)
        .map((stroke) => `${engineSettings.WalkOnBeatBulletPrefix}${stroke.trim()}`);
      if (ambienceLines.length > engineSettings.Zero) {
        directionParts.push([engineSettings.OpeningAmbienceHeading, ...ambienceLines].join(engineSettings.LineSeparator));
      }
    }
    if (normalizedOocNudge !== null) {
      directionParts.push(`OOC nudge: ${normalizedOocNudge}`);
    }
    const direction = directionParts.join(engineSettings.LineSeparator);
    let size = TurnSize.resolve(narratorSize);
    if (sceneChanged) {
      size = TurnSize.Scene;
    } else if (size === TurnSize.Answer && addsWorldEvent) {
      size = TurnSize.Beat;
    }
    return Object.freeze({
      direction,
      size,
      named: narratorDirective.length > engineSettings.Zero || addsWorldEvent || normalizedOocNudge !== null,
    });
  }

  /**
   * @param {object | null} playerChar
   * @param {boolean} includePlayerVoice
   * @returns {string}
   */
  #buildPlayerVoiceText(playerChar, includePlayerVoice) {
    const engineSettings = TurnEngine.Settings;
    if (!includePlayerVoice || playerChar === null) {
      return engineSettings.EmptyText;
    }
    const voiceLines = [];
    if (typeof playerChar.name === engineSettings.StringType && playerChar.name.trim().length > engineSettings.Zero) {
      voiceLines.push(`${engineSettings.PlayerVoiceNamePrefix}${playerChar.name.trim()}`);
    }
    if (playerChar.card !== null && typeof playerChar.card === engineSettings.ObjectType) {
      for (const fieldSpec of engineSettings.PlayerVoiceFields) {
        const rawField = playerChar.card[fieldSpec.key];
        if (typeof rawField !== engineSettings.StringType) {
          continue;
        }
        const normalized = CharacterCard.requestValue(rawField)
          .replace(engineSettings.PlayerVoiceWhitespacePattern, engineSettings.PlayerVoiceSpace)
          .trim();
        if (normalized.length > engineSettings.Zero) {
          voiceLines.push(`${fieldSpec.label}${engineSettings.SoloSceneFactSeparator}${normalized}`);
        }
      }
    }
    return voiceLines.join(engineSettings.LineSeparator);
  }

  /**
   * @param {{campaign: object, effectiveStyle: string, nonExplicitRetry: boolean, styleText: string, sceneStyleProfile: Readonly<{text: string, proseDensity: string, showTell: string, proseSample: string}>, styleRuleLines: ReadonlyArray<string>, stage: string}} options
   * @returns {Readonly<{sceneStyle: string, styleText: string, sceneStyleProfile: Readonly<{text: string, proseDensity: string, showTell: string, proseSample: string}>, styleRuleLines: ReadonlyArray<string>}>}
   * @throws {TypeError | RangeError}
   */
  static #resolveAttemptStyle({
    campaign,
    effectiveStyle,
    nonExplicitRetry,
    styleText,
    sceneStyleProfile,
    styleRuleLines,
    stage,
  }) {
    const contentCeiling = ContentCeiling.isValid(campaign.contentCeiling)
      ? campaign.contentCeiling
      : ContentCeiling.Default;
    if (
      nonExplicitRetry &&
      ContentCeiling.allowsExplicit(contentCeiling) &&
      effectiveStyle === SceneStyle.Explicit
    ) {
      const emotionalProfile = TurnEngine.#resolveSceneStyleProfile(campaign, SceneStyle.Emotional);
      return Object.freeze({
        sceneStyle: SceneStyle.Emotional,
        styleText: emotionalProfile.text,
        sceneStyleProfile: emotionalProfile,
        styleRuleLines: RuleLines.style(campaign.rules, stage, SceneStyle.Emotional),
      });
    }
    return Object.freeze({ sceneStyle: effectiveStyle, styleText, sceneStyleProfile, styleRuleLines });
  }

  /**
   * @param {{campaign: object, profile: Readonly<{type: string, usesSoloEncounterSlots: boolean, crossSceneNarratorHistory: boolean}>, playerChar: object | null, playerName: string | null, nonArchivedById: ReadonlyMap<string, object>, allCharacters?: ReadonlyArray<object>, nextState: object, scribeState: object | null, timelineTurns: ReadonlyArray<object>, currentSceneTurns: ReadonlyArray<object>, inSceneUserTurnLines: ReadonlyArray<string>, userTurnText: string, playerNote: string, normalizedOocNudge: string | null, nextEncounterNpcs: ReadonlyArray<object>, suspendedEncounterNpcs?: ReadonlyArray<object>, glossaryEntries: ReadonlyArray<object>, startedHooks: ReadonlyArray<object>, situation: string, narratorDirective: string, encounterBrief: string, narratorDirection: string, narratorSize: string, intentNamed: boolean, playerVoiceText: string, effectiveStyle: string, styleText: string, sceneStyleProfile: Readonly<{text: string, proseDensity: string, showTell: string, proseSample: string}>, sceneAnchor: string, clockLine: string, forcedRelation: string, hasSceneFacts: boolean, isStandaloneContinue: boolean, effectiveIncludePlayer: boolean, flashbackFrame: object | null, flashbackEraLabel: string | null, inFlashback: boolean, narratorRuleLines: ReadonlyArray<string>, narratorStyleRuleLines: ReadonlyArray<string>, overruleLines: ReadonlyArray<string>, presentSubjectIds: ReadonlyArray<string>, remoteSubjectIds: ReadonlyArray<string>, sliceScene: object, ensembleHasCastResponders: boolean, responderCharacterIds?: ReadonlyArray<string>, composerModel: string, replyReserve: number}} options
   * @returns {{ensembleCastNames: ReadonlyArray<string>, primaryNarratorPayload: object, buildNarratorPayload: (attemptParams: {attemptModel: string, attemptBudget: ReturnType<typeof RequestBudget.create>, nonExplicitRetry: boolean}) => object}}
   * @throws {Error}
   */
  #prepareNarratorRunnerContext({
    campaign,
    profile,
    playerChar,
    playerName,
    nonArchivedById,
    allCharacters = [...nonArchivedById.values()],
    nextState,
    scribeState,
    timelineTurns,
    currentSceneTurns,
    inSceneUserTurnLines,
    userTurnText,
    playerNote,
    normalizedOocNudge,
    nextEncounterNpcs,
    suspendedEncounterNpcs = TurnEngine.Settings.EmptyEncounterNpcs,
    glossaryEntries,
    startedHooks,
    situation,
    narratorDirective,
    encounterBrief,
    narratorDirection,
    narratorSize,
    intentNamed,
    playerVoiceText,
    effectiveStyle,
    styleText,
    sceneStyleProfile,
    sceneAnchor,
    clockLine,
    forcedRelation,
    hasSceneFacts,
    isStandaloneContinue,
    effectiveIncludePlayer,
    flashbackFrame,
    flashbackEraLabel,
    inFlashback,
    narratorRuleLines,
    narratorStyleRuleLines,
    overruleLines,
    presentSubjectIds,
    remoteSubjectIds,
    sliceScene,
    ensembleHasCastResponders,
    responderCharacterIds = TurnEngine.Settings.EmptyCastIds,
    composerModel,
    replyReserve,
  }) {
    const engineSettings = TurnEngine.Settings;
    let ensembleCastNames = engineSettings.EmptyCastNames;
    let buildNarratorPayload;
    if (profile.usesSoloEncounterSlots) {
      const playerSummary = Director.formatPlayerSummary(playerChar);
      const sceneHeaderParts = [];
      if (nextState.location.trim().length > engineSettings.Zero) {
        sceneHeaderParts.push(nextState.location.trim());
      }
      if (inFlashback) {
        sceneHeaderParts.push(
          `${engineSettings.FlashbackTimePrefix}${flashbackEraLabel}${engineSettings.FlashbackAnchorSuffix}`,
        );
      } else {
        const dayOfWeekSuffix =
          typeof nextState.dayOfWeek === engineSettings.StringType && nextState.dayOfWeek.trim().length > engineSettings.Zero
            ? `${engineSettings.SoloSceneDayOfWeekOpen}${nextState.dayOfWeek.trim()}${engineSettings.SoloSceneDayOfWeekClose}`
            : engineSettings.EmptyText;
        const dayText = `${engineSettings.SoloSceneTimePrefix}${nextState.day}${dayOfWeekSuffix}`;
        const timeText = nextState.timeLabel.trim().length > engineSettings.Zero
          ? `${dayText}${engineSettings.CommaSpace}${nextState.timeLabel.trim()}`
          : dayText;
        sceneHeaderParts.push(timeText);
      }
      sceneHeaderParts.push(nextState.sceneType);
      const sceneStateLines = [sceneHeaderParts.join(engineSettings.SoloScenePipeSeparator)];
      const soloEnvironmentParts = [];
      if (nextState.busyLevel !== null && nextState.busyLevel !== undefined) {
        soloEnvironmentParts.push(`${engineSettings.SoloSceneBusyPrefix}${BusyLevel.label(nextState.busyLevel)}`);
      }
      if (nextState.setting !== null && nextState.setting !== undefined) {
        soloEnvironmentParts.push(`${engineSettings.SoloSceneSettingPrefix}${SceneSetting.label(nextState.setting)}`);
      }
      if (soloEnvironmentParts.length > engineSettings.Zero) {
        sceneStateLines.push(soloEnvironmentParts.join(engineSettings.SoloScenePipeSeparator));
      }
      if (hasSceneFacts) {
        sceneStateLines.push(engineSettings.SoloSceneFactsHeading);
        for (const factEntry of nextState.facts) {
          sceneStateLines.push(
            `${engineSettings.SoloSceneFactBulletPrefix}${factEntry.key}${engineSettings.SoloSceneFactSeparator}${factEntry.text}`,
          );
        }
      }
      if (situation.length > engineSettings.Zero) {
        sceneStateLines.push(`${engineSettings.SoloSceneSituationPrefix}${situation}`);
      }
      const sceneStateText = sceneStateLines.join(engineSettings.LineSeparator);
      const soloHaystackParts = [...inSceneUserTurnLines];
      if (normalizedOocNudge !== null) {
        soloHaystackParts.push(normalizedOocNudge);
      }
      for (const recentTurn of timelineTurns.slice(-engineSettings.SoloGlossaryHistoryTurns)) {
        if (Array.isArray(recentTurn.beats)) {
          for (const beat of recentTurn.beats) {
            if (typeof beat.text === engineSettings.StringType) {
              const visibleBeatText = PrivateThoughts.forBeat(beat, recentTurn.role).trim();
              if (visibleBeatText.length > engineSettings.Zero) {
                soloHaystackParts.push(visibleBeatText);
              }
            }
          }
        }
      }
      if (nextState.location.trim().length > engineSettings.Zero) {
        soloHaystackParts.push(nextState.location.trim());
      }
      if (situation.length > engineSettings.Zero) {
        soloHaystackParts.push(situation);
      }
      soloHaystackParts.push(...this.#collectEncounterNpcHaystack(nextEncounterNpcs, true));
      if (narratorDirective.length > engineSettings.Zero) {
        soloHaystackParts.push(narratorDirective);
      }
      if (encounterBrief.length > engineSettings.Zero) {
        soloHaystackParts.push(encounterBrief);
      }
      for (const startedHook of startedHooks) {
        soloHaystackParts.push(startedHook.text);
      }
      const soloGlossaryHaystack = soloHaystackParts.join(engineSettings.LineSeparator);

      /**
       * @param {{attemptModel: string, attemptBudget: ReturnType<typeof RequestBudget.create>, nonExplicitRetry: boolean}} attemptParams
       * @returns {object}
       * @throws {Error}
       */
      const buildSoloPayload = ({ attemptModel, attemptBudget, nonExplicitRetry }) => {
        const attemptStyle = TurnEngine.#resolveAttemptStyle({
          campaign,
          effectiveStyle,
          nonExplicitRetry,
          styleText,
          sceneStyleProfile,
          styleRuleLines: narratorStyleRuleLines,
          stage: RuleStage.Narrator,
        });
        /**
         * @param {{activeEncountersText: string, remoteEncountersText: string, glossaryText: string}} blockTexts
         * @returns {readonly Readonly<{role: string, content: string}>[]}
         * @throws {TypeError | RangeError}
         */
        const buildSoloNarratorMessages = ({ activeEncountersText, remoteEncountersText, glossaryText }) => {
          return Narrator.buildMessages({
            campaign,
            campaignType: profile.type,
            playerName,
            playerSummary,
            playerVoiceText,
            sceneStateText,
            activeEncountersText,
            remoteEncountersText,
            glossaryText,
            historyMessages: Narrator.Settings.EmptyHistoryMessages,
            thisTurn: userTurnText,
            sceneStyle: attemptStyle.sceneStyle,
            styleText: attemptStyle.styleText,
            sceneStyleProfile: attemptStyle.sceneStyleProfile,
            sceneAnchor,
            clockLine,
            direction: narratorDirection,
            turnSize: narratorSize,
            intentNamed,
            forcedRelation,
            hasSceneFacts,
            continueScene: isStandaloneContinue,
            includePlayer: effectiveIncludePlayer,
            nonExplicitRetry,
            flashbackFrame,
            ruleLines: narratorRuleLines,
            styleRuleLines: attemptStyle.styleRuleLines,
            overruleLines,
          });
        };

        const soloMandatoryMessages = buildSoloNarratorMessages({
          activeEncountersText: engineSettings.EmptyText,
          remoteEncountersText: engineSettings.EmptyText,
          glossaryText: engineSettings.EmptyText,
        });
        const soloMandatoryTokens = TurnEngine.#estimateMessagesTokens(attemptBudget, soloMandatoryMessages);
        if (attemptBudget.limitTokens !== null && soloMandatoryTokens > attemptBudget.limitTokens) {
          throw new Error(
            `Mandatory prompt exceeds context budget for ${SpeakerType.label(SpeakerType.Narrator)} on model ${attemptModel}.`,
          );
        }

        const activeUsedTokens =
          TurnEngine.#estimateMessagesTokens(attemptBudget, soloMandatoryMessages) +
          attemptBudget.estimate(engineSettings.ParagraphSeparator);
        const activeEncountersText = EncounterNpcRoster.formatActiveBlock({
          npcs: nextEncounterNpcs,
          budget: attemptBudget,
          usedTokens: activeUsedTokens,
        }).text;

        const withActiveMessages = activeEncountersText.length > engineSettings.Zero
          ? buildSoloNarratorMessages({
              activeEncountersText,
              remoteEncountersText: engineSettings.EmptyText,
              glossaryText: engineSettings.EmptyText,
            })
          : soloMandatoryMessages;
        const remoteUsedTokens =
          TurnEngine.#estimateMessagesTokens(attemptBudget, withActiveMessages) +
          attemptBudget.estimate(engineSettings.ParagraphSeparator);
        const remoteEncountersText = EncounterNpcRoster.formatRemoteBlock({
          npcs: nextEncounterNpcs,
          budget: attemptBudget,
          usedTokens: remoteUsedTokens,
        }).text;
        const withEncountersMessages = remoteEncountersText.length > engineSettings.Zero
          ? buildSoloNarratorMessages({
              activeEncountersText,
              remoteEncountersText,
              glossaryText: engineSettings.EmptyText,
            })
          : withActiveMessages;

        let soloGlossaryText = engineSettings.EmptyText;
        if (glossaryEntries.length > engineSettings.Zero) {
          const glossaryUsedTokens =
            TurnEngine.#estimateMessagesTokens(attemptBudget, withEncountersMessages) +
            attemptBudget.estimate(engineSettings.ParagraphSeparator);
          soloGlossaryText = GlossaryMatcher.selectForNarrator({
            entries: glossaryEntries,
            haystackText: soloGlossaryHaystack,
            budget: attemptBudget,
            usedTokens: glossaryUsedTokens,
          }).text;
        }

        const withGlossaryMessages = buildSoloNarratorMessages({
          activeEncountersText,
          remoteEncountersText,
          glossaryText: soloGlossaryText,
        });
        const soloHistoryWindow = HistoryWindow.buildMessages({
          turns: timelineTurns,
          maxTurns: engineSettings.SoloNarratorHistoryMaxTurns,
          budget: attemptBudget,
          usedTokens: TurnEngine.#estimateMessagesTokens(attemptBudget, withGlossaryMessages),
          includeSceneHeaders: profile.crossSceneNarratorHistory,
          wrapAssistantNarration: false,
          wrapAllAssistantBeats: true,
        });

        return {
          campaign,
          campaignType: profile.type,
          playerName,
          playerSummary,
          playerVoiceText,
          sceneStateText,
          activeEncountersText,
          remoteEncountersText,
          glossaryText: soloGlossaryText,
          historyMessages: soloHistoryWindow.messages,
          thisTurn: userTurnText,
          sceneStyle: attemptStyle.sceneStyle,
          styleText: attemptStyle.styleText,
          sceneStyleProfile: attemptStyle.sceneStyleProfile,
          sceneAnchor,
          clockLine,
          direction: narratorDirection,
          turnSize: narratorSize,
          intentNamed,
          forcedRelation,
          hasSceneFacts,
          continueScene: isStandaloneContinue,
          includePlayer: effectiveIncludePlayer,
          nonExplicitRetry,
          flashbackFrame,
          ruleLines: narratorRuleLines,
          styleRuleLines: attemptStyle.styleRuleLines,
          overruleLines,
        };
      };

      buildNarratorPayload = buildSoloPayload;
    } else {

    const lastSceneTurn = currentSceneTurns.length > engineSettings.Zero
      ? currentSceneTurns[currentSceneTurns.length - engineSettings.One]
      : null;
    const lastSceneTurnLines = lastSceneTurn !== null && Array.isArray(lastSceneTurn.beats)
      ? lastSceneTurn.beats
          .filter((beat) => !PlayerMessageReader.isAwayStoredBeat(lastSceneTurn, beat))
          .map((beat) => SpeakerLabel.line(beat, lastSceneTurn.role, false))
      : [];
    const narratorNamedText = [...inSceneUserTurnLines, ...lastSceneTurnLines].join(engineSettings.LineSeparator);
    const ensembleGlossaryHaystack = [
      narratorNamedText,
      playerNote,
      nextState.location,
      situation,
      ...this.#collectEncounterNpcHaystack(nextEncounterNpcs, true),
      narratorDirective,
      encounterBrief,
      ...startedHooks.map((startedHook) => startedHook.text),
    ].filter((part) => part.trim().length > engineSettings.Zero).join(engineSettings.LineSeparator);

    const inSceneCastChars = [];
    for (const participantId of [...nextState.presentIds, ...nextState.remoteIds]) {
      const participantChar = nonArchivedById.get(participantId);
      if (
        participantChar === undefined ||
        participantChar.id === campaign.playerCharacterId ||
        participantChar.isPlayer === true
      ) {
        continue;
      }
      inSceneCastChars.push(participantChar);
    }
    ensembleCastNames = CastNameMatcher.collectInSceneCastLabels(
      inSceneCastChars,
      nextEncounterNpcs ?? engineSettings.EmptyEncounterNpcs,
    );
    const responderCharacterIdSet = new Set(responderCharacterIds);
    const rawRespondingStageCastNames = [];
    const seenRespondingStageCastLower = new Set();
    const rawSilentStageCastNames = [];
    const seenSilentStageCastLower = new Set();
    for (const participantChar of inSceneCastChars) {
      if (typeof participantChar.name !== engineSettings.StringType) {
        continue;
      }
      const trimmedName = participantChar.name.trim();
      if (trimmedName.length === engineSettings.Zero) {
        continue;
      }
      const lowerName = trimmedName.toLowerCase();
      if (responderCharacterIdSet.has(participantChar.id)) {
        if (!seenRespondingStageCastLower.has(lowerName)) {
          seenRespondingStageCastLower.add(lowerName);
          rawRespondingStageCastNames.push(trimmedName);
        }
      } else if (!seenSilentStageCastLower.has(lowerName)) {
        seenSilentStageCastLower.add(lowerName);
        rawSilentStageCastNames.push(trimmedName);
      }
    }
    const respondingStageCastNames = rawRespondingStageCastNames.length > engineSettings.Zero
      ? Object.freeze(rawRespondingStageCastNames)
      : engineSettings.EmptyCastNames;
    const silentStageCastNames = rawSilentStageCastNames.length > engineSettings.Zero
      ? Object.freeze(rawSilentStageCastNames)
      : engineSettings.EmptyCastNames;
    const earlierNameCast = Object.freeze(inSceneCastChars.flatMap((participantChar) => {
      const labels = EncounterNpcRoster.earlierLabels(nextEncounterNpcs, participantChar.id);
      return labels.length > engineSettings.Zero ? [Object.freeze({ name: participantChar.name, labels })] : [];
    }));

    const narratorWorldStateSelection = this.#selectWorldStateForScene({
      campaignId: campaign.id,
      scribeState,
      scene: sliceScene,
      characters: allCharacters,
      sceneParticipantIds: [...nextState.presentIds, ...nextState.remoteIds],
      presentSubjectIds,
      remoteSubjectIds,
      encounterNpcs: nextEncounterNpcs,
      suspendedEncounterNpcs,
      namedText: [narratorNamedText, playerNote]
        .filter((part) => part.trim().length > engineSettings.Zero)
        .join(engineSettings.LineSeparator),
      viewerRef: null,
      relationshipsPublicOnly: true,
      relationshipsPresentOnly: true,
      maxFacetsPerRelationship: WorldStateSlice.Settings.DefaultMaxFacetsPerRelationship,
    });
    const narratorSuppressLegacy =
      typeof campaign.worldStateMigratedAt === engineSettings.StringType &&
      campaign.worldStateMigratedAt.trim().length > engineSettings.Zero;

    /**
     * @param {{attemptModel: string, attemptBudget: ReturnType<typeof RequestBudget.create>, nonExplicitRetry: boolean}} attemptParams
     * @returns {object}
     * @throws {Error}
     */
    const buildEnsemblePayload = ({ attemptModel, attemptBudget, nonExplicitRetry }) => {
      const attemptStyle = TurnEngine.#resolveAttemptStyle({
        campaign,
        effectiveStyle,
        nonExplicitRetry,
        styleText,
        sceneStyleProfile,
        styleRuleLines: narratorStyleRuleLines,
        stage: RuleStage.Narrator,
      });
      const narratorContext = this.#assembleBudgetedContext({
        roleLabel: SpeakerType.label(SpeakerType.Narrator),
        model: attemptModel,
        budget: attemptBudget,
        buildMessages: (activeEncountersText, remoteEncountersText, glossaryText, storyStateText, historyMessages) => {
          return Narrator.buildMessages({
            campaign,
            playerName,
            playerVoiceText,
            activeEncountersText,
            remoteEncountersText,
            glossaryText,
            storyState: storyStateText,
            historyMessages,
            thisTurn: userTurnText,
            sceneStyle: attemptStyle.sceneStyle,
            styleText: attemptStyle.styleText,
            sceneStyleProfile: attemptStyle.sceneStyleProfile,
            sceneAnchor,
            clockLine,
            direction: narratorDirection,
            turnSize: narratorSize,
            intentNamed,
            forcedRelation,
            hasSceneFacts,
            hasCastResponders: ensembleHasCastResponders,
            continueScene: isStandaloneContinue,
            includePlayer: effectiveIncludePlayer,
            nonExplicitRetry,
            flashbackFrame,
            ruleLines: narratorRuleLines,
            styleRuleLines: attemptStyle.styleRuleLines,
            overruleLines,
            castNames: ensembleCastNames,
            stageCastNames: respondingStageCastNames,
            silentCastNames: silentStageCastNames,
            earlierNameCast,
          });
        },
        scribeState,
        viewer: { subjectId: null, omniscient: true },
        scene: sliceScene,
        presentSubjectIds,
        remoteSubjectIds,
        namedText: narratorNamedText,
        playerName,
        turnsById: null,
        historyTurns: currentSceneTurns,
        historyCharacterId: null,
        historyMaxTurns: engineSettings.NarratorHistoryMaxTurns,
        awayBeatMode: HistoryWindow.AwayBeatMode.Omit,
        activeEncounterNpcs: nextEncounterNpcs,
        includePrivatePersonality: true,
        glossaryEntries,
        glossaryHaystack: ensembleGlossaryHaystack,
        includeGlossarySecrets: true,
        historyMode: engineSettings.HistoryMode.Messages,
        worldStateSelection: narratorWorldStateSelection,
        suppressLegacyBelongingRelation: narratorSuppressLegacy,
      });

      return {
        campaign,
        playerName,
        playerVoiceText,
        activeEncountersText: narratorContext.activeEncountersText,
        remoteEncountersText: narratorContext.remoteEncountersText,
        glossaryText: narratorContext.glossaryText,
        storyState: narratorContext.storyState,
        historyMessages: narratorContext.historyMessages,
        thisTurn: userTurnText,
        sceneStyle: attemptStyle.sceneStyle,
        styleText: attemptStyle.styleText,
        sceneStyleProfile: attemptStyle.sceneStyleProfile,
        sceneAnchor,
        clockLine,
        direction: narratorDirection,
        turnSize: narratorSize,
        intentNamed,
        forcedRelation,
        hasSceneFacts,
        hasCastResponders: ensembleHasCastResponders,
        continueScene: isStandaloneContinue,
        includePlayer: effectiveIncludePlayer,
        nonExplicitRetry,
        flashbackFrame,
        ruleLines: narratorRuleLines,
        styleRuleLines: attemptStyle.styleRuleLines,
        overruleLines,
        castNames: ensembleCastNames,
        stageCastNames: respondingStageCastNames,
        silentCastNames: silentStageCastNames,
        earlierNameCast,
      };
    };
    buildNarratorPayload = buildEnsemblePayload;
    }

    const primaryNarratorBudget = this.#createModelBudget(composerModel, replyReserve);
    const primaryNarratorPayload = buildNarratorPayload({
      attemptModel: composerModel,
      attemptBudget: primaryNarratorBudget,
      nonExplicitRetry: false,
    });
    return {
      ensembleCastNames,
      primaryNarratorPayload,
      buildNarratorPayload,
    };
  }

  /**
   * @param {{campaignId: string, settings: object, refusalPolicy: string, proseFallback: Readonly<{model: string | null, sampling: object}>, composerModel: string, profile: Readonly<{usesCharacterBrains: boolean}>, ensembleCastNames: ReadonlyArray<string>, primaryNarratorPayload: object, buildNarratorPayload: (params: {attemptModel: string, attemptBudget: ReturnType<typeof RequestBudget.create>, nonExplicitRetry: boolean}) => object, narratorStreamIndex: number, [targetBeatId]: string | null, turnLogContext: object, turnWarnings: Array<string>, collectedSpendIds: Set<string>, emit: ((payload: {event: string, data: unknown}) => void | Promise<void>) | null, signal: AbortSignal | null, streamState: {emittedDelta: boolean, hasUnresetOutput: boolean, lastAttemptBeatSplitter: NarratorBeatSplitter | null}}} options
   * @returns {Promise<{narratorResult: object, winningBeatSplitter: NarratorBeatSplitter | null}>}
   * @throws {Error}
   */
  async #runNarratorProse({
    campaignId,
    settings,
    refusalPolicy,
    proseFallback,
    composerModel,
    profile,
    ensembleCastNames,
    primaryNarratorPayload,
    buildNarratorPayload,
    narratorStreamIndex,
    targetBeatId = null,
    turnLogContext,
    turnWarnings,
    collectedSpendIds,
    emit,
    signal,
    streamState,
  }) {
    const engineSettings = TurnEngine.Settings;

    try {
      const routedNarrator = await ProseRecoveryRunner.run({
        refusalPolicy,
        primaryModel: composerModel,
        primarySampling: settings.sampling.composer,
        fallbackModel: proseFallback.model,
        fallbackSampling: proseFallback.sampling,
        expectXmlTags: false,
        stage: SpendStage.Composer,
        signal,
        isExtraDegenerate: profile.usesCharacterBrains
          ? (attemptResult) => {
              const parsedBeats = NarratorBeatSplitter.parse(attemptResult.narration, {
                baseBeatIndex: narratorStreamIndex,
                blockedSpeakers: ensembleCastNames,
              });
              return parsedBeats.length === engineSettings.Zero
                ? DegenerateOutputDetector.Settings.Reason.EmptyVisibleText
                : null;
            }
          : null,
        onResetStream: async () => {
          streamState.hasUnresetOutput = false;
          streamState.emittedDelta = false;
          await this.#emitEvent(emit, engineSettings.Event.BeatReset, {
            beatIndex: narratorStreamIndex,
            ...(targetBeatId !== null ? { targetBeatId } : {}),
          });
        },
        onDegenerateRetry: ({ stage: retryStage, model: retryModel, action: retryAction, reason: retryReason }) => {
          this.#logDegenerateRetry({
            campaignId,
            stage: retryStage,
            speaker: engineSettings.NarratorLabel,
            model: retryModel,
            action: retryAction,
            reason: retryReason,
          });
        },
        executeAttempt: async ({
          attemptIndex,
          model: attemptModel,
          sampling: attemptSampling,
          nonExplicit,
          action: stepAction,
        }) => {
          const attemptPayload = attemptIndex === engineSettings.Zero
            ? primaryNarratorPayload
            : buildNarratorPayload({
                attemptModel,
                attemptBudget: this.#createModelBudget(attemptModel, settings.replyReserve),
                nonExplicitRetry: nonExplicit,
              });
          const attemptBeatSplitter = profile.usesCharacterBrains
            ? new NarratorBeatSplitter({ baseBeatIndex: narratorStreamIndex, blockedSpeakers: ensembleCastNames })
            : null;
          streamState.lastAttemptBeatSplitter = attemptBeatSplitter;
          const attemptStreamBuffer = emit === null
            ? null
            : RefusalStreamBuffer.create({
                onDelta: async (delta) => {
                  streamState.hasUnresetOutput = true;
                  if (attemptBeatSplitter !== null) {
                    for (const packet of attemptBeatSplitter.push(delta)) {
                      streamState.emittedDelta = true;
                      await this.#emitBeatDelta(emit, packet, targetBeatId);
                    }
                    return;
                  }
                  streamState.emittedDelta = true;
                  await this.#emitBeatDelta(
                    emit,
                    {
                      beatIndex: narratorStreamIndex,
                      speakerType: SpeakerType.Narrator,
                      slug: engineSettings.NarratorSlug,
                      speakerName: SpeakerType.label(SpeakerType.Narrator),
                      delta,
                    },
                    targetBeatId,
                  );
                },
              });
          const attemptLogContext = stepAction !== null
            ? ReplyLog.mergeContext(turnLogContext, stepAction, { overrideAction: true })
            : turnLogContext;
          let rawNarratorResult;
          try {
            rawNarratorResult = await Narrator.narrate({
              ...attemptPayload,
              model: attemptModel,
              temperature: attemptSampling.temperature,
              minP: attemptSampling.minP,
              frequencyPenalty: attemptSampling.frequencyPenalty,
              presencePenalty: attemptSampling.presencePenalty,
              reasoning: attemptSampling.reasoning,
              replyReserve: settings.replyReserve,
              client: this.#client,
              logContext: attemptLogContext,
              signal,
              onDelta: attemptStreamBuffer === null
                ? null
                : async (delta) => {
                    await attemptStreamBuffer.push(delta);
                  },
            });
          } catch (attemptError) {
            TurnEngine.#handleStreamAttemptError(attemptError, attemptStreamBuffer);
            throw attemptError;
          }
          const attemptRefused = rawNarratorResult.refused === true || RefusalDetector.detect({
            text: rawNarratorResult.narration,
            rawText: rawNarratorResult.raw,
            refusalText: rawNarratorResult.refusal,
            finishReason: rawNarratorResult.finishReason,
            expectXmlTags: false,
          }).refused;
          const attemptDegenerate = !attemptRefused && (
            DegenerateOutputDetector.detect({
              text: rawNarratorResult.narration,
              rawText: rawNarratorResult.raw,
              expectXmlTags: false,
            }).degenerate ||
            (
              attemptBeatSplitter !== null &&
              NarratorBeatSplitter.parse(rawNarratorResult.narration, {
                baseBeatIndex: narratorStreamIndex,
                blockedSpeakers: ensembleCastNames,
              }).length === engineSettings.Zero
            )
          );
          if ((attemptRefused || attemptDegenerate) && attemptStreamBuffer !== null) {
            attemptStreamBuffer.discard();
          }
          return {
            ...rawNarratorResult,
            text: rawNarratorResult.narration,
            flushed: attemptStreamBuffer !== null && attemptStreamBuffer.hasFlushed(),
            streamBuffer: attemptStreamBuffer,
            beatSplitter: attemptBeatSplitter,
          };
        },
      });
      TurnEngine.#collectSpendIds(routedNarrator.spendIds, collectedSpendIds);
      const narratorResult = routedNarrator.result;
      const winningBeatSplitter = narratorResult.beatSplitter;
      if (narratorResult.streamBuffer !== null) {
        await narratorResult.streamBuffer.flushRemaining();
      }
      if (routedNarrator.recovered) {
        const recoveryWarning = TurnEngine.#formatProseRecoveryWarning(
          engineSettings.NarratorLabel,
          routedNarrator.recoveryKind,
          routedNarrator.finalModel,
        );
        turnWarnings.push(recoveryWarning);
        await this.#emitEvent(emit, engineSettings.Event.Warning, {
          stage: SpendStage.Composer,
          message: recoveryWarning,
        });
      }
      return { narratorResult, winningBeatSplitter };
    } catch (narratorError) {
      this.#rethrowIfAborted(narratorError, signal);
      if (ContentRefusalError.is(narratorError) || DegenerateOutputError.is(narratorError)) {
        TurnEngine.#collectSpendIds(narratorError.spendIds, collectedSpendIds);
        if (streamState.hasUnresetOutput) {
          streamState.hasUnresetOutput = false;
          streamState.emittedDelta = false;
          await this.#emitEvent(emit, engineSettings.Event.BeatReset, {
            beatIndex: narratorStreamIndex,
            ...(targetBeatId !== null ? { targetBeatId } : {}),
          });
        }
      }
      throw narratorError;
    }
  }

  /**
   * @param {{campaign: object, settings: object, refusalPolicy: string, proseFallback: Readonly<{model: string | null, sampling: object}>, character: object, brainModel: string, brainDirection: {reacting: string, beatGoal: string}, speakerCount: number, earlierBoxes: ReadonlyArray<string>, inSceneUserTurnLines: ReadonlyArray<string>, arrivingNonPlayerSet: ReadonlySet<string>, timelineTurns: ReadonlyArray<object>, currentSceneTurns: ReadonlyArray<object>, firstCurrentSceneSeq: number | null, entriesByCharacterId: ReadonlyMap<string, object>, playerName: string | null, scribeState: object | null, nextEncounterNpcs: ReadonlyArray<object>, suspendedEncounterNpcs?: ReadonlyArray<object>, allCharacters?: ReadonlyArray<object>, sceneParticipantIds?: ReadonlyArray<string>, glossaryEntries: ReadonlyArray<object>, sliceScene: object, sceneNumber: number, presentSubjectIds: ReadonlyArray<string>, remoteSubjectIds: ReadonlyArray<string>, turnsById: ReadonlyMap<string, object>, effectiveStyle: string, styleText: string, sceneStyleProfile: Readonly<{text: string, proseDensity: string, showTell: string, proseSample: string}>, sceneAnchor: string, clockLine: string, hasSceneFacts: boolean, isStandaloneContinue: boolean, effectiveIncludePlayer: boolean, flashbackFrame: object | null, characterRuleLines: ReadonlyArray<string>, characterStyleRuleLines: ReadonlyArray<string>, overruleLines: ReadonlyArray<string>, playerNote: string, brainStreamIndex: number, [targetBeatId]: string | null, turnLogContext: object, turnWarnings: Array<string>, collectedSpendIds: Set<string>, emit: ((payload: {event: string, data: unknown}) => void | Promise<void>) | null, signal: AbortSignal | null, streamState: {emittedDelta: boolean, hasUnresetOutput: boolean}}} options
   * @returns {Promise<{brainResult: object}>}
   * @throws {Error}
   */
  async #runCharacterBrainProse({
    campaign,
    settings,
    refusalPolicy,
    proseFallback,
    character,
    brainModel,
    brainDirection,
    speakerCount,
    earlierBoxes,
    inSceneUserTurnLines,
    arrivingNonPlayerSet,
    timelineTurns,
    currentSceneTurns,
    firstCurrentSceneSeq,
    entriesByCharacterId,
    playerName,
    scribeState,
    nextEncounterNpcs,
    suspendedEncounterNpcs = TurnEngine.Settings.EmptyEncounterNpcs,
    allCharacters = [],
    sceneParticipantIds = [],
    glossaryEntries,
    sliceScene,
    sceneNumber,
    presentSubjectIds,
    remoteSubjectIds,
    turnsById,
    effectiveStyle,
    styleText,
    sceneStyleProfile,
    sceneAnchor,
    clockLine,
    hasSceneFacts,
    isStandaloneContinue,
    effectiveIncludePlayer,
    flashbackFrame,
    characterRuleLines,
    characterStyleRuleLines,
    overruleLines,
    playerNote,
    brainStreamIndex,
    targetBeatId = null,
    turnLogContext,
    turnWarnings,
    collectedSpendIds,
    emit,
    signal,
    streamState,
  }) {
    const engineSettings = TurnEngine.Settings;
    const characterThisTurnLines = arrivingNonPlayerSet.has(character.id)
      ? earlierBoxes
      : [...inSceneUserTurnLines, ...earlierBoxes];
    const characterThisTurn = characterThisTurnLines.join(engineSettings.LineSeparator);

    const latestWitnessed = WitnessFilter.selectWitnessedBeats({
      turns: timelineTurns,
      characterId: character.id,
      maxTurns: engineSettings.SingleTurnWindow,
    });
    const latestWitnessedLines = latestWitnessed.length > engineSettings.Zero
      ? latestWitnessed[engineSettings.Zero].beats.map((beat) => SpeakerLabel.line(beat, latestWitnessed[engineSettings.Zero].role, false))
      : [];
    const characterNamedText = [...characterThisTurnLines, ...latestWitnessedLines].join(engineSettings.LineSeparator);

    const viewerSubjectId = typeof character.scribeSubjectId === engineSettings.StringType && character.scribeSubjectId.trim().length > engineSettings.Zero
      ? character.scribeSubjectId.trim()
      : null;
    const historyMaxTurns = character.tier === CharacterTier.Main
      ? engineSettings.MainHistoryMaxTurns
      : engineSettings.RecurringHistoryMaxTurns;

    const rawCharacterSummaries = flashbackFrame === null && typeof this.#store.loadBrainSummaries === engineSettings.FunctionType
      ? this.#store.loadBrainSummaries(character.id)
      : engineSettings.EmptyWitnessedSummaries;
    const priorSceneSummaries = rawCharacterSummaries
      .filter((summary) => {
        if (summary.sceneNumber === sceneNumber) {
          return false;
        }
        if (firstCurrentSceneSeq !== null && summary.toSeq >= firstCurrentSceneSeq) {
          return false;
        }
        return typeof summary.text === engineSettings.StringType && summary.text.trim().length > engineSettings.Zero;
      })
      .sort((leftSummary, rightSummary) => leftSummary.fromSeq - rightSummary.fromSeq);

    const characterScenario = typeof character.card?.scenario === engineSettings.StringType
      ? CharacterCard.requestValue(character.card.scenario)
      : engineSettings.EmptyText;
    const characterGlossaryHaystack = [
      sliceScene.location,
      characterNamedText,
      playerNote,
      brainDirection.beatGoal,
      characterScenario,
      ...this.#collectEncounterNpcHaystack(nextEncounterNpcs, false),
    ].filter((part) => part.trim().length > engineSettings.Zero).join(engineSettings.LineSeparator);
    const brainSampling = character.tier === CharacterTier.Recurring
      ? settings.sampling.recurring
      : settings.sampling.main;
    const baseCharacterLogContext = Object.freeze({ ...turnLogContext, characterName: character.name });
    const brainWorldStateSelection = this.#selectWorldStateForScene({
      campaignId: campaign.id,
      scribeState,
      scene: sliceScene,
      characters: allCharacters,
      sceneParticipantIds,
      presentSubjectIds,
      remoteSubjectIds,
      encounterNpcs: nextEncounterNpcs,
      suspendedEncounterNpcs,
      namedText: [characterNamedText, playerNote]
        .filter((part) => part.trim().length > engineSettings.Zero)
        .join(engineSettings.LineSeparator),
      viewerRef: { kind: EntityRefKind.Character, ref: character.id },
      relationshipsPresentOnly: true,
      maxFacetsPerRelationship: WorldStateSlice.Settings.DefaultMaxFacetsPerRelationship,
    });
    const brainRelationshipsText = brainWorldStateSelection === null
      ? engineSettings.EmptyText
      : WorldStateSlice.formatForPrompt(brainWorldStateSelection, {
          includeIds: false,
          includeHiddenTag: false,
        }).relationsLines.join(engineSettings.LineSeparator);
    const brainStoryStateWorldSelection = brainWorldStateSelection === null
      ? null
      : Object.freeze({
          ...brainWorldStateSelection,
          relationships: engineSettings.EmptyRelationships,
        });
    const brainDirectionRefs = Array.isArray(brainDirection.refs)
      ? brainDirection.refs
      : engineSettings.EmptyDirectionRefs;
    const resolvedRefLines = brainDirectionRefs.length > engineSettings.Zero
      ? WorldStateSlice.resolveDirectionRefs({
          store: this.#store,
          campaignId: campaign.id,
          targetCharacter: character,
          refs: brainDirectionRefs,
          serverLog: this.#serverLog,
        })
      : engineSettings.EmptyDirectionRefs;
    const brainPromptDirection = Object.freeze({
      ...brainDirection,
      refs: brainDirectionRefs,
      focus: typeof brainDirection.focus === engineSettings.StringType
        ? brainDirection.focus
        : engineSettings.EmptyText,
      resolvedRefLines,
    });
    const earlierLabels = flashbackFrame === null
      ? EncounterNpcRoster.earlierLabels(nextEncounterNpcs, character.id)
      : engineSettings.EmptyText;
    const brainSuppressLegacy =
      typeof campaign.worldStateMigratedAt === engineSettings.StringType &&
      campaign.worldStateMigratedAt.trim().length > engineSettings.Zero;

    try {
      const routedBrain = await ProseRecoveryRunner.run({
        refusalPolicy,
        primaryModel: brainModel,
        primarySampling: brainSampling,
        fallbackModel: proseFallback.model,
        fallbackSampling: proseFallback.sampling,
        expectXmlTags: true,
        stage: SpendStage.Mind,
        signal,
        onResetStream: async () => {
          streamState.hasUnresetOutput = false;
          streamState.emittedDelta = false;
          await this.#emitEvent(emit, engineSettings.Event.BeatReset, {
            beatIndex: brainStreamIndex,
            ...(targetBeatId !== null ? { targetBeatId } : {}),
          });
        },
        onDegenerateRetry: ({ stage: retryStage, model: retryModel, action: retryAction, reason: retryReason }) => {
          this.#logDegenerateRetry({
            campaignId: campaign.id,
            stage: retryStage,
            speaker: character.name,
            model: retryModel,
            action: retryAction,
            reason: retryReason,
          });
        },
        executeAttempt: async ({ model: attemptModel, sampling: attemptSampling, nonExplicit, action: stepAction }) => {
          const attemptBudget = this.#createModelBudget(attemptModel, settings.replyReserve);
          const attemptStyle = TurnEngine.#resolveAttemptStyle({
            campaign,
            effectiveStyle,
            nonExplicitRetry: nonExplicit,
            styleText,
            sceneStyleProfile,
            styleRuleLines: characterStyleRuleLines,
            stage: RuleStage.Character,
          });
          const brainContext = this.#assembleBudgetedContext({
            roleLabel: character.name,
            model: attemptModel,
            budget: attemptBudget,
            buildMessages: (
              activeEncountersText,
              remoteEncountersText,
              glossaryText,
              storyStateText,
              historyMessages,
              witnessedMemoryText = engineSettings.EmptyText,
            ) => {
              return CharacterBrain.buildMessages({
                campaign,
                character,
                card: character.card,
                entries: entriesByCharacterId.get(character.id),
                playerName,
                activeEncountersText,
                remoteEncountersText,
                glossaryText,
                relationshipsText: brainRelationshipsText,
                storyState: storyStateText,
                witnessedMemory: witnessedMemoryText,
                historyMessages,
                thisTurn: characterThisTurn,
                sceneStyle: attemptStyle.sceneStyle,
                styleText: attemptStyle.styleText,
                sceneStyleProfile: attemptStyle.sceneStyleProfile,
                sceneAnchor,
                clockLine,
                hasSceneFacts,
                speakerCount,
                continueScene: isStandaloneContinue,
                includePlayer: effectiveIncludePlayer,
                nonExplicitRetry: nonExplicit,
                flashbackFrame,
                ruleLines: characterRuleLines,
                styleRuleLines: attemptStyle.styleRuleLines,
                overruleLines,
                playerNote,
                earlierLabels,
                direction: brainPromptDirection,
              });
            },
            scribeState,
            viewer: {
              subjectId: viewerSubjectId,
              omniscient: false,
              characterId: character.id,
            },
            scene: sliceScene,
            presentSubjectIds,
            remoteSubjectIds,
            namedText: characterNamedText,
            playerName,
            turnsById,
            historyTurns: currentSceneTurns,
            historyCharacterId: character.id,
            historyMaxTurns,
            activeEncounterNpcs: nextEncounterNpcs,
            includePrivatePersonality: false,
            glossaryEntries,
            glossaryHaystack: characterGlossaryHaystack,
            includeGlossarySecrets: false,
            glossaryCharacterId: character.id,
            glossaryCharacterDomains: Array.isArray(character.knowledgeDomains)
              ? character.knowledgeDomains
              : engineSettings.EmptyKnowledgeDomains,
            witnessedMemorySummaries: priorSceneSummaries,
            historyMode: engineSettings.HistoryMode.Messages,
            worldStateSelection: brainStoryStateWorldSelection,
            suppressLegacyBelongingRelation: brainSuppressLegacy,
          });
          const attemptStreamBuffer = emit === null
            ? null
            : RefusalStreamBuffer.create({
                onDelta: async (delta) => {
                  streamState.hasUnresetOutput = true;
                  streamState.emittedDelta = true;
                  await this.#emitBeatDelta(
                    emit,
                    {
                      beatIndex: brainStreamIndex,
                      speakerType: SpeakerType.Character,
                      slug: character.slug,
                      speakerName: character.name,
                      delta,
                    },
                    targetBeatId,
                  );
                },
              });
          const attemptLogContext = stepAction !== null
            ? ReplyLog.mergeContext(baseCharacterLogContext, stepAction, { overrideAction: true })
            : baseCharacterLogContext;
          let rawBrainResult;
          try {
            rawBrainResult = await CharacterBrain.reply({
              campaign,
              character,
              card: character.card,
              entries: entriesByCharacterId.get(character.id),
              playerName,
              activeEncountersText: brainContext.activeEncountersText,
              remoteEncountersText: brainContext.remoteEncountersText,
              glossaryText: brainContext.glossaryText,
              relationshipsText: brainRelationshipsText,
              storyState: brainContext.storyState,
              witnessedMemory: brainContext.witnessedMemory,
              historyMessages: brainContext.historyMessages,
              thisTurn: characterThisTurn,
              sceneStyle: attemptStyle.sceneStyle,
              styleText: attemptStyle.styleText,
              sceneStyleProfile: attemptStyle.sceneStyleProfile,
              sceneAnchor,
              clockLine,
              hasSceneFacts,
              speakerCount,
              continueScene: isStandaloneContinue,
              includePlayer: effectiveIncludePlayer,
              nonExplicitRetry: nonExplicit,
              flashbackFrame,
              ruleLines: characterRuleLines,
              styleRuleLines: attemptStyle.styleRuleLines,
              overruleLines,
              playerNote,
              earlierLabels,
              direction: brainPromptDirection,
              model: attemptModel,
              temperature: attemptSampling.temperature,
              minP: attemptSampling.minP,
              frequencyPenalty: attemptSampling.frequencyPenalty,
              presencePenalty: attemptSampling.presencePenalty,
              reasoning: attemptSampling.reasoning,
              replyReserve: settings.replyReserve,
              client: this.#client,
              logContext: attemptLogContext,
              signal,
              onDelta: attemptStreamBuffer === null
                ? null
                : async (delta) => {
                    await attemptStreamBuffer.push(delta);
                  },
            });
          } catch (attemptError) {
            TurnEngine.#handleStreamAttemptError(attemptError, attemptStreamBuffer);
            throw attemptError;
          }
          const attemptRefused = rawBrainResult.refused === true || RefusalDetector.detect({
            text: rawBrainResult.reply,
            rawText: rawBrainResult.raw,
            refusalText: rawBrainResult.refusal,
            finishReason: rawBrainResult.finishReason,
            expectXmlTags: true,
          }).refused;
          const attemptDegenerate = !attemptRefused && DegenerateOutputDetector.detect({
            text: rawBrainResult.reply,
            rawText: rawBrainResult.raw,
            expectXmlTags: true,
          }).degenerate;
          if ((attemptRefused || attemptDegenerate) && attemptStreamBuffer !== null) {
            attemptStreamBuffer.discard();
          }
          return {
            ...rawBrainResult,
            text: rawBrainResult.reply,
            flushed: attemptStreamBuffer !== null && attemptStreamBuffer.hasFlushed(),
            streamBuffer: attemptStreamBuffer,
          };
        },
      });
      TurnEngine.#collectSpendIds(routedBrain.spendIds, collectedSpendIds);
      const brainResult = routedBrain.result;
      if (brainResult.streamBuffer !== null) {
        await brainResult.streamBuffer.flushRemaining();
      }
      if (routedBrain.recovered) {
        const recoveryWarning = TurnEngine.#formatProseRecoveryWarning(
          character.name,
          routedBrain.recoveryKind,
          routedBrain.finalModel,
        );
        turnWarnings.push(recoveryWarning);
        await this.#emitEvent(emit, engineSettings.Event.Warning, {
          stage: SpendStage.Mind,
          message: recoveryWarning,
        });
      }
      return { brainResult };
    } catch (brainError) {
      this.#rethrowIfAborted(brainError, signal);
      if (ContentRefusalError.is(brainError) || DegenerateOutputError.is(brainError)) {
        TurnEngine.#collectSpendIds(brainError.spendIds, collectedSpendIds);
        if (streamState.hasUnresetOutput) {
          streamState.hasUnresetOutput = false;
          streamState.emittedDelta = false;
          await this.#emitEvent(emit, engineSettings.Event.BeatReset, {
            beatIndex: brainStreamIndex,
            ...(targetBeatId !== null ? { targetBeatId } : {}),
          });
        }
      }
      throw brainError;
    }
  }

  /**
   * @param {{campaign: object, profile: Readonly<{runsPedant: boolean, runsScribe: boolean, usesCharacterBrains: boolean}>, settings: object, allCharacters: ReadonlyArray<object>, priorTurns: ReadonlyArray<object>, userTurn: object | null, assistantTurn: object, preState: object, nextState: object, inFlashback: boolean, sceneChanged: boolean, scribeState: object | null, turnLogContext: {runId: string, action: string}, loggedPlayerInput: string, normalizedOocNudge: string | null, loggedScene: object | null, loggedDirector: object | null, pedantSummary: {ran: boolean, findingsCount: number, error: string | null}, scribeSummary: {ran: boolean, updated: boolean, operationsAdded: number, scenesAdded: number, refusedCount: number, error: string | null}, turnWarnings: Array<string>, signal: AbortSignal | null, [skipSceneBreakPasses]: boolean}} options
   * @returns {{bookkeepingPending: boolean}}
   * @throws {Error}
   */
  #schedulePostTurnBookkeeping({
    campaign,
    profile,
    settings,
    allCharacters,
    priorTurns,
    userTurn,
    assistantTurn,
    preState,
    nextState,
    inFlashback,
    sceneChanged,
    scribeState,
    turnLogContext,
    loggedPlayerInput,
    normalizedOocNudge,
    loggedScene,
    loggedDirector,
    pedantSummary,
    scribeSummary,
    turnWarnings,
    signal,
    skipSceneBreakPasses = false,
  }) {
    const engineSettings = TurnEngine.Settings;
    const pedantSlot = CampaignModelSettings.Settings.SlotNames.Pedant;
    const pedantModel = settings.models[pedantSlot];
    const pedantModelAvailable = this.#pedantService !== null && (
      (
        typeof this.#pedantService.usesCustomModelProvider === engineSettings.FunctionType &&
        this.#pedantService.usesCustomModelProvider()
      ) ||
      (
        typeof pedantModel === engineSettings.StringType &&
        pedantModel.trim().length > engineSettings.Zero
      )
    );
    const hasWorldStateRecords =
      this.#store.worldState !== null &&
      this.#store.worldState !== undefined &&
      typeof this.#store.worldState.hasAnyRecords === engineSettings.FunctionType &&
      this.#store.worldState.hasAnyRecords(campaign.id);
    const willRunPedant =
      !inFlashback &&
      profile.runsPedant &&
      pedantModelAvailable &&
      settings.pedantEnabled &&
      scribeState !== null &&
      (
        scribeState.facts.length > engineSettings.Zero ||
        scribeState.subjects.length > engineSettings.Zero ||
        hasWorldStateRecords
      );

    const scribeLogContext = Object.freeze({ ...turnLogContext, turnSeq: assistantTurn.seq });
    let willRunScribe = false;
    let upToSeq = null;
    let completedSceneNumber = null;
    let willRunBookPass = false;
    if (profile.runsScribe) {
      if (skipSceneBreakPasses) {
        const scribeSlot = CampaignModelSettings.Settings.SlotNames.Scribe;
        const scribeModel = settings.models[scribeSlot];
        const scribeModelAvailable =
          (
            typeof this.#scribeService.usesCustomModelProvider === engineSettings.FunctionType &&
            this.#scribeService.usesCustomModelProvider()
          ) ||
          (
            typeof scribeModel === engineSettings.StringType &&
            scribeModel.trim().length > engineSettings.Zero
          );
        const bookRow = this.#store.getScribeBook(campaign.id);
        const bookAlreadyProcessedTurn = bookRow !== null && bookRow.lastTurnSeq >= assistantTurn.seq;
        const intervalDue =
          campaign.scribeInterval > engineSettings.Zero &&
          this.#store.countTurnsSinceScribe(campaign.id) >= campaign.scribeInterval;
        if (scribeModelAvailable && (bookAlreadyProcessedTurn || intervalDue)) {
          if (bookAlreadyProcessedTurn) {
            const remainingForWithdraw = [
              ...priorTurns,
              ...(userTurn === null ? [] : [userTurn]),
            ];
            this.#withdrawFromSavedBook(
              campaign.id,
              [assistantTurn.id],
              remainingForWithdraw,
              allCharacters,
              campaign,
              {
                markDirty: true,
                maxLastTurnSeq: Math.max(engineSettings.Zero, assistantTurn.seq - engineSettings.One),
              },
            );
          }
          willRunScribe = true;
        } else if (bookAlreadyProcessedTurn && !scribeModelAvailable) {
          this.#store.markScribeDirty(campaign.id);
        }
      } else if (sceneChanged) {
        const postCommitTurns = [
          ...priorTurns,
          ...(userTurn === null ? [] : [userTurn]),
          assistantTurn,
        ];
        const priorSceneMaxSeq = postCommitTurns
          .filter((turn) => turn.sceneNumber < nextState.sceneNumber)
          .reduce((maxSeq, turn) => Math.max(maxSeq, turn.seq), engineSettings.Zero);
        if (priorSceneMaxSeq > engineSettings.Zero) {
          willRunScribe = true;
          upToSeq = priorSceneMaxSeq;
        }
        const candidateCompletedScene = preState.sceneNumber;
        if (
          !inFlashback &&
          this.#bookPassService !== null &&
          settings.bookPassInterval > engineSettings.Zero &&
          candidateCompletedScene >= engineSettings.One &&
          postCommitTurns.some((turn) => turn.sceneNumber === candidateCompletedScene)
        ) {
          const bookPassSlot = CampaignModelSettings.Settings.SlotNames.BookPass;
          const bookPassModel = settings.models[bookPassSlot];
          const bookPassModelAvailable = (
            typeof this.#bookPassService.usesCustomModelProvider === engineSettings.FunctionType &&
            this.#bookPassService.usesCustomModelProvider()
          ) || (
            typeof bookPassModel === engineSettings.StringType &&
            bookPassModel.trim().length > engineSettings.Zero
          );
          const currentLastBookPassScene =
            this.#store.getScribeBook(campaign.id)?.lastBookPassScene ?? engineSettings.Zero;
          if (
            bookPassModelAvailable &&
            candidateCompletedScene - currentLastBookPassScene >= settings.bookPassInterval
          ) {
            completedSceneNumber = candidateCompletedScene;
            willRunBookPass = true;
          }
        }
      } else if (
        campaign.scribeInterval > engineSettings.Zero &&
        this.#store.countTurnsSinceScribe(campaign.id) >= campaign.scribeInterval
      ) {
        willRunScribe = true;
      }
    }

    const isWorldStateMigrated =
      typeof campaign.worldStateMigratedAt === engineSettings.StringType &&
      campaign.worldStateMigratedAt.trim().length > engineSettings.Zero;
    const willRunWorldStateExtract =
      this.#worldStateExtractorService !== null &&
      willRunScribe &&
      isWorldStateMigrated;
    const willRunWorldStateAudit =
      this.#worldStateExtractorService !== null &&
      willRunBookPass &&
      isWorldStateMigrated;

    const willRunSceneBrainRound =
      !skipSceneBreakPasses &&
      !inFlashback &&
      profile.usesCharacterBrains &&
      this.#brainRoundService !== null &&
      preState.sceneNumber !== nextState.sceneNumber &&
      preState.sceneNumber >= engineSettings.One &&
      priorTurns.some((turn) => turn.sceneNumber === preState.sceneNumber);

    const committedUserTurnId = userTurn === null ? null : userTurn.id;
    const committedAssistantTurnId = assistantTurn.id;
    const loggedTurnSeq = assistantTurn.seq;
    const mappedBeats = this.#mapBeatsForLog(assistantTurn.beats);

    if (
      (
        willRunPedant ||
        willRunScribe ||
        willRunWorldStateExtract ||
        willRunBookPass ||
        willRunWorldStateAudit ||
        willRunSceneBrainRound
      ) &&
      (signal === null || !signal.aborted)
    ) {
      const jobController = new AbortController();
      const previousStatus = this.#bookkeepingStatus.get(campaign.id) ?? engineSettings.IdleBookkeepingStatus;
      const jobEntry = {
        promise: null,
        controller: jobController,
        turnSeq: assistantTurn.seq,
      };
      this.#bookkeepingJobs.set(campaign.id, jobEntry);
      this.#bookkeepingStatus.set(
        campaign.id,
        Object.freeze({
          pending: true,
          lastCompletedSeq: previousStatus.lastCompletedSeq,
          lastError: null,
        }),
      );

      jobEntry.promise = (async () => {
        try {
          if (willRunPedant && !jobController.signal.aborted) {
            pedantSummary.ran = true;
            try {
              const findings = await this.#pedantService.checkTurn({
                campaignId: campaign.id,
                turn: assistantTurn,
                beats: assistantTurn.beats,
                logContext: scribeLogContext,
                signal: jobController.signal,
              });
              pedantSummary.findingsCount = Array.isArray(findings) ? findings.length : engineSettings.Zero;
            } catch (pedantError) {
              if (!AbortError.is(pedantError) && !jobController.signal.aborted) {
                const pedantWarning = pedantError instanceof Error ? pedantError.message : String(pedantError);
                pedantSummary.error = pedantWarning;
                turnWarnings.push(pedantWarning);
                this.#serverLog?.warn(engineSettings.BookkeepingLogScope, {
                  campaignId: campaign.id,
                  turnSeq: assistantTurn.seq,
                  stage: SpendStage.Pedant,
                  message: pedantWarning,
                });
              }
            }
          }

          if (willRunScribe && !jobController.signal.aborted) {
            scribeSummary.ran = true;
            try {
              const memoryResult = upToSeq !== null
                ? await this.#scribeService.updateMemory({
                    campaignId: campaign.id,
                    upToSeq,
                    logContext: scribeLogContext,
                    signal: jobController.signal,
                  })
                : await this.#scribeService.updateMemory({
                    campaignId: campaign.id,
                    logContext: scribeLogContext,
                    signal: jobController.signal,
                  });
              if (memoryResult !== null && typeof memoryResult === engineSettings.ObjectType) {
                scribeSummary.updated = memoryResult.updated === true;
                scribeSummary.operationsAdded = Number.isInteger(memoryResult.operationsAdded)
                  ? memoryResult.operationsAdded
                  : engineSettings.Zero;
                scribeSummary.scenesAdded = Number.isInteger(memoryResult.scenesAdded)
                  ? memoryResult.scenesAdded
                  : engineSettings.Zero;
                scribeSummary.refusedCount = Array.isArray(memoryResult.refused)
                  ? memoryResult.refused.length
                  : engineSettings.Zero;
              }
            } catch (scribeError) {
              if (!AbortError.is(scribeError) && !jobController.signal.aborted) {
                const scribeWarning = scribeError instanceof Error ? scribeError.message : String(scribeError);
                scribeSummary.error = scribeWarning;
                turnWarnings.push(scribeWarning);
                this.#serverLog?.warn(engineSettings.BookkeepingLogScope, {
                  campaignId: campaign.id,
                  turnSeq: assistantTurn.seq,
                  stage: SpendStage.Scribe,
                  message: scribeWarning,
                });
              }
            }
          }

          let extractError = null;
          if (willRunWorldStateExtract && !jobController.signal.aborted) {
            try {
              const extractResult = upToSeq !== null
                ? await this.#worldStateExtractorService.extractPendingTurns({
                    campaignId: campaign.id,
                    upToSeq,
                    logContext: scribeLogContext,
                    signal: jobController.signal,
                  })
                : await this.#worldStateExtractorService.extractPendingTurns({
                    campaignId: campaign.id,
                    logContext: scribeLogContext,
                    signal: jobController.signal,
                  });
              this.#recordBookkeepingWarnings(
                extractResult?.warnings,
                campaign.id,
                assistantTurn.seq,
                SpendStage.Scribe,
                turnWarnings,
              );
            } catch (worldStateExtractError) {
              if (!AbortError.is(worldStateExtractError) && !jobController.signal.aborted) {
                const extractWarning = worldStateExtractError instanceof Error
                  ? worldStateExtractError.message
                  : String(worldStateExtractError);
                extractError = extractWarning;
                turnWarnings.push(extractWarning);
                this.#serverLog?.warn(engineSettings.BookkeepingLogScope, {
                  campaignId: campaign.id,
                  turnSeq: assistantTurn.seq,
                  stage: SpendStage.Scribe,
                  message: extractWarning,
                });
              }
            }
          }

          if (willRunBookPass && !jobController.signal.aborted && scribeSummary.error === null) {
            try {
              await this.#bookPassService.runForScene({
                campaignId: campaign.id,
                sceneNumber: completedSceneNumber,
                force: false,
                logContext: scribeLogContext,
                signal: jobController.signal,
              });
            } catch (bookPassError) {
              if (!AbortError.is(bookPassError) && !jobController.signal.aborted) {
                const bookPassWarning = bookPassError instanceof Error
                  ? bookPassError.message
                  : String(bookPassError);
                turnWarnings.push(bookPassWarning);
                this.#serverLog?.warn(engineSettings.BookkeepingLogScope, {
                  campaignId: campaign.id,
                  turnSeq: assistantTurn.seq,
                  stage: SpendStage.Scribe,
                  message: bookPassWarning,
                });
              }
            }
          }

          if (willRunWorldStateAudit && !jobController.signal.aborted && extractError === null) {
            try {
              const auditResult = await this.#worldStateExtractorService.auditScene({
                campaignId: campaign.id,
                sceneNumber: completedSceneNumber,
                force: false,
                snapshotTurnId: committedAssistantTurnId,
                logContext: scribeLogContext,
                signal: jobController.signal,
              });
              this.#recordBookkeepingWarnings(
                auditResult?.warnings,
                campaign.id,
                assistantTurn.seq,
                SpendStage.Scribe,
                turnWarnings,
              );
            } catch (worldStateAuditError) {
              if (!AbortError.is(worldStateAuditError) && !jobController.signal.aborted) {
                const auditWarning = worldStateAuditError instanceof Error
                  ? worldStateAuditError.message
                  : String(worldStateAuditError);
                turnWarnings.push(auditWarning);
                this.#serverLog?.warn(engineSettings.BookkeepingLogScope, {
                  campaignId: campaign.id,
                  turnSeq: assistantTurn.seq,
                  stage: SpendStage.Scribe,
                  message: auditWarning,
                });
              }
            }
          }

          if (willRunSceneBrainRound && !jobController.signal.aborted) {
            try {
              const brainSceneResult = await this.#brainRoundService.runForScene({
                campaignId: campaign.id,
                sceneNumber: preState.sceneNumber,
                signal: jobController.signal,
              });
              if (
                brainSceneResult !== null &&
                typeof brainSceneResult === engineSettings.ObjectType &&
                Array.isArray(brainSceneResult.errors)
              ) {
                for (const brainSceneError of brainSceneResult.errors) {
                  if (
                    typeof brainSceneError === engineSettings.StringType &&
                    brainSceneError.trim().length > engineSettings.Zero
                  ) {
                    turnWarnings.push(brainSceneError);
                    this.#serverLog?.warn(engineSettings.BookkeepingLogScope, {
                      campaignId: campaign.id,
                      turnSeq: assistantTurn.seq,
                      stage: SpendStage.Mind,
                      message: brainSceneError,
                    });
                  }
                }
              }
            } catch (brainRoundError) {
              if (!AbortError.is(brainRoundError) && !jobController.signal.aborted) {
                const brainRoundWarning = brainRoundError instanceof Error
                  ? brainRoundError.message
                  : String(brainRoundError);
                turnWarnings.push(brainRoundWarning);
                this.#serverLog?.warn(engineSettings.BookkeepingLogScope, {
                  campaignId: campaign.id,
                  turnSeq: assistantTurn.seq,
                  stage: SpendStage.Mind,
                  message: brainRoundWarning,
                });
              }
            }
          }
        } finally {
          try {
            this.#logTurnSummary({
              campaignId: campaign.id,
              campaignTitle: campaign.title ?? null,
              runId: turnLogContext.runId,
              turnSeq: loggedTurnSeq,
              userTurnId: committedUserTurnId,
              assistantTurnId: committedAssistantTurnId,
              action: turnLogContext.action,
              status: ReplyLogTurnStatus.Committed,
              mode: assistantTurn.mode,
              playerInput: loggedPlayerInput,
              oocNudge: normalizedOocNudge,
              scene: loggedScene,
              director: loggedDirector,
              beats: mappedBeats,
              truncated: assistantTurn.truncated,
              pedant: pedantSummary,
              scribe: scribeSummary,
              warnings: turnWarnings,
              errorMessage: null,
            });
          } catch (logError) {
            this.#serverLog?.warn(engineSettings.BookkeepingLogScope, {
              campaignId: campaign.id,
              turnSeq: assistantTurn.seq,
              message: logError instanceof Error ? logError.message : String(logError),
            });
          }
          const lastError =
            !jobController.signal.aborted && turnWarnings.length > engineSettings.Zero
              ? turnWarnings[engineSettings.Zero]
              : null;
          if (this.#bookkeepingJobs.get(campaign.id) === jobEntry) {
            this.#bookkeepingJobs.delete(campaign.id);
            this.#bookkeepingStatus.set(
              campaign.id,
              Object.freeze({
                pending: false,
                lastCompletedSeq: assistantTurn.seq,
                lastError,
              }),
            );
          }
        }
      })();

      return { bookkeepingPending: true };
    }

    this.#logTurnSummary({
      campaignId: campaign.id,
      campaignTitle: campaign.title ?? null,
      runId: turnLogContext.runId,
      turnSeq: loggedTurnSeq,
      userTurnId: committedUserTurnId,
      assistantTurnId: committedAssistantTurnId,
      action: turnLogContext.action,
      status: ReplyLogTurnStatus.Committed,
      mode: assistantTurn.mode,
      playerInput: loggedPlayerInput,
      oocNudge: normalizedOocNudge,
      scene: loggedScene,
      director: loggedDirector,
      beats: mappedBeats,
      truncated: assistantTurn.truncated,
      pedant: pedantSummary,
      scribe: scribeSummary,
      warnings: turnWarnings,
      errorMessage: null,
    });
    return { bookkeepingPending: false };
  }

  /**
   * @param {unknown} rawWarnings
   * @param {string} campaignId
   * @param {number} turnSeq
   * @param {string} stage
   * @param {Array<string>} turnWarnings
   * @returns {void}
   */
  #recordBookkeepingWarnings(rawWarnings, campaignId, turnSeq, stage, turnWarnings) {
    const engineSettings = TurnEngine.Settings;
    if (!Array.isArray(rawWarnings)) {
      return;
    }
    for (const rawWarning of rawWarnings) {
      if (
        typeof rawWarning === engineSettings.StringType &&
        rawWarning.trim().length > engineSettings.Zero
      ) {
        turnWarnings.push(rawWarning);
        this.#serverLog?.warn(engineSettings.BookkeepingLogScope, {
          campaignId,
          turnSeq,
          stage,
          message: rawWarning,
        });
      }
    }
  }

  /**
   * @param {{campaign: object, profile: Readonly<{type: string, alwaysRunNarrator: boolean, usesCharacterBrains: boolean, runsScribe: boolean, runsPedant: boolean, crossSceneNarratorHistory: boolean, usesEncounterNpcs: boolean, usesSoloEncounterSlots: boolean, enforcePlayerCompliance: boolean, requiredModelSlots: ReadonlyArray<string>}>, settings: object, allCharacters: Array<object>, priorTurns: Array<object>, preState: object, preEncounterNpcs?: ReadonlyArray<object>, preHooks?: ReadonlyArray<object>, scribeState: object | null, rawText?: string, existingUserTurn?: object | null, existingStandaloneTurn?: object | null, inspectorEditedFields?: Readonly<{clock: boolean, dayOfWeek: boolean, location: boolean, pinnedStyle?: boolean}> | null, mode: string, oocNudge: string | null, continueScene?: boolean, includePlayer?: boolean, signal: AbortSignal | null, emit: ((payload: {event: string, data: unknown}) => void | Promise<void>) | null, beforeCommit?: ((details?: {userSceneOrWitnessesChanged: boolean, updatedUserTurnWitnessIds: string[]}) => void) | null}} pipelineInput
   * @returns {Promise<Readonly<{userTurn: object | null, assistantTurn: object, sceneState: object, plan: object, truncated: boolean, hooks: ReadonlyArray<object>, encounterNpcs?: ReadonlyArray<object>}>>}
   * @throws {Error}
   */
  async #executePipeline({
    campaign,
    profile,
    settings,
    allCharacters,
    priorTurns,
    preState,
    preEncounterNpcs = TurnEngine.Settings.EmptyEncounterNpcs,
    preHooks = TurnEngine.Settings.EmptyHooks,
    scribeState,
    rawText = TurnEngine.Settings.EmptyText,
    existingUserTurn = null,
    existingStandaloneTurn = null,
    inspectorEditedFields = null,
    mode,
    oocNudge,
    continueScene = false,
    includePlayer = false,
    signal,
    emit,
    beforeCommit = null,
  }) {
    const engineSettings = TurnEngine.Settings;
    const nonArchivedChars = allCharacters.filter((character) => !character.archived);
    const nonArchivedById = new Map(nonArchivedChars.map((character) => [character.id, character]));
    const matchedPlayer = campaign.playerCharacterId
      ? nonArchivedById.get(campaign.playerCharacterId)
      : undefined;
    const playerChar = matchedPlayer === undefined ? null : matchedPlayer;
    const playerName = playerChar === null ? null : playerChar.name;
    const preParticipantSet = new Set([...preState.presentIds, ...preState.remoteIds]);
    const absentNonPlayerCast = nonArchivedChars.filter((character) => {
      return character.id !== campaign.playerCharacterId && !preParticipantSet.has(character.id);
    });

    const isExistingStandaloneContinue =
      existingStandaloneTurn !== null &&
      existingStandaloneTurn.mode === TurnMode.Normal &&
      existingStandaloneTurn.directorPlan !== null &&
      typeof existingStandaloneTurn.directorPlan === engineSettings.ObjectType &&
      existingStandaloneTurn.directorPlan.continueScene === true;
    const isStandaloneContinue =
      (existingUserTurn === null && existingStandaloneTurn === null && continueScene === true) ||
      isExistingStandaloneContinue;
    const effectiveIncludePlayer = isStandaloneContinue && includePlayer === true;
    const isStandaloneEmptyEncounter =
      (existingUserTurn === null && existingStandaloneTurn === null && mode === TurnMode.Encounter && rawText.trim().length === engineSettings.Zero) ||
      (existingStandaloneTurn !== null && !isExistingStandaloneContinue);
    const isStandalone = isStandaloneEmptyEncounter || isStandaloneContinue;

    const activeFlashback = preState.flashback ?? null;
    const inFlashback = activeFlashback !== null;
    const flashbackEraLabel = inFlashback
      ? (
          typeof activeFlashback.eraLabel === engineSettings.StringType &&
          activeFlashback.eraLabel.trim().length > engineSettings.Zero
            ? activeFlashback.eraLabel.trim()
            : engineSettings.FlashbackDefaultEra
        )
      : null;
    if (inFlashback && mode === TurnMode.Encounter) {
      throw new ConflictError(engineSettings.FlashbackEncounterDisabledError);
    }
    const playerExcludedFromFlashback = inFlashback && playerChar !== null && !preParticipantSet.has(playerChar.id);
    if (playerExcludedFromFlashback && effectiveIncludePlayer) {
      throw new RangeError(engineSettings.FlashbackPlayerAbsentIncludeError);
    }

    const lastPriorTurn = priorTurns.length > engineSettings.Zero
      ? priorTurns[priorTurns.length - engineSettings.One]
      : null;
    const maxPriorSeq = lastPriorTurn !== null ? lastPriorTurn.seq : engineSettings.Zero;
    let targetTurnSeq;
    if (existingUserTurn !== null) {
      targetTurnSeq = existingUserTurn.seq + engineSettings.One;
    } else if (existingStandaloneTurn !== null) {
      targetTurnSeq = existingStandaloneTurn.seq;
    } else if (isStandalone) {
      targetTurnSeq = maxPriorSeq + engineSettings.One;
    } else {
      targetTurnSeq = maxPriorSeq + engineSettings.Two;
    }

    const isRegenerating = existingUserTurn !== null || existingStandaloneTurn !== null;
    const maxStoredSceneNumber = !isRegenerating && typeof this.#store.getMaxSceneNumber === engineSettings.FunctionType
      ? this.#store.getMaxSceneNumber(campaign.id)
      : priorTurns.reduce(
          (maxScene, turn) => Math.max(maxScene, Number.isInteger(turn.sceneNumber) ? turn.sceneNumber : engineSettings.Zero),
          preState.sceneNumber,
        );
    const nextUniqueSceneNumber = Math.max(preState.sceneNumber, maxStoredSceneNumber) + engineSettings.One;

    let effectiveMode = mode;
    let storedRawText = engineSettings.EmptyText;
    let parsedBeats = null;
    let regenBeatEntries = null;
    let directorTurnInput;
    const autoJoinedCastIds = [];
    const seenAutoJoinedCastIds = new Set();
    let workingPreEncounterNpcs = preEncounterNpcs;
    if (existingUserTurn !== null) {
      regenBeatEntries = existingUserTurn.beats.map((beat) => ({
        beat,
        isAway: PlayerMessageReader.isAbsentSpeakerBeat(existingUserTurn, beat),
      }));
      if (inFlashback) {
        autoJoinedCastIds.push(
          ...this.#collectAutoJoinedCastIds(existingUserTurn.beats, nonArchivedById, preParticipantSet),
        );
        for (const beat of existingUserTurn.beats) {
          if (
            profile.usesEncounterNpcs &&
            beat.speakerType === SpeakerType.Character &&
            (beat.characterId === null || beat.characterId === undefined) &&
            typeof beat.speakerName === engineSettings.StringType &&
            beat.speakerName.trim().length > engineSettings.Zero
          ) {
            workingPreEncounterNpcs = TurnEngine.#seedFlashbackWalkOn(
              workingPreEncounterNpcs,
              beat.speakerName,
              preState.sceneNumber,
              targetTurnSeq,
            );
          }
        }
      }
      directorTurnInput = regenBeatEntries
        .map(({ beat, isAway }) => SpeakerLabel.line(beat, TurnRole.User, isAway))
        .join(engineSettings.LineSeparator);
    } else if (isStandaloneEmptyEncounter) {
      effectiveMode = TurnMode.Encounter;
      storedRawText = engineSettings.EmptyText;
      directorTurnInput = engineSettings.EmptyText;
    } else if (isStandaloneContinue) {
      effectiveMode = TurnMode.Normal;
      storedRawText = engineSettings.EmptyText;
      directorTurnInput = engineSettings.EmptyText;
    } else {
      const activeEncounterNpcs = profile.usesEncounterNpcs
        ? workingPreEncounterNpcs.filter((npc) => TurnEngine.#isNonDepartedNpc(npc))
        : engineSettings.EmptyEncounterNpcs;
      const readResult = PlayerMessageReader.read({
        text: rawText,
        player: playerChar,
        cast: nonArchivedChars,
        presentIds: preState.presentIds,
        remoteIds: preState.remoteIds,
        activeEncounterNpcs,
        mode,
      });
      if (
        playerExcludedFromFlashback &&
        readResult.beats.some((beat) => !beat.explicit && beat.kind === PlayerBeatKind.Player)
      ) {
        throw new RangeError(engineSettings.FlashbackPlayerAbsentBareInputError);
      }
      effectiveMode = readResult.mode;
      if (inFlashback) {
        const promotedBeats = [];
        for (const beat of readResult.beats) {
          if (
            beat.kind === PlayerBeatKind.Absent &&
            beat.explicit === true &&
            typeof beat.characterId === engineSettings.StringType &&
            nonArchivedById.has(beat.characterId)
          ) {
            if (!seenAutoJoinedCastIds.has(beat.characterId)) {
              seenAutoJoinedCastIds.add(beat.characterId);
              autoJoinedCastIds.push(beat.characterId);
            }
            promotedBeats.push(Object.freeze({ ...beat, kind: PlayerBeatKind.Character }));
          } else {
            if (
              beat.kind === PlayerBeatKind.Player &&
              beat.explicit === true &&
              typeof beat.characterId === engineSettings.StringType &&
              !preParticipantSet.has(beat.characterId) &&
              !seenAutoJoinedCastIds.has(beat.characterId)
            ) {
              seenAutoJoinedCastIds.add(beat.characterId);
              autoJoinedCastIds.push(beat.characterId);
            } else if (
              profile.usesEncounterNpcs &&
              beat.kind === PlayerBeatKind.WalkOn &&
              beat.explicit === true
            ) {
              workingPreEncounterNpcs = TurnEngine.#seedFlashbackWalkOn(
                workingPreEncounterNpcs,
                beat.speakerName,
                preState.sceneNumber,
                targetTurnSeq,
              );
            }
            promotedBeats.push(beat);
          }
        }
        parsedBeats = Object.freeze(promotedBeats);
      } else {
        parsedBeats = readResult.beats;
      }
      storedRawText = rawText;
      directorTurnInput = parsedBeats
        .map((beat) => SpeakerLabel.line(beat, TurnRole.User, beat.kind === PlayerBeatKind.Absent))
        .join(engineSettings.LineSeparator);
    }

    let writtenForBeats = engineSettings.EmptyBeats;
    if (regenBeatEntries !== null) {
      writtenForBeats = regenBeatEntries.filter(({ isAway }) => isAway).map(({ beat }) => beat);
    } else if (parsedBeats !== null) {
      writtenForBeats = parsedBeats.filter((beat) => beat.kind === PlayerBeatKind.Absent);
    }
    const writtenForCastIds = Object.freeze([...new Set(writtenForBeats.map((beat) => beat.characterId))]);

    const normalizedOocNudge = oocNudge !== null && oocNudge.trim().length > 0 ? oocNudge.trim() : null;
    const playerNote = normalizedOocNudge ?? engineSettings.EmptyText;
    const rawPlayerText = existingUserTurn !== null ? existingUserTurn.rawText : storedRawText;
    const parsedPlayerHeader = PlayerSceneHeader.parse(rawPlayerText);
    const suppressHeaderClock = inFlashback || inspectorEditedFields?.clock === true;
    const suppressHeaderLocation = inspectorEditedFields?.location === true;
    const suppressHeaderDayOfWeek = suppressHeaderClock || inspectorEditedFields?.dayOfWeek === true;
    const playerHeader = inFlashback
      ? (!suppressHeaderLocation && parsedPlayerHeader !== null && parsedPlayerHeader.location !== null ? parsedPlayerHeader : null)
      : (suppressHeaderClock ? null : parsedPlayerHeader);
    const directorPlayerHeader = inFlashback
      ? (
          !suppressHeaderLocation && parsedPlayerHeader !== null && parsedPlayerHeader.location !== null
            ? Object.freeze({ rawHeader: parsedPlayerHeader.location })
            : null
        )
      : playerHeader;
    let effectivePreState = autoJoinedCastIds.length > engineSettings.Zero
      ? Object.freeze({
          ...preState,
          presentIds: Object.freeze([
            ...preState.presentIds,
            ...autoJoinedCastIds.filter((castId) => !preState.presentIds.includes(castId)),
          ]),
        })
      : preState;
    let headerSceneChanged = false;
    if (parsedPlayerHeader !== null) {
      const preClock = Clock.of(
        preState.day,
        preState.timeLabel,
        preState.slotMinutes ?? engineSettings.Zero,
      );
      let headerClock = preClock;
      if (!suppressHeaderClock) {
        if (parsedPlayerHeader.hours !== null) {
          headerClock = Clock.fromWallClock({
            currentClock: preClock,
            hours: parsedPlayerHeader.hours,
            minutes: parsedPlayerHeader.minutes,
            explicitDay: parsedPlayerHeader.explicitDay,
          });
        } else {
          const headerTimeOfDay = TimeOfDay.fromText(parsedPlayerHeader.timeOfDay);
          const targetDay = parsedPlayerHeader.explicitDay !== null
            ? parsedPlayerHeader.explicitDay
            : preClock.day;
          const candidate = Clock.of(targetDay, TimeOfDay.label(headerTimeOfDay), engineSettings.Zero);
          if (parsedPlayerHeader.explicitDay === null && Clock.compare(candidate, preClock) < Clock.Settings.EqualComparison) {
            headerClock = Clock.of(
              preClock.day + engineSettings.One,
              TimeOfDay.label(headerTimeOfDay),
              engineSettings.Zero,
            );
          } else {
            headerClock = candidate;
          }
        }
      }

      const baseDayOfWeek = preState.dayOfWeek ?? null;
      let headerDayOfWeek = baseDayOfWeek;
      if (!suppressHeaderDayOfWeek) {
        if (parsedPlayerHeader.dayOfWeek !== null) {
          if (
            parsedPlayerHeader.explicitDay === null &&
            baseDayOfWeek !== null &&
            headerClock.day === preClock.day
          ) {
            const currentWeekdayIndex = Clock.Settings.Weekdays.findIndex(
              (weekday) => weekday.toLowerCase() === baseDayOfWeek.trim().toLowerCase(),
            );
            const targetWeekdayIndex = Clock.Settings.Weekdays.findIndex(
              (weekday) => weekday.toLowerCase() === parsedPlayerHeader.dayOfWeek.toLowerCase(),
            );
            if (
              currentWeekdayIndex >= engineSettings.Zero &&
              targetWeekdayIndex >= engineSettings.Zero &&
              targetWeekdayIndex !== currentWeekdayIndex
            ) {
              const weekdayDelta = (targetWeekdayIndex - currentWeekdayIndex + Clock.Settings.Weekdays.length) %
                Clock.Settings.Weekdays.length;
              headerClock = Clock.of(
                headerClock.day + weekdayDelta,
                Clock.timeLabel(headerClock),
                headerClock.slotMinutes,
              );
            }
          }
          headerDayOfWeek = parsedPlayerHeader.dayOfWeek;
        } else {
          headerDayOfWeek = Clock.advanceWeekday(baseDayOfWeek, headerClock.day - preClock.day);
        }
      }

      const headerLocationChanged =
        !suppressHeaderLocation &&
        parsedPlayerHeader.location !== null &&
        parsedPlayerHeader.location.trim().toLowerCase() !== preState.location.trim().toLowerCase();
      headerSceneChanged = headerLocationChanged;
      effectivePreState = Object.freeze({
        ...effectivePreState,
        sceneNumber: headerLocationChanged ? nextUniqueSceneNumber : effectivePreState.sceneNumber,
        day: headerClock.day,
        timeLabel: Clock.timeLabel(headerClock),
        slotMinutes: headerClock.slotMinutes,
        dayOfWeek: headerDayOfWeek,
        location: !suppressHeaderLocation && parsedPlayerHeader.location !== null
          ? parsedPlayerHeader.location
          : effectivePreState.location,
        busyLevel: headerLocationChanged ? null : (effectivePreState.busyLevel ?? null),
        setting: headerLocationChanged ? null : (effectivePreState.setting ?? null),
        placeType: headerLocationChanged ? null : (effectivePreState.placeType ?? null),
        dealtStreetLife: headerLocationChanged
          ? engineSettings.EmptyAmbienceStrokes
          : (effectivePreState.dealtStreetLife ?? engineSettings.EmptyAmbienceStrokes),
        ambienceDeck: headerLocationChanged
          ? engineSettings.EmptyAmbienceStrokes
          : (effectivePreState.ambienceDeck ?? engineSettings.EmptyAmbienceStrokes),
        lastTurnAmbience: headerLocationChanged
          ? engineSettings.EmptyAmbienceStrokes
          : (effectivePreState.lastTurnAmbience ?? engineSettings.EmptyAmbienceStrokes),
        facts: headerLocationChanged ? Object.freeze([]) : (effectivePreState.facts ?? Object.freeze([])),
        style: headerLocationChanged ? SceneStyle.None : (effectivePreState.style ?? SceneStyle.None),
        pinnedStyle: (headerLocationChanged && !inspectorEditedFields?.pinnedStyle)
          ? null
          : (effectivePreState.pinnedStyle ?? null),
        activeWalkOns: Object.freeze([]),
      });
    }

    const timelineTurns = inFlashback
      ? priorTurns.filter((turn) => turn.flashbackId === activeFlashback.id)
      : priorTurns.filter((turn) => TurnEngine.#isOutsideFlashback(turn));
    const lastTimelineTurn = timelineTurns.length > engineSettings.Zero
      ? timelineTurns[timelineTurns.length - engineSettings.One]
      : null;

    const runId = randomUUID();
    const action = existingUserTurn !== null || existingStandaloneTurn !== null
      ? ReplyLogAction.Regenerate
      : ReplyLogAction.Play;
    const turnLogContext = Object.freeze({
      runId,
      turnSeq: targetTurnSeq,
      action,
      campaignTitle: campaign.title ?? null,
    });
    const loggedPlayerInput = existingUserTurn !== null ? existingUserTurn.rawText : storedRawText;
    let loggedScene = null;
    let loggedDirector = null;
    let loggedTurnSeq = targetTurnSeq;
    let committedUserTurnId = null;
    let committedAssistantTurnId = null;
    const assistantBeats = [];
    let anyTruncated = false;
    const pedantSummary = { ...engineSettings.DefaultPedantSummary };
    const scribeSummary = { ...engineSettings.DefaultScribeSummary };
    const turnWarnings = [];
    let turnLogged = false;

    try {
    const directorModel = typeof settings.models.director === 'string'
      ? settings.models.director.trim()
      : engineSettings.EmptyText;
    const composerModel = typeof settings.models.composer === 'string'
      ? settings.models.composer.trim()
      : engineSettings.EmptyText;
    if (directorModel.length === 0) {
      throw new Error('Director model is not configured.');
    }
    if (composerModel.length === 0) {
      throw new Error('Narrator model is not configured.');
    }
    const slotNames = CampaignModelSettings.Settings.SlotNames;
    const proseFallback = TurnEngine.#resolveFallbackSlot(settings, slotNames.ProseFallback);
    const logicFallback = TurnEngine.#resolveFallbackSlot(settings, slotNames.LogicFallback);
    const refusalPolicy = RefusalPolicy.isValid(campaign.refusalPolicy)
      ? campaign.refusalPolicy
      : RefusalPolicy.Default;
    const contentCeiling = ContentCeiling.isValid(campaign.contentCeiling)
      ? campaign.contentCeiling
      : ContentCeiling.Default;

    const entriesByCharacterId = profile.usesCharacterBrains
      ? this.#store.loadCurrentCardEntries(
          campaign.id,
          nonArchivedChars
            .filter((character) => character.id !== campaign.playerCharacterId)
            .map((character) => character.id),
        )
      : new Map();
    const sceneWants = profile.usesCharacterBrains
      ? SceneWants.build({
          characters: allCharacters,
          preState: effectivePreState,
          entriesByCharacterId,
          playerCharacterId: campaign.playerCharacterId,
          contentCeiling,
        })
      : SceneWants.Settings.NoLines;
    const glossaryEntries = this.#store.listAllGlossaryEntries(campaign.id);
    const domainEncounterNpcs = typeof this.#store.listAllEncounterNpcs === engineSettings.FunctionType
      ? this.#store.listAllEncounterNpcs(campaign.id)
      : workingPreEncounterNpcs;
    const glossaryDomains = CampaignKnowledgeDomains.collect({
      glossaryEntries,
      characters: nonArchivedChars,
      encounterNpcs: domainEncounterNpcs,
      scribeState,
    });

    this.#throwIfAborted(signal);

    const encounterRoll = inFlashback
      ? (profile.usesSoloEncounterSlots ? engineSettings.InertSoloEncounterRoll : engineSettings.InertEncounterRoll)
      : profile.usesSoloEncounterSlots
        ? EncounterRoller.rollSoloEncounter({
            mode: effectiveMode,
            sceneType: effectivePreState.sceneType,
            publicOdds: campaign.encounterPublicOdds,
            privateOdds: campaign.encounterPrivateOdds,
            encounterConfig: campaign.encounterConfig,
            busyLevel: effectivePreState.busyLevel ?? null,
            setting: effectivePreState.setting ?? null,
            timeLabel: effectivePreState.timeLabel,
            random: this.#random,
          })
        : EncounterRoller.rollEncounter({
            mode: effectiveMode,
            sceneType: effectivePreState.sceneType,
            publicOdds: campaign.encounterPublicOdds,
            privateOdds: campaign.encounterPrivateOdds,
            absentCast: absentNonPlayerCast,
            encounterConfig: campaign.encounterConfig,
            busyLevel: effectivePreState.busyLevel ?? null,
            setting: effectivePreState.setting ?? null,
            timeLabel: effectivePreState.timeLabel,
            random: this.#random,
          });

    await this.#emitEvent(emit, engineSettings.Event.Phase, { phase: engineSettings.Phase.Directing });

    const openThreadTitles = profile.runsScribe && scribeState !== null && !inFlashback
      ? scribeState.threads
          .filter((thread) => thread.closed === null)
          .map((thread) => thread.text)
      : [];

    const priorSituation =
      lastTimelineTurn !== null &&
      lastTimelineTurn.directorPlan !== null &&
      typeof lastTimelineTurn.directorPlan === engineSettings.ObjectType &&
      typeof lastTimelineTurn.directorPlan.situation === engineSettings.StringType
        ? lastTimelineTurn.directorPlan.situation
        : engineSettings.EmptyText;

    const directorBudget = this.#createModelBudget(directorModel, settings.replyReserve);

    const directorRuleLines = RuleLines.core(campaign.rules, RuleStage.Director, { campaignType: profile.type });
    const overruleLines = PlayerOverrules.lines(scribeState);

    const collectedSpendIds = new Set();
    const initialMode = effectiveMode;
    let inSceneVisiblePlayerText = engineSettings.EmptyText;
    if (!isStandalone) {
      inSceneVisiblePlayerText = existingUserTurn === null
        ? parsedBeats
            .filter((beat) => beat.kind !== PlayerBeatKind.Absent)
            .map((beat) => PrivateThoughts.forBeat(beat, TurnRole.User))
            .join(engineSettings.LineSeparator)
        : regenBeatEntries
            .filter(({ isAway }) => !isAway)
            .map(({ beat }) => PrivateThoughts.forBeat(beat, TurnRole.User))
            .join(engineSettings.LineSeparator);
    }
    const directorFlashbackFrame = this.#buildFlashbackFrame(activeFlashback, effectivePreState.location);
    const suspendedEncounterNpcs = activeFlashback === null
      ? engineSettings.EmptyEncounterNpcs
      : activeFlashback.suspendedEncounterNpcs;
    const directorWorldStateSelection = this.#selectWorldStateForScene({
      campaignId: campaign.id,
      scribeState,
      scene: effectivePreState,
      characters: allCharacters,
      sceneParticipantIds: [...effectivePreState.presentIds, ...effectivePreState.remoteIds],
      presentSubjectIds: engineSettings.EmptyCastIds,
      remoteSubjectIds: engineSettings.EmptyCastIds,
      encounterNpcs: workingPreEncounterNpcs,
      suspendedEncounterNpcs,
      namedText: [directorTurnInput, playerNote]
        .filter((part) => part.trim().length > engineSettings.Zero)
        .join(engineSettings.LineSeparator),
      viewerRef: null,
      relationshipsPublicOnly: false,
      relationshipsInScopePeopleOnly: false,
      relationshipsPresentOnly: true,
      maxFacetsPerRelationship: WorldStateSlice.Settings.DefaultMaxFacetsPerRelationship,
    });
    const directorRelationshipsText = directorWorldStateSelection === null
      ? engineSettings.EmptyText
      : WorldStateSlice.formatForPrompt(directorWorldStateSelection, {
          includeIds: true,
          includeHiddenTag: true,
        }).relationsLines.join(engineSettings.LineSeparator);
    const ambienceCadence = AmbienceCadence.isValid(campaign.ambienceCadence)
      ? campaign.ambienceCadence
      : AmbienceCadence.Default;
    const streetLifePools = Array.isArray(campaign.streetLifePools)
      ? campaign.streetLifePools
      : engineSettings.EmptyAmbienceStrokes;
    effectivePreState = TurnEngine.#clearStalePreStateAmbience(
      effectivePreState,
      streetLifePools,
      ambienceCadence,
      inFlashback,
    );
    let turnDeal = null;
    let turnAmbienceStrokes = engineSettings.EmptyAmbienceStrokes;
    if (
      !inFlashback &&
      ambienceCadence !== AmbienceCadence.Off &&
      typeof effectivePreState.placeType === engineSettings.StringType &&
      effectivePreState.placeType.trim().length > engineSettings.Zero &&
      streetLifePools.length > engineSettings.Zero
    ) {
      const prePlacePool = StreetLifeDealer.matchPool(streetLifePools, effectivePreState.placeType);
      turnDeal = StreetLifeDealer.dealTurn({
        pool: prePlacePool,
        setting: effectivePreState.setting ?? null,
        busyLevel: effectivePreState.busyLevel ?? null,
        remainingDeck: Array.isArray(effectivePreState.ambienceDeck)
          ? effectivePreState.ambienceDeck
          : engineSettings.EmptyAmbienceStrokes,
        lastTurnStrokes: Array.isArray(effectivePreState.lastTurnAmbience)
          ? effectivePreState.lastTurnAmbience
          : engineSettings.EmptyAmbienceStrokes,
        count: this.#worldDefaults.turnDealCount,
        random: this.#random,
      });
      if (turnDeal.guardReason === StreetLifeDealer.GuardReason.Ok) {
        turnAmbienceStrokes = turnDeal.dealt;
      }
    }

    const baseDirectorOptions = {
      campaign,
      characters: allCharacters,
      preState: effectivePreState,
      recentTurns: timelineTurns,
      turnInput: directorTurnInput,
      addressedPlayerText: inSceneVisiblePlayerText,
      mode: initialMode,
      continueScene: isStandaloneContinue,
      includePlayer: effectiveIncludePlayer,
      playerHeader: directorPlayerHeader,
      oocNudge: normalizedOocNudge,
      encounterRoll,
      openThreadTitles,
      glossaryEntries,
      glossaryDomains,
      campaignHooks: inFlashback ? engineSettings.EmptyHooks : preHooks,
      wantLines: sceneWants.wantLines,
      preferenceLines: sceneWants.preferenceLines,
      ruleLines: directorRuleLines,
      overruleLines,
      relationshipsText: directorRelationshipsText,
      encounterNpcs: workingPreEncounterNpcs,
      encounterConfig: campaign.encounterConfig,
      priorSituation,
      flashbackFrame: directorFlashbackFrame,
      nextUniqueSceneNumber,
      streetLifePools,
      ambienceCadence,
      turnAmbienceStrokes,
      model: directorModel,
      client: this.#client,
      temperature: settings.sampling.director.temperature,
      minP: settings.sampling.director.minP,
      frequencyPenalty: settings.sampling.director.frequencyPenalty,
      presencePenalty: settings.sampling.director.presencePenalty,
      reasoning: settings.sampling.director.reasoning,
      refusalPolicy,
      fallbackModel: logicFallback.model,
      fallbackSampling: logicFallback.sampling,
      modelCatalog: this.#modelCatalog,
      store: this.#store,
      signal,
      budget: directorBudget,
      replyReserve: settings.replyReserve,
      soloHistoryMaxTurns: settings.soloDirectorHistoryTurns,
      writtenForCastIds,
    };

    const attemptZeroResult = await Director.planTurn({
      ...baseDirectorOptions,
      logContext: turnLogContext,
    });
    for (const spendId of attemptZeroResult.spendIds) {
      if (typeof spendId === engineSettings.StringType && spendId.length > engineSettings.Zero) {
        collectedSpendIds.add(spendId);
      }
    }
    this.#throwIfAborted(signal);

    const baseEvalOptions = {
      initialMode,
      campaign,
      profile,
      nonArchivedChars,
      playerChar,
      preState,
      effectivePreState,
      preEncounterNpcs: workingPreEncounterNpcs,
      preHooks,
      existingUserTurn,
      isStandalone,
      visiblePlayerText: inSceneVisiblePlayerText,
      parsedBeats,
      regenBeatEntries,
      playerHeader,
      headerSceneChanged,
      normalizedOocNudge,
      targetTurnSeq,
      inFlashback,
      nextUniqueSceneNumber,
      writtenForCastIds,
    };
    const attemptZero = this.#evaluateDirectorAttempt({
      ...baseEvalOptions,
      planResult: attemptZeroResult,
    });

    let adoptedAttempt = attemptZero;
    let needsFallbackAnchor = false;
    if (
      !attemptZero.plan.directorMissed &&
      (attemptZero.hasClockOrLocationRejection || attemptZero.hasRosterRejection) &&
      (signal === null || !signal.aborted)
    ) {
      const gateCorrectionParts = [];
      if (attemptZero.hasClockOrLocationRejection) {
        const rejectionSummary = attemptZero.gateResult.rejectedChanges
          .filter(
            (entry) =>
              entry.kind === SceneGate.Settings.RejectionKind.Clock ||
              entry.kind === SceneGate.Settings.RejectionKind.Location,
          )
          .map((entry) => `${entry.kind}${engineSettings.GateCorrectionReasonSeparator}${entry.reason}`)
          .join(engineSettings.GateCorrectionJoinSeparator);
        const preClock = Clock.of(
          effectivePreState.day,
          effectivePreState.timeLabel,
          effectivePreState.slotMinutes ?? engineSettings.Zero,
        );
        const hasStoryStepCapped = attemptZero.gateResult.rejectedChanges.some(
          (entry) =>
            entry.kind === SceneGate.Settings.RejectionKind.Clock &&
            entry.reason === SceneGate.Settings.RejectionReason.StoryStepCapped,
        );
        const targetClock =
          playerHeader === null && !attemptZero.isPairedUnrequestedRelocation && hasStoryStepCapped
            ? Clock.advance(preClock, engineSettings.One)
            : preClock;
        const targetTimeLabel = Clock.timeLabel(targetClock);
        const targetLocation =
          attemptZero.locationWasRejected || attemptZero.isPairedUnrequestedRelocation
            ? effectivePreState.location
            : attemptZero.gateResult.nextLocation;
        const keepSameScene =
          targetLocation.trim().toLowerCase() === effectivePreState.location.trim().toLowerCase() &&
          !headerSceneChanged;
        const sceneTagInstruction = keepSameScene
          ? engineSettings.GateCorrectionStayNoScene
          : engineSettings.GateCorrectionKeepLockedScene;
        const gateClockFragment = inFlashback
          ? `${engineSettings.GateCorrectionFlashbackPrefix}${flashbackEraLabel}${engineSettings.FlashbackAnchorSuffix}`
          : `${engineSettings.GateCorrectionClockPrefix}${targetClock.day}${engineSettings.CommaSpace}${targetTimeLabel}`;
        gateCorrectionParts.push(
          `${engineSettings.GateCorrectionPrefix}${rejectionSummary}${gateClockFragment}${engineSettings.GateCorrectionLocationPrefix}${targetLocation}${sceneTagInstruction}${engineSettings.GateCorrectionRewriteSuffix}`,
        );
      }
      if (attemptZero.hasRosterRejection) {
        const rosterCorrection = SceneRoster.formatGateCorrection({
          preRoster: attemptZero.preRoster,
          rosterRejections: attemptZero.rosterResult.rosterRejections,
        });
        if (rosterCorrection.length > engineSettings.Zero) {
          gateCorrectionParts.push(rosterCorrection);
        }
      }
      const gateCorrection = gateCorrectionParts.join(engineSettings.LineSeparator);

      try {
        const replanResult = await Director.planTurn({
          ...baseDirectorOptions,
          gateCorrection,
          logContext: ReplyLog.mergeContext(turnLogContext, ReplyLogAction.DirectorGateReplan, {
            overrideAction: true,
          }),
        });
        for (const spendId of replanResult.spendIds) {
          if (typeof spendId === engineSettings.StringType && spendId.length > engineSettings.Zero) {
            collectedSpendIds.add(spendId);
          }
        }
        this.#throwIfAborted(signal);
        if (replanResult.plan.directorMissed) {
          needsFallbackAnchor = attemptZero.hasClockOrLocationRejection;
        } else {
          const attemptOne = this.#evaluateDirectorAttempt({
            ...baseEvalOptions,
            planResult: replanResult,
          });
          adoptedAttempt = attemptOne;
          if (attemptOne.hasClockOrLocationRejection) {
            needsFallbackAnchor = true;
          }
        }
      } catch (replanError) {
        this.#rethrowIfAborted(replanError, signal);
        const replanErrorMessage = replanError instanceof Error ? replanError.message : String(replanError);
        const replanWarning = `${engineSettings.DirectorGateReplanWarnPrefix}${replanErrorMessage}`;
        turnWarnings.push(replanWarning);
        this.#serverLog?.warn(engineSettings.GateLogScope, {
          campaignId: campaign.id,
          turnSeq: targetTurnSeq,
          message: replanWarning,
        });
        needsFallbackAnchor = attemptZero.hasClockOrLocationRejection;
      }
    }

    const {
      planResult,
      plan,
      resolvedBeats,
      nextHooks,
      startedHooks,
      hookRejectedChanges,
      visiblePlayerText,
    } = adoptedAttempt;
    effectiveMode = adoptedAttempt.attemptMode;

    const clampPairedRelocation = needsFallbackAnchor && adoptedAttempt.isPairedUnrequestedRelocation;
    let finalRosterResult = adoptedAttempt.rosterResult;
    let nextParticipantSet = adoptedAttempt.nextParticipantSet;
    let finalNextOffscreenNotes = adoptedAttempt.nextOffscreenNotes;
    let gateResult = adoptedAttempt.gateResult;
    if (clampPairedRelocation) {
      if (!plan.directorMissed) {
        finalRosterResult = SceneRoster.applyPlan({
          preRoster: adoptedAttempt.preRoster,
          plan,
          sceneChanged: false,
          encounterAccepted: plan.encounterAccepted,
          playerText: visiblePlayerText,
          oocNudge: normalizedOocNudge,
          mode: initialMode,
          playerChar,
          userInputKind: plan.userInputKind,
          isSolo: !profile.usesCharacterBrains,
          addressedCastIds: adoptedAttempt.addressedCastIds,
          maxResponders: null,
          pacing: plan.pacing,
          sceneNumber: preState.sceneNumber,
          turnSeq: targetTurnSeq,
          writtenForCastIds,
          inFlashback,
        });
        nextParticipantSet = new Set([
          ...finalRosterResult.nextPresentIds,
          ...finalRosterResult.nextRemoteIds,
        ]);
        finalNextOffscreenNotes = Object.freeze(
          SceneRoster.resolveOffscreenNotes({
            preOffscreenNotes: effectivePreState.offscreenNotes,
            rawOffscreenOps: plan.rawOffscreenOps ?? engineSettings.EmptyOffscreenOps,
            nextPresentIds: finalRosterResult.nextPresentIds,
            nonArchivedChars,
          }),
        );
      }
      const clampedEncounterArrived =
        plan.encounterAccepted ||
        this.#hasCastArrival(finalRosterResult, campaign.playerCharacterId) ||
        finalRosterResult.arrivedEncounterNpcs.length > engineSettings.Zero ||
        startedHooks.length > engineSettings.Zero;
      const clampedGate = SceneGate.evaluate({
        preState,
        effectivePreState,
        playerText: visiblePlayerText,
        mode: effectiveMode,
        playerHeader,
        headerSceneChanged,
        encounterArrived: clampedEncounterArrived,
        autoAdvanceClock: adoptedAttempt.autoAdvanceClock,
        plan: {
          ...plan,
          sceneChanged: false,
          location: effectivePreState.location,
          placeType: effectivePreState.placeType ?? null,
          placeTypeExplicitNone: false,
          placeTypeInvalid: false,
        },
        inFlashback,
      });
      gateResult = Object.freeze({
        ...clampedGate,
        sceneChanged: false,
        nextLocation: effectivePreState.location,
        nextSetting: effectivePreState.setting ?? null,
        nextBusyLevel: effectivePreState.busyLevel ?? null,
      });
    }
    const effectiveSceneType = clampPairedRelocation
      ? effectivePreState.sceneType
      : planResult.nextState.sceneType;
    const nextSceneNumber = gateResult.sceneChanged
      ? nextUniqueSceneNumber
      : preState.sceneNumber;

    const nextEncounterNpcs = profile.usesEncounterNpcs ? finalRosterResult.nextEncounterNpcs : null;
    const arrivedEncounterNpcs = profile.usesEncounterNpcs
      ? finalRosterResult.arrivedEncounterNpcs
      : engineSettings.EmptyEncounterNpcs;
    const remoteConnectedEncounterNpcs = profile.usesEncounterNpcs
      ? finalRosterResult.remoteConnectedEncounterNpcs
      : engineSettings.EmptyEncounterNpcs;
    const leftEncounterNpcs = profile.usesEncounterNpcs
      ? finalRosterResult.leftEncounterNpcs
      : engineSettings.EmptyEncounterNpcs;

    const combinedGateRejections = adoptedAttempt === attemptZero
      ? gateResult.rejectedChanges
      : [...attemptZero.gateResult.rejectedChanges, ...gateResult.rejectedChanges];
    const combinedRosterRejections = adoptedAttempt === attemptZero
      ? finalRosterResult.rosterRejections
      : [...attemptZero.rosterResult.rosterRejections, ...finalRosterResult.rosterRejections];
    const allRejectedChanges = Object.freeze([
      ...combinedGateRejections,
      ...combinedRosterRejections,
      ...hookRejectedChanges,
    ]);
    if (allRejectedChanges.length > engineSettings.Zero) {
      this.#serverLog?.info(engineSettings.GateLogScope, {
        campaignId: campaign.id,
        turnSeq: targetTurnSeq,
        rejectedChanges: allRejectedChanges,
      });
    }
    const nextPresentSlugs = [];
    for (const characterId of finalRosterResult.nextPresentIds) {
      const matchedChar = nonArchivedById.get(characterId);
      if (matchedChar !== undefined && typeof matchedChar.slug === engineSettings.StringType) {
        nextPresentSlugs.push(matchedChar.slug);
      }
    }
    const nextRemoteSlugs = [];
    for (const characterId of finalRosterResult.nextRemoteIds) {
      const matchedChar = nonArchivedById.get(characterId);
      if (matchedChar !== undefined && typeof matchedChar.slug === engineSettings.StringType) {
        nextRemoteSlugs.push(matchedChar.slug);
      }
    }
    const mergedWalkOns = Object.freeze(finalRosterResult.mergedWalkOns.map((merge) => Object.freeze({
      handle: merge.handle,
      characterId: merge.characterId,
      witnessBeatIds: TurnEngine.mergedWitnessBeatIds({
        turns: timelineTurns,
        introducedTurnSeq: finalRosterResult.nextEncounterNpcs.find((npc) => npc.handle === merge.handle).introducedTurnSeq,
        characterId: merge.characterId,
      }),
    })));
    const locationChanged =
      gateResult.nextLocation.trim().toLowerCase() !== preState.location.trim().toLowerCase();
    const prePlaceType = effectivePreState.placeType ?? null;
    const placeWasOmitted = clampPairedRelocation || (
      plan.placeTypeExplicitNone !== true &&
      plan.placeTypeInvalid !== true
    );
    let candidatePlaceType = gateResult.nextPlaceType;
    if (
      !inFlashback &&
      ambienceCadence !== AmbienceCadence.Off &&
      candidatePlaceType === null &&
      placeWasOmitted &&
      streetLifePools.length > engineSettings.Zero
    ) {
      const inferredPool = StreetLifeDealer.inferPool({
        pools: streetLifePools,
        location: gateResult.nextLocation,
        setting: gateResult.nextSetting ?? null,
      });
      if (inferredPool !== null) {
        candidatePlaceType = inferredPool.label;
      }
    }
    const wakingFromEmpty =
      effectivePreState.busyLevel === BusyLevel.Empty &&
      gateResult.nextBusyLevel !== null &&
      gateResult.nextBusyLevel !== BusyLevel.Empty &&
      (!Array.isArray(effectivePreState.dealtStreetLife) || effectivePreState.dealtStreetLife.length === engineSettings.Zero) &&
      (!Array.isArray(effectivePreState.ambienceDeck) || effectivePreState.ambienceDeck.length === engineSettings.Zero);
    let nextPlaceType = null;
    let openingDealt = engineSettings.EmptyAmbienceStrokes;
    let effectiveTurnAmbience = engineSettings.EmptyAmbienceStrokes;
    let nextDeck = engineSettings.EmptyAmbienceStrokes;
    let nextLastTurn = engineSettings.EmptyAmbienceStrokes;
    let ambienceGuard = StreetLifeDealer.GuardReason.NoPool;

    if (inFlashback) {
      ambienceGuard = StreetLifeDealer.GuardReason.Flashback;
    } else if (ambienceCadence === AmbienceCadence.Off) {
      ambienceGuard = StreetLifeDealer.GuardReason.Disabled;
    } else if (candidatePlaceType === null) {
      ambienceGuard = StreetLifeDealer.GuardReason.NoPool;
    } else if (
      gateResult.sceneChanged ||
      locationChanged ||
      prePlaceType === null ||
      candidatePlaceType !== prePlaceType ||
      wakingFromEmpty
    ) {
      const openingPool = StreetLifeDealer.matchPool(streetLifePools, candidatePlaceType);
      const openingDeal = StreetLifeDealer.dealOpening({
        pool: openingPool,
        setting: gateResult.nextSetting ?? null,
        busyLevel: gateResult.nextBusyLevel ?? null,
        count: this.#worldDefaults.openingDealCount,
        random: this.#random,
      });
      ambienceGuard = openingDeal.guardReason;
      if (
        openingDeal.guardReason === StreetLifeDealer.GuardReason.SettingMismatch ||
        openingDeal.guardReason === StreetLifeDealer.GuardReason.NoPool
      ) {
        nextPlaceType = null;
      } else {
        nextPlaceType = candidatePlaceType;
        openingDealt = openingDeal.dealt;
        nextDeck = openingDeal.remainingDeck;
        nextLastTurn = openingDeal.dealt;
      }
    } else {
      const activePool = StreetLifeDealer.matchPool(streetLifePools, candidatePlaceType);
      const postGuard = StreetLifeDealer.evaluateGuard({
        pool: activePool,
        setting: gateResult.nextSetting ?? null,
        busyLevel: gateResult.nextBusyLevel ?? null,
      });
      if (
        postGuard === StreetLifeDealer.GuardReason.Ok &&
        turnDeal !== null &&
        turnDeal.guardReason === StreetLifeDealer.GuardReason.Ok
      ) {
        nextPlaceType = candidatePlaceType;
        effectiveTurnAmbience = turnDeal.dealt;
        nextDeck = turnDeal.remainingDeck;
        nextLastTurn = turnDeal.dealt;
        ambienceGuard = StreetLifeDealer.GuardReason.Ok;
      } else if (
        postGuard === StreetLifeDealer.GuardReason.SettingMismatch ||
        postGuard === StreetLifeDealer.GuardReason.NoPool
      ) {
        nextPlaceType = null;
        ambienceGuard = postGuard;
      } else {
        nextPlaceType = candidatePlaceType;
        nextDeck = Array.isArray(effectivePreState.ambienceDeck)
          ? effectivePreState.ambienceDeck
          : engineSettings.EmptyAmbienceStrokes;
        nextLastTurn = Array.isArray(effectivePreState.lastTurnAmbience)
          ? effectivePreState.lastTurnAmbience
          : engineSettings.EmptyAmbienceStrokes;
        ambienceGuard = postGuard !== StreetLifeDealer.GuardReason.Ok
          ? postGuard
          : (turnDeal !== null ? turnDeal.guardReason : StreetLifeDealer.GuardReason.NoPool);
      }
    }

    const nextDealtStreetLife = openingDealt.length > engineSettings.Zero
      ? openingDealt
      : (
          gateResult.sceneChanged || locationChanged || nextPlaceType === null
            ? engineSettings.EmptyAmbienceStrokes
            : (effectivePreState.dealtStreetLife ?? engineSettings.EmptyAmbienceStrokes)
        );

    const gatedPlanPayload = {
      ...plan,
      sceneChanged: gateResult.sceneChanged,
      location: gateResult.nextLocation,
      sceneType: effectiveSceneType,
      presentIds: finalRosterResult.nextPresentIds,
      presentSlugs: Object.freeze(nextPresentSlugs),
      remoteIds: finalRosterResult.nextRemoteIds,
      remoteSlugs: Object.freeze(nextRemoteSlugs),
      offscreenNotes: finalNextOffscreenNotes,
      responders: finalRosterResult.responders,
      walkOnDirections: finalRosterResult.walkOnDirections,
      describedCastIds: finalRosterResult.describedCastIds,
      writtenCastIds: finalRosterResult.writtenCastIds,
      mergedWalkOns,
      gateRejections: allRejectedChanges,
      placeType: nextPlaceType,
      dealtStreetLife: openingDealt,
      turnAmbience: effectiveTurnAmbience,
      ambienceGuard,
      ...(isStandaloneContinue ? { continueScene: true, includePlayer: effectiveIncludePlayer } : {}),
    };
    const gatedPlan = Object.freeze(gatedPlanPayload);

    let carriedPin = (gateResult.sceneChanged && !inspectorEditedFields?.pinnedStyle)
      ? null
      : (preState.pinnedStyle ?? null);
    let effectiveStyle = carriedPin !== null ? carriedPin : plan.style;
    if (!ContentCeiling.allowsExplicit(contentCeiling) && effectiveStyle === SceneStyle.Explicit) {
      effectiveStyle = SceneStyle.Emotional;
      carriedPin = null;
    } else if (
      contentCeiling === ContentCeiling.ExplicitNsfw &&
      carriedPin === null &&
      effectiveStyle === SceneStyle.None
    ) {
      effectiveStyle = SceneStyle.Explicit;
    }
    const clockLine = gateResult.clockLine;
    const nextState = Object.freeze({
      ...planResult.nextState,
      sceneNumber: nextSceneNumber,
      day: gateResult.nextClock.day,
      timeLabel: Clock.timeLabel(gateResult.nextClock),
      slotMinutes: gateResult.nextClock.slotMinutes,
      dayOfWeek: gateResult.nextDayOfWeek,
      location: gateResult.nextLocation,
      sceneType: effectiveSceneType,
      presentIds: finalRosterResult.nextPresentIds,
      remoteIds: finalRosterResult.nextRemoteIds,
      offscreenNotes: finalNextOffscreenNotes,
      busyLevel: gateResult.nextBusyLevel,
      setting: gateResult.nextSetting,
      placeType: nextPlaceType,
      dealtStreetLife: nextDealtStreetLife,
      ambienceDeck: nextDeck,
      lastTurnAmbience: nextLastTurn,
      facts: gateResult.nextFacts,
      style: effectiveStyle,
      pinnedStyle: carriedPin,
      flashback: activeFlashback,
    });
    const flashbackFrame = this.#buildFlashbackFrame(activeFlashback, nextState.location);

    loggedScene = {
      number: nextState.sceneNumber,
      changed: gateResult.sceneChanged,
      type: nextState.sceneType,
      location: nextState.location,
      day: nextState.day,
      timeLabel: nextState.timeLabel,
      style: nextState.style,
      placeType: nextState.placeType,
      ambienceGuard,
      dealtStreetLife: openingDealt.length > engineSettings.Zero
        ? openingDealt
        : effectiveTurnAmbience,
    };
    loggedDirector = {
      missed: plan.directorMissed,
      intent: plan.narratorDirective ?? engineSettings.EmptyText,
      situation: plan.situation ?? engineSettings.EmptyText,
      responders: finalRosterResult.responders.map((responder) => responder.name ?? responder.slug),
    };

    await this.#emitEvent(emit, engineSettings.Event.Phase, {
      phase: engineSettings.Phase.DirectorDone,
      sceneState: nextState,
      plan: gatedPlan,
    });

    if (profile.usesCharacterBrains) {
      for (const responderEntry of finalRosterResult.responders) {
        const responderChar = nonArchivedById.get(responderEntry.characterId);
        if (responderChar === undefined) {
          throw new Error(`Responder character not found: ${responderEntry.characterId}`);
        }
        this.#resolveCharacterModel(responderChar, settings);
      }
    }

    const autoJoinedCastSet = new Set(autoJoinedCastIds);
    const writtenCastIdSet = new Set(finalRosterResult.writtenCastIds);
    const thereAllAlongSet = new Set([...finalRosterResult.describedCastIds, ...writtenCastIdSet]);

    let userHasPlayerBeat = false;
    if (!isStandalone) {
      userHasPlayerBeat = existingUserTurn === null
        ? resolvedBeats.some((beat) => beat.speakerType === SpeakerType.Player)
        : existingUserTurn.beats.some((beat) => beat.speakerType === SpeakerType.Player);
    }

    let sceneUserWitnessIds;
    if (gateResult.sceneChanged) {
      sceneUserWitnessIds = [...nextParticipantSet];
    } else {
      const userWitnessSet = new Set([
        ...preParticipantSet,
        ...autoJoinedCastIds,
        ...thereAllAlongSet,
      ]);
      if (userHasPlayerBeat && playerChar !== null && nextParticipantSet.has(playerChar.id)) {
        userWitnessSet.add(playerChar.id);
      }
      sceneUserWitnessIds = [...userWitnessSet];
    }

    let storedUserBeats = null;
    let regenBeatUpdates = null;
    let userTurnWitnessIds = [];
    let userSceneOrWitnessesChanged = false;
    let inSceneUserTurnLines = [];
    if (!isStandalone) {
      if (existingUserTurn === null) {
        storedUserBeats = resolvedBeats.map((beat) => ({
          speakerType: beat.speakerType,
          characterId: beat.characterId,
          speakerName: beat.speakerName,
          text: beat.text,
          mindPacket: null,
          ...TurnEngine.#playerLineAudience({
            isAway: beat.kind === PlayerBeatKind.Absent,
            characterId: beat.characterId,
            writtenCastIdSet,
            sceneUserWitnessIds,
          }),
        }));
        userTurnWitnessIds = this.#unionBeatWitnessIds({ beats: storedUserBeats });
        inSceneUserTurnLines = resolvedBeats
          .filter(
            (beat, beatIndex) => beat.kind !== PlayerBeatKind.Absent || storedUserBeats[beatIndex].sceneLine,
          )
          .map((beat) => SpeakerLabel.line(beat, TurnRole.User, false));
      } else {
        regenBeatUpdates = regenBeatEntries.map(({ beat, isAway }) => ({
          beatId: beat.id,
          ...TurnEngine.#playerLineAudience({
            isAway,
            characterId: beat.characterId,
            writtenCastIdSet,
            sceneUserWitnessIds,
          }),
        }));
        userTurnWitnessIds = this.#unionBeatWitnessIds({ beats: regenBeatUpdates });
        const priorSceneAfter = existingUserTurn.sceneStateAfter;
        const sceneAfterChanged =
          priorSceneAfter === null ||
          priorSceneAfter === undefined ||
          priorSceneAfter.location !== nextState.location ||
          priorSceneAfter.day !== nextState.day ||
          priorSceneAfter.timeLabel !== nextState.timeLabel ||
          priorSceneAfter.sceneType !== nextState.sceneType ||
          !TurnEngine.#sameStringSet(priorSceneAfter.presentIds, nextState.presentIds) ||
          !TurnEngine.#sameStringSet(priorSceneAfter.remoteIds, nextState.remoteIds);
        userSceneOrWitnessesChanged =
          existingUserTurn.sceneNumber !== nextState.sceneNumber ||
          !TurnEngine.#sameStringSet(existingUserTurn.witnessIds, userTurnWitnessIds) ||
          regenBeatEntries.some(
            ({ beat }, beatIndex) => beat.sceneLine !== regenBeatUpdates[beatIndex].sceneLine ||
              !TurnEngine.#sameStringSet(beat.witnessIds, regenBeatUpdates[beatIndex].witnessIds),
          ) ||
          sceneAfterChanged;
        inSceneUserTurnLines = regenBeatEntries
          .filter(({ isAway }, beatIndex) => !isAway || regenBeatUpdates[beatIndex].sceneLine)
          .map(({ beat }) => SpeakerLabel.line(beat, TurnRole.User, false));
      }
    }

    const arrivingNonPlayerSet = this.#computeArrivingNonPlayerSet({
      preParticipantSet,
      nextParticipantSet,
      sceneChanged: gateResult.sceneChanged,
      autoJoinedCastSet,
      thereAllAlongSet,
      excludePlayerId: userHasPlayerBeat && playerChar !== null ? playerChar.id : null,
    });

    const witnessedTurns = TurnEngine.#changeBeatWitnesses(timelineTurns, mergedWalkOns, true);
    const sceneContext = this.#buildSceneContextBundle({
      campaign,
      profile,
      nextState,
      effectiveStyle,
      scribeState,
      nonArchivedById,
      timelineTurns: witnessedTurns,
      inFlashback,
      flashbackEraLabel,
      situation: plan.situation,
      playerHeader,
      needsFallbackAnchor,
    });
    const {
      styleText,
      sceneStyleProfile,
      narratorRuleLines,
      characterRuleLines,
      narratorStyleRuleLines,
      characterStyleRuleLines,
      overruleLines: sceneOverruleLines,
      presentSubjectIds,
      remoteSubjectIds,
      hasSceneFacts,
      sceneAnchor,
      sliceScene,
      turnsById,
      currentSceneTurns,
      firstCurrentSceneSeq,
      witnessIdsList,
    } = sceneContext;

    const failureReasons = [];
    let lastRefusalError = null;
    let lastDegenerateError = null;
    const earlierBoxes = [];
    let nextStreamBeatIndex = 0;

    const hasWalkOnDirections = finalRosterResult.walkOnDirections.length > engineSettings.Zero;
    const shouldRunNarrator =
      profile.alwaysRunNarrator ||
      plan.narratorDirective.length > 0 ||
      arrivingNonPlayerSet.size > 0 ||
      arrivedEncounterNpcs.length > engineSettings.Zero ||
      remoteConnectedEncounterNpcs.length > engineSettings.Zero ||
      leftEncounterNpcs.length > engineSettings.Zero ||
      hasWalkOnDirections ||
      plan.pacing === Director.Settings.Pacing.NarratorOnly ||
      finalRosterResult.responders.length === engineSettings.Zero ||
      (isStandaloneContinue && effectiveIncludePlayer);

    if (shouldRunNarrator) {
      this.#throwIfAborted(signal);
      await this.#emitEvent(emit, engineSettings.Event.Phase, { phase: engineSettings.Phase.Narrating });

      const {
        direction: narratorDirection,
        size: narratorSize,
        named: intentNamed,
      } = this.#buildNarratorDirection({
        narratorSize: plan.narratorSize,
        sceneChanged: gateResult.sceneChanged,
        profile,
        mode: effectiveMode,
        narratorDirective: plan.narratorDirective,
        arrivingNonPlayerSet,
        nonArchivedById,
        encounterAccepted: plan.encounterAccepted,
        encounterBrief: plan.encounterBrief,
        arrivedEncounterNpcs,
        remoteConnectedEncounterNpcs,
        leftEncounterNpcs,
        walkOnDirections: finalRosterResult.walkOnDirections,
        nextEncounterNpcs,
        nextState,
        normalizedOocNudge,
        openingAmbienceStrokes: openingDealt,
      });
      const userTurnText = inSceneUserTurnLines.join(engineSettings.LineSeparator);
      const playerVoiceText = this.#buildPlayerVoiceText(
        playerChar,
        isStandaloneContinue && effectiveIncludePlayer,
      );
      const { ensembleCastNames, primaryNarratorPayload, buildNarratorPayload } = this.#prepareNarratorRunnerContext({
        campaign,
        profile,
        playerChar,
        playerName,
        nonArchivedById,
        allCharacters,
        nextState,
        scribeState,
        timelineTurns: witnessedTurns,
        currentSceneTurns,
        inSceneUserTurnLines,
        userTurnText,
        playerNote,
        normalizedOocNudge,
        nextEncounterNpcs,
        suspendedEncounterNpcs,
        glossaryEntries,
        startedHooks,
        situation: plan.situation,
        narratorDirective: plan.narratorDirective,
        encounterBrief: plan.encounterBrief,
        narratorDirection,
        narratorSize,
        intentNamed,
        playerVoiceText,
        effectiveStyle,
        styleText,
        sceneStyleProfile,
        sceneAnchor,
        clockLine,
        forcedRelation: campaign.encounterConfig.forcedRelation,
        hasSceneFacts,
        isStandaloneContinue,
        effectiveIncludePlayer,
        flashbackFrame,
        flashbackEraLabel,
        inFlashback,
        narratorRuleLines,
        narratorStyleRuleLines,
        overruleLines: sceneOverruleLines,
        presentSubjectIds,
        remoteSubjectIds,
        sliceScene,
        ensembleHasCastResponders: finalRosterResult.responders.length > engineSettings.Zero,
        responderCharacterIds: finalRosterResult.responders.map((entry) => entry.characterId),
        composerModel,
        replyReserve: settings.replyReserve,
      });

      const narratorStreamIndex = nextStreamBeatIndex;
      const narratorStreamState = {
        emittedDelta: false,
        hasUnresetOutput: false,
        lastAttemptBeatSplitter: null,
      };
      let narratorResult = null;
      let winningBeatSplitter = null;
      try {
        const narratorOutcome = await this.#runNarratorProse({
          campaignId: campaign.id,
          settings,
          refusalPolicy,
          proseFallback,
          composerModel,
          profile,
          ensembleCastNames,
          primaryNarratorPayload,
          buildNarratorPayload,
          narratorStreamIndex,
          turnLogContext,
          turnWarnings,
          collectedSpendIds,
          emit,
          signal,
          streamState: narratorStreamState,
        });
        narratorResult = narratorOutcome.narratorResult;
        winningBeatSplitter = narratorOutcome.winningBeatSplitter;
      } catch (narratorError) {
        this.#rethrowIfAborted(narratorError, signal);
        if (ContentRefusalError.is(narratorError) || DegenerateOutputError.is(narratorError)) {
          if (ContentRefusalError.is(narratorError)) {
            lastRefusalError = narratorError;
          } else {
            lastDegenerateError = narratorError;
          }
        } else if (narratorStreamState.lastAttemptBeatSplitter !== null) {
          if (narratorStreamState.emittedDelta) {
            nextStreamBeatIndex = Math.max(
              nextStreamBeatIndex,
              narratorStreamState.lastAttemptBeatSplitter.finish().nextBeatIndex,
            );
          }
        } else if (narratorStreamState.emittedDelta) {
          nextStreamBeatIndex += engineSettings.One;
        }
        const errorMessage = narratorError instanceof Error ? narratorError.message : String(narratorError);
        const narratorWarning = `${engineSettings.NarratorFailedPrefix}${errorMessage}`;
        failureReasons.push(narratorWarning);
        turnWarnings.push(narratorWarning);
        await this.#emitEvent(emit, engineSettings.Event.Warning, {
          stage: SpendStage.Composer,
          message: narratorWarning,
        });
      }

      if (narratorResult !== null) {
        if (winningBeatSplitter !== null) {
          const splitFinish = winningBeatSplitter.finish();
          if (emit !== null) {
            for (const packet of splitFinish.deltas) {
              await this.#emitBeatDelta(emit, packet);
            }
          }
          const finalizedBeats = narratorResult.narration.trim().length > 0
            ? NarratorBeatSplitter.parse(narratorResult.narration, {
                baseBeatIndex: nextStreamBeatIndex,
                blockedSpeakers: ensembleCastNames,
              })
            : [];
          if (finalizedBeats.length === 0) {
            nextStreamBeatIndex = Math.max(nextStreamBeatIndex, splitFinish.nextBeatIndex);
            failureReasons.push(engineSettings.NarratorEmptyText);
            turnWarnings.push(engineSettings.NarratorEmptyText);
            await this.#emitEvent(emit, engineSettings.Event.Warning, {
              stage: SpendStage.Composer,
              message: engineSettings.NarratorEmptyText,
            });
          } else {
            nextStreamBeatIndex = Math.max(
              splitFinish.nextBeatIndex,
              finalizedBeats[finalizedBeats.length - NarratorBeatSplitter.Settings.IndexStep].beatIndex +
                NarratorBeatSplitter.Settings.IndexStep,
            );
            if (narratorResult.truncated) {
              anyTruncated = true;
            }
            for (const splitBeat of finalizedBeats) {
              const persistedBeat = {
                speakerType: splitBeat.speakerType,
                characterId: null,
                speakerName: splitBeat.speakerName,
                text: splitBeat.text,
                witnessIds: witnessIdsList,
                mindPacket: null,
              };
              assistantBeats.push(persistedBeat);
              earlierBoxes.push(SpeakerLabel.line(persistedBeat, TurnRole.Assistant, false));
            }
          }
        } else if (narratorResult.narration.length === 0) {
          if (narratorStreamState.emittedDelta) {
            nextStreamBeatIndex += 1;
          }
          failureReasons.push(engineSettings.NarratorEmptyText);
          turnWarnings.push(engineSettings.NarratorEmptyText);
          await this.#emitEvent(emit, engineSettings.Event.Warning, {
            stage: SpendStage.Composer,
            message: engineSettings.NarratorEmptyText,
          });
        } else {
          nextStreamBeatIndex += 1;
          if (narratorResult.truncated) {
            anyTruncated = true;
          }
          const narratorSpeakerName = SpeakerType.label(SpeakerType.Narrator);
          const narratorBeat = {
            speakerType: SpeakerType.Narrator,
            characterId: null,
            speakerName: narratorSpeakerName,
            text: narratorResult.narration,
            witnessIds: witnessIdsList,
            mindPacket: null,
          };
          assistantBeats.push(narratorBeat);
          earlierBoxes.push(SpeakerLabel.line(narratorBeat, TurnRole.Assistant, false));
        }
      }
    }

    const queue = profile.usesCharacterBrains ? finalRosterResult.responders.map((entry) => ({ ...entry })) : [];
    const queuedIds = new Set(queue.map((entry) => entry.characterId));
    const replyCounts = new Map();
    const initialPlannedCount = Math.max(engineSettings.One, finalRosterResult.responders.length);
    const effectiveResponderCap = finalRosterResult.effectiveResponderCap;
    let completedCastReplies = engineSettings.Zero;

    while (queue.length > 0) {
      const entry = queue.shift();
      queuedIds.delete(entry.characterId);
      const speakerCount = Math.max(
        initialPlannedCount,
        completedCastReplies + queue.length + engineSettings.One,
      );

      const character = nonArchivedById.get(entry.characterId);
      if (character === undefined) {
        throw new Error(`Responder character not found: ${entry.characterId}`);
      }
      const brainModel = this.#resolveCharacterModel(character, settings);

      this.#throwIfAborted(signal);
      await this.#emitEvent(emit, engineSettings.Event.Phase, {
        phase: engineSettings.Phase.Replying,
        name: character.name,
        slug: character.slug,
      });

      const brainDirection = TurnEngine.#normalizeBrainDirection(entry);
      const brainStreamIndex = nextStreamBeatIndex;
      const brainStreamState = { emittedDelta: false, hasUnresetOutput: false };
      let brainResult = null;
      try {
        const brainOutcome = await this.#runCharacterBrainProse({
          campaign,
          settings,
          refusalPolicy,
          proseFallback,
          character,
          brainModel,
          brainDirection,
          speakerCount,
          earlierBoxes,
          inSceneUserTurnLines,
          arrivingNonPlayerSet,
          timelineTurns: witnessedTurns,
          currentSceneTurns,
          firstCurrentSceneSeq,
          entriesByCharacterId,
          playerName,
          scribeState,
          nextEncounterNpcs,
          suspendedEncounterNpcs,
          allCharacters,
          sceneParticipantIds: [...nextState.presentIds, ...nextState.remoteIds],
          glossaryEntries,
          sliceScene,
          sceneNumber: nextState.sceneNumber,
          presentSubjectIds,
          remoteSubjectIds,
          turnsById,
          effectiveStyle,
          styleText,
          sceneStyleProfile,
          sceneAnchor,
          clockLine,
          hasSceneFacts,
          isStandaloneContinue,
          effectiveIncludePlayer,
          flashbackFrame,
          characterRuleLines,
          characterStyleRuleLines,
          overruleLines: sceneOverruleLines,
          playerNote,
          brainStreamIndex,
          turnLogContext,
          turnWarnings,
          collectedSpendIds,
          emit,
          signal,
          streamState: brainStreamState,
        });
        brainResult = brainOutcome.brainResult;
      } catch (brainError) {
        this.#rethrowIfAborted(brainError, signal);
        if (ContentRefusalError.is(brainError) || DegenerateOutputError.is(brainError)) {
          if (ContentRefusalError.is(brainError)) {
            lastRefusalError = brainError;
          } else {
            lastDegenerateError = brainError;
          }
        } else if (brainStreamState.emittedDelta) {
          nextStreamBeatIndex += engineSettings.One;
        }
        const errorMessage = brainError instanceof Error ? brainError.message : String(brainError);
        const failedWarning = `${character.name}${engineSettings.FailedInfix}${errorMessage}`;
        failureReasons.push(failedWarning);
        turnWarnings.push(failedWarning);
        await this.#emitEvent(emit, engineSettings.Event.Warning, {
          stage: SpendStage.Mind,
          message: failedWarning,
        });
        continue;
      }

      if (brainResult.reply.length === 0) {
        if (brainStreamState.emittedDelta) {
          nextStreamBeatIndex += 1;
        }
        const emptyWarning = `${character.name}${engineSettings.EmptyReplySuffix}`;
        failureReasons.push(emptyWarning);
        turnWarnings.push(emptyWarning);
        await this.#emitEvent(emit, engineSettings.Event.Warning, {
          stage: SpendStage.Mind,
          message: emptyWarning,
        });
        continue;
      }

      nextStreamBeatIndex += 1;
      if (brainResult.truncated) {
        anyTruncated = true;
      }

      const previousReplyCount = replyCounts.get(character.id);
      replyCounts.set(character.id, (previousReplyCount === undefined ? 0 : previousReplyCount) + 1);
      completedCastReplies += engineSettings.One;

      const characterBeat = {
        speakerType: SpeakerType.Character,
        characterId: character.id,
        speakerName: character.name,
        text: brainResult.reply,
        witnessIds: witnessIdsList,
        mindPacket: {
          thoughts: brainResult.thoughts,
          next: brainResult.next,
          direction: brainDirection,
        },
      };
      assistantBeats.push(characterBeat);
      earlierBoxes.push(SpeakerLabel.line(characterBeat, TurnRole.Assistant, false));

      if (brainResult.next !== null) {
        const rawNext = brainResult.next.trim();
        const lowerNext = rawNext.toLowerCase();
        const normalizedNext = ScribeText.normaliseName(rawNext);
        let handoffTarget = null;
        const slugMatch = nonArchivedChars.find((candidate) => candidate.slug.toLowerCase() === lowerNext);
        if (slugMatch !== undefined) {
          handoffTarget = slugMatch;
        }
        if (handoffTarget === null && normalizedNext.length > 0) {
          const nameMatches = nonArchivedChars.filter((candidate) => {
            return ScribeText.normaliseName(candidate.name) === normalizedNext;
          });
          if (nameMatches.length === 1) {
            handoffTarget = nameMatches[0];
          } else if (nameMatches.length > 1) {
            const presentNameMatches = nameMatches.filter((candidate) => nextParticipantSet.has(candidate.id));
            if (presentNameMatches.length === 1) {
              handoffTarget = presentNameMatches[0];
            }
          }
        }
        if (handoffTarget === null && normalizedNext.length > 0) {
          const aliasMatches = nonArchivedChars.filter((candidate) => {
            return Array.isArray(candidate.aliases) && candidate.aliases.some((alias) => {
              return ScribeText.normaliseName(alias) === normalizedNext;
            });
          });
          if (aliasMatches.length === 1) {
            handoffTarget = aliasMatches[0];
          } else if (aliasMatches.length > 1) {
            const presentAliasMatches = aliasMatches.filter((candidate) => nextParticipantSet.has(candidate.id));
            if (presentAliasMatches.length === 1) {
              handoffTarget = presentAliasMatches[0];
            }
          }
        }

        if (handoffTarget !== null) {
          const targetReplyCount = replyCounts.get(handoffTarget.id);
          const countForTarget = targetReplyCount === undefined ? 0 : targetReplyCount;
          const underResponderCap =
            effectiveResponderCap === null ||
            (completedCastReplies + queue.length) < effectiveResponderCap;
          if (
            underResponderCap &&
            nextParticipantSet.has(handoffTarget.id) &&
            handoffTarget.id !== campaign.playerCharacterId &&
            handoffTarget.isPlayer !== true &&
            handoffTarget.id !== character.id &&
            !queuedIds.has(handoffTarget.id) &&
            countForTarget < settings.maxRepliesPerCharacter
          ) {
            queue.push({
              characterId: handoffTarget.id,
              slug: handoffTarget.slug,
              name: handoffTarget.name,
              beatGoal: engineSettings.EmptyText,
              size: TurnSize.Default,
              reacting: character.slug,
              refs: engineSettings.EmptyDirectionRefs,
              focus: engineSettings.EmptyText,
            });
            queuedIds.add(handoffTarget.id);
          }
        }
      }
    }

    this.#throwIfAborted(signal);
    if (assistantBeats.length === 0) {
      if (lastRefusalError !== null) {
        throw lastRefusalError;
      }
      if (lastDegenerateError !== null) {
        throw lastDegenerateError;
      }
      throw new Error(
        failureReasons.length > 0
          ? `${engineSettings.ZeroBoxesMessage}${engineSettings.ZeroBoxesSeparator}${failureReasons.join(engineSettings.ReasonSeparator)}`
          : engineSettings.ZeroBoxesMessage,
      );
    }

    const assistantRawText = assistantBeats
      .map((beat) => SpeakerLabel.line(beat, TurnRole.Assistant, false))
      .join(engineSettings.ParagraphSeparator);

    const turnFlashbackId = inFlashback ? activeFlashback.id : null;
    const turnFlashbackMode = inFlashback ? activeFlashback.mode : null;
    const assistantPayload = {
      mode: effectiveMode,
      rawText: assistantRawText,
      sceneNumber: nextState.sceneNumber,
      witnessIds: witnessIdsList,
      directorPlan: gatedPlan,
      truncated: anyTruncated,
      flashbackId: turnFlashbackId,
      flashbackMode: turnFlashbackMode,
      ...(isStandalone ? { oocNudge: normalizedOocNudge } : {}),
    };

    const committed = this.#store.runTransaction(() => {
      if (beforeCommit !== null) {
        beforeCommit({
          userSceneOrWitnessesChanged,
          updatedUserTurnWitnessIds: userTurnWitnessIds,
        });
      }
      if (existingStandaloneTurn !== null) {
        return this.#store.replaceStandaloneAssistantTurn({
          campaignId: campaign.id,
          previousAssistantTurnId: existingStandaloneTurn.id,
          assistantTurn: assistantPayload,
          assistantBeats,
          nextSceneState: nextState,
          spendIds: [...collectedSpendIds],
          sceneStateBefore: preState,
          hooksBefore: preHooks,
          nextHooks,
          ...(profile.usesEncounterNpcs
            ? { encounterNpcsBefore: preEncounterNpcs, nextEncounterNpcs }
            : {}),
        });
      }
      if (isStandalone) {
        return this.#store.commitStandaloneAssistantTurn({
          campaignId: campaign.id,
          assistantTurn: assistantPayload,
          assistantBeats,
          nextSceneState: nextState,
          spendIds: [...collectedSpendIds],
          sceneStateBefore: preState,
          hooksBefore: preHooks,
          nextHooks,
          ...(profile.usesEncounterNpcs
            ? { encounterNpcsBefore: preEncounterNpcs, nextEncounterNpcs }
            : {}),
        });
      }
      if (existingUserTurn !== null) {
        const assistantTurn = this.#store.commitAssistantTurn({
          campaignId: campaign.id,
          userTurnId: existingUserTurn.id,
          assistantTurn: assistantPayload,
          assistantBeats,
          nextSceneState: nextState,
          spendIds: [...collectedSpendIds],
          sceneStateBefore: preState,
          hooksBefore: preHooks,
          nextHooks,
          userTurnUpdate: {
            sceneNumber: nextState.sceneNumber,
            witnessIds: userTurnWitnessIds,
            beatUpdates: regenBeatUpdates,
          },
          ...(profile.usesEncounterNpcs ? { nextEncounterNpcs } : {}),
        });
        return { userTurn: this.#store.getTurn(campaign.id, existingUserTurn.id), assistantTurn };
      }
      return this.#store.commitTurnPair({
        campaignId: campaign.id,
        userTurn: {
          mode: effectiveMode,
          rawText: storedRawText,
          oocNudge: normalizedOocNudge,
          sceneNumber: nextState.sceneNumber,
          witnessIds: userTurnWitnessIds,
          flashbackId: turnFlashbackId,
          flashbackMode: turnFlashbackMode,
        },
        userBeat: storedUserBeats[0],
        userExtraBeats: storedUserBeats.slice(1),
        assistantTurn: assistantPayload,
        assistantBeats,
        nextSceneState: nextState,
        spendIds: [...collectedSpendIds],
        hooksBefore: preHooks,
        nextHooks,
        ...(profile.usesEncounterNpcs
          ? { encounterNpcsBefore: preEncounterNpcs, nextEncounterNpcs }
          : {}),
      });
    });

    committedUserTurnId = committed.userTurn === null ? null : committed.userTurn.id;
    committedAssistantTurnId = committed.assistantTurn.id;
    loggedTurnSeq = committed.assistantTurn.seq;

    await this.#emitEvent(emit, engineSettings.Event.Committed, {
      userTurn: committed.userTurn,
      assistantTurn: committed.assistantTurn,
      sceneState: nextState,
      hooks: nextHooks,
      ...(profile.usesEncounterNpcs ? { encounterNpcs: nextEncounterNpcs } : {}),
    });

    const { bookkeepingPending } = this.#schedulePostTurnBookkeeping({
      campaign,
      profile,
      settings,
      allCharacters,
      priorTurns,
      userTurn: committed.userTurn,
      assistantTurn: committed.assistantTurn,
      preState,
      nextState,
      inFlashback,
      sceneChanged: gateResult.sceneChanged,
      scribeState,
      turnLogContext,
      loggedPlayerInput,
      normalizedOocNudge,
      loggedScene,
      loggedDirector,
      pedantSummary,
      scribeSummary,
      turnWarnings,
      signal,
    });
    turnLogged = true;

    return Object.freeze({
      userTurn: committed.userTurn,
      assistantTurn: committed.assistantTurn,
      sceneState: nextState,
      plan: gatedPlan,
      truncated: anyTruncated,
      bookkeepingPending,
      hooks: nextHooks,
      ...(profile.usesEncounterNpcs ? { encounterNpcs: nextEncounterNpcs } : {}),
    });
    } catch (turnError) {
      if (!turnLogged) {
        turnLogged = true;
        const failureStatus = AbortError.is(turnError) || signal?.aborted === true
          ? ReplyLogTurnStatus.Aborted
          : ReplyLogTurnStatus.Failed;
        this.#logTurnSummary({
          campaignId: campaign.id,
          campaignTitle: campaign.title ?? null,
          runId,
          turnSeq: loggedTurnSeq,
          userTurnId: committedUserTurnId,
          assistantTurnId: committedAssistantTurnId,
          action,
          status: failureStatus,
          mode: effectiveMode,
          playerInput: loggedPlayerInput,
          oocNudge: normalizedOocNudge,
          scene: loggedScene,
          director: loggedDirector,
          beats: this.#mapBeatsForLog(assistantBeats),
          truncated: anyTruncated,
          pedant: pedantSummary,
          scribe: scribeSummary,
          warnings: turnWarnings,
          errorMessage: turnError instanceof Error ? turnError.message : String(turnError),
        });
      }
      throw turnError;
    }
  }
}
