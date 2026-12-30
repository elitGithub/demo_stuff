  import fs from 'node:fs';
import { WorldsConfig } from '../config.mjs';
import { CampaignTypeProfile } from '../engine/CampaignTypeProfile.mjs';
import { ContentGuidance } from '../engine/ContentGuidance.mjs';
import { FlashbackDraft } from '../engine/FlashbackDraft.mjs';
import { PlayerMessageReader } from '../engine/PlayerMessageReader.mjs';
import { ProseDials } from '../engine/ProseDials.mjs';
import { PlayerBeatKind } from '../engine/enums/PlayerBeatKind.mjs';
import { TurnEngine } from '../engine/TurnEngine.mjs';
import { MuseService } from '../scribe/MuseService.mjs';
import { RelationshipRestructureService } from '../scribe/RelationshipRestructureService.mjs';
import { ScribeAnalyzer } from '../scribe/ScribeAnalyzer.mjs';
import { ScribeAnswer } from '../scribe/ScribeAnswer.mjs';
import { ScribeCategory } from '../scribe/ScribeCategory.mjs';
import { ScribeKnowledge } from '../scribe/ScribeKnowledge.mjs';
import { ScribeLogCore } from '../scribe/ScribeLogCore.mjs';
import { ScribeReplay } from '../scribe/ScribeReplay.mjs';
import { ScribeText } from '../scribe/ScribeText.mjs';
import { StoryReminderService } from '../scribe/StoryReminderService.mjs';
import { WorldStateExtractorService } from '../scribe/WorldStateExtractorService.mjs';
import { WorldStateMigrationService } from '../scribe/WorldStateMigrationService.mjs';
import { AbortError } from '../store/AbortError.mjs';
import { AvatarImage } from '../store/AvatarImage.mjs';
import { BuilderDraft } from '../store/BuilderDraft.mjs';
import { CampaignModelSettings } from '../store/CampaignModelSettings.mjs';
import { CardEntryRules } from '../store/CardEntryRules.mjs';
import { CharacterCard } from '../store/CharacterCard.mjs';
import { CharacterTemplate } from '../store/CharacterTemplate.mjs';
import { ConflictError } from '../store/ConflictError.mjs';
import { EncounterConfig } from '../store/EncounterConfig.mjs';
import { LibraryStore } from '../store/LibraryStore.mjs';
import { RuleDefaults } from '../store/RuleDefaults.mjs';
import { RuleGroups } from '../store/RuleGroups.mjs';
import { SceneStyleProfile } from '../store/SceneStyleProfile.mjs';
import { SqliteStore } from '../store/SqliteStore.mjs';
import { StorePagination } from '../store/StorePagination.mjs';
import { WorldDefaults } from '../store/WorldDefaults.mjs';
import { WorldStateEntityResolver } from '../store/WorldStateEntityResolver.mjs';
import { WorldStateStore } from '../store/WorldStateStore.mjs';
import { WorldTemplate } from '../store/WorldTemplate.mjs';
import { CampaignType } from '../store/enums/CampaignType.mjs';
import { EncounterNpcPresence } from '../store/enums/EncounterNpcPresence.mjs';
import { EntityRefKind } from '../store/enums/EntityRefKind.mjs';
import { EntryKind } from '../store/enums/EntryKind.mjs';
import { EntryState } from '../store/enums/EntryState.mjs';
import { FindingStatus } from '../store/enums/FindingStatus.mjs';
import { ImageModeration } from '../store/enums/ImageModeration.mjs';
import { ImageSafetyTolerance } from '../store/enums/ImageSafetyTolerance.mjs';
import { ItemHolderKind } from '../store/enums/ItemHolderKind.mjs';
import { ItemStatus } from '../store/enums/ItemStatus.mjs';
import { LoreCategory } from '../store/enums/LoreCategory.mjs';
import { PactStatus } from '../store/enums/PactStatus.mjs';
import { RelationshipFacetKind } from '../store/enums/RelationshipFacetKind.mjs';
import { RelationshipFacetStatus } from '../store/enums/RelationshipFacetStatus.mjs';
import { RelationshipFacetStrength } from '../store/enums/RelationshipFacetStrength.mjs';
import { RelationshipMilestoneWeight } from '../store/enums/RelationshipMilestoneWeight.mjs';
import { SceneStyle } from '../store/enums/SceneStyle.mjs';
import { SpeakerType } from '../store/enums/SpeakerType.mjs';
import { TurnMode } from '../store/enums/TurnMode.mjs';
import { WorldStateVisibility } from '../store/enums/WorldStateVisibility.mjs';
import { ImageProviderOptions } from '../openrouter/ImageProviderOptions.mjs';
import { ModelCatalog } from '../openrouter/ModelCatalog.mjs';
import { ReplyLogAction } from '../openrouter/ReplyLogAction.mjs';
import { SyncPushReason } from '../sync/SyncPushReason.mjs';
import { SyncStatus } from '../sync/SyncStatus.mjs';
import { RateLimiter } from './RateLimiter.mjs';
import { Security } from './Security.mjs';
import { SseStream } from './SseStream.mjs';

export class Router {
  static #AllowedMethods = new Set(['GET', 'POST', 'PUT', 'PATCH', 'DELETE']);
  static #MutatingMethods = new Set(['POST', 'PUT', 'PATCH', 'DELETE']);
  static #MemorySections = new Set(['subjects', 'facts', 'relations', 'threads', 'rulings']);
  static #ModelSlots = CampaignModelSettings.Settings.SlotSet;
  static #SettingsAllowedKeys = Object.freeze([
    'models',
    'sampling',
    'sceneStyles',
    SqliteStore.Settings.ProtocolMessages.SceneStyleProfilesLabel,
    'publicOdds',
    'privateOdds',
    'scribeInterval',
    'pedantEnabled',
    'dailyWarnUsd',
    'maxRepliesPerCharacter',
    'replyReserve',
    'brainRoundTurns',
    SqliteStore.Settings.BrainRoundAutoApplyKey,
    SqliteStore.Settings.SoloDirectorHistoryTurnsKey,
    SqliteStore.Settings.BookPassIntervalKey,
    SqliteStore.Settings.AvatarImageModelKey,
    SqliteStore.Settings.SceneImageModelKey,
    SqliteStore.Settings.ImageModerationKey,
    SqliteStore.Settings.ImageSafetyToleranceKey,
    'openRouterApiKey',
  ]);
  static #SettingsContextLabel = 'settings';
  static #NewCharacterName = 'The new character';
  static #CampaignBusyMessage = 'Something else is running for this campaign. Try again when it has finished.';
  static #Avatar = Object.freeze({
    CharactersSegment: 'characters',
    Segment: 'avatar',
    GenerateSegment: 'generate',
    MethodGet: 'GET',
    MethodPut: 'PUT',
    MethodDelete: 'DELETE',
    MethodPost: 'POST',
    Label: 'avatar',
    PutMaxBodyBytes: 384 * 1024,
    PutKeys: Object.freeze(['mimeType', 'dataBase64', 'prompt']),
    GenerateKeys: Object.freeze(['model', 'prompt']),
    DefaultAspectRatio: '1:1',
    VersionParam: 'v',
    ImmutableCacheControl: 'private, max-age=31536000, immutable',
    NoStoreCacheControl: 'no-store',
    HeaderCacheControl: 'Cache-Control',
    HeaderContentType: 'Content-Type',
    HeaderContentLength: 'Content-Length',
    HeaderETag: 'ETag',
    HeaderIfNoneMatch: 'if-none-match',
    ETagPrefix: '"avatar-',
    ETagDash: '-',
    ETagSuffix: '"',
    WeakETagPrefix: 'W/',
    WildcardETag: '*',
    CommaSeparator: ',',
    StatusOk: 200,
    StatusNotModified: 304,
    StatusBadRequest: 400,
    StatusNotFound: 404,
    StatusMethodNotAllowed: 405,
    StatusServiceUnavailable: 503,
    SegmentCountAvatar: 6,
    SegmentCountGenerate: 7,
    CharactersSegmentIndex: 3,
    CharacterIdIndex: 4,
    AvatarSegmentIndex: 5,
    GenerateSegmentIndex: 6,
    EmptyText: '',
    Zero: 0,
    ControlPattern: /[\r\n\0]/,
    Messages: Object.freeze({
      MissingApiKey: 'OpenRouter API key is not configured.',
      UnavailableClient: 'Image generation client is not available.',
      UnsupportedImageModel: 'Selected model does not support image generation.',
      InvalidPrompt: 'prompt must be a non-empty string.',
      InvalidModelType: 'model must be a non-empty OpenRouter model ID.',
      MethodNotAllowed: 'Method not allowed.',
      /**
       * @param {string} fieldName
       * @returns {string}
       */
      imageModelSettingType(fieldName) {
        return `${fieldName} must be a string.`;
      },
      /**
       * @param {string} fieldName
       * @returns {string}
       */
      imageModelSettingChars(fieldName) {
        return `${fieldName} must not contain CR, LF, or NUL characters.`;
      },
      /**
       * @param {string} characterId
       * @returns {string}
       */
      characterNotFound(characterId) {
        return `Character not found: ${characterId}`;
      },
      /**
       * @param {string} characterId
       * @returns {string}
       */
      avatarNotFound(characterId) {
        return `Avatar not found for character: ${characterId}`;
      },
      /**
       * @param {string} modelId
       * @returns {string}
       */
      invalidModelId(modelId) {
        return `model is not a valid OpenRouter model ID: ${modelId}`;
      },
      /**
       * @param {string} fieldName
       * @param {string} modelId
       * @returns {string}
       */
      invalidImageModelSettingId(fieldName, modelId) {
        return `${fieldName} is not a valid OpenRouter model ID: ${modelId}`;
      },
    }),
  });
  static #Entry = Object.freeze({
    Segment: 'entries',
    History: 'history',
    Retire: 'retire',
    Restore: 'restore',
    Keep: 'keep',
    /**
     * @returns {Set<string>}
     */
    get Decisions() {
      return new Set([this.Retire, this.Restore, this.Keep]);
    },
    Label: 'entry',
    CreateKeys: Object.freeze(['kind', 'about', 'text']),
    EditKeys: Object.freeze(['text']),
    NoKeys: Object.freeze([]),
    LimitRule: Object.freeze({ name: 'limit', min: 1, max: 50, defaultValue: 25 }),
    NotFound: 'Not found.',
  });
  static #Findings = Object.freeze({
    Segment: 'findings',
    DismissAllSegment: 'dismiss-all',
    DismissAllOperation: 'dismissAllFindings',
    NoAllowedKeys: Object.freeze([]),
    MethodPost: 'POST',
    SegmentCountDismissAll: 5,
    FindingsSegmentIndex: 3,
    DismissAllSegmentIndex: 4,
    StatusOk: 200,
    StatusMethodNotAllowed: 405,
    MethodNotAllowedMessage: 'Method not allowed.',
  });
  static #Brain = Object.freeze({
    Segment: 'brain',
    Characters: 'characters',
    Summaries: 'summaries',
    Proposals: 'proposals',
    Accept: 'accept',
    Drop: 'drop',
    AcceptAll: 'accept-all',
    Review: 'review',
    Rounds: 'rounds',
    AcceptKeys: Object.freeze(['text', 'bond', 'temperature']),
    AcceptAllKeys: Object.freeze(['proposalIds']),
    RoundKeys: Object.freeze(['characterIds']),
    NoKeys: Object.freeze([]),
    AcceptLabel: 'acceptProposal',
    AcceptAllLabel: 'acceptAllProposals',
    DropLabel: 'dropProposal',
    RoundLabel: 'brainRound',
    Status: Object.freeze({ Ok: 200, BadRequest: 400, NotFound: 404, MethodNotAllowed: 405 }),
    Messages: Object.freeze({
      BadService: 'brainRoundService must provide plan(), run() and status().',
      MethodNotAllowed: 'Method not allowed.',
      TextType: 'text must be a string.',
      BondType: 'bond must be a string.',
      TemperatureType: 'temperature must be a string.',
      CharacterIdsShape: 'characterIds must be a non-empty array of distinct character ids.',
      ProposalIdsShape: 'proposalIds must be a non-empty array of distinct proposal ids.',
    }),
  });
  static #Solo = Object.freeze({
    Segment: Object.freeze({
      Campaigns: 'campaigns',
      FromWizard: 'from-wizard',
      Glossary: 'glossary',
      Hooks: 'hooks',
      EncounterNpcs: 'encounter-npcs',
      ResetDefault: 'reset-default',
      Reset: 'reset',
    }),
    Method: Object.freeze({
      Get: 'GET',
      Post: 'POST',
      Patch: 'PATCH',
      Delete: 'DELETE',
    }),
    WorldDefaultRoute: Object.freeze({
      CopySegmentCount: 4,
      ResetSegmentCount: 6,
      ResourceIndex: 3,
      EntryIndex: 4,
      ActionIndex: 5,
    }),
    CopyWorldDefaultsKeys: Object.freeze([
      SqliteStore.Settings.WorldDefaultKey,
      SqliteStore.Settings.WorldDefaultExplicitKey,
    ]),
    CampaignResetRoute: Object.freeze({
      SegmentCount: 4,
      ResourceIndex: 3,
    }),
    CampaignResetKeys: Object.freeze([]),
    Param: Object.freeze({
      Query: 'q',
      Category: 'category',
      Active: 'active',
      Presence: 'presence',
    }),
    Field: Object.freeze({
      CampaignType: 'campaignType',
      EncounterConfig: 'encounterConfig',
      EncounterNpcPresence: SqliteStore.Settings.EncounterNpcPresenceField,
    }),
    Label: Object.freeze({
      Campaign: 'campaign',
      Wizard: 'wizard',
      WizardPlayer: 'wizardPlayer',
      WizardCast: 'wizardCast',
      WizardLorebookEntry: 'wizardLorebookEntry',
      GlossaryEntry: 'glossaryEntry',
      CopyWorldDefaults: 'worldDefaults',
      ResetDefault: 'resetDefault',
      CampaignReset: 'campaignReset',
      Hook: 'hook',
      EncounterNpc: 'encounterNpc',
    }),
    Zero: 0,
    Space: ' ',
    ActiveTrueDigit: '1',
    ActiveTrueWord: 'true',
    ActiveFalseDigit: '0',
    ActiveFalseWord: 'false',
    CampaignCreateKeys: Object.freeze([
      'title',
      'premise',
      'secretPremise',
      'styleNotes',
      SqliteStore.Settings.WorldDirectionKey,
      SqliteStore.Settings.ProseContentGuidanceKey,
      SqliteStore.Settings.DirectorContentGuidanceKey,
      'replyLength',
      'prosePov',
      'proseTense',
      'proseSample',
      ...ProseDials.Settings.DialKeys,
      SqliteStore.Settings.ProseKeys.ContentCeiling,
      SqliteStore.Settings.ProseKeys.RefusalPolicy,
      SqliteStore.Settings.ProseKeys.DirectorInitiative,
      'encounterPublicOdds',
      'encounterPrivateOdds',
      'scribeInterval',
      SqliteStore.Settings.BrainAutoApplyField,
      'timeRollOdds',
      'autoAdvanceClock',
      'sceneState',
      'campaignType',
      'encounterConfig',
      'ruleSwitches',
      SqliteStore.Settings.VisualStyleKey,
      CampaignModelSettings.Settings.ModelsKey,
      CampaignModelSettings.Settings.SamplingKey,
      SqliteStore.Settings.WorldDefaultKey,
      SqliteStore.Settings.WorldDefaultExplicitKey,
      SqliteStore.Settings.WorldDefaultVariantsKey,
      SqliteStore.Settings.AmbienceCadenceKey,
      SqliteStore.Settings.StreetLifePoolsKey,
    ]),
    Status: Object.freeze({
      Ok: 200,
      Created: 201,
      BadRequest: 400,
      NotFound: 404,
      MethodNotAllowed: 405,
    }),
    Messages: Object.freeze({
      MethodNotAllowed: 'Method not allowed.',
      NotAvailableForSolo: 'Not available for solo campaigns.',
      InvalidActiveParam: 'active must be 1, 0, true, or false.',
      InvalidPresenceParam: 'presence must be active, remote, or departed.',
      ConflictingNpcPresenceParams: 'Cannot filter encounter NPCs by both active and presence.',
      WizardCastNotArray: 'cast must be an array.',
      WizardPlayerNotObject: 'player must be null or a plain object.',
      WizardCastItemNotObject: 'cast entries must be plain objects.',
      WizardLorebookNotArray: 'cast member lorebookEntries must be an array.',
      WizardLorebookItemNotObject: 'lorebookEntries items must be plain objects.',
      SceneCharacterIdsBeforeCreate: 'New campaign sceneState cannot reference characters before creation.',
      SceneStateNotObject: 'sceneState must be a plain object.',
      ScenePinnedStyleInvalid: 'sceneState.pinnedStyle must be null or a valid SceneStyle.',
      SceneStyleInvalid: 'sceneState.style must be a valid SceneStyle.',
      SceneCharacterIdInvalid: 'sceneState character IDs must be non-empty strings.',
      PlayerCharacterIdInvalid: 'playerCharacterId must be null or a non-empty string.',
      ArchivedPlayerCharacter: 'Cannot set archived character as playerCharacterId.',
      ModelsNotObject: 'models must be an object.',
      /**
       * @param {string} characterId
       * @returns {string}
       */
      characterNotInCampaign(characterId) {
        return `Character does not belong to campaign: ${characterId}`;
      },
      /**
       * @param {string} campaignId
       * @returns {string}
       */
      campaignNotFound(campaignId) {
        return `Campaign not found: ${campaignId}`;
      },
      /**
       * @param {string} slotName
       * @returns {string}
       */
      unknownModelSlot(slotName) {
        return `models.${slotName} is not a model slot.`;
      },
      /**
       * @param {string} slotName
       * @returns {string}
       */
      slotModelNotString(slotName) {
        return `models.${slotName} must be a string.`;
      },
      /**
       * @param {number} maxLength
       * @returns {string}
       */
      queryTooLong(maxLength) {
        return `q must be at most ${maxLength} characters without control characters.`;
      },
    }),
  });
  static #Protocol = Object.freeze({
    Segment: 'protocol',
    Defaults: 'defaults',
    WorldDefaults: 'world-defaults',
    SegmentCount: 3,
    SegmentIndex: 1,
    ResourceIndex: 2,
    Messages: Object.freeze({
      SceneStyleProfilesObject: 'sceneStyleProfiles must be an object.',
      /**
       * @param {string} styleKey
       * @returns {string}
       */
      nonEditableSceneStyleProfile(styleKey) {
        return `sceneStyleProfiles.${styleKey} is not an editable scene style.`;
      },
    }),
  });
  static #Generator = Object.freeze({
    Segment: 'generator',
    EmptyText: '',
    Route: Object.freeze({
      Scenario: 'scenario',
      Player: 'player',
      Character: 'character',
      CharacterField: 'character-field',
      EncounterConfig: 'encounter-config',
      Glossary: 'glossary',
      Opening: 'opening',
      EncounterNpcs: 'encounter-npcs',
    }),
    Context: Object.freeze({
      Scenario: 'generatorScenario',
      Player: 'generatorPlayer',
      Character: 'generatorCharacter',
      CharacterField: 'generatorCharacterField',
      EncounterConfig: 'generatorEncounterConfig',
      Glossary: 'generatorGlossary',
      Opening: 'generatorOpening',
      CampaignEncounterConfig: 'campaignGeneratorEncounterConfig',
      CampaignEncounterNpcs: 'campaignGeneratorEncounterNpcs',
      CampaignGlossary: 'campaignGeneratorGlossary',
    }),
    ScenarioKeys: Object.freeze(['campaignType', 'plotIdea', 'hooksCount', 'contentCeiling', 'modelOverride']),
    PlayerKeys: Object.freeze(['scenario', 'nameHint', 'concept', 'modelOverride']),
    CharacterKeys: Object.freeze(['scenario', 'player', 'existingCast', 'concept', 'tier', 'modelOverride']),
    CharacterFieldKeys: Object.freeze([
      'scenario',
      'player',
      'characterDraft',
      'fieldName',
      'guidance',
      'modelOverride',
    ]),
    EncounterConfigKeys: Object.freeze([
      'scenario',
      'player',
      'cast',
      'regionPrompt',
      'currentConfig',
      'modelOverride',
    ]),
    GlossaryKeys: Object.freeze([
      'scenario',
      'player',
      'cast',
      'existingEntries',
      'guidance',
      'count',
      'modelOverride',
    ]),
    OpeningKeys: Object.freeze([
      'campaignType',
      'scenario',
      'player',
      'cast',
      'encounterConfig',
      'glossary',
      'scenePrompt',
      'draftText',
      'modelOverride',
    ]),
    CampaignEncounterConfigKeys: Object.freeze(['regionPrompt', 'modelOverride']),
    CampaignEncounterNpcsKeys: Object.freeze(['customPrompt', 'rolledSlots', 'modelOverride']),
    CampaignGlossaryKeys: Object.freeze(['guidance', 'count', 'modelOverride']),
    RequiredMethods: Object.freeze([
      'generateScenario',
      'generatePlayer',
      'generateCharacter',
      'regenerateCharacterField',
      'generateEncounterConfig',
      'generateGlossary',
      'generateOpening',
      'generateEncounterNpcs',
    ]),
    Status: Object.freeze({
      Ok: 200,
      BadRequest: 400,
      MethodNotAllowed: 405,
      ServiceUnavailable: 503,
    }),
    Messages: Object.freeze({
      BadService: 'campaignGeneratorService must be null or provide all generator methods.',
      Unavailable: 'Generator service is not available.',
      InvalidModelOverride: 'modelOverride must be a string or null.',
      MethodNotAllowed: 'Method not allowed.',
    }),
  });
  static #Turn = Object.freeze({
    Segment: 'turns',
    PreviewSegment: 'preview',
    PreviewKeys: Object.freeze(['text', 'flashbackDraft']),
    CreateKeys: Object.freeze(['text', 'mode', 'oocNudge', 'continueScene', 'includePlayer']),
    NarrationKey: 'narration',
    NarrationRemovedMessage: 'The narration field has been removed. Use @: lines in text instead.',
    PreviewLabel: 'turn preview',
    TurnLabel: 'turn',
    MethodPost: 'POST',
    MethodNotAllowed: 'Method not allowed.',
    TextTypeError: 'text must be a string.',
    OocNudgeTypeError: 'oocNudge must be null or a string.',
    ContinueSceneTypeError: 'continueScene must be a boolean.',
    IncludePlayerTypeError: 'includePlayer must be a boolean.',
    IncludePlayerRequiresContinueError: 'includePlayer can only be used with continueScene.',
    ContinueSceneTextError: 'continueScene turns must not include player message text.',
    ContinueSceneModeError: 'continueScene requires normal mode.',
    StatusOk: 200,
    StatusBadRequest: 400,
    StatusNotFound: 404,
    StatusMethodNotAllowed: 405,
    StatusConflict: 409,
    EmptyText: '',
    LatestSegment: 'latest',
    BeatsSegment: 'beats',
    RegenerateSegment: 'regenerate',
    SegmentCountBeatRegenerate: 8,
    TurnsSegmentIndex: 3,
    LatestSegmentIndex: 4,
    BeatsSegmentIndex: 5,
    BeatIdSegmentIndex: 6,
    RegenerateSegmentIndex: 7,
    Zero: 0,
    NoLatestTurnRegenerateError: 'No latest turn pair available to regenerate.',
    BeatNotFoundPrefix: 'Beat not found on latest turn: ',
    SlotLabelPrefix: 'the ',
    SlotLabelSuffix: ' slot',
    OverrideLabelSuffix: '\'s model override',
  });
  static #Muse = Object.freeze({
    Segment: 'muse',
    RepliesSegment: 'replies',
    RepliesLabel: 'museReplies',
    RepliesKeys: Object.freeze(['flashbackDraft']),
    DiscussSegment: 'discuss',
    DiscussLabel: 'museDiscuss',
    DiscussKeys: Object.freeze(['question', 'exchanges', 'currentDraft', 'flashbackDraft']),
    RemindSegment: 'remind',
    RemindLabel: 'museRemind',
    RemindKeys: Object.freeze(['question', 'quote', 'includeSecrets', 'exchanges']),
    FlashbackSuggestEventDisabled: 'Story event suggestions are disabled during a flashback.',
    FlashbackPlayerAbsentRepliesDisabled: 'The player character is not in this flashback and cannot suggest replies.',
    AvailabilityOptions: Object.freeze({
      slots: Object.freeze([CampaignModelSettings.Settings.SlotNames.Muse]),
      includeOverrides: false,
    }),
    MethodPost: 'POST',
    MethodNotAllowed: 'Method not allowed.',
    BadReminderService: 'storyReminderService must be null or provide ask().',
    ReminderUnavailable: 'Story reminder service is not available.',
    SegmentCount: 5,
    RouteIndex: 3,
    SubRouteIndex: 4,
    StatusOk: 200,
    StatusMethodNotAllowed: 405,
    StatusServiceUnavailable: 503,
  });
  static #BookPass = Object.freeze({
    MemorySegment: 'memory',
    Segment: 'book-pass',
    Label: 'bookPass',
    AllowedKeys: Object.freeze(['sceneNumber']),
    MethodPost: 'POST',
    SegmentCount: 5,
    RouteIndex: 3,
    SubRouteIndex: 4,
    StatusOk: 200,
    StatusBadRequest: 400,
    StatusConflict: 409,
    StatusMethodNotAllowed: 405,
    StatusServiceUnavailable: 503,
    Zero: 0,
    One: 1,
    PageLimit: 50,
    SkippedNoSceneTurns: 'no_scene_turns',
    Messages: Object.freeze({
      MethodNotAllowed: 'Method not allowed.',
      BadService: 'bookPassService must be null or provide runForScene().',
      Unavailable: 'Book pass service is not available.',
      InvalidSceneNumber: 'sceneNumber must be a positive integer.',
      ModelNotConfigured: 'Book pass model is not configured.',
    }),
  });
  static #BookConceal = Object.freeze({
    BookSegment: 'book',
    Segment: 'conceal',
    Label: 'bookConceal',
    AllowedKeys: Object.freeze(['factId', 'knowerSubjectIds']),
    MethodPost: 'POST',
    SegmentCount: 5,
    RouteIndex: 3,
    SubRouteIndex: 4,
    StatusOk: 200,
    StatusBadRequest: 400,
    StatusConflict: 409,
    StatusMethodNotAllowed: 405,
    Zero: 0,
    Messages: Object.freeze({
      MethodNotAllowed: 'Method not allowed.',
      InvalidFactId: 'factId must be a non-empty string.',
      InvalidKnowers: 'knowerSubjectIds must be a non-empty array of non-empty strings.',
    }),
  });
  static #Logging = Object.freeze({
    Scope: Object.freeze({
      SyncManual: 'sync.manual',
      HttpError: 'http.error',
      SseError: 'sse.error',
    }),
    Status: Object.freeze({
      LocalOnly: SyncStatus.LocalOnly,
      Conflict: SyncStatus.Conflict,
      Saved: SyncStatus.Saved,
      Unchanged: SyncStatus.Unchanged,
    }),
    ModeConfigured: 'configured',
    Event: Object.freeze({
      Error: 'error',
    }),
    StatusCodeOk: 200,
    StatusCodeConflict: 409,
    StatusCodePayloadTooLarge: 413,
    StatusCodeServerError: 500,
    EmptyText: '',
    LocalOnlyMessage: 'Cloud sync is not configured.',
    ConflictMessage: 'The other PC saved newer changes.',
    ConnectionCloseHeaders: Object.freeze({ Connection: 'close' }),
    EmptyHeaders: Object.freeze({}),
    TypeNames: Object.freeze({
      String: 'string',
      Object: 'object',
      Function: 'function',
      Boolean: 'boolean',
      Number: 'number',
    }),
    InvalidServerLogMessage: 'serverLog must be null or provide info(), warn(), and error().',
    InvalidAutoSyncMessage: 'autoSync must be null or provide runManualPush().',
  });
  static #Bookkeeping = Object.freeze({
    Segment: 'bookkeeping',
    CampaignsSegment: 'campaigns',
    MethodGet: 'GET',
    SegmentCount: 4,
    CampaignsIndex: 1,
    CampaignIdIndex: 2,
    RouteSegmentIndex: 3,
    StatusOk: 200,
    StatusMethodNotAllowed: 405,
    StatusConflict: 409,
    StatusNotFound: 404,
    Zero: 0,
    One: 1,
    FunctionType: 'function',
    StringType: 'string',
    MethodNotAllowedMessage: 'Method not allowed.',
    LlmActivePrefix: 'An LLM operation is currently active for campaign ',
    LlmActiveSuffix: '.',
    DefaultIdleStatus: Object.freeze({
      pending: false,
      lastCompletedSeq: 0,
      lastError: null,
    }),
  });
  static #Library = Object.freeze({
    Segment: 'library',
    WorldTemplatesSegment: 'world-templates',
    CharactersSegment: 'characters',
    RestoreStartersSegment: 'restore-starters',
    DuplicateSegment: 'duplicate',
    PreviewSegment: 'preview',
    SaveAsWorldTemplateSegment: 'save-as-world-template',
    SaveToLibrarySegment: 'save-to-library',
    WorldTemplateMaxBodyBytes: 768 * 1024,
    SegmentCountCollection: 3,
    SegmentCountItem: 4,
    SegmentCountAction: 5,
    SegmentCountAvatarGenerate: 6,
    SegmentCountSaveWorld: 4,
    SegmentCountSaveCharacter: 6,
    LibrarySegmentIndex: 1,
    ResourceSegmentIndex: 2,
    ItemIdIndex: 3,
    ActionSegmentIndex: 4,
    SubActionSegmentIndex: 5,
    CampaignActionIndex: 3,
    CharacterIdIndex: 4,
    CharacterActionIndex: 5,
    Param: Object.freeze({
      Query: 'q',
      Role: 'role',
    }),
    LimitRule: Object.freeze({
      name: 'limit',
      min: LibraryStore.Settings.MinLimit,
      max: LibraryStore.Settings.MaxLimit,
      defaultValue: LibraryStore.Settings.DefaultLimit,
    }),
    Label: Object.freeze({
      WorldTemplate: 'worldTemplate',
      WorldTemplateDuplicate: 'worldTemplateDuplicate',
      WorldTemplatePreview: 'worldTemplatePreview',
      WorldTemplateRestore: 'worldTemplateRestore',
      SaveWorldTemplate: 'saveWorldTemplate',
      CharacterTemplate: 'characterTemplate',
      CharacterTemplateDuplicate: 'characterTemplateDuplicate',
      SaveCharacterTemplate: 'saveCharacterTemplate',
    }),
    Status: Object.freeze({
      Ok: 200,
      Created: 201,
      NotFound: 404,
    }),
    Zero: 0,
    Messages: Object.freeze({
      /**
       * @param {string} templateId
       * @returns {string}
       */
      worldTemplateNotFound(templateId) {
        return `World template not found: ${templateId}`;
      },
      /**
       * @param {string} templateId
       * @returns {string}
       */
      characterTemplateNotFound(templateId) {
        return `Character template not found: ${templateId}`;
      },
      /**
       * @param {string} templateId
       * @returns {string}
       */
      characterTemplateAvatarNotFound(templateId) {
        return `Avatar not found for character template: ${templateId}`;
      },
    }),
  });
  static #Builder = Object.freeze({
    Segment: 'builder',
    DraftsSegment: 'drafts',
    DuplicateSegment: 'duplicate',
    MaxBodyBytes: 1024 * 1024,
    CreatePatchKeys: BuilderDraft.Settings.AllowedCreatePatchKeys,
    DuplicateKeys: BuilderDraft.Settings.AllowedDuplicateKeys,
    SegmentCountCollection: 3,
    SegmentCountItem: 4,
    SegmentCountAction: 5,
    BuilderSegmentIndex: 1,
    DraftsSegmentIndex: 2,
    DraftIdIndex: 3,
    ActionSegmentIndex: 4,
    QueryParam: 'q',
    Zero: 0,
    LimitRule: Object.freeze({
      name: 'limit',
      min: StorePagination.Settings.MinLimit,
      max: StorePagination.Settings.MaxLimit,
      defaultValue: StorePagination.Settings.DefaultLimit,
    }),
    Label: Object.freeze({
      Draft: 'builderDraft',
      DraftDuplicate: 'builderDraftDuplicate',
    }),
    Status: Object.freeze({
      Ok: 200,
      Created: 201,
      NotFound: 404,
    }),
    Messages: Object.freeze({
      /**
       * @param {string} draftId
       * @returns {string}
       */
      draftNotFound(draftId) {
        return `Builder draft not found: ${draftId}`;
      },
    }),
  });
  static #Flashback = Object.freeze({
    Segment: 'flashback',
    StartSegment: 'start',
    EndSegment: 'end',
    SegmentCount: 5,
    RouteIndex: 3,
    SubRouteIndex: 4,
    StartKeys: Object.freeze(['mode', 'povCharacterId', 'eraLabel', 'location', 'castIds', 'initialNpcs']),
    EndKeys: Object.freeze([]),
    StartLabel: 'flashbackStart',
    EndLabel: 'flashbackEnd',
    FlashbackField: 'flashback',
    TimeLabelField: 'timeLabel',
    ClockLockedFields: Object.freeze(['day', 'timeLabel', 'slotMinutes', 'dayOfWeek', 'sceneNumber']),
    MethodPost: 'POST',
    Status: Object.freeze({
      Ok: 200,
      BadRequest: 400,
      Conflict: 409,
      MethodNotAllowed: 405,
    }),
    Messages: Object.freeze({
      MethodNotAllowed: 'Method not allowed.',
      DirectFlashbackPatch: 'sceneState.flashback cannot be modified directly; use /flashback/start and /flashback/end.',
      ClockLockedDuringFlashback: 'Present-day clock and sceneNumber cannot be changed while a flashback is active.',
    }),
  });
  static #SceneImages = Object.freeze({
    Segment: 'scene-images',
    DraftSegment: 'draft',
    RenderSegment: 'render',
    FileSegment: 'file',
    SegmentIndex: 3,
    ItemIdIndex: 4,
    ActionSegmentIndex: 4,
    FileSegmentIndex: 5,
    SegmentCountCollection: 4,
    SegmentCountItem: 5,
    SegmentCountAction: 5,
    SegmentCountFile: 6,
    PutMaxBodyBytes: 800 * 1024,
    ETagPrefix: '"scene-image-',
    DraftKeys: Object.freeze([
      'userFocus',
      'safeFraming',
      'stylePreset',
      'customStyle',
      'aspectRatio',
      'promptModelOverride',
    ]),
    RenderKeys: Object.freeze([
      'prompt',
      'stylePreset',
      'customStyle',
      'aspectRatio',
      'imageModel',
      'referenceCharacterIds',
      'previousSceneImageId',
    ]),
    ListQueryParamSet: new Set(['limit', 'beforeId', 'sceneNumber']),
    Param: Object.freeze({
      Limit: 'limit',
      BeforeId: 'beforeId',
      SceneNumber: 'sceneNumber',
    }),
    LimitRule: Object.freeze({
      name: 'limit',
      min: 1,
      max: SqliteStore.Settings.DefaultSceneImageListLimit,
      defaultValue: SqliteStore.Settings.DefaultSceneImageListLimit,
    }),
    SceneNumberRule: Object.freeze({
      name: 'sceneNumber',
      min: 1,
      max: Number.MAX_SAFE_INTEGER,
      defaultValue: null,
    }),
    Label: Object.freeze({
      Draft: 'sceneImageDraft',
      Render: 'sceneImageRender',
      Create: 'sceneImage',
      Update: 'sceneImageUpdate',
    }),
    Status: Object.freeze({
      Ok: 200,
      Created: 201,
      BadRequest: 400,
      NotFound: 404,
      MethodNotAllowed: 405,
      UnprocessableEntity: 422,
      ServiceUnavailable: 503,
    }),
    Zero: 0,
    Messages: Object.freeze({
      BadService: 'sceneImageService must be null or provide draftPrompt() and renderImage().',
      Unavailable: 'Scene image service is not available.',
      MissingApiKey: 'OpenRouter API key is not configured.',
      MethodNotAllowed: 'Method not allowed.',
      InvalidBeforeId: 'beforeId must be a non-empty string.',
      /**
       * @param {string} paramName
       * @returns {string}
       */
      unknownQueryParam(paramName) {
        return `Unsupported scene images query parameter: ${paramName}`;
      },
      /**
       * @param {string} imageId
       * @returns {string}
       */
      notFound(imageId) {
        return `Scene image not found: ${imageId}`;
      },
    }),
  });
  static #WorldState = Object.freeze({
    Segment: Object.freeze({
      Items: 'items',
      Relationships: 'relationships',
      Facets: 'facets',
      Milestones: 'milestones',
      Pacts: 'pacts',
      WorldState: 'world-state',
      Migrate: 'migrate',
      RestructureRelationships: 'restructure-relationships',
      Preview: 'preview',
      Apply: 'apply',
      Dismiss: 'dismiss',
    }),
    Method: Object.freeze({
      Get: 'GET',
      Post: 'POST',
      Put: 'PUT',
      Patch: 'PATCH',
      Delete: 'DELETE',
    }),
    SegmentCountCollection: 4,
    SegmentCountItem: 5,
    SegmentCountMigrateAction: 6,
    SegmentCountRelChildCollection: 6,
    SegmentCountRelChildItem: 7,
    RouteIndex: 3,
    ItemIdIndex: 4,
    MigrateIndex: 4,
    MigrateActionIndex: 5,
    ChildCollectionIndex: 5,
    ChildIdIndex: 6,
    Zero: 0,
    One: 1,
    EmptyText: '',
    Colon: ':',
    StringType: 'string',
    BooleanType: 'boolean',
    ObjectType: 'object',
    FunctionType: 'function',
    BooleanTrue: 'true',
    BooleanFalse: 'false',
    ControlPattern: /[\u0000-\u001f\u007f]/,
    BelongingCategory: WorldStateMigrationService.Settings.BelongingCategory,
    RelationCategory: ScribeCategory.Settings.RelationCategory,
    Param: Object.freeze({
      Status: 'status',
      PactStatus: 'pactStatus',
      Holder: 'holder',
      HolderKind: 'holderKind',
      HolderRef: 'holderRef',
      FromKind: 'fromKind',
      FromRef: 'fromRef',
      IncludeFaded: 'includeFaded',
      Query: 'q',
      Page: 'page',
      PactPage: 'pactPage',
      PageSize: 'pageSize',
    }),
    ItemListParams: Object.freeze(['status', 'holder', 'holderKind', 'holderRef', 'q', 'page', 'pageSize']),
    RelationshipListParams: Object.freeze([
      'q',
      'pactStatus',
      'fromKind',
      'fromRef',
      'includeFaded',
      'page',
      'pactPage',
      'pageSize',
    ]),
    PageRule: Object.freeze({
      name: 'page',
      min: 1,
      max: Number.MAX_SAFE_INTEGER,
      defaultValue: WorldStateStore.Settings.DefaultPage,
    }),
    PageSizeRule: Object.freeze({
      name: 'pageSize',
      min: 1,
      max: WorldStateStore.Settings.MaxPageSize,
      defaultValue: WorldStateStore.Settings.DefaultPageSize,
    }),
    ItemCreateKeys: Object.freeze([
      'name',
      'description',
      'quantityText',
      'holder',
      'holderKind',
      'holderRef',
      'holderLabel',
      'visibility',
      'knowers',
      'pinned',
    ]),
    ItemPatchKeys: Object.freeze([
      'name',
      'description',
      'quantityText',
      'holder',
      'holderKind',
      'holderRef',
      'holderLabel',
      'status',
      'endReason',
      'visibility',
      'knowers',
      'pinned',
      'split',
    ]),
    SplitKeys: Object.freeze(['remainingQuantityText', 'branches']),
    SplitBranchKeys: Object.freeze([
      'holder',
      'holderKind',
      'holderRef',
      'holderLabel',
      'quantityText',
      'notes',
      'name',
      'description',
      'visibility',
      'knowers',
    ]),
    RelationshipPutKeys: Object.freeze([
      'from',
      'fromKind',
      'fromRef',
      'fromLabel',
      'to',
      'toKind',
      'toRef',
      'toLabel',
      'bond',
      'temperature',
      'visibility',
      'knowers',
      'pinned',
    ]),
    RelationshipPatchKeys: Object.freeze([
      'bond',
      'temperature',
      'visibility',
      'knowers',
      'pinned',
      'needsReview',
    ]),
    FacetCreateKeys: Object.freeze([
      'kind',
      'strength',
      'text',
      'visibility',
      'knowers',
      'pinned',
    ]),
    FacetPatchKeys: Object.freeze([
      'kind',
      'strength',
      'text',
      'status',
      'visibility',
      'knowers',
      'pinned',
      'needsReview',
    ]),
    MilestoneCreateKeys: Object.freeze([
      'summary',
      'weight',
      'facetId',
      'day',
      'sceneNumber',
      'turnSeq',
      'visibility',
      'knowers',
      'pinned',
    ]),
    MilestonePatchKeys: Object.freeze([
      'summary',
      'weight',
      'facetId',
      'day',
      'sceneNumber',
      'turnSeq',
      'visibility',
      'knowers',
      'pinned',
      'needsReview',
    ]),
    PactCreateKeys: Object.freeze([
      'from',
      'fromKind',
      'fromRef',
      'fromLabel',
      'to',
      'toKind',
      'toRef',
      'toLabel',
      'summary',
      'visibility',
      'knowers',
      'pinned',
    ]),
    PactPatchKeys: Object.freeze(['summary', 'status', 'endReason', 'visibility', 'knowers', 'pinned']),
    KnowerKeys: Object.freeze(['knowerKind', 'knowerRef', 'knowerLabel']),
    NoKeys: Object.freeze([]),
    SplitField: 'split',
    EndpointKeys: Object.freeze({
      FromText: 'from',
      FromKind: 'fromKind',
      FromRef: 'fromRef',
      FromLabel: 'fromLabel',
      ToText: 'to',
      ToKind: 'toKind',
      ToRef: 'toRef',
      ToLabel: 'toLabel',
    }),
    Label: Object.freeze({
      ItemsQuery: 'items query',
      RelationshipsQuery: 'relationships query',
      ItemCreate: 'item',
      ItemPatch: 'itemPatch',
      ItemSplit: 'itemSplit',
      ItemSplitBranch: 'itemSplitBranch',
      Relationship: 'relationship',
      RelationshipPatch: 'relationshipPatch',
      FacetCreate: 'relationshipFacet',
      FacetPatch: 'relationshipFacetPatch',
      MilestoneCreate: 'relationshipMilestone',
      MilestonePatch: 'relationshipMilestonePatch',
      PactCreate: 'pact',
      PactPatch: 'pactPatch',
      Knower: 'knower',
      MigrationPreview: 'worldStateMigrationPreview',
      MigrationApply: 'worldStateMigrationApply',
      MigrationDismiss: 'worldStateMigrationDismiss',
      RestructurePreview: 'relationshipRestructurePreview',
      RestructureApply: 'relationshipRestructureApply',
      RestructureDismiss: 'relationshipRestructureDismiss',
    }),
    Status: Object.freeze({
      Ok: 200,
      Created: 201,
      BadRequest: 400,
      NotFound: 404,
      Conflict: 409,
      ServiceUnavailable: 503,
    }),
    AcceptHeader: 'accept',
    EventStreamMime: 'text/event-stream',
    SseEvent: Object.freeze({
      Progress: 'progress',
      Done: 'done',
    }),
    ExtractorWarnScope: Object.freeze({
      MemoryUpdate: 'world_state.memory_update',
      BookPassExtract: 'world_state.book_pass_extract',
      BookPassAudit: 'world_state.book_pass_audit',
    }),
    Messages: Object.freeze({
      BadExtractorService:
        'worldStateExtractorService must be null or provide extractPendingTurns() and auditScene().',
      BadMigrationService:
        'worldStateMigrationService must be null or provide countLegacyFacts(), preview(), apply(), and dismiss().',
      BadRelationshipRestructureService:
        'relationshipRestructureService must be null or provide previewStream(), apply(), and dismiss().',
      MigrationUnavailable: 'World-state migration service is not available.',
      RelationshipRestructureUnavailable: 'Relationship restructure service is not available.',
      MustBeObjectSuffix: ' must be a plain object.',
      NoSymbolsSuffix: ' must not contain symbol keys.',
      EmptyPatch: 'At least one field must be provided.',
      PinnedBoolean: 'pinned must be a boolean.',
      NeedsReviewBoolean: 'needsReview must be a boolean.',
      InvalidFromKindParam: 'fromKind must be a valid EntityRefKind.',
      InvalidFromRefParam: 'fromRef must be a non-empty string.',
      InvalidIncludeFadedParam: 'includeFaded must be true or false.',
      InvalidFacetId: 'facetId must be null or a non-empty string.',
      SplitConflict: 'split cannot be combined with other item update fields.',
      SplitBranchesRequired: 'split.branches must be a non-empty array.',
      SplitNotesConflict: 'split branch cannot specify both notes and description.',
      InvalidHolderConflict: 'Specify either holder or holderKind/holderRef/holderLabel, not both.',
      HolderRequired: 'holder or holderKind, holderRef, and holderLabel are required.',
      HolderTupleIncomplete: 'holderKind, holderRef, and holderLabel must all be non-empty strings.',
      InvalidHolderParam: 'holder query parameter must be a non-empty string.',
      ConflictingHolderParams: 'Cannot filter items by both holder and holderKind/holderRef.',
      InvalidHolderKindParam: 'holderKind must be a valid ItemHolderKind.',
      InvalidHolderRefParam: 'holderRef must be a non-empty string.',
      InvalidStatusFilter: 'status must be active, history, all, consumed, destroyed, or lost.',
      InvalidPactStatusFilter: 'pactStatus must be active, history, all, fulfilled, broken, or ended.',
      InvalidKnowersArray: 'knowers must be an array.',
      InvalidKnowerEntry: 'Each knower must be a non-empty string or a valid knower object.',
      InvalidEndpointConflictPrefix: 'Specify either ',
      InvalidEndpointConflictJoin: ' or ',
      InvalidEndpointConflictSuffix: ', not both.',
      EndpointRequiredPrefix: 'Missing required endpoint: ',
      EndpointTupleSuffix: ' requires non-empty kind, ref, and label.',
      ItemNotFoundPrefix: 'Item not found: ',
      RelationshipNotFoundPrefix: 'Relationship not found: ',
      FacetNotFoundPrefix: 'Relationship facet not found: ',
      MilestoneNotFoundPrefix: 'Relationship milestone not found: ',
      PactNotFoundPrefix: 'Pact not found: ',
      UnknownQueryParamPrefix: 'Unsupported ',
      UnknownQueryParamJoin: ' parameter: ',
    }),
  });

  #config;
  #store;
  #client;
  #scribeService;
  #pedantService;
  #museService;
  #storyReminderService;
  #bookPassService;
  #worldStateExtractorService;
  #worldStateMigrationService;
  #relationshipRestructureService;
  #brainRoundService;
  #turnEngine;
  #campaignGeneratorService;
  #sceneImageService;
  #syncService;
  #autoSync;
  #publicDir;
  #csrfToken;
  #port;
  #rateLimiter;
  #activeControllers;
  #getSyncStatus;
  #modelCatalog;
  #modelAvailability;
  #serverLog;
  #exclusiveCampaignOps = new Set();
  #ruleDefaults = new RuleDefaults();
  #worldDefaults = new WorldDefaults();
  #activeCampaignLlmCounts = new Map();
  #deletingCampaigns = new Set();

  /**
   * @param {{config: object, store: object, client?: object | null, scribeService: object, pedantService: object, museService: object, storyReminderService?: object | null, bookPassService?: object | null, worldStateExtractorService?: object | null, worldStateMigrationService?: object | null, relationshipRestructureService?: object | null, brainRoundService: object, turnEngine: object, campaignGeneratorService?: object | null, sceneImageService?: object | null, syncService?: object | null, autoSync?: object | null, publicDir: string, csrfToken: string, port: number, rateLimiter?: RateLimiter, activeControllers?: Set<AbortController>, getSyncStatus?: (() => object) | null, modelCatalog: object, modelAvailability: object, serverLog?: object | null}} [options]
   * @throws {TypeError | RangeError}
   */
  constructor(options = {}) {
    if (options === null || typeof options !== 'object' || Array.isArray(options)) {
      throw new TypeError('Router options must be a plain object.');
    }

    const {
      config,
      store,
      client = null,
      scribeService,
      pedantService,
      museService,
      storyReminderService = null,
      bookPassService = null,
      worldStateExtractorService = null,
      worldStateMigrationService = null,
      relationshipRestructureService = null,
      brainRoundService,
      turnEngine,
      campaignGeneratorService = null,
      sceneImageService = null,
      syncService = null,
      autoSync = null,
      publicDir,
      csrfToken,
      port,
      rateLimiter = new RateLimiter(),
      activeControllers = new Set(),
      getSyncStatus = null,
      modelCatalog,
      modelAvailability,
      serverLog = null,
    } = options;

    if (config === null || typeof config !== 'object') {
      throw new TypeError('config must be an object.');
    }
    if (store === null || typeof store !== 'object') {
      throw new TypeError('store must be a StoryStore instance.');
    }
    if (scribeService === null || typeof scribeService !== 'object') {
      throw new TypeError('scribeService must be a ScribeService instance.');
    }
    if (pedantService === null || typeof pedantService !== 'object') {
      throw new TypeError('pedantService must be a PedantService instance.');
    }
    if (museService === null || typeof museService !== 'object') {
      throw new TypeError('museService must be a MuseService instance.');
    }
    if (
      storyReminderService !== null &&
      (
        typeof storyReminderService !== Router.#Logging.TypeNames.Object ||
        Array.isArray(storyReminderService) ||
        typeof storyReminderService.ask !== Router.#Logging.TypeNames.Function
      )
    ) {
      throw new TypeError(Router.#Muse.BadReminderService);
    }
    if (
      bookPassService !== null &&
      (
        typeof bookPassService !== Router.#Logging.TypeNames.Object ||
        Array.isArray(bookPassService) ||
        typeof bookPassService.runForScene !== Router.#Logging.TypeNames.Function
      )
    ) {
      throw new TypeError(Router.#BookPass.Messages.BadService);
    }
    if (
      worldStateExtractorService !== null &&
      (
        typeof worldStateExtractorService !== Router.#WorldState.ObjectType ||
        Array.isArray(worldStateExtractorService) ||
        typeof worldStateExtractorService.extractPendingTurns !== Router.#WorldState.FunctionType ||
        typeof worldStateExtractorService.auditScene !== Router.#WorldState.FunctionType
      )
    ) {
      throw new TypeError(Router.#WorldState.Messages.BadExtractorService);
    }
    if (
      worldStateMigrationService !== null &&
      (
        typeof worldStateMigrationService !== Router.#WorldState.ObjectType ||
        Array.isArray(worldStateMigrationService) ||
        typeof worldStateMigrationService.countLegacyFacts !== Router.#WorldState.FunctionType ||
        typeof worldStateMigrationService.preview !== Router.#WorldState.FunctionType ||
        typeof worldStateMigrationService.apply !== Router.#WorldState.FunctionType ||
        typeof worldStateMigrationService.dismiss !== Router.#WorldState.FunctionType
      )
    ) {
      throw new TypeError(Router.#WorldState.Messages.BadMigrationService);
    }
    if (
      relationshipRestructureService !== null &&
      (
        typeof relationshipRestructureService !== Router.#WorldState.ObjectType ||
        Array.isArray(relationshipRestructureService) ||
        typeof relationshipRestructureService.previewStream !== Router.#WorldState.FunctionType ||
        typeof relationshipRestructureService.apply !== Router.#WorldState.FunctionType ||
        typeof relationshipRestructureService.dismiss !== Router.#WorldState.FunctionType
      )
    ) {
      throw new TypeError(Router.#WorldState.Messages.BadRelationshipRestructureService);
    }
    if (
      brainRoundService === null ||
      typeof brainRoundService !== 'object' ||
      typeof brainRoundService.plan !== 'function' ||
      typeof brainRoundService.run !== 'function' ||
      typeof brainRoundService.status !== 'function'
    ) {
      throw new TypeError(Router.#Brain.Messages.BadService);
    }
    if (turnEngine === null || typeof turnEngine !== 'object' || typeof turnEngine.isInFlight !== 'function') {
      throw new TypeError('turnEngine must be a TurnEngine instance.');
    }
    if (campaignGeneratorService !== null) {
      if (
        typeof campaignGeneratorService !== 'object' ||
        Router.#Generator.RequiredMethods.some((methodName) => typeof campaignGeneratorService[methodName] !== 'function')
      ) {
        throw new TypeError(Router.#Generator.Messages.BadService);
      }
    }
    if (
      sceneImageService !== null &&
      (
        typeof sceneImageService !== Router.#Logging.TypeNames.Object ||
        Array.isArray(sceneImageService) ||
        typeof sceneImageService.draftPrompt !== Router.#Logging.TypeNames.Function ||
        typeof sceneImageService.renderImage !== Router.#Logging.TypeNames.Function
      )
    ) {
      throw new TypeError(Router.#SceneImages.Messages.BadService);
    }
    if (syncService !== null && (typeof syncService !== 'object' || typeof syncService.pushSnapshot !== 'function')) {
      throw new TypeError('syncService must be null or provide pushSnapshot().');
    }
    if (
      autoSync !== null &&
      (typeof autoSync !== Router.#Logging.TypeNames.Object ||
        Array.isArray(autoSync) ||
        typeof autoSync.runManualPush !== Router.#Logging.TypeNames.Function)
    ) {
      throw new TypeError(Router.#Logging.InvalidAutoSyncMessage);
    }
    if (typeof publicDir !== 'string' || publicDir.trim().length === 0) {
      throw new RangeError('publicDir must be a non-empty string.');
    }
    if (typeof csrfToken !== 'string' || csrfToken.length === 0) {
      throw new RangeError('csrfToken must be a non-empty string.');
    }
    if (!Number.isInteger(port) || port < 0 || port > 65535) {
      throw new RangeError(`port must be an integer between 0 and 65535: ${String(port)}`);
    }
    if (rateLimiter === null || typeof rateLimiter !== 'object' || typeof rateLimiter.consume !== 'function') {
      throw new TypeError('rateLimiter must provide consume().');
    }
    if (!(activeControllers instanceof Set)) {
      throw new TypeError('activeControllers must be a Set.');
    }
    if (getSyncStatus !== null && typeof getSyncStatus !== 'function') {
      throw new TypeError('getSyncStatus must be null or a function.');
    }
    if (modelCatalog === null || typeof modelCatalog !== 'object' || typeof modelCatalog.listModels !== 'function') {
      throw new TypeError('modelCatalog must provide listModels().');
    }
    if (
      modelAvailability === null ||
      typeof modelAvailability !== 'object' ||
      typeof modelAvailability.checkSlotChanges !== 'function' ||
      typeof modelAvailability.checkOverrideChange !== 'function' ||
      typeof modelAvailability.blockingMessage !== 'function'
    ) {
      throw new TypeError(
        'modelAvailability must provide checkSlotChanges(), checkOverrideChange() and blockingMessage().',
      );
    }
    if (serverLog !== null) {
      if (
        typeof serverLog !== Router.#Logging.TypeNames.Object ||
        Array.isArray(serverLog) ||
        typeof serverLog.info !== Router.#Logging.TypeNames.Function ||
        typeof serverLog.warn !== Router.#Logging.TypeNames.Function ||
        typeof serverLog.error !== Router.#Logging.TypeNames.Function
      ) {
        throw new TypeError(Router.#Logging.InvalidServerLogMessage);
      }
    }

    this.#config = config;
    this.#store = store;
    this.#client = client;
    this.#scribeService = scribeService;
    this.#pedantService = pedantService;
    this.#museService = museService;
    this.#storyReminderService = storyReminderService;
    this.#bookPassService = bookPassService;
    if (worldStateExtractorService !== null) {
      this.#worldStateExtractorService = worldStateExtractorService;
    } else if (
      store.worldState !== null &&
      store.worldState !== undefined &&
      typeof store.worldState === Router.#WorldState.ObjectType &&
      !Array.isArray(store.worldState) &&
      typeof store.worldState.applyStructuredDeltas === Router.#WorldState.FunctionType &&
      typeof store.worldState.getItem === Router.#WorldState.FunctionType &&
      typeof store.worldState.getRelationship === Router.#WorldState.FunctionType &&
      typeof store.worldState.getRelationshipByPair === Router.#WorldState.FunctionType &&
      typeof store.worldState.getPact === Router.#WorldState.FunctionType &&
      typeof store.getCampaign === Router.#WorldState.FunctionType &&
      typeof store.getSettings === Router.#WorldState.FunctionType &&
      typeof store.listTurns === Router.#WorldState.FunctionType &&
      typeof store.setCampaignWorldStateLastTurnSeq === Router.#WorldState.FunctionType &&
      typeof scribeService.loadState === Router.#WorldState.FunctionType &&
      typeof scribeService.listAllCharacters === Router.#WorldState.FunctionType
    ) {
      this.#worldStateExtractorService = new WorldStateExtractorService({
        store,
        client:
          client !== null &&
          typeof client === Router.#WorldState.ObjectType &&
          typeof client.complete === Router.#WorldState.FunctionType
            ? client
            : null,
        scribeService,
        modelCatalog: typeof modelCatalog.contextLength === Router.#WorldState.FunctionType ? modelCatalog : null,
        serverLog,
      });
    } else {
      this.#worldStateExtractorService = null;
    }
    if (worldStateMigrationService !== null) {
      this.#worldStateMigrationService = worldStateMigrationService;
    } else if (
      store.worldState !== null &&
      store.worldState !== undefined &&
      typeof store.worldState === Router.#WorldState.ObjectType &&
      typeof store.getCampaign === Router.#WorldState.FunctionType &&
      typeof store.saveScribeBook === Router.#WorldState.FunctionType &&
      typeof store.setCampaignWorldStateMigratedAt === Router.#WorldState.FunctionType &&
      typeof scribeService.loadState === Router.#WorldState.FunctionType
    ) {
      this.#worldStateMigrationService = new WorldStateMigrationService({
        store,
        client,
        scribeService,
        modelCatalog: typeof modelCatalog.contextLength === Router.#WorldState.FunctionType ? modelCatalog : null,
      });
    } else {
      this.#worldStateMigrationService = null;
    }
    if (relationshipRestructureService !== null) {
      this.#relationshipRestructureService = relationshipRestructureService;
    } else if (
      store.worldState !== null &&
      store.worldState !== undefined &&
      typeof store.worldState === Router.#WorldState.ObjectType &&
      !Array.isArray(store.worldState) &&
      typeof store.getCampaign === Router.#WorldState.FunctionType &&
      typeof store.getSettings === Router.#WorldState.FunctionType &&
      typeof store.setCampaignRelationshipsRestructuredAt === Router.#WorldState.FunctionType &&
      typeof store.worldState.listRelationships === Router.#WorldState.FunctionType &&
      typeof store.worldState.getRelationship === Router.#WorldState.FunctionType &&
      typeof store.worldState.upsertRelationship === Router.#WorldState.FunctionType &&
      typeof store.worldState.createFacet === Router.#WorldState.FunctionType &&
      typeof store.worldState.updateFacet === Router.#WorldState.FunctionType &&
      typeof store.worldState.createMilestone === Router.#WorldState.FunctionType &&
      typeof store.worldState.updateMilestone === Router.#WorldState.FunctionType &&
      typeof store.worldState.deleteMilestone === Router.#WorldState.FunctionType &&
      typeof store.worldState.clearTurnSnapshots === Router.#WorldState.FunctionType
    ) {
      this.#relationshipRestructureService = new RelationshipRestructureService({
        store,
        client:
          client !== null &&
          typeof client === Router.#WorldState.ObjectType &&
          typeof client.complete === Router.#WorldState.FunctionType
            ? client
            : null,
        modelCatalog: typeof modelCatalog.contextLength === Router.#WorldState.FunctionType ? modelCatalog : null,
      });
    } else {
      this.#relationshipRestructureService = null;
    }
    this.#brainRoundService = brainRoundService;
    this.#turnEngine = turnEngine;
    this.#campaignGeneratorService = campaignGeneratorService;
    this.#sceneImageService = sceneImageService;
    this.#syncService = syncService;
    this.#autoSync = autoSync;
    this.#publicDir = publicDir;
    this.#csrfToken = csrfToken;
    this.#port = port;
    this.#rateLimiter = rateLimiter;
    this.#activeControllers = activeControllers;
    this.#getSyncStatus = getSyncStatus;
    this.#modelCatalog = modelCatalog;
    this.#modelAvailability = modelAvailability;
    this.#serverLog = serverLog;
  }

  /**
   * @param {number} port
   * @returns {void}
   * @throws {RangeError}
   */
  setPort(port) {
    if (!Number.isInteger(port) || port < 1 || port > 65535) {
      throw new RangeError(`port must be an integer between 1 and 65535: ${String(port)}`);
    }
    this.#port = port;
  }

  /**
   * @returns {RelationshipRestructureService | null}
   */
  get relationshipRestructureService() {
    return this.#relationshipRestructureService;
  }

  /**
   * @param {import('node:http').IncomingMessage} request
   * @param {import('node:http').ServerResponse} response
   * @returns {Promise<void>}
   * @throws {Error}
   */
  async handle(request, response) {
    const extraSecrets = [];
    let method = Router.#Logging.EmptyText;
    let pathname = Router.#Logging.EmptyText;
    let syncErrorLogged = false;
    try {
      if (!Security.isValidLoopbackHost(request.headers?.host, this.#port)) {
        this.#sendJson(response, 403, { error: 'Forbidden: invalid Host header.' });
        return;
      }

      const rawUrl = request.url;
      if (
        typeof rawUrl !== 'string' ||
        !rawUrl.startsWith('/') ||
        rawUrl.startsWith('//') ||
        rawUrl.includes('\\') ||
        /[\r\n\0]/.test(rawUrl)
      ) {
        this.#sendJson(response, 400, { error: 'Bad request URL.' });
        return;
      }

      let parsedUrl;
      try {
        parsedUrl = new URL(rawUrl, `http://127.0.0.1:${this.#port}`);
      } catch {
        this.#sendJson(response, 400, { error: 'Malformed request URL.' });
        return;
      }

      method = typeof request.method === Router.#Logging.TypeNames.String
        ? request.method.toUpperCase()
        : Router.#Logging.EmptyText;
      if (!Router.#AllowedMethods.has(method)) {
        this.#sendJson(response, 405, { error: 'Method not allowed.' });
        return;
      }

      if (Router.#MutatingMethods.has(method)) {
        const validOrigin = Security.isValidLoopbackOrigin(request.headers?.origin, this.#port);
        const validCsrf = Security.isValidCsrfToken(request.headers?.['x-worlds-csrf'], this.#csrfToken);
        if (!validOrigin || !validCsrf) {
          this.#sendJson(response, 403, { error: 'Forbidden: invalid Origin or CSRF token.' });
          return;
        }
      }

      pathname = parsedUrl.pathname;
      const isApiRoute = pathname === '/api' || pathname.startsWith('/api/');

      if (!isApiRoute) {
        if (method !== 'GET') {
          this.#sendJson(response, 405, { error: 'Method not allowed.' });
          return;
        }
        const indexResolved = Security.resolveStaticFile(this.#publicDir, '/index.html');
        if (pathname === '/' || pathname === '/index.html') {
          let html;
          if (indexResolved !== null) {
            html = fs.readFileSync(indexResolved.filePath, 'utf8').replaceAll('__CSRF_TOKEN__', this.#csrfToken);
          } else {
            html = [
              '<!DOCTYPE html>',
              '<html lang="en">',
              '<head>',
              '  <meta charset="utf-8">',
              '  <meta name="viewport" content="width=device-width, initial-scale=1">',
              `  <meta name="worlds-csrf" content="${this.#csrfToken}">`,
              '  <title>Worlds</title>',
              '</head>',
              '<body>',
              '  <main id="app"><h1>Worlds</h1></main>',
              '</body>',
              '</html>',
              '',
            ].join('\n');
          }
          response.writeHead(200, {
            ...Security.SecurityHeaders,
            'Content-Type': 'text/html; charset=utf-8',
          });
          response.end(html);
          return;
        }

        const staticResolved = Security.resolveStaticFile(this.#publicDir, pathname);
        if (
          staticResolved === null ||
          (indexResolved !== null && staticResolved.filePath === indexResolved.filePath)
        ) {
          this.#sendJson(response, 404, { error: 'Not found.' });
          return;
        }
        const fileBuffer = fs.readFileSync(staticResolved.filePath);
        response.writeHead(200, {
          ...Security.SecurityHeaders,
          'Content-Type': staticResolved.contentType,
        });
        response.end(fileBuffer);
        return;
      }

      const rawSegments = pathname.split('/').slice(1);
      const segments = [];
      for (const rawSegment of rawSegments) {
        let decodedSegment;
        try {
          decodedSegment = decodeURIComponent(rawSegment);
        } catch {
          this.#sendJson(response, 400, { error: 'Malformed URL path encoding.' });
          return;
        }
        if (decodedSegment.includes('\0')) {
          this.#sendJson(response, 400, { error: 'Invalid URL path segment.' });
          return;
        }
        segments.push(decodedSegment);
      }

      const isLlmRoute =
        method === 'POST' &&
        (
          (segments.length >= 2 && segments[1] === Router.#Generator.Segment) ||
          (segments.length === Router.#Library.SegmentCountAvatarGenerate &&
            segments[Router.#Library.LibrarySegmentIndex] === Router.#Library.Segment &&
            segments[Router.#Library.ResourceSegmentIndex] === Router.#Library.CharactersSegment &&
            segments[Router.#Library.ItemIdIndex].length > Router.#Library.Zero &&
            segments[Router.#Library.ActionSegmentIndex] === Router.#Avatar.Segment &&
            segments[Router.#Library.SubActionSegmentIndex] === Router.#Avatar.GenerateSegment) ||
          (segments.length >= 4 &&
            segments[1] === 'campaigns' &&
            segments[2].length > 0 &&
            (
              (segments.length === 4 && segments[3] === 'turns') ||
              (segments.length === 5 && segments[3] === 'turns' && segments[4] === 'regenerate') ||
              Router.#isBeatRegenerateRoute(segments) ||
              (segments.length === Router.#Flashback.SegmentCount &&
                segments[Router.#Flashback.RouteIndex] === Router.#Flashback.Segment &&
                segments[Router.#Flashback.SubRouteIndex] === Router.#Flashback.EndSegment) ||
              (segments.length === 5 &&
                segments[3] === 'memory' &&
                (
                  segments[4] === 'update' ||
                  segments[4] === 'tell' ||
                  segments[4] === 'muse' ||
                  segments[4] === Router.#BookPass.Segment
                )) ||
              (segments.length === Router.#Muse.SegmentCount &&
                segments[Router.#Muse.RouteIndex] === Router.#Muse.Segment &&
                (
                  segments[Router.#Muse.SubRouteIndex] === Router.#Muse.RepliesSegment ||
                  segments[Router.#Muse.SubRouteIndex] === Router.#Muse.DiscussSegment ||
                  segments[Router.#Muse.SubRouteIndex] === Router.#Muse.RemindSegment
                )) ||
              (segments.length === 5 &&
                segments[3] === Router.#Brain.Segment &&
                segments[4] === Router.#Brain.Rounds) ||
              (segments.length === Router.#Avatar.SegmentCountGenerate &&
                segments[Router.#Avatar.CharactersSegmentIndex] === Router.#Avatar.CharactersSegment &&
                segments[Router.#Avatar.CharacterIdIndex].length > Router.#Avatar.Zero &&
                segments[Router.#Avatar.AvatarSegmentIndex] === Router.#Avatar.Segment &&
                segments[Router.#Avatar.GenerateSegmentIndex] === Router.#Avatar.GenerateSegment) ||
              (segments.length === Router.#SceneImages.SegmentCountAction &&
                segments[Router.#SceneImages.SegmentIndex] === Router.#SceneImages.Segment &&
                (
                  segments[Router.#SceneImages.ActionSegmentIndex] === Router.#SceneImages.DraftSegment ||
                  segments[Router.#SceneImages.ActionSegmentIndex] === Router.#SceneImages.RenderSegment
                )) ||
              (segments.length === Router.#WorldState.SegmentCountMigrateAction &&
                segments[Router.#WorldState.RouteIndex] === Router.#WorldState.Segment.WorldState &&
                (
                  segments[Router.#WorldState.MigrateIndex] === Router.#WorldState.Segment.Migrate ||
                  segments[Router.#WorldState.MigrateIndex] === Router.#WorldState.Segment.RestructureRelationships
                ) &&
                segments[Router.#WorldState.MigrateActionIndex] === Router.#WorldState.Segment.Preview) ||
              (segments.length >= 5 && segments[3] === Router.#Generator.Segment)
            ))
        );

      const isBookkeepingStatusRoute =
        method === Router.#Bookkeeping.MethodGet &&
        segments.length === Router.#Bookkeeping.SegmentCount &&
        segments[Router.#Bookkeeping.CampaignsIndex] === Router.#Bookkeeping.CampaignsSegment &&
        segments[Router.#Bookkeeping.CampaignIdIndex].length > Router.#Bookkeeping.Zero &&
        segments[Router.#Bookkeeping.RouteSegmentIndex] === Router.#Bookkeeping.Segment;

      if (!isBookkeepingStatusRoute) {
        const clientKey = typeof request.socket?.remoteAddress === 'string' && request.socket.remoteAddress.length > 0
          ? request.socket.remoteAddress
          : '127.0.0.1';
        const limitBucket = isLlmRoute ? RateLimiter.Bucket.Llm : RateLimiter.Bucket.Api;
        const limitResult = this.#rateLimiter.consume(limitBucket, clientKey);
        if (!limitResult.allowed) {
          this.#sendJson(
            response,
            429,
            { error: 'Rate limit exceeded. Try again shortly.' },
            { 'Retry-After': String(limitResult.retryAfterSeconds) },
          );
          return;
        }
      }

      const searchParams = parsedUrl.searchParams;

      if (segments.length === 2 && segments[1] === 'health') {
        if (method !== 'GET') {
          this.#sendJson(response, 405, { error: 'Method not allowed.' });
          return;
        }
        const todayUtc = new Date().toISOString().slice(0, 10);
        const sync = this.#getSyncStatus !== null
          ? this.#getSyncStatus()
          : this.#autoSync !== null && typeof this.#autoSync.getStatus === Router.#Logging.TypeNames.Function
            ? this.#autoSync.getStatus()
            : this.#syncService !== null && typeof this.#syncService.getStatus === Router.#Logging.TypeNames.Function
              ? this.#syncService.getStatus()
              : {
                  mode: this.#config.r2 ? Router.#Logging.ModeConfigured : Router.#Logging.Status.LocalOnly,
                  status: Router.#Logging.Status.LocalOnly,
                };
        this.#sendJson(response, 200, {
          status: 'ok',
          sync,
          dailySpend: this.#store.getDailySpend(todayUtc),
        });
        return;
      }

      if (segments.length === 2 && segments[1] === 'settings') {
        if (method === 'GET') {
          const settings = this.#store.getSettings();
          const resolved = WorldsConfig.resolveApiKey(this.#config);
          this.#sendJson(response, 200, {
            ...settings,
            apiKey: {
              configured: resolved.key !== null,
              source: resolved.source,
            },
          });
          return;
        }
        if (method === 'PUT') {
          await this.#runWithAbortController(request, response, async (signal) => {
            const body = await Security.readJsonBody(request);
            this.#assertAllowedKeys(
              body,
              Router.#SettingsAllowedKeys,
              Router.#SettingsContextLabel,
            );

            const hasApiKeyField = Object.hasOwn(body, 'openRouterApiKey');
            if (hasApiKeyField) {
              const candidateKey = body.openRouterApiKey;
              if (candidateKey !== null && typeof candidateKey !== 'string') {
                throw this.#createHttpError(400, 'openRouterApiKey must be a string or null.');
              }
              if (typeof candidateKey === 'string') {
                extraSecrets.push(candidateKey);
                if (/[\u0000-\u001f\u007f]|[^\u0000-\u00ff]/.test(candidateKey)) {
                  throw this.#createHttpError(400, 'openRouterApiKey contains invalid control or non-ByteString characters.');
                }
                const trimmedKey = candidateKey.trim();
                if (trimmedKey.length > 0 && /\s/.test(trimmedKey)) {
                  throw this.#createHttpError(400, 'openRouterApiKey must not contain whitespace.');
                }
              }
            }

            if (body.sceneStyles !== undefined && body.sceneStyleProfiles !== undefined) {
              throw this.#createHttpError(
                Router.#Avatar.StatusBadRequest,
                SqliteStore.Settings.ProtocolMessages.SceneStylesAndProfilesMutualExclusion,
              );
            }

            if (body.sceneStyles !== undefined) {
              if (body.sceneStyles === null || typeof body.sceneStyles !== 'object' || Array.isArray(body.sceneStyles)) {
                throw this.#createHttpError(400, 'sceneStyles must be an object.');
              }
              const editableStyles = new Set(SceneStyle.EditableValues);
              for (const [styleKey, styleText] of Object.entries(body.sceneStyles)) {
                if (!editableStyles.has(styleKey)) {
                  throw this.#createHttpError(400, `sceneStyles.${styleKey} is not an editable scene style.`);
                }
                if (typeof styleText !== 'string') {
                  throw this.#createHttpError(400, `sceneStyles.${styleKey} must be a string.`);
                }
              }
            }

            if (body.sceneStyleProfiles !== undefined) {
              if (
                body.sceneStyleProfiles === null ||
                typeof body.sceneStyleProfiles !== Router.#Logging.TypeNames.Object ||
                Array.isArray(body.sceneStyleProfiles)
              ) {
                throw this.#createHttpError(
                  Router.#Avatar.StatusBadRequest,
                  Router.#Protocol.Messages.SceneStyleProfilesObject,
                );
              }
              const editableStyles = new Set(SceneStyle.EditableValues);
              for (const [styleKey, profilePatch] of Object.entries(body.sceneStyleProfiles)) {
                if (!editableStyles.has(styleKey)) {
                  throw this.#createHttpError(
                    Router.#Avatar.StatusBadRequest,
                    Router.#Protocol.Messages.nonEditableSceneStyleProfile(styleKey),
                  );
                }
                SceneStyleProfile.validate(styleKey, profilePatch, SceneStyleProfile.defaultProfile(styleKey));
              }
            }

            if (body.avatarImageModel !== undefined) {
              this.#validateOptionalImageModelSetting(
                body.avatarImageModel,
                SqliteStore.Settings.AvatarImageModelKey,
              );
            }

            if (body.sceneImageModel !== undefined) {
              this.#validateOptionalImageModelSetting(
                body.sceneImageModel,
                SqliteStore.Settings.SceneImageModelKey,
              );
            }

            if (body.imageModeration !== undefined && body.imageModeration !== null) {
              if (typeof body.imageModeration !== Router.#Logging.TypeNames.String) {
                throw this.#createHttpError(
                  Router.#Avatar.StatusBadRequest,
                  SqliteStore.Settings.ImageModerationTypeError,
                );
              }
              if (!ImageModeration.AllValues.includes(body.imageModeration)) {
                throw this.#createHttpError(
                  Router.#Avatar.StatusBadRequest,
                  SqliteStore.Settings.ImageModerationRangeError,
                );
              }
            }

            if (body.imageSafetyTolerance !== undefined && body.imageSafetyTolerance !== null) {
              if (typeof body.imageSafetyTolerance !== Router.#Logging.TypeNames.Number) {
                throw this.#createHttpError(
                  Router.#Avatar.StatusBadRequest,
                  SqliteStore.Settings.ImageSafetyToleranceTypeError,
                );
              }
              if (
                !Number.isInteger(body.imageSafetyTolerance) ||
                body.imageSafetyTolerance < ImageSafetyTolerance.Min ||
                body.imageSafetyTolerance > ImageSafetyTolerance.Max
              ) {
                throw this.#createHttpError(
                  Router.#Avatar.StatusBadRequest,
                  SqliteStore.Settings.ImageSafetyToleranceRangeError,
                );
              }
            }

            const warnings = body.models !== undefined
              ? await this.#validateAndCheckSlotModels(body.models, { signal })
              : [];

            const settingsPatch = {};
            for (const [patchKey, patchValue] of Object.entries(body)) {
              if (patchKey !== 'openRouterApiKey') {
                settingsPatch[patchKey] = patchValue;
              }
            }

            const updatedSettings = this.#store.runTransaction(() => {
              const nextSettings = this.#store.updateSettings(settingsPatch);
              if (hasApiKeyField) {
                WorldsConfig.writeSecrets(this.#config.secretsPath, {
                  openRouterApiKey: body.openRouterApiKey,
                });
              }
              return nextSettings;
            });

            const resolved = WorldsConfig.resolveApiKey(this.#config);
            this.#sendJson(response, 200, {
              ...updatedSettings,
              apiKey: {
                configured: resolved.key !== null,
                source: resolved.source,
              },
              warnings,
            });
          });
          return;
        }
        this.#sendJson(response, 405, { error: 'Method not allowed.' });
        return;
      }

      if (
        segments.length === Router.#Protocol.SegmentCount &&
        segments[Router.#Protocol.SegmentIndex] === Router.#Protocol.Segment &&
        segments[Router.#Protocol.ResourceIndex] === Router.#Protocol.Defaults
      ) {
        if (method !== Router.#Solo.Method.Get) {
          this.#sendMethodNotAllowed(response);
          return;
        }
        const currentSettings = this.#store.getSettings();
        this.#sendJson(response, Router.#Solo.Status.Ok, {
          groups: RuleGroups.group(this.#ruleDefaults.list()),
          sceneStyles: currentSettings.sceneStyles,
          sceneStyleProfiles: currentSettings.sceneStyleProfiles,
          timeRollOdds: this.#ruleDefaults.timeRollOdds(),
          contentGuidance: ContentGuidance.defaultRulesMap(),
        });
        return;
      }

      if (
        segments.length === Router.#Protocol.SegmentCount &&
        segments[Router.#Protocol.SegmentIndex] === Router.#Protocol.Segment &&
        segments[Router.#Protocol.ResourceIndex] === Router.#Protocol.WorldDefaults
      ) {
        if (method !== Router.#Solo.Method.Get) {
          this.#sendMethodNotAllowed(response);
          return;
        }
        this.#sendJson(response, Router.#Solo.Status.Ok, {
          sets: this.#worldDefaults.list(),
          openingDealCount: this.#worldDefaults.openingDealCount,
          turnDealCount: this.#worldDefaults.turnDealCount,
        });
        return;
      }

      if (segments.length === 2 && segments[1] === 'models') {
        if (method !== 'GET') {
          this.#sendJson(response, 405, { error: 'Method not allowed.' });
          return;
        }
        const catalogResult = await this.#runWithAbortController(request, response, async (signal) => {
          return await this.#modelCatalog.listModels({ refresh: false, signal });
        });
        this.#sendJson(response, 200, catalogResult);
        return;
      }

      if (segments.length === 3 && segments[1] === 'models' && segments[2] === 'refresh') {
        if (method !== 'POST') {
          this.#sendJson(response, 405, { error: 'Method not allowed.' });
          return;
        }
        await Security.readJsonBody(request, { allowEmpty: true });
        const refreshResult = await this.#runWithAbortController(request, response, async (signal) => {
          return await this.#modelCatalog.listModels({ refresh: true, signal });
        });
        this.#sendJson(response, 200, refreshResult);
        return;
      }

      if (segments.length === 3 && segments[1] === 'sync' && segments[2] === 'save') {
        if (method !== 'POST') {
          this.#sendJson(response, 405, { error: 'Method not allowed.' });
          return;
        }
        await Security.readJsonBody(request, { allowEmpty: true });
        if (this.#syncService === null && this.#autoSync === null) {
          this.#serverLog?.info(Router.#Logging.Scope.SyncManual, {
            status: Router.#Logging.Status.LocalOnly,
            saved: false,
          });
          this.#sendJson(response, Router.#Logging.StatusCodeOk, {
            status: Router.#Logging.Status.LocalOnly,
            saved: false,
            message: Router.#Logging.LocalOnlyMessage,
          });
          return;
        }

        let syncResult;
        try {
          syncResult = await this.#runWithAbortController(request, response, async (signal) => {
            if (this.#autoSync !== null) {
              return await this.#autoSync.runManualPush({ signal });
            }
            return await this.#syncService.pushSnapshot({
              store: this.#store,
              syncStatePath: this.#config.syncStatePath,
              signal,
              reason: SyncPushReason.Manual,
            });
          });
        } catch (syncError) {
          if (!AbortError.is(syncError)) {
            this.#serverLog?.error(
              Router.#Logging.Scope.SyncManual,
              { method, path: pathname },
              syncError,
            );
            syncErrorLogged = true;
          }
          throw syncError;
        }

        if (syncResult?.status === Router.#Logging.Status.Conflict) {
          this.#serverLog?.warn(Router.#Logging.Scope.SyncManual, {
            status: Router.#Logging.Status.Conflict,
            saved: false,
            head: syncResult.head ?? null,
            message: syncResult.message ?? null,
          });
          this.#sendJson(response, Router.#Logging.StatusCodeConflict, {
            status: Router.#Logging.Status.Conflict,
            saved: false,
            error: syncResult.message ?? Router.#Logging.ConflictMessage,
            ...syncResult,
          });
          return;
        }

        const savedFlag = typeof syncResult?.saved === Router.#Logging.TypeNames.Boolean
          ? syncResult.saved
          : syncResult?.status !== Router.#Logging.Status.Unchanged;
        this.#serverLog?.info(Router.#Logging.Scope.SyncManual, {
          status: syncResult?.status ?? Router.#Logging.Status.Saved,
          saved: savedFlag,
          head: syncResult?.head ?? null,
        });
        this.#sendJson(response, Router.#Logging.StatusCodeOk, {
          saved: savedFlag,
          ...syncResult,
        });
        return;
      }

      if (segments.length === 3 && segments[1] === Router.#Generator.Segment) {
        const generatorRoute = segments[2];
        const generatorRouteMap = new Map([
          [
            Router.#Generator.Route.Scenario,
            {
              keys: Router.#Generator.ScenarioKeys,
              context: Router.#Generator.Context.Scenario,
              execute: (body, modelOverride, signal) => this.#campaignGeneratorService.generateScenario({
                campaignType: body.campaignType,
                plotIdea: body.plotIdea,
                hooksCount: body.hooksCount,
                ...(body.contentCeiling !== undefined ? { contentCeiling: body.contentCeiling } : {}),
                modelOverride,
                signal,
              }),
            },
          ],
          [
            Router.#Generator.Route.Player,
            {
              keys: Router.#Generator.PlayerKeys,
              context: Router.#Generator.Context.Player,
              execute: (body, modelOverride, signal) => this.#campaignGeneratorService.generatePlayer({
                scenario: body.scenario,
                nameHint: body.nameHint,
                concept: body.concept,
                modelOverride,
                signal,
              }),
            },
          ],
          [
            Router.#Generator.Route.Character,
            {
              keys: Router.#Generator.CharacterKeys,
              context: Router.#Generator.Context.Character,
              execute: (body, modelOverride, signal) => this.#campaignGeneratorService.generateCharacter({
                scenario: body.scenario,
                player: body.player,
                existingCast: body.existingCast,
                concept: body.concept,
                tier: body.tier,
                modelOverride,
                signal,
              }),
            },
          ],
          [
            Router.#Generator.Route.CharacterField,
            {
              keys: Router.#Generator.CharacterFieldKeys,
              context: Router.#Generator.Context.CharacterField,
              execute: (body, modelOverride, signal) => this.#campaignGeneratorService.regenerateCharacterField({
                scenario: body.scenario,
                player: body.player,
                characterDraft: body.characterDraft,
                fieldName: body.fieldName,
                guidance: body.guidance,
                modelOverride,
                signal,
              }),
            },
          ],
          [
            Router.#Generator.Route.EncounterConfig,
            {
              keys: Router.#Generator.EncounterConfigKeys,
              context: Router.#Generator.Context.EncounterConfig,
              execute: (body, modelOverride, signal) => this.#campaignGeneratorService.generateEncounterConfig({
                scenario: body.scenario,
                player: body.player,
                cast: body.cast,
                regionPrompt: body.regionPrompt,
                currentConfig: body.currentConfig,
                campaignId: null,
                modelOverride,
                signal,
              }),
            },
          ],
          [
            Router.#Generator.Route.Glossary,
            {
              keys: Router.#Generator.GlossaryKeys,
              context: Router.#Generator.Context.Glossary,
              execute: (body, modelOverride, signal) => this.#campaignGeneratorService.generateGlossary({
                scenario: body.scenario,
                player: body.player,
                cast: body.cast,
                existingEntries: body.existingEntries,
                guidance: body.guidance,
                count: body.count,
                campaignId: null,
                modelOverride,
                signal,
              }),
            },
          ],
          [
            Router.#Generator.Route.Opening,
            {
              keys: Router.#Generator.OpeningKeys,
              context: Router.#Generator.Context.Opening,
              execute: (body, modelOverride, signal) => this.#campaignGeneratorService.generateOpening({
                campaignType: body.campaignType,
                scenario: body.scenario,
                player: body.player,
                cast: body.cast,
                encounterConfig: body.encounterConfig,
                glossary: body.glossary,
                scenePrompt: body.scenePrompt,
                draftText: body.draftText,
                modelOverride,
                signal,
              }),
            },
          ],
        ]);
        const routeSpec = generatorRouteMap.get(generatorRoute);
        if (routeSpec !== undefined) {
          await this.#handleGeneratorPost({
            request,
            response,
            method,
            allowEmptyBody: false,
            keys: routeSpec.keys,
            context: routeSpec.context,
            execute: ({ body, modelOverride, signal }) => routeSpec.execute(body, modelOverride, signal),
          });
          return;
        }
      }

      if (segments.length === 2 && segments[1] === 'campaigns') {
        if (method === 'GET') {
          const limit = this.#parseIntParam(searchParams.get('limit'), {
            name: 'limit',
            min: 1,
            max: 50,
            defaultValue: 25,
          });
          const after = this.#parseCursorParam(searchParams);
          this.#sendJson(response, 200, this.#store.listCampaigns({ limit, after }));
          return;
        }
        if (method === Router.#Solo.Method.Post) {
          await this.#runWithAbortController(request, response, async (signal) => {
            const body = await Security.readJsonBody(request);
            this.#assertAllowedKeys(
              body,
              Router.#Solo.CampaignCreateKeys,
              Router.#Solo.Label.Campaign,
            );
            if (body.sceneState !== undefined) {
              this.#assertNewCampaignSceneState(body.sceneState);
            }
            const warnings = body.models !== undefined
              ? await this.#validateAndCheckSlotModels(body.models, { signal })
              : null;
            const created = this.#store.createCampaign(body);
            this.#sendJson(
              response,
              Router.#Solo.Status.Created,
              warnings !== null ? { ...created, warnings } : created,
            );
          });
          return;
        }
        this.#sendJson(response, 405, { error: 'Method not allowed.' });
        return;
      }

      if (
        segments.length === 3 &&
        segments[1] === Router.#Solo.Segment.Campaigns &&
        segments[2] === Router.#Solo.Segment.FromWizard
      ) {
        if (method !== Router.#Solo.Method.Post) {
          this.#sendMethodNotAllowed(response);
          return;
        }
        await this.#runWithAbortController(request, response, async (signal) => {
          const body = await Security.readJsonBody(request, { maxBytes: Router.#Builder.MaxBodyBytes });
          this.#assertAllowedKeys(body, SqliteStore.Settings.WizardAllowedKeys, Router.#Solo.Label.Wizard);
          if (body.sceneState !== undefined) {
            this.#assertNewCampaignSceneState(body.sceneState);
            this.#assertSceneStateStyles(body.sceneState);
          }
          if (body.player !== undefined && body.player !== null) {
            if (typeof body.player !== 'object' || Array.isArray(body.player)) {
              throw this.#createHttpError(
                Router.#Solo.Status.BadRequest,
                Router.#Solo.Messages.WizardPlayerNotObject,
              );
            }
            this.#assertAllowedKeys(body.player, SqliteStore.Settings.WizardPlayerKeys, Router.#Solo.Label.WizardPlayer);
            this.#assertCharacterIdentity(body.player);
          }
          if (body.cast !== undefined) {
            if (!Array.isArray(body.cast)) {
              throw this.#createHttpError(
                Router.#Solo.Status.BadRequest,
                Router.#Solo.Messages.WizardCastNotArray,
              );
            }
            for (const castItem of body.cast) {
              if (castItem === null || typeof castItem !== 'object' || Array.isArray(castItem)) {
                throw this.#createHttpError(
                  Router.#Solo.Status.BadRequest,
                  Router.#Solo.Messages.WizardCastItemNotObject,
                );
              }
              this.#assertAllowedKeys(castItem, SqliteStore.Settings.WizardCastKeys, Router.#Solo.Label.WizardCast);
              this.#assertCharacterIdentity(castItem);
              if (castItem.presetRelationships !== undefined) {
                try {
                  CharacterTemplate.validatePresetRelationships(castItem.presetRelationships);
                } catch (validationError) {
                  if (validationError instanceof TypeError || validationError instanceof RangeError) {
                    throw this.#createHttpError(Router.#Solo.Status.BadRequest, validationError.message);
                  }
                  throw validationError;
                }
              }
              if (castItem.lorebookEntries !== undefined) {
                if (!Array.isArray(castItem.lorebookEntries)) {
                  throw this.#createHttpError(
                    Router.#Solo.Status.BadRequest,
                    Router.#Solo.Messages.WizardLorebookNotArray,
                  );
                }
                const remainingLorebook = [];
                const convertedPresets = Array.isArray(castItem.presetRelationships)
                  ? [...castItem.presetRelationships]
                  : [];
                let convertedLegacy = false;
                for (const lorebookEntry of castItem.lorebookEntries) {
                  if (lorebookEntry === null || typeof lorebookEntry !== 'object' || Array.isArray(lorebookEntry)) {
                    throw this.#createHttpError(
                      Router.#Solo.Status.BadRequest,
                      Router.#Solo.Messages.WizardLorebookItemNotObject,
                    );
                  }
                  this.#assertAllowedKeys(
                    lorebookEntry,
                    SqliteStore.Settings.WizardLorebookEntryKeys,
                    Router.#Solo.Label.WizardLorebookEntry,
                  );
                  if (lorebookEntry.kind === EntryKind.Relationship) {
                    const cleanText = CardEntryRules.checkText(lorebookEntry.text);
                    if (typeof lorebookEntry.about !== Router.#WorldState.StringType) {
                      throw this.#createHttpError(
                        Router.#Solo.Status.BadRequest,
                        CardEntryRules.Settings.Messages.notString(CardEntryRules.Settings.AboutField),
                      );
                    }
                    const aboutProblem = CardEntryRules.findAboutProblem(lorebookEntry.about);
                    if (aboutProblem !== null) {
                      throw this.#createHttpError(Router.#Solo.Status.BadRequest, aboutProblem);
                    }
                    convertedPresets.push({
                      toLabel: lorebookEntry.about.trim(),
                      bond: cleanText,
                      temperature: Router.#WorldState.EmptyText,
                      visibility: WorldStateVisibility.Hidden,
                      pinned: true,
                      facets: [],
                      milestones: [],
                    });
                    convertedLegacy = true;
                    continue;
                  }
                  if (!SqliteStore.Settings.EntryListKindOrder.includes(lorebookEntry.kind)) {
                    throw this.#createHttpError(
                      Router.#Solo.Status.BadRequest,
                      SqliteStore.Settings.EntryMessages.UnknownKind,
                    );
                  }
                  CardEntryRules.checkText(lorebookEntry.text);
                  CardEntryRules.checkAbout(lorebookEntry.kind, lorebookEntry.about);
                  remainingLorebook.push(lorebookEntry);
                }
                if (convertedLegacy) {
                  castItem.lorebookEntries = remainingLorebook;
                  castItem.presetRelationships = convertedPresets;
                }
              }
            }
          }
          const warnings = body.models !== undefined
            ? await this.#validateAndCheckSlotModels(body.models, { signal })
            : null;
          const created = this.#store.createCampaignFromWizard(body);
          let characters = created.characters;
          if (created.campaign.campaignType === CampaignType.Ensemble && characters.length > Router.#Solo.Zero) {
            characters = this.#store.runTransaction(() =>
              this.#scribeService.openCampaignBook(created.campaign.id, created.characters),
            );
          }
          const payload = {
            ...created,
            characters,
          };
          if (warnings !== null) {
            payload.warnings = warnings;
          }
          this.#sendJson(response, Router.#Solo.Status.Created, payload);
        });
        return;
      }

      if (segments.length >= 3 && segments[1] === 'campaigns' && segments[2].length > 0) {
        const campaignId = segments[2];

        if (segments.length === 3) {
          if (method === Router.#Solo.Method.Patch) {
            await this.#runWithAbortController(request, response, async (signal) => {
              const body = await Security.readJsonBody(request);
              const existingCampaign = this.#requireCampaign(campaignId);
              if (Object.hasOwn(body, Router.#Solo.Field.CampaignType)) {
                throw this.#createHttpError(
                  Router.#Solo.Status.BadRequest,
                  SqliteStore.Settings.SoloMessages.CampaignTypeImmutable,
                );
              }
              if (body.sceneStyles !== undefined && body.sceneStyleProfiles !== undefined) {
                throw this.#createHttpError(
                  Router.#Solo.Status.BadRequest,
                  SqliteStore.Settings.ProtocolMessages.SceneStylesAndProfilesMutualExclusion,
                );
              }
              if (
                body.sceneState !== undefined ||
                body.playerCharacterId !== undefined ||
                body[Router.#Solo.Field.EncounterConfig] !== undefined ||
                body[Router.#Solo.Field.EncounterNpcPresence] !== undefined ||
                body[SqliteStore.Settings.StreetLifePoolsKey] !== undefined ||
                body[SqliteStore.Settings.AmbienceCadenceKey] !== undefined ||
                body[SqliteStore.Settings.WorldDefaultKey] !== undefined ||
                body[SqliteStore.Settings.WorldDefaultExplicitKey] !== undefined
              ) {
                this.#requireIdleCampaign(campaignId);
              }
              if (body.sceneState !== undefined) {
                this.#assertSceneStateStyles(body.sceneState);
                if (Object.hasOwn(body.sceneState, Router.#Flashback.FlashbackField)) {
                  const incomingFlashback = body.sceneState.flashback;
                  const existingFlashback = existingCampaign.sceneState.flashback ?? null;
                  const flashbackChanged =
                    incomingFlashback === undefined ||
                    JSON.stringify(incomingFlashback) !== JSON.stringify(existingFlashback);
                  if (flashbackChanged) {
                    throw this.#createHttpError(
                      Router.#Flashback.Status.BadRequest,
                      Router.#Flashback.Messages.DirectFlashbackPatch,
                    );
                  }
                }
                if (existingCampaign.sceneState.flashback !== null) {
                  for (const lockedField of Router.#Flashback.ClockLockedFields) {
                    if (!Object.hasOwn(body.sceneState, lockedField) || body.sceneState[lockedField] === undefined) {
                      continue;
                    }
                    const incomingValue = body.sceneState[lockedField] ?? null;
                    const existingValue = existingCampaign.sceneState[lockedField] ?? null;
                    const valuesDiffer =
                      lockedField === Router.#Flashback.TimeLabelField &&
                      typeof incomingValue === Router.#Logging.TypeNames.String &&
                      typeof existingValue === Router.#Logging.TypeNames.String
                        ? incomingValue.trim().toLowerCase() !== existingValue.trim().toLowerCase()
                        : incomingValue !== existingValue;
                    if (valuesDiffer) {
                      throw this.#createHttpError(
                        Router.#Flashback.Status.Conflict,
                        Router.#Flashback.Messages.ClockLockedDuringFlashback,
                      );
                    }
                  }
                }
                const idsToCheck = [];
                if (Array.isArray(body.sceneState.presentIds)) {
                  idsToCheck.push(...body.sceneState.presentIds);
                }
                if (Array.isArray(body.sceneState.remoteIds)) {
                  idsToCheck.push(...body.sceneState.remoteIds);
                }
                for (const charId of idsToCheck) {
                  if (typeof charId !== 'string' || charId.trim().length === Router.#Solo.Zero) {
                    throw this.#createHttpError(
                      Router.#Solo.Status.BadRequest,
                      Router.#Solo.Messages.SceneCharacterIdInvalid,
                    );
                  }
                  const character = this.#store.getCharacter(campaignId, charId);
                  if (character === null) {
                    throw this.#createHttpError(
                      Router.#Solo.Status.BadRequest,
                      Router.#Solo.Messages.characterNotInCampaign(charId),
                    );
                  }
                }
              }
              if (body.playerCharacterId !== undefined) {
                if (
                  body.playerCharacterId !== null &&
                  (typeof body.playerCharacterId !== 'string' || body.playerCharacterId.trim().length === Router.#Solo.Zero)
                ) {
                  throw this.#createHttpError(
                    Router.#Solo.Status.BadRequest,
                    Router.#Solo.Messages.PlayerCharacterIdInvalid,
                  );
                }
              }
              const warnings = body.models !== undefined
                ? await this.#validateAndCheckSlotModels(body.models, {
                    signal,
                    storedModels: existingCampaign.models,
                  })
                : null;
              const updated = body.playerCharacterId === undefined
                ? this.#store.updateCampaign(campaignId, body)
                : this.#store.runTransaction(() => {
                    const allCharacters = this.#scribeService.listAllCharacters(campaignId);
                    if (body.playerCharacterId !== null) {
                      const targetCharacter = this.#store.getCharacter(campaignId, body.playerCharacterId);
                      if (targetCharacter === null) {
                        throw this.#createHttpError(
                          Router.#Solo.Status.BadRequest,
                          Router.#Solo.Messages.characterNotInCampaign(body.playerCharacterId),
                        );
                      }
                      if (targetCharacter.archived === true) {
                        throw this.#createHttpError(
                          Router.#Solo.Status.BadRequest,
                          Router.#Solo.Messages.ArchivedPlayerCharacter,
                        );
                      }
                      for (const character of allCharacters) {
                        if (character.isPlayer === true && character.id !== targetCharacter.id) {
                          this.#store.updateCharacter(campaignId, character.id, { isPlayer: false });
                        }
                      }
                      if (!targetCharacter.isPlayer) {
                        this.#store.updateCharacter(campaignId, targetCharacter.id, { isPlayer: true });
                      }
                    } else {
                      for (const character of allCharacters) {
                        if (character.isPlayer === true) {
                          this.#store.updateCharacter(campaignId, character.id, { isPlayer: false });
                        }
                      }
                    }
                    return this.#store.updateCampaign(campaignId, body);
                  });
              if (updated === null) {
                throw this.#createHttpError(
                  Router.#Solo.Status.NotFound,
                  Router.#Solo.Messages.campaignNotFound(campaignId),
                );
              }
              this.#sendJson(
                response,
                Router.#Solo.Status.Ok,
                warnings !== null ? { ...updated, warnings } : updated,
              );
            });
            return;
          }
          if (method === 'DELETE') {
            this.#requireCampaign(campaignId);
            this.#requireIdleCampaign(campaignId);
            this.#assertNoOtherLlm(campaignId, Router.#Bookkeeping.Zero);
            const deleted = await this.#withCampaignLock(campaignId, { exclusive: true }, async () => {
              this.#assertNoOtherLlm(campaignId, Router.#Bookkeeping.One);
              this.#deletingCampaigns.add(campaignId);
              try {
                await this.#abortCampaignBookkeeping(campaignId, { clearStatus: true });
                this.#assertNoOtherLlm(campaignId, Router.#Bookkeeping.One);
                return this.#store.deleteCampaign(campaignId);
              } finally {
                this.#deletingCampaigns.delete(campaignId);
              }
            });
            if (!deleted) {
              throw this.#createHttpError(Router.#Bookkeeping.StatusNotFound, `Campaign not found: ${campaignId}`);
            }
            this.#sendJson(response, Router.#Bookkeeping.StatusOk, { deleted: true });
            return;
          }
          this.#sendJson(response, 405, { error: 'Method not allowed.' });
          return;
        }

        if (segments.length === 4 && segments[3] === 'characters') {
          if (method === 'GET') {
            this.#requireCampaign(campaignId);
            let includeArchived = false;
            if (searchParams.has('includeArchived')) {
              const rawInclude = searchParams.get('includeArchived');
              if (rawInclude === 'true') {
                includeArchived = true;
              } else if (rawInclude === 'false') {
                includeArchived = false;
              } else {
                throw this.#createHttpError(400, 'includeArchived must be true or false.');
              }
            }
            const limit = this.#parseIntParam(searchParams.get('limit'), {
              name: 'limit',
              min: 1,
              max: 50,
              defaultValue: 25,
            });
            const after = this.#parseCursorParam(searchParams);
            const rawQuery = searchParams.has('q') ? searchParams.get('q') : null;
            if (
              rawQuery !== null &&
              (
                rawQuery.length > SqliteStore.Settings.MaxCharacterQueryLength ||
                SqliteStore.Settings.ControlCharPattern.test(rawQuery)
              )
            ) {
              throw this.#createHttpError(
                400,
                `q must be at most ${SqliteStore.Settings.MaxCharacterQueryLength} characters without control characters.`,
              );
            }
            this.#sendJson(
              response,
              200,
              this.#store.listCharacters(campaignId, { includeArchived, limit, after, query: rawQuery }),
            );
            return;
          }
          if (method === 'POST') {
            this.#requireCampaign(campaignId);
            const body = await Security.readJsonBody(request);
            this.#assertAllowedKeys(
              body,
              [
                'slug',
                'name',
                'aliases',
                'isPlayer',
                'tier',
                'modelOverride',
                'card',
                SqliteStore.Settings.GlossaryFieldNames.KnowledgeDomains,
                SqliteStore.Settings.CharacterRelationFields.KnownGlossaryIds,
                SqliteStore.Settings.CharacterRelationFields.KnownHiddenFeatureCharacterIds,
                'avatarToken',
                'avatarInitials',
                'archived',
                SqliteStore.Settings.SourceTemplateIdField,
              ],
              'character',
            );
            this.#assertCharacterIdentity(body);
            if (body.isPlayer === true && body.archived === true) {
              throw this.#createHttpError(400, 'Archived character cannot be marked as active player.');
            }
            const createWarnings = await this.#checkModelOverride(request, response, {
              characterName: typeof body.name === 'string' && body.name.trim().length > 0
                ? body.name.trim()
                : Router.#NewCharacterName,
              storedOverride: null,
              body,
            });
            this.#requireIdleCampaign(campaignId);

            const created = await this.#withCampaignLock(campaignId, { exclusive: true }, async () => {
              await this.#awaitCampaignBookkeeping(campaignId);
              return this.#store.runTransaction(() => {
                if (typeof body.name === 'string' && body.name.trim().length > 0) {
                  this.#store.assertUniqueCharacterName(campaignId, body.name);
                }
                const affectedSubjects = this.#snapshotHiddenFeatureSubjects(
                  campaignId,
                  body.knownHiddenFeatureCharacterIds,
                );
                let character = this.#store.createCharacter(campaignId, body);
                const latestCampaign = this.#store.getCampaign(campaignId);
                if (character.isPlayer && latestCampaign !== null) {
                  if (
                    latestCampaign.playerCharacterId !== null &&
                    latestCampaign.playerCharacterId !== character.id
                  ) {
                    this.#store.updateCharacter(campaignId, latestCampaign.playerCharacterId, { isPlayer: false });
                  }
                  this.#store.updateCampaign(campaignId, { playerCharacterId: character.id });
                }
                character = this.#scribeService.syncCharacterInBook(campaignId, character, CharacterCard.empty());
                character = this.#ensureKnowerSubjectIfNeeded(campaignId, character, affectedSubjects);
                this.#resyncHiddenFeatureSubjects(campaignId, affectedSubjects);
                return { ...character, bookHints: this.#bookHints(campaignId, character) };
              });
            });

            this.#sendJson(response, 201, { ...created, warnings: createWarnings });
            return;
          }
          this.#sendJson(response, 405, { error: 'Method not allowed.' });
          return;
        }

        if (
          segments.length === 6 &&
          segments[3] === 'characters' &&
          segments[4].length > 0 &&
          segments[5] === Router.#Entry.Segment
        ) {
          const characterId = segments[4];
          if (method === 'GET') {
            this.#requireEntryScope(campaignId, characterId, null);
            const limit = this.#parseIntParam(searchParams.get('limit'), Router.#Entry.LimitRule);
            const after = this.#parseCursorParam(searchParams);
            const state = searchParams.has('state') ? searchParams.get('state') : EntryState.Current;
            this.#sendJson(
              response,
              200,
              this.#requireFound(this.#store.listCardEntries(campaignId, characterId, { state, limit, after })),
            );
            return;
          }
          if (method === 'POST') {
            this.#requireEntryScope(campaignId, characterId, null);
            const body = await Security.readJsonBody(request);
            this.#assertAllowedKeys(body, Router.#Entry.CreateKeys, Router.#Entry.Label);
            this.#requireIdleCampaign(campaignId);
            this.#sendJson(
              response,
              201,
              this.#requireFound(this.#store.createCardEntry(campaignId, characterId, body)),
            );
            return;
          }
          this.#sendJson(response, 405, { error: 'Method not allowed.' });
          return;
        }

        if (
          segments.length === 7 &&
          segments[3] === 'characters' &&
          segments[4].length > 0 &&
          segments[5] === Router.#Entry.Segment &&
          segments[6].length > 0
        ) {
          if (method !== 'PATCH') {
            this.#sendJson(response, 405, { error: 'Method not allowed.' });
            return;
          }
          this.#requireEntryScope(campaignId, segments[4], segments[6]);
          const body = await Security.readJsonBody(request);
          this.#assertAllowedKeys(body, Router.#Entry.EditKeys, Router.#Entry.Label);
          this.#requireIdleCampaign(campaignId);
          this.#sendJson(
            response,
            200,
            this.#requireFound(this.#store.editCardEntry(campaignId, segments[4], segments[6], body)),
          );
          return;
        }

        if (
          segments.length === 8 &&
          segments[3] === 'characters' &&
          segments[4].length > 0 &&
          segments[5] === Router.#Entry.Segment &&
          segments[6].length > 0 &&
          segments[7] === Router.#Entry.History
        ) {
          if (method !== 'GET') {
            this.#sendJson(response, 405, { error: 'Method not allowed.' });
            return;
          }
          this.#requireEntryScope(campaignId, segments[4], segments[6]);
          const limit = this.#parseIntParam(searchParams.get('limit'), Router.#Entry.LimitRule);
          const after = this.#parseCursorParam(searchParams);
          this.#sendJson(
            response,
            200,
            this.#requireFound(this.#store.listCardEntryHistory(campaignId, segments[4], segments[6], { limit, after })),
          );
          return;
        }

        if (
          segments.length === 8 &&
          segments[3] === 'characters' &&
          segments[4].length > 0 &&
          segments[5] === Router.#Entry.Segment &&
          segments[6].length > 0 &&
          Router.#Entry.Decisions.has(segments[7])
        ) {
          if (method !== 'POST') {
            this.#sendJson(response, 405, { error: 'Method not allowed.' });
            return;
          }
          this.#requireEntryScope(campaignId, segments[4], segments[6]);
          const body = await Security.readJsonBody(request, { allowEmpty: true });
          this.#assertAllowedKeys(body, Router.#Entry.NoKeys, Router.#Entry.Label);
          this.#requireIdleCampaign(campaignId);
          let entry;
          if (segments[7] === Router.#Entry.Retire) {
            entry = this.#store.retireCardEntry(campaignId, segments[4], segments[6]);
          } else if (segments[7] === Router.#Entry.Restore) {
            entry = this.#store.restoreCardEntry(campaignId, segments[4], segments[6]);
          } else {
            entry = this.#store.keepCardEntry(campaignId, segments[4], segments[6]);
          }
          this.#sendJson(response, 200, this.#requireFound(entry));
          return;
        }

        if (segments.length === 4 && segments[3] === Router.#Brain.Segment) {
          if (method !== 'GET') {
            this.#sendJson(response, Router.#Brain.Status.MethodNotAllowed, { error: Router.#Brain.Messages.MethodNotAllowed });
            return;
          }
          this.#requireEnsembleCampaign(campaignId);
          this.#sendJson(response, Router.#Brain.Status.Ok, this.#brainRoundService.status(campaignId));
          return;
        }

        if (segments.length === 5 && segments[3] === Router.#Brain.Segment && segments[4] === Router.#Brain.Characters) {
          if (method !== 'GET') {
            this.#sendJson(response, Router.#Brain.Status.MethodNotAllowed, { error: Router.#Brain.Messages.MethodNotAllowed });
            return;
          }
          this.#requireEnsembleCampaign(campaignId);
          const limit = this.#parseIntParam(searchParams.get(Router.#Entry.LimitRule.name), Router.#Entry.LimitRule);
          const after = this.#parseCursorParam(searchParams);
          this.#sendJson(
            response,
            Router.#Brain.Status.Ok,
            this.#store.listBrainCharacters(campaignId, { limit, after }),
          );
          return;
        }

        if (
          segments.length === 7 &&
          segments[3] === Router.#Brain.Segment &&
          segments[4] === Router.#Brain.Characters &&
          segments[5].length > 0 &&
          segments[6] === Router.#Brain.Summaries
        ) {
          if (method !== 'GET') {
            this.#sendJson(response, Router.#Brain.Status.MethodNotAllowed, { error: Router.#Brain.Messages.MethodNotAllowed });
            return;
          }
          this.#requireEnsembleCampaign(campaignId);
          const limit = this.#parseIntParam(searchParams.get(Router.#Entry.LimitRule.name), Router.#Entry.LimitRule);
          const after = this.#parseCursorParam(searchParams);
          this.#sendJson(
            response,
            Router.#Brain.Status.Ok,
            this.#requireFound(this.#store.listBrainSummaries(campaignId, segments[5], { limit, after })),
          );
          return;
        }

        if (segments.length === 5 && segments[3] === Router.#Brain.Segment && segments[4] === Router.#Brain.Proposals) {
          if (method !== 'GET') {
            this.#sendJson(response, Router.#Brain.Status.MethodNotAllowed, { error: Router.#Brain.Messages.MethodNotAllowed });
            return;
          }
          this.#requireEnsembleCampaign(campaignId);
          const limit = this.#parseIntParam(searchParams.get(Router.#Entry.LimitRule.name), Router.#Entry.LimitRule);
          const after = this.#parseCursorParam(searchParams);
          this.#sendJson(
            response,
            Router.#Brain.Status.Ok,
            this.#store.listPendingBrainProposals(campaignId, { limit, after }),
          );
          return;
        }

        if (
          segments.length === 6 &&
          segments[3] === Router.#Brain.Segment &&
          segments[4] === Router.#Brain.Proposals &&
          segments[5] === Router.#Brain.AcceptAll
        ) {
          if (method !== 'POST') {
            this.#sendJson(response, Router.#Brain.Status.MethodNotAllowed, { error: Router.#Brain.Messages.MethodNotAllowed });
            return;
          }
          this.#requireEnsembleCampaign(campaignId);
          const body = await Security.readJsonBody(request, { allowEmpty: true });
          this.#assertAllowedKeys(body, Router.#Brain.AcceptAllKeys, Router.#Brain.AcceptAllLabel);
          if (!this.#isDistinctIdList(body.proposalIds)) {
            throw this.#createHttpError(Router.#Brain.Status.BadRequest, Router.#Brain.Messages.ProposalIdsShape);
          }
          this.#requireIdleCampaign(campaignId);
          const acceptedAll = await this.#withCampaignLock(campaignId, { exclusive: true }, async () => {
            await this.#awaitCampaignBookkeeping(campaignId);
            return this.#store.acceptAllBrainProposals(campaignId, { proposalIds: body.proposalIds });
          });
          this.#sendJson(response, Router.#Brain.Status.Ok, acceptedAll);
          return;
        }

        if (
          segments.length === 7 &&
          segments[3] === Router.#Brain.Segment &&
          segments[4] === Router.#Brain.Proposals &&
          segments[5].length > 0 &&
          segments[6] === Router.#Brain.Accept
        ) {
          if (method !== 'POST') {
            this.#sendJson(response, Router.#Brain.Status.MethodNotAllowed, { error: Router.#Brain.Messages.MethodNotAllowed });
            return;
          }
          this.#requireEnsembleCampaign(campaignId);
          const body = await Security.readJsonBody(request, { allowEmpty: true });
          this.#assertAllowedKeys(body, Router.#Brain.AcceptKeys, Router.#Brain.AcceptLabel);
          if (body.text !== undefined && typeof body.text !== Router.#WorldState.StringType) {
            throw this.#createHttpError(Router.#Brain.Status.BadRequest, Router.#Brain.Messages.TextType);
          }
          if (body.bond !== undefined && typeof body.bond !== Router.#WorldState.StringType) {
            throw this.#createHttpError(Router.#Brain.Status.BadRequest, Router.#Brain.Messages.BondType);
          }
          if (body.temperature !== undefined && typeof body.temperature !== Router.#WorldState.StringType) {
            throw this.#createHttpError(Router.#Brain.Status.BadRequest, Router.#Brain.Messages.TemperatureType);
          }
          this.#requireIdleCampaign(campaignId);
          const accepted = await this.#withCampaignLock(campaignId, { exclusive: true }, async () => {
            await this.#awaitCampaignBookkeeping(campaignId);
            return this.#requireFound(this.#store.acceptBrainProposal(
              campaignId,
              segments[5],
              {
                text: body.text === undefined ? null : body.text,
                bond: body.bond === undefined ? null : body.bond,
                temperature: body.temperature === undefined ? null : body.temperature,
              },
            ));
          });
          this.#sendJson(response, Router.#Brain.Status.Ok, accepted);
          return;
        }

        if (
          segments.length === 7 &&
          segments[3] === Router.#Brain.Segment &&
          segments[4] === Router.#Brain.Proposals &&
          segments[5].length > 0 &&
          segments[6] === Router.#Brain.Drop
        ) {
          if (method !== 'POST') {
            this.#sendJson(response, Router.#Brain.Status.MethodNotAllowed, { error: Router.#Brain.Messages.MethodNotAllowed });
            return;
          }
          this.#requireEnsembleCampaign(campaignId);
          const body = await Security.readJsonBody(request, { allowEmpty: true });
          this.#assertAllowedKeys(body, Router.#Brain.NoKeys, Router.#Brain.DropLabel);
          this.#requireIdleCampaign(campaignId);
          const dropped = await this.#withCampaignLock(campaignId, { exclusive: true }, async () => {
            await this.#awaitCampaignBookkeeping(campaignId);
            return this.#requireFound(this.#store.dropBrainProposal(campaignId, segments[5]));
          });
          this.#sendJson(response, Router.#Brain.Status.Ok, dropped);
          return;
        }

        if (segments.length === 5 && segments[3] === Router.#Brain.Segment && segments[4] === Router.#Brain.Review) {
          if (method !== 'GET') {
            this.#sendJson(response, Router.#Brain.Status.MethodNotAllowed, { error: Router.#Brain.Messages.MethodNotAllowed });
            return;
          }
          this.#requireEnsembleCampaign(campaignId);
          const limit = this.#parseIntParam(searchParams.get(Router.#Entry.LimitRule.name), Router.#Entry.LimitRule);
          const after = this.#parseCursorParam(searchParams);
          this.#sendJson(
            response,
            Router.#Brain.Status.Ok,
            this.#store.listEntriesNeedingReview(campaignId, { limit, after }),
          );
          return;
        }

        if (segments.length === 5 && segments[3] === Router.#Brain.Segment && segments[4] === Router.#Brain.Rounds) {
          if (method !== 'POST') {
            this.#sendJson(response, Router.#Brain.Status.MethodNotAllowed, { error: Router.#Brain.Messages.MethodNotAllowed });
            return;
          }
          this.#requireEnsembleCampaign(campaignId);
          const body = await Security.readJsonBody(request, { allowEmpty: true });
          this.#assertAllowedKeys(body, Router.#Brain.RoundKeys, Router.#Brain.RoundLabel);
          const hasCharacterIds = body.characterIds !== undefined;
          if (hasCharacterIds && !this.#isDistinctIdList(body.characterIds)) {
            throw this.#createHttpError(Router.#Brain.Status.BadRequest, Router.#Brain.Messages.CharacterIdsShape);
          }
          const characterIds = hasCharacterIds ? body.characterIds : null;
          this.#brainRoundService.plan({ campaignId, characterIds });

          await this.#withCampaignLock(campaignId, { exclusive: false }, async () => {
            await this.#runSseStream(request, response, async (signal, emit) => {
              await this.#awaitCampaignBookkeeping(campaignId, { signal });
              return await this.#brainRoundService.run({
                campaignId,
                characterIds,
                signal,
                emit: async (eventName, payload) => {
                  await emit({ event: eventName, data: payload });
                },
              });
            }, { sendTurnDone: false, campaignId });
          });
          return;
        }

        if (
          segments.length === Router.#Avatar.SegmentCountAvatar &&
          segments[Router.#Avatar.CharactersSegmentIndex] === Router.#Avatar.CharactersSegment &&
          segments[Router.#Avatar.CharacterIdIndex].length > Router.#Avatar.Zero &&
          segments[Router.#Avatar.AvatarSegmentIndex] === Router.#Avatar.Segment
        ) {
          const characterId = segments[Router.#Avatar.CharacterIdIndex];
          if (method === Router.#Avatar.MethodGet) {
            this.#requireCampaign(campaignId);
            const character = this.#store.getCharacter(campaignId, characterId);
            if (character === null) {
              throw this.#createHttpError(
                Router.#Avatar.StatusNotFound,
                Router.#Avatar.Messages.characterNotFound(characterId),
              );
            }
            const avatar = this.#store.getCharacterAvatar(campaignId, characterId);
            if (avatar === null) {
              throw this.#createHttpError(
                Router.#Avatar.StatusNotFound,
                Router.#Avatar.Messages.avatarNotFound(characterId),
              );
            }
            this.#sendAvatarBlob(request, response, {
              entityId: character.id,
              avatar,
              searchParams,
            });
            return;
          }
          if (method === Router.#Avatar.MethodPut) {
            this.#requireCampaign(campaignId);
            const existingCharacter = this.#store.getCharacter(campaignId, characterId);
            if (existingCharacter === null) {
              throw this.#createHttpError(
                Router.#Avatar.StatusNotFound,
                Router.#Avatar.Messages.characterNotFound(characterId),
              );
            }
            const upload = await this.#readValidatedAvatarUpload(request);
            const updatedCharacter = this.#store.upsertCharacterAvatar(campaignId, characterId, upload);
            if (updatedCharacter === null) {
              throw this.#createHttpError(
                Router.#Avatar.StatusNotFound,
                Router.#Avatar.Messages.characterNotFound(characterId),
              );
            }
            this.#sendJson(response, Router.#Avatar.StatusOk, { character: updatedCharacter });
            return;
          }
          if (method === Router.#Avatar.MethodDelete) {
            this.#requireCampaign(campaignId);
            const updatedCharacter = this.#store.deleteCharacterAvatar(campaignId, characterId);
            if (updatedCharacter === null) {
              throw this.#createHttpError(
                Router.#Avatar.StatusNotFound,
                Router.#Avatar.Messages.characterNotFound(characterId),
              );
            }
            this.#sendJson(response, Router.#Avatar.StatusOk, { character: updatedCharacter });
            return;
          }
          this.#sendJson(response, Router.#Avatar.StatusMethodNotAllowed, {
            error: Router.#Avatar.Messages.MethodNotAllowed,
          });
          return;
        }

        if (
          segments.length === Router.#Avatar.SegmentCountGenerate &&
          segments[Router.#Avatar.CharactersSegmentIndex] === Router.#Avatar.CharactersSegment &&
          segments[Router.#Avatar.CharacterIdIndex].length > Router.#Avatar.Zero &&
          segments[Router.#Avatar.AvatarSegmentIndex] === Router.#Avatar.Segment &&
          segments[Router.#Avatar.GenerateSegmentIndex] === Router.#Avatar.GenerateSegment
        ) {
          if (method !== Router.#Avatar.MethodPost) {
            this.#sendJson(response, Router.#Avatar.StatusMethodNotAllowed, {
              error: Router.#Avatar.Messages.MethodNotAllowed,
            });
            return;
          }
          const campaign = this.#requireCampaign(campaignId);
          const characterId = segments[Router.#Avatar.CharacterIdIndex];
          const character = this.#store.getCharacter(campaignId, characterId);
          if (character === null) {
            throw this.#createHttpError(
              Router.#Avatar.StatusNotFound,
              Router.#Avatar.Messages.characterNotFound(characterId),
            );
          }
          const generated = await this.#generateAvatarImage(request, response, {
            campaignId,
            campaignTitle: campaign.title,
            characterName: character.name,
          });
          this.#sendJson(response, Router.#Avatar.StatusOk, generated);
          return;
        }

        if (
          segments.length === Router.#Library.SegmentCountSaveCharacter &&
          segments[Router.#Library.CampaignActionIndex] === Router.#Avatar.CharactersSegment &&
          segments[Router.#Library.CharacterIdIndex].length > Router.#Library.Zero &&
          segments[Router.#Library.CharacterActionIndex] === Router.#Library.SaveToLibrarySegment
        ) {
          if (method !== Router.#Solo.Method.Post) {
            this.#sendMethodNotAllowed(response);
            return;
          }
          const characterId = segments[Router.#Library.CharacterIdIndex];
          this.#requireCampaign(campaignId);
          const character = this.#store.getCharacter(campaignId, characterId);
          if (character === null) {
            throw this.#createHttpError(
              Router.#Avatar.StatusNotFound,
              Router.#Avatar.Messages.characterNotFound(characterId),
            );
          }
          const body = await Security.readJsonBody(request, { allowEmpty: true });
          this.#assertAllowedKeys(
            body,
            LibraryStore.Settings.SaveCharacterOptionsKeys,
            Router.#Library.Label.SaveCharacterTemplate,
          );
          const characterTemplate = this.#store.saveCharacterTemplateFromCampaign(campaignId, characterId, body);
          if (characterTemplate === null) {
            throw this.#createHttpError(
              Router.#Avatar.StatusNotFound,
              Router.#Avatar.Messages.characterNotFound(characterId),
            );
          }
          this.#sendJson(response, Router.#Library.Status.Created, { characterTemplate });
          return;
        }

        if (
          segments.length === Router.#Library.SegmentCountSaveWorld &&
          segments[Router.#Library.CampaignActionIndex] === Router.#Library.SaveAsWorldTemplateSegment
        ) {
          if (method !== Router.#Solo.Method.Post) {
            this.#sendMethodNotAllowed(response);
            return;
          }
          this.#requireCampaign(campaignId);
          const body = await Security.readJsonBody(request);
          this.#assertAllowedKeys(
            body,
            LibraryStore.Settings.SaveWorldOptionsKeys,
            Router.#Library.Label.SaveWorldTemplate,
          );
          const template = this.#store.saveWorldTemplateFromCampaign(campaignId, body);
          if (template === null) {
            throw this.#createHttpError(
              Router.#Solo.Status.NotFound,
              Router.#Solo.Messages.campaignNotFound(campaignId),
            );
          }
          this.#sendJson(response, Router.#Library.Status.Created, { template });
          return;
        }

        if (segments.length === 5 && segments[3] === 'characters' && segments[4].length > 0) {
          const characterId = segments[4];
          if (method === 'GET') {
            this.#requireCampaign(campaignId);
            const character = this.#store.getCharacter(campaignId, characterId);
            if (character === null) {
              throw this.#createHttpError(404, `Character not found: ${characterId}`);
            }
            this.#sendJson(response, 200, { ...character, bookHints: this.#bookHints(campaignId, character) });
            return;
          }
          if (method === 'PATCH') {
            this.#requireCampaign(campaignId);
            const existingCharacter = this.#store.getCharacter(campaignId, characterId);
            if (existingCharacter === null) {
              throw this.#createHttpError(404, `Character not found: ${characterId}`);
            }
            const body = await Security.readJsonBody(request);
            this.#assertAllowedKeys(
              body,
              [
                'slug',
                'name',
                'aliases',
                'isPlayer',
                'tier',
                'modelOverride',
                'card',
                SqliteStore.Settings.GlossaryFieldNames.KnowledgeDomains,
                SqliteStore.Settings.CharacterRelationFields.KnownGlossaryIds,
                SqliteStore.Settings.CharacterRelationFields.KnownHiddenFeatureCharacterIds,
                'avatarToken',
                'avatarInitials',
                'archived',
              ],
              'character',
            );
            this.#assertCharacterIdentity(body);
            if (body.isPlayer !== undefined && typeof body.isPlayer !== 'boolean') {
              throw this.#createHttpError(400, 'isPlayer must be a boolean.');
            }
            if (body.archived !== undefined && typeof body.archived !== 'boolean') {
              throw this.#createHttpError(400, 'archived must be a boolean.');
            }
            const updateWarnings = await this.#checkModelOverride(request, response, {
              characterName: typeof body.name === 'string' && body.name.trim().length > 0
                ? body.name.trim()
                : existingCharacter.name,
              storedOverride: existingCharacter.modelOverride,
              body,
            });
            this.#requireIdleCampaign(campaignId);

            const updated = await this.#withCampaignLock(campaignId, { exclusive: true }, async () => {
              await this.#awaitCampaignBookkeeping(campaignId);
              return this.#store.runTransaction(() => {
                const freshExisting = this.#store.getCharacter(campaignId, characterId);
                if (freshExisting === null) {
                  throw this.#createHttpError(404, `Character not found: ${characterId}`);
                }
                const willBeArchived =
                  body.archived === true || (freshExisting.archived === true && body.archived !== false);
                if (body.isPlayer === true && willBeArchived) {
                  throw this.#createHttpError(400, 'Archived character cannot be marked as active player.');
                }
                const effectivePatch = body.archived === true && freshExisting.isPlayer === true
                  ? { ...body, isPlayer: false }
                  : body;

                let affectedSubjects = [];
                if (Array.isArray(body.knownHiddenFeatureCharacterIds)) {
                  const previousSubjectIds = new Set(freshExisting.knownHiddenFeatureCharacterIds);
                  const nextSubjectIds = new Set();
                  for (const candidateId of body.knownHiddenFeatureCharacterIds) {
                    if (
                      typeof candidateId === SqliteStore.Settings.StringType &&
                      candidateId.trim().length > Router.#Solo.Zero
                    ) {
                      nextSubjectIds.add(candidateId.trim());
                    }
                  }
                  const changedSubjectIds = [];
                  for (const previousId of previousSubjectIds) {
                    if (!nextSubjectIds.has(previousId)) {
                      changedSubjectIds.push(previousId);
                    }
                  }
                  for (const nextId of nextSubjectIds) {
                    if (!previousSubjectIds.has(nextId)) {
                      changedSubjectIds.push(nextId);
                    }
                  }
                  affectedSubjects = this.#snapshotHiddenFeatureSubjects(campaignId, changedSubjectIds);
                }

                let character = this.#store.updateCharacter(campaignId, characterId, effectivePatch);
                if (character === null) {
                  throw this.#createHttpError(404, `Character not found: ${characterId}`);
                }
                const latestCampaign = this.#store.getCampaign(campaignId);
                if (character.isPlayer && latestCampaign !== null) {
                  if (
                    latestCampaign.playerCharacterId !== null &&
                    latestCampaign.playerCharacterId !== character.id
                  ) {
                    this.#store.updateCharacter(campaignId, latestCampaign.playerCharacterId, { isPlayer: false });
                  }
                  if (latestCampaign.playerCharacterId !== character.id) {
                    this.#store.updateCampaign(campaignId, { playerCharacterId: character.id });
                  }
                } else if (!character.isPlayer && latestCampaign !== null && latestCampaign.playerCharacterId === character.id) {
                  this.#store.updateCampaign(campaignId, { playerCharacterId: null });
                }
                const isUnarchiving = freshExisting.archived === true && body.archived === false;
                if (isUnarchiving && character.knownHiddenFeatureCharacterIds.length > Router.#Solo.Zero) {
                  const alreadyAffectedIds = new Set(affectedSubjects.map((snapshot) => snapshot.id));
                  for (const linkedSubjectId of character.knownHiddenFeatureCharacterIds) {
                    if (alreadyAffectedIds.has(linkedSubjectId)) {
                      continue;
                    }
                    const linkedSubject = this.#store.getCharacter(campaignId, linkedSubjectId);
                    if (linkedSubject !== null) {
                      const priorKnowers = linkedSubject.card.hiddenFeaturesKnownBy.filter(
                        (knowerId) => knowerId !== character.id,
                      );
                      affectedSubjects.push({
                        id: linkedSubject.id,
                        beforeCard: new CharacterCard({
                          ...linkedSubject.card.toObject(),
                          hiddenFeaturesKnownBy: priorKnowers,
                        }),
                      });
                      alreadyAffectedIds.add(linkedSubject.id);
                    }
                  }
                }
                character = this.#scribeService.syncCharacterInBook(campaignId, character, freshExisting.card);
                character = this.#ensureKnowerSubjectIfNeeded(campaignId, character, affectedSubjects);
                this.#resyncHiddenFeatureSubjects(campaignId, affectedSubjects);
                return { ...character, bookHints: this.#bookHints(campaignId, character) };
              });
            });

            this.#sendJson(response, 200, { ...updated, warnings: updateWarnings });
            return;
          }
          if (method === 'DELETE') {
            this.#requireCampaign(campaignId);
            const existingCharacter = this.#store.getCharacter(campaignId, characterId);
            if (existingCharacter === null) {
              throw this.#createHttpError(404, `Character not found: ${characterId}`);
            }
            this.#requireIdleCampaign(campaignId);
            const deleted = await this.#withCampaignLock(campaignId, { exclusive: true }, async () => {
              await this.#awaitCampaignBookkeeping(campaignId);
              return this.#store.runTransaction(() => {
                const freshExisting = this.#store.getCharacter(campaignId, characterId);
                if (freshExisting === null) {
                  return false;
                }
                const affectedSubjects = this.#snapshotHiddenFeatureSubjects(
                  campaignId,
                  freshExisting.knownHiddenFeatureCharacterIds,
                );
                const wasDeleted = this.#store.deleteCharacter(campaignId, characterId);
                if (!wasDeleted) {
                  return false;
                }
                this.#resyncHiddenFeatureSubjects(campaignId, affectedSubjects);
                return true;
              });
            });
            if (!deleted) {
              throw this.#createHttpError(404, `Character not found: ${characterId}`);
            }
            this.#sendJson(response, 200, { deleted: true });
            return;
          }
          this.#sendJson(response, 405, { error: 'Method not allowed.' });
          return;
        }

        if (
          segments.length === Router.#SceneImages.SegmentCountAction &&
          segments[Router.#SceneImages.SegmentIndex] === Router.#SceneImages.Segment &&
          segments[Router.#SceneImages.ActionSegmentIndex] === Router.#SceneImages.DraftSegment
        ) {
          if (method !== Router.#Avatar.MethodPost) {
            this.#sendJson(response, Router.#SceneImages.Status.MethodNotAllowed, {
              error: Router.#SceneImages.Messages.MethodNotAllowed,
            });
            return;
          }
          this.#requireCampaign(campaignId);
          this.#requireSceneImageGenerationReady();
          const body = await Security.readJsonBody(request, { allowEmpty: true });
          this.#assertAllowedKeys(body, Router.#SceneImages.DraftKeys, Router.#SceneImages.Label.Draft);
          try {
            const drafted = await this.#withCampaignLock(campaignId, { exclusive: false }, async () => {
              return await this.#runWithAbortController(request, response, async (signal) => {
                return await this.#sceneImageService.draftPrompt({
                  campaignId,
                  userFocus: body.userFocus,
                  safeFraming: body.safeFraming,
                  stylePreset: body.stylePreset,
                  customStyle: body.customStyle,
                  aspectRatio: body.aspectRatio,
                  promptModelOverride: body.promptModelOverride,
                  signal,
                });
              });
            });
            this.#sendJson(response, Router.#SceneImages.Status.Ok, drafted);
          } catch (draftError) {
            if (this.#handleSceneImageRefusal(response, draftError, extraSecrets)) {
              return;
            }
            throw draftError;
          }
          return;
        }

        if (
          segments.length === Router.#SceneImages.SegmentCountAction &&
          segments[Router.#SceneImages.SegmentIndex] === Router.#SceneImages.Segment &&
          segments[Router.#SceneImages.ActionSegmentIndex] === Router.#SceneImages.RenderSegment
        ) {
          if (method !== Router.#Avatar.MethodPost) {
            this.#sendJson(response, Router.#SceneImages.Status.MethodNotAllowed, {
              error: Router.#SceneImages.Messages.MethodNotAllowed,
            });
            return;
          }
          this.#requireCampaign(campaignId);
          this.#requireSceneImageGenerationReady();
          const body = await Security.readJsonBody(request);
          this.#assertAllowedKeys(body, Router.#SceneImages.RenderKeys, Router.#SceneImages.Label.Render);
          try {
            const rendered = await this.#withCampaignLock(campaignId, { exclusive: false }, async () => {
              return await this.#runWithAbortController(request, response, async (signal) => {
                return await this.#sceneImageService.renderImage({
                  campaignId,
                  prompt: body.prompt,
                  stylePreset: body.stylePreset,
                  customStyle: body.customStyle,
                  aspectRatio: body.aspectRatio,
                  imageModel: body.imageModel,
                  referenceCharacterIds: body.referenceCharacterIds,
                  previousSceneImageId: body.previousSceneImageId,
                  signal,
                });
              });
            });
            this.#sendJson(response, Router.#SceneImages.Status.Ok, rendered);
          } catch (renderError) {
            if (this.#handleSceneImageRefusal(response, renderError, extraSecrets)) {
              return;
            }
            throw renderError;
          }
          return;
        }

        if (
          segments.length === Router.#SceneImages.SegmentCountCollection &&
          segments[Router.#SceneImages.SegmentIndex] === Router.#SceneImages.Segment
        ) {
          if (method === Router.#Avatar.MethodGet) {
            for (const paramName of searchParams.keys()) {
              if (!Router.#SceneImages.ListQueryParamSet.has(paramName)) {
                throw this.#createHttpError(
                  Router.#SceneImages.Status.BadRequest,
                  Router.#SceneImages.Messages.unknownQueryParam(paramName),
                );
              }
            }
            const limit = this.#parseIntParam(
              searchParams.get(Router.#SceneImages.Param.Limit),
              Router.#SceneImages.LimitRule,
            );
            const rawBeforeId = searchParams.get(Router.#SceneImages.Param.BeforeId);
            let beforeId = null;
            if (rawBeforeId !== null) {
              const trimmedBeforeId = rawBeforeId.trim();
              if (trimmedBeforeId.length === Router.#SceneImages.Zero) {
                throw this.#createHttpError(
                  Router.#SceneImages.Status.BadRequest,
                  Router.#SceneImages.Messages.InvalidBeforeId,
                );
              }
              beforeId = trimmedBeforeId;
            }
            const sceneNumber = this.#parseIntParam(
              searchParams.get(Router.#SceneImages.Param.SceneNumber),
              Router.#SceneImages.SceneNumberRule,
            );
            const page = await this.#withCampaignLock(campaignId, { exclusive: false }, async () => {
              this.#requireCampaign(campaignId);
              return this.#store.listSceneImages(campaignId, { limit, beforeId, sceneNumber });
            });
            this.#sendJson(response, Router.#SceneImages.Status.Ok, page);
            return;
          }
          if (method === Router.#Avatar.MethodPost) {
            const body = await Security.readJsonBody(request, {
              maxBytes: Router.#SceneImages.PutMaxBodyBytes,
            });
            this.#assertAllowedKeys(
              body,
              SqliteStore.Settings.SceneImageCreateKeys,
              Router.#SceneImages.Label.Create,
            );
            const sceneImage = await this.#withCampaignLock(campaignId, { exclusive: true }, async () => {
              this.#requireCampaign(campaignId);
              return this.#store.createSceneImage(campaignId, body);
            });
            this.#sendJson(response, Router.#SceneImages.Status.Created, { sceneImage });
            return;
          }
          this.#sendJson(response, Router.#SceneImages.Status.MethodNotAllowed, {
            error: Router.#SceneImages.Messages.MethodNotAllowed,
          });
          return;
        }

        if (
          segments.length === Router.#SceneImages.SegmentCountItem &&
          segments[Router.#SceneImages.SegmentIndex] === Router.#SceneImages.Segment &&
          segments[Router.#SceneImages.ItemIdIndex].length > Router.#SceneImages.Zero
        ) {
          const imageId = segments[Router.#SceneImages.ItemIdIndex];
          if (method === Router.#Avatar.MethodPut) {
            const body = await Security.readJsonBody(request, {
              maxBytes: Router.#SceneImages.PutMaxBodyBytes,
            });
            this.#assertAllowedKeys(
              body,
              SqliteStore.Settings.SceneImageUpdateKeys,
              Router.#SceneImages.Label.Update,
            );
            const updatedSceneImage = await this.#withCampaignLock(campaignId, { exclusive: true }, async () => {
              this.#requireCampaign(campaignId);
              return this.#store.updateSceneImage(campaignId, imageId, body);
            });
            if (updatedSceneImage === null) {
              throw this.#createHttpError(
                Router.#SceneImages.Status.NotFound,
                Router.#SceneImages.Messages.notFound(imageId),
              );
            }
            this.#sendJson(response, Router.#SceneImages.Status.Ok, { sceneImage: updatedSceneImage });
            return;
          }
          if (method === Router.#Avatar.MethodDelete) {
            const deleted = await this.#withCampaignLock(campaignId, { exclusive: true }, async () => {
              this.#requireCampaign(campaignId);
              return this.#store.deleteSceneImage(campaignId, imageId);
            });
            if (!deleted) {
              throw this.#createHttpError(
                Router.#SceneImages.Status.NotFound,
                Router.#SceneImages.Messages.notFound(imageId),
              );
            }
            this.#sendJson(response, Router.#SceneImages.Status.Ok, { deleted: true, id: imageId });
            return;
          }
          this.#sendJson(response, Router.#SceneImages.Status.MethodNotAllowed, {
            error: Router.#SceneImages.Messages.MethodNotAllowed,
          });
          return;
        }

        if (
          segments.length === Router.#SceneImages.SegmentCountFile &&
          segments[Router.#SceneImages.SegmentIndex] === Router.#SceneImages.Segment &&
          segments[Router.#SceneImages.ItemIdIndex].length > Router.#SceneImages.Zero &&
          segments[Router.#SceneImages.FileSegmentIndex] === Router.#SceneImages.FileSegment
        ) {
          if (method !== Router.#Avatar.MethodGet) {
            this.#sendJson(response, Router.#SceneImages.Status.MethodNotAllowed, {
              error: Router.#SceneImages.Messages.MethodNotAllowed,
            });
            return;
          }
          const imageId = segments[Router.#SceneImages.ItemIdIndex];
          const imageFile = await this.#withCampaignLock(campaignId, { exclusive: false }, async () => {
            this.#requireCampaign(campaignId);
            return this.#store.getSceneImageFile(campaignId, imageId);
          });
          if (imageFile === null) {
            throw this.#createHttpError(
              Router.#SceneImages.Status.NotFound,
              Router.#SceneImages.Messages.notFound(imageId),
            );
          }
          this.#sendAvatarBlob(request, response, {
            entityId: imageFile.id,
            avatar: imageFile,
            searchParams,
            etagPrefix: Router.#SceneImages.ETagPrefix,
          });
          return;
        }

        if (
          segments.length === Router.#Bookkeeping.SegmentCount &&
          segments[Router.#Bookkeeping.RouteSegmentIndex] === Router.#Bookkeeping.Segment
        ) {
          if (method !== Router.#Bookkeeping.MethodGet) {
            this.#sendJson(response, Router.#Bookkeeping.StatusMethodNotAllowed, {
              error: Router.#Bookkeeping.MethodNotAllowedMessage,
            });
            return;
          }
          this.#requireCampaign(campaignId);
          const status = typeof this.#turnEngine.getBookkeepingStatus === Router.#Bookkeeping.FunctionType
            ? this.#turnEngine.getBookkeepingStatus(campaignId)
            : Router.#Bookkeeping.DefaultIdleStatus;
          const lastError = typeof status.lastError === Router.#Bookkeeping.StringType
            ? this.#redactMessage(status.lastError)
            : null;
          this.#sendJson(response, Router.#Bookkeeping.StatusOk, {
            pending: Boolean(status.pending),
            lastCompletedSeq: status.lastCompletedSeq,
            lastError,
          });
          return;
        }

        if (segments.length === 4 && segments[3] === 'turns') {
          if (method === 'GET') {
            this.#requireCampaign(campaignId);
            const limit = this.#parseIntParam(searchParams.get('limit'), {
              name: 'limit',
              min: 1,
              max: 50,
              defaultValue: 50,
            });
            const beforeSeq = this.#parseIntParam(searchParams.get('beforeSeq'), {
              name: 'beforeSeq',
              min: 1,
              max: Number.MAX_SAFE_INTEGER,
              defaultValue: null,
            });
            this.#sendJson(response, 200, this.#store.listTurns(campaignId, { limit, beforeSeq }));
            return;
          }
          if (method === Router.#Turn.MethodPost) {
            const campaign = this.#requireCampaign(campaignId);
            const body = await Security.readJsonBody(request);
            if (Object.hasOwn(body, Router.#Turn.NarrationKey)) {
              throw this.#createHttpError(400, Router.#Turn.NarrationRemovedMessage);
            }
            this.#assertAllowedKeys(body, Router.#Turn.CreateKeys, Router.#Turn.TurnLabel);

            const continueScene = body.continueScene === undefined ? false : body.continueScene;
            if (typeof continueScene !== Router.#Logging.TypeNames.Boolean) {
              throw this.#createHttpError(Router.#Turn.StatusBadRequest, Router.#Turn.ContinueSceneTypeError);
            }
            const includePlayer = body.includePlayer === undefined ? false : body.includePlayer;
            if (typeof includePlayer !== Router.#Logging.TypeNames.Boolean) {
              throw this.#createHttpError(Router.#Turn.StatusBadRequest, Router.#Turn.IncludePlayerTypeError);
            }
            if (includePlayer && !continueScene) {
              throw this.#createHttpError(
                Router.#Turn.StatusBadRequest,
                Router.#Turn.IncludePlayerRequiresContinueError,
              );
            }

            const mode = body.mode === undefined ? TurnMode.Normal : body.mode;
            TurnMode.label(mode);
            if (continueScene && mode !== TurnMode.Normal) {
              throw this.#createHttpError(Router.#Turn.StatusBadRequest, Router.#Turn.ContinueSceneModeError);
            }
            const rawText = body.text === undefined && (mode === TurnMode.Encounter || continueScene)
              ? Router.#Turn.EmptyText
              : body.text;
            if (typeof rawText !== Router.#Logging.TypeNames.String) {
              throw this.#createHttpError(Router.#Turn.StatusBadRequest, Router.#Turn.TextTypeError);
            }
            if (continueScene && rawText.trim().length > Router.#Bookkeeping.Zero) {
              throw this.#createHttpError(Router.#Turn.StatusBadRequest, Router.#Turn.ContinueSceneTextError);
            }
            const oocNudge = body.oocNudge === undefined ? null : body.oocNudge;
            if (oocNudge !== null && typeof oocNudge !== Router.#Logging.TypeNames.String) {
              throw this.#createHttpError(Router.#Turn.StatusBadRequest, Router.#Turn.OocNudgeTypeError);
            }
            if (!continueScene && !(mode === TurnMode.Encounter && rawText.trim().length === Router.#Bookkeeping.Zero)) {
              this.#readCampaignPlayerMessage(campaign, rawText, mode);
            }

            const profile = CampaignTypeProfile.for(campaign.campaignType);
            this.#assertModelsAvailable(campaignId, this.#turnAvailabilityOptions(campaignId, profile));
            this.#requireIdleCampaign(campaignId);

            await this.#withCampaignLock(campaignId, { exclusive: true }, async () => {
              await this.#runSseStream(request, response, async (signal, emit) => {
                return await this.#turnEngine.runTurn({
                  campaignId,
                  text: rawText,
                  mode,
                  oocNudge,
                  continueScene,
                  includePlayer,
                  signal,
                  emit,
                });
              }, { sendTurnDone: true, campaignId });
            });
            return;
          }
          this.#sendJson(response, 405, { error: Router.#Turn.MethodNotAllowed });
          return;
        }

        if (
          segments.length === 5 &&
          segments[3] === Router.#Turn.Segment &&
          segments[4] === Router.#Turn.PreviewSegment
        ) {
          if (method !== Router.#Turn.MethodPost) {
            this.#sendJson(response, 405, { error: Router.#Turn.MethodNotAllowed });
            return;
          }
          const campaign = this.#requireCampaign(campaignId);
          const body = await Security.readJsonBody(request);
          this.#assertAllowedKeys(body, Router.#Turn.PreviewKeys, Router.#Turn.PreviewLabel);
          if (typeof body.text !== 'string') {
            throw this.#createHttpError(400, Router.#Turn.TextTypeError);
          }
          const flashbackDraft = body.flashbackDraft === undefined ? null : body.flashbackDraft;
          const preview = PlayerMessageReader.formatPreview(
            this.#readCampaignPlayerMessage(campaign, body.text, TurnMode.Normal, { flashbackDraft }),
          );
          this.#sendJson(response, 200, preview);
          return;
        }

        if (
          segments.length === Router.#Flashback.SegmentCount &&
          segments[Router.#Flashback.RouteIndex] === Router.#Flashback.Segment &&
          segments[Router.#Flashback.SubRouteIndex] === Router.#Flashback.StartSegment
        ) {
          const flashbackConfig = Router.#Flashback;
          if (method !== flashbackConfig.MethodPost) {
            this.#sendJson(response, flashbackConfig.Status.MethodNotAllowed, {
              error: flashbackConfig.Messages.MethodNotAllowed,
            });
            return;
          }
          this.#requireCampaign(campaignId);
          const body = await Security.readJsonBody(request);
          this.#assertAllowedKeys(body, flashbackConfig.StartKeys, flashbackConfig.StartLabel);
          this.#requireIdleCampaign(campaignId);
          const started = await this.#withCampaignLock(campaignId, { exclusive: true }, async () => {
            return await this.#runWithAbortController(request, response, async (signal) => {
              return await this.#turnEngine.startFlashback({
                campaignId,
                mode: body.mode,
                povCharacterId: body.povCharacterId,
                eraLabel: body.eraLabel,
                location: body.location,
                castIds: body.castIds,
                initialNpcs: body.initialNpcs,
                signal,
              });
            });
          });
          this.#sendJson(response, flashbackConfig.Status.Ok, started);
          return;
        }

        if (
          segments.length === Router.#Flashback.SegmentCount &&
          segments[Router.#Flashback.RouteIndex] === Router.#Flashback.Segment &&
          segments[Router.#Flashback.SubRouteIndex] === Router.#Flashback.EndSegment
        ) {
          const flashbackConfig = Router.#Flashback;
          if (method !== flashbackConfig.MethodPost) {
            this.#sendJson(response, flashbackConfig.Status.MethodNotAllowed, {
              error: flashbackConfig.Messages.MethodNotAllowed,
            });
            return;
          }
          this.#requireCampaign(campaignId);
          const body = await Security.readJsonBody(request, { allowEmpty: true });
          this.#assertAllowedKeys(body, flashbackConfig.EndKeys, flashbackConfig.EndLabel);
          this.#requireIdleCampaign(campaignId);
          const ended = await this.#withCampaignLock(campaignId, { exclusive: true }, async () => {
            return await this.#runWithAbortController(request, response, async (signal) => {
              return await this.#turnEngine.endFlashback({
                campaignId,
                signal,
              });
            });
          });
          this.#sendJson(response, flashbackConfig.Status.Ok, ended);
          return;
        }

        if (segments.length === 5 && segments[3] === 'turns' && segments[4] === 'regenerate') {
          if (method !== Router.#Turn.MethodPost) {
            this.#sendJson(response, Router.#Turn.StatusMethodNotAllowed, { error: Router.#Turn.MethodNotAllowed });
            return;
          }
          const campaign = this.#requireCampaign(campaignId);
          await Security.readJsonBody(request, { allowEmpty: true });
          const latestRegenerable = this.#store.getLatestRegenerableTurn(campaignId);
          if (latestRegenerable === null) {
            throw this.#createHttpError(Router.#Turn.StatusNotFound, Router.#Turn.NoLatestTurnRegenerateError);
          }
          this.#assertNotFlashbackExitTurn(latestRegenerable);
          const profile = CampaignTypeProfile.for(campaign.campaignType);
          this.#assertModelsAvailable(campaignId, this.#turnAvailabilityOptions(campaignId, profile));
          this.#requireIdleCampaign(campaignId);

          await this.#withCampaignLock(campaignId, { exclusive: true }, async () => {
            await this.#runSseStream(request, response, async (signal, emit) => {
              return await this.#turnEngine.regenerateLastTurn({
                campaignId,
                signal,
                emit,
              });
            }, { sendTurnDone: true, campaignId });
          });
          return;
        }

        if (Router.#isBeatRegenerateRoute(segments)) {
          if (method !== Router.#Turn.MethodPost) {
            this.#sendJson(response, Router.#Turn.StatusMethodNotAllowed, { error: Router.#Turn.MethodNotAllowed });
            return;
          }
          this.#requireCampaign(campaignId);
          await Security.readJsonBody(request, { allowEmpty: true });
          const latestRegenerable = this.#store.getLatestRegenerableTurn(campaignId);
          if (latestRegenerable === null) {
            throw this.#createHttpError(Router.#Turn.StatusNotFound, Router.#Turn.NoLatestTurnRegenerateError);
          }
          this.#assertNotFlashbackExitTurn(latestRegenerable);

          const beatId = segments[Router.#Turn.BeatIdSegmentIndex];
          const targetBeat = latestRegenerable.assistantTurn.beats.find((beat) => beat.id === beatId);
          if (targetBeat === undefined) {
            throw this.#createHttpError(
              Router.#Turn.StatusNotFound,
              `${Router.#Turn.BeatNotFoundPrefix}${beatId}`,
            );
          }

          const isEligibleNarrator = targetBeat.speakerType === SpeakerType.Narrator;
          const isEligibleCast =
            targetBeat.speakerType === SpeakerType.Character &&
            typeof targetBeat.characterId === Router.#Logging.TypeNames.String &&
            targetBeat.characterId.trim().length > Router.#Turn.Zero;
          if (!isEligibleNarrator && !isEligibleCast) {
            throw this.#createHttpError(
              Router.#Turn.StatusConflict,
              TurnEngine.Settings.RegenerateBeatIneligibleError,
            );
          }

          const resolvedModels = CampaignModelSettings.resolveForCampaign(this.#store, campaignId).models;
          let targetModelId;
          let targetModelLabel;
          if (isEligibleNarrator) {
            const composerSlot = CampaignModelSettings.Settings.SlotNames.Composer;
            targetModelId = resolvedModels[composerSlot];
            targetModelLabel = `${Router.#Turn.SlotLabelPrefix}${composerSlot}${Router.#Turn.SlotLabelSuffix}`;
          } else {
            const targetCharacter = this.#store.getCharacter(campaignId, targetBeat.characterId);
            if (targetCharacter === null || targetCharacter.archived === true) {
              throw this.#createHttpError(
                Router.#Turn.StatusConflict,
                `${TurnEngine.Settings.RegenerateBeatArchivedCharPrefix}${targetBeat.speakerName}`,
              );
            }
            const rawOverride = typeof targetCharacter.modelOverride === Router.#Logging.TypeNames.String
              ? targetCharacter.modelOverride.trim()
              : Router.#Turn.EmptyText;
            if (rawOverride.length > Router.#Turn.Zero) {
              targetModelId = rawOverride;
              targetModelLabel = `${targetCharacter.name}${Router.#Turn.OverrideLabelSuffix}`;
            } else {
              targetModelId = resolvedModels[targetCharacter.tier];
              targetModelLabel = `${Router.#Turn.SlotLabelPrefix}${targetCharacter.tier}${Router.#Turn.SlotLabelSuffix}`;
            }
          }

          const blockingMessage =
            typeof this.#modelAvailability.blockingMessageForModel === Router.#Logging.TypeNames.Function
              ? this.#modelAvailability.blockingMessageForModel({
                  modelId: targetModelId,
                  label: targetModelLabel,
                })
              : null;
          if (blockingMessage !== null) {
            throw this.#createHttpError(Router.#Turn.StatusConflict, blockingMessage);
          }
          this.#requireIdleCampaign(campaignId);

          await this.#withCampaignLock(campaignId, { exclusive: true }, async () => {
            await this.#runSseStream(request, response, async (signal, emit) => {
              return await this.#turnEngine.regenerateBeat({
                campaignId,
                beatId,
                signal,
                emit,
              });
            }, { sendTurnDone: true, campaignId });
          });
          return;
        }

        if (
          segments.length === Router.#Solo.CampaignResetRoute.SegmentCount &&
          segments[Router.#Solo.CampaignResetRoute.ResourceIndex] === Router.#Solo.Segment.Reset
        ) {
          if (method !== Router.#Solo.Method.Post) {
            this.#sendMethodNotAllowed(response);
            return;
          }
          this.#requireCampaign(campaignId);
          const body = await Security.readJsonBody(request);
          this.#assertAllowedKeys(body, Router.#Solo.CampaignResetKeys, Router.#Solo.Label.CampaignReset);
          this.#requireIdleCampaign(campaignId);
          if (this.#store.getRunningBrainRound(campaignId) !== null) {
            throw this.#createHttpError(
              Router.#Bookkeeping.StatusConflict,
              TurnEngine.Settings.ResetBrainRunningMessage,
            );
          }
          this.#assertNoOtherLlm(campaignId, Router.#Bookkeeping.Zero);
          const reset = await this.#withCampaignLock(campaignId, { exclusive: true }, async () => {
            this.#assertNoOtherLlm(campaignId, Router.#Bookkeeping.One);
            await this.#abortCampaignBookkeeping(campaignId, { clearStatus: true });
            this.#assertNoOtherLlm(campaignId, Router.#Bookkeeping.One);
            return this.#turnEngine.resetCampaignToTurnOne({ campaignId });
          });
          this.#sendJson(response, Router.#Solo.Status.Ok, reset);
          return;
        }

        if (segments.length === 5 && segments[3] === 'turns' && segments[4] === 'last') {
          if (method !== 'DELETE') {
            this.#sendJson(response, 405, { error: 'Method not allowed.' });
            return;
          }
          this.#requireCampaign(campaignId);
          const latestRegenerable = this.#store.getLatestRegenerableTurn(campaignId);
          if (latestRegenerable === null) {
            throw this.#createHttpError(404, 'No latest turn pair available to delete.');
          }
          this.#requireIdleCampaign(campaignId);
          const deleted = await this.#withCampaignLock(campaignId, { exclusive: true }, async () => {
            await this.#abortCampaignBookkeeping(campaignId);
            return this.#turnEngine.deleteLastTurnPair({ campaignId });
          });
          this.#sendJson(response, 200, deleted);
          return;
        }

        if (segments.length === 5 && segments[3] === 'turns' && segments[4].length > 0) {
          const turnId = segments[4];
          if (method !== 'PATCH') {
            this.#sendJson(response, 405, { error: 'Method not allowed.' });
            return;
          }
          this.#requireCampaign(campaignId);
          const existingTurn = this.#store.getTurn(campaignId, turnId);
          if (existingTurn === null) {
            throw this.#createHttpError(404, `Turn not found: ${turnId}`);
          }
          const body = await Security.readJsonBody(request);
          this.#assertAllowedKeys(body, ['text', 'beatId'], 'editTurn');
          if (typeof body.text !== 'string' || body.text.trim().length === 0) {
            throw this.#createHttpError(400, 'text must be a non-empty string.');
          }
          if (body.beatId !== undefined && body.beatId !== null && (typeof body.beatId !== 'string' || body.beatId.trim().length === 0)) {
            throw this.#createHttpError(400, 'beatId must be null or a non-empty string.');
          }
          this.#requireIdleCampaign(campaignId);
          const editResult = await this.#withCampaignLock(campaignId, { exclusive: true }, async () => {
            await this.#abortCampaignBookkeeping(campaignId);
            return this.#turnEngine.editTurn({
              campaignId,
              turnId,
              text: body.text,
              beatId: body.beatId ?? null,
            });
          });
          this.#sendJson(response, Router.#Turn.StatusOk, editResult);
          return;
        }

        if (segments.length === 4 && segments[3] === 'memory') {
          if (method !== 'GET') {
            this.#sendJson(response, 405, { error: 'Method not allowed.' });
            return;
          }
          const campaign = this.#requireEnsembleCampaign(campaignId);
          let section = 'subjects';
          if (searchParams.has('section')) {
            const requestedSection = searchParams.get('section');
            if (!Router.#MemorySections.has(requestedSection)) {
              throw this.#createHttpError(400, `Invalid memory section: ${String(requestedSection)}`);
            }
            section = requestedSection;
          }
          const limit = this.#parseIntParam(searchParams.get('limit'), {
            name: 'limit',
            min: 1,
            max: 50,
            defaultValue: 25,
          });
          const afterOffset = this.#parseIntParam(searchParams.get('after'), {
            name: 'after',
            min: 0,
            max: Number.MAX_SAFE_INTEGER,
            defaultValue: 0,
          });
          const rawQuery = searchParams.get('query') ?? '';
          const normalizedQuery = rawQuery.trim().toLowerCase();

          const loaded = this.#scribeService.loadState(campaignId);
          const state = loaded.state;
          const subjectLabels = ScribeAnalyzer.labels(state);

          const allSubjects = state.subjects
            .filter((subject) => subject.mergedInto === null)
            .map((subject) => ({
              id: subject.id,
              label: subject.label,
              name: subject.name,
              kind: subject.kind,
              aka: subject.aka,
            }));

          const inForceFacts = state.facts.filter((fact) => fact.status === ScribeReplay.Status.InForce);

          /**
           * @param {object} fact
           * @returns {object}
           */
          const enrichFact = (fact) => {
            const audience = ScribeKnowledge.audience(state, fact);
            const knownBy = audience === ScribeKnowledge.Everyone ? ScribeKnowledge.Everyone : [...audience];
            const knownByLabels = audience === ScribeKnowledge.Everyone
              ? ScribeKnowledge.Everyone
              : audience.map((subjectId) => subjectLabels.get(subjectId) ?? subjectId);
            const targetLabel = fact.target !== null
              ? (subjectLabels.get(fact.target) ?? fact.target)
              : (fact.targetText ?? null);
            const scope = fact.scope ?? (fact.hidden ? ScribeAnswer.Scope.Hidden : ScribeAnswer.Scope.Public);
            const domains = Object.freeze([...(fact.domains ?? [])]);
            return {
              id: fact.id,
              subjectId: fact.subject,
              subjectLabel: subjectLabels.get(fact.subject) ?? fact.subject,
              category: fact.category,
              text: fact.text,
              targetId: fact.target,
              targetLabel,
              status: fact.status,
              hidden: Boolean(fact.hidden),
              scope,
              domains,
              pinned: Boolean(fact.pinned || fact.made),
              origin: fact.origin,
              position: fact.position,
              knownBy,
              knownByLabels,
            };
          };

          const allFacts = [];
          const allRelations = [];
          const allRulings = [];
          for (const fact of inForceFacts) {
            const enriched = enrichFact(fact);
            if (fact.category === ScribeCategory.Settings.RelationCategory) {
              allRelations.push(enriched);
            } else {
              allFacts.push(enriched);
            }
            if (
              fact.pinned === true ||
              fact.made === true ||
              fact.origin === ScribeLogCore.Origin.Operator ||
              fact.origin === ScribeLogCore.Origin.Notes ||
              Boolean(state.editOrigins?.[fact.id])
            ) {
              allRulings.push(enriched);
            }
          }

          const allThreads = state.threads.map((threadEntry) => ({
            id: threadEntry.id,
            text: threadEntry.text,
            subjectId: threadEntry.subject ?? null,
            subjectLabel: threadEntry.subject ? (subjectLabels.get(threadEntry.subject) ?? threadEntry.subject) : null,
            position: threadEntry.position,
            origin: threadEntry.origin,
            closed: threadEntry.closed,
          }));

          const sectionMap = {
            subjects: allSubjects,
            facts: allFacts,
            relations: allRelations,
            threads: allThreads,
            rulings: allRulings,
          };

          const fullItems = sectionMap[section];
          const filteredItems = normalizedQuery.length === 0
            ? fullItems
            : fullItems.filter((item) => {
                if (section === 'subjects') {
                  return [item.label, item.name, item.kind, ...item.aka].some((field) => {
                    return field.toLowerCase().includes(normalizedQuery);
                  });
                }
                if (section === 'threads') {
                  return [item.text, item.subjectLabel ?? '', item.closed?.how ?? ''].some((field) => {
                    return field.toLowerCase().includes(normalizedQuery);
                  });
                }
                const knownText = Array.isArray(item.knownByLabels)
                  ? item.knownByLabels.join(ScribeAnalyzer.Settings.Space)
                  : item.knownByLabels;
                const domainsText = Array.isArray(item.domains)
                  ? item.domains.join(ScribeAnalyzer.Settings.Space)
                  : ScribeAnalyzer.Settings.Nothing;
                const scopeText = item.scope ?? ScribeAnalyzer.Settings.Nothing;
                return [
                  item.subjectLabel,
                  item.category,
                  item.text,
                  item.targetLabel ?? ScribeAnalyzer.Settings.Nothing,
                  knownText,
                  domainsText,
                  scopeText,
                ].some((field) => {
                  return field.toLowerCase().includes(normalizedQuery);
                });
              });

          const pageItems = filteredItems.slice(afterOffset, afterOffset + limit);
          const nextCursor = afterOffset + pageItems.length < filteredItems.length
            ? String(afterOffset + pageItems.length)
            : null;

          let belongingCount = Router.#WorldState.Zero;
          let relationCount = Router.#WorldState.Zero;
          for (const factEntry of state.facts) {
            if (
              factEntry.status !== ScribeReplay.Status.InForce &&
              factEntry.status !== ScribeReplay.Status.Disputed
            ) {
              continue;
            }
            if (factEntry.category === Router.#WorldState.BelongingCategory) {
              belongingCount += Router.#WorldState.One;
            } else if (factEntry.category === Router.#WorldState.RelationCategory) {
              relationCount += Router.#WorldState.One;
            }
          }
          const legacyWorldStateCounts = {
            belongingCount,
            relationCount,
            total: belongingCount + relationCount,
          };

          this.#sendJson(response, 200, {
            section,
            items: pageItems,
            total: filteredItems.length,
            nextCursor,
            dirty: loaded.dirty,
            lastTurnSeq: loaded.lastTurnSeq,
            turnsSinceScribe: this.#store.countTurnsSinceScribe(campaignId),
            worldStateMigratedAt: campaign.worldStateMigratedAt ?? null,
            relationshipsRestructuredAt: campaign.relationshipsRestructuredAt ?? null,
            legacyWorldStateCount: legacyWorldStateCounts.total,
            legacyWorldStateCounts,
            counts: {
              subjects: allSubjects.length,
              facts: allFacts.length,
              relations: allRelations.length,
              threads: allThreads.length,
              rulings: allRulings.length,
            },
          });
          return;
        }

        if (segments.length === 5 && segments[3] === 'memory' && segments[4] === 'update') {
          if (method !== 'POST') {
            this.#sendJson(response, 405, { error: 'Method not allowed.' });
            return;
          }
          this.#requireEnsembleCampaign(campaignId);
          await Security.readJsonBody(request, { allowEmpty: true });
          this.#assertModelsAvailable(campaignId);
          this.#requireIdleCampaign(campaignId);

          const memoryResult = await this.#withCampaignLock(campaignId, { exclusive: true }, async () => {
            return await this.#runWithAbortController(request, response, async (signal) => {
              await this.#awaitCampaignBookkeeping(campaignId, { signal });
              const scribeResult = await this.#scribeService.updateMemory({ campaignId, signal });
              let worldStateApplied = Router.#WorldState.Zero;
              const warnings = [];
              const refreshedCampaign = this.#store.getCampaign(campaignId);
              if (
                this.#worldStateExtractorService !== null &&
                Router.#isWorldStateMigrated(refreshedCampaign)
              ) {
                try {
                  const extractResult = await this.#worldStateExtractorService.extractPendingTurns({
                    campaignId,
                    signal,
                  });
                  if (extractResult !== null && typeof extractResult === Router.#WorldState.ObjectType) {
                    if (
                      Number.isInteger(extractResult.appliedCount) &&
                      extractResult.appliedCount > Router.#WorldState.Zero
                    ) {
                      worldStateApplied = extractResult.appliedCount;
                    }
                    Router.#collectExtractorWarnings(extractResult, warnings);
                  }
                } catch (extractError) {
                  if (AbortError.is(extractError) || signal.aborted) {
                    throw extractError;
                  }
                  const message = this.#redactMessage(
                    extractError instanceof Error ? extractError.message : String(extractError),
                  );
                  warnings.push(message);
                  this.#serverLog?.warn(Router.#WorldState.ExtractorWarnScope.MemoryUpdate, {
                    campaignId,
                    error: message,
                  });
                }
              }
              return { scribeResult, worldStateApplied, warnings };
            });
          });

          this.#sendJson(response, 200, {
            updated: memoryResult.scribeResult.updated,
            lastTurnSeq: memoryResult.scribeResult.lastTurnSeq,
            scenesAdded: memoryResult.scribeResult.scenesAdded,
            operationsAdded: memoryResult.scribeResult.operationsAdded,
            dirty: false,
            worldStateApplied: memoryResult.worldStateApplied,
            warnings: memoryResult.warnings,
          });
          return;
        }

        if (
          segments.length === Router.#BookPass.SegmentCount &&
          segments[Router.#BookPass.RouteIndex] === Router.#BookPass.MemorySegment &&
          segments[Router.#BookPass.SubRouteIndex] === Router.#BookPass.Segment
        ) {
          if (method !== Router.#BookPass.MethodPost) {
            this.#sendJson(response, Router.#BookPass.StatusMethodNotAllowed, {
              error: Router.#BookPass.Messages.MethodNotAllowed,
            });
            return;
          }
          const campaign = this.#requireEnsembleCampaign(campaignId);
          const body = await Security.readJsonBody(request, { allowEmpty: true });
          this.#assertAllowedKeys(body, Router.#BookPass.AllowedKeys, Router.#BookPass.Label);
          if (
            body.sceneNumber !== undefined &&
            (!Number.isSafeInteger(body.sceneNumber) || body.sceneNumber < Router.#BookPass.One)
          ) {
            throw this.#createHttpError(
              Router.#BookPass.StatusBadRequest,
              Router.#BookPass.Messages.InvalidSceneNumber,
            );
          }
          if (this.#bookPassService === null) {
            throw this.#createHttpError(
              Router.#BookPass.StatusServiceUnavailable,
              Router.#BookPass.Messages.Unavailable,
            );
          }
          this.#requireIdleCampaign(campaignId);
          if (
            typeof this.#store.getRunningBrainRound === Router.#Logging.TypeNames.Function &&
            this.#store.getRunningBrainRound(campaignId) !== null
          ) {
            throw this.#createHttpError(Router.#BookPass.StatusConflict, Router.#CampaignBusyMessage);
          }

          const collectedTurns = [];
          let beforeSeq = null;
          while (true) {
            const turnPage = this.#store.listTurns(campaignId, {
              limit: Router.#BookPass.PageLimit,
              beforeSeq,
            });
            collectedTurns.push(...turnPage.items);
            if (turnPage.nextCursor === null) {
              break;
            }
            beforeSeq = turnPage.nextCursor;
          }
          const allTurns = collectedTurns.sort((leftTurn, rightTurn) => leftTurn.seq - rightTurn.seq);

          let targetSceneNumber;
          if (body.sceneNumber !== undefined) {
            targetSceneNumber = body.sceneNumber;
          } else {
            const currentSceneNumber =
              Number.isSafeInteger(campaign.sceneState?.sceneNumber) &&
              campaign.sceneState.sceneNumber >= Router.#BookPass.One
                ? campaign.sceneState.sceneNumber
                : Router.#BookPass.One;
            const priorSceneTurns = allTurns.filter((turn) => turn.sceneNumber < currentSceneNumber);
            if (priorSceneTurns.length > Router.#BookPass.Zero) {
              targetSceneNumber = priorSceneTurns.reduce(
                (maxScene, turn) => Math.max(maxScene, turn.sceneNumber),
                Router.#BookPass.Zero,
              );
            } else if (allTurns.some((turn) => turn.sceneNumber === currentSceneNumber)) {
              targetSceneNumber = currentSceneNumber;
            } else {
              this.#sendJson(response, Router.#BookPass.StatusOk, {
                ran: false,
                sceneNumber: null,
                operationsAdded: Router.#BookPass.Zero,
                threadsClosed: Router.#BookPass.Zero,
                threadsOpened: Router.#BookPass.Zero,
                factsEnded: Router.#BookPass.Zero,
                skippedReason: Router.#BookPass.SkippedNoSceneTurns,
                worldStateAuditApplied: Router.#BookPass.Zero,
                warnings: [],
              });
              return;
            }
          }

          const sceneMaxSeq = allTurns
            .filter((turn) => turn.sceneNumber === targetSceneNumber)
            .reduce((maxSeq, turn) => Math.max(maxSeq, turn.seq), Router.#BookPass.Zero);

          /**
           * @returns {boolean}
           * @throws {SyntaxError}
           */
          const hasUnreadUpToScene = () => {
            if (sceneMaxSeq === Router.#BookPass.Zero) {
              return false;
            }
            const bookRow = this.#store.getScribeBook(campaignId);
            if (bookRow === null) {
              return allTurns.some((turn) => turn.seq <= sceneMaxSeq);
            }
            const parsedLog = JSON.parse(bookRow.bookJson);
            const readMap =
              parsedLog !== null &&
              typeof parsedLog === Router.#Logging.TypeNames.Object &&
              parsedLog.read !== null &&
              typeof parsedLog.read === Router.#Logging.TypeNames.Object
                ? parsedLog.read
                : null;
            return allTurns.some((turn) => {
              return turn.seq <= sceneMaxSeq && (readMap === null || !Object.hasOwn(readMap, turn.id));
            });
          };

          const slotNames = CampaignModelSettings.Settings.SlotNames;
          const hasCustomBookPassModel =
            typeof this.#bookPassService.usesCustomModelProvider === Router.#Logging.TypeNames.Function &&
            this.#bookPassService.usesCustomModelProvider() === true;
          const resolvedBookPassModel =
            CampaignModelSettings.resolveForCampaign(this.#store, campaignId).models[slotNames.BookPass];
          if (
            !hasCustomBookPassModel &&
            (
              typeof resolvedBookPassModel !== Router.#Logging.TypeNames.String ||
              resolvedBookPassModel.trim().length === Router.#BookPass.Zero
            )
          ) {
            throw this.#createHttpError(
              Router.#BookPass.StatusBadRequest,
              Router.#BookPass.Messages.ModelNotConfigured,
            );
          }

          const isMigrated = Router.#isWorldStateMigrated(campaign);
          const needsWorldStateCatchUp =
            this.#worldStateExtractorService !== null &&
            isMigrated &&
            sceneMaxSeq > Router.#BookPass.Zero &&
            Number(campaign.worldStateLastTurnSeq ?? Router.#BookPass.Zero) < sceneMaxSeq;
          const requiredSlots = hasUnreadUpToScene() || needsWorldStateCatchUp
            ? [slotNames.BookPass, slotNames.Scribe]
            : [slotNames.BookPass];
          this.#assertModelsAvailable(campaignId, { slots: requiredSlots, includeOverrides: false });

          const summary = await this.#withCampaignLock(campaignId, { exclusive: true }, async () => {
            if (
              typeof this.#store.getRunningBrainRound === Router.#Logging.TypeNames.Function &&
              this.#store.getRunningBrainRound(campaignId) !== null
            ) {
              throw this.#createHttpError(Router.#BookPass.StatusConflict, Router.#CampaignBusyMessage);
            }
            return await this.#runWithAbortController(request, response, async (signal) => {
              await this.#awaitCampaignBookkeeping(campaignId, { signal });
              if (hasUnreadUpToScene()) {
                await this.#scribeService.updateMemory({ campaignId, upToSeq: sceneMaxSeq, signal });
              }
              const refreshedCampaign = this.#store.getCampaign(campaignId);
              const currentlyMigrated = Router.#isWorldStateMigrated(refreshedCampaign);
              const currentlyNeedsWorldStateCatchUp =
                this.#worldStateExtractorService !== null &&
                currentlyMigrated &&
                sceneMaxSeq > Router.#BookPass.Zero &&
                Number(refreshedCampaign.worldStateLastTurnSeq ?? Router.#BookPass.Zero) < sceneMaxSeq;
              let extractFailed = false;
              let worldStateAuditApplied = Router.#BookPass.Zero;
              const warnings = [];
              if (currentlyNeedsWorldStateCatchUp) {
                try {
                  const extractResult = await this.#worldStateExtractorService.extractPendingTurns({
                    campaignId,
                    upToSeq: sceneMaxSeq,
                    signal,
                  });
                  Router.#collectExtractorWarnings(extractResult, warnings);
                } catch (extractError) {
                  if (AbortError.is(extractError) || signal.aborted) {
                    throw extractError;
                  }
                  extractFailed = true;
                  const message = this.#redactMessage(
                    extractError instanceof Error ? extractError.message : String(extractError),
                  );
                  warnings.push(message);
                  this.#serverLog?.warn(Router.#WorldState.ExtractorWarnScope.BookPassExtract, {
                    campaignId,
                    sceneNumber: targetSceneNumber,
                    error: message,
                  });
                }
              }
              const bookPassSummary = await this.#bookPassService.runForScene({
                campaignId,
                sceneNumber: targetSceneNumber,
                force: true,
                signal,
              });
              if (
                this.#worldStateExtractorService !== null &&
                currentlyMigrated &&
                !extractFailed &&
                bookPassSummary?.ran === true
              ) {
                try {
                  const auditResult = await this.#worldStateExtractorService.auditScene({
                    campaignId,
                    sceneNumber: targetSceneNumber,
                    force: true,
                    signal,
                  });
                  if (auditResult !== null && typeof auditResult === Router.#WorldState.ObjectType) {
                    if (
                      Number.isInteger(auditResult.appliedCount) &&
                      auditResult.appliedCount > Router.#BookPass.Zero
                    ) {
                      worldStateAuditApplied = auditResult.appliedCount;
                    }
                    Router.#collectExtractorWarnings(auditResult, warnings);
                  }
                } catch (auditError) {
                  if (AbortError.is(auditError) || signal.aborted) {
                    throw auditError;
                  }
                  const message = this.#redactMessage(
                    auditError instanceof Error ? auditError.message : String(auditError),
                  );
                  warnings.push(message);
                  this.#serverLog?.warn(Router.#WorldState.ExtractorWarnScope.BookPassAudit, {
                    campaignId,
                    sceneNumber: targetSceneNumber,
                    error: message,
                  });
                }
              }
              return {
                ...bookPassSummary,
                worldStateAuditApplied,
                warnings,
              };
            });
          });
          this.#sendJson(response, Router.#BookPass.StatusOk, summary);
          return;
        }

        if (segments.length === 5 && segments[3] === 'memory' && segments[4] === 'tell') {
          if (method !== 'POST') {
            this.#sendJson(response, 405, { error: 'Method not allowed.' });
            return;
          }
          this.#requireEnsembleCampaign(campaignId);
          const body = await Security.readJsonBody(request);
          if (body.action !== 'preview' && body.action !== 'commit') {
            throw this.#createHttpError(400, 'tell action must be "preview" or "commit".');
          }
          if (body.action === 'preview') {
            this.#assertAllowedKeys(body, ['action', 'instruction'], 'tellPreview');
            if (typeof body.instruction !== 'string' || body.instruction.trim().length === 0) {
              throw this.#createHttpError(400, 'instruction must be a non-empty string.');
            }
          } else {
            this.#assertAllowedKeys(body, ['action', 'operations'], 'tellCommit');
            if (!Array.isArray(body.operations)) {
              throw this.#createHttpError(400, 'operations must be an array.');
            }
          }
          this.#assertModelsAvailable(campaignId);
          this.#requireIdleCampaign(campaignId);

          if (body.action === 'preview') {
            const preview = await this.#withCampaignLock(campaignId, { exclusive: true }, async () => {
              return await this.#runWithAbortController(request, response, async (signal) => {
                await this.#awaitCampaignBookkeeping(campaignId, { signal });
                return await this.#scribeService.tellPreview({
                  campaignId,
                  instruction: body.instruction,
                  signal,
                });
              });
            });
            this.#sendJson(response, 200, preview);
            return;
          }

          try {
            const committed = await this.#withCampaignLock(campaignId, { exclusive: true }, async () => {
              await this.#awaitCampaignBookkeeping(campaignId);
              return this.#scribeService.tellCommit({
                campaignId,
                operations: body.operations,
              });
            });
            this.#sendJson(response, 200, committed);
          } catch (tellError) {
            if (tellError instanceof Error) {
              if (
                tellError.message === ScribeLogCore.Settings.StaleState ||
                tellError.message.includes(ScribeLogCore.Settings.StaleState)
              ) {
                throw this.#createHttpError(409, tellError.message);
              }
              if (
                tellError.message.startsWith('Tell operation refused') ||
                tellError.message.includes(ScribeLogCore.Settings.InvalidOperation) ||
                tellError.message.includes(ScribeLogCore.Settings.UnknownOperation) ||
                tellError.message.includes('combine two facts') ||
                Object.values(ScribeLogCore.Reason).includes(tellError.message) ||
                tellError instanceof TypeError ||
                tellError instanceof RangeError
              ) {
                throw this.#createHttpError(400, tellError.message);
              }
            }
            throw tellError;
          }
          return;
        }

        if (
          segments.length === Router.#BookConceal.SegmentCount &&
          segments[Router.#BookConceal.RouteIndex] === Router.#BookConceal.BookSegment &&
          segments[Router.#BookConceal.SubRouteIndex] === Router.#BookConceal.Segment
        ) {
          const concealConfig = Router.#BookConceal;
          if (method !== concealConfig.MethodPost) {
            this.#sendJson(response, concealConfig.StatusMethodNotAllowed, {
              error: concealConfig.Messages.MethodNotAllowed,
            });
            return;
          }
          this.#requireEnsembleCampaign(campaignId);
          const body = await Security.readJsonBody(request);
          this.#assertAllowedKeys(body, concealConfig.AllowedKeys, concealConfig.Label);
          if (
            typeof body.factId !== Router.#Logging.TypeNames.String ||
            body.factId.trim().length === concealConfig.Zero
          ) {
            throw this.#createHttpError(concealConfig.StatusBadRequest, concealConfig.Messages.InvalidFactId);
          }
          if (
            !Array.isArray(body.knowerSubjectIds) ||
            body.knowerSubjectIds.length === concealConfig.Zero ||
            body.knowerSubjectIds.some(
              (knowerId) =>
                typeof knowerId !== Router.#Logging.TypeNames.String ||
                knowerId.trim().length === concealConfig.Zero,
            )
          ) {
            throw this.#createHttpError(concealConfig.StatusBadRequest, concealConfig.Messages.InvalidKnowers);
          }
          this.#requireIdleCampaign(campaignId);
          if (
            typeof this.#turnEngine.getBookkeepingStatus === Router.#Bookkeeping.FunctionType &&
            this.#turnEngine.getBookkeepingStatus(campaignId)?.pending === true
          ) {
            throw this.#createHttpError(concealConfig.StatusConflict, Router.#CampaignBusyMessage);
          }
          const trimmedFactId = body.factId.trim();
          const trimmedKnowers = body.knowerSubjectIds.map((knowerId) => knowerId.trim());
          try {
            const concealed = await this.#withCampaignLock(campaignId, { exclusive: true }, async () => {
              await this.#awaitCampaignBookkeeping(campaignId);
              return this.#scribeService.concealFact({
                campaignId,
                factId: trimmedFactId,
                knowerSubjectIds: trimmedKnowers,
              });
            });
            const subjectLabels = ScribeAnalyzer.labels(concealed.state);
            const knownByLabels = concealed.knowers.map((subjectId) => subjectLabels.get(subjectId) ?? subjectId);
            this.#sendJson(response, concealConfig.StatusOk, {
              ok: true,
              factId: concealed.factId,
              knowers: concealed.knowers,
              book: {
                revision: concealed.log.revision,
                factId: concealed.factId,
                knowers: concealed.knowers,
                knownByLabels,
              },
            });
          } catch (concealError) {
            if (concealError instanceof Error) {
              if (
                concealError.message === ScribeLogCore.Settings.StaleState ||
                concealError.message.includes(ScribeLogCore.Settings.StaleState)
              ) {
                throw this.#createHttpError(concealConfig.StatusConflict, concealError.message);
              }
              if (
                concealError instanceof TypeError ||
                concealError instanceof RangeError ||
                Object.values(ScribeLogCore.Reason).includes(concealError.message)
              ) {
                throw this.#createHttpError(concealConfig.StatusBadRequest, concealError.message);
              }
            }
            throw concealError;
          }
          return;
        }

        if (segments.length === 5 && segments[3] === 'memory' && segments[4] === 'muse') {
          if (method !== 'POST') {
            this.#sendJson(response, 405, { error: 'Method not allowed.' });
            return;
          }
          const campaign = this.#requireCampaign(campaignId);
          const body = await Security.readJsonBody(request, { allowEmpty: true });
          this.#assertAllowedKeys(body, ['excludeThreadIds'], 'muse');
          const excludeThreadIds = body.excludeThreadIds === undefined ? [] : body.excludeThreadIds;
          if (!Array.isArray(excludeThreadIds)) {
            throw this.#createHttpError(400, 'excludeThreadIds must be an array.');
          }
          for (const threadId of excludeThreadIds) {
            if (typeof threadId !== 'string' || threadId.trim().length === 0) {
              throw this.#createHttpError(400, 'excludeThreadIds must contain non-empty strings.');
            }
          }
          if (campaign.sceneState?.flashback !== null && campaign.sceneState?.flashback !== undefined) {
            throw new ConflictError(Router.#Muse.FlashbackSuggestEventDisabled);
          }
          this.#assertModelsAvailable(campaignId, Router.#Muse.AvailabilityOptions);

          const suggestion = await this.#withCampaignLock(campaignId, { exclusive: false }, async () => {
            return await this.#runWithAbortController(request, response, async (signal) => {
              if (campaign.campaignType !== CampaignType.Solo) {
                await this.#awaitCampaignBookkeeping(campaignId, { signal });
              }
              return await this.#museService.suggestDevelopment({
                campaignId,
                excludeThreadIds,
                signal,
              });
            });
          });
          this.#sendJson(response, 200, { suggestion });
          return;
        }

        if (
          segments.length === Router.#Muse.SegmentCount &&
          segments[Router.#Muse.RouteIndex] === Router.#Muse.Segment &&
          (
            segments[Router.#Muse.SubRouteIndex] === Router.#Muse.RepliesSegment ||
            segments[Router.#Muse.SubRouteIndex] === Router.#Muse.DiscussSegment
          )
        ) {
          if (method !== Router.#Muse.MethodPost) {
            this.#sendJson(response, Router.#Muse.StatusMethodNotAllowed, { error: Router.#Muse.MethodNotAllowed });
            return;
          }
          const isDiscuss = segments[Router.#Muse.SubRouteIndex] === Router.#Muse.DiscussSegment;
          const campaign = this.#requireCampaign(campaignId);
          const body = await Security.readJsonBody(request, { allowEmpty: true });
          this.#assertAllowedKeys(
            body,
            isDiscuss ? Router.#Muse.DiscussKeys : Router.#Muse.RepliesKeys,
            isDiscuss ? Router.#Muse.DiscussLabel : Router.#Muse.RepliesLabel,
          );
          const question = body.question === undefined ? null : body.question;
          const exchanges = body.exchanges === undefined ? [] : body.exchanges;
          const currentDraft = body.currentDraft === undefined ? null : body.currentDraft;
          if (isDiscuss) {
            MuseService.assertDiscussionInput(question, exchanges, currentDraft);
          }
          const flashbackDraft = body.flashbackDraft === undefined ? null : body.flashbackDraft;
          const activeFlashback = campaign.sceneState?.flashback ?? null;
          if (flashbackDraft !== null || (activeFlashback !== null && campaign.campaignType !== CampaignType.Solo)) {
            const characters = this.#scribeService.listAllCharacters(campaignId);
            const player = campaign.playerCharacterId
              ? (characters.find((character) => character.id === campaign.playerCharacterId && !character.archived) ?? null)
              : null;
            if (flashbackDraft !== null) {
              const resolvedDraft = FlashbackDraft.resolve({
                rawDraft: flashbackDraft,
                campaign,
                characters,
              });
              if (
                campaign.campaignType !== CampaignType.Solo &&
                player !== null &&
                !resolvedDraft.castIds.includes(player.id)
              ) {
                throw new ConflictError(Router.#Muse.FlashbackPlayerAbsentRepliesDisabled);
              }
            } else if (player !== null) {
              const activePresentIds = Array.isArray(campaign.sceneState.presentIds) ? campaign.sceneState.presentIds : [];
              const activeRemoteIds = Array.isArray(campaign.sceneState.remoteIds) ? campaign.sceneState.remoteIds : [];
              if (!activePresentIds.includes(player.id) && !activeRemoteIds.includes(player.id)) {
                throw new ConflictError(Router.#Muse.FlashbackPlayerAbsentRepliesDisabled);
              }
            }
          }
          this.#assertModelsAvailable(campaignId, Router.#Muse.AvailabilityOptions);

          const result = await this.#withCampaignLock(campaignId, { exclusive: false }, async () => {
            return await this.#runWithAbortController(request, response, async (signal) => {
              if (campaign.campaignType !== CampaignType.Solo) {
                await this.#awaitCampaignBookkeeping(campaignId, { signal });
              }
              if (isDiscuss) {
                return await this.#museService.discussNextBeat({
                  campaignId,
                  question,
                  exchanges,
                  currentDraft,
                  flashbackDraft,
                  signal,
                });
              }
              return await this.#museService.suggestPlayerReplies({
                campaignId,
                flashbackDraft,
                signal,
              });
            });
          });
          this.#sendJson(response, Router.#Muse.StatusOk, result);
          return;
        }

        if (
          segments.length === Router.#Muse.SegmentCount &&
          segments[Router.#Muse.RouteIndex] === Router.#Muse.Segment &&
          segments[Router.#Muse.SubRouteIndex] === Router.#Muse.RemindSegment
        ) {
          if (method !== Router.#Muse.MethodPost) {
            this.#sendJson(response, Router.#Muse.StatusMethodNotAllowed, { error: Router.#Muse.MethodNotAllowed });
            return;
          }
          if (this.#storyReminderService === null) {
            this.#sendJson(response, Router.#Muse.StatusServiceUnavailable, { error: Router.#Muse.ReminderUnavailable });
            return;
          }
          const campaign = this.#requireCampaign(campaignId);
          const body = await Security.readJsonBody(request, { allowEmpty: true });
          this.#assertAllowedKeys(body, Router.#Muse.RemindKeys, Router.#Muse.RemindLabel);
          const question = body.question === undefined ? null : body.question;
          const quote = body.quote === undefined ? null : body.quote;
          const includeSecrets = body.includeSecrets === undefined ? false : body.includeSecrets;
          const exchanges = body.exchanges === undefined ? [] : body.exchanges;
          StoryReminderService.assertRemindInput({
            question,
            quote,
            includeSecrets,
            exchanges,
          });
          this.#assertModelsAvailable(campaignId, Router.#Muse.AvailabilityOptions);

          const result = await this.#withCampaignLock(campaignId, { exclusive: false }, async () => {
            return await this.#runWithAbortController(request, response, async (signal) => {
              if (campaign.campaignType !== CampaignType.Solo) {
                await this.#awaitCampaignBookkeeping(campaignId, { signal });
              }
              return await this.#storyReminderService.ask({
                campaignId,
                question,
                quote,
                includeSecrets,
                exchanges,
                signal,
              });
            });
          });
          this.#sendJson(response, Router.#Muse.StatusOk, result);
          return;
        }

        if (segments.length === 4 && segments[3] === 'findings') {
          if (method !== 'GET') {
            this.#sendJson(response, 405, { error: 'Method not allowed.' });
            return;
          }
          this.#requireEnsembleCampaign(campaignId);
          let status = null;
          if (searchParams.has('status')) {
            const requestedStatus = searchParams.get('status');
            FindingStatus.label(requestedStatus);
            status = requestedStatus;
          }
          const limit = this.#parseIntParam(searchParams.get('limit'), {
            name: 'limit',
            min: 1,
            max: 50,
            defaultValue: 25,
          });
          const after = this.#parseCursorParam(searchParams);
          this.#sendJson(response, 200, this.#store.listFindings(campaignId, { status, limit, after }));
          return;
        }

        if (
          segments.length === Router.#Findings.SegmentCountDismissAll &&
          segments[Router.#Findings.FindingsSegmentIndex] === Router.#Findings.Segment &&
          segments[Router.#Findings.DismissAllSegmentIndex] === Router.#Findings.DismissAllSegment
        ) {
          if (method !== Router.#Findings.MethodPost) {
            this.#sendJson(response, Router.#Findings.StatusMethodNotAllowed, {
              error: Router.#Findings.MethodNotAllowedMessage,
            });
            return;
          }
          this.#requireEnsembleCampaign(campaignId);
          const body = await Security.readJsonBody(request, { allowEmpty: true });
          this.#assertAllowedKeys(
            body,
            Router.#Findings.NoAllowedKeys,
            Router.#Findings.DismissAllOperation,
          );
          this.#requireIdleCampaign(campaignId);
          const result = await this.#withCampaignLock(campaignId, { exclusive: true }, async () => {
            await this.#awaitCampaignBookkeeping(campaignId);
            return this.#pedantService.dismissAllOpenFindings(campaignId);
          });
          this.#sendJson(response, Router.#Findings.StatusOk, result);
          return;
        }

        if (segments.length === 6 && segments[3] === 'findings' && segments[4].length > 0 && segments[5] === 'resolve') {
          if (method !== 'POST') {
            this.#sendJson(response, 405, { error: 'Method not allowed.' });
            return;
          }
          this.#requireEnsembleCampaign(campaignId);
          const findingId = segments[4];
          const body = await Security.readJsonBody(request);
          this.#assertAllowedKeys(body, ['action', 'replacementText'], 'resolveFinding');
          if (
            body.action !== FindingStatus.Ruled &&
            body.action !== FindingStatus.Told &&
            body.action !== FindingStatus.Dismissed
          ) {
            throw this.#createHttpError(400, `Invalid finding resolution action: ${String(body.action)}`);
          }
          if (
            body.replacementText !== undefined &&
            body.replacementText !== null &&
            typeof body.replacementText !== 'string'
          ) {
            throw this.#createHttpError(400, 'replacementText must be null or a string.');
          }
          this.#requireIdleCampaign(campaignId);

          try {
            const resolvedFinding = await this.#withCampaignLock(campaignId, { exclusive: true }, async () => {
              await this.#awaitCampaignBookkeeping(campaignId);
              return this.#pedantService.resolveFinding({
                campaignId,
                findingId,
                action: body.action,
                replacementText: body.replacementText ?? null,
              });
            });
            this.#sendJson(response, 200, resolvedFinding);
          } catch (resolveError) {
            if (resolveError instanceof Error && /^Finding not found:/i.test(resolveError.message)) {
              throw this.#createHttpError(404, resolveError.message);
            }
            if (resolveError instanceof Error && /^Finding is already resolved/i.test(resolveError.message)) {
              throw this.#createHttpError(409, resolveError.message);
            }
            if (resolveError instanceof Error && !Number.isInteger(resolveError.statusCode)) {
              resolveError.statusCode = 400;
            }
            throw resolveError;
          }
          return;
        }

        if (segments.length === 4 && segments[3] === Router.#Protocol.Segment) {
          if (method !== Router.#Solo.Method.Get) {
            this.#sendMethodNotAllowed(response);
            return;
          }
          this.#requireCampaign(campaignId);
          this.#sendJson(response, Router.#Solo.Status.Ok, {
            groups: RuleGroups.group(this.#store.listCampaignRules(campaignId)),
            sceneStyles: this.#store.getCampaignSceneStyles(campaignId),
            sceneStyleProfiles: this.#store.getCampaignSceneStyleProfiles(campaignId),
            customizedStyles: this.#store.listCampaignCustomizedSceneStyles(campaignId),
            contentGuidance: ContentGuidance.defaultRulesMap(),
          });
          return;
        }

        if (segments.length === 4 && segments[3] === Router.#Solo.Segment.Glossary) {
          if (method === Router.#Solo.Method.Get) {
            this.#requireCampaign(campaignId);
            const limit = this.#parseIntParam(searchParams.get(Router.#Entry.LimitRule.name), Router.#Entry.LimitRule);
            const after = this.#parseCursorParam(searchParams);
            const rawQuery = searchParams.has(Router.#Solo.Param.Query)
              ? searchParams.get(Router.#Solo.Param.Query)
              : null;
            if (
              rawQuery !== null &&
              (
                rawQuery.length > SqliteStore.Settings.MaxGlossaryQueryLength ||
                SqliteStore.Settings.ControlCharPattern.test(rawQuery)
              )
            ) {
              throw this.#createHttpError(
                Router.#Solo.Status.BadRequest,
                Router.#Solo.Messages.queryTooLong(SqliteStore.Settings.MaxGlossaryQueryLength),
              );
            }
            const rawCategory = searchParams.get(Router.#Solo.Param.Category);
            const trimmedCategory = typeof rawCategory === 'string' ? rawCategory.trim() : '';
            let category = null;
            if (trimmedCategory.length > Router.#Solo.Zero) {
              LoreCategory.label(trimmedCategory);
              category = trimmedCategory;
            }
            this.#sendJson(
              response,
              Router.#Solo.Status.Ok,
              this.#store.listGlossaryEntries(campaignId, { query: rawQuery, category, limit, after }),
            );
            return;
          }
          if (method === Router.#Solo.Method.Post) {
            this.#requireCampaign(campaignId);
            const body = await Security.readJsonBody(request);
            this.#assertAllowedKeys(
              body,
              SqliteStore.Settings.GlossaryAllowedKeys,
              Router.#Solo.Label.GlossaryEntry,
            );
            this.#sendJson(
              response,
              Router.#Solo.Status.Created,
              this.#store.createGlossaryEntry(campaignId, body),
            );
            return;
          }
          this.#sendMethodNotAllowed(response);
          return;
        }

        if (
          segments.length === 5 &&
          segments[3] === Router.#Solo.Segment.Glossary &&
          segments[4].length > 0
        ) {
          const entryId = segments[4];
          if (method === Router.#Solo.Method.Patch) {
            this.#requireCampaign(campaignId);
            const body = await Security.readJsonBody(request);
            this.#assertAllowedKeys(
              body,
              SqliteStore.Settings.GlossaryAllowedKeys,
              Router.#Solo.Label.GlossaryEntry,
            );
            this.#sendJson(
              response,
              Router.#Solo.Status.Ok,
              this.#requireFound(this.#store.updateGlossaryEntry(campaignId, entryId, body)),
            );
            return;
          }
          if (method === Router.#Solo.Method.Delete) {
            this.#requireCampaign(campaignId);
            const deleted = this.#store.deleteGlossaryEntry(campaignId, entryId);
            if (!deleted) {
              throw this.#createHttpError(Router.#Solo.Status.NotFound, Router.#Entry.NotFound);
            }
            this.#sendJson(response, Router.#Solo.Status.Ok, { deleted: true, id: entryId });
            return;
          }
          this.#sendMethodNotAllowed(response);
          return;
        }

        if (
          segments.length === Router.#Solo.WorldDefaultRoute.CopySegmentCount &&
          segments[Router.#Solo.WorldDefaultRoute.ResourceIndex] === Router.#Protocol.WorldDefaults
        ) {
          if (method === Router.#Solo.Method.Post) {
            this.#requireCampaign(campaignId);
            this.#requireIdleCampaign(campaignId);
            const body = await Security.readJsonBody(request);
            this.#assertAllowedKeys(body, Router.#Solo.CopyWorldDefaultsKeys, Router.#Solo.Label.CopyWorldDefaults);
            const copyOptions = {};
            if (body[SqliteStore.Settings.WorldDefaultKey] !== undefined) {
              copyOptions[SqliteStore.Settings.WorldDefaultKey] = body[SqliteStore.Settings.WorldDefaultKey];
            }
            if (body[SqliteStore.Settings.WorldDefaultExplicitKey] !== undefined) {
              copyOptions[SqliteStore.Settings.WorldDefaultExplicitKey] = body[SqliteStore.Settings.WorldDefaultExplicitKey];
            }
            this.#sendJson(
              response,
              Router.#Solo.Status.Ok,
              this.#requireFound(this.#store.copyWorldDefaults(campaignId, copyOptions)),
            );
            return;
          }
          this.#sendMethodNotAllowed(response);
          return;
        }

        if (
          segments.length === Router.#Solo.WorldDefaultRoute.ResetSegmentCount &&
          segments[Router.#Solo.WorldDefaultRoute.ResourceIndex] === Router.#Solo.Segment.Glossary &&
          segments[Router.#Solo.WorldDefaultRoute.EntryIndex].length > Router.#Solo.Zero &&
          segments[Router.#Solo.WorldDefaultRoute.ActionIndex] === Router.#Solo.Segment.ResetDefault
        ) {
          if (method === Router.#Solo.Method.Post) {
            this.#requireCampaign(campaignId);
            const body = await Security.readJsonBody(request);
            this.#assertAllowedKeys(
              body,
              SqliteStore.Settings.ResetWorldDefaultOptionKeys,
              Router.#Solo.Label.ResetDefault,
            );
            this.#sendJson(
              response,
              Router.#Solo.Status.Ok,
              this.#requireFound(this.#store.resetWorldDefaultEntry(
                campaignId,
                segments[Router.#Solo.WorldDefaultRoute.EntryIndex],
                body,
              )),
            );
            return;
          }
          this.#sendMethodNotAllowed(response);
          return;
        }

        if (segments.length === 4 && segments[3] === Router.#Solo.Segment.Hooks) {
          if (method === Router.#Solo.Method.Get) {
            this.#requireCampaign(campaignId);
            this.#sendJson(
              response,
              Router.#Solo.Status.Ok,
              { items: this.#store.listCampaignHooks(campaignId) },
            );
            return;
          }
          if (method === Router.#Solo.Method.Post) {
            this.#requireCampaign(campaignId);
            const body = await Security.readJsonBody(request);
            this.#assertAllowedKeys(
              body,
              SqliteStore.Settings.HookCreateKeys,
              Router.#Solo.Label.Hook,
            );
            this.#requireIdleCampaign(campaignId);
            this.#sendJson(
              response,
              Router.#Solo.Status.Created,
              this.#store.createCampaignHook(campaignId, body),
            );
            return;
          }
          this.#sendMethodNotAllowed(response);
          return;
        }

        if (
          segments.length === 5 &&
          segments[3] === Router.#Solo.Segment.Hooks &&
          segments[4].length > Router.#Solo.Zero
        ) {
          const hookId = segments[4];
          if (method === Router.#Solo.Method.Patch) {
            this.#requireCampaign(campaignId);
            const body = await Security.readJsonBody(request);
            this.#assertAllowedKeys(
              body,
              SqliteStore.Settings.HookUpdateKeys,
              Router.#Solo.Label.Hook,
            );
            this.#requireIdleCampaign(campaignId);
            this.#sendJson(
              response,
              Router.#Solo.Status.Ok,
              this.#requireFound(this.#store.updateCampaignHook(campaignId, hookId, body)),
            );
            return;
          }
          if (method === Router.#Solo.Method.Delete) {
            this.#requireCampaign(campaignId);
            this.#requireIdleCampaign(campaignId);
            const deleted = this.#store.deleteCampaignHook(campaignId, hookId);
            if (!deleted) {
              throw this.#createHttpError(Router.#Solo.Status.NotFound, Router.#Entry.NotFound);
            }
            this.#sendJson(response, Router.#Solo.Status.Ok, { deleted: true, id: hookId });
            return;
          }
          this.#sendMethodNotAllowed(response);
          return;
        }

        if (segments.length === 4 && segments[3] === Router.#Solo.Segment.EncounterNpcs) {
          if (method === Router.#Solo.Method.Get) {
            this.#requireCampaign(campaignId);
            let active = null;
            if (searchParams.has(Router.#Solo.Param.Active)) {
              const rawActive = searchParams.get(Router.#Solo.Param.Active);
              if (rawActive === Router.#Solo.ActiveTrueDigit || rawActive === Router.#Solo.ActiveTrueWord) {
                active = true;
              } else if (rawActive === Router.#Solo.ActiveFalseDigit || rawActive === Router.#Solo.ActiveFalseWord) {
                active = false;
              } else {
                throw this.#createHttpError(
                  Router.#Solo.Status.BadRequest,
                  Router.#Solo.Messages.InvalidActiveParam,
                );
              }
            }
            let presence = null;
            if (searchParams.has(Router.#Solo.Param.Presence)) {
              const rawPresence = searchParams.get(Router.#Solo.Param.Presence);
              if (!EncounterNpcPresence.isValid(rawPresence)) {
                throw this.#createHttpError(
                  Router.#Solo.Status.BadRequest,
                  Router.#Solo.Messages.InvalidPresenceParam,
                );
              }
              presence = rawPresence;
            }
            if (active !== null && presence !== null) {
              throw this.#createHttpError(
                Router.#Solo.Status.BadRequest,
                Router.#Solo.Messages.ConflictingNpcPresenceParams,
              );
            }
            const limit = this.#parseIntParam(searchParams.get(Router.#Entry.LimitRule.name), Router.#Entry.LimitRule);
            const after = this.#parseCursorParam(searchParams);
            this.#sendJson(
              response,
              Router.#Solo.Status.Ok,
              this.#store.listEncounterNpcs(campaignId, { active, presence, limit, after }),
            );
            return;
          }
          if (method === Router.#Solo.Method.Post) {
            this.#requireCampaign(campaignId);
            const body = await Security.readJsonBody(request);
            this.#assertAllowedKeys(
              body,
              SqliteStore.Settings.NpcCreateKeys,
              Router.#Solo.Label.EncounterNpc,
            );
            this.#requireIdleCampaign(campaignId);
            this.#sendJson(
              response,
              Router.#Solo.Status.Created,
              this.#store.createEncounterNpc(campaignId, body),
            );
            return;
          }
          this.#sendMethodNotAllowed(response);
          return;
        }

        if (
          segments.length === 5 &&
          segments[3] === Router.#Solo.Segment.EncounterNpcs &&
          segments[4].length > 0
        ) {
          const npcId = segments[4];
          if (method === Router.#Solo.Method.Patch) {
            this.#requireCampaign(campaignId);
            const body = await Security.readJsonBody(request);
            this.#assertAllowedKeys(
              body,
              SqliteStore.Settings.NpcUpdateKeys,
              Router.#Solo.Label.EncounterNpc,
            );
            this.#requireIdleCampaign(campaignId);
            this.#sendJson(
              response,
              Router.#Solo.Status.Ok,
              this.#requireFound(this.#store.updateEncounterNpc(campaignId, npcId, body)),
            );
            return;
          }
          if (method === Router.#Solo.Method.Delete) {
            this.#requireCampaign(campaignId);
            this.#requireIdleCampaign(campaignId);
            const deleted = this.#store.deleteEncounterNpc(campaignId, npcId);
            if (!deleted) {
              throw this.#createHttpError(Router.#Solo.Status.NotFound, Router.#Entry.NotFound);
            }
            this.#sendJson(response, Router.#Solo.Status.Ok, { deleted: true, id: npcId });
            return;
          }
          this.#sendMethodNotAllowed(response);
          return;
        }

        if (
          segments.length === Router.#WorldState.SegmentCountCollection &&
          segments[Router.#WorldState.RouteIndex] === Router.#WorldState.Segment.Items
        ) {
          const ws = Router.#WorldState;
          if (method === ws.Method.Get) {
            this.#requireEnsembleCampaign(campaignId);
            this.#assertAllowedQueryParams(searchParams, ws.ItemListParams, ws.Label.ItemsQuery);
            let status = null;
            if (searchParams.has(ws.Param.Status)) {
              const rawStatus = searchParams.get(ws.Param.Status);
              if (
                rawStatus !== WorldStateStore.Settings.AllStatusFilter &&
                rawStatus !== WorldStateStore.Settings.HistoryStatusFilter &&
                !ItemStatus.isValid(rawStatus)
              ) {
                throw this.#createHttpError(ws.Status.BadRequest, ws.Messages.InvalidStatusFilter);
              }
              status = rawStatus;
            }
            let holderKind = null;
            let holderRef = null;
            if (searchParams.has(ws.Param.Holder)) {
              if (searchParams.has(ws.Param.HolderKind) || searchParams.has(ws.Param.HolderRef)) {
                throw this.#createHttpError(ws.Status.BadRequest, ws.Messages.ConflictingHolderParams);
              }
              const rawHolder = (searchParams.get(ws.Param.Holder) ?? ws.EmptyText).trim();
              if (rawHolder.length === ws.Zero) {
                throw this.#createHttpError(ws.Status.BadRequest, ws.Messages.InvalidHolderParam);
              }
              const entityContext = this.#loadWorldStateEntityContext(campaignId);
              const resolvedHolder = WorldStateEntityResolver.resolveHolder(rawHolder, entityContext);
              holderKind = resolvedHolder.holderKind;
              holderRef = resolvedHolder.holderRef;
            } else {
              if (searchParams.has(ws.Param.HolderKind)) {
                const rawHolderKind = searchParams.get(ws.Param.HolderKind);
                if (!ItemHolderKind.isValid(rawHolderKind)) {
                  throw this.#createHttpError(ws.Status.BadRequest, ws.Messages.InvalidHolderKindParam);
                }
                holderKind = rawHolderKind;
              }
              if (searchParams.has(ws.Param.HolderRef)) {
                const rawHolderRef = (searchParams.get(ws.Param.HolderRef) ?? ws.EmptyText).trim();
                if (rawHolderRef.length === ws.Zero) {
                  throw this.#createHttpError(ws.Status.BadRequest, ws.Messages.InvalidHolderRefParam);
                }
                holderRef = rawHolderRef;
              }
            }
            const query = this.#validateWorldStateSearchQuery(searchParams.get(ws.Param.Query));
            const page = this.#parseIntParam(searchParams.get(ws.Param.Page), ws.PageRule);
            const pageSize = this.#parseIntParam(searchParams.get(ws.Param.PageSize), ws.PageSizeRule);
            this.#sendJson(
              response,
              ws.Status.Ok,
              this.#store.worldState.listItems(campaignId, {
                status,
                holderKind,
                holderRef,
                q: query,
                page,
                pageSize,
              }),
            );
            return;
          }
          if (method === ws.Method.Post) {
            this.#requireEnsembleCampaign(campaignId);
            const body = await Security.readJsonBody(request);
            this.#assertAllowedKeys(body, ws.ItemCreateKeys, ws.Label.ItemCreate);
            if (body.visibility !== undefined) {
              WorldStateVisibility.label(body.visibility);
            }
            this.#requireIdleCampaign(campaignId);
            const createdItem = await this.#withCampaignLock(campaignId, { exclusive: true }, async () => {
              await this.#awaitCampaignBookkeeping(campaignId);
              const entityContext = this.#loadWorldStateEntityContext(campaignId);
              const resolvedHolder = this.#resolveWorldStateHolder(body, entityContext, true);
              const createInput = {
                name: body.name,
                holderKind: resolvedHolder.holderKind,
                holderRef: resolvedHolder.holderRef,
                holderLabel: resolvedHolder.holderLabel,
              };
              if (body.description !== undefined) {
                createInput.description = body.description;
              }
              if (body.quantityText !== undefined) {
                createInput.quantityText = body.quantityText;
              }
              if (body.visibility !== undefined) {
                createInput.visibility = body.visibility;
              }
              if (body.knowers !== undefined) {
                createInput.knowers = this.#resolveWorldStateKnowers(body.knowers, entityContext);
              }
              if (body.pinned !== undefined) {
                createInput.pinned = body.pinned;
              }
              return this.#store.worldState.createItem(campaignId, createInput);
            });
            this.#sendJson(response, ws.Status.Created, { item: createdItem });
            return;
          }
          this.#sendMethodNotAllowed(response);
          return;
        }

        if (
          segments.length === Router.#WorldState.SegmentCountItem &&
          segments[Router.#WorldState.RouteIndex] === Router.#WorldState.Segment.Items &&
          segments[Router.#WorldState.ItemIdIndex].length > Router.#WorldState.Zero
        ) {
          const ws = Router.#WorldState;
          const itemId = segments[ws.ItemIdIndex];
          if (method === ws.Method.Patch) {
            this.#requireEnsembleCampaign(campaignId);
            const body = await Security.readJsonBody(request);
            this.#assertAllowedKeys(body, ws.ItemPatchKeys, ws.Label.ItemPatch);
            const bodyKeys = Object.keys(body);
            if (bodyKeys.length === ws.Zero) {
              throw this.#createHttpError(ws.Status.BadRequest, ws.Messages.EmptyPatch);
            }
            const hasSplit = Object.hasOwn(body, ws.SplitField);
            if (hasSplit) {
              if (bodyKeys.length > ws.One) {
                throw this.#createHttpError(ws.Status.BadRequest, ws.Messages.SplitConflict);
              }
              this.#assertAllowedKeys(body.split, ws.SplitKeys, ws.Label.ItemSplit);
              if (!Array.isArray(body.split.branches) || body.split.branches.length === ws.Zero) {
                throw this.#createHttpError(ws.Status.BadRequest, ws.Messages.SplitBranchesRequired);
              }
              for (const rawBranch of body.split.branches) {
                this.#assertAllowedKeys(rawBranch, ws.SplitBranchKeys, ws.Label.ItemSplitBranch);
                if (rawBranch.notes !== undefined && rawBranch.description !== undefined) {
                  throw this.#createHttpError(ws.Status.BadRequest, ws.Messages.SplitNotesConflict);
                }
                if (rawBranch.visibility !== undefined) {
                  WorldStateVisibility.label(rawBranch.visibility);
                }
              }
            } else if (body.visibility !== undefined) {
              WorldStateVisibility.label(body.visibility);
            }
            this.#requireIdleCampaign(campaignId);
            const patchResult = await this.#withCampaignLock(campaignId, { exclusive: true }, async () => {
              await this.#awaitCampaignBookkeeping(campaignId);
              const entityContext = this.#loadWorldStateEntityContext(campaignId);
              if (hasSplit) {
                const resolvedBranches = body.split.branches.map((rawBranch) => {
                  const branchHolder = this.#resolveWorldStateHolder(rawBranch, entityContext, true);
                  const branchEntry = {
                    holderKind: branchHolder.holderKind,
                    holderRef: branchHolder.holderRef,
                    holderLabel: branchHolder.holderLabel,
                  };
                  if (rawBranch.quantityText !== undefined) {
                    branchEntry.quantityText = rawBranch.quantityText;
                  }
                  if (rawBranch.name !== undefined) {
                    branchEntry.name = rawBranch.name;
                  }
                  if (rawBranch.description !== undefined) {
                    branchEntry.description = rawBranch.description;
                  } else if (rawBranch.notes !== undefined) {
                    branchEntry.description = rawBranch.notes;
                  }
                  if (rawBranch.visibility !== undefined) {
                    branchEntry.visibility = rawBranch.visibility;
                  }
                  if (rawBranch.knowers !== undefined) {
                    branchEntry.knowers = this.#resolveWorldStateKnowers(rawBranch.knowers, entityContext);
                  }
                  return branchEntry;
                });
                const splitOptions = { branches: resolvedBranches };
                if (body.split.remainingQuantityText !== undefined) {
                  splitOptions.remainingQuantityText = body.split.remainingQuantityText;
                }
                const splitOutcome = this.#store.worldState.splitItem(campaignId, itemId, splitOptions);
                if (splitOutcome === null) {
                  throw this.#createHttpError(ws.Status.NotFound, `${ws.Messages.ItemNotFoundPrefix}${itemId}`);
                }
                return { item: splitOutcome.parent, createdItems: splitOutcome.createdItems };
              }
              const updatePatch = {};
              if (body.name !== undefined) {
                updatePatch.name = body.name;
              }
              if (body.description !== undefined) {
                updatePatch.description = body.description;
              }
              if (body.quantityText !== undefined) {
                updatePatch.quantityText = body.quantityText;
              }
              const resolvedHolder = this.#resolveWorldStateHolder(body, entityContext, false);
              if (resolvedHolder !== null) {
                updatePatch.holderKind = resolvedHolder.holderKind;
                updatePatch.holderRef = resolvedHolder.holderRef;
                updatePatch.holderLabel = resolvedHolder.holderLabel;
              }
              if (body.status !== undefined) {
                updatePatch.status = body.status;
              }
              if (body.endReason !== undefined) {
                updatePatch.endReason = body.endReason;
              }
              if (body.visibility !== undefined) {
                updatePatch.visibility = body.visibility;
              }
              if (body.knowers !== undefined) {
                updatePatch.knowers = this.#resolveWorldStateKnowers(body.knowers, entityContext);
              }
              if (body.pinned !== undefined) {
                updatePatch.pinned = body.pinned;
              }
              const updatedItem = this.#store.worldState.updateItem(campaignId, itemId, updatePatch);
              if (updatedItem === null) {
                throw this.#createHttpError(ws.Status.NotFound, `${ws.Messages.ItemNotFoundPrefix}${itemId}`);
              }
              return { item: updatedItem };
            });
            this.#sendJson(response, ws.Status.Ok, patchResult);
            return;
          }
          if (method === ws.Method.Delete) {
            this.#requireEnsembleCampaign(campaignId);
            this.#requireIdleCampaign(campaignId);
            const deleted = await this.#withCampaignLock(campaignId, { exclusive: true }, async () => {
              await this.#awaitCampaignBookkeeping(campaignId);
              return this.#store.worldState.deleteItem(campaignId, itemId);
            });
            if (!deleted) {
              throw this.#createHttpError(ws.Status.NotFound, `${ws.Messages.ItemNotFoundPrefix}${itemId}`);
            }
            this.#sendJson(response, ws.Status.Ok, { deleted: true });
            return;
          }
          this.#sendMethodNotAllowed(response);
          return;
        }

        if (
          segments.length === Router.#WorldState.SegmentCountCollection &&
          segments[Router.#WorldState.RouteIndex] === Router.#WorldState.Segment.Relationships
        ) {
          const ws = Router.#WorldState;
          if (method === ws.Method.Get) {
            const campaign = this.#requireEnsembleCampaign(campaignId);
            this.#assertAllowedQueryParams(searchParams, ws.RelationshipListParams, ws.Label.RelationshipsQuery);
            let pactStatus = null;
            if (searchParams.has(ws.Param.PactStatus)) {
              const rawPactStatus = searchParams.get(ws.Param.PactStatus);
              if (
                rawPactStatus !== WorldStateStore.Settings.AllStatusFilter &&
                rawPactStatus !== WorldStateStore.Settings.HistoryStatusFilter &&
                !PactStatus.isValid(rawPactStatus)
              ) {
                throw this.#createHttpError(ws.Status.BadRequest, ws.Messages.InvalidPactStatusFilter);
              }
              pactStatus = rawPactStatus;
            }
            let fromKind = null;
            if (searchParams.has(ws.Param.FromKind)) {
              const rawFromKind = searchParams.get(ws.Param.FromKind);
              if (!EntityRefKind.isValid(rawFromKind)) {
                throw this.#createHttpError(ws.Status.BadRequest, ws.Messages.InvalidFromKindParam);
              }
              fromKind = rawFromKind;
            }
            let fromRef = null;
            if (searchParams.has(ws.Param.FromRef)) {
              const rawFromRef = searchParams.get(ws.Param.FromRef);
              if (typeof rawFromRef !== ws.StringType || rawFromRef.trim().length === ws.Zero) {
                throw this.#createHttpError(ws.Status.BadRequest, ws.Messages.InvalidFromRefParam);
              }
              fromRef = rawFromRef.trim();
            }
            let includeFaded = true;
            if (searchParams.has(ws.Param.IncludeFaded)) {
              const rawIncludeFaded = searchParams.get(ws.Param.IncludeFaded);
              if (rawIncludeFaded === ws.BooleanTrue) {
                includeFaded = true;
              } else if (rawIncludeFaded === ws.BooleanFalse) {
                includeFaded = false;
              } else {
                throw this.#createHttpError(ws.Status.BadRequest, ws.Messages.InvalidIncludeFadedParam);
              }
            }
            const query = this.#validateWorldStateSearchQuery(searchParams.get(ws.Param.Query));
            const page = this.#parseIntParam(searchParams.get(ws.Param.Page), ws.PageRule);
            const pactPage = searchParams.has(ws.Param.PactPage)
              ? this.#parseIntParam(searchParams.get(ws.Param.PactPage), ws.PageRule)
              : ws.PageRule.defaultValue;
            const pageSize = this.#parseIntParam(searchParams.get(ws.Param.PageSize), ws.PageSizeRule);
            const relResult = this.#store.worldState.listRelationships(campaignId, {
              q: query,
              page,
              pageSize,
              ...(fromKind !== null ? { fromKind } : {}),
              ...(fromRef !== null ? { fromRef } : {}),
              includeFaded,
            });
            const pactResult = this.#store.worldState.listPacts(campaignId, {
              status: pactStatus,
              q: query,
              page: pactPage,
              pageSize,
            });
            this.#sendJson(response, ws.Status.Ok, {
              relationships: relResult.relationships,
              relationshipsTotal: relResult.total,
              relationshipsRestructuredAt: campaign.relationshipsRestructuredAt ?? null,
              pacts: pactResult.pacts,
              pactsTotal: pactResult.total,
              page: relResult.page,
              pactPage: pactResult.page,
              pageSize: relResult.pageSize,
            });
            return;
          }
          if (method === ws.Method.Put) {
            this.#requireEnsembleCampaign(campaignId);
            const body = await Security.readJsonBody(request);
            this.#assertAllowedKeys(body, ws.RelationshipPutKeys, ws.Label.Relationship);
            if (body.visibility !== undefined) {
              WorldStateVisibility.label(body.visibility);
            }
            this.#requireIdleCampaign(campaignId);
            const upsertedRelationship = await this.#withCampaignLock(campaignId, { exclusive: true }, async () => {
              await this.#awaitCampaignBookkeeping(campaignId);
              const entityContext = this.#loadWorldStateEntityContext(campaignId);
              const fromEntity = this.#resolveWorldStateEndpoint(body, true, entityContext);
              const toEntity = this.#resolveWorldStateEndpoint(body, false, entityContext);
              const upsertInput = {
                fromKind: fromEntity.kind,
                fromRef: fromEntity.ref,
                fromLabel: fromEntity.label,
                toKind: toEntity.kind,
                toRef: toEntity.ref,
                toLabel: toEntity.label,
                bond: body.bond,
                needsReview: false,
              };
              if (body.temperature !== undefined) {
                upsertInput.temperature = body.temperature;
              }
              if (body.visibility !== undefined) {
                upsertInput.visibility = body.visibility;
              }
              if (body.knowers !== undefined) {
                upsertInput.knowers = this.#resolveWorldStateKnowers(body.knowers, entityContext);
              }
              if (body.pinned !== undefined) {
                upsertInput.pinned = body.pinned;
              }
              const saved = this.#store.worldState.upsertRelationship(campaignId, upsertInput);
              this.#store.worldState.clearTurnSnapshots(campaignId);
              return saved;
            });
            this.#sendJson(response, ws.Status.Ok, { relationship: upsertedRelationship });
            return;
          }
          this.#sendMethodNotAllowed(response);
          return;
        }

        if (
          segments.length === Router.#WorldState.SegmentCountItem &&
          segments[Router.#WorldState.RouteIndex] === Router.#WorldState.Segment.Relationships &&
          segments[Router.#WorldState.ItemIdIndex].length > Router.#WorldState.Zero
        ) {
          const ws = Router.#WorldState;
          const relationshipId = segments[ws.ItemIdIndex];
          if (method === ws.Method.Patch) {
            this.#requireEnsembleCampaign(campaignId);
            const body = await Security.readJsonBody(request);
            this.#assertAllowedKeys(body, ws.RelationshipPatchKeys, ws.Label.RelationshipPatch);
            if (Object.keys(body).length === ws.Zero) {
              throw this.#createHttpError(ws.Status.BadRequest, ws.Messages.EmptyPatch);
            }
            if (body.visibility !== undefined) {
              WorldStateVisibility.label(body.visibility);
            }
            this.#assertOptionalBoolean(body.pinned, ws.Messages.PinnedBoolean);
            this.#assertOptionalBoolean(body.needsReview, ws.Messages.NeedsReviewBoolean);
            this.#requireIdleCampaign(campaignId);
            const updatedRelationship = await this.#withCampaignLock(campaignId, { exclusive: true }, async () => {
              await this.#awaitCampaignBookkeeping(campaignId);
              const existing = this.#requireWorldStateRelationship(campaignId, relationshipId);
              const upsertInput = {
                fromKind: existing.fromKind,
                fromRef: existing.fromRef,
                fromLabel: existing.fromLabel,
                toKind: existing.toKind,
                toRef: existing.toRef,
                toLabel: existing.toLabel,
                bond: body.bond === undefined ? existing.bond : body.bond,
                temperature: body.temperature === undefined ? existing.temperature : body.temperature,
                visibility: body.visibility === undefined ? existing.visibility : body.visibility,
                pinned: body.pinned === undefined ? existing.pinned : body.pinned,
                needsReview: body.needsReview === undefined ? existing.needsReview : body.needsReview,
                respectPinned: false,
              };
              if (body.knowers !== undefined) {
                const entityContext = this.#loadWorldStateEntityContext(campaignId);
                upsertInput.knowers = this.#resolveWorldStateKnowers(body.knowers, entityContext);
              }
              const saved = this.#store.worldState.upsertRelationship(campaignId, upsertInput);
              this.#store.worldState.clearTurnSnapshots(campaignId);
              return saved;
            });
            this.#sendJson(response, ws.Status.Ok, { relationship: updatedRelationship });
            return;
          }
          if (method === ws.Method.Delete) {
            this.#requireEnsembleCampaign(campaignId);
            this.#requireIdleCampaign(campaignId);
            const deleted = await this.#withCampaignLock(campaignId, { exclusive: true }, async () => {
              await this.#awaitCampaignBookkeeping(campaignId);
              const didDelete = this.#store.worldState.deleteRelationship(campaignId, relationshipId);
              if (didDelete) {
                this.#store.worldState.clearTurnSnapshots(campaignId);
              }
              return didDelete;
            });
            if (!deleted) {
              throw this.#createHttpError(
                ws.Status.NotFound,
                `${ws.Messages.RelationshipNotFoundPrefix}${relationshipId}`,
              );
            }
            this.#sendJson(response, ws.Status.Ok, { deleted: true });
            return;
          }
          this.#sendMethodNotAllowed(response);
          return;
        }

        if (
          segments.length === Router.#WorldState.SegmentCountRelChildCollection &&
          segments[Router.#WorldState.RouteIndex] === Router.#WorldState.Segment.Relationships &&
          segments[Router.#WorldState.ItemIdIndex].length > Router.#WorldState.Zero &&
          segments[Router.#WorldState.ChildCollectionIndex] === Router.#WorldState.Segment.Facets
        ) {
          const ws = Router.#WorldState;
          const relationshipId = segments[ws.ItemIdIndex];
          if (method === ws.Method.Post) {
            this.#requireEnsembleCampaign(campaignId);
            const body = await Security.readJsonBody(request);
            this.#assertAllowedKeys(body, ws.FacetCreateKeys, ws.Label.FacetCreate);
            RelationshipFacetKind.label(body.kind);
            if (body.strength !== undefined) {
              RelationshipFacetStrength.label(body.strength);
            }
            if (body.visibility !== undefined) {
              WorldStateVisibility.label(body.visibility);
            }
            this.#assertOptionalBoolean(body.pinned, ws.Messages.PinnedBoolean);
            this.#requireIdleCampaign(campaignId);
            const createdFacet = await this.#withCampaignLock(campaignId, { exclusive: true }, async () => {
              await this.#awaitCampaignBookkeeping(campaignId);
              const existingRel = this.#requireWorldStateRelationship(campaignId, relationshipId);
              const createInput = {
                kind: body.kind,
                text: body.text,
                needsReview: false,
              };
              if (body.strength !== undefined) {
                createInput.strength = body.strength;
              }
              if (body.visibility !== undefined) {
                createInput.visibility = body.visibility;
              }
              if (body.knowers !== undefined) {
                const entityContext = this.#loadWorldStateEntityContext(campaignId);
                createInput.knowers = this.#resolveWorldStateKnowers(body.knowers, entityContext);
              }
              if (body.pinned !== undefined) {
                createInput.pinned = body.pinned;
              }
              const saved = this.#store.worldState.createFacet(campaignId, existingRel.id, createInput);
              this.#store.worldState.clearTurnSnapshots(campaignId);
              return saved;
            });
            this.#sendJson(response, ws.Status.Created, { facet: createdFacet });
            return;
          }
          this.#sendMethodNotAllowed(response);
          return;
        }

        if (
          segments.length === Router.#WorldState.SegmentCountRelChildItem &&
          segments[Router.#WorldState.RouteIndex] === Router.#WorldState.Segment.Relationships &&
          segments[Router.#WorldState.ItemIdIndex].length > Router.#WorldState.Zero &&
          segments[Router.#WorldState.ChildCollectionIndex] === Router.#WorldState.Segment.Facets &&
          segments[Router.#WorldState.ChildIdIndex].length > Router.#WorldState.Zero
        ) {
          const ws = Router.#WorldState;
          const relationshipId = segments[ws.ItemIdIndex];
          const facetId = segments[ws.ChildIdIndex];
          if (method === ws.Method.Patch) {
            this.#requireEnsembleCampaign(campaignId);
            const body = await Security.readJsonBody(request);
            this.#assertAllowedKeys(body, ws.FacetPatchKeys, ws.Label.FacetPatch);
            if (Object.keys(body).length === ws.Zero) {
              throw this.#createHttpError(ws.Status.BadRequest, ws.Messages.EmptyPatch);
            }
            if (body.kind !== undefined) {
              RelationshipFacetKind.label(body.kind);
            }
            if (body.strength !== undefined) {
              RelationshipFacetStrength.label(body.strength);
            }
            if (body.status !== undefined) {
              RelationshipFacetStatus.label(body.status);
            }
            if (body.visibility !== undefined) {
              WorldStateVisibility.label(body.visibility);
            }
            this.#assertOptionalBoolean(body.pinned, ws.Messages.PinnedBoolean);
            this.#assertOptionalBoolean(body.needsReview, ws.Messages.NeedsReviewBoolean);
            this.#requireIdleCampaign(campaignId);
            const updatedFacet = await this.#withCampaignLock(campaignId, { exclusive: true }, async () => {
              await this.#awaitCampaignBookkeeping(campaignId);
              const existingFacet = this.#requireWorldStateFacet(campaignId, relationshipId, facetId);
              const updatePatch = { respectPinned: false };
              if (body.kind !== undefined) {
                updatePatch.kind = body.kind;
              }
              if (body.strength !== undefined) {
                updatePatch.strength = body.strength;
              }
              if (body.text !== undefined) {
                updatePatch.text = body.text;
              }
              if (body.status !== undefined) {
                updatePatch.status = body.status;
              }
              if (body.visibility !== undefined) {
                updatePatch.visibility = body.visibility;
              }
              if (body.knowers !== undefined) {
                const entityContext = this.#loadWorldStateEntityContext(campaignId);
                updatePatch.knowers = this.#resolveWorldStateKnowers(body.knowers, entityContext);
              }
              if (body.pinned !== undefined) {
                updatePatch.pinned = body.pinned;
              }
              if (body.needsReview !== undefined) {
                updatePatch.needsReview = body.needsReview;
              }
              const saved = this.#store.worldState.updateFacet(campaignId, existingFacet.id, updatePatch);
              this.#store.worldState.clearTurnSnapshots(campaignId);
              return saved;
            });
            this.#sendJson(response, ws.Status.Ok, { facet: updatedFacet });
            return;
          }
          if (method === ws.Method.Delete) {
            this.#requireEnsembleCampaign(campaignId);
            this.#requireIdleCampaign(campaignId);
            const deleted = await this.#withCampaignLock(campaignId, { exclusive: true }, async () => {
              await this.#awaitCampaignBookkeeping(campaignId);
              const existingFacet = this.#requireWorldStateFacet(campaignId, relationshipId, facetId);
              const didDelete = this.#store.worldState.deleteFacet(campaignId, existingFacet.id);
              if (didDelete) {
                this.#store.worldState.clearTurnSnapshots(campaignId);
              }
              return didDelete;
            });
            if (!deleted) {
              throw this.#createHttpError(ws.Status.NotFound, `${ws.Messages.FacetNotFoundPrefix}${facetId}`);
            }
            this.#sendJson(response, ws.Status.Ok, { deleted: true });
            return;
          }
          this.#sendMethodNotAllowed(response);
          return;
        }

        if (
          segments.length === Router.#WorldState.SegmentCountRelChildCollection &&
          segments[Router.#WorldState.RouteIndex] === Router.#WorldState.Segment.Relationships &&
          segments[Router.#WorldState.ItemIdIndex].length > Router.#WorldState.Zero &&
          segments[Router.#WorldState.ChildCollectionIndex] === Router.#WorldState.Segment.Milestones
        ) {
          const ws = Router.#WorldState;
          const relationshipId = segments[ws.ItemIdIndex];
          if (method === ws.Method.Post) {
            this.#requireEnsembleCampaign(campaignId);
            const body = await Security.readJsonBody(request);
            this.#assertAllowedKeys(body, ws.MilestoneCreateKeys, ws.Label.MilestoneCreate);
            if (body.weight !== undefined) {
              RelationshipMilestoneWeight.label(body.weight);
            }
            if (body.visibility !== undefined) {
              WorldStateVisibility.label(body.visibility);
            }
            this.#assertOptionalBoolean(body.pinned, ws.Messages.PinnedBoolean);
            this.#requireIdleCampaign(campaignId);
            const createdMilestone = await this.#withCampaignLock(campaignId, { exclusive: true }, async () => {
              await this.#awaitCampaignBookkeeping(campaignId);
              const existingRel = this.#requireWorldStateRelationship(campaignId, relationshipId);
              const createInput = {
                summary: body.summary,
                needsReview: false,
              };
              if (body.weight !== undefined) {
                createInput.weight = body.weight;
              }
              if (body.facetId !== undefined) {
                createInput.facetId = this.#resolveMilestoneFacetId(campaignId, existingRel.id, body.facetId);
              }
              if (body.day !== undefined) {
                createInput.day = body.day;
              }
              if (body.sceneNumber !== undefined) {
                createInput.sceneNumber = body.sceneNumber;
              }
              if (body.turnSeq !== undefined) {
                createInput.turnSeq = body.turnSeq;
              }
              if (body.visibility !== undefined) {
                createInput.visibility = body.visibility;
              }
              if (body.knowers !== undefined) {
                const entityContext = this.#loadWorldStateEntityContext(campaignId);
                createInput.knowers = this.#resolveWorldStateKnowers(body.knowers, entityContext);
              }
              if (body.pinned !== undefined) {
                createInput.pinned = body.pinned;
              }
              const saved = this.#store.worldState.createMilestone(campaignId, existingRel.id, createInput);
              this.#store.worldState.clearTurnSnapshots(campaignId);
              return saved;
            });
            this.#sendJson(response, ws.Status.Created, { milestone: createdMilestone });
            return;
          }
          this.#sendMethodNotAllowed(response);
          return;
        }

        if (
          segments.length === Router.#WorldState.SegmentCountRelChildItem &&
          segments[Router.#WorldState.RouteIndex] === Router.#WorldState.Segment.Relationships &&
          segments[Router.#WorldState.ItemIdIndex].length > Router.#WorldState.Zero &&
          segments[Router.#WorldState.ChildCollectionIndex] === Router.#WorldState.Segment.Milestones &&
          segments[Router.#WorldState.ChildIdIndex].length > Router.#WorldState.Zero
        ) {
          const ws = Router.#WorldState;
          const relationshipId = segments[ws.ItemIdIndex];
          const milestoneId = segments[ws.ChildIdIndex];
          if (method === ws.Method.Patch) {
            this.#requireEnsembleCampaign(campaignId);
            const body = await Security.readJsonBody(request);
            this.#assertAllowedKeys(body, ws.MilestonePatchKeys, ws.Label.MilestonePatch);
            if (Object.keys(body).length === ws.Zero) {
              throw this.#createHttpError(ws.Status.BadRequest, ws.Messages.EmptyPatch);
            }
            if (body.weight !== undefined) {
              RelationshipMilestoneWeight.label(body.weight);
            }
            if (body.visibility !== undefined) {
              WorldStateVisibility.label(body.visibility);
            }
            this.#assertOptionalBoolean(body.pinned, ws.Messages.PinnedBoolean);
            this.#assertOptionalBoolean(body.needsReview, ws.Messages.NeedsReviewBoolean);
            this.#requireIdleCampaign(campaignId);
            const updatedMilestone = await this.#withCampaignLock(campaignId, { exclusive: true }, async () => {
              await this.#awaitCampaignBookkeeping(campaignId);
              const existingMilestone = this.#requireWorldStateMilestone(campaignId, relationshipId, milestoneId);
              const updatePatch = { respectPinned: false };
              if (body.summary !== undefined) {
                updatePatch.summary = body.summary;
              }
              if (body.weight !== undefined) {
                updatePatch.weight = body.weight;
              }
              if (body.facetId !== undefined) {
                updatePatch.facetId = this.#resolveMilestoneFacetId(
                  campaignId,
                  existingMilestone.relationshipId,
                  body.facetId,
                );
              }
              if (body.day !== undefined) {
                updatePatch.day = body.day;
              }
              if (body.sceneNumber !== undefined) {
                updatePatch.sceneNumber = body.sceneNumber;
              }
              if (body.turnSeq !== undefined) {
                updatePatch.turnSeq = body.turnSeq;
              }
              if (body.visibility !== undefined) {
                updatePatch.visibility = body.visibility;
              }
              if (body.knowers !== undefined) {
                const entityContext = this.#loadWorldStateEntityContext(campaignId);
                updatePatch.knowers = this.#resolveWorldStateKnowers(body.knowers, entityContext);
              }
              if (body.pinned !== undefined) {
                updatePatch.pinned = body.pinned;
              }
              if (body.needsReview !== undefined) {
                updatePatch.needsReview = body.needsReview;
              }
              const saved = this.#store.worldState.updateMilestone(campaignId, existingMilestone.id, updatePatch);
              this.#store.worldState.clearTurnSnapshots(campaignId);
              return saved;
            });
            this.#sendJson(response, ws.Status.Ok, { milestone: updatedMilestone });
            return;
          }
          if (method === ws.Method.Delete) {
            this.#requireEnsembleCampaign(campaignId);
            this.#requireIdleCampaign(campaignId);
            const deleted = await this.#withCampaignLock(campaignId, { exclusive: true }, async () => {
              await this.#awaitCampaignBookkeeping(campaignId);
              const existingMilestone = this.#requireWorldStateMilestone(campaignId, relationshipId, milestoneId);
              const didDelete = this.#store.worldState.deleteMilestone(campaignId, existingMilestone.id);
              if (didDelete) {
                this.#store.worldState.clearTurnSnapshots(campaignId);
              }
              return didDelete;
            });
            if (!deleted) {
              throw this.#createHttpError(ws.Status.NotFound, `${ws.Messages.MilestoneNotFoundPrefix}${milestoneId}`);
            }
            this.#sendJson(response, ws.Status.Ok, { deleted: true });
            return;
          }
          this.#sendMethodNotAllowed(response);
          return;
        }

        if (
          segments.length === Router.#WorldState.SegmentCountCollection &&
          segments[Router.#WorldState.RouteIndex] === Router.#WorldState.Segment.Pacts
        ) {
          const ws = Router.#WorldState;
          if (method === ws.Method.Post) {
            this.#requireEnsembleCampaign(campaignId);
            const body = await Security.readJsonBody(request);
            this.#assertAllowedKeys(body, ws.PactCreateKeys, ws.Label.PactCreate);
            if (body.visibility !== undefined) {
              WorldStateVisibility.label(body.visibility);
            }
            this.#requireIdleCampaign(campaignId);
            const createdPact = await this.#withCampaignLock(campaignId, { exclusive: true }, async () => {
              await this.#awaitCampaignBookkeeping(campaignId);
              const entityContext = this.#loadWorldStateEntityContext(campaignId);
              const fromEntity = this.#resolveWorldStateEndpoint(body, true, entityContext);
              const toEntity = this.#resolveWorldStateEndpoint(body, false, entityContext);
              const createInput = {
                fromKind: fromEntity.kind,
                fromRef: fromEntity.ref,
                fromLabel: fromEntity.label,
                toKind: toEntity.kind,
                toRef: toEntity.ref,
                toLabel: toEntity.label,
                summary: body.summary,
              };
              if (body.visibility !== undefined) {
                createInput.visibility = body.visibility;
              }
              if (body.knowers !== undefined) {
                createInput.knowers = this.#resolveWorldStateKnowers(body.knowers, entityContext);
              }
              if (body.pinned !== undefined) {
                createInput.pinned = body.pinned;
              }
              return this.#store.worldState.createPact(campaignId, createInput);
            });
            this.#sendJson(response, ws.Status.Created, { pact: createdPact });
            return;
          }
          this.#sendMethodNotAllowed(response);
          return;
        }

        if (
          segments.length === Router.#WorldState.SegmentCountItem &&
          segments[Router.#WorldState.RouteIndex] === Router.#WorldState.Segment.Pacts &&
          segments[Router.#WorldState.ItemIdIndex].length > Router.#WorldState.Zero
        ) {
          const ws = Router.#WorldState;
          const pactId = segments[ws.ItemIdIndex];
          if (method === ws.Method.Patch) {
            this.#requireEnsembleCampaign(campaignId);
            const body = await Security.readJsonBody(request);
            this.#assertAllowedKeys(body, ws.PactPatchKeys, ws.Label.PactPatch);
            if (Object.keys(body).length === ws.Zero) {
              throw this.#createHttpError(ws.Status.BadRequest, ws.Messages.EmptyPatch);
            }
            if (body.visibility !== undefined) {
              WorldStateVisibility.label(body.visibility);
            }
            this.#requireIdleCampaign(campaignId);
            const updatedPact = await this.#withCampaignLock(campaignId, { exclusive: true }, async () => {
              await this.#awaitCampaignBookkeeping(campaignId);
              const updatePatch = {};
              if (body.summary !== undefined) {
                updatePatch.summary = body.summary;
              }
              if (body.status !== undefined) {
                updatePatch.status = body.status;
              }
              if (body.endReason !== undefined) {
                updatePatch.endReason = body.endReason;
              }
              if (body.visibility !== undefined) {
                updatePatch.visibility = body.visibility;
              }
              if (body.knowers !== undefined) {
                const entityContext = this.#loadWorldStateEntityContext(campaignId);
                updatePatch.knowers = this.#resolveWorldStateKnowers(body.knowers, entityContext);
              }
              if (body.pinned !== undefined) {
                updatePatch.pinned = body.pinned;
              }
              const updated = this.#store.worldState.updatePact(campaignId, pactId, updatePatch);
              if (updated === null) {
                throw this.#createHttpError(ws.Status.NotFound, `${ws.Messages.PactNotFoundPrefix}${pactId}`);
              }
              return updated;
            });
            this.#sendJson(response, ws.Status.Ok, { pact: updatedPact });
            return;
          }
          if (method === ws.Method.Delete) {
            this.#requireEnsembleCampaign(campaignId);
            this.#requireIdleCampaign(campaignId);
            const deleted = await this.#withCampaignLock(campaignId, { exclusive: true }, async () => {
              await this.#awaitCampaignBookkeeping(campaignId);
              return this.#store.worldState.deletePact(campaignId, pactId);
            });
            if (!deleted) {
              throw this.#createHttpError(ws.Status.NotFound, `${ws.Messages.PactNotFoundPrefix}${pactId}`);
            }
            this.#sendJson(response, ws.Status.Ok, { deleted: true });
            return;
          }
          this.#sendMethodNotAllowed(response);
          return;
        }

        if (
          segments.length === Router.#WorldState.SegmentCountMigrateAction &&
          segments[Router.#WorldState.RouteIndex] === Router.#WorldState.Segment.WorldState &&
          segments[Router.#WorldState.MigrateIndex] === Router.#WorldState.Segment.Migrate
        ) {
          const ws = Router.#WorldState;
          await this.#handleWorldStateBatchAction(request, response, method, campaignId, segments[ws.MigrateActionIndex], {
            service: this.#worldStateMigrationService,
            unavailableMessage: ws.Messages.MigrationUnavailable,
            previewLabel: ws.Label.MigrationPreview,
            applyLabel: ws.Label.MigrationApply,
            dismissLabel: ws.Label.MigrationDismiss,
            allowedApplyKeys: WorldStateMigrationService.Settings.AllowedApplyPayloadKeys,
            runPreview: (options) => this.#worldStateMigrationService.preview(campaignId, options),
            runApply: (body) => this.#worldStateMigrationService.apply(campaignId, body),
            runDismiss: () => this.#worldStateMigrationService.dismiss(campaignId),
          });
          return;
        }

        if (
          segments.length === Router.#WorldState.SegmentCountMigrateAction &&
          segments[Router.#WorldState.RouteIndex] === Router.#WorldState.Segment.WorldState &&
          segments[Router.#WorldState.MigrateIndex] === Router.#WorldState.Segment.RestructureRelationships
        ) {
          const ws = Router.#WorldState;
          await this.#handleWorldStateBatchAction(request, response, method, campaignId, segments[ws.MigrateActionIndex], {
            service: this.#relationshipRestructureService,
            unavailableMessage: ws.Messages.RelationshipRestructureUnavailable,
            previewLabel: ws.Label.RestructurePreview,
            applyLabel: ws.Label.RestructureApply,
            dismissLabel: ws.Label.RestructureDismiss,
            allowedApplyKeys: RelationshipRestructureService.Settings.AllowedApplyPayloadKeys,
            runPreview: (options) => this.#relationshipRestructureService.previewStream({ campaignId, ...options }),
            runApply: (body) => this.#relationshipRestructureService.apply(campaignId, body),
            runDismiss: () => this.#relationshipRestructureService.dismiss(campaignId),
          });
          return;
        }

        if (segments.length === 5 && segments[3] === Router.#Generator.Segment) {
          const campaignAction = segments[4];
          const campaignGeneratorRouteMap = new Map([
            [
              Router.#Generator.Route.EncounterConfig,
              {
                keys: Router.#Generator.CampaignEncounterConfigKeys,
                context: Router.#Generator.Context.CampaignEncounterConfig,
                resolveCampaign: () => this.#requireCampaign(campaignId),
                execute: ({ campaign, body, modelOverride, signal }) => {
                  const { scenario, player, cast } = this.#loadCampaignGeneratorContext(campaign);
                  return this.#campaignGeneratorService.generateEncounterConfig({
                    scenario,
                    player,
                    cast,
                    regionPrompt: body.regionPrompt,
                    currentConfig: campaign.encounterConfig,
                    campaignId: campaign.id,
                    modelOverride,
                    signal,
                  });
                },
              },
            ],
            [
              Router.#Generator.Route.EncounterNpcs,
              {
                keys: Router.#Generator.CampaignEncounterNpcsKeys,
                context: Router.#Generator.Context.CampaignEncounterNpcs,
                resolveCampaign: () => this.#requireCampaign(campaignId),
                execute: ({ campaign, body, modelOverride, signal }) => {
                  const { cast } = this.#loadCampaignGeneratorContext(campaign);
                  const activeNpcs = this.#store
                    .listAllEncounterNpcs(campaignId)
                    .filter((npc) => npc.presence !== EncounterNpcPresence.Departed);
                  const glossary = this.#store.listAllGlossaryEntries(campaignId);
                  return this.#campaignGeneratorService.generateEncounterNpcs({
                    campaign,
                    encounterConfig: campaign.encounterConfig,
                    rolledSlots: body.rolledSlots,
                    customPrompt: body.customPrompt,
                    activeNpcs,
                    cast,
                    glossary,
                    modelOverride,
                    signal,
                  });
                },
              },
            ],
            [
              Router.#Generator.Route.Glossary,
              {
                keys: Router.#Generator.CampaignGlossaryKeys,
                context: Router.#Generator.Context.CampaignGlossary,
                resolveCampaign: () => this.#requireCampaign(campaignId),
                execute: ({ campaign, body, modelOverride, signal }) => {
                  const { scenario, player, cast } = this.#loadCampaignGeneratorContext(campaign);
                  const existingEntries = this.#store.listAllGlossaryEntries(campaignId);
                  return this.#campaignGeneratorService.generateGlossary({
                    scenario,
                    player,
                    cast,
                    existingEntries,
                    guidance: body.guidance,
                    count: body.count,
                    campaignId: campaign.id,
                    modelOverride,
                    signal,
                  });
                },
              },
            ],
          ]);
          const campaignRouteSpec = campaignGeneratorRouteMap.get(campaignAction);
          if (campaignRouteSpec !== undefined) {
            await this.#handleGeneratorPost({
              request,
              response,
              method,
              allowEmptyBody: true,
              resolveCampaign: campaignRouteSpec.resolveCampaign,
              keys: campaignRouteSpec.keys,
              context: campaignRouteSpec.context,
              execute: campaignRouteSpec.execute,
            });
            return;
          }
        }
      }

      if (
        segments.length >= Router.#Library.SegmentCountCollection &&
        segments[Router.#Library.LibrarySegmentIndex] === Router.#Library.Segment
      ) {
        const resourceSegment = segments[Router.#Library.ResourceSegmentIndex];

        if (resourceSegment === Router.#Library.WorldTemplatesSegment) {
          if (segments.length === Router.#Library.SegmentCountCollection) {
            if (method === Router.#Solo.Method.Get) {
              const limit = this.#parseIntParam(
                searchParams.get(Router.#Library.LimitRule.name),
                Router.#Library.LimitRule,
              );
              const after = this.#parseCursorParam(searchParams);
              const query = searchParams.get(Router.#Library.Param.Query);
              this.#sendJson(
                response,
                Router.#Library.Status.Ok,
                this.#store.listWorldTemplates({ limit, after, q: query }),
              );
              return;
            }
            if (method === Router.#Solo.Method.Post) {
              const body = await Security.readJsonBody(request, {
                maxBytes: Router.#Library.WorldTemplateMaxBodyBytes,
              });
              this.#assertAllowedKeys(
                body,
                WorldTemplate.Settings.AllowedInputKeys,
                Router.#Library.Label.WorldTemplate,
              );
              const template = this.#store.createWorldTemplate(body);
              this.#sendJson(response, Router.#Library.Status.Created, { template });
              return;
            }
            this.#sendMethodNotAllowed(response);
            return;
          }

          if (
            segments.length === Router.#Library.SegmentCountItem &&
            segments[Router.#Library.ItemIdIndex] === Router.#Library.RestoreStartersSegment
          ) {
            if (method !== Router.#Solo.Method.Post) {
              this.#sendMethodNotAllowed(response);
              return;
            }
            const body = await Security.readJsonBody(request, { allowEmpty: true });
            this.#assertAllowedKeys(
              body,
              LibraryStore.Settings.RestoreStarterOptionsKeys,
              Router.#Library.Label.WorldTemplateRestore,
            );
            const restored = this.#store.restoreStarterWorldTemplates(body);
            this.#sendJson(response, Router.#Library.Status.Ok, restored);
            return;
          }

          if (
            segments.length === Router.#Library.SegmentCountItem &&
            segments[Router.#Library.ItemIdIndex].length > Router.#Library.Zero
          ) {
            const templateId = segments[Router.#Library.ItemIdIndex];
            if (method === Router.#Solo.Method.Get) {
              const template = this.#store.getWorldTemplate(templateId);
              if (template === null) {
                throw this.#createHttpError(
                  Router.#Library.Status.NotFound,
                  Router.#Library.Messages.worldTemplateNotFound(templateId),
                );
              }
              this.#sendJson(response, Router.#Library.Status.Ok, { template });
              return;
            }
            if (method === Router.#Solo.Method.Patch) {
              const body = await Security.readJsonBody(request, {
                maxBytes: Router.#Library.WorldTemplateMaxBodyBytes,
              });
              this.#assertAllowedKeys(
                body,
                WorldTemplate.Settings.AllowedPatchKeys,
                Router.#Library.Label.WorldTemplate,
              );
              const template = this.#store.updateWorldTemplate(templateId, body);
              if (template === null) {
                throw this.#createHttpError(
                  Router.#Library.Status.NotFound,
                  Router.#Library.Messages.worldTemplateNotFound(templateId),
                );
              }
              this.#sendJson(response, Router.#Library.Status.Ok, { template });
              return;
            }
            if (method === Router.#Solo.Method.Delete) {
              const deleted = this.#store.deleteWorldTemplate(templateId);
              if (!deleted) {
                throw this.#createHttpError(
                  Router.#Library.Status.NotFound,
                  Router.#Library.Messages.worldTemplateNotFound(templateId),
                );
              }
              this.#sendJson(response, Router.#Library.Status.Ok, { deleted: true, id: templateId.trim() });
              return;
            }
            this.#sendMethodNotAllowed(response);
            return;
          }

          if (
            segments.length === Router.#Library.SegmentCountAction &&
            segments[Router.#Library.ItemIdIndex].length > Router.#Library.Zero &&
            segments[Router.#Library.ActionSegmentIndex] === Router.#Library.DuplicateSegment
          ) {
            if (method !== Router.#Solo.Method.Post) {
              this.#sendMethodNotAllowed(response);
              return;
            }
            const templateId = segments[Router.#Library.ItemIdIndex];
            const body = await Security.readJsonBody(request, { allowEmpty: true });
            this.#assertAllowedKeys(
              body,
              LibraryStore.Settings.DuplicateWorldOptionsKeys,
              Router.#Library.Label.WorldTemplateDuplicate,
            );
            const template = this.#store.duplicateWorldTemplate(templateId, body);
            if (template === null) {
              throw this.#createHttpError(
                Router.#Library.Status.NotFound,
                Router.#Library.Messages.worldTemplateNotFound(templateId),
              );
            }
            this.#sendJson(response, Router.#Library.Status.Created, { template });
            return;
          }

          if (
            segments.length === Router.#Library.SegmentCountAction &&
            segments[Router.#Library.ItemIdIndex].length > Router.#Library.Zero &&
            segments[Router.#Library.ActionSegmentIndex] === Router.#Library.PreviewSegment
          ) {
            if (method !== Router.#Solo.Method.Post) {
              this.#sendMethodNotAllowed(response);
              return;
            }
            const templateId = segments[Router.#Library.ItemIdIndex];
            const body = await Security.readJsonBody(request, { allowEmpty: true });
            this.#assertAllowedKeys(
              body,
              WorldTemplate.Settings.AllowedResolveOptionsKeys,
              Router.#Library.Label.WorldTemplatePreview,
            );
            const template = this.#store.getWorldTemplate(templateId);
            if (template === null) {
              throw this.#createHttpError(
                Router.#Library.Status.NotFound,
                Router.#Library.Messages.worldTemplateNotFound(templateId),
              );
            }
            const resolved = WorldTemplate.resolve(template, body);
            this.#sendJson(response, Router.#Library.Status.Ok, { resolved });
            return;
          }
        }

        if (resourceSegment === Router.#Library.CharactersSegment) {
          if (segments.length === Router.#Library.SegmentCountCollection) {
            if (method === Router.#Solo.Method.Get) {
              const limit = this.#parseIntParam(
                searchParams.get(Router.#Library.LimitRule.name),
                Router.#Library.LimitRule,
              );
              const after = this.#parseCursorParam(searchParams);
              const query = searchParams.get(Router.#Library.Param.Query);
              const rawRole = searchParams.get(Router.#Library.Param.Role);
              const trimmedRole = typeof rawRole === Router.#Logging.TypeNames.String
                ? rawRole.trim()
                : Router.#Avatar.EmptyText;
              const role = trimmedRole.length > Router.#Library.Zero ? trimmedRole : null;
              this.#sendJson(
                response,
                Router.#Library.Status.Ok,
                this.#store.listCharacterTemplates({ role, limit, after, q: query }),
              );
              return;
            }
            if (method === Router.#Solo.Method.Post) {
              const body = await Security.readJsonBody(request);
              this.#assertAllowedKeys(
                body,
                CharacterTemplate.Settings.AllowedInputKeys,
                Router.#Library.Label.CharacterTemplate,
              );
              const characterTemplate = this.#store.createCharacterTemplate(body);
              this.#sendJson(response, Router.#Library.Status.Created, { characterTemplate });
              return;
            }
            this.#sendMethodNotAllowed(response);
            return;
          }

          if (
            segments.length === Router.#Library.SegmentCountItem &&
            segments[Router.#Library.ItemIdIndex].length > Router.#Library.Zero
          ) {
            const templateId = segments[Router.#Library.ItemIdIndex];
            if (method === Router.#Solo.Method.Get) {
              const characterTemplate = this.#store.getCharacterTemplate(templateId);
              if (characterTemplate === null) {
                throw this.#createHttpError(
                  Router.#Library.Status.NotFound,
                  Router.#Library.Messages.characterTemplateNotFound(templateId),
                );
              }
              this.#sendJson(response, Router.#Library.Status.Ok, { characterTemplate });
              return;
            }
            if (method === Router.#Solo.Method.Patch) {
              const body = await Security.readJsonBody(request);
              this.#assertAllowedKeys(
                body,
                CharacterTemplate.Settings.AllowedInputKeys,
                Router.#Library.Label.CharacterTemplate,
              );
              const characterTemplate = this.#store.updateCharacterTemplate(templateId, body);
              if (characterTemplate === null) {
                throw this.#createHttpError(
                  Router.#Library.Status.NotFound,
                  Router.#Library.Messages.characterTemplateNotFound(templateId),
                );
              }
              this.#sendJson(response, Router.#Library.Status.Ok, { characterTemplate });
              return;
            }
            if (method === Router.#Solo.Method.Delete) {
              const deleted = this.#store.deleteCharacterTemplate(templateId);
              if (!deleted) {
                throw this.#createHttpError(
                  Router.#Library.Status.NotFound,
                  Router.#Library.Messages.characterTemplateNotFound(templateId),
                );
              }
              this.#sendJson(response, Router.#Library.Status.Ok, { deleted: true, id: templateId.trim() });
              return;
            }
            this.#sendMethodNotAllowed(response);
            return;
          }

          if (
            segments.length === Router.#Library.SegmentCountAction &&
            segments[Router.#Library.ItemIdIndex].length > Router.#Library.Zero &&
            segments[Router.#Library.ActionSegmentIndex] === Router.#Library.DuplicateSegment
          ) {
            if (method !== Router.#Solo.Method.Post) {
              this.#sendMethodNotAllowed(response);
              return;
            }
            const templateId = segments[Router.#Library.ItemIdIndex];
            const body = await Security.readJsonBody(request, { allowEmpty: true });
            this.#assertAllowedKeys(
              body,
              LibraryStore.Settings.DuplicateCharacterOptionsKeys,
              Router.#Library.Label.CharacterTemplateDuplicate,
            );
            const characterTemplate = this.#store.duplicateCharacterTemplate(templateId, body);
            if (characterTemplate === null) {
              throw this.#createHttpError(
                Router.#Library.Status.NotFound,
                Router.#Library.Messages.characterTemplateNotFound(templateId),
              );
            }
            this.#sendJson(response, Router.#Library.Status.Created, { characterTemplate });
            return;
          }

          if (
            segments.length === Router.#Library.SegmentCountAction &&
            segments[Router.#Library.ItemIdIndex].length > Router.#Library.Zero &&
            segments[Router.#Library.ActionSegmentIndex] === Router.#Avatar.Segment
          ) {
            const templateId = segments[Router.#Library.ItemIdIndex];
            if (method === Router.#Avatar.MethodGet) {
              const template = this.#store.getCharacterTemplate(templateId);
              if (template === null) {
                throw this.#createHttpError(
                  Router.#Library.Status.NotFound,
                  Router.#Library.Messages.characterTemplateNotFound(templateId),
                );
              }
              const avatar = this.#store.getCharacterTemplateAvatar(templateId);
              if (avatar === null) {
                throw this.#createHttpError(
                  Router.#Library.Status.NotFound,
                  Router.#Library.Messages.characterTemplateAvatarNotFound(templateId),
                );
              }
              this.#sendAvatarBlob(request, response, {
                entityId: template.id,
                avatar,
                searchParams,
              });
              return;
            }
            if (method === Router.#Avatar.MethodPut) {
              const existingTemplate = this.#store.getCharacterTemplate(templateId);
              if (existingTemplate === null) {
                throw this.#createHttpError(
                  Router.#Library.Status.NotFound,
                  Router.#Library.Messages.characterTemplateNotFound(templateId),
                );
              }
              const upload = await this.#readValidatedAvatarUpload(request);
              const characterTemplate = this.#store.upsertCharacterTemplateAvatar(templateId, upload);
              if (characterTemplate === null) {
                throw this.#createHttpError(
                  Router.#Library.Status.NotFound,
                  Router.#Library.Messages.characterTemplateNotFound(templateId),
                );
              }
              this.#sendJson(response, Router.#Library.Status.Ok, { characterTemplate });
              return;
            }
            if (method === Router.#Avatar.MethodDelete) {
              const characterTemplate = this.#store.deleteCharacterTemplateAvatar(templateId);
              if (characterTemplate === null) {
                throw this.#createHttpError(
                  Router.#Library.Status.NotFound,
                  Router.#Library.Messages.characterTemplateNotFound(templateId),
                );
              }
              this.#sendJson(response, Router.#Library.Status.Ok, { characterTemplate });
              return;
            }
            this.#sendMethodNotAllowed(response);
            return;
          }

          if (
            segments.length === Router.#Library.SegmentCountAvatarGenerate &&
            segments[Router.#Library.ItemIdIndex].length > Router.#Library.Zero &&
            segments[Router.#Library.ActionSegmentIndex] === Router.#Avatar.Segment &&
            segments[Router.#Library.SubActionSegmentIndex] === Router.#Avatar.GenerateSegment
          ) {
            if (method !== Router.#Avatar.MethodPost) {
              this.#sendMethodNotAllowed(response);
              return;
            }
            const templateId = segments[Router.#Library.ItemIdIndex];
            const template = this.#store.getCharacterTemplate(templateId);
            if (template === null) {
              throw this.#createHttpError(
                Router.#Library.Status.NotFound,
                Router.#Library.Messages.characterTemplateNotFound(templateId),
              );
            }
            const generated = await this.#generateAvatarImage(request, response, {
              campaignId: null,
              campaignTitle: null,
              characterName: template.name,
            });
            this.#sendJson(response, Router.#Avatar.StatusOk, generated);
            return;
          }
        }
      }

      if (
        segments.length >= Router.#Builder.SegmentCountCollection &&
        segments[Router.#Builder.BuilderSegmentIndex] === Router.#Builder.Segment &&
        segments[Router.#Builder.DraftsSegmentIndex] === Router.#Builder.DraftsSegment
      ) {
        if (segments.length === Router.#Builder.SegmentCountCollection) {
          if (method === Router.#Solo.Method.Get) {
            const limit = this.#parseIntParam(
              searchParams.get(Router.#Builder.LimitRule.name),
              Router.#Builder.LimitRule,
            );
            const after = this.#parseCursorParam(searchParams);
            const query = searchParams.get(Router.#Builder.QueryParam);
            this.#sendJson(
              response,
              Router.#Builder.Status.Ok,
              this.#store.listBuilderDrafts({ limit, after, q: query }),
            );
            return;
          }
          if (method === Router.#Solo.Method.Post) {
            const body = await Security.readJsonBody(request, {
              maxBytes: Router.#Builder.MaxBodyBytes,
              allowEmpty: true,
            });
            this.#assertAllowedKeys(body, Router.#Builder.CreatePatchKeys, Router.#Builder.Label.Draft);
            const draft = this.#store.createBuilderDraft(body);
            this.#sendJson(response, Router.#Builder.Status.Created, { draft });
            return;
          }
          this.#sendMethodNotAllowed(response);
          return;
        }

        if (
          segments.length === Router.#Builder.SegmentCountItem &&
          segments[Router.#Builder.DraftIdIndex].length > Router.#Builder.Zero
        ) {
          const draftId = segments[Router.#Builder.DraftIdIndex];
          if (method === Router.#Solo.Method.Get) {
            const draft = this.#store.getBuilderDraft(draftId);
            if (draft === null) {
              throw this.#createHttpError(
                Router.#Builder.Status.NotFound,
                Router.#Builder.Messages.draftNotFound(draftId),
              );
            }
            this.#sendJson(response, Router.#Builder.Status.Ok, { draft });
            return;
          }
          if (method === Router.#Solo.Method.Patch) {
            const body = await Security.readJsonBody(request, { maxBytes: Router.#Builder.MaxBodyBytes });
            this.#assertAllowedKeys(body, Router.#Builder.CreatePatchKeys, Router.#Builder.Label.Draft);
            const draft = this.#store.updateBuilderDraft(draftId, body);
            if (draft === null) {
              throw this.#createHttpError(
                Router.#Builder.Status.NotFound,
                Router.#Builder.Messages.draftNotFound(draftId),
              );
            }
            this.#sendJson(response, Router.#Builder.Status.Ok, { draft });
            return;
          }
          if (method === Router.#Solo.Method.Delete) {
            const deleted = this.#store.deleteBuilderDraft(draftId);
            if (!deleted) {
              throw this.#createHttpError(
                Router.#Builder.Status.NotFound,
                Router.#Builder.Messages.draftNotFound(draftId),
              );
            }
            this.#sendJson(response, Router.#Builder.Status.Ok, { deleted: true, id: draftId.trim() });
            return;
          }
          this.#sendMethodNotAllowed(response);
          return;
        }

        if (
          segments.length === Router.#Builder.SegmentCountAction &&
          segments[Router.#Builder.DraftIdIndex].length > Router.#Builder.Zero &&
          segments[Router.#Builder.ActionSegmentIndex] === Router.#Builder.DuplicateSegment
        ) {
          if (method !== Router.#Solo.Method.Post) {
            this.#sendMethodNotAllowed(response);
            return;
          }
          const draftId = segments[Router.#Builder.DraftIdIndex];
          const body = await Security.readJsonBody(request, { allowEmpty: true });
          this.#assertAllowedKeys(body, Router.#Builder.DuplicateKeys, Router.#Builder.Label.DraftDuplicate);
          const draft = this.#store.duplicateBuilderDraft(draftId, body);
          if (draft === null) {
            throw this.#createHttpError(
              Router.#Builder.Status.NotFound,
              Router.#Builder.Messages.draftNotFound(draftId),
            );
          }
          this.#sendJson(response, Router.#Builder.Status.Created, { draft });
          return;
        }
      }

      this.#sendJson(response, 404, { error: 'Not found.' });
    } catch (error) {
      const statusCode = this.#mapErrorStatusCode(error, Router.#Logging.StatusCodeServerError);
      if (
        statusCode >= Router.#Logging.StatusCodeServerError &&
        !syncErrorLogged &&
        !AbortError.is(error)
      ) {
        this.#serverLog?.error(
          Router.#Logging.Scope.HttpError,
          { method, path: pathname, statusCode },
          error,
          extraSecrets,
        );
      }
      if (!response.headersSent && !response.writableEnded && !response.destroyed) {
        const rawMessage = error instanceof Error ? error.message : String(error);
        const safeMessage = this.#redactMessage(rawMessage, extraSecrets);
        const extraHeaders = statusCode === Router.#Logging.StatusCodePayloadTooLarge
          ? Router.#Logging.ConnectionCloseHeaders
          : Router.#Logging.EmptyHeaders;
        this.#sendJson(response, statusCode, { error: safeMessage }, extraHeaders);
        return;
      }
      if (!response.writableEnded && !response.destroyed) {
        response.end();
      }
    }
  }

  /**
   * @param {unknown} rawValue
   * @param {string} fieldName
   * @returns {void}
   * @throws {Error}
   */
  #validateOptionalImageModelSetting(rawValue, fieldName) {
    if (typeof rawValue !== Router.#Logging.TypeNames.String) {
      throw this.#createHttpError(
        Router.#Avatar.StatusBadRequest,
        Router.#Avatar.Messages.imageModelSettingType(fieldName),
      );
    }
    if (Router.#Avatar.ControlPattern.test(rawValue)) {
      throw this.#createHttpError(
        Router.#Avatar.StatusBadRequest,
        Router.#Avatar.Messages.imageModelSettingChars(fieldName),
      );
    }
    const trimmedModel = rawValue.trim();
    if (trimmedModel.length > Router.#Avatar.Zero && !ModelCatalog.isValidModelId(trimmedModel)) {
      throw this.#createHttpError(
        Router.#Avatar.StatusBadRequest,
        Router.#Avatar.Messages.invalidImageModelSettingId(fieldName, trimmedModel),
      );
    }
  }

  /**
   * @returns {void}
   * @throws {Error}
   */
  #requireSceneImageGenerationReady() {
    if (this.#sceneImageService === null) {
      throw this.#createHttpError(
        Router.#SceneImages.Status.ServiceUnavailable,
        Router.#SceneImages.Messages.Unavailable,
      );
    }
    const resolvedKey = WorldsConfig.resolveApiKey(this.#config);
    if (resolvedKey.key === null || resolvedKey.key.trim().length === Router.#SceneImages.Zero) {
      throw this.#createHttpError(
        Router.#SceneImages.Status.ServiceUnavailable,
        Router.#SceneImages.Messages.MissingApiKey,
      );
    }
  }

  /**
   * @param {import('node:http').ServerResponse} response
   * @param {unknown} error
   * @param {ReadonlyArray<string>} extraSecrets
   * @returns {boolean}
   */
  #handleSceneImageRefusal(response, error, extraSecrets) {
    if (
      error !== null &&
      typeof error === Router.#Logging.TypeNames.Object &&
      error.isContentRefusal === true
    ) {
      const rawMessage = error instanceof Error ? error.message : String(error);
      const safeMessage = this.#redactMessage(rawMessage, extraSecrets);
      this.#sendJson(response, Router.#SceneImages.Status.UnprocessableEntity, {
        error: safeMessage,
        refused: true,
      });
      return true;
    }
    return false;
  }

  /**
   * @param {import('node:http').IncomingMessage} request
   * @param {import('node:http').ServerResponse} response
   * @param {{entityId: string, avatar: {mimeType: string, imageBlob: Buffer, updatedAt: string}, searchParams: URLSearchParams, etagPrefix?: string}} options
   * @returns {void}
   */
  #sendAvatarBlob(request, response, { entityId, avatar, searchParams, etagPrefix = Router.#Avatar.ETagPrefix }) {
    const etag = `${etagPrefix}${entityId}${Router.#Avatar.ETagDash}${avatar.updatedAt}${Router.#Avatar.ETagSuffix}`;
    const versionParam = searchParams.get(Router.#Avatar.VersionParam);
    const cacheControl = versionParam !== null && versionParam === avatar.updatedAt
      ? Router.#Avatar.ImmutableCacheControl
      : Router.#Avatar.NoStoreCacheControl;
    const ifNoneMatch = request.headers?.[Router.#Avatar.HeaderIfNoneMatch];
    if (typeof ifNoneMatch === Router.#Logging.TypeNames.String) {
      const etagTokens = ifNoneMatch.split(Router.#Avatar.CommaSeparator).map((token) => {
        const trimmedToken = token.trim();
        return trimmedToken.startsWith(Router.#Avatar.WeakETagPrefix)
          ? trimmedToken.slice(Router.#Avatar.WeakETagPrefix.length).trim()
          : trimmedToken;
      });
      if (etagTokens.includes(etag) || etagTokens.includes(Router.#Avatar.WildcardETag)) {
        response.writeHead(Router.#Avatar.StatusNotModified, {
          ...Security.SecurityHeaders,
          [Router.#Avatar.HeaderCacheControl]: cacheControl,
          [Router.#Avatar.HeaderETag]: etag,
        });
        response.end();
        return;
      }
    }
    response.writeHead(Router.#Avatar.StatusOk, {
      ...Security.SecurityHeaders,
      [Router.#Avatar.HeaderCacheControl]: cacheControl,
      [Router.#Avatar.HeaderContentType]: avatar.mimeType,
      [Router.#Avatar.HeaderContentLength]: String(avatar.imageBlob.length),
      [Router.#Avatar.HeaderETag]: etag,
    });
    response.end(avatar.imageBlob);
  }

  /**
   * @param {import('node:http').IncomingMessage} request
   * @returns {Promise<{mimeType: string, imageBlob: Buffer, prompt: string}>}
   * @throws {Error}
   */
  async #readValidatedAvatarUpload(request) {
    const body = await Security.readJsonBody(request, { maxBytes: Router.#Avatar.PutMaxBodyBytes });
    this.#assertAllowedKeys(body, Router.#Avatar.PutKeys, Router.#Avatar.Label);
    const normalizedPrompt = body.prompt === undefined
      ? Router.#Avatar.EmptyText
      : AvatarImage.normalizePrompt(body.prompt);
    const decoded = AvatarImage.decodeAndValidate(body.mimeType, body.dataBase64, {
      maxBytes: AvatarImage.Settings.MaxBytes,
    });
    return {
      mimeType: decoded.mimeType,
      imageBlob: decoded.imageBlob,
      prompt: normalizedPrompt,
    };
  }

  /**
   * @param {import('node:http').IncomingMessage} request
   * @param {import('node:http').ServerResponse} response
   * @param {{campaignId: string | null, campaignTitle: string | null, characterName: string}} options
   * @returns {Promise<{mimeType: string, dataBase64: string, model: string, prompt: string, usage: object}>}
   * @throws {Error}
   */
  async #generateAvatarImage(request, response, { campaignId, campaignTitle, characterName }) {
    return await this.#runWithAbortController(request, response, async (signal) => {
      const body = await Security.readJsonBody(request);
      this.#assertAllowedKeys(body, Router.#Avatar.GenerateKeys, Router.#Avatar.Label);
      if (typeof body.model !== Router.#Logging.TypeNames.String || body.model.trim().length === Router.#Avatar.Zero) {
        throw this.#createHttpError(
          Router.#Avatar.StatusBadRequest,
          Router.#Avatar.Messages.InvalidModelType,
        );
      }
      const model = body.model.trim();
      if (!ModelCatalog.isValidModelId(model)) {
        throw this.#createHttpError(
          Router.#Avatar.StatusBadRequest,
          Router.#Avatar.Messages.invalidModelId(model),
        );
      }
      if (typeof body.prompt !== Router.#Logging.TypeNames.String) {
        throw this.#createHttpError(
          Router.#Avatar.StatusBadRequest,
          Router.#Avatar.Messages.InvalidPrompt,
        );
      }
      const prompt = AvatarImage.normalizePrompt(body.prompt);
      if (prompt.length === Router.#Avatar.Zero) {
        throw this.#createHttpError(
          Router.#Avatar.StatusBadRequest,
          Router.#Avatar.Messages.InvalidPrompt,
        );
      }
      const catalogEntry = typeof this.#modelCatalog.getModel === Router.#Logging.TypeNames.Function
        ? this.#modelCatalog.getModel(model)
        : null;
      if (catalogEntry !== null && !catalogEntry.supportsImageOutput) {
        throw this.#createHttpError(
          Router.#Avatar.StatusBadRequest,
          Router.#Avatar.Messages.UnsupportedImageModel,
        );
      }
      const resolvedKey = WorldsConfig.resolveApiKey(this.#config);
      if (resolvedKey.key === null || resolvedKey.key.trim().length === Router.#Avatar.Zero) {
        throw this.#createHttpError(
          Router.#Avatar.StatusServiceUnavailable,
          Router.#Avatar.Messages.MissingApiKey,
        );
      }
      if (this.#client === null || typeof this.#client.generateImage !== Router.#Logging.TypeNames.Function) {
        throw this.#createHttpError(
          Router.#Avatar.StatusServiceUnavailable,
          Router.#Avatar.Messages.UnavailableClient,
        );
      }
      const providerOptions = ImageProviderOptions.resolve({
        settings: this.#store.getSettings(),
        catalogEntry,
      });
      const generated = await this.#client.generateImage({
        model,
        prompt,
        aspectRatio: Router.#Avatar.DefaultAspectRatio,
        providerOptions,
        campaignId,
        signal,
        logContext: {
          action: ReplyLogAction.GenerateAvatar,
          characterName,
          campaignTitle,
        },
      });
      return {
        mimeType: generated.mimeType,
        dataBase64: generated.dataBase64,
        model: generated.model,
        prompt,
        usage: generated.usage,
      };
    });
  }

  /**
   * @param {{request: import('node:http').IncomingMessage, response: import('node:http').ServerResponse, method: string, allowEmptyBody: boolean, resolveCampaign?: (() => object) | null, keys: ReadonlyArray<string>, context: string, execute: (args: {campaign: object | null, body: Record<string, unknown>, modelOverride: string | null, signal: AbortSignal}) => Promise<unknown>}} options
   * @returns {Promise<void>}
   * @throws {Error}
   */
  async #handleGeneratorPost({
    request,
    response,
    method,
    allowEmptyBody,
    resolveCampaign = null,
    keys,
    context,
    execute,
  }) {
    if (method !== Router.#Solo.Method.Post) {
      this.#sendJson(response, Router.#Generator.Status.MethodNotAllowed, {
        error: Router.#Generator.Messages.MethodNotAllowed,
      });
      return;
    }
    const generated = await this.#runWithAbortController(request, response, async (signal) => {
      const campaign = resolveCampaign !== null ? resolveCampaign() : null;
      const body = await Security.readJsonBody(request, { allowEmpty: allowEmptyBody });
      this.#assertAllowedKeys(body, keys, context);
      if (this.#campaignGeneratorService === null) {
        throw this.#createHttpError(
          Router.#Generator.Status.ServiceUnavailable,
          Router.#Generator.Messages.Unavailable,
        );
      }
      if (body.modelOverride !== undefined && body.modelOverride !== null && typeof body.modelOverride !== 'string') {
        throw this.#createHttpError(
          Router.#Generator.Status.BadRequest,
          Router.#Generator.Messages.InvalidModelOverride,
        );
      }
      const trimmedOverride = typeof body.modelOverride === 'string'
        ? body.modelOverride.trim()
        : Router.#Generator.EmptyText;
      const isOverride = trimmedOverride.length > 0;
      const defaultDirectorModel = (
        campaign !== null &&
        campaign.models !== undefined &&
        typeof campaign.models.director === CampaignModelSettings.Settings.TypeNames.String
      )
        ? campaign.models.director
        : this.#store.getSettings().models.director;
      const modelId = isOverride ? trimmedOverride : defaultDirectorModel;
      const availability = await this.#modelAvailability.checkResolvedModel(modelId, { isOverride, signal });
      if (!availability.ok) {
        throw this.#createHttpError(availability.statusCode, availability.message);
      }
      const modelOverride = isOverride ? trimmedOverride : null;
      return await execute({ campaign, body, modelOverride, signal });
    });
    this.#sendJson(response, Router.#Generator.Status.Ok, generated);
  }

  /**
   * @param {object} campaign
   * @returns {{scenario: {title: string, premise: string, styleNotes: string, worldDirection: string}, player: object | null, cast: Array<object>}}
   */
  #loadCampaignGeneratorContext(campaign) {
    const activeCharacters = this.#scribeService
      .listAllCharacters(campaign.id)
      .filter((character) => character.archived !== true);
    let player = null;
    const cast = [];
    for (const character of activeCharacters) {
      if (player === null && (character.id === campaign.playerCharacterId || character.isPlayer === true)) {
        player = character;
      } else {
        cast.push(character);
      }
    }
    return {
      scenario: {
        title: campaign.title,
        premise: campaign.premise,
        styleNotes: campaign.styleNotes,
        worldDirection: campaign.worldDirection,
      },
      player,
      cast,
    };
  }

  /**
   * @param {object} campaign
   * @param {string} text
   * @param {string} mode
   * @param {{flashbackDraft?: unknown}} [options]
   * @returns {Readonly<{mode: string, beats: ReadonlyArray<Readonly<{kind: string, speakerType: string, characterId: string | null, speakerName: string, text: string, explicit: boolean}>>}>}
   * @throws {TypeError | RangeError | ConflictError}
   */
  #readCampaignPlayerMessage(campaign, text, mode, options = {}) {
    const { flashbackDraft = null } = options;
    const characters = this.#scribeService.listAllCharacters(campaign.id);
    const player = campaign.playerCharacterId
      ? (characters.find((character) => character.id === campaign.playerCharacterId && !character.archived) ?? null)
      : null;
    let resolvedDraft = null;
    let presentIds = campaign.sceneState.presentIds;
    let remoteIds = campaign.sceneState.remoteIds;
    let activeEncounterNpcs = [];
    if (flashbackDraft !== null) {
      resolvedDraft = FlashbackDraft.resolve({
        rawDraft: flashbackDraft,
        campaign,
        characters,
      });
      presentIds = resolvedDraft.castIds;
      remoteIds = [];
    } else if (CampaignTypeProfile.for(campaign.campaignType).usesEncounterNpcs) {
      activeEncounterNpcs = this.#store
        .listAllEncounterNpcs(campaign.id)
        .filter((npc) => npc.presence !== EncounterNpcPresence.Departed);
    }
    const parsed = PlayerMessageReader.read({
      text,
      player,
      cast: characters,
      presentIds,
      remoteIds,
      activeEncounterNpcs,
      mode,
    });
    const inEffectiveFlashback =
      (campaign.sceneState?.flashback !== null && campaign.sceneState?.flashback !== undefined) ||
      resolvedDraft !== null;
    if (!inEffectiveFlashback) {
      return parsed;
    }
    const effectiveParticipantIds = resolvedDraft !== null
      ? resolvedDraft.castIds
      : [...campaign.sceneState.presentIds, ...campaign.sceneState.remoteIds];
    if (
      player !== null &&
      !effectiveParticipantIds.includes(player.id) &&
      parsed.beats.some((beat) => !beat.explicit && beat.kind === PlayerBeatKind.Player)
    ) {
      throw new RangeError(TurnEngine.Settings.FlashbackPlayerAbsentBareInputError);
    }
    return Object.freeze({
      mode: parsed.mode,
      beats: Object.freeze(
        parsed.beats.map((beat) => {
          if (beat.kind === PlayerBeatKind.Absent) {
            return Object.freeze({ ...beat, kind: PlayerBeatKind.Character });
          }
          return beat;
        }),
      ),
    });
  }

  /**
   * @param {unknown} modelsPayload
   * @param {{signal: AbortSignal, storedModels?: Record<string, string> | null}} options
   * @returns {Promise<string[]>}
   * @throws {Error}
   */
  async #validateAndCheckSlotModels(modelsPayload, { signal, storedModels = null }) {
    if (!CharacterCard.isPlainObject(modelsPayload)) {
      throw this.#createHttpError(Router.#Solo.Status.BadRequest, Router.#Solo.Messages.ModelsNotObject);
    }
    for (const [slotName, slotModel] of Object.entries(modelsPayload)) {
      if (!Router.#ModelSlots.has(slotName)) {
        throw this.#createHttpError(
          Router.#Solo.Status.BadRequest,
          Router.#Solo.Messages.unknownModelSlot(slotName),
        );
      }
      if (typeof slotModel !== CampaignModelSettings.Settings.TypeNames.String) {
        throw this.#createHttpError(
          Router.#Solo.Status.BadRequest,
          Router.#Solo.Messages.slotModelNotString(slotName),
        );
      }
    }
    const slotChecks = await this.#modelAvailability.checkSlotChanges(modelsPayload, { signal, storedModels });
    if (slotChecks.refusals.length > Router.#Solo.Zero) {
      throw this.#createHttpError(
        Router.#Solo.Status.BadRequest,
        slotChecks.refusals.join(Router.#Solo.Space),
      );
    }
    return slotChecks.warnings;
  }

  /**
   * @param {number} statusCode
   * @param {string} message
   * @returns {Error}
   */
  #createHttpError(statusCode, message) {
    const httpError = new Error(message);
    httpError.statusCode = statusCode;
    return httpError;
  }

  /**
   * @param {string} campaignId
   * @returns {object}
   * @throws {Error}
   */
  #requireCampaign(campaignId) {
    const campaign = this.#store.getCampaign(campaignId);
    if (campaign === null) {
      throw this.#createHttpError(404, `Campaign not found: ${campaignId}`);
    }
    return campaign;
  }

  /**
   * @param {object | null | undefined} campaign
   * @returns {boolean}
   */
  static #isWorldStateMigrated(campaign) {
    return (
      campaign !== null &&
      campaign !== undefined &&
      typeof campaign.worldStateMigratedAt === Router.#WorldState.StringType &&
      campaign.worldStateMigratedAt.trim().length > Router.#WorldState.Zero
    );
  }

  /**
   * @param {object | null | undefined} extractorResult
   * @param {Array<string>} targetWarnings
   * @returns {void}
   */
  static #collectExtractorWarnings(extractorResult, targetWarnings) {
    if (
      extractorResult === null ||
      extractorResult === undefined ||
      typeof extractorResult !== Router.#WorldState.ObjectType ||
      !Array.isArray(extractorResult.warnings)
    ) {
      return;
    }
    for (const warningText of extractorResult.warnings) {
      if (
        typeof warningText === Router.#WorldState.StringType &&
        warningText.trim().length > Router.#WorldState.Zero
      ) {
        targetWarnings.push(warningText);
      }
    }
  }

  /**
   * @param {import('node:http').ServerResponse} response
   * @returns {void}
   */
  #sendMethodNotAllowed(response) {
    this.#sendJson(response, Router.#Solo.Status.MethodNotAllowed, {
      error: Router.#Solo.Messages.MethodNotAllowed,
    });
  }

  /**
   * @param {string} campaignId
   * @returns {object}
   * @throws {Error}
   */
  #requireEnsembleCampaign(campaignId) {
    const campaign = this.#requireCampaign(campaignId);
    if (campaign.campaignType === CampaignType.Solo) {
      throw this.#createHttpError(Router.#Solo.Status.BadRequest, Router.#Solo.Messages.NotAvailableForSolo);
    }
    return campaign;
  }

  /**
   * @template ResultType
   * @param {ResultType | null} result
   * @returns {ResultType}
   * @throws {Error}
   */
  #requireFound(result) {
    if (result === null) {
      throw this.#createHttpError(404, Router.#Entry.NotFound);
    }
    return result;
  }

  /**
   * @param {string} campaignId
   * @param {string} characterId
   * @param {string | null} entryId
   * @returns {void}
   * @throws {Error}
   */
  #requireEntryScope(campaignId, characterId, entryId) {
    this.#requireCampaign(campaignId);
    this.#requireFound(this.#store.getCharacter(campaignId, characterId));
    if (entryId !== null && !this.#store.hasCardEntry(campaignId, characterId, entryId)) {
      throw this.#createHttpError(404, Router.#Entry.NotFound);
    }
  }

  /**
   * @param {string} campaignId
   * @param {{signal?: AbortSignal | null}} [options]
   * @returns {Promise<void>}
   * @throws {Error}
   */
  async #awaitCampaignBookkeeping(campaignId, options = {}) {
    if (typeof this.#turnEngine.awaitBookkeeping === Router.#Bookkeeping.FunctionType) {
      await this.#turnEngine.awaitBookkeeping(campaignId, options);
    }
  }

  /**
   * @param {string} campaignId
   * @param {{clearStatus?: boolean}} [options]
   * @returns {Promise<void>}
   * @throws {Error}
   */
  async #abortCampaignBookkeeping(campaignId, options = {}) {
    if (typeof this.#turnEngine.abortBookkeeping === Router.#Bookkeeping.FunctionType) {
      await this.#turnEngine.abortBookkeeping(campaignId, options);
    }
  }

  /**
   * @param {string} campaignId
   * @param {number} allowedCount
   * @returns {void}
   * @throws {Error}
   */
  #assertNoOtherLlm(campaignId, allowedCount) {
    const settings = Router.#Bookkeeping;
    if ((this.#activeCampaignLlmCounts.get(campaignId) ?? settings.Zero) > allowedCount) {
      throw this.#createHttpError(
        settings.StatusConflict,
        `${settings.LlmActivePrefix}${campaignId}${settings.LlmActiveSuffix}`,
      );
    }
  }

  /**
   * @param {string} campaignId
   * @returns {void}
   * @throws {Error}
   */
  #requireIdleCampaign(campaignId) {
    if (this.#turnEngine.isInFlight(campaignId) || this.#exclusiveCampaignOps.has(campaignId)) {
      throw this.#createHttpError(409, Router.#CampaignBusyMessage);
    }
  }

  /**
   * @param {unknown} value
   * @returns {boolean}
   */
  #isDistinctIdList(value) {
    return Array.isArray(value)
      && value.length > 0
      && value.every((listedId) => typeof listedId === 'string' && listedId.length > 0)
      && new Set(value).size === value.length;
  }

  /**
   * @template ResultType
   * @param {string} campaignId
   * @param {{exclusive: boolean}} options
   * @param {() => Promise<ResultType>} action
   * @returns {Promise<ResultType>}
   * @throws {Error}
   */
  async #withCampaignLock(campaignId, { exclusive }, action) {
    if (this.#deletingCampaigns.has(campaignId)) {
      throw this.#createHttpError(Router.#Bookkeeping.StatusConflict, Router.#CampaignBusyMessage);
    }
    if (exclusive) {
      this.#requireIdleCampaign(campaignId);
      this.#exclusiveCampaignOps.add(campaignId);
    }
    this.#activeCampaignLlmCounts.set(
      campaignId,
      (this.#activeCampaignLlmCounts.get(campaignId) ?? 0) + 1,
    );
    try {
      return await action();
    } finally {
      const nextCount = (this.#activeCampaignLlmCounts.get(campaignId) ?? 1) - 1;
      if (nextCount <= 0) {
        this.#activeCampaignLlmCounts.delete(campaignId);
      } else {
        this.#activeCampaignLlmCounts.set(campaignId, nextCount);
      }
      if (exclusive) {
        this.#exclusiveCampaignOps.delete(campaignId);
      }
    }
  }

  /**
   * @param {Record<string, unknown>} body
   * @param {readonly string[]} allowedKeys
   * @param {string} contextLabel
   * @returns {void}
   * @throws {Error}
   */
  #assertAllowedKeys(body, allowedKeys, contextLabel) {
    const ws = Router.#WorldState;
    if (!EncounterConfig.isPlainObject(body)) {
      throw this.#createHttpError(ws.Status.BadRequest, `${contextLabel}${ws.Messages.MustBeObjectSuffix}`);
    }
    if (Object.getOwnPropertySymbols(body).length > ws.Zero) {
      throw this.#createHttpError(ws.Status.BadRequest, `${contextLabel}${ws.Messages.NoSymbolsSuffix}`);
    }
    const allowedSet = new Set(allowedKeys);
    for (const key of Object.keys(body)) {
      if (!allowedSet.has(key)) {
        throw this.#createHttpError(400, `Unsupported ${contextLabel} field: ${key}`);
      }
    }
  }

  /**
   * @param {URLSearchParams} searchParams
   * @param {readonly string[]} allowedParams
   * @param {string} contextLabel
   * @returns {void}
   * @throws {Error}
   */
  #assertAllowedQueryParams(searchParams, allowedParams, contextLabel) {
    const ws = Router.#WorldState;
    const allowedSet = new Set(allowedParams);
    for (const paramName of searchParams.keys()) {
      if (!allowedSet.has(paramName)) {
        throw this.#createHttpError(
          ws.Status.BadRequest,
          `${ws.Messages.UnknownQueryParamPrefix}${contextLabel}${ws.Messages.UnknownQueryParamJoin}${paramName}`,
        );
      }
    }
  }

  /**
   * @param {string | null} rawQuery
   * @returns {string}
   * @throws {Error}
   */
  #validateWorldStateSearchQuery(rawQuery) {
    const ws = Router.#WorldState;
    if (rawQuery === null) {
      return ws.EmptyText;
    }
    if (rawQuery.length > StorePagination.Settings.MaxQueryLength || ws.ControlPattern.test(rawQuery)) {
      throw this.#createHttpError(
        ws.Status.BadRequest,
        Router.#Solo.Messages.queryTooLong(StorePagination.Settings.MaxQueryLength),
      );
    }
    return rawQuery.trim();
  }

  /**
   * @param {string} campaignId
   * @returns {Readonly<{characters: ReadonlyArray<object>, encounterNpcs: ReadonlyArray<object>, subjects: ReadonlyArray<object>}>}
   */
  #loadWorldStateEntityContext(campaignId) {
    const ws = Router.#WorldState;
    const characters = typeof this.#scribeService.listAllCharacters === ws.FunctionType
      ? this.#scribeService.listAllCharacters(campaignId)
      : [];
    const encounterNpcs = typeof this.#store.listAllEncounterNpcs === ws.FunctionType
      ? this.#store.listAllEncounterNpcs(campaignId)
      : [];
    const loadedState = typeof this.#scribeService.loadState === ws.FunctionType
      ? this.#scribeService.loadState(campaignId).state
      : null;
    const subjects = Array.isArray(loadedState?.subjects)
      ? loadedState.subjects.filter((subject) => subject.mergedInto === null)
      : [];
    return Object.freeze({ characters, encounterNpcs, subjects });
  }

  /**
   * @param {Record<string, unknown>} payload
   * @param {Readonly<{characters: ReadonlyArray<object>, encounterNpcs: ReadonlyArray<object>, subjects: ReadonlyArray<object>}>} entityContext
   * @param {boolean} required
   * @returns {Readonly<{holderKind: string, holderRef: string, holderLabel: string}> | null}
   * @throws {Error}
   */
  #resolveWorldStateHolder(payload, entityContext, required) {
    const ws = Router.#WorldState;
    const hasShorthand = payload.holder !== undefined;
    const hasExplicit =
      payload.holderKind !== undefined ||
      payload.holderRef !== undefined ||
      payload.holderLabel !== undefined;
    if (hasShorthand && hasExplicit) {
      throw this.#createHttpError(ws.Status.BadRequest, ws.Messages.InvalidHolderConflict);
    }
    if (hasExplicit) {
      if (
        typeof payload.holderKind !== ws.StringType ||
        !ItemHolderKind.isValid(payload.holderKind) ||
        typeof payload.holderRef !== ws.StringType ||
        payload.holderRef.trim().length === ws.Zero ||
        typeof payload.holderLabel !== ws.StringType ||
        payload.holderLabel.trim().length === ws.Zero
      ) {
        throw this.#createHttpError(ws.Status.BadRequest, ws.Messages.HolderTupleIncomplete);
      }
      return Object.freeze({
        holderKind: payload.holderKind,
        holderRef: payload.holderRef.trim(),
        holderLabel: payload.holderLabel.trim(),
      });
    }
    if (hasShorthand) {
      return WorldStateEntityResolver.resolveHolder(payload.holder, entityContext);
    }
    if (required) {
      throw this.#createHttpError(ws.Status.BadRequest, ws.Messages.HolderRequired);
    }
    return null;
  }

  /**
   * @param {Record<string, unknown>} payload
   * @param {boolean} isFrom
   * @param {Readonly<{characters: ReadonlyArray<object>, encounterNpcs: ReadonlyArray<object>, subjects: ReadonlyArray<object>}>} entityContext
   * @returns {Readonly<{kind: string, ref: string, label: string}>}
   * @throws {Error}
   */
  #resolveWorldStateEndpoint(payload, isFrom, entityContext) {
    const ws = Router.#WorldState;
    const keys = ws.EndpointKeys;
    const textKey = isFrom ? keys.FromText : keys.ToText;
    const kindKey = isFrom ? keys.FromKind : keys.ToKind;
    const refKey = isFrom ? keys.FromRef : keys.ToRef;
    const labelKey = isFrom ? keys.FromLabel : keys.ToLabel;
    const hasShorthand = payload[textKey] !== undefined;
    const hasExplicit =
      payload[kindKey] !== undefined ||
      payload[refKey] !== undefined ||
      payload[labelKey] !== undefined;
    if (hasShorthand && hasExplicit) {
      throw this.#createHttpError(
        ws.Status.BadRequest,
        `${ws.Messages.InvalidEndpointConflictPrefix}${textKey}${ws.Messages.InvalidEndpointConflictJoin}${kindKey}/${refKey}/${labelKey}${ws.Messages.InvalidEndpointConflictSuffix}`,
      );
    }
    if (hasExplicit) {
      if (
        typeof payload[kindKey] !== ws.StringType ||
        !EntityRefKind.isValid(payload[kindKey]) ||
        typeof payload[refKey] !== ws.StringType ||
        payload[refKey].trim().length === ws.Zero ||
        typeof payload[labelKey] !== ws.StringType ||
        payload[labelKey].trim().length === ws.Zero
      ) {
        throw this.#createHttpError(ws.Status.BadRequest, `${textKey}${ws.Messages.EndpointTupleSuffix}`);
      }
      return Object.freeze({
        kind: payload[kindKey],
        ref: payload[refKey].trim(),
        label: payload[labelKey].trim(),
      });
    }
    if (hasShorthand) {
      return WorldStateEntityResolver.resolveEntity(payload[textKey], entityContext);
    }
    throw this.#createHttpError(ws.Status.BadRequest, `${ws.Messages.EndpointRequiredPrefix}${textKey}`);
  }

  /**
   * @param {unknown} rawKnowers
   * @param {Readonly<{characters: ReadonlyArray<object>, encounterNpcs: ReadonlyArray<object>, subjects: ReadonlyArray<object>}>} entityContext
   * @returns {ReadonlyArray<Readonly<{knowerKind: string, knowerRef: string, knowerLabel: string}>>}
   * @throws {Error}
   */
  #resolveWorldStateKnowers(rawKnowers, entityContext) {
    const ws = Router.#WorldState;
    if (!Array.isArray(rawKnowers)) {
      throw this.#createHttpError(ws.Status.BadRequest, ws.Messages.InvalidKnowersArray);
    }
    const resolved = [];
    const seen = new Set();
    for (const rawEntry of rawKnowers) {
      let normalized;
      if (typeof rawEntry === ws.StringType) {
        const trimmed = rawEntry.trim();
        if (trimmed.length === ws.Zero) {
          throw this.#createHttpError(ws.Status.BadRequest, ws.Messages.InvalidKnowerEntry);
        }
        const entity = WorldStateEntityResolver.resolveEntity(trimmed, entityContext);
        normalized = Object.freeze({
          knowerKind: entity.kind,
          knowerRef: entity.ref,
          knowerLabel: entity.label,
        });
      } else if (EncounterConfig.isPlainObject(rawEntry)) {
        this.#assertAllowedKeys(rawEntry, ws.KnowerKeys, ws.Label.Knower);
        if (
          typeof rawEntry.knowerKind !== ws.StringType ||
          !EntityRefKind.isValid(rawEntry.knowerKind) ||
          typeof rawEntry.knowerRef !== ws.StringType ||
          rawEntry.knowerRef.trim().length === ws.Zero ||
          typeof rawEntry.knowerLabel !== ws.StringType ||
          rawEntry.knowerLabel.trim().length === ws.Zero
        ) {
          throw this.#createHttpError(ws.Status.BadRequest, ws.Messages.InvalidKnowerEntry);
        }
        normalized = Object.freeze({
          knowerKind: rawEntry.knowerKind,
          knowerRef: rawEntry.knowerRef.trim(),
          knowerLabel: rawEntry.knowerLabel.trim(),
        });
      } else {
        throw this.#createHttpError(ws.Status.BadRequest, ws.Messages.InvalidKnowerEntry);
      }
      const dedupeKey = `${normalized.knowerKind}${ws.Colon}${normalized.knowerRef}`;
      if (!seen.has(dedupeKey)) {
        seen.add(dedupeKey);
        resolved.push(normalized);
      }
    }
    return Object.freeze(resolved);
  }

  /**
   * @param {unknown} value
   * @param {string} errorMessage
   * @returns {void}
   * @throws {Error}
   */
  #assertOptionalBoolean(value, errorMessage) {
    const ws = Router.#WorldState;
    if (value !== undefined && typeof value !== ws.BooleanType) {
      throw this.#createHttpError(ws.Status.BadRequest, errorMessage);
    }
  }

  /**
   * @param {string} campaignId
   * @param {string} relationshipId
   * @returns {object}
   * @throws {Error}
   */
  #requireWorldStateRelationship(campaignId, relationshipId) {
    const ws = Router.#WorldState;
    const existing = this.#store.worldState.getRelationship(campaignId, relationshipId);
    if (existing === null) {
      throw this.#createHttpError(
        ws.Status.NotFound,
        `${ws.Messages.RelationshipNotFoundPrefix}${relationshipId}`,
      );
    }
    return existing;
  }

  /**
   * @param {string} campaignId
   * @param {string} relationshipId
   * @param {string} facetId
   * @returns {object}
   * @throws {Error}
   */
  #requireWorldStateFacet(campaignId, relationshipId, facetId) {
    const ws = Router.#WorldState;
    const existingRel = this.#requireWorldStateRelationship(campaignId, relationshipId);
    const existingFacet = this.#store.worldState.getFacet(campaignId, facetId);
    if (existingFacet === null || existingFacet.relationshipId !== existingRel.id) {
      throw this.#createHttpError(ws.Status.NotFound, `${ws.Messages.FacetNotFoundPrefix}${facetId}`);
    }
    return existingFacet;
  }

  /**
   * @param {string} campaignId
   * @param {string} relationshipId
   * @param {string} milestoneId
   * @returns {object}
   * @throws {Error}
   */
  #requireWorldStateMilestone(campaignId, relationshipId, milestoneId) {
    const ws = Router.#WorldState;
    const existingRel = this.#requireWorldStateRelationship(campaignId, relationshipId);
    const existingMilestone = this.#store.worldState.getMilestone(campaignId, milestoneId);
    if (existingMilestone === null || existingMilestone.relationshipId !== existingRel.id) {
      throw this.#createHttpError(ws.Status.NotFound, `${ws.Messages.MilestoneNotFoundPrefix}${milestoneId}`);
    }
    return existingMilestone;
  }

  /**
   * @param {string} campaignId
   * @param {string} relationshipId
   * @param {unknown} rawFacetId
   * @returns {string | null}
   * @throws {Error}
   */
  #resolveMilestoneFacetId(campaignId, relationshipId, rawFacetId) {
    const ws = Router.#WorldState;
    if (rawFacetId === null) {
      return null;
    }
    if (typeof rawFacetId !== ws.StringType || rawFacetId.trim().length === ws.Zero) {
      throw this.#createHttpError(ws.Status.BadRequest, ws.Messages.InvalidFacetId);
    }
    const linkedFacet = this.#store.worldState.getFacet(campaignId, rawFacetId.trim());
    if (linkedFacet === null || linkedFacet.relationshipId !== relationshipId) {
      throw this.#createHttpError(ws.Status.BadRequest, WorldStateStore.Settings.Messages.FacetNotOnRelationship);
    }
    return linkedFacet.id;
  }

  /**
   * @param {import('node:http').IncomingMessage} request
   * @param {import('node:http').ServerResponse} response
   * @param {string} method
   * @param {string} campaignId
   * @param {string} action
   * @param {{service: object | null, unavailableMessage: string, previewLabel: string, applyLabel: string, dismissLabel: string, allowedApplyKeys: readonly string[], runPreview: (options: {signal: AbortSignal, onProgress?: (progress: object) => Promise<void>}) => Promise<object>, runApply: (body: Record<string, unknown>) => object, runDismiss: () => object}} config
   * @returns {Promise<void>}
   * @throws {Error}
   */
  async #handleWorldStateBatchAction(request, response, method, campaignId, action, config) {
    const ws = Router.#WorldState;
    if (
      action !== ws.Segment.Preview &&
      action !== ws.Segment.Apply &&
      action !== ws.Segment.Dismiss
    ) {
      this.#sendJson(response, ws.Status.NotFound, { error: Router.#Entry.NotFound });
      return;
    }
    if (method !== ws.Method.Post) {
      this.#sendMethodNotAllowed(response);
      return;
    }
    this.#requireEnsembleCampaign(campaignId);
    if (config.service === null) {
      throw this.#createHttpError(ws.Status.ServiceUnavailable, config.unavailableMessage);
    }
    if (action === ws.Segment.Preview) {
      const body = await Security.readJsonBody(request, { allowEmpty: true });
      this.#assertAllowedKeys(body, ws.NoKeys, config.previewLabel);
      this.#requireIdleCampaign(campaignId);
      const rawAccept = request.headers?.[ws.AcceptHeader];
      const wantsSse =
        typeof rawAccept === ws.StringType &&
        rawAccept.toLowerCase().includes(ws.EventStreamMime);
      if (wantsSse) {
        await this.#withCampaignLock(campaignId, { exclusive: true }, async () => {
          await this.#runSseStream(
            request,
            response,
            async (signal, emit) => {
              if (this.#turnEngine.isInFlight(campaignId)) {
                throw this.#createHttpError(ws.Status.Conflict, Router.#CampaignBusyMessage);
              }
              await this.#awaitCampaignBookkeeping(campaignId, { signal });
              const preview = await config.runPreview({
                signal,
                onProgress: async (progress) => {
                  await emit({ event: ws.SseEvent.Progress, data: progress });
                },
              });
              await emit({ event: ws.SseEvent.Done, data: { preview } });
              return { preview };
            },
            { sendTurnDone: false, campaignId },
          );
        });
        return;
      }
      const preview = await this.#withCampaignLock(campaignId, { exclusive: true }, async () => {
        return await this.#runWithAbortController(request, response, async (signal) => {
          if (this.#turnEngine.isInFlight(campaignId)) {
            throw this.#createHttpError(ws.Status.Conflict, Router.#CampaignBusyMessage);
          }
          await this.#awaitCampaignBookkeeping(campaignId, { signal });
          return await config.runPreview({ signal });
        });
      });
      this.#sendJson(response, ws.Status.Ok, { preview });
      return;
    }
    if (action === ws.Segment.Apply) {
      const body = await Security.readJsonBody(request);
      this.#assertAllowedKeys(body, config.allowedApplyKeys, config.applyLabel);
      this.#requireIdleCampaign(campaignId);
      const applyResult = await this.#withCampaignLock(campaignId, { exclusive: true }, async () => {
        await this.#awaitCampaignBookkeeping(campaignId);
        return config.runApply(body);
      });
      const updatedCampaign = this.#store.getCampaign(campaignId);
      this.#sendJson(response, ws.Status.Ok, { result: applyResult, campaign: updatedCampaign });
      return;
    }
    const body = await Security.readJsonBody(request, { allowEmpty: true });
    this.#assertAllowedKeys(body, ws.NoKeys, config.dismissLabel);
    this.#requireIdleCampaign(campaignId);
    await this.#withCampaignLock(campaignId, { exclusive: true }, async () => {
      await this.#awaitCampaignBookkeeping(campaignId);
      return config.runDismiss();
    });
    const updatedCampaign = this.#store.getCampaign(campaignId);
    this.#sendJson(response, ws.Status.Ok, { dismissed: true, campaign: updatedCampaign });
  }

  /**
   * @param {unknown} sceneState
   * @returns {void}
   * @throws {Error}
   */
  #assertNewCampaignSceneState(sceneState) {
    if (sceneState === null || typeof sceneState !== 'object' || Array.isArray(sceneState)) {
      throw this.#createHttpError(Router.#Solo.Status.BadRequest, Router.#Solo.Messages.SceneStateNotObject);
    }
    if (
      (Array.isArray(sceneState.presentIds) && sceneState.presentIds.length > 0) ||
      (Array.isArray(sceneState.remoteIds) && sceneState.remoteIds.length > 0)
    ) {
      throw this.#createHttpError(
        Router.#Solo.Status.BadRequest,
        Router.#Solo.Messages.SceneCharacterIdsBeforeCreate,
      );
    }
  }

  /**
   * @param {unknown} sceneState
   * @returns {void}
   * @throws {Error}
   */
  #assertSceneStateStyles(sceneState) {
    if (sceneState === null || typeof sceneState !== 'object' || Array.isArray(sceneState)) {
      throw this.#createHttpError(Router.#Solo.Status.BadRequest, Router.#Solo.Messages.SceneStateNotObject);
    }
    if (sceneState.pinnedStyle !== undefined && sceneState.pinnedStyle !== null) {
      if (typeof sceneState.pinnedStyle !== 'string' || !SceneStyle.AllValues.includes(sceneState.pinnedStyle)) {
        throw this.#createHttpError(Router.#Solo.Status.BadRequest, Router.#Solo.Messages.ScenePinnedStyleInvalid);
      }
    }
    if (sceneState.style !== undefined) {
      if (typeof sceneState.style !== 'string' || !SceneStyle.AllValues.includes(sceneState.style)) {
        throw this.#createHttpError(Router.#Solo.Status.BadRequest, Router.#Solo.Messages.SceneStyleInvalid);
      }
    }
  }

  /**
   * @param {Record<string, unknown>} characterPayload
   * @returns {void}
   * @throws {Error}
   */
  #assertCharacterIdentity(characterPayload) {
    this.#assertClientCard(characterPayload.card);
    if (characterPayload.slug === ScribeAnswer.Settings.NarratorName) {
      throw this.#createHttpError(
        Router.#Solo.Status.BadRequest,
        SqliteStore.Settings.SoloMessages.ReservedNarratorSlug,
      );
    }
    if (typeof characterPayload.name === 'string') {
      const trimmedName = characterPayload.name.trim();
      if (trimmedName.length > ScribeAnswer.Settings.MaxLabel) {
        throw this.#createHttpError(
          Router.#Solo.Status.BadRequest,
          `Character name exceeds maximum length (${ScribeAnswer.Settings.MaxLabel}).`,
        );
      }
      if (ScribeText.normaliseName(trimmedName) === ScribeAnswer.Settings.NarratorName) {
        throw this.#createHttpError(
          Router.#Solo.Status.BadRequest,
          SqliteStore.Settings.SoloMessages.ReservedNarratorName,
        );
      }
    }
  }

  /**
   * @param {unknown} card
   * @returns {void}
   * @throws {Error}
   */
  #assertClientCard(card) {
    if (card === undefined) {
      return;
    }
    CharacterCard.fromObject(card);
    if (Object.hasOwn(card, 'filedFactIds')) {
      throw this.#createHttpError(400, 'card.filedFactIds is not accepted from clients.');
    }
  }

  /**
   * @param {string | null} rawValue
   * @param {{name: string, min: number, max: number, defaultValue: number | null}} options
   * @returns {number | null}
   * @throws {Error}
   */
  #parseIntParam(rawValue, { name, min, max, defaultValue }) {
    if (rawValue === null) {
      return defaultValue;
    }
    if (typeof rawValue !== 'string' || !/^\d+$/.test(rawValue)) {
      throw this.#createHttpError(400, `${name} must be an integer between ${min} and ${max}.`);
    }
    const parsedValue = Number.parseInt(rawValue, 10);
    if (!Number.isSafeInteger(parsedValue) || parsedValue < min || parsedValue > max) {
      throw this.#createHttpError(400, `${name} must be an integer between ${min} and ${max}.`);
    }
    return parsedValue;
  }

  /**
   * @param {URLSearchParams} searchParams
   * @returns {string | null}
   * @throws {Error}
   */
  #parseCursorParam(searchParams) {
    if (!searchParams.has('after')) {
      return null;
    }
    const cursorValue = searchParams.get('after');
    if (typeof cursorValue !== 'string' || cursorValue.length === 0) {
      throw this.#createHttpError(400, 'after cursor must not be empty.');
    }
    return cursorValue;
  }

  /**
   * @param {import('node:http').IncomingMessage} request
   * @param {import('node:http').ServerResponse} response
   * @param {{characterName: string, storedOverride: string | null, body: Record<string, unknown>}} options
   * @returns {Promise<string[]>}
   * @throws {Error}
   */
  async #checkModelOverride(request, response, { characterName, storedOverride, body }) {
    if (body.modelOverride === undefined) {
      return [];
    }
    if (body.modelOverride !== null && typeof body.modelOverride !== 'string') {
      throw this.#createHttpError(400, 'modelOverride must be a string or null.');
    }
    const overrideChecks = await this.#runWithAbortController(request, response, async (signal) => {
      return await this.#modelAvailability.checkOverrideChange(
        characterName,
        storedOverride,
        body.modelOverride,
        { signal },
      );
    });
    if (overrideChecks.refusals.length > 0) {
      throw this.#createHttpError(400, overrideChecks.refusals.join(' '));
    }
    return overrideChecks.warnings;
  }

  /**
   * @param {string} campaignId
   * @param {Readonly<{runsPedant: boolean, requiredModelSlots: ReadonlyArray<string>, usesCharacterBrains: boolean}>} profile
   * @returns {{slots: ReadonlyArray<string>, includeOverrides: boolean}}
   */
  #turnAvailabilityOptions(campaignId, profile) {
    const slotSettings = CampaignModelSettings.Settings;
    const pedantSlot = slotSettings.SlotNames.Pedant;
    const storeSettings = this.#store.getSettings();
    const resolvedModels = CampaignModelSettings.resolveForCampaign(this.#store, campaignId, storeSettings).models;
    const pedantModel = resolvedModels[pedantSlot];
    const slots = (
      profile.runsPedant &&
      storeSettings.pedantEnabled &&
      typeof pedantModel === slotSettings.TypeNames.String &&
      pedantModel.trim().length > slotSettings.Zero
    )
      ? [...profile.requiredModelSlots, pedantSlot]
      : profile.requiredModelSlots;
    return {
      slots,
      includeOverrides: profile.usesCharacterBrains,
    };
  }

  /**
   * @param {ReadonlyArray<string>} segments
   * @returns {boolean}
   */
  static #isBeatRegenerateRoute(segments) {
    const turn = Router.#Turn;
    return (
      segments.length === turn.SegmentCountBeatRegenerate &&
      segments[turn.TurnsSegmentIndex] === turn.Segment &&
      segments[turn.LatestSegmentIndex] === turn.LatestSegment &&
      segments[turn.BeatsSegmentIndex] === turn.BeatsSegment &&
      segments[turn.BeatIdSegmentIndex].length > turn.Zero &&
      segments[turn.RegenerateSegmentIndex] === turn.RegenerateSegment
    );
  }

  /**
   * @param {{assistantTurn?: {directorPlan?: {flashbackExit?: unknown} | null} | null}} latestRegenerable
   * @returns {void}
   * @throws {Error}
   */
  #assertNotFlashbackExitTurn(latestRegenerable) {
    if (
      latestRegenerable.assistantTurn?.directorPlan !== null &&
      latestRegenerable.assistantTurn?.directorPlan !== undefined &&
      typeof latestRegenerable.assistantTurn.directorPlan === Router.#Logging.TypeNames.Object &&
      latestRegenerable.assistantTurn.directorPlan.flashbackExit !== null &&
      latestRegenerable.assistantTurn.directorPlan.flashbackExit !== undefined
    ) {
      throw this.#createHttpError(
        Router.#Turn.StatusConflict,
        TurnEngine.Settings.FlashbackExitRegenerateError,
      );
    }
  }

  /**
   * @param {string} campaignId
   * @param {{slots?: ReadonlyArray<string>, includeOverrides?: boolean}} [availabilityOptions]
   * @returns {void}
   * @throws {Error}
   */
  #assertModelsAvailable(campaignId, availabilityOptions = undefined) {
    const blockingMessage = this.#modelAvailability.blockingMessage(campaignId, availabilityOptions);
    if (blockingMessage !== null) {
      throw this.#createHttpError(409, blockingMessage);
    }
  }

  /**
   * @param {string} campaignId
   * @param {unknown} rawSubjectIds
   * @returns {Array<{id: string, beforeCard: CharacterCard}>}
   * @throws {RangeError}
   */
  #snapshotHiddenFeatureSubjects(campaignId, rawSubjectIds) {
    if (!Array.isArray(rawSubjectIds) || rawSubjectIds.length === Router.#Solo.Zero) {
      return [];
    }
    const seenIds = new Set();
    const snapshots = [];
    for (const candidateId of rawSubjectIds) {
      if (typeof candidateId !== SqliteStore.Settings.StringType) {
        continue;
      }
      const trimmedId = candidateId.trim();
      if (trimmedId.length === Router.#Solo.Zero || seenIds.has(trimmedId)) {
        continue;
      }
      seenIds.add(trimmedId);
      const subject = this.#store.getCharacter(campaignId, trimmedId);
      if (subject !== null) {
        snapshots.push({ id: subject.id, beforeCard: subject.card });
      }
    }
    return snapshots;
  }

  /**
   * @param {string} campaignId
   * @param {object} character
   * @param {ReadonlyArray<{id: string, beforeCard: CharacterCard}>} subjectSnapshots
   * @returns {object}
   * @throws {Error}
   */
  #ensureKnowerSubjectIfNeeded(campaignId, character, subjectSnapshots) {
    if (
      subjectSnapshots.length > Router.#Solo.Zero &&
      character.scribeSubjectId === null &&
      !character.archived &&
      subjectSnapshots.some(
        (snapshot) => snapshot.beforeCard.hiddenFeatures.trim().length > Router.#Solo.Zero,
      )
    ) {
      return this.#scribeService.syncCharacterSubjectInBook(campaignId, character);
    }
    return character;
  }

  /**
   * @param {string} campaignId
   * @param {ReadonlyArray<{id: string, beforeCard: CharacterCard}>} subjectSnapshots
   * @returns {void}
   * @throws {Error}
   */
  #resyncHiddenFeatureSubjects(campaignId, subjectSnapshots) {
    for (const snapshot of subjectSnapshots) {
      const updatedSubject = this.#store.getCharacter(campaignId, snapshot.id);
      if (updatedSubject !== null) {
        this.#scribeService.syncCharacterInBook(campaignId, updatedSubject, snapshot.beforeCard);
      }
    }
  }

  /**
   * @param {string} campaignId
   * @param {object} character
   * @returns {Readonly<Record<string, string>>}
   * @throws {Error}
   */
  #bookHints(campaignId, character) {
    if (character.scribeSubjectId === null || this.#store.getScribeBook(campaignId) === null) {
      return Object.freeze({});
    }
    const { state } = this.#scribeService.loadState(campaignId);
    return this.#scribeService.bookHints({ state, subjectId: character.scribeSubjectId, card: character.card });
  }

  /**
   * @param {import('node:http').IncomingMessage} request
   * @param {import('node:http').ServerResponse} response
   * @param {(signal: AbortSignal, emit: (payload: {event: string, data: unknown}) => Promise<void>) => Promise<object>} executor
   * @param {{sendTurnDone: boolean, campaignId?: string | null}} options
   * @returns {Promise<void>}
   * @throws {TypeError}
   */
  async #runSseStream(request, response, executor, { sendTurnDone, campaignId = null }) {
    const sse = new SseStream({ request, response });
    const requestController = new AbortController();
    this.#activeControllers.add(requestController);

    /**
     * @returns {void}
     */
    const abortOnDisconnect = () => {
      if (!requestController.signal.aborted) {
        requestController.abort(new Error('Client disconnected'));
      }
    };

    /**
     * @returns {void}
     */
    const abortOnShutdown = () => {
      sse.abort();
    };
    sse.signal.addEventListener('abort', abortOnDisconnect, { once: true });
    requestController.signal.addEventListener('abort', abortOnShutdown, { once: true });

    let findings = [];
    let memoryUpdated = null;

    try {
      sse.open();
      const result = await executor(requestController.signal, async ({ event, data }) => {
        if (event === 'findings' && Array.isArray(data)) {
          findings = data;
        } else if (event === 'memory_updated') {
          memoryUpdated = data;
        }
        if (event === 'warning' && data !== null && typeof data === 'object' && typeof data.message === 'string') {
          sse.send(event, {
            ...data,
            message: this.#redactMessage(data.message),
          });
          return;
        }
        sse.send(event, data);
      });

      if (sendTurnDone) {
        sse.send('done', {
          userTurn: result.userTurn,
          assistantTurn: result.assistantTurn,
          sceneState: result.sceneState,
          findings,
          memoryUpdated,
          bookkeepingPending: Boolean(result?.bookkeepingPending),
          ...(result.encounterNpcs !== undefined ? { encounterNpcs: result.encounterNpcs } : {}),
          ...(result.hooks !== undefined ? { hooks: result.hooks } : {}),
        });
      }
    } catch (turnError) {
      if (!sse.signal.aborted && !requestController.signal.aborted) {
        const statusCode = this.#mapErrorStatusCode(turnError, Router.#Logging.StatusCodeServerError);
        if (statusCode >= Router.#Logging.StatusCodeServerError) {
          this.#serverLog?.error(
            Router.#Logging.Scope.SseError,
            { campaignId, statusCode },
            turnError,
          );
        }
        const rawMessage = turnError instanceof Error ? turnError.message : String(turnError);
        sse.send(Router.#Logging.Event.Error, {
          statusCode,
          message: this.#redactMessage(rawMessage),
        });
      }
    } finally {
      sse.signal.removeEventListener('abort', abortOnDisconnect);
      requestController.signal.removeEventListener('abort', abortOnShutdown);
      this.#activeControllers.delete(requestController);
      sse.end();
    }
  }

  /**
   * @template ResultType
   * @param {import('node:http').IncomingMessage} request
   * @param {import('node:http').ServerResponse} response
   * @param {(signal: AbortSignal) => Promise<ResultType>} task
   * @returns {Promise<ResultType>}
   */
  async #runWithAbortController(request, response, task) {
    const requestController = new AbortController();
    this.#activeControllers.add(requestController);

    /**
     * @returns {void}
     */
    const onRequestAborted = () => {
      if (!requestController.signal.aborted) {
        requestController.abort(new Error('Client aborted request'));
      }
    };

    /**
     * @returns {void}
     */
    const onResponseClose = () => {
      if (!response.writableEnded && !requestController.signal.aborted) {
        requestController.abort(new Error('Client closed connection'));
      }
    };

    request.on('aborted', onRequestAborted);
    response.on('close', onResponseClose);
    try {
      return await task(requestController.signal);
    } finally {
      request.off('aborted', onRequestAborted);
      response.off('close', onResponseClose);
      this.#activeControllers.delete(requestController);
    }
  }

  /**
   * @param {unknown} error
   * @param {number} [fallbackStatus]
   * @returns {number}
   */
  #mapErrorStatusCode(error, fallbackStatus = 500) {
    if (error !== null && typeof error === 'object' && Number.isInteger(error.statusCode)) {
      return error.statusCode;
    }
    if (error instanceof Error) {
      if (error.name === 'ConflictError') {
        return 409;
      }
      if (
        /Cannot delete referenced character/i.test(error.message) ||
        /UNIQUE constraint failed/i.test(error.message)
      ) {
        return 409;
      }
      if (error instanceof TypeError || error instanceof RangeError) {
        return 400;
      }
    }
    return fallbackStatus;
  }

  /**
   * @param {unknown} message
   * @param {ReadonlyArray<string>} [extraSecrets]
   * @returns {string}
   */
  #redactMessage(message, extraSecrets = []) {
    let safeText = typeof message === 'string' ? message : String(message ?? '');
    const secretsToRedact = [...extraSecrets];
    try {
      const resolved = WorldsConfig.resolveApiKey(this.#config);
      if (typeof resolved.key === 'string' && resolved.key.length > 0) {
        secretsToRedact.push(resolved.key);
      }
    } catch {
      if (typeof this.#config.envApiKey === 'string' && this.#config.envApiKey.length > 0) {
        secretsToRedact.push(this.#config.envApiKey);
      }
    }
    if (typeof this.#config.envApiKey === 'string' && this.#config.envApiKey.length > 0) {
      secretsToRedact.push(this.#config.envApiKey);
    }
    if (this.#config.r2 !== null && this.#config.r2 !== undefined) {
      if (typeof this.#config.r2.secret === 'string' && this.#config.r2.secret.length > 0) {
        secretsToRedact.push(this.#config.r2.secret);
      }
      if (typeof this.#config.r2.accessKey === 'string' && this.#config.r2.accessKey.length > 0) {
        secretsToRedact.push(this.#config.r2.accessKey);
      }
    }
    for (const secretValue of secretsToRedact) {
      safeText = Security.redactSecret(safeText, secretValue);
    }
    return safeText;
  }

  /**
   * @param {import('node:http').ServerResponse} response
   * @param {number} statusCode
   * @param {unknown} payload
   * @param {Record<string, string>} [extraHeaders]
   * @returns {void}
   */
  #sendJson(response, statusCode, payload, extraHeaders = {}) {
    if (response.headersSent || response.writableEnded || response.destroyed) {
      return;
    }
    response.writeHead(statusCode, {
      ...Security.SecurityHeaders,
      'Content-Type': 'application/json; charset=utf-8',
      ...extraHeaders,
    });
    response.end(JSON.stringify(payload));
  }
}
