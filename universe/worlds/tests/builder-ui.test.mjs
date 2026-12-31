import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { describe, it } from 'node:test';
import { WorldsApi } from '../public/api.mjs';
import { WorldsApp } from '../public/app.mjs';
import { BuilderCharactersSection } from '../public/components/BuilderCharactersSection.mjs';
import { BuilderDraftState } from '../public/components/BuilderDraftState.mjs';
import { BuilderOpeningSection } from '../public/components/BuilderOpeningSection.mjs';
import { BuilderScenarioSection } from '../public/components/BuilderScenarioSection.mjs';
import { BuilderView } from '../public/components/BuilderView.mjs';
import { BuilderWorldSection } from '../public/components/BuilderWorldSection.mjs';
import { CharacterEditorView } from '../public/components/CharacterEditorView.mjs';
import { ConfirmModal } from '../public/components/ConfirmModal.mjs';
import { ProseDialOptions } from '../public/components/ProseDialOptions.mjs';
import { TimeOfDayOptions } from '../public/components/TimeOfDayOptions.mjs';
import { RuleDefaults } from '../src/store/RuleDefaults.mjs';
import { SqliteStore } from '../src/store/SqliteStore.mjs';
import { WorldTemplate } from '../src/store/WorldTemplate.mjs';
import { WorldDefaults } from '../src/store/WorldDefaults.mjs';
import { SceneStyle } from '../src/store/enums/SceneStyle.mjs';

const Fixtures = Object.freeze({
  IndexHtmlPath: path.resolve(import.meta.dirname, '..', 'public', 'index.html'),
  MemoryDbPath: ':memory:',
  Utf8: 'utf8',
  Empty: '',
  Space: ' ',
  Zero: 0,
  One: 1,
  Two: 2,
  Three: 3,
  Four: 4,
  Five: 5,
  Six: 6,
  Eight: 8,
  Ten: 10,
  Twelve: 12,
  Thirty: 30,
  TwoThousandOne: 2001,
  ScrollHeightDefault: 100,
  MobileInnerWidth: 600,
  TimeoutMs: 2000,
  PollWaitMs: 5,
  FastPollIntervalMs: 20,
  FastDebounceMs: 15,
  ShortAutoDismissMs: 5000,
  OkStatus: 200,
  CsrfToken: 'csrf-builder-ui-test-token',
  BaseOrigin: 'http://localhost',
  BaseHref: 'http://localhost/',
  RootPath: '/',
  DefaultTitle: 'Worlds',
  BuilderTitle: 'Campaign Builder — Worlds',
  LibraryTitle: 'Library — Worlds',
  CampaignId: 'camp-bui-1',
  CampaignTitle: 'Iron Crown',
  CampaignTypeEnsemble: 'ensemble',
  CampaignTypeSolo: 'solo',
  CampaignPremise: 'Northern border intrigue.',
  SecretPremise: 'The Regent is a changeling spy.',
  ProseSampleText: 'Rain slicked the cobblestones as lanterns flickered.',
  ProseSampleHtml: 'Bad <script>alert(1)</script> sample',
  ProseSampleChar: 'a',
  StyleNotes: 'Taut noir atmosphere.',
  CampaignLocation: 'Harbor',
  CampaignTimeEvening: 'Evening',
  CampaignScenePublic: 'public',
  DraftMessage: 'Unsent Play draft for the northern bridge',
  TurnText: 'Lantern light shimmered over the docks.',
  TurnId: 'turn-bui-1',
  TurnRoleAssistant: 'assistant',
  BeatId: 'beat-bui-1',
  SpeakerTypeNarrator: 'narrator',
  SpeakerNameNarrator: 'Narrator',
  ModelDirector: 'test/dir-text',
  ModelComposer: 'test/comp-text',
  ModelImageOnly: 'test/flux-image-only',
  ModelOverride: 'test/gen-override',
  ApiKeySourceEnv: 'env',
  DraftIdOne: 'draft-1',
  DraftIdTwo: 'draft-2',
  DraftIdDup: 'draft-dup-1',
  DraftIdLegacy: 'draft-legacy-1',
  DraftTitleOne: 'Cinder Wastes',
  DraftTitleTwo: 'Glass Spire',
  DraftTitleLegacy: 'Legacy Harbor Plot',
  DraftTitleEdited: 'Cinder Wastes Revised',
  PlotIdea: 'Smugglers uncover a sunken vault beneath the harbor.',
  HooksCountText: '3',
  HookOne: 'The lighthouse bell tolls at midnight.',
  HookTwo: 'A sealed crate bears the ducal crest.',
  LegacyRegionPrompt: 'Salt marshes and smugglers',
  LegacyGlossaryTerm: 'Tidewatch',
  LegacyGlossaryDef: 'Harbor watch patrols the docks at dusk.',
  InvalidCellValue: 'abc',
  InvalidDayValue: '0',
  PlayerTemplateId: 'tpl-player-1',
  PlayerTemplateLabel: 'Harbor Courier',
  PlayerTemplateName: 'Rowan',
  PlayerTemplateSlug: 'rowan',
  PlayerTemplateToken: 'teal',
  PlayerTemplateInitials: 'RW',
  PlayerTemplateUpdatedAt: '2026-12-15T10:00:00Z',
  PlayerTemplateAge: '26',
  PlayerTemplateHair: 'dark brown',
  CastTemplateIdWithAvatar: 'tpl-cast-avatar',
  CastTemplateLabelWithAvatar: 'Dockmaster Mara',
  CastTemplateNameWithAvatar: 'Mara',
  CastTemplateSlugWithAvatar: 'mara',
  CastTemplateToken: 'rose',
  CastTemplateInitials: 'MA',
  CastTemplateUpdatedAt: '2026-12-15T11:00:00Z',
  CastTemplateIdNoAvatar: 'tpl-cast-no-avatar',
  CastTemplateLabelNoAvatar: 'Quiet Fen',
  CastTemplateNameNoAvatar: 'Fen',
  CastTemplateSlugNoAvatar: 'fen',
  CastTemplateDedupeSlug: 'mara-2',
  LoreStatusKind: 'status',
  LoreStatusText: 'Guards the drydock ledger.',
  LoreRelKind: 'knowledge',
  LoreRelAbout: 'Rowan',
  LoreRelText: 'Owes Rowan a quiet favor.',
  AiPlayerName: 'Kaelen',
  AiPlayerSlug: 'kaelen',
  AiCastName: 'Vesper',
  AiCastSlug: 'vesper',
  AiRegenHair: 'silver-streaked auburn',
  AiRegenFace: 'sharp cheekbones and watchful eyes',
  PlayerLibrarySaveLabel: 'Saved Hero Persona',
  CastLibrarySaveLabel: 'Saved Mara Card',
  CursorNext: 'cursor-page-2',
  RolePlayer: 'player',
  RoleCast: 'cast',
  AbortErrorName: 'AbortError',
  AbortMessage: 'Aborted',
  AbortEvent: 'abort',
  HiddenClass: 'is-hidden',
  ClickEvent: 'click',
  InputEvent: 'input',
  ChangeEvent: 'change',
  SubmitEvent: 'submit',
  AriaPressed: 'aria-pressed',
  AriaInvalid: 'aria-invalid',
  TrueStr: 'true',
  FalseStr: 'false',
  HealthStatusOk: 'ok',
  SyncModeR2: 'r2',
  SyncStatusSynced: 'synced',
  StorageFailureMessage: 'Storage denied',
  FieldHair: 'hair',
  FieldLorebookEntries: 'lorebookEntries',
  FieldAutoAdvanceClock: 'autoAdvanceClock',
  FieldHasAvatar: 'hasAvatar',
  FieldAvatarUpdatedAt: 'avatarUpdatedAt',
  FieldSecretPremise: 'secretPremise',
  FieldProseSample: 'proseSample',
  BogusReplyLength: 'bogus_length',
  BogusContentCeiling: 'bogus_ceiling',
  AvatarUrlPrefix: '/api/library/characters/',
  AvatarUrlSuffix: '/avatar?v=',
  DotClassPrefix: '.',
  CommaSep: ',',
  FactKeyWeather: 'weather',
  InvalidCadenceText: 'bad-cadence',
  FreshUserTitle: 'Typed Before Draft List Landed',
  CastCustomName: 'Elena Vance',
  CastCustomSlug: 'elena_vance',
  CastManualSlug: 'captain-elena',
  SaveErrorMessage: 'Temporary save failure',
  HtmlSnippets: Object.freeze({
    BuilderBtnMarkup: 'id="campaign-builder-btn" type="button" class="btn btn-secondary btn-compact" aria-pressed="false"',
    BuilderViewId: 'id="builder-view"',
    BuilderViewClass: 'class="builder-view is-hidden"',
    WorkspaceGridClass: 'class="workspace-grid"',
    LibraryViewId: 'id="library-view"',
  }),
  Dom: Object.freeze({
    HtmlHead: 'head',
    HtmlBody: 'body',
    HtmlHtml: 'html',
    HtmlDiv: 'div',
    HtmlSection: 'section',
    HtmlAside: 'aside',
    HtmlMeta: 'meta',
    HtmlLink: 'link',
    TagButton: 'BUTTON',
    TagForm: 'FORM',
    AttrId: 'id',
    AttrClass: 'class',
    AttrSrc: 'src',
    AttrRel: 'rel',
    AttrHref: 'href',
    AttrName: 'name',
    AttrContent: 'content',
    IdPrefix: '#',
    Wildcard: '*',
    StringType: 'string',
    AppId: 'app',
    FaviconId: 'app-favicon',
    FaviconHref: '/favicon.svg',
    CsrfMetaName: 'worlds-csrf',
    IconRel: 'icon',
    WorkspaceGridClass: 'workspace-grid',
    ChatViewId: 'chat-view',
    SceneRibbonId: 'scene-ribbon',
    ComposerBarId: 'composer-bar',
    DrawerBackdropId: 'drawer-backdrop',
    DrawerBackdropClass: 'drawer-backdrop is-hidden',
    InspectorDrawerId: 'inspector-drawer',
    BuilderViewId: 'builder-view',
    BuilderViewClass: 'builder-view is-hidden',
    LibraryViewId: 'library-view',
    LibraryViewClass: 'library-view is-hidden',
    CampaignEditorViewId: 'campaign-editor-view',
    CampaignEditorViewClass: 'campaign-editor-view is-hidden',
    CharacterEditorViewId: 'character-editor-view',
    CharacterEditorViewClass: 'character-editor-view is-hidden',
    ModalRootId: 'modal-root',
    TopBarNodes: Object.freeze([
      Object.freeze(['img', 'campaign-icon-badge']),
      Object.freeze(['select', 'campaign-select']),
      Object.freeze(['button', 'load-more-campaigns-btn']),
      Object.freeze(['button', 'campaign-builder-btn']),
      Object.freeze(['button', 'library-view-btn']),
      Object.freeze(['button', 'edit-campaign-btn']),
      Object.freeze(['button', 'theme-toggle-btn']),
      Object.freeze(['span', 'spend-badge']),
      Object.freeze(['span', 'sync-badge']),
      Object.freeze(['button', 'sync-save-btn']),
      Object.freeze(['button', 'inspector-toggle-btn']),
      Object.freeze(['span', 'findings-badge']),
      Object.freeze(['div', 'spend-warning-banner']),
      Object.freeze(['div', 'global-status-banner']),
      Object.freeze(['div', 'approval-banner']),
      Object.freeze(['span', 'approval-banner-text']),
      Object.freeze(['button', 'approval-banner-review']),
    ]),
    DeleteDraftConfirmLabel: 'Delete Draft',
  }),
  Selector: Object.freeze({
    BuilderBtn: '#campaign-builder-btn',
    LibraryBtn: '#library-view-btn',
    BuilderView: '#builder-view',
    LibraryView: '#library-view',
    CampaignEditorView: '#campaign-editor-view',
    CharacterEditorView: '#character-editor-view',
    WorkspaceGrid: '.workspace-grid',
    CampaignSelect: '#campaign-select',
    LoadMoreCampaignsBtn: '#load-more-campaigns-btn',
    EditCampaignBtn: '#edit-campaign-btn',
    InspectorToggleBtn: '#inspector-toggle-btn',
    DrawerBackdrop: '#drawer-backdrop',
    ApprovalReviewBtn: '#approval-banner-review',
    DrawerSubtabBrain: '#drawer-subtab-brain',
    ComposerInput: '.composer-textarea',
    ChatView: '#chat-view',
    ModalRoot: '#modal-root',
    DraftTitle: '#builder-draft-title',
    AutoSaveStatus: '#builder-autosave-status',
    AutoSaveRetryBtn: '#builder-autosave-retry-btn',
    DraftsToggleBtn: '#builder-drafts-toggle-btn',
    DraftsPanel: '#builder-drafts-panel',
    DraftsSearch: '#builder-drafts-search',
    NewDraftBtn: '#builder-new-draft-btn',
    AlertHost: '#builder-alert-host',
    SectionPlayerBtn: '#builder-section-btn-player',
    SectionCastBtn: '#builder-section-btn-cast',
    SectionOpeningBtn: '#builder-section-btn-opening',
    CreateCampaignBtn: '#builder-create-campaign-btn',
    CampaignTypeSelect: '#builder-campaign-type',
    ScenarioTitle: '#builder-scenario-title',
    ScenarioSecretPremise: '#builder-scenario-secret-premise',
    ScenarioProseSample: '#builder-scenario-prose-sample',
    ProseCounter: '#builder-prose-sample-counter',
    ContentCeiling: '#builder-scenario-content-ceiling',
    RefusalPolicy: '#builder-scenario-refusal-policy',
    PlotIdea: '#builder-plot-idea',
    HooksCount: '#builder-hooks-count',
    ModelOverride: '#builder-model-override',
    ModelOptions: '#builder-model-options',
    GenerateScenarioBtn: '#builder-generate-scenario-btn',
    HookInputZero: '#builder-hook-input-0',
    ModelsCadenceSection: '#builder-models-cadence-section',
    CadenceScribeInterval: '#builder-cadence-scribeInterval',
    CadenceTimeRollOdds: '#builder-cadence-timeRollOdds',
    ModelSlotDirector: '#builder-model-slot-director',
    PlayerLibraryToggle: '#builder-player-library-toggle',
    PlayerLibraryCrossRole: '#builder-library-cross-role-player',
    PlayerLibraryLoadMore: '#builder-library-load-more-player',
    PlayerAiToggle: '#builder-player-ai-toggle',
    GeneratePlayerBtn: '#builder-generate-player-btn',
    PlayerCard: '#builder-player-card',
    PlayerEditBtn: '#builder-player-edit-btn',
    CastLibraryToggle: '#builder-cast-library-toggle',
    CastLibraryCrossRole: '#builder-library-cross-role-cast',
    CastAiToggle: '#builder-cast-ai-toggle',
    GenerateCastBtn: '#builder-generate-cast-btn',
    CastAddBlankBtn: '#builder-cast-add-blank-btn',
    CastCardZero: '#builder-cast-card-0',
    CastCardOne: '#builder-cast-card-1',
    CastEditZero: '#builder-cast-edit-0',
    CastRemoveZero: '#builder-cast-remove-0',
    CastRemoveOne: '#builder-cast-remove-1',
    EditorNameInput: '#char-editor-name-input',
    EditorSlugInput: '#char-editor-slug-input',
    EditorPresentCheckbox: '#char-editor-present-checkbox',
    EditorSaveBtn: '#char-editor-save-btn',
    EditorCancelBtn: '#char-editor-cancel-btn',
    EditorSectionBasics: '#char-editor-section-btn-basics',
    EditorSectionLorebook: '#char-editor-section-btn-lorebook',
    EditorSectionAppearance: '#char-editor-section-btn-appearance',
    EditorSectionRole: '#char-editor-section-btn-role',
    EditorRegenHair: '#char-regen-hair',
    EditorRegenFace: '#char-regen-face',
    EditorSaveLibToggle: '#char-save-library-toggle',
    EditorSaveLibForm: '#char-save-library-form',
    EditorSaveLibLabel: '#char-save-library-label',
    EditorOpenLibBtn: '#char-open-library-btn',
    EditorAddLoreBtn: '#char-editor-add-lorebook-btn',
    EditorLoreKindOne: '#char-editor-lore-kind-1',
    EditorLoreAboutOne: '#char-editor-lore-about-1',
    EditorLoreTextOne: '#char-editor-lore-text-1',
    EditorKnowledgeDomains: '#char-knowledge-domains-input',
    SummaryErrorPill: '.builder-summary-error-pill',
    DraftResumePrefix: '#builder-draft-resume-',
    ItemTitleClass: '.item-title',
    ImgTag: 'img',
    OptionTag: 'option',
    ButtonTag: 'button',
    DraftDuplicatePrefix: '#builder-draft-duplicate-',
    DraftDeletePrefix: '#builder-draft-delete-',
    PickPlayerPrefix: '#builder-library-pick-player-',
    PickCastPrefix: '#builder-library-pick-cast-',
    CastCardTwo: '#builder-cast-card-2',
  }),
  Http: Object.freeze({
    Get: 'GET',
    Patch: 'PATCH',
    ContentTypeHeader: 'Content-Type',
    JsonContentType: 'application/json',
    HealthRoute: 'GET /api/health',
    SettingsRoute: 'GET /api/settings',
    ModelsRoute: 'GET /api/models',
    CampaignsRoute: 'GET /api/campaigns',
    ProtocolDefaultsRoute: 'GET /api/protocol/defaults',
    WorldTemplatesRoute: 'GET /api/library/world-templates',
    CharacterTemplatesRoute: 'GET /api/library/characters',
    DraftsRoute: 'GET /api/builder/drafts',
    DraftsPathPrefix: '/api/builder/drafts/',
    CampaignsPrefix: '/api/campaigns/',
    TurnsSuffix: '/turns',
    CharactersSuffix: '/characters',
    EncounterNpcsSuffix: '/encounter-npcs',
    HooksSuffix: '/hooks',
    MemorySuffix: '/memory',
    FindingsSuffix: '/findings',
    RulingsSuffix: '/rulings',
    BrainSuffix: '/brain',
    BrainProposalsSuffix: '/brain/proposals',
    BrainReviewSuffix: '/brain/review',
    BrainCharactersSuffix: '/brain/characters',
    BookkeepingSuffix: '/bookkeeping',
  }),
  Messages: Object.freeze({
    WaitTimeout: 'Timed out waiting for condition.',
    ButtonNotFoundPrefix: 'Button not found: ',
    ImportedNotice: 'Imported your previous browser draft',
    SavingStatus: 'Saving...',
    SavedStatus: 'Saved',
    SaveFailedStatus: 'Save failed',
  }),
  Task4: Object.freeze({
    WorldTplIdOne: 'wt-1',
    WorldTplIdTwo: 'wt-2',
    WorldTplIdCreated: 'wt-created',
    WorldTplNameOne: 'Amber Coast Setting',
    WorldTplNameTwo: 'Sunken Citadel Setting',
    WorldTplDescOne: 'A salt-misted maritime province.',
    WorldTplSearchQuery: 'Amber',
    VarTypeText: 'text',
    VarTypeSelect: 'select',
    VarTypeMultiline: 'multiline',
    RuleGroupKeyCore: 'core',
    RuleGroupLabelCore: 'Core Rules',
    ErrorFieldTerm: 'term',
    EncounterKeyForcedRelation: 'forcedRelation',
    EncounterKeyGroupMin: 'groupSizeMin',
    EncounterKeyGroupMax: 'groupSizeMax',
    EncounterKeyTable: 'encounterTable',
    NpcFieldName: 'name',
    NpcFieldAppearance: 'appearance',
    VarKeyRealm: 'realm_name',
    VarLabelRealm: 'Realm Name',
    VarDefaultRealm: 'Valenmark',
    VarOverrideRealm: 'Stormhaven',
    VarKeyMagic: 'magic_tier',
    VarLabelMagic: 'Magic Tier',
    VarOptionCommaOne: 'High, Volatile Magic',
    VarOptionCommaTwo: 'Low, Grounded Magic',
    VarKeyEdict: 'edict_text',
    VarLabelEdict: 'Guild Edict',
    VarDefaultEdict: 'All vessels declare cargo.',
    VarOverrideEdict: 'No lantern burns past midnight.',
    EntryIdOne: 'wte-1',
    EntryIdTwo: 'wte-2',
    EntryIdThree: 'wte-3',
    TermShared: 'Harbor Guild',
    TermSharedDefOriginal: 'Original local harbor draft definition.',
    TermSharedDefTemplate: 'In [[realm_name]], the Harbor Guild enforces [[magic_tier]] trade with [[missing_var]].',
    TermSecond: '[[realm_name]] Charter',
    TermSecondDef: 'Edict: [[edict_text]]',
    TermOptional: 'Optional Smuggler Cove',
    TermOptionalDef: 'Unchecked by default.',
    CategoryFaction: 'faction',
    CategoryRule: 'rule',
    CategoryLocation: 'location',
    ResolveErrorMsg: 'Resolved entry term must not contain <, >, or control characters.',
    WarningPlaceholderText: 'missing_var',
    CollisionReplace: 'replace',
    SpeciesElf: 'Elf',
    SpeciesDwarf: 'Dwarf',
    WeightSeventy: 70,
    WeightThirty: 30,
    RegionNotesTemplate: 'Foggy coast patrols.',
    RegionNotesCustom: 'Single-line custom harbor notes.',
    ForcedRelationCustom: 'Wary / guarded',
    SavedTemplateName: 'Exported Harbor World',
    SavedTemplateDesc: 'Saved cleanly from Builder.',
    BadTagName: 'Bad <script> World',
    AiGlossGuidance: 'Port factions',
    AiGlossCountTwo: '2',
    AiGlossTerm: 'Lantern Watch',
    AiGlossDef: 'Night patrol keeping signal fires lit.',
    AiEncPrompt: 'Maritime smugglers',
    CustomCellText: '77',
    CustomCellNum: 77,
    DerivedCellNum: 19,
    RuleToggleOn: 'on',
    RuleToggleOff: 'off',
    RuleToggleInherit: 'inherit',
    GlossaryKeys: Object.freeze(['cast', 'count', 'existingEntries', 'guidance', 'modelOverride', 'player', 'scenario']),
    EncounterConfigKeys: Object.freeze(['cast', 'currentConfig', 'modelOverride', 'player', 'regionPrompt', 'scenario']),
    OpeningKeysAuto: Object.freeze(['campaignType', 'cast', 'encounterConfig', 'glossary', 'modelOverride', 'player', 'scenario']),
    OpeningKeysAssisted: Object.freeze(['campaignType', 'cast', 'draftText', 'encounterConfig', 'glossary', 'modelOverride', 'player', 'scenario', 'scenePrompt']),
    OpeningLocation: 'North Pier Tavern',
    OpeningDayTwo: '2',
    OpeningTimeDusk: 'Dusk',
    OpeningTimeEvening: 'Evening',
    OpeningSettingIndoors: 'indoors',
    OpeningBusySparse: 'sparse',
    FactTextRain: 'Cold sleet rattling the shuttered glass.',
    FactKeyLight: 'lighting',
    FactTextLight: 'Single tallow lantern over the chart table.',
    OpeningAutoMessage: 'Sleet hammers the north pier as the ferry bell tolls.',
    AssistedPrompt: 'Arrive during a storm',
    AssistedDraft: 'The ferry scrapes against the pilings.',
    AssistedMessage: 'Storm spray sweeps the quay while a watchman lowers his lantern.',
    NpcHandle: 'ferry-watch',
    NpcName: 'Bram',
    NpcSpecies: 'Human',
    NpcGender: 'Male',
    NpcAge: '44',
    NpcRole: 'Ferryman',
    NpcDemeanor: 'Guarded',
    NpcStatus: 'Coiling wet rope',
    NpcAppearance: 'Oilskin coat and scarred knuckles.',
    LaunchTitle: 'Tides of Stormhaven',
    LaunchTitleV2: 'Tides of Stormhaven v2',
    LaunchPremise: 'A sealed ledger washes ashore at dawn.',
    LaunchHook: 'A brass key bears the guildmaster mark.',
    DefCounterSuffix: ' / 4000',
    SecretCounterSuffix: ' / 2000',
    SecretNoteText: 'Hidden director secret note.',
    CountAddedOne: '1 added',
    CountSkippedOne: '1 skipped',
    CountReplacedOne: '1 replaced',
    InvalidGlossaryCount: '99',
    RulesSummaryZero: '(0)',
    RulesSummaryOne: '(1)',
    StatusReadyLabel: 'Ready',
    StatusAttentionLabel: 'Needs attention',
    StatusDotReadyClass: 'builder-status-dot is-ready',
    StatusDotAttentionClass: 'builder-status-dot is-attention',
    Selector: Object.freeze({
      SectionWorldBtn: '#builder-section-btn-world',
      SectionScenarioBtn: '#builder-section-btn-scenario',
      WtLoadToggle: '#builder-wt-load-toggle',
      WtSaveToggle: '#builder-wt-save-toggle',
      WtPickerSearch: '#builder-wt-picker-search',
      WtPickerLoadMore: '#builder-wt-picker-load-more',
      WtPickOne: '#builder-wt-pick-wt-1',
      WtPickTwo: '#builder-wt-pick-wt-2',
      WtVarRealm: '#builder-wt-var-realm_name',
      WtVarMagic: '#builder-wt-var-magic_tier',
      WtVarEdict: '#builder-wt-var-edict_text',
      WtEntryOne: '#builder-wt-entry-wte-1',
      WtEntryThree: '#builder-wt-entry-wte-3',
      WtCollisionMode: '#builder-wt-collision-mode',
      WtIncludeEncounter: '#builder-wt-include-encounter',
      WtIncludeRules: '#builder-wt-include-rules',
      WtApplyErrors: '#builder-wt-apply-errors',
      WtApplyBtn: '#builder-wt-apply-btn',
      WtSaveName: '#builder-wt-save-name',
      WtSaveDesc: '#builder-wt-save-description',
      WtSaveSubmit: '#builder-wt-save-submit-btn',
      GlossaryAddBtn: '#builder-glossary-add-btn',
      GlossaryTermZero: '#builder-glossary-term-0',
      GlossaryDefZero: '#builder-glossary-definition-0',
      GlossaryDefCounterZero: '#builder-glossary-def-counter-0',
      GlossarySecretZero: '#builder-glossary-secret-0',
      GlossarySecretCounterZero: '#builder-glossary-secret-counter-0',
      GlossaryGuidance: '#builder-glossary-guidance',
      GlossaryCount: '#builder-glossary-count',
      GlossaryGenerateBtn: '#builder-glossary-generate-btn',
      EncounterRegionPrompt: '#builder-encounter-region-prompt',
      EncounterGenerateBtn: '#builder-encounter-generate-btn',
      ForcedPresetThree: '#builder-forced-preset-3',
      RegionNotes: '#builder-region-notes',
      TableSection: '#builder-table-section',
      TableCellPackedIndoorsDay: '#builder-table-packed-indoors-day',
      TableCellSparseOutdoorsNight: '#builder-table-sparse-outdoors-night',
      TableResetBtn: '#builder-table-reset-btn',
      RuleTogglePrefix: '#builder-rule-toggle-',
      OpeningLocation: '#builder-opening-location',
      OpeningDay: '#builder-opening-day',
      OpeningTimeLabel: '#builder-opening-time-label',
      OpeningSetting: '#builder-opening-setting',
      OpeningBusyLevel: '#builder-opening-busy-level',
      OpeningWeatherNonExistent: '#builder-opening-weather',
      OpeningAddFactBtn: '#builder-opening-add-fact-btn',
      OpeningFactKeyZero: '#builder-opening-fact-key-0',
      OpeningFactTextZero: '#builder-opening-fact-text-0',
      OpeningFactKeyOne: '#builder-opening-fact-key-1',
      OpeningFactTextOne: '#builder-opening-fact-text-1',
      OpeningFactRemoveOne: '#builder-opening-fact-remove-1',
      OpeningModeAuto: '#builder-opening-mode-automatic',
      OpeningModeAssisted: '#builder-opening-mode-assisted',
      GenerateOpeningBtn: '#builder-generate-opening-btn',
      OpeningMessage: '#builder-opening-message',
      AssistedPrompt: '#builder-assisted-prompt',
      AssistedDraft: '#builder-assisted-draft',
      AssistedGenerateBtn: '#builder-assisted-generate-btn',
      TurnTextZero: '#builder-turn-text-0',
      OpeningAddNpcBtn: '#builder-opening-add-npc-btn',
      OpeningNpcRemoveZero: '#builder-opening-npc-remove-0',
      OpeningNpcFieldZeroPrefix: '#builder-opening-npc-field-0-',
      LaunchSummary: '#builder-launch-summary',
      SummaryJumpWorld: '#builder-summary-jump-world',
      SummaryJumpOpening: '#builder-summary-jump-opening',
      RulesSectionSummary: '#builder-rules-section-summary',
      StatusDot: '.builder-status-dot',
      AlertDismissBtn: '.alert-dismiss-btn',
      AddHookBtn: '#builder-add-hook-btn',
      ScenarioPremise: '#builder-scenario-premise',
    }),
  }),
});

/**
 * @returns {{promise: Promise<unknown>, resolve: (value?: unknown) => void, reject: (reason?: unknown) => void}}
 */
function createDeferred() {
  let resolveFn;
  let rejectFn;
  const promise = new Promise((resolve, reject) => {
    resolveFn = resolve;
    rejectFn = reject;
  });
  return { promise, resolve: resolveFn, reject: rejectFn };
}

/**
 * @param {() => boolean} predicate
 * @param {number} [timeoutMs]
 * @returns {Promise<void>}
 * @throws {Error}
 */
async function waitUntil(predicate, timeoutMs = Fixtures.TimeoutMs) {
  const deadline = Date.now() + timeoutMs;
  while (!predicate()) {
    if (Date.now() >= deadline) {
      throw new Error(Fixtures.Messages.WaitTimeout);
    }
    await new Promise((resolve) => setTimeout(resolve, Fixtures.PollWaitMs));
  }
}

/**
 * @param {number} status
 * @param {unknown} body
 * @returns {Response}
 */
function jsonResponse(status, body) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { [Fixtures.Http.ContentTypeHeader]: Fixtures.Http.JsonContentType },
  });
}

/**
 * @param {object} root
 * @param {string} label
 * @returns {object}
 * @throws {Error}
 */
function findButtonByText(root, label) {
  const match = root.querySelectorAll(Fixtures.Selector.ButtonTag).find((btn) => btn.textContent === label);
  if (match === undefined) {
    throw new Error(`${Fixtures.Messages.ButtonNotFoundPrefix}${label}`);
  }
  return match;
}

/**
 * @returns {{documentRef: object, windowRef: object, createShellRoot: () => object, storageMap: Map<string, string>}}
 */
function createFakeDom() {
  class FakeClassList {
    #element;

    /**
     * @param {FakeElement} element
     */
    constructor(element) {
      this.#element = element;
    }

    /**
     * @returns {Array<string>}
     */
    #tokens() {
      const raw = this.#element.className.trim();
      return raw.length === Fixtures.Zero ? [] : raw.split(/\s+/);
    }

    /**
     * @param {Array<string>} list
     * @returns {void}
     */
    #write(list) {
      this.#element.className = list.join(Fixtures.Space);
    }

    /**
     * @param {string} token
     * @returns {boolean}
     */
    contains(token) {
      return this.#tokens().includes(token);
    }

    /**
     * @param {...string} tokens
     * @returns {void}
     */
    add(...tokens) {
      const next = this.#tokens();
      for (const token of tokens) {
        if (!next.includes(token)) {
          next.push(token);
        }
      }
      this.#write(next);
    }

    /**
     * @param {...string} tokens
     * @returns {void}
     */
    remove(...tokens) {
      this.#write(this.#tokens().filter((existing) => !tokens.includes(existing)));
    }
  }

  class FakeElement {
    tagName;
    id = Fixtures.Empty;
    className = Fixtures.Empty;
    type = Fixtures.Empty;
    value = Fixtures.Empty;
    checked = false;
    disabled = false;
    required = false;
    open = false;
    placeholder = Fixtures.Empty;
    title = Fixtures.Empty;
    src = Fixtures.Empty;
    href = Fixtures.Empty;
    rows = Fixtures.Zero;
    maxLength = Fixtures.Zero;
    min = Fixtures.Empty;
    max = Fixtures.Empty;
    step = Fixtures.Empty;
    scrollTop = Fixtures.Zero;
    scrollHeight = Fixtures.ScrollHeightDefault;
    selectionStart = Fixtures.Zero;
    selectionEnd = Fixtures.Zero;
    parentNode = null;
    #textContent = Fixtures.Empty;
    #children = [];
    #attributes = new Map();
    #listeners = new Map();
    #classList;

    /**
     * @param {string} tagName
     */
    constructor(tagName) {
      this.tagName = tagName.toUpperCase();
      this.#classList = new FakeClassList(this);
    }

    /**
     * @returns {FakeClassList}
     */
    get classList() {
      return this.#classList;
    }

    /**
     * @returns {Array<FakeElement>}
     */
    get children() {
      return [...this.#children];
    }

    /**
     * @returns {boolean}
     */
    get isConnected() {
      let current = this;
      while (current !== null) {
        if (current === bodyElement || current === headElement) {
          return true;
        }
        current = current.parentNode;
      }
      return false;
    }

    /**
     * @returns {string}
     */
    get textContent() {
      if (this.#children.length === Fixtures.Zero) {
        return this.#textContent;
      }
      let combined = this.#textContent;
      for (const child of this.#children) {
        combined += child.textContent;
      }
      return combined;
    }

    /**
     * @param {string} nextText
     */
    set textContent(nextText) {
      this.#children = [];
      this.#textContent = String(nextText ?? Fixtures.Empty);
    }

    /**
     * @param {...(FakeElement | string)} nodes
     * @returns {void}
     */
    append(...nodes) {
      for (const node of nodes) {
        if (typeof node === Fixtures.Dom.StringType) {
          this.#textContent += node;
        } else if (node !== null && node !== undefined) {
          node.parentNode = this;
          this.#children.push(node);
        }
      }
    }

    /**
     * @param {...(FakeElement | string)} nodes
     * @returns {void}
     */
    replaceChildren(...nodes) {
      for (const child of this.#children) {
        child.parentNode = null;
      }
      this.#children = [];
      this.#textContent = Fixtures.Empty;
      this.append(...nodes);
    }

    /**
     * @param {string} name
     * @param {string} value
     * @returns {void}
     */
    setAttribute(name, value) {
      const strValue = String(value);
      this.#attributes.set(name, strValue);
      if (name === Fixtures.Dom.AttrId) {
        this.id = strValue;
      } else if (name === Fixtures.Dom.AttrClass) {
        this.className = strValue;
      } else if (name === Fixtures.Dom.AttrSrc) {
        this.src = strValue;
      } else if (name === Fixtures.Dom.AttrHref) {
        this.href = strValue;
      }
    }

    /**
     * @param {string} name
     * @returns {string | null}
     */
    getAttribute(name) {
      if (name === Fixtures.Dom.AttrId) {
        return this.id || null;
      }
      if (name === Fixtures.Dom.AttrClass) {
        return this.className || null;
      }
      return this.#attributes.has(name) ? this.#attributes.get(name) : null;
    }

    /**
     * @param {string} name
     * @returns {void}
     */
    removeAttribute(name) {
      this.#attributes.delete(name);
    }

    /**
     * @param {string} eventName
     * @param {Function} handler
     * @returns {void}
     */
    addEventListener(eventName, handler) {
      if (!this.#listeners.has(eventName)) {
        this.#listeners.set(eventName, []);
      }
      this.#listeners.get(eventName).push(handler);
    }

    /**
     * @param {string} eventName
     * @param {Function} handler
     * @returns {void}
     */
    removeEventListener(eventName, handler) {
      const list = this.#listeners.get(eventName);
      if (list === undefined) {
        return;
      }
      this.#listeners.set(eventName, list.filter((fn) => fn !== handler));
    }

    /**
     * @param {{type: string, target?: object, key?: string}} event
     * @returns {boolean}
     */
    dispatchEvent(event) {
      const list = this.#listeners.get(event.type) ?? [];
      const eventObj = {
        preventDefault: () => {},
        stopPropagation: () => {},
        target: this,
        currentTarget: this,
        ...event,
      };
      for (const handler of [...list]) {
        handler(eventObj);
      }
      return true;
    }

    /**
     * @returns {void}
     */
    click() {
      if (this.disabled) {
        return;
      }
      this.dispatchEvent({ type: Fixtures.ClickEvent, target: this });
      if (this.tagName === Fixtures.Dom.TagButton && this.type === Fixtures.SubmitEvent) {
        let ancestor = this.parentNode;
        while (ancestor !== null) {
          if (ancestor.tagName === Fixtures.Dom.TagForm) {
            ancestor.dispatchEvent({ type: Fixtures.SubmitEvent, target: ancestor });
            break;
          }
          ancestor = ancestor.parentNode;
        }
      }
    }

    /**
     * @returns {void}
     */
    focus() {
      documentRef.activeElement = this;
    }

    /**
     * @param {number} start
     * @param {number} end
     * @returns {void}
     */
    setSelectionRange(start, end) {
      this.selectionStart = start;
      this.selectionEnd = end;
    }

    /**
     * @returns {void}
     */
    scrollIntoView() {}

    /**
     * @param {FakeElement | null} targetNode
     * @returns {boolean}
     */
    contains(targetNode) {
      let current = targetNode;
      while (current !== null && current !== undefined) {
        if (current === this) {
          return true;
        }
        current = current.parentNode;
      }
      return false;
    }

    /**
     * @param {string} selector
     * @returns {boolean}
     */
    matches(selector) {
      const trimmed = selector.trim();
      if (trimmed === Fixtures.Dom.Wildcard) {
        return true;
      }
      if (trimmed.startsWith(Fixtures.Dom.IdPrefix)) {
        return this.id === trimmed.slice(Fixtures.One);
      }
      const attrMatch = /^([a-zA-Z0-9_-]*)\[([a-zA-Z0-9_-]+)="([^"]*)"\]$/.exec(trimmed);
      if (attrMatch !== null) {
        const tagPart = attrMatch[Fixtures.One];
        const attrName = attrMatch[Fixtures.Two];
        const attrVal = attrMatch[Fixtures.Three];
        if (tagPart.length > Fixtures.Zero && this.tagName !== tagPart.toUpperCase()) {
          return false;
        }
        return this.getAttribute(attrName) === attrVal;
      }
      if (trimmed.startsWith(Fixtures.DotClassPrefix)) {
        const classes = trimmed.slice(Fixtures.One).split(Fixtures.DotClassPrefix);
        return classes.every((cls) => this.classList.contains(cls));
      }
      return this.tagName === trimmed.toUpperCase();
    }

    /**
     * @param {string} selector
     * @returns {Array<FakeElement>}
     */
    querySelectorAll(selector) {
      const parts = selector.split(Fixtures.CommaSep).map((part) => part.trim()).filter((part) => part.length > Fixtures.Zero);
      const found = [];
      /**
       * @param {FakeElement} node
       * @returns {void}
       */
      const walk = (node) => {
        for (const child of node.children) {
          if (parts.some((part) => child.matches(part))) {
            found.push(child);
          }
          walk(child);
        }
      };
      walk(this);
      return found;
    }

    /**
     * @param {string} selector
     * @returns {FakeElement | null}
     */
    querySelector(selector) {
      const all = this.querySelectorAll(selector);
      return all.length > Fixtures.Zero ? all[Fixtures.Zero] : null;
    }
  }

  const htmlElement = new FakeElement(Fixtures.Dom.HtmlHtml);
  const headElement = new FakeElement(Fixtures.Dom.HtmlHead);
  const bodyElement = new FakeElement(Fixtures.Dom.HtmlBody);
  htmlElement.append(headElement, bodyElement);

  const csrfMeta = new FakeElement(Fixtures.Dom.HtmlMeta);
  csrfMeta.setAttribute(Fixtures.Dom.AttrName, Fixtures.Dom.CsrfMetaName);
  csrfMeta.setAttribute(Fixtures.Dom.AttrContent, Fixtures.CsrfToken);
  const faviconLink = new FakeElement(Fixtures.Dom.HtmlLink);
  faviconLink.id = Fixtures.Dom.FaviconId;
  faviconLink.setAttribute(Fixtures.Dom.AttrRel, Fixtures.Dom.IconRel);
  faviconLink.setAttribute(Fixtures.Dom.AttrHref, Fixtures.Dom.FaviconHref);
  headElement.append(csrfMeta, faviconLink);

  const docListeners = new Map();
  const documentRef = {
    documentElement: htmlElement,
    head: headElement,
    body: bodyElement,
    title: Fixtures.DefaultTitle,
    hidden: false,
    activeElement: null,
    createElement: (tag) => new FakeElement(tag),
    createTextNode: (text) => String(text ?? Fixtures.Empty),
    querySelector: (selector) => htmlElement.querySelector(selector),
    querySelectorAll: (selector) => htmlElement.querySelectorAll(selector),
    getElementById: (id) => htmlElement.querySelector(`${Fixtures.Dom.IdPrefix}${id}`),
    addEventListener: (name, fn) => {
      if (!docListeners.has(name)) {
        docListeners.set(name, []);
      }
      docListeners.get(name).push(fn);
    },
    removeEventListener: (name, fn) => {
      const list = docListeners.get(name);
      if (list !== undefined) {
        docListeners.set(name, list.filter((item) => item !== fn));
      }
    },
  };

  const storageMap = new Map();
  const sessionMap = new Map();
  const winListeners = new Map();
  const windowRef = {
    innerWidth: Fixtures.MobileInnerWidth,
    location: { href: Fixtures.BaseHref, pathname: Fixtures.RootPath, search: Fixtures.Empty, hash: Fixtures.Empty },
    history: { state: null, replaceState: () => {} },
    localStorage: {
      getItem: (key) => (storageMap.has(key) ? storageMap.get(key) : null),
      setItem: (key, val) => {
        storageMap.set(key, String(val));
      },
      removeItem: (key) => {
        storageMap.delete(key);
      },
    },
    sessionStorage: {
      getItem: (key) => (sessionMap.has(key) ? sessionMap.get(key) : null),
      setItem: (key, val) => {
        sessionMap.set(key, String(val));
      },
      removeItem: (key) => {
        sessionMap.delete(key);
      },
    },
    addEventListener: (name, fn) => {
      if (!winListeners.has(name)) {
        winListeners.set(name, []);
      }
      winListeners.get(name).push(fn);
    },
    removeEventListener: (name, fn) => {
      const list = winListeners.get(name);
      if (list !== undefined) {
        winListeners.set(name, list.filter((item) => item !== fn));
      }
    },
  };

  /**
   * @returns {FakeElement}
   */
  const createShellRoot = () => {
    const appRoot = new FakeElement(Fixtures.Dom.HtmlDiv);
    appRoot.id = Fixtures.Dom.AppId;
    for (const [tagName, nodeId] of Fixtures.Dom.TopBarNodes) {
      const el = new FakeElement(tagName);
      el.id = nodeId;
      appRoot.append(el);
    }
    const workspaceGrid = new FakeElement(Fixtures.Dom.HtmlDiv);
    workspaceGrid.className = Fixtures.Dom.WorkspaceGridClass;
    const sceneRibbon = new FakeElement(Fixtures.Dom.HtmlSection);
    sceneRibbon.id = Fixtures.Dom.SceneRibbonId;
    const chatView = new FakeElement(Fixtures.Dom.HtmlSection);
    chatView.id = Fixtures.Dom.ChatViewId;
    const composerBar = new FakeElement(Fixtures.Dom.HtmlSection);
    composerBar.id = Fixtures.Dom.ComposerBarId;
    const drawerBackdrop = new FakeElement(Fixtures.Dom.HtmlDiv);
    drawerBackdrop.id = Fixtures.Dom.DrawerBackdropId;
    drawerBackdrop.className = Fixtures.Dom.DrawerBackdropClass;
    const inspectorDrawer = new FakeElement(Fixtures.Dom.HtmlAside);
    inspectorDrawer.id = Fixtures.Dom.InspectorDrawerId;
    workspaceGrid.append(sceneRibbon, chatView, composerBar, drawerBackdrop, inspectorDrawer);

    const builderView = new FakeElement(Fixtures.Dom.HtmlSection);
    builderView.id = Fixtures.Dom.BuilderViewId;
    builderView.className = Fixtures.Dom.BuilderViewClass;

    const libraryView = new FakeElement(Fixtures.Dom.HtmlSection);
    libraryView.id = Fixtures.Dom.LibraryViewId;
    libraryView.className = Fixtures.Dom.LibraryViewClass;

    const campaignEditorView = new FakeElement(Fixtures.Dom.HtmlSection);
    campaignEditorView.id = Fixtures.Dom.CampaignEditorViewId;
    campaignEditorView.className = Fixtures.Dom.CampaignEditorViewClass;

    const characterEditorView = new FakeElement(Fixtures.Dom.HtmlSection);
    characterEditorView.id = Fixtures.Dom.CharacterEditorViewId;
    characterEditorView.className = Fixtures.Dom.CharacterEditorViewClass;

    const modalRoot = new FakeElement(Fixtures.Dom.HtmlDiv);
    modalRoot.id = Fixtures.Dom.ModalRootId;

    appRoot.append(workspaceGrid, builderView, libraryView, campaignEditorView, characterEditorView, modalRoot);
    bodyElement.replaceChildren(appRoot);
    return appRoot;
  };

  return { documentRef, windowRef, createShellRoot, storageMap };
}

describe('Task 3 — Modular Builder State, Full-Page BuilderView, Sections 1-3 & 3-Way Workspace Shell', () => {
  it('index.html sets aria-pressed="false" on #campaign-builder-btn and places hidden #builder-view beside .workspace-grid and #library-view', () => {
    const html = fs.readFileSync(Fixtures.IndexHtmlPath, Fixtures.Utf8);
    const workspaceGridIdx = html.indexOf(Fixtures.HtmlSnippets.WorkspaceGridClass);
    const builderViewIdx = html.indexOf(Fixtures.HtmlSnippets.BuilderViewId);
    const libraryViewIdx = html.indexOf(Fixtures.HtmlSnippets.LibraryViewId);

    assert.ok(html.includes(Fixtures.HtmlSnippets.BuilderBtnMarkup));
    assert.ok(workspaceGridIdx > Fixtures.Zero);
    assert.ok(builderViewIdx > workspaceGridIdx);
    assert.ok(libraryViewIdx > builderViewIdx);
    assert.ok(html.includes(Fixtures.HtmlSnippets.BuilderViewClass));
  });

  it('BuilderDraftState maps legacy drafts, validates all 5 sections including table auto-expand, and produces real SqliteStore-valid wizard payloads', () => {
    const legacyMapped = BuilderDraftState.fromLegacyDraft({
      step: Fixtures.Four,
      campaignType: Fixtures.CampaignTypeEnsemble,
      modelOverride: Fixtures.ModelOverride,
      scenario: {
        title: Fixtures.DraftTitleLegacy,
        premise: Fixtures.CampaignPremise,
        replyLength: Fixtures.BogusReplyLength,
        contentCeiling: Fixtures.BogusContentCeiling,
        hooks: [Fixtures.HookOne],
      },
      playerIncluded: true,
      player: {
        name: Fixtures.PlayerTemplateName,
        slug: Fixtures.PlayerTemplateSlug,
        aliases: [Fixtures.PlayerTemplateInitials],
        lorebookEntries: [{ kind: Fixtures.LoreStatusKind, about: null, text: Fixtures.LoreStatusText }],
      },
      encounterRegionPrompt: Fixtures.LegacyRegionPrompt,
      encounterConfig: {
        groupSizeMin: Fixtures.One,
        groupSizeMax: Fixtures.Three,
        encounterTable: {
          empty: { indoors: { day: Fixtures.Twelve } },
        },
      },
      glossary: [
        {
          term: Fixtures.LegacyGlossaryTerm,
          definition: Fixtures.LegacyGlossaryDef,
          alwaysActive: true,
        },
      ],
    });

    assert.equal(legacyMapped.activeSection, BuilderDraftState.Section.World);
    assert.equal(legacyMapped.draft.generatorModelOverride, Fixtures.ModelOverride);
    assert.equal(legacyMapped.draft.scenario.replyLength, BuilderDraftState.ReplyLength.Detailed);
    assert.equal(legacyMapped.draft.scenario.contentCeiling, BuilderDraftState.ContentCeiling.Sensual);
    assert.equal(legacyMapped.draft.scenario.secretPremise, Fixtures.Empty);
    assert.equal(legacyMapped.draft.scenario.proseSample, Fixtures.Empty);
    assert.equal(legacyMapped.draft.world.encounterRegionPrompt, Fixtures.LegacyRegionPrompt);
    assert.equal(legacyMapped.draft.world.glossary.length, Fixtures.One);
    assert.equal(legacyMapped.draft.world.encounterConfig.encounterTable.empty.indoors.day, String(Fixtures.Twelve));
    assert.equal(
      legacyMapped.draft.world.encounterConfig.encounterTable.packed.outdoors.night,
      String(BuilderDraftState.DefaultEncounterTable.packed.outdoors.night),
    );
    assert.equal(Object.hasOwn(legacyMapped.draft.player, Fixtures.FieldLorebookEntries), false);

    const badDraft = BuilderDraftState.createEmptyDraft();
    badDraft.scenario.proseSample = Fixtures.ProseSampleHtml;
    badDraft.playerIncluded = true;
    badDraft.player.name = Fixtures.PlayerTemplateName;
    badDraft.player.slug = Fixtures.PlayerTemplateSlug;
    badDraft.cast.push({
      ...BuilderDraftState.createEmptyCharacter({ isPlayer: false }),
      name: Fixtures.PlayerTemplateName,
      slug: Fixtures.PlayerTemplateSlug,
    });
    badDraft.world.encounterConfig.encounterTable.busy.outdoors.night = Fixtures.InvalidCellValue;
    badDraft.opening.day = Fixtures.InvalidDayValue;

    const validation = BuilderDraftState.validateFullDraft(badDraft);
    assert.equal(validation.valid, false);
    assert.ok(validation.errors.some((err) => err.fieldId === BuilderDraftState.FieldIds.ScenarioTitle));
    assert.ok(validation.errors.some((err) => err.fieldId === BuilderDraftState.FieldIds.ScenarioProseSample));
    assert.ok(validation.errors.some((err) => err.section === BuilderDraftState.Section.Cast));
    assert.ok(validation.errors.some((err) => err.expandTableSection === true));
    assert.ok(validation.errors.some((err) => err.fieldId === BuilderDraftState.FieldIds.OpeningDay));

    const overLenDraft = BuilderDraftState.createEmptyDraft();
    overLenDraft.scenario.title = Fixtures.DraftTitleOne;
    overLenDraft.scenario.proseSample = Fixtures.ProseSampleChar.repeat(Fixtures.TwoThousandOne);
    assert.equal(BuilderDraftState.validateFullDraft(overLenDraft).valid, false);

    const statuses = BuilderDraftState.computeSectionStatuses(badDraft);
    assert.equal(statuses.scenario, BuilderDraftState.Status.Attention);
    assert.equal(statuses.cast, BuilderDraftState.Status.Attention);
    assert.equal(statuses.world, BuilderDraftState.Status.Attention);
    assert.equal(statuses.opening, BuilderDraftState.Status.Attention);

    const store = new SqliteStore(Fixtures.MemoryDbPath);
    try {
      const firstRuleId = new RuleDefaults().list()[Fixtures.Zero].ruleId;
      const savedDraft = store.createBuilderDraft({ title: Fixtures.DraftTitleOne });
      const readyDraft = BuilderDraftState.createEmptyDraft();
      readyDraft.scenario.title = Fixtures.DraftTitleOne;
      readyDraft.scenario.premise = Fixtures.CampaignPremise;
      readyDraft.scenario.secretPremise = Fixtures.SecretPremise;
      readyDraft.scenario.proseSample = Fixtures.ProseSampleText;
      readyDraft.scenario.hooks = [Fixtures.HookOne];
      readyDraft.cadence.timeRollOdds = String(Fixtures.Six);
      readyDraft.cadence.scribeInterval = String(Fixtures.Five);
      readyDraft.cadence.encounterPublicOdds = String(Fixtures.Eight);
      readyDraft.cadence.encounterPrivateOdds = String(Fixtures.Thirty);
      readyDraft.playerIncluded = true;
      readyDraft.player.name = Fixtures.PlayerTemplateName;
      readyDraft.player.slug = Fixtures.PlayerTemplateSlug;
      readyDraft.player.hasAvatar = true;
      readyDraft.player.avatarUpdatedAt = Fixtures.PlayerTemplateUpdatedAt;
      readyDraft.player.avatarToken = Fixtures.PlayerTemplateToken;
      readyDraft.cast.push({
        ...BuilderDraftState.createEmptyCharacter({ isPlayer: false }),
        name: Fixtures.CastTemplateNameWithAvatar,
        slug: Fixtures.CastTemplateSlugWithAvatar,
        hasAvatar: true,
        avatarUpdatedAt: Fixtures.CastTemplateUpdatedAt,
        avatarToken: Fixtures.CastTemplateToken,
        lorebookEntries: [{ kind: Fixtures.LoreStatusKind, about: null, text: Fixtures.LoreStatusText }],
      });
      readyDraft.ruleToggles = [{ ruleId: firstRuleId, enabled: false }];

      assert.equal(BuilderDraftState.validateFullDraft(readyDraft).valid, true);
      const wizardPayload = BuilderDraftState.toWizardPayload(readyDraft, { draftId: savedDraft.id });
      assert.equal(Object.hasOwn(wizardPayload, Fixtures.FieldAutoAdvanceClock), false);
      assert.equal(wizardPayload.timeRollOdds, Fixtures.Six);
      assert.equal(Object.hasOwn(wizardPayload.player, Fixtures.FieldHasAvatar), false);
      assert.equal(Object.hasOwn(wizardPayload.player, Fixtures.FieldAvatarUpdatedAt), false);
      assert.equal(Object.hasOwn(wizardPayload.player, Fixtures.FieldLorebookEntries), false);
      assert.equal(Object.hasOwn(wizardPayload.cast[Fixtures.Zero], Fixtures.FieldHasAvatar), false);
      assert.equal(Object.hasOwn(wizardPayload.cast[Fixtures.Zero], Fixtures.FieldAvatarUpdatedAt), false);

      const created = store.createCampaignFromWizard(wizardPayload);
      assert.equal(created.campaign.title, Fixtures.DraftTitleOne);
      assert.equal(created.campaign.timeRollOdds, Fixtures.Six);
      assert.equal(created.characters.length, Fixtures.Two);
      assert.equal(store.getBuilderDraft(savedDraft.id), null);
    } finally {
      store.close();
    }
  });

  it('WorldsApp switches 3 ways (Play <-> Builder <-> Library), guards document.title across health polls, disables Play controls including #load-more-campaigns-btn, preserves Play draft, and flushes Builder on #approval-banner-review', async () => {
    const { documentRef, windowRef, createShellRoot } = createFakeDom();
    const root = createShellRoot();
    let healthCalls = Fixtures.Zero;
    const patchDraftCalls = [];

    const fakeFetch = async (url, init = {}) => {
      const method = (init.method ?? Fixtures.Http.Get).toUpperCase();
      const parsed = new URL(url, Fixtures.BaseOrigin);
      const route = `${method} ${parsed.pathname}`;

      if (route === Fixtures.Http.HealthRoute) {
        healthCalls += Fixtures.One;
        return jsonResponse(Fixtures.OkStatus, {
          status: Fixtures.HealthStatusOk,
          sync: { mode: Fixtures.SyncModeR2, status: Fixtures.SyncStatusSynced },
          dailySpend: { totalUsd: Fixtures.Zero, unpricedCount: Fixtures.Zero, callCount: Fixtures.Zero },
        });
      }
      if (route === Fixtures.Http.SettingsRoute) {
        return jsonResponse(Fixtures.OkStatus, {
          models: { director: Fixtures.ModelDirector, composer: Fixtures.ModelComposer },
          sceneStyles: SceneStyle.Defaults,
          publicOdds: Fixtures.Eight,
          privateOdds: Fixtures.Thirty,
          scribeInterval: Fixtures.Ten,
          pedantEnabled: false,
          dailyWarnUsd: null,
          apiKey: { configured: true, source: Fixtures.ApiKeySourceEnv },
        });
      }
      if (route === Fixtures.Http.ModelsRoute) {
        return jsonResponse(Fixtures.OkStatus, {
          defaults: {},
          openrouter: [
            { id: Fixtures.ModelDirector, isImageOnly: false },
            { id: Fixtures.ModelImageOnly, isImageOnly: true },
          ],
          fetchedAt: Fixtures.PlayerTemplateUpdatedAt,
          stale: false,
          warning: null,
        });
      }
      if (route === Fixtures.Http.CampaignsRoute) {
        return jsonResponse(Fixtures.OkStatus, {
          items: [
            {
              id: Fixtures.CampaignId,
              title: Fixtures.CampaignTitle,
              campaignType: Fixtures.CampaignTypeEnsemble,
              premise: Fixtures.CampaignPremise,
              styleNotes: Fixtures.Empty,
              sceneState: {
                location: Fixtures.CampaignLocation,
                day: Fixtures.One,
                timeLabel: Fixtures.CampaignTimeEvening,
                sceneType: Fixtures.CampaignScenePublic,
                presentIds: [],
                remoteIds: [],
              },
              encounterConfig: { species: [], genders: [], ageBrackets: [], stances: [], regionNotes: Fixtures.Empty },
            },
          ],
          total: Fixtures.Two,
          nextCursor: Fixtures.CursorNext,
        });
      }
      if (route === `${Fixtures.Http.Get} ${Fixtures.Http.CampaignsPrefix}${Fixtures.CampaignId}${Fixtures.Http.TurnsSuffix}`) {
        return jsonResponse(Fixtures.OkStatus, {
          items: [
            {
              id: Fixtures.TurnId,
              seq: Fixtures.One,
              role: Fixtures.TurnRoleAssistant,
              text: Fixtures.TurnText,
              beats: [
                {
                  id: Fixtures.BeatId,
                  speakerType: Fixtures.SpeakerTypeNarrator,
                  speakerName: Fixtures.SpeakerNameNarrator,
                  text: Fixtures.TurnText,
                },
              ],
            },
          ],
          total: Fixtures.One,
          nextCursor: null,
        });
      }
      if (route.endsWith(Fixtures.Http.BrainSuffix)) {
        return jsonResponse(Fixtures.OkStatus, {
          covered: Fixtures.Zero,
          pending: Fixtures.One,
          needsReview: Fixtures.Zero,
          running: false,
          modelConfigured: true,
          lastRound: null,
        });
      }
      if (route.endsWith(Fixtures.Http.BookkeepingSuffix)) {
        return jsonResponse(Fixtures.OkStatus, { pending: false, lastCompletedSeq: Fixtures.One, lastError: null });
      }
      if (route === Fixtures.Http.DraftsRoute) {
        return jsonResponse(Fixtures.OkStatus, {
          items: [
            {
              id: Fixtures.DraftIdOne,
              title: Fixtures.DraftTitleOne,
              campaignType: Fixtures.CampaignTypeEnsemble,
              activeSection: BuilderDraftState.Section.Scenario,
              castCount: Fixtures.Zero,
              glossaryCount: Fixtures.Zero,
              hookCount: Fixtures.Zero,
            },
          ],
          total: Fixtures.One,
          nextCursor: null,
        });
      }
      if (route === `${Fixtures.Http.Get} ${Fixtures.Http.DraftsPathPrefix}${Fixtures.DraftIdOne}`) {
        const draftObj = BuilderDraftState.createEmptyDraft();
        draftObj.scenario.title = Fixtures.DraftTitleOne;
        return jsonResponse(Fixtures.OkStatus, {
          draft: {
            id: Fixtures.DraftIdOne,
            title: Fixtures.DraftTitleOne,
            campaignType: Fixtures.CampaignTypeEnsemble,
            activeSection: BuilderDraftState.Section.Scenario,
            draft: draftObj,
          },
        });
      }
      if (route === `${Fixtures.Http.Patch} ${Fixtures.Http.DraftsPathPrefix}${Fixtures.DraftIdOne}`) {
        const parsedBody = JSON.parse(init.body);
        patchDraftCalls.push(parsedBody);
        return jsonResponse(Fixtures.OkStatus, {
          draft: {
            id: Fixtures.DraftIdOne,
            ...parsedBody,
          },
        });
      }
      if (route === Fixtures.Http.WorldTemplatesRoute || route === Fixtures.Http.CharacterTemplatesRoute) {
        return jsonResponse(Fixtures.OkStatus, { items: [], total: Fixtures.Zero, nextCursor: null });
      }
      if (route === Fixtures.Http.ProtocolDefaultsRoute) {
        return jsonResponse(Fixtures.OkStatus, { groups: [], sceneStyles: SceneStyle.Defaults, timeRollOdds: Fixtures.Six });
      }
      if (
        route.endsWith(Fixtures.Http.CharactersSuffix) ||
        route.endsWith(Fixtures.Http.EncounterNpcsSuffix) ||
        route.endsWith(Fixtures.Http.HooksSuffix) ||
        route.endsWith(Fixtures.Http.MemorySuffix) ||
        route.endsWith(Fixtures.Http.FindingsSuffix) ||
        route.endsWith(Fixtures.Http.RulingsSuffix) ||
        route.endsWith(Fixtures.Http.BrainProposalsSuffix) ||
        route.endsWith(Fixtures.Http.BrainReviewSuffix) ||
        route.endsWith(Fixtures.Http.BrainCharactersSuffix)
      ) {
        return jsonResponse(Fixtures.OkStatus, { items: [], total: Fixtures.Zero, nextCursor: null });
      }
      return jsonResponse(Fixtures.OkStatus, {});
    };

    const api = new WorldsApi({ csrfToken: Fixtures.CsrfToken, fetchImpl: fakeFetch, documentRef });
    const app = new WorldsApp({
      api,
      rootElement: root,
      documentRef,
      windowRef,
      brainRefreshDebounceMs: Fixtures.Zero,
      healthPollIntervalMs: Fixtures.FastPollIntervalMs,
      successAutoDismissMs: Fixtures.ShortAutoDismissMs,
    });

    try {
      await app.init();
      await waitUntil(() => documentRef.title === Fixtures.CampaignTitle);

      const composerInput = root.querySelector(Fixtures.Selector.ComposerInput);
      composerInput.value = Fixtures.DraftMessage;
      composerInput.dispatchEvent({ type: Fixtures.InputEvent, target: composerInput });

      const inspectorBtn = root.querySelector(Fixtures.Selector.InspectorToggleBtn);
      inspectorBtn.click();
      const backdrop = root.querySelector(Fixtures.Selector.DrawerBackdrop);
      assert.equal(backdrop.classList.contains(Fixtures.HiddenClass), false);

      const builderBtn = root.querySelector(Fixtures.Selector.BuilderBtn);
      const libraryBtn = root.querySelector(Fixtures.Selector.LibraryBtn);
      builderBtn.click();

      const workspaceGrid = root.querySelector(Fixtures.Selector.WorkspaceGrid);
      const builderViewEl = root.querySelector(Fixtures.Selector.BuilderView);
      const libraryViewEl = root.querySelector(Fixtures.Selector.LibraryView);
      assert.equal(workspaceGrid.classList.contains(Fixtures.HiddenClass), true);
      assert.equal(builderViewEl.classList.contains(Fixtures.HiddenClass), false);
      assert.equal(libraryViewEl.classList.contains(Fixtures.HiddenClass), true);
      assert.equal(backdrop.classList.contains(Fixtures.HiddenClass), true);
      assert.equal(builderBtn.getAttribute(Fixtures.AriaPressed), Fixtures.TrueStr);
      assert.equal(libraryBtn.getAttribute(Fixtures.AriaPressed), Fixtures.FalseStr);
      assert.equal(builderBtn.disabled, false);
      assert.equal(libraryBtn.disabled, false);
      assert.equal(root.querySelector(Fixtures.Selector.LoadMoreCampaignsBtn).disabled, true);
      assert.equal(root.querySelector(Fixtures.Selector.CampaignSelect).disabled, true);
      assert.equal(root.querySelector(Fixtures.Selector.EditCampaignBtn).disabled, true);
      assert.equal(inspectorBtn.disabled, true);
      assert.equal(documentRef.title, Fixtures.BuilderTitle);

      const callsBeforePoll = healthCalls;
      await waitUntil(() => healthCalls >= callsBeforePoll + Fixtures.Two);
      assert.equal(documentRef.title, Fixtures.BuilderTitle);

      libraryBtn.click();
      await waitUntil(() => !libraryViewEl.classList.contains(Fixtures.HiddenClass));
      assert.equal(builderViewEl.classList.contains(Fixtures.HiddenClass), true);
      assert.equal(builderBtn.disabled, false);
      assert.equal(documentRef.title, Fixtures.LibraryTitle);

      builderBtn.click();
      await waitUntil(() => !builderViewEl.classList.contains(Fixtures.HiddenClass));
      await waitUntil(() => builderViewEl.querySelector(Fixtures.Selector.ScenarioTitle)?.value === Fixtures.DraftTitleOne);

      const titleInput = builderViewEl.querySelector(Fixtures.Selector.ScenarioTitle);
      titleInput.value = Fixtures.DraftTitleEdited;
      titleInput.dispatchEvent({ type: Fixtures.InputEvent, target: titleInput });

      root.querySelector(Fixtures.Selector.ApprovalReviewBtn).click();
      await waitUntil(() => !workspaceGrid.classList.contains(Fixtures.HiddenClass));
      assert.equal(patchDraftCalls.length, Fixtures.One);
      assert.equal(patchDraftCalls[Fixtures.Zero].title, Fixtures.DraftTitleEdited);
      assert.equal(builderViewEl.classList.contains(Fixtures.HiddenClass), true);
      assert.equal(backdrop.classList.contains(Fixtures.HiddenClass), false);
      assert.ok(root.querySelector(Fixtures.Selector.DrawerSubtabBrain) !== null);
      assert.equal(root.querySelector(Fixtures.Selector.LoadMoreCampaignsBtn).disabled, false);
      assert.equal(root.querySelector(Fixtures.Selector.ComposerInput).value, Fixtures.DraftMessage);
      assert.ok(root.querySelector(Fixtures.Selector.ChatView).textContent.includes(Fixtures.TurnText));

      const campaignEditorViewEl = root.querySelector(Fixtures.Selector.CampaignEditorView);
      root.querySelector(Fixtures.Selector.EditCampaignBtn).click();
      assert.equal(campaignEditorViewEl.classList.contains(Fixtures.HiddenClass), false);
      builderBtn.click();
      await waitUntil(() => !builderViewEl.classList.contains(Fixtures.HiddenClass));
      assert.equal(campaignEditorViewEl.classList.contains(Fixtures.HiddenClass), true);
      assert.equal(root.querySelector(Fixtures.Selector.ModalRoot).children.length, Fixtures.Zero);
    } finally {
      app.destroy();
    }
  });

  it('imports legacy localStorage draft once, clears key ONLY after server create succeeds, and tolerates null or throwing localStorage', async () => {
    const { documentRef, createShellRoot } = createFakeDom();
    const root = createShellRoot();
    const container = root.querySelector(Fixtures.Selector.BuilderView);
    const modalRoot = root.querySelector(Fixtures.Selector.ModalRoot);
    const confirmModal = new ConfirmModal({ modalRoot, documentRef });

    const legacyJson = JSON.stringify({
      step: Fixtures.Three,
      campaignType: Fixtures.CampaignTypeSolo,
      modelOverride: Fixtures.ModelOverride,
      scenario: { title: Fixtures.DraftTitleLegacy, premise: Fixtures.CampaignPremise },
      encounterRegionPrompt: Fixtures.LegacyRegionPrompt,
      glossary: [{ term: Fixtures.LegacyGlossaryTerm, definition: Fixtures.LegacyGlossaryDef }],
    });

    const backing = new Map([[BuilderDraftState.LegacyStorageKey, legacyJson]]);
    const removeCalls = [];
    const mockStorage = {
      getItem: (key) => (backing.has(key) ? backing.get(key) : null),
      removeItem: (key) => {
        removeCalls.push(key);
        backing.delete(key);
      },
    };

    const failApi = {
      createBuilderDraft: async () => {
        throw new Error(Fixtures.SaveErrorMessage);
      },
      listBuilderDrafts: async () => ({ items: [], total: Fixtures.Zero, nextCursor: null }),
    };

    const failView = new BuilderView({
      container,
      documentRef,
      storage: mockStorage,
      api: failApi,
      confirmModal,
      autoSaveDebounceMs: Fixtures.FastDebounceMs,
    });
    await failView.open();
    assert.equal(removeCalls.length, Fixtures.Zero);
    assert.equal(backing.has(BuilderDraftState.LegacyStorageKey), true);
    await failView.flushAndClose();
    failView.destroy();

    const createdPayloads = [];
    const createGate = createDeferred();
    const okApi = {
      createBuilderDraft: async (payload) => {
        createdPayloads.push(payload);
        assert.equal(removeCalls.length, Fixtures.Zero);
        await createGate.promise;
        return {
          draft: {
            id: Fixtures.DraftIdLegacy,
            ...payload,
          },
        };
      },
      listBuilderDrafts: async () => ({
        items: [
          {
            id: Fixtures.DraftIdLegacy,
            title: Fixtures.DraftTitleLegacy,
            campaignType: Fixtures.CampaignTypeSolo,
            activeSection: BuilderDraftState.Section.Cast,
            castCount: Fixtures.Zero,
            glossaryCount: Fixtures.One,
            hookCount: Fixtures.Zero,
          },
        ],
        total: Fixtures.One,
        nextCursor: null,
      }),
    };

    const okView = new BuilderView({
      container,
      documentRef,
      storage: mockStorage,
      api: okApi,
      confirmModal,
      autoSaveDebounceMs: Fixtures.FastDebounceMs,
    });
    const openPromise = okView.open();
    await waitUntil(() => createdPayloads.length === Fixtures.One);
    assert.equal(removeCalls.length, Fixtures.Zero);
    createGate.resolve();
    await openPromise;

    assert.equal(removeCalls.length, Fixtures.One);
    assert.equal(backing.has(BuilderDraftState.LegacyStorageKey), false);
    assert.equal(createdPayloads[Fixtures.Zero].activeSection, BuilderDraftState.Section.Cast);
    assert.equal(createdPayloads[Fixtures.Zero].draft.generatorModelOverride, Fixtures.ModelOverride);
    assert.equal(createdPayloads[Fixtures.Zero].draft.world.encounterRegionPrompt, Fixtures.LegacyRegionPrompt);
    assert.ok(container.querySelector(Fixtures.Selector.AlertHost).textContent.includes(Fixtures.Messages.ImportedNotice));
    await okView.flushAndClose();
    okView.destroy();

    const throwingStorage = {
      getItem: () => {
        throw new Error(Fixtures.StorageFailureMessage);
      },
      removeItem: () => {
        throw new Error(Fixtures.StorageFailureMessage);
      },
    };
    const throwingView = new BuilderView({
      container,
      documentRef,
      storage: throwingStorage,
      api: { listBuilderDrafts: async () => ({ items: [], total: Fixtures.Zero, nextCursor: null }) },
      confirmModal,
    });
    await throwingView.open();
    await throwingView.flushAndClose();
    throwingView.destroy();

    const nullStorageView = new BuilderView({
      container,
      documentRef,
      storage: null,
      api: { listBuilderDrafts: async () => ({ items: [], total: Fixtures.Zero, nextCursor: null }) },
      confirmModal,
    });
    await nullStorageView.open();
    await nullStorageView.flushAndClose();
    nullStorageView.destroy();
  });

  it('supports multi-draft switcher (create, auto-save with focus stability, retry, duplicate, ConfirmModal delete) and prevents late settlements from overwriting closed BuilderView', async () => {
    const { documentRef, createShellRoot } = createFakeDom();
    const root = createShellRoot();
    const container = root.querySelector(Fixtures.Selector.BuilderView);
    const modalRoot = root.querySelector(Fixtures.Selector.ModalRoot);
    const confirmModal = new ConfirmModal({ modalRoot, documentRef });

    let failNextUpdate = true;
    const savedDrafts = new Map();
    const lateListGate = createDeferred();
    let listCallCount = Fixtures.Zero;

    const mockApi = {
      listBuilderDrafts: async ({ after = null } = {}) => {
        listCallCount += Fixtures.One;
        if (listCallCount === Fixtures.Two) {
          await lateListGate.promise;
        }
        if (after === Fixtures.CursorNext) {
          return {
            items: [
              {
                id: Fixtures.DraftIdTwo,
                title: Fixtures.DraftTitleTwo,
                campaignType: Fixtures.CampaignTypeSolo,
                activeSection: BuilderDraftState.Section.Scenario,
                castCount: Fixtures.Zero,
                glossaryCount: Fixtures.Zero,
                hookCount: Fixtures.Zero,
              },
            ],
            total: Fixtures.Two,
            nextCursor: null,
          };
        }
        return {
          items: [...savedDrafts.values()],
          total: savedDrafts.size,
          nextCursor: savedDrafts.size > Fixtures.Zero ? Fixtures.CursorNext : null,
        };
      },
      createBuilderDraft: async (payload) => {
        const record = { id: Fixtures.DraftIdOne, ...payload };
        savedDrafts.set(record.id, {
          id: record.id,
          title: record.title,
          campaignType: record.campaignType,
          activeSection: record.activeSection,
          castCount: Fixtures.Zero,
          glossaryCount: Fixtures.Zero,
          hookCount: Fixtures.Zero,
          draft: record.draft,
        });
        return { draft: record };
      },
      updateBuilderDraft: async (draftId, payload) => {
        if (failNextUpdate) {
          failNextUpdate = false;
          throw new Error(Fixtures.SaveErrorMessage);
        }
        const record = { id: draftId, ...payload };
        savedDrafts.set(draftId, {
          id: draftId,
          title: record.title,
          campaignType: record.campaignType,
          activeSection: record.activeSection,
          castCount: Fixtures.Zero,
          glossaryCount: Fixtures.Zero,
          hookCount: Fixtures.Zero,
          draft: record.draft,
        });
        return { draft: record };
      },
      getBuilderDraft: async (draftId) => {
        const stored = savedDrafts.get(draftId);
        if (stored !== undefined) {
          return { draft: stored };
        }
        const blank = BuilderDraftState.createEmptyDraft({ campaignType: Fixtures.CampaignTypeSolo });
        blank.scenario.title = Fixtures.DraftTitleTwo;
        return {
          draft: {
            id: draftId,
            title: Fixtures.DraftTitleTwo,
            campaignType: Fixtures.CampaignTypeSolo,
            activeSection: BuilderDraftState.Section.Scenario,
            draft: blank,
          },
        };
      },
      duplicateBuilderDraft: async () => {
        const dup = {
          id: Fixtures.DraftIdDup,
          title: Fixtures.DraftTitleEdited,
          campaignType: Fixtures.CampaignTypeEnsemble,
          activeSection: BuilderDraftState.Section.Scenario,
          castCount: Fixtures.Zero,
          glossaryCount: Fixtures.Zero,
          hookCount: Fixtures.Zero,
          draft: BuilderDraftState.createEmptyDraft(),
        };
        savedDrafts.set(dup.id, dup);
        return { draft: dup };
      },
      deleteBuilderDraft: async (draftId) => {
        savedDrafts.delete(draftId);
        return { deleted: true, id: draftId };
      },
    };

    const view = new BuilderView({
      container,
      documentRef,
      storage: null,
      api: mockApi,
      confirmModal,
      autoSaveDebounceMs: Fixtures.FastDebounceMs,
      searchDebounceMs: Fixtures.FastDebounceMs,
    });

    try {
      await view.open();
      const titleInputBefore = container.querySelector(Fixtures.Selector.ScenarioTitle);
      titleInputBefore.focus();
      titleInputBefore.value = Fixtures.DraftTitleOne;
      titleInputBefore.dispatchEvent({ type: Fixtures.InputEvent, target: titleInputBefore });

      assert.equal(container.querySelector(Fixtures.Selector.ScenarioTitle), titleInputBefore);
      assert.equal(documentRef.activeElement, titleInputBefore);
      assert.equal(container.querySelector(Fixtures.Selector.DraftTitle).textContent, Fixtures.DraftTitleOne);

      await waitUntil(() => container.querySelector(Fixtures.Selector.AutoSaveStatus)?.textContent === Fixtures.Messages.SavedStatus);
      assert.equal(savedDrafts.has(Fixtures.DraftIdOne), true);

      titleInputBefore.value = Fixtures.DraftTitleEdited;
      titleInputBefore.dispatchEvent({ type: Fixtures.InputEvent, target: titleInputBefore });
      await waitUntil(() => container.querySelector(Fixtures.Selector.AutoSaveStatus)?.textContent === Fixtures.Messages.SaveFailedStatus);
      const retryBtn = container.querySelector(Fixtures.Selector.AutoSaveRetryBtn);
      assert.ok(retryBtn !== null);
      retryBtn.click();
      await waitUntil(() => container.querySelector(Fixtures.Selector.AutoSaveStatus)?.textContent === Fixtures.Messages.SavedStatus);

      container.querySelector(Fixtures.Selector.DraftsToggleBtn).click();
      await waitUntil(() => container.querySelector(Fixtures.Selector.DraftsPanel) !== null);

      const dupBtn = container.querySelector(`${Fixtures.Selector.DraftDuplicatePrefix}${Fixtures.DraftIdOne}`);
      assert.ok(dupBtn !== null);
      dupBtn.click();
      await waitUntil(() => savedDrafts.has(Fixtures.DraftIdDup));

      const delBtn = container.querySelector(`${Fixtures.Selector.DraftDeletePrefix}${Fixtures.DraftIdDup}`);
      assert.ok(delBtn !== null);
      delBtn.click();
      findButtonByText(modalRoot, Fixtures.Dom.DeleteDraftConfirmLabel).click();
      await waitUntil(() => !savedDrafts.has(Fixtures.DraftIdDup));

      const searchInput = container.querySelector(Fixtures.Selector.DraftsSearch);
      searchInput.value = Fixtures.DraftTitleTwo;
      searchInput.dispatchEvent({ type: Fixtures.InputEvent, target: searchInput });
      await waitUntil(() => listCallCount === Fixtures.Two);

      container.querySelector(Fixtures.Selector.NewDraftBtn).click();
      await waitUntil(() => container.querySelector(Fixtures.Selector.ScenarioTitle)?.value === Fixtures.Empty);
      container.querySelector(Fixtures.Selector.SectionOpeningBtn).click();
      container.querySelector(Fixtures.Selector.CreateCampaignBtn).click();
      assert.equal(container.querySelector(Fixtures.Selector.ScenarioTitle).getAttribute(Fixtures.AriaInvalid), Fixtures.TrueStr);

      await view.flushAndClose();
      container.replaceChildren();
      lateListGate.resolve();
      await new Promise((resolve) => setTimeout(resolve, Fixtures.FastDebounceMs));
      assert.equal(container.children.length, Fixtures.Zero);
    } finally {
      view.destroy();
    }
  });

  it('Sections 1-3 enforce secretPremise/proseSample isolation, filter image-only models, load/add cross-role Library cards with conditional <img> & slug dedupe, save to Library, and abort AI on close', async () => {
    const { documentRef, createShellRoot } = createFakeDom();
    const root = createShellRoot();
    const container = root.querySelector(Fixtures.Selector.BuilderView);
    const modalRoot = root.querySelector(Fixtures.Selector.ModalRoot);
    const confirmModal = new ConfirmModal({ modalRoot, documentRef });

    const listCharCalls = [];
    const createdTemplates = [];
    const genScenarioCalls = [];
    const genPlayerCalls = [];
    const genCharCalls = [];
    const regenFieldCalls = [];
    const abortGate = createDeferred();
    let castGenAborted = false;

    const fullTemplates = new Map([
      [
        Fixtures.PlayerTemplateId,
        {
          id: Fixtures.PlayerTemplateId,
          role: Fixtures.RolePlayer,
          label: Fixtures.PlayerTemplateLabel,
          name: Fixtures.PlayerTemplateName,
          slug: Fixtures.PlayerTemplateSlug,
          aliases: [Fixtures.PlayerTemplateInitials],
          tier: BuilderDraftState.Tier.Main,
          avatarToken: Fixtures.PlayerTemplateToken,
          avatarInitials: Fixtures.PlayerTemplateInitials,
          hasAvatar: true,
          avatarUpdatedAt: Fixtures.PlayerTemplateUpdatedAt,
          card: { age: Fixtures.PlayerTemplateAge, hair: Fixtures.PlayerTemplateHair },
          lorebookEntries: [{ kind: Fixtures.LoreStatusKind, about: null, text: Fixtures.LoreStatusText }],
        },
      ],
      [
        Fixtures.CastTemplateIdWithAvatar,
        {
          id: Fixtures.CastTemplateIdWithAvatar,
          role: Fixtures.RoleCast,
          label: Fixtures.CastTemplateLabelWithAvatar,
          name: Fixtures.CastTemplateNameWithAvatar,
          slug: Fixtures.CastTemplateSlugWithAvatar,
          aliases: [],
          tier: BuilderDraftState.Tier.Main,
          avatarToken: Fixtures.CastTemplateToken,
          avatarInitials: Fixtures.CastTemplateInitials,
          hasAvatar: true,
          avatarUpdatedAt: Fixtures.CastTemplateUpdatedAt,
          card: { face: Fixtures.AiRegenFace },
          lorebookEntries: [{ kind: Fixtures.LoreStatusKind, about: null, text: Fixtures.LoreStatusText }],
        },
      ],
      [
        Fixtures.CastTemplateIdNoAvatar,
        {
          id: Fixtures.CastTemplateIdNoAvatar,
          role: Fixtures.RoleCast,
          label: Fixtures.CastTemplateLabelNoAvatar,
          name: Fixtures.CastTemplateNameNoAvatar,
          slug: Fixtures.CastTemplateSlugNoAvatar,
          aliases: [],
          tier: BuilderDraftState.Tier.Recurring,
          avatarToken: Fixtures.PlayerTemplateToken,
          avatarInitials: Fixtures.Empty,
          hasAvatar: false,
          avatarUpdatedAt: null,
          card: {},
          lorebookEntries: [],
        },
      ],
    ]);

    const mockCatalog = {
      openrouter: [
        { id: Fixtures.ModelDirector, name: Fixtures.ModelDirector, isImageOnly: false },
        { id: Fixtures.ModelComposer, name: Fixtures.ModelComposer, isImageOnly: false },
        { id: Fixtures.ModelImageOnly, name: Fixtures.ModelImageOnly, isImageOnly: true },
      ],
    };

    const mockApi = {
      listBuilderDrafts: async () => ({ items: [], total: Fixtures.Zero, nextCursor: null }),
      createBuilderDraft: async (payload) => ({ draft: { id: Fixtures.DraftIdOne, ...payload } }),
      updateBuilderDraft: async (id, payload) => ({ draft: { id, ...payload } }),
      characterTemplateAvatarUrl: (templateId, updatedAt) => `${Fixtures.AvatarUrlPrefix}${templateId}${Fixtures.AvatarUrlSuffix}${updatedAt}`,
      listCharacterTemplates: async ({ role = null, after = null } = {}) => {
        listCharCalls.push({ role, after });
        if (after === Fixtures.CursorNext) {
          return { items: [fullTemplates.get(Fixtures.CastTemplateIdNoAvatar)], total: Fixtures.Two, nextCursor: null };
        }
        if (role === Fixtures.RolePlayer) {
          return { items: [fullTemplates.get(Fixtures.PlayerTemplateId)], total: Fixtures.Two, nextCursor: Fixtures.CursorNext };
        }
        if (role === Fixtures.RoleCast) {
          return {
            items: [
              fullTemplates.get(Fixtures.CastTemplateIdWithAvatar),
              fullTemplates.get(Fixtures.CastTemplateIdNoAvatar),
            ],
            total: Fixtures.Two,
            nextCursor: null,
          };
        }
        return { items: [...fullTemplates.values()], total: fullTemplates.size, nextCursor: null };
      },
      getCharacterTemplate: async (id) => ({ characterTemplate: fullTemplates.get(id) }),
      createCharacterTemplate: async (payload) => {
        createdTemplates.push(payload);
        return { characterTemplate: { id: Fixtures.DraftIdDup, ...payload } };
      },
      generateScenario: async (payload) => {
        genScenarioCalls.push(payload);
        return {
          title: Fixtures.DraftTitleOne,
          premise: Fixtures.CampaignPremise,
          secretPremise: Fixtures.SecretPremise,
          styleNotes: Fixtures.StyleNotes,
          hooks: [Fixtures.HookOne, Fixtures.HookTwo],
        };
      },
      generatePlayer: async (payload) => {
        genPlayerCalls.push(payload);
        return {
          name: Fixtures.AiPlayerName,
          slug: Fixtures.AiPlayerSlug,
          aliases: [],
          card: { hair: Fixtures.PlayerTemplateHair },
        };
      },
      generateCharacter: async (payload, { signal } = {}) => {
        genCharCalls.push(payload);
        if (genCharCalls.length === Fixtures.Two) {
          signal?.addEventListener(Fixtures.AbortEvent, () => {
            castGenAborted = true;
            const abortErr = new Error(Fixtures.AbortMessage);
            abortErr.name = Fixtures.AbortErrorName;
            abortGate.reject(abortErr);
          });
          await abortGate.promise;
        }
        return {
          name: Fixtures.AiCastName,
          slug: Fixtures.AiCastSlug,
          aliases: [],
          tier: BuilderDraftState.Tier.Main,
          card: { face: Fixtures.AiRegenFace },
          lorebookEntries: [],
        };
      },
      regenerateCharacterField: async (payload) => {
        regenFieldCalls.push(payload);
        return {
          value: payload.fieldName === Fixtures.FieldHair ? Fixtures.AiRegenHair : Fixtures.AiRegenFace,
        };
      },
    };

    const editorContainer = root.querySelector(Fixtures.Selector.CharacterEditorView);
    let view = null;
    const charEditor = new CharacterEditorView({
      container: editorContainer,
      documentRef,
      api: mockApi,
      confirmModal,
      onSaved: (savedDraft, meta) => {
        view.applyEditedCharacter(meta.draftTarget, savedDraft);
      },
      onCancel: () => {},
    });

    view = new BuilderView({
      container,
      documentRef,
      storage: null,
      api: mockApi,
      confirmModal,
      getCatalog: () => mockCatalog,
      onEditCharacter: (editorPayload) => {
        charEditor.open({
          sourceMode: CharacterEditorView.Mode.Builder,
          ...editorPayload,
        });
      },
      autoSaveDebounceMs: Fixtures.TimeoutMs,
      searchDebounceMs: Fixtures.FastDebounceMs,
    });

    try {
      await view.open();

      const datalistValues = container
        .querySelector(Fixtures.Selector.ModelOptions)
        .querySelectorAll(Fixtures.Selector.OptionTag)
        .map((opt) => opt.value);
      assert.equal(datalistValues.includes(Fixtures.ModelDirector), true);
      assert.equal(datalistValues.includes(Fixtures.ModelImageOnly), false);

      const directorSlotValues = container
        .querySelector(Fixtures.Selector.ModelSlotDirector)
        .querySelectorAll(Fixtures.Selector.OptionTag)
        .map((opt) => opt.value);
      assert.equal(directorSlotValues.includes(Fixtures.ModelDirector), true);
      assert.equal(directorSlotValues.includes(Fixtures.ModelImageOnly), false);

      const ceilingSelect = container.querySelector(Fixtures.Selector.ContentCeiling);
      const refusalSelect = container.querySelector(Fixtures.Selector.RefusalPolicy);
      assert.equal(ceilingSelect.value, BuilderDraftState.ContentCeiling.Sensual);
      assert.equal(refusalSelect.value, BuilderDraftState.RefusalPolicy.NonExplicitThenFallback);
      ceilingSelect.value = BuilderDraftState.ContentCeiling.Explicit;
      ceilingSelect.dispatchEvent({ type: Fixtures.ChangeEvent, target: ceilingSelect });
      refusalSelect.value = BuilderDraftState.RefusalPolicy.FallbackOnly;
      refusalSelect.dispatchEvent({ type: Fixtures.ChangeEvent, target: refusalSelect });

      const proseInput = container.querySelector(Fixtures.Selector.ScenarioProseSample);
      proseInput.value = Fixtures.ProseSampleText;
      proseInput.dispatchEvent({ type: Fixtures.InputEvent, target: proseInput });
      assert.ok(container.querySelector(Fixtures.Selector.ProseCounter).textContent.startsWith(String(Fixtures.ProseSampleText.length)));

      const plotIdea = container.querySelector(Fixtures.Selector.PlotIdea);
      plotIdea.value = Fixtures.PlotIdea;
      plotIdea.dispatchEvent({ type: Fixtures.InputEvent, target: plotIdea });
      const hooksCount = container.querySelector(Fixtures.Selector.HooksCount);
      hooksCount.value = Fixtures.HooksCountText;
      hooksCount.dispatchEvent({ type: Fixtures.InputEvent, target: hooksCount });
      const overrideInput = container.querySelector(Fixtures.Selector.ModelOverride);
      overrideInput.value = Fixtures.ModelOverride;
      overrideInput.dispatchEvent({ type: Fixtures.InputEvent, target: overrideInput });

      container.querySelector(Fixtures.Selector.GenerateScenarioBtn).click();
      await waitUntil(() => container.querySelector(Fixtures.Selector.ScenarioTitle).value === Fixtures.DraftTitleOne);
      assert.equal(genScenarioCalls[Fixtures.Zero].modelOverride, Fixtures.ModelOverride);
      assert.equal(genScenarioCalls[Fixtures.Zero].contentCeiling, BuilderDraftState.ContentCeiling.Explicit);
      assert.equal(container.querySelector(Fixtures.Selector.ScenarioSecretPremise).value, Fixtures.SecretPremise);
      assert.equal(container.querySelector(Fixtures.Selector.HookInputZero).value, Fixtures.HookOne);

      container.querySelector(Fixtures.Selector.SectionPlayerBtn).click();
      container.querySelector(Fixtures.Selector.PlayerLibraryToggle).click();
      await waitUntil(() => listCharCalls.length === Fixtures.One);
      assert.equal(listCharCalls[Fixtures.Zero].role, Fixtures.RolePlayer);

      const loadMorePlayerBtn = container.querySelector(Fixtures.Selector.PlayerLibraryLoadMore);
      assert.ok(loadMorePlayerBtn !== null);
      loadMorePlayerBtn.click();
      await waitUntil(() => listCharCalls.length === Fixtures.Two);
      assert.equal(listCharCalls[Fixtures.One].after, Fixtures.CursorNext);

      const crossRolePlayer = container.querySelector(Fixtures.Selector.PlayerLibraryCrossRole);
      crossRolePlayer.checked = true;
      crossRolePlayer.dispatchEvent({ type: Fixtures.ChangeEvent, target: crossRolePlayer });
      await waitUntil(() => listCharCalls.length === Fixtures.Three);
      assert.equal(listCharCalls[Fixtures.Two].role, null);

      container.querySelector(`${Fixtures.Selector.PickPlayerPrefix}${Fixtures.PlayerTemplateId}`).click();
      await waitUntil(
        () => container.querySelector(Fixtures.Selector.PlayerCard)?.textContent.includes(Fixtures.PlayerTemplateName),
      );
      assert.equal(container.querySelector(Fixtures.Selector.PlayerCard).querySelectorAll(Fixtures.Selector.ImgTag).length, Fixtures.One);

      container.querySelector(Fixtures.Selector.PlayerEditBtn).click();
      editorContainer.querySelector(Fixtures.Selector.EditorSectionAppearance).click();
      editorContainer.querySelector(Fixtures.Selector.EditorRegenHair).click();
      await waitUntil(() => regenFieldCalls.length === Fixtures.One);
      assert.equal(regenFieldCalls[Fixtures.Zero].scenario.secretPremise, Fixtures.SecretPremise);
      assert.equal(Object.hasOwn(regenFieldCalls[Fixtures.Zero].scenario, Fixtures.FieldProseSample), false);
      assert.equal(regenFieldCalls[Fixtures.Zero].modelOverride, Fixtures.ModelOverride);

      editorContainer.querySelector(Fixtures.Selector.EditorSectionBasics).click();
      editorContainer.querySelector(Fixtures.Selector.EditorSaveLibToggle).click();
      const savePlayerLabel = editorContainer.querySelector(Fixtures.Selector.EditorSaveLibLabel);
      savePlayerLabel.value = Fixtures.PlayerLibrarySaveLabel;
      savePlayerLabel.dispatchEvent({ type: Fixtures.InputEvent, target: savePlayerLabel });
      const playerSaveLibForm = editorContainer.querySelector(Fixtures.Selector.EditorSaveLibForm);
      playerSaveLibForm.dispatchEvent({ type: Fixtures.SubmitEvent, target: playerSaveLibForm, preventDefault: () => {} });
      await waitUntil(() => createdTemplates.length === Fixtures.One);
      assert.equal(createdTemplates[Fixtures.Zero].role, Fixtures.RolePlayer);
      assert.equal(createdTemplates[Fixtures.Zero].slug, Fixtures.PlayerTemplateSlug);
      assert.deepEqual(createdTemplates[Fixtures.Zero].knowledgeDomains, []);
      assert.equal(Object.hasOwn(createdTemplates[Fixtures.Zero], Fixtures.FieldLorebookEntries), false);
      charEditor.close();

      container.querySelector(Fixtures.Selector.PlayerAiToggle).click();
      container.querySelector(Fixtures.Selector.GeneratePlayerBtn).click();
      await waitUntil(() => genPlayerCalls.length === Fixtures.One);
      assert.equal(genPlayerCalls[Fixtures.Zero].scenario.secretPremise, Fixtures.SecretPremise);
      assert.equal(Object.hasOwn(genPlayerCalls[Fixtures.Zero].scenario, Fixtures.FieldProseSample), false);
      assert.equal(container.querySelector(Fixtures.Selector.PlayerCard).querySelectorAll(Fixtures.Selector.ImgTag).length, Fixtures.Zero);

      container.querySelector(Fixtures.Selector.SectionCastBtn).click();
      container.querySelector(Fixtures.Selector.CastLibraryToggle).click();
      await waitUntil(() => listCharCalls.length === Fixtures.Four);
      assert.equal(listCharCalls[Fixtures.Three].role, Fixtures.RoleCast);

      container.querySelector(`${Fixtures.Selector.PickCastPrefix}${Fixtures.CastTemplateIdWithAvatar}`).click();
      await waitUntil(() => container.querySelector(Fixtures.Selector.CastCardZero) !== null);
      assert.equal(container.querySelector(Fixtures.Selector.CastCardZero).querySelectorAll(Fixtures.Selector.ImgTag).length, Fixtures.One);

      container.querySelector(`${Fixtures.Selector.PickCastPrefix}${Fixtures.CastTemplateIdWithAvatar}`).click();
      await waitUntil(() => container.querySelector(Fixtures.Selector.CastCardOne) !== null);
      assert.ok(container.querySelector(Fixtures.Selector.CastCardOne).textContent.includes(Fixtures.CastTemplateDedupeSlug));

      container.querySelector(`${Fixtures.Selector.PickCastPrefix}${Fixtures.CastTemplateIdNoAvatar}`).click();
      await waitUntil(() => container.querySelector(Fixtures.Selector.CastCardTwo) !== null);
      assert.equal(container.querySelector(Fixtures.Selector.CastCardTwo).querySelectorAll(Fixtures.Selector.ImgTag).length, Fixtures.Zero);

      container.querySelector(Fixtures.Selector.CastRemoveOne).click();

      const crossRoleCast = container.querySelector(Fixtures.Selector.CastLibraryCrossRole);
      crossRoleCast.checked = true;
      crossRoleCast.dispatchEvent({ type: Fixtures.ChangeEvent, target: crossRoleCast });
      await waitUntil(() => listCharCalls.length === Fixtures.Five);
      assert.equal(listCharCalls[Fixtures.Four].role, null);

      container.querySelector(Fixtures.Selector.CastLibraryToggle).click();

      container.querySelector(Fixtures.Selector.CastEditZero).click();
      editorContainer.querySelector(Fixtures.Selector.EditorSectionLorebook).click();
      editorContainer.querySelector(Fixtures.Selector.EditorAddLoreBtn).click();
      const loreKind = editorContainer.querySelector(Fixtures.Selector.EditorLoreKindOne);
      loreKind.value = Fixtures.LoreRelKind;
      loreKind.dispatchEvent({ type: Fixtures.ChangeEvent, target: loreKind });
      const loreAbout = editorContainer.querySelector(Fixtures.Selector.EditorLoreAboutOne);
      loreAbout.value = Fixtures.LoreRelAbout;
      loreAbout.dispatchEvent({ type: Fixtures.InputEvent, target: loreAbout });
      const loreText = editorContainer.querySelector(Fixtures.Selector.EditorLoreTextOne);
      loreText.value = Fixtures.LoreRelText;
      loreText.dispatchEvent({ type: Fixtures.InputEvent, target: loreText });

      editorContainer.querySelector(Fixtures.Selector.EditorSectionBasics).click();
      const presentCheck = editorContainer.querySelector(Fixtures.Selector.EditorPresentCheckbox);
      presentCheck.checked = false;
      presentCheck.dispatchEvent({ type: Fixtures.ChangeEvent, target: presentCheck });

      editorContainer.querySelector(Fixtures.Selector.EditorSectionAppearance).click();
      editorContainer.querySelector(Fixtures.Selector.EditorRegenFace).click();
      await waitUntil(() => regenFieldCalls.length === Fixtures.Two);
      assert.equal(Object.hasOwn(regenFieldCalls[Fixtures.One].scenario, Fixtures.FieldSecretPremise), false);
      assert.equal(Object.hasOwn(regenFieldCalls[Fixtures.One].scenario, Fixtures.FieldProseSample), false);

      editorContainer.querySelector(Fixtures.Selector.EditorSectionBasics).click();
      editorContainer.querySelector(Fixtures.Selector.EditorSaveLibToggle).click();
      const saveCastLabel = editorContainer.querySelector(Fixtures.Selector.EditorSaveLibLabel);
      saveCastLabel.value = Fixtures.CastLibrarySaveLabel;
      saveCastLabel.dispatchEvent({ type: Fixtures.InputEvent, target: saveCastLabel });
      const castSaveLibForm = editorContainer.querySelector(Fixtures.Selector.EditorSaveLibForm);
      castSaveLibForm.dispatchEvent({ type: Fixtures.SubmitEvent, target: castSaveLibForm, preventDefault: () => {} });
      await waitUntil(() => createdTemplates.length === Fixtures.Two);
      assert.equal(createdTemplates[Fixtures.One].role, Fixtures.RoleCast);
      assert.equal(createdTemplates[Fixtures.One].slug, Fixtures.CastTemplateSlugWithAvatar);
      assert.equal(createdTemplates[Fixtures.One].lorebookEntries.length, Fixtures.Two);

      editorContainer.querySelector(Fixtures.Selector.EditorSaveBtn).click();
      await waitUntil(() => !charEditor.isOpen());
      assert.ok(container.querySelector(Fixtures.Selector.CastCardZero).textContent.includes(BuilderCharactersSection.Settings.Text.OffstageTag));

      container.querySelector(Fixtures.Selector.CastAiToggle).click();
      container.querySelector(Fixtures.Selector.GenerateCastBtn).click();
      await waitUntil(() => genCharCalls.length === Fixtures.One);
      assert.equal(Object.hasOwn(genCharCalls[Fixtures.Zero].scenario, Fixtures.FieldSecretPremise), false);
      assert.equal(Object.hasOwn(genCharCalls[Fixtures.Zero].scenario, Fixtures.FieldProseSample), false);

      container.querySelector(Fixtures.Selector.GenerateCastBtn).click();
      await waitUntil(() => genCharCalls.length === Fixtures.Two);
      await view.flushAndClose();
      assert.equal(castGenAborted, true);
    } finally {
      charEditor.destroy();
      view.destroy();
    }
  });

  it('aborts auto-save on launch, guards open() against wiping typed edits, preserves edits on failed flush before New/Resume, and drops late saves on active draft delete', async () => {
    const { documentRef, createShellRoot } = createFakeDom();
    const root = createShellRoot();
    const container = root.querySelector(Fixtures.Selector.BuilderView);
    const modalRoot = root.querySelector(Fixtures.Selector.ModalRoot);
    const confirmModal = new ConfirmModal({ modalRoot, documentRef });

    const listGate = createDeferred();
    let getDraftCalledDuringOpen = false;
    const raceOpenView = new BuilderView({
      container,
      documentRef,
      storage: null,
      api: {
        listBuilderDrafts: async () => {
          await listGate.promise;
          return {
            items: [
              {
                id: Fixtures.DraftIdOne,
                title: Fixtures.DraftTitleOne,
                campaignType: Fixtures.CampaignTypeEnsemble,
                activeSection: BuilderDraftState.Section.Scenario,
              },
            ],
            total: Fixtures.One,
            nextCursor: null,
          };
        },
        getBuilderDraft: async () => {
          getDraftCalledDuringOpen = true;
          return { draft: { id: Fixtures.DraftIdOne, title: Fixtures.DraftTitleOne, draft: BuilderDraftState.createEmptyDraft() } };
        },
        createBuilderDraft: async (payload) => ({ draft: { id: Fixtures.DraftIdTwo, ...payload } }),
      },
      confirmModal,
      autoSaveDebounceMs: Fixtures.TimeoutMs,
    });

    try {
      const openPromise = raceOpenView.open();
      const titleInput = container.querySelector(Fixtures.Selector.ScenarioTitle);
      titleInput.value = Fixtures.FreshUserTitle;
      titleInput.dispatchEvent({ type: Fixtures.InputEvent, target: titleInput });
      listGate.resolve();
      await openPromise;
      assert.equal(getDraftCalledDuringOpen, false);
      assert.equal(container.querySelector(Fixtures.Selector.ScenarioTitle).value, Fixtures.FreshUserTitle);
    } finally {
      raceOpenView.destroy();
    }

    let saveAbortedOnLaunch = false;
    const launchSaveGate = createDeferred();
    let launchCalls = Fixtures.Zero;
    let savedAfterLaunch = false;
    const launchView = new BuilderView({
      container,
      documentRef,
      storage: null,
      api: {
        listBuilderDrafts: async () => ({
          items: [
            {
              id: Fixtures.DraftIdOne,
              title: Fixtures.DraftTitleOne,
              campaignType: Fixtures.CampaignTypeEnsemble,
              activeSection: BuilderDraftState.Section.Scenario,
            },
          ],
          total: Fixtures.One,
          nextCursor: null,
        }),
        getBuilderDraft: async () => {
          const loaded = BuilderDraftState.createEmptyDraft();
          loaded.scenario.title = Fixtures.DraftTitleOne;
          return {
            draft: {
              id: Fixtures.DraftIdOne,
              title: Fixtures.DraftTitleOne,
              campaignType: Fixtures.CampaignTypeEnsemble,
              activeSection: BuilderDraftState.Section.Scenario,
              draft: loaded,
            },
          };
        },
        updateBuilderDraft: async (id, payload, { signal } = {}) => {
          if (launchCalls > Fixtures.Zero) {
            savedAfterLaunch = true;
          }
          signal?.addEventListener(Fixtures.AbortEvent, () => {
            saveAbortedOnLaunch = true;
            const abortErr = new Error(Fixtures.AbortMessage);
            abortErr.name = Fixtures.AbortErrorName;
            launchSaveGate.reject(abortErr);
          });
          await launchSaveGate.promise;
          return { draft: { id, ...payload } };
        },
        createCampaignFromWizard: async () => {
          launchCalls += Fixtures.One;
          return { campaign: { id: Fixtures.CampaignId, title: Fixtures.DraftTitleEdited } };
        },
      },
      confirmModal,
      autoSaveDebounceMs: Fixtures.FastDebounceMs,
    });

    try {
      await launchView.open();
      const titleInput = container.querySelector(Fixtures.Selector.ScenarioTitle);
      titleInput.value = Fixtures.DraftTitleEdited;
      titleInput.dispatchEvent({ type: Fixtures.InputEvent, target: titleInput });
      await waitUntil(() => container.querySelector(Fixtures.Selector.AutoSaveStatus)?.textContent === Fixtures.Messages.SavingStatus);

      container.querySelector(Fixtures.Selector.SectionOpeningBtn).click();
      container.querySelector(Fixtures.Selector.CreateCampaignBtn).click();
      await waitUntil(() => launchCalls === Fixtures.One);
      assert.equal(saveAbortedOnLaunch, true);
      assert.equal(savedAfterLaunch, false);
    } finally {
      launchView.destroy();
    }

    let failFlush = true;
    let resumeFetched = false;
    const lateDeleteSaveGate = createDeferred();
    let deleteSaveAborted = false;
    let updateCount = Fixtures.Zero;
    const guardView = new BuilderView({
      container,
      documentRef,
      storage: null,
      api: {
        listBuilderDrafts: async () => ({
          items: [
            {
              id: Fixtures.DraftIdOne,
              title: Fixtures.DraftTitleOne,
              campaignType: Fixtures.CampaignTypeEnsemble,
              activeSection: BuilderDraftState.Section.Scenario,
            },
            {
              id: Fixtures.DraftIdTwo,
              title: Fixtures.DraftTitleTwo,
              campaignType: Fixtures.CampaignTypeSolo,
              activeSection: BuilderDraftState.Section.Scenario,
            },
          ],
          total: Fixtures.Two,
          nextCursor: null,
        }),
        getBuilderDraft: async (id) => {
          if (id === Fixtures.DraftIdTwo) {
            resumeFetched = true;
          }
          const loaded = BuilderDraftState.createEmptyDraft();
          loaded.scenario.title = id === Fixtures.DraftIdOne ? Fixtures.DraftTitleOne : Fixtures.DraftTitleTwo;
          return {
            draft: {
              id,
              title: loaded.scenario.title,
              campaignType: Fixtures.CampaignTypeEnsemble,
              activeSection: BuilderDraftState.Section.Scenario,
              draft: loaded,
            },
          };
        },
        updateBuilderDraft: async (id, payload, { signal } = {}) => {
          updateCount += Fixtures.One;
          if (failFlush) {
            throw new Error(Fixtures.SaveErrorMessage);
          }
          signal?.addEventListener(Fixtures.AbortEvent, () => {
            deleteSaveAborted = true;
          });
          await lateDeleteSaveGate.promise;
          return { draft: { id, ...payload } };
        },
        deleteBuilderDraft: async (id) => ({ deleted: true, id }),
      },
      confirmModal,
      autoSaveDebounceMs: Fixtures.FastDebounceMs,
      searchDebounceMs: Fixtures.FastDebounceMs,
    });

    try {
      await guardView.open();
      const titleInput = container.querySelector(Fixtures.Selector.ScenarioTitle);
      titleInput.value = Fixtures.DraftTitleEdited;
      titleInput.dispatchEvent({ type: Fixtures.InputEvent, target: titleInput });

      container.querySelector(Fixtures.Selector.NewDraftBtn).click();
      await waitUntil(() => container.querySelector(Fixtures.Selector.AutoSaveStatus)?.textContent === Fixtures.Messages.SaveFailedStatus);
      assert.equal(container.querySelector(Fixtures.Selector.ScenarioTitle).value, Fixtures.DraftTitleEdited);
      assert.ok(container.querySelector(Fixtures.Selector.AlertHost).textContent.includes(Fixtures.SaveErrorMessage));

      container.querySelector(Fixtures.Selector.DraftsToggleBtn).click();
      const searchInput = container.querySelector(Fixtures.Selector.DraftsSearch);
      searchInput.focus();
      searchInput.value = Fixtures.DraftTitleTwo;
      searchInput.dispatchEvent({ type: Fixtures.InputEvent, target: searchInput });
      await new Promise((resolve) => setTimeout(resolve, Fixtures.FastDebounceMs * Fixtures.Three));
      assert.equal(documentRef.activeElement?.id, container.querySelector(Fixtures.Selector.DraftsSearch)?.id);

      container.querySelector(`${Fixtures.Selector.DraftResumePrefix}${Fixtures.DraftIdTwo}`).click();
      await new Promise((resolve) => setTimeout(resolve, Fixtures.FastDebounceMs * Fixtures.Two));
      assert.equal(resumeFetched, false);
      assert.equal(container.querySelector(Fixtures.Selector.ScenarioTitle).value, Fixtures.DraftTitleEdited);

      failFlush = false;
      const callsBeforeDeleteRace = updateCount;
      titleInput.value = Fixtures.FreshUserTitle;
      titleInput.dispatchEvent({ type: Fixtures.InputEvent, target: titleInput });
      await waitUntil(() => updateCount > callsBeforeDeleteRace);

      container.querySelector(`${Fixtures.Selector.DraftDeletePrefix}${Fixtures.DraftIdOne}`).click();
      findButtonByText(modalRoot, Fixtures.Dom.DeleteDraftConfirmLabel).click();
      await waitUntil(() => container.querySelector(Fixtures.Selector.ScenarioTitle)?.value === Fixtures.Empty);
      assert.equal(deleteSaveAborted, true);

      lateDeleteSaveGate.resolve();
      await new Promise((resolve) => setTimeout(resolve, Fixtures.FastDebounceMs * Fixtures.Two));
      assert.equal(container.querySelector(`${Fixtures.Selector.DraftDeletePrefix}${Fixtures.DraftIdOne}`), null);
    } finally {
      guardView.destroy();
    }
  });

  it('validates empty fact text, skips stale scribeInterval for Solo, auto-expands cadence on error, clears aria-invalid on edit, and fixes Cast re-indexing, live slug title, and Appearance collapse', async () => {
    const factDraft = BuilderDraftState.createEmptyDraft();
    factDraft.scenario.title = Fixtures.DraftTitleOne;
    factDraft.opening.facts.push({ key: Fixtures.FactKeyWeather, text: Fixtures.Empty });
    const factValidation = BuilderDraftState.validateFullDraft(factDraft);
    assert.equal(factValidation.valid, false);
    assert.ok(
      factValidation.errors.some(
        (err) => err.fieldId === `${BuilderDraftState.FieldIds.OpeningFactTextPrefix}${Fixtures.Zero}`,
      ),
    );

    const soloDraft = BuilderDraftState.createEmptyDraft({ campaignType: Fixtures.CampaignTypeSolo });
    soloDraft.scenario.title = Fixtures.DraftTitleOne;
    soloDraft.cadence.scribeInterval = Fixtures.InvalidCadenceText;
    assert.equal(BuilderDraftState.validateFullDraft(soloDraft).valid, true);

    const { documentRef, createShellRoot } = createFakeDom();
    const root = createShellRoot();
    const container = root.querySelector(Fixtures.Selector.BuilderView);
    const modalRoot = root.querySelector(Fixtures.Selector.ModalRoot);
    const confirmModal = new ConfirmModal({ modalRoot, documentRef });

    const editorContainer = root.querySelector(Fixtures.Selector.CharacterEditorView);
    let view = null;
    const charEditor = new CharacterEditorView({
      container: editorContainer,
      documentRef,
      api: {
        listBuilderDrafts: async () => ({ items: [], total: Fixtures.Zero, nextCursor: null }),
      },
      confirmModal,
      onSaved: (savedDraft, meta) => {
        view.applyEditedCharacter(meta.draftTarget, savedDraft);
      },
      onCancel: () => {},
    });

    view = new BuilderView({
      container,
      documentRef,
      storage: null,
      api: {
        listBuilderDrafts: async () => ({ items: [], total: Fixtures.Zero, nextCursor: null }),
        createBuilderDraft: async (payload) => ({ draft: { id: Fixtures.DraftIdOne, ...payload } }),
        updateBuilderDraft: async (id, payload) => ({ draft: { id, ...payload } }),
      },
      confirmModal,
      onEditCharacter: (editorPayload) => {
        charEditor.open({
          sourceMode: CharacterEditorView.Mode.Builder,
          ...editorPayload,
        });
      },
      autoSaveDebounceMs: Fixtures.TimeoutMs,
    });

    try {
      await view.open();
      const titleInput = container.querySelector(Fixtures.Selector.ScenarioTitle);
      titleInput.value = Fixtures.DraftTitleOne;
      titleInput.dispatchEvent({ type: Fixtures.InputEvent, target: titleInput });

      const timeRollInput = container.querySelector(Fixtures.Selector.CadenceTimeRollOdds);
      timeRollInput.value = Fixtures.InvalidCadenceText;
      timeRollInput.dispatchEvent({ type: Fixtures.InputEvent, target: timeRollInput });

      const cadenceSectionBefore = container.querySelector(Fixtures.Selector.ModelsCadenceSection);
      assert.equal(cadenceSectionBefore.open, false);

      container.querySelector(Fixtures.Selector.SectionOpeningBtn).click();
      container.querySelector(Fixtures.Selector.CreateCampaignBtn).click();

      const cadenceSectionAfter = container.querySelector(Fixtures.Selector.ModelsCadenceSection);
      assert.equal(cadenceSectionAfter.open, true);
      const focusedTimeRoll = container.querySelector(Fixtures.Selector.CadenceTimeRollOdds);
      assert.equal(focusedTimeRoll.getAttribute(Fixtures.AriaInvalid), Fixtures.TrueStr);
      assert.equal(documentRef.activeElement, focusedTimeRoll);

      focusedTimeRoll.value = String(Fixtures.Six);
      focusedTimeRoll.dispatchEvent({ type: Fixtures.InputEvent, target: focusedTimeRoll });
      assert.equal(focusedTimeRoll.getAttribute(Fixtures.AriaInvalid), null);

      const typeSelect = container.querySelector(Fixtures.Selector.CampaignTypeSelect);
      const scribeInput = container.querySelector(Fixtures.Selector.CadenceScribeInterval);
      scribeInput.value = Fixtures.InvalidCadenceText;
      scribeInput.dispatchEvent({ type: Fixtures.InputEvent, target: scribeInput });
      typeSelect.value = Fixtures.CampaignTypeSolo;
      typeSelect.dispatchEvent({ type: Fixtures.ChangeEvent, target: typeSelect });
      assert.equal(container.querySelector(Fixtures.Selector.CadenceTimeRollOdds).getAttribute(Fixtures.AriaInvalid), null);

      container.querySelector(Fixtures.Selector.SectionCastBtn).click();
      container.querySelector(Fixtures.Selector.CastAddBlankBtn).click();
      assert.equal(charEditor.isOpen(), true);
      editorContainer.querySelector(Fixtures.Selector.EditorCancelBtn).click();
      assert.equal(container.querySelector(Fixtures.Selector.CastCardZero), null);

      container.querySelector(Fixtures.Selector.CastAddBlankBtn).click();
      const nameInputZero = editorContainer.querySelector(Fixtures.Selector.EditorNameInput);
      nameInputZero.value = Fixtures.CastCustomName;
      nameInputZero.dispatchEvent({ type: Fixtures.InputEvent, target: nameInputZero });
      assert.equal(editorContainer.querySelector(Fixtures.Selector.EditorSlugInput).value, Fixtures.CastCustomSlug);
      editorContainer.querySelector(Fixtures.Selector.EditorSaveBtn).click();
      await waitUntil(() => !charEditor.isOpen());

      const cardZeroTitle = container.querySelector(Fixtures.Selector.CastCardZero).querySelector(Fixtures.Selector.ItemTitleClass);
      assert.ok(cardZeroTitle.textContent.includes(Fixtures.CastCustomSlug));

      container.querySelector(Fixtures.Selector.CastEditZero).click();
      const slugInputZero = editorContainer.querySelector(Fixtures.Selector.EditorSlugInput);
      slugInputZero.value = Fixtures.CastManualSlug;
      slugInputZero.dispatchEvent({ type: Fixtures.InputEvent, target: slugInputZero });
      editorContainer.querySelector(Fixtures.Selector.EditorSaveBtn).click();
      await waitUntil(() => !charEditor.isOpen());
      assert.ok(
        container.querySelector(Fixtures.Selector.CastCardZero).querySelector(Fixtures.Selector.ItemTitleClass).textContent.includes(Fixtures.CastManualSlug),
      );

      container.querySelector(Fixtures.Selector.CastAddBlankBtn).click();
      const nameInputOne = editorContainer.querySelector(Fixtures.Selector.EditorNameInput);
      nameInputOne.value = Fixtures.AiCastName;
      nameInputOne.dispatchEvent({ type: Fixtures.InputEvent, target: nameInputOne });
      editorContainer.querySelector(Fixtures.Selector.EditorSaveBtn).click();
      await waitUntil(() => !charEditor.isOpen());
      assert.ok(container.querySelector(Fixtures.Selector.CastCardOne) !== null);

      container.querySelector(Fixtures.Selector.CastRemoveZero).click();
      assert.equal(container.querySelector(Fixtures.Selector.CastCardOne), null);
      assert.ok(
        container.querySelector(Fixtures.Selector.CastCardZero).textContent.includes(Fixtures.AiCastName),
      );

      view.applyEditedCharacter(
        { kind: Fixtures.RoleCast, index: Fixtures.Zero, isNew: false },
        BuilderDraftState.createEmptyCharacter({ isPlayer: false }),
      );
      assert.ok(container.querySelector(Fixtures.Selector.SummaryErrorPill) !== null);
      container.querySelector(Fixtures.Selector.SectionOpeningBtn).click();
      container.querySelector(Fixtures.Selector.CreateCampaignBtn).click();
      const castEditTarget = container.querySelector(Fixtures.Selector.CastEditZero);
      assert.notEqual(castEditTarget, null);
      assert.equal(castEditTarget.getAttribute(Fixtures.AriaInvalid), Fixtures.TrueStr);
      assert.equal(documentRef.activeElement, castEditTarget);
    } finally {
      charEditor.destroy();
      view.destroy();
    }
  });

  it('BuilderWorldSection applies stackable World Templates (variables with commas, skip vs replace, errors blocking, warnings, encounterDefaults, ruleToggles) and Save World as Template passes WorldTemplate.validateInput', async () => {
    const t4 = Fixtures.Task4;
    const ruleDefaults = new RuleDefaults();
    const firstRuleId = ruleDefaults.list()[Fixtures.Zero].ruleId;
    const secondRuleId = ruleDefaults.list()[Fixtures.One].ruleId;

    const fullTemplateOne = {
      id: t4.WorldTplIdOne,
      name: t4.WorldTplNameOne,
      description: t4.WorldTplDescOne,
      tags: [],
      variables: [
        {
          key: t4.VarKeyRealm,
          label: t4.VarLabelRealm,
          type: t4.VarTypeText,
          defaultValue: t4.VarDefaultRealm,
          options: [],
          helpText: Fixtures.Empty,
        },
        {
          key: t4.VarKeyMagic,
          label: t4.VarLabelMagic,
          type: t4.VarTypeSelect,
          defaultValue: t4.VarOptionCommaOne,
          options: [t4.VarOptionCommaOne, t4.VarOptionCommaTwo],
          helpText: Fixtures.Empty,
        },
        {
          key: t4.VarKeyEdict,
          label: t4.VarLabelEdict,
          type: t4.VarTypeMultiline,
          defaultValue: t4.VarDefaultEdict,
          options: [],
          helpText: Fixtures.Empty,
        },
      ],
      entries: [
        {
          id: t4.EntryIdOne,
          term: t4.TermShared,
          aliases: [],
          category: t4.CategoryFaction,
          definition: t4.TermSharedDefTemplate,
          secretNotes: Fixtures.Empty,
          alwaysActive: true,
          defaultIncluded: true,
        },
        {
          id: t4.EntryIdTwo,
          term: t4.TermSecond,
          aliases: [],
          category: t4.CategoryRule,
          definition: t4.TermSecondDef,
          secretNotes: Fixtures.Empty,
          alwaysActive: false,
          defaultIncluded: true,
        },
        {
          id: t4.EntryIdThree,
          term: t4.TermOptional,
          aliases: [],
          category: t4.CategoryLocation,
          definition: t4.TermOptionalDef,
          secretNotes: Fixtures.Empty,
          alwaysActive: false,
          defaultIncluded: false,
        },
      ],
      defaults: {
        encounterDefaults: {
          species: [{ label: t4.SpeciesElf, weight: t4.WeightSeventy }],
          genders: [],
          ageBrackets: [],
          stances: [],
          regionNotes: t4.RegionNotesTemplate,
        },
        ruleToggles: [{ ruleId: firstRuleId, enabled: false }],
      },
    };

    let forcePreviewError = true;
    const listQueries = [];
    const createdTemplates = [];
    const { documentRef, createShellRoot } = createFakeDom();
    const root = createShellRoot();
    const container = root.querySelector(Fixtures.Selector.BuilderView);
    const modalRoot = root.querySelector(Fixtures.Selector.ModalRoot);
    const confirmModal = new ConfirmModal({ modalRoot, documentRef });

    const view = new BuilderView({
      container,
      documentRef,
      storage: null,
      api: {
        listBuilderDrafts: async () => ({ items: [], total: Fixtures.Zero, nextCursor: null }),
        createBuilderDraft: async (payload) => ({ draft: { id: Fixtures.DraftIdOne, ...payload } }),
        updateBuilderDraft: async (id, payload) => ({ draft: { id, ...payload } }),
        getProtocolDefaults: async () => ({
          groups: [
            {
              key: t4.RuleGroupKeyCore,
              label: t4.RuleGroupLabelCore,
              rules: [
                { ruleId: firstRuleId, label: firstRuleId, summary: Fixtures.Empty, enabled: true },
                { ruleId: secondRuleId, label: secondRuleId, summary: Fixtures.Empty, enabled: true },
              ],
            },
          ],
        }),
        listWorldTemplates: async ({ after = null, q = null } = {}) => {
          listQueries.push({ after, q });
          if (after === Fixtures.CursorNext) {
            return {
              items: [{ id: t4.WorldTplIdTwo, name: t4.WorldTplNameTwo, entryCount: Fixtures.One, variableCount: Fixtures.Zero }],
              total: Fixtures.Two,
              nextCursor: null,
            };
          }
          return {
            items: [{ id: t4.WorldTplIdOne, name: t4.WorldTplNameOne, entryCount: Fixtures.Three, variableCount: Fixtures.Three }],
            total: Fixtures.Two,
            nextCursor: Fixtures.CursorNext,
          };
        },
        getWorldTemplate: async () => ({ template: fullTemplateOne }),
        previewWorldTemplate: async (id, { variableValues, selectedEntryIds }) => {
          if (forcePreviewError) {
            return {
              resolved: {
                entries: [],
                defaults: fullTemplateOne.defaults,
                resolvedVariables: variableValues,
                warnings: [],
                errors: [{ entryId: t4.EntryIdOne, field: t4.ErrorFieldTerm, message: t4.ResolveErrorMsg }],
              },
            };
          }
          return {
            resolved: WorldTemplate.resolve(fullTemplateOne, { variableValues, selectedEntryIds }),
          };
        },
        createWorldTemplate: async (payload) => {
          createdTemplates.push(payload);
          return { template: { id: t4.WorldTplIdCreated, ...payload } };
        },
      },
      confirmModal,
      autoSaveDebounceMs: Fixtures.TimeoutMs,
      searchDebounceMs: Fixtures.FastDebounceMs,
    });

    try {
      await view.open();
      container.querySelector(t4.Selector.SectionWorldBtn).click();
      await waitUntil(() => container.querySelector(`${t4.Selector.RuleTogglePrefix}${firstRuleId}`) !== null);

      container.querySelector(t4.Selector.GlossaryAddBtn).click();
      const termZero = container.querySelector(t4.Selector.GlossaryTermZero);
      termZero.focus();
      termZero.value = t4.TermShared;
      termZero.dispatchEvent({ type: Fixtures.InputEvent, target: termZero });
      assert.equal(documentRef.activeElement, termZero);

      const defZero = container.querySelector(t4.Selector.GlossaryDefZero);
      defZero.focus();
      defZero.value = t4.TermSharedDefOriginal;
      defZero.dispatchEvent({ type: Fixtures.InputEvent, target: defZero });
      assert.equal(documentRef.activeElement, defZero);
      assert.equal(
        container.querySelector(t4.Selector.GlossaryDefCounterZero).textContent,
        `${t4.TermSharedDefOriginal.length}${t4.DefCounterSuffix}`,
      );

      const secretZero = container.querySelector(t4.Selector.GlossarySecretZero);
      secretZero.value = t4.SecretNoteText;
      secretZero.dispatchEvent({ type: Fixtures.InputEvent, target: secretZero });
      assert.equal(
        container.querySelector(t4.Selector.GlossarySecretCounterZero).textContent,
        `${t4.SecretNoteText.length}${t4.SecretCounterSuffix}`,
      );

      container.querySelector(t4.Selector.WtLoadToggle).click();
      await waitUntil(() => container.querySelector(t4.Selector.WtPickOne) !== null);
      const wtSearch = container.querySelector(t4.Selector.WtPickerSearch);
      wtSearch.value = t4.WorldTplSearchQuery;
      wtSearch.dispatchEvent({ type: Fixtures.InputEvent, target: wtSearch });
      await waitUntil(() => listQueries.some((entry) => entry.q === t4.WorldTplSearchQuery));
      container.querySelector(t4.Selector.WtPickerLoadMore).click();
      await waitUntil(() => container.querySelector(t4.Selector.WtPickTwo) !== null);
      assert.equal(listQueries.some((entry) => entry.after === Fixtures.CursorNext), true);

      container.querySelector(t4.Selector.WtPickOne).click();
      await waitUntil(() => container.querySelector(t4.Selector.WtApplyBtn) !== null);

      const magicSelect = container.querySelector(t4.Selector.WtVarMagic);
      const magicOpts = magicSelect.querySelectorAll(Fixtures.Selector.OptionTag).map((opt) => opt.value);
      assert.deepEqual(magicOpts, [t4.VarOptionCommaOne, t4.VarOptionCommaTwo]);
      assert.equal(container.querySelector(t4.Selector.WtEntryOne).checked, true);
      assert.equal(container.querySelector(t4.Selector.WtEntryThree).checked, false);

      container.querySelector(t4.Selector.WtApplyBtn).click();
      await waitUntil(() => container.querySelector(t4.Selector.WtApplyErrors) !== null);
      assert.ok(container.querySelector(t4.Selector.WtApplyErrors).textContent.includes(t4.ResolveErrorMsg));
      assert.equal(container.querySelector(t4.Selector.GlossaryDefZero).value, t4.TermSharedDefOriginal);

      forcePreviewError = false;
      const realmInput = container.querySelector(t4.Selector.WtVarRealm);
      realmInput.value = t4.VarOverrideRealm;
      realmInput.dispatchEvent({ type: Fixtures.InputEvent, target: realmInput });
      magicSelect.value = t4.VarOptionCommaTwo;
      magicSelect.dispatchEvent({ type: Fixtures.ChangeEvent, target: magicSelect });
      const edictInput = container.querySelector(t4.Selector.WtVarEdict);
      edictInput.value = t4.VarOverrideEdict;
      edictInput.dispatchEvent({ type: Fixtures.InputEvent, target: edictInput });

      const includeEnc = container.querySelector(t4.Selector.WtIncludeEncounter);
      includeEnc.checked = true;
      includeEnc.dispatchEvent({ type: Fixtures.ChangeEvent, target: includeEnc });
      const includeRules = container.querySelector(t4.Selector.WtIncludeRules);
      includeRules.checked = true;
      includeRules.dispatchEvent({ type: Fixtures.ChangeEvent, target: includeRules });

      container.querySelector(t4.Selector.WtApplyBtn).click();
      await waitUntil(() => container.querySelector(Fixtures.Selector.AlertHost).textContent.includes(t4.CountAddedOne));
      const alertTextSkip = container.querySelector(Fixtures.Selector.AlertHost).textContent;
      assert.ok(alertTextSkip.includes(t4.CountSkippedOne));
      assert.ok(alertTextSkip.includes(t4.WarningPlaceholderText));
      assert.equal(container.querySelector(t4.Selector.GlossaryDefZero).value, t4.TermSharedDefOriginal);
      assert.equal(container.querySelector(t4.Selector.RegionNotes).value, t4.RegionNotesTemplate);
      assert.equal(container.querySelector(`${t4.Selector.RuleTogglePrefix}${firstRuleId}`).value, t4.RuleToggleOff);

      container.querySelector(t4.Selector.WtLoadToggle).click();
      await waitUntil(() => container.querySelector(t4.Selector.WtPickOne) !== null);
      container.querySelector(t4.Selector.WtPickOne).click();
      await waitUntil(() => container.querySelector(t4.Selector.WtCollisionMode) !== null);
      const collisionSelect = container.querySelector(t4.Selector.WtCollisionMode);
      collisionSelect.value = t4.CollisionReplace;
      collisionSelect.dispatchEvent({ type: Fixtures.ChangeEvent, target: collisionSelect });
      container.querySelector(t4.Selector.WtApplyBtn).click();
      await waitUntil(() => container.querySelector(Fixtures.Selector.AlertHost).textContent.includes(t4.CountReplacedOne));
      assert.ok(container.querySelector(t4.Selector.GlossaryDefZero).value.includes(t4.VarOptionCommaOne));

      const alertDismissBtn = container.querySelector(Fixtures.Selector.AlertHost).querySelector(t4.Selector.AlertDismissBtn);
      assert.notEqual(alertDismissBtn, null);
      alertDismissBtn.click();
      assert.equal(container.querySelector(Fixtures.Selector.AlertHost).children.length, Fixtures.Zero);

      container.querySelector(t4.Selector.ForcedPresetThree).click();
      const regionNotesInput = container.querySelector(t4.Selector.RegionNotes);
      regionNotesInput.value = t4.RegionNotesCustom;
      regionNotesInput.dispatchEvent({ type: Fixtures.InputEvent, target: regionNotesInput });

      const ruleTwoSelect = container.querySelector(`${t4.Selector.RuleTogglePrefix}${secondRuleId}`);
      ruleTwoSelect.value = t4.RuleToggleOn;
      ruleTwoSelect.dispatchEvent({ type: Fixtures.ChangeEvent, target: ruleTwoSelect });
      ruleTwoSelect.value = t4.RuleToggleInherit;
      ruleTwoSelect.dispatchEvent({ type: Fixtures.ChangeEvent, target: ruleTwoSelect });
      ruleTwoSelect.value = t4.RuleToggleOn;
      ruleTwoSelect.dispatchEvent({ type: Fixtures.ChangeEvent, target: ruleTwoSelect });

      container.querySelector(t4.Selector.WtSaveToggle).click();
      const saveNameInput = container.querySelector(t4.Selector.WtSaveName);
      saveNameInput.value = t4.BadTagName;
      saveNameInput.dispatchEvent({ type: Fixtures.InputEvent, target: saveNameInput });
      container.querySelector(t4.Selector.WtSaveSubmit).click();
      assert.equal(createdTemplates.length, Fixtures.Zero);

      saveNameInput.value = t4.SavedTemplateName;
      saveNameInput.dispatchEvent({ type: Fixtures.InputEvent, target: saveNameInput });
      const saveDescInput = container.querySelector(t4.Selector.WtSaveDesc);
      saveDescInput.value = t4.SavedTemplateDesc;
      saveDescInput.dispatchEvent({ type: Fixtures.InputEvent, target: saveDescInput });
      container.querySelector(t4.Selector.WtSaveSubmit).click();
      await waitUntil(() => createdTemplates.length === Fixtures.One);

      const exported = createdTemplates[Fixtures.Zero];
      assert.equal(Object.hasOwn(exported.defaults.encounterDefaults, t4.EncounterKeyForcedRelation), false);
      assert.equal(Object.hasOwn(exported.defaults.encounterDefaults, t4.EncounterKeyGroupMin), false);
      assert.equal(Object.hasOwn(exported.defaults.encounterDefaults, t4.EncounterKeyGroupMax), false);
      assert.equal(Object.hasOwn(exported.defaults.encounterDefaults, t4.EncounterKeyTable), false);
      const validated = WorldTemplate.validateInput(exported, { ruleDefaults });
      assert.equal(validated.name, t4.SavedTemplateName);
      assert.equal(validated.entries.length, Fixtures.Three);
      assert.equal(validated.defaults.encounterDefaults.regionNotes, t4.RegionNotesCustom);
      assert.equal(validated.defaults.ruleToggles.length, Fixtures.Two);
    } finally {
      view.destroy();
    }
  });

  it('BuilderWorldSection enforces generator key isolation, preserves customized 16-cell table, auto-expands #builder-table-section on validation error, resets defaults, and aborts on close', async () => {
    const t4 = Fixtures.Task4;
    const glossCalls = [];
    const encCalls = [];
    let generatedTableOverride = null;
    let closeAbortFired = false;
    const closeGate = createDeferred();

    const { documentRef, createShellRoot } = createFakeDom();
    const root = createShellRoot();
    const container = root.querySelector(Fixtures.Selector.BuilderView);
    const modalRoot = root.querySelector(Fixtures.Selector.ModalRoot);
    const confirmModal = new ConfirmModal({ modalRoot, documentRef });

    const view = new BuilderView({
      container,
      documentRef,
      storage: null,
      api: {
        listBuilderDrafts: async () => ({ items: [], total: Fixtures.Zero, nextCursor: null }),
        createBuilderDraft: async (payload) => ({ draft: { id: Fixtures.DraftIdOne, ...payload } }),
        updateBuilderDraft: async (id, payload) => ({ draft: { id, ...payload } }),
        getProtocolDefaults: async () => ({ groups: [] }),
        generateGlossary: async (payload, { signal } = {}) => {
          glossCalls.push(payload);
          if (glossCalls.length === Fixtures.Two) {
            signal?.addEventListener(Fixtures.AbortEvent, () => {
              closeAbortFired = true;
            });
            await closeGate.promise;
          }
          return [{ term: t4.AiGlossTerm, category: t4.CategoryFaction, aliases: [], definition: t4.AiGlossDef, secretNotes: Fixtures.Empty, alwaysActive: true }];
        },
        generateEncounterConfig: async (payload) => {
          encCalls.push(payload);
          const result = {
            species: [{ label: t4.SpeciesDwarf, weight: t4.WeightThirty }],
            genders: [],
            ageBrackets: [],
            stances: [],
            forcedRelation: t4.ForcedRelationCustom,
            groupSizeMin: Fixtures.One,
            groupSizeMax: Fixtures.Three,
            regionNotes: t4.RegionNotesCustom,
          };
          if (generatedTableOverride !== null) {
            result.encounterTable = generatedTableOverride;
          }
          return result;
        },
      },
      confirmModal,
      autoSaveDebounceMs: Fixtures.TimeoutMs,
    });

    try {
      await view.open();
      const titleInput = container.querySelector(Fixtures.Selector.ScenarioTitle);
      titleInput.value = t4.LaunchTitle;
      titleInput.dispatchEvent({ type: Fixtures.InputEvent, target: titleInput });
      const secretInput = container.querySelector(Fixtures.Selector.ScenarioSecretPremise);
      secretInput.value = Fixtures.SecretPremise;
      secretInput.dispatchEvent({ type: Fixtures.InputEvent, target: secretInput });
      const proseInput = container.querySelector(Fixtures.Selector.ScenarioProseSample);
      proseInput.value = Fixtures.ProseSampleText;
      proseInput.dispatchEvent({ type: Fixtures.InputEvent, target: proseInput });

      container.querySelector(t4.Selector.SectionWorldBtn).click();
      const tableDetails = container.querySelector(t4.Selector.TableSection);
      assert.equal(tableDetails.open, false);

      const packedCell = container.querySelector(t4.Selector.TableCellPackedIndoorsDay);
      packedCell.value = t4.CustomCellText;
      packedCell.dispatchEvent({ type: Fixtures.InputEvent, target: packedCell });

      const encPrompt = container.querySelector(t4.Selector.EncounterRegionPrompt);
      encPrompt.value = t4.AiEncPrompt;
      encPrompt.dispatchEvent({ type: Fixtures.InputEvent, target: encPrompt });
      container.querySelector(t4.Selector.EncounterGenerateBtn).click();
      await waitUntil(() => encCalls.length === Fixtures.One);

      assert.deepEqual(Object.keys(encCalls[Fixtures.Zero]).sort(), [...t4.EncounterConfigKeys]);
      assert.equal(Object.hasOwn(encCalls[Fixtures.Zero].scenario, Fixtures.FieldSecretPremise), false);
      assert.equal(Object.hasOwn(encCalls[Fixtures.Zero].scenario, Fixtures.FieldProseSample), false);
      assert.equal(container.querySelector(t4.Selector.TableCellPackedIndoorsDay).value, t4.CustomCellText);

      generatedTableOverride = {
        empty: { indoors: { day: t4.DerivedCellNum, night: t4.DerivedCellNum }, outdoors: { day: t4.DerivedCellNum, night: t4.DerivedCellNum } },
        sparse: { indoors: { day: t4.DerivedCellNum, night: t4.DerivedCellNum }, outdoors: { day: t4.DerivedCellNum, night: t4.DerivedCellNum } },
        busy: { indoors: { day: t4.DerivedCellNum, night: t4.DerivedCellNum }, outdoors: { day: t4.DerivedCellNum, night: t4.DerivedCellNum } },
        packed: { indoors: { day: t4.DerivedCellNum, night: t4.DerivedCellNum }, outdoors: { day: t4.DerivedCellNum, night: t4.DerivedCellNum } },
      };
      container.querySelector(t4.Selector.EncounterGenerateBtn).click();
      await waitUntil(() => encCalls.length === Fixtures.Two);
      assert.equal(container.querySelector(t4.Selector.TableCellPackedIndoorsDay).value, String(t4.DerivedCellNum));

      container.querySelector(t4.Selector.TableResetBtn).click();
      assert.equal(
        container.querySelector(t4.Selector.TableCellPackedIndoorsDay).value,
        String(BuilderDraftState.DefaultEncounterTable.packed.indoors.day),
      );

      const glossGuidance = container.querySelector(t4.Selector.GlossaryGuidance);
      glossGuidance.value = t4.AiGlossGuidance;
      glossGuidance.dispatchEvent({ type: Fixtures.InputEvent, target: glossGuidance });
      const glossCount = container.querySelector(t4.Selector.GlossaryCount);
      glossCount.value = t4.AiGlossCountTwo;
      glossCount.dispatchEvent({ type: Fixtures.InputEvent, target: glossCount });
      container.querySelector(t4.Selector.GlossaryGenerateBtn).click();
      await waitUntil(() => glossCalls.length === Fixtures.One);

      assert.deepEqual(Object.keys(glossCalls[Fixtures.Zero]).sort(), [...t4.GlossaryKeys]);
      assert.equal(Object.hasOwn(glossCalls[Fixtures.Zero].scenario, Fixtures.FieldSecretPremise), false);
      assert.equal(Object.hasOwn(glossCalls[Fixtures.Zero].scenario, Fixtures.FieldProseSample), false);
      assert.equal(container.querySelector(t4.Selector.GlossaryTermZero).value, t4.AiGlossTerm);

      const sparseCell = container.querySelector(t4.Selector.TableCellSparseOutdoorsNight);
      sparseCell.value = Fixtures.InvalidCellValue;
      sparseCell.dispatchEvent({ type: Fixtures.InputEvent, target: sparseCell });
      assert.equal(container.querySelector(t4.Selector.TableSection).open, false);

      container.querySelector(Fixtures.Selector.SectionOpeningBtn).click();
      container.querySelector(Fixtures.Selector.CreateCampaignBtn).click();

      const expandedTable = container.querySelector(t4.Selector.TableSection);
      assert.notEqual(expandedTable, null);
      assert.equal(expandedTable.open, true);
      const invalidCellAfter = container.querySelector(t4.Selector.TableCellSparseOutdoorsNight);
      assert.equal(invalidCellAfter.getAttribute(Fixtures.AriaInvalid), Fixtures.TrueStr);
      assert.equal(documentRef.activeElement, invalidCellAfter);

      container.querySelector(t4.Selector.GlossaryGenerateBtn).click();
      await waitUntil(() => glossCalls.length === Fixtures.Two);
      await view.flushAndClose();
      assert.equal(closeAbortFired, true);
      const snapshotAfterClose = container.textContent;
      closeGate.resolve();
      await new Promise((resolve) => setTimeout(resolve, Fixtures.FastDebounceMs));
      assert.equal(container.textContent, snapshotAfterClose);
    } finally {
      view.destroy();
    }
  });

  it('BuilderOpeningSection supports facts (no weather field), Auto/Assisted AI Opening with secretPremise & proseSample, Solo NPCs CRUD, and Launch Readiness Summary jumps', async () => {
    const t4 = Fixtures.Task4;
    const openingCalls = [];
    const { documentRef, createShellRoot } = createFakeDom();
    const root = createShellRoot();
    const container = root.querySelector(Fixtures.Selector.BuilderView);
    const modalRoot = root.querySelector(Fixtures.Selector.ModalRoot);
    const confirmModal = new ConfirmModal({ modalRoot, documentRef });

    const view = new BuilderView({
      container,
      documentRef,
      storage: null,
      api: {
        listBuilderDrafts: async () => ({ items: [], total: Fixtures.Zero, nextCursor: null }),
        createBuilderDraft: async (payload) => ({ draft: { id: Fixtures.DraftIdOne, ...payload } }),
        updateBuilderDraft: async (id, payload) => ({ draft: { id, ...payload } }),
        getProtocolDefaults: async () => ({ groups: [] }),
        generateOpening: async (payload) => {
          openingCalls.push(payload);
          const isAssisted = typeof payload.scenePrompt === Fixtures.Dom.StringType && payload.scenePrompt.length > Fixtures.Zero;
          return {
            location: t4.OpeningLocation,
            day: Fixtures.Two,
            timeLabel: t4.OpeningTimeDusk,
            sceneType: Fixtures.CampaignScenePublic,
            openingMessage: isAssisted ? t4.AssistedMessage : t4.OpeningAutoMessage,
            openingEncounterNpcs: [
              {
                handle: t4.NpcHandle,
                name: t4.NpcName,
                species: t4.NpcSpecies,
                gender: t4.NpcGender,
                age: t4.NpcAge,
                role: t4.NpcRole,
                demeanor: t4.NpcDemeanor,
                status: t4.NpcStatus,
                appearance: t4.NpcAppearance,
              },
            ],
          };
        },
      },
      confirmModal,
      autoSaveDebounceMs: Fixtures.TimeoutMs,
    });

    try {
      await view.open();
      const typeSelect = container.querySelector(Fixtures.Selector.CampaignTypeSelect);
      typeSelect.value = Fixtures.CampaignTypeSolo;
      typeSelect.dispatchEvent({ type: Fixtures.ChangeEvent, target: typeSelect });

      const titleInput = container.querySelector(Fixtures.Selector.ScenarioTitle);
      titleInput.value = t4.LaunchTitle;
      titleInput.dispatchEvent({ type: Fixtures.InputEvent, target: titleInput });
      const secretInput = container.querySelector(Fixtures.Selector.ScenarioSecretPremise);
      secretInput.value = Fixtures.SecretPremise;
      secretInput.dispatchEvent({ type: Fixtures.InputEvent, target: secretInput });
      const proseInput = container.querySelector(Fixtures.Selector.ScenarioProseSample);
      proseInput.value = Fixtures.ProseSampleHtml;
      proseInput.dispatchEvent({ type: Fixtures.InputEvent, target: proseInput });

      container.querySelector(Fixtures.Selector.SectionOpeningBtn).click();
      assert.equal(container.querySelector(t4.Selector.OpeningWeatherNonExistent), null);
      const timeOptions = container
        .querySelector(t4.Selector.OpeningTimeLabel)
        .querySelectorAll(Fixtures.Selector.OptionTag)
        .map((opt) => opt.value);
      assert.deepEqual(timeOptions, [...TimeOfDayOptions.Labels]);

      container.querySelector(t4.Selector.GenerateOpeningBtn).click();
      assert.equal(openingCalls.length, Fixtures.Zero);
      assert.notEqual(container.querySelector(Fixtures.Selector.AlertHost).children.length, Fixtures.Zero);

      container.querySelector(t4.Selector.SectionScenarioBtn).click();
      const proseFixed = container.querySelector(Fixtures.Selector.ScenarioProseSample);
      proseFixed.value = Fixtures.ProseSampleText;
      proseFixed.dispatchEvent({ type: Fixtures.InputEvent, target: proseFixed });

      container.querySelector(Fixtures.Selector.SectionOpeningBtn).click();
      container.querySelector(t4.Selector.OpeningAddFactBtn).click();
      container.querySelector(t4.Selector.OpeningAddFactBtn).click();
      const factKeyZero = container.querySelector(t4.Selector.OpeningFactKeyZero);
      factKeyZero.focus();
      factKeyZero.value = Fixtures.FactKeyWeather;
      factKeyZero.dispatchEvent({ type: Fixtures.InputEvent, target: factKeyZero });
      assert.equal(documentRef.activeElement, factKeyZero);
      const factTextZero = container.querySelector(t4.Selector.OpeningFactTextZero);
      factTextZero.value = t4.FactTextRain;
      factTextZero.dispatchEvent({ type: Fixtures.InputEvent, target: factTextZero });
      const factKeyOne = container.querySelector(t4.Selector.OpeningFactKeyOne);
      factKeyOne.value = t4.FactKeyLight;
      factKeyOne.dispatchEvent({ type: Fixtures.InputEvent, target: factKeyOne });
      const factTextOne = container.querySelector(t4.Selector.OpeningFactTextOne);
      factTextOne.value = t4.FactTextLight;
      factTextOne.dispatchEvent({ type: Fixtures.InputEvent, target: factTextOne });
      container.querySelector(t4.Selector.OpeningFactRemoveOne).click();
      assert.equal(container.querySelector(t4.Selector.OpeningFactKeyOne), null);

      container.querySelector(t4.Selector.GenerateOpeningBtn).click();
      await waitUntil(() => openingCalls.length === Fixtures.One);
      assert.deepEqual(Object.keys(openingCalls[Fixtures.Zero]).sort(), [...t4.OpeningKeysAuto]);
      assert.equal(openingCalls[Fixtures.Zero].scenario.secretPremise, Fixtures.SecretPremise);
      assert.equal(openingCalls[Fixtures.Zero].scenario.proseSample, Fixtures.ProseSampleText);
      assert.equal(container.querySelector(t4.Selector.OpeningLocation).value, t4.OpeningLocation);
      assert.equal(container.querySelector(t4.Selector.OpeningDay).value, t4.OpeningDayTwo);
      assert.equal(container.querySelector(t4.Selector.OpeningTimeLabel).value, t4.OpeningTimeDusk);
      assert.equal(container.querySelector(t4.Selector.OpeningMessage).value, t4.OpeningAutoMessage);
      assert.equal(container.querySelector(`${t4.Selector.OpeningNpcFieldZeroPrefix}${t4.NpcFieldName}`).value, t4.NpcName);

      container.querySelector(t4.Selector.OpeningModeAssisted).click();
      const assistPrompt = container.querySelector(t4.Selector.AssistedPrompt);
      assistPrompt.value = t4.AssistedPrompt;
      assistPrompt.dispatchEvent({ type: Fixtures.InputEvent, target: assistPrompt });
      const assistDraft = container.querySelector(t4.Selector.AssistedDraft);
      assistDraft.value = t4.AssistedDraft;
      assistDraft.dispatchEvent({ type: Fixtures.InputEvent, target: assistDraft });
      container.querySelector(t4.Selector.AssistedGenerateBtn).click();
      await waitUntil(() => openingCalls.length === Fixtures.Two);
      assert.deepEqual(Object.keys(openingCalls[Fixtures.One]).sort(), [...t4.OpeningKeysAssisted]);
      assert.equal(openingCalls[Fixtures.One].scenario.secretPremise, Fixtures.SecretPremise);
      assert.equal(openingCalls[Fixtures.One].scenario.proseSample, Fixtures.ProseSampleText);
      assert.equal(container.querySelector(t4.Selector.TurnTextZero).value, t4.AssistedMessage);

      container.querySelector(t4.Selector.OpeningModeAuto).click();
      assert.equal(container.querySelector(t4.Selector.OpeningMessage).value, t4.OpeningAutoMessage);

      container.querySelector(t4.Selector.OpeningNpcRemoveZero).click();
      assert.equal(container.querySelector(`${t4.Selector.OpeningNpcFieldZeroPrefix}${t4.NpcFieldName}`), null);
      container.querySelector(t4.Selector.OpeningAddNpcBtn).click();
      const npcNameInput = container.querySelector(`${t4.Selector.OpeningNpcFieldZeroPrefix}${t4.NpcFieldName}`);
      npcNameInput.focus();
      npcNameInput.value = t4.NpcName;
      npcNameInput.dispatchEvent({ type: Fixtures.InputEvent, target: npcNameInput });
      assert.equal(documentRef.activeElement, npcNameInput);

      const summaryEl = container.querySelector(t4.Selector.LaunchSummary);
      assert.notEqual(summaryEl, null);
      assert.ok(summaryEl.textContent.includes(t4.LaunchTitle));
      container.querySelector(t4.Selector.SummaryJumpWorld).click();
      assert.notEqual(container.querySelector(t4.Selector.TableSection), null);
    } finally {
      view.destroy();
    }
  });

  it('launches full draft end-to-end through real SqliteStore.createCampaignFromWizard with ruleToggles, facts, 16-cell table, and atomic draftId deletion, and serializes concurrent #flushSave calls', async () => {
    const t4 = Fixtures.Task4;
    const ruleDefaults = new RuleDefaults();
    const targetRuleId = ruleDefaults.list()[Fixtures.Zero].ruleId;
    const store = new SqliteStore(Fixtures.MemoryDbPath);

    const { documentRef, createShellRoot } = createFakeDom();
    const root = createShellRoot();
    const container = root.querySelector(Fixtures.Selector.BuilderView);
    const modalRoot = root.querySelector(Fixtures.Selector.ModalRoot);
    const confirmModal = new ConfirmModal({ modalRoot, documentRef });

    let activePatchCount = Fixtures.Zero;
    let maxConcurrentPatches = Fixtures.Zero;
    let createdResult = null;
    const patchGate = createDeferred();
    let gatePatch = false;

    const api = {
      listBuilderDrafts: async (params) => store.listBuilderDrafts(params),
      getBuilderDraft: async (id) => ({ draft: store.getBuilderDraft(id) }),
      createBuilderDraft: async (payload) => ({ draft: store.createBuilderDraft(payload) }),
      updateBuilderDraft: async (id, payload) => {
        activePatchCount += Fixtures.One;
        if (activePatchCount > maxConcurrentPatches) {
          maxConcurrentPatches = activePatchCount;
        }
        try {
          if (gatePatch) {
            gatePatch = false;
            await patchGate.promise;
          }
          return { draft: store.updateBuilderDraft(id, payload) };
        } finally {
          activePatchCount -= Fixtures.One;
        }
      },
      deleteBuilderDraft: async (id) => ({ deleted: store.deleteBuilderDraft(id), id }),
      getProtocolDefaults: async () => ({
        groups: [
          {
            key: t4.RuleGroupKeyCore,
            label: t4.RuleGroupLabelCore,
            rules: [{ ruleId: targetRuleId, label: targetRuleId, summary: Fixtures.Empty, enabled: true }],
          },
        ],
      }),
      createCampaignFromWizard: async (payload) => store.createCampaignFromWizard(payload),
    };

    const view = new BuilderView({
      container,
      documentRef,
      storage: null,
      api,
      confirmModal,
      autoSaveDebounceMs: Fixtures.FastDebounceMs,
      onCampaignCreated: (created) => {
        createdResult = created;
      },
    });

    try {
      await view.open();
      const typeSelect = container.querySelector(Fixtures.Selector.CampaignTypeSelect);
      typeSelect.value = Fixtures.CampaignTypeSolo;
      typeSelect.dispatchEvent({ type: Fixtures.ChangeEvent, target: typeSelect });

      const titleInput = container.querySelector(Fixtures.Selector.ScenarioTitle);
      titleInput.value = t4.LaunchTitle;
      titleInput.dispatchEvent({ type: Fixtures.InputEvent, target: titleInput });
      const premiseInput = container.querySelector(t4.Selector.ScenarioPremise);
      premiseInput.value = t4.LaunchPremise;
      premiseInput.dispatchEvent({ type: Fixtures.InputEvent, target: premiseInput });
      const secretInput = container.querySelector(Fixtures.Selector.ScenarioSecretPremise);
      secretInput.value = Fixtures.SecretPremise;
      secretInput.dispatchEvent({ type: Fixtures.InputEvent, target: secretInput });
      const proseInput = container.querySelector(Fixtures.Selector.ScenarioProseSample);
      proseInput.value = Fixtures.ProseSampleText;
      proseInput.dispatchEvent({ type: Fixtures.InputEvent, target: proseInput });
      const ceilingSelect = container.querySelector(Fixtures.Selector.ContentCeiling);
      ceilingSelect.value = BuilderDraftState.ContentCeiling.Explicit;
      ceilingSelect.dispatchEvent({ type: Fixtures.ChangeEvent, target: ceilingSelect });
      const policySelect = container.querySelector(Fixtures.Selector.RefusalPolicy);
      policySelect.value = BuilderDraftState.RefusalPolicy.FallbackThenNonExplicit;
      policySelect.dispatchEvent({ type: Fixtures.ChangeEvent, target: policySelect });

      container.querySelector(t4.Selector.AddHookBtn).click();
      const hookZero = container.querySelector(Fixtures.Selector.HookInputZero);
      hookZero.value = t4.LaunchHook;
      hookZero.dispatchEvent({ type: Fixtures.InputEvent, target: hookZero });

      await waitUntil(() => store.listBuilderDrafts().total === Fixtures.One);
      const savedDraftId = store.listBuilderDrafts().items[Fixtures.Zero].id;

      gatePatch = true;
      titleInput.value = t4.LaunchTitleV2;
      titleInput.dispatchEvent({ type: Fixtures.InputEvent, target: titleInput });
      await waitUntil(() => activePatchCount === Fixtures.One);
      titleInput.value = t4.LaunchTitle;
      titleInput.dispatchEvent({ type: Fixtures.InputEvent, target: titleInput });
      const concurrentCloseA = view.flushAndClose();
      const concurrentCloseB = view.flushAndClose();
      patchGate.resolve();
      await Promise.all([concurrentCloseA, concurrentCloseB]);
      assert.equal(maxConcurrentPatches, Fixtures.One);

      await view.open({ draftId: savedDraftId });

      container.querySelector(t4.Selector.SectionWorldBtn).click();
      await waitUntil(() => container.querySelector(`${t4.Selector.RuleTogglePrefix}${targetRuleId}`) !== null);
      const packedCell = container.querySelector(t4.Selector.TableCellPackedIndoorsDay);
      packedCell.value = t4.CustomCellText;
      packedCell.dispatchEvent({ type: Fixtures.InputEvent, target: packedCell });
      const ruleToggle = container.querySelector(`${t4.Selector.RuleTogglePrefix}${targetRuleId}`);
      ruleToggle.value = t4.RuleToggleOff;
      ruleToggle.dispatchEvent({ type: Fixtures.ChangeEvent, target: ruleToggle });

      container.querySelector(Fixtures.Selector.SectionOpeningBtn).click();
      const locInput = container.querySelector(t4.Selector.OpeningLocation);
      locInput.value = t4.OpeningLocation;
      locInput.dispatchEvent({ type: Fixtures.InputEvent, target: locInput });
      const timeSelect = container.querySelector(t4.Selector.OpeningTimeLabel);
      timeSelect.value = t4.OpeningTimeEvening;
      timeSelect.dispatchEvent({ type: Fixtures.ChangeEvent, target: timeSelect });
      const settingSelect = container.querySelector(t4.Selector.OpeningSetting);
      settingSelect.value = t4.OpeningSettingIndoors;
      settingSelect.dispatchEvent({ type: Fixtures.ChangeEvent, target: settingSelect });
      const busySelect = container.querySelector(t4.Selector.OpeningBusyLevel);
      busySelect.value = t4.OpeningBusySparse;
      busySelect.dispatchEvent({ type: Fixtures.ChangeEvent, target: busySelect });

      container.querySelector(t4.Selector.OpeningAddFactBtn).click();
      const factKey = container.querySelector(t4.Selector.OpeningFactKeyZero);
      factKey.value = Fixtures.FactKeyWeather;
      factKey.dispatchEvent({ type: Fixtures.InputEvent, target: factKey });
      const factText = container.querySelector(t4.Selector.OpeningFactTextZero);
      factText.value = t4.FactTextRain;
      factText.dispatchEvent({ type: Fixtures.InputEvent, target: factText });

      const openingMsg = container.querySelector(t4.Selector.OpeningMessage);
      openingMsg.value = t4.OpeningAutoMessage;
      openingMsg.dispatchEvent({ type: Fixtures.InputEvent, target: openingMsg });

      container.querySelector(t4.Selector.OpeningAddNpcBtn).click();
      const npcName = container.querySelector(`${t4.Selector.OpeningNpcFieldZeroPrefix}${t4.NpcFieldName}`);
      npcName.value = t4.NpcName;
      npcName.dispatchEvent({ type: Fixtures.InputEvent, target: npcName });
      const npcAppearance = container.querySelector(`${t4.Selector.OpeningNpcFieldZeroPrefix}${t4.NpcFieldAppearance}`);
      npcAppearance.value = t4.NpcAppearance;
      npcAppearance.dispatchEvent({ type: Fixtures.InputEvent, target: npcAppearance });

      container.querySelector(Fixtures.Selector.CreateCampaignBtn).click();
      await waitUntil(() => createdResult !== null);

      assert.equal(createdResult.campaign.title, t4.LaunchTitle);
      assert.equal(createdResult.campaign.secretPremise, Fixtures.SecretPremise);
      assert.equal(createdResult.campaign.proseSample, Fixtures.ProseSampleText);
      assert.equal(createdResult.campaign.contentCeiling, BuilderDraftState.ContentCeiling.Explicit);
      assert.equal(createdResult.campaign.refusalPolicy, BuilderDraftState.RefusalPolicy.FallbackThenNonExplicit);
      assert.equal(createdResult.campaign.encounterConfig.encounterTable.packed.indoors.day, t4.CustomCellNum);
      assert.deepEqual(createdResult.campaign.sceneState.facts, [{ key: Fixtures.FactKeyWeather, text: t4.FactTextRain }]);
      assert.equal(store.getBuilderDraft(savedDraftId), null);
      assert.equal(store.listBuilderDrafts().total, Fixtures.Zero);

      const rules = store.listCampaignRules(createdResult.campaign.id);
      const matchedRule = rules.find((rule) => rule.ruleId === targetRuleId);
      assert.notEqual(matchedRule, undefined);
      assert.equal(matchedRule.enabled, false);
    } finally {
      view.destroy();
      store.close();
    }

    assert.throws(() => new BuilderWorldSection(null), TypeError);
    assert.throws(() => new BuilderOpeningSection(null), TypeError);
  });

  it('Task 4 fix-round regressions: protocol rapid switch guard, live rules summary count, live opening summary status, and aria-invalid on Save/AI validation', async () => {
    const t4 = Fixtures.Task4;
    const ruleDefaults = new RuleDefaults();
    const targetRuleId = ruleDefaults.list()[Fixtures.Zero].ruleId;

    const draftOne = {
      id: Fixtures.DraftIdOne,
      title: Fixtures.DraftTitleOne,
      activeSection: BuilderDraftState.Section.World,
      draft: BuilderDraftState.createEmptyDraft(),
      updatedAt: Fixtures.PlayerTemplateUpdatedAt,
    };
    const draftTwo = {
      id: Fixtures.DraftIdTwo,
      title: Fixtures.DraftTitleTwo,
      activeSection: BuilderDraftState.Section.World,
      draft: BuilderDraftState.createEmptyDraft(),
      updatedAt: Fixtures.CastTemplateUpdatedAt,
    };

    const protocolCalls = [];
    const deferredOne = createDeferred();
    const deferredTwo = createDeferred();
    const { documentRef, createShellRoot } = createFakeDom();
    const root = createShellRoot();
    const container = root.querySelector(Fixtures.Selector.BuilderView);
    const modalRoot = root.querySelector(Fixtures.Selector.ModalRoot);
    const confirmModal = new ConfirmModal({ modalRoot, documentRef });

    const view = new BuilderView({
      container,
      documentRef,
      storage: null,
      api: {
        listBuilderDrafts: async () => ({
          items: [
            { id: draftOne.id, title: draftOne.title, activeSection: draftOne.activeSection, updatedAt: draftOne.updatedAt },
            { id: draftTwo.id, title: draftTwo.title, activeSection: draftTwo.activeSection, updatedAt: draftTwo.updatedAt },
          ],
          total: Fixtures.Two,
          nextCursor: null,
        }),
        getBuilderDraft: async (id) => ({ draft: id === draftTwo.id ? draftTwo : draftOne }),
        createBuilderDraft: async (payload) => ({ draft: { id: Fixtures.DraftIdOne, ...payload } }),
        updateBuilderDraft: async (id, payload) => ({ draft: { id, ...payload } }),
        getProtocolDefaults: ({ signal } = {}) => {
          const callIndex = protocolCalls.length;
          const gate = callIndex === Fixtures.Zero ? deferredOne : deferredTwo;
          protocolCalls.push({ signal });
          return new Promise((resolve, reject) => {
            if (signal?.aborted) {
              const abortErr = new Error(Fixtures.AbortMessage);
              abortErr.name = Fixtures.AbortErrorName;
              reject(abortErr);
              return;
            }
            if (signal) {
              signal.addEventListener(Fixtures.AbortEvent, () => {
                const abortErr = new Error(Fixtures.AbortMessage);
                abortErr.name = Fixtures.AbortErrorName;
                reject(abortErr);
              });
            }
            gate.promise.then(resolve, reject);
          });
        },
      },
      confirmModal,
      autoSaveDebounceMs: Fixtures.TimeoutMs,
    });

    try {
      await view.open({ draftId: draftOne.id });
      await waitUntil(() => protocolCalls.length === Fixtures.One);

      await view.open({ draftId: draftTwo.id });
      await waitUntil(() => protocolCalls.length === Fixtures.Two);
      assert.equal(protocolCalls[Fixtures.Zero].signal.aborted, true);
      assert.equal(protocolCalls[Fixtures.One].signal.aborted, false);

      await new Promise((resolve) => setTimeout(resolve, Fixtures.FastDebounceMs));
      container.querySelector(t4.Selector.GlossaryAddBtn).click();
      assert.equal(protocolCalls.length, Fixtures.Two);
      assert.equal(protocolCalls[Fixtures.One].signal.aborted, false);

      deferredTwo.resolve({
        groups: [
          {
            key: t4.RuleGroupKeyCore,
            label: t4.RuleGroupLabelCore,
            rules: [{ ruleId: targetRuleId, label: targetRuleId, summary: Fixtures.Empty, enabled: true }],
          },
        ],
      });
      await waitUntil(() => container.querySelector(`${t4.Selector.RuleTogglePrefix}${targetRuleId}`) !== null);
      assert.equal(protocolCalls.length, Fixtures.Two);

      const rulesSummary = container.querySelector(t4.Selector.RulesSectionSummary);
      assert.notEqual(rulesSummary, null);
      assert.ok(rulesSummary.textContent.includes(t4.RulesSummaryZero));

      const ruleSelect = container.querySelector(`${t4.Selector.RuleTogglePrefix}${targetRuleId}`);
      ruleSelect.value = t4.RuleToggleOn;
      ruleSelect.dispatchEvent({ type: Fixtures.ChangeEvent, target: ruleSelect });
      assert.equal(container.querySelector(t4.Selector.RulesSectionSummary), rulesSummary);
      assert.ok(rulesSummary.textContent.includes(t4.RulesSummaryOne));

      ruleSelect.value = t4.RuleToggleOff;
      ruleSelect.dispatchEvent({ type: Fixtures.ChangeEvent, target: ruleSelect });
      assert.ok(rulesSummary.textContent.includes(t4.RulesSummaryOne));

      ruleSelect.value = t4.RuleToggleInherit;
      ruleSelect.dispatchEvent({ type: Fixtures.ChangeEvent, target: ruleSelect });
      assert.ok(rulesSummary.textContent.includes(t4.RulesSummaryZero));

      container.querySelector(t4.Selector.WtSaveToggle).click();
      const saveNameInput = container.querySelector(t4.Selector.WtSaveName);
      saveNameInput.value = t4.BadTagName;
      saveNameInput.dispatchEvent({ type: Fixtures.InputEvent, target: saveNameInput });
      container.querySelector(t4.Selector.WtSaveSubmit).click();

      const invalidSaveName = container.querySelector(t4.Selector.WtSaveName);
      assert.equal(invalidSaveName.getAttribute(Fixtures.AriaInvalid), Fixtures.TrueStr);
      invalidSaveName.value = t4.SavedTemplateName;
      invalidSaveName.dispatchEvent({ type: Fixtures.InputEvent, target: invalidSaveName });
      assert.equal(invalidSaveName.getAttribute(Fixtures.AriaInvalid), null);

      const glossCountInput = container.querySelector(t4.Selector.GlossaryCount);
      glossCountInput.value = t4.InvalidGlossaryCount;
      glossCountInput.dispatchEvent({ type: Fixtures.InputEvent, target: glossCountInput });
      container.querySelector(t4.Selector.GlossaryGenerateBtn).click();

      const invalidCountInput = container.querySelector(t4.Selector.GlossaryCount);
      assert.equal(invalidCountInput.getAttribute(Fixtures.AriaInvalid), Fixtures.TrueStr);
      invalidCountInput.value = t4.AiGlossCountTwo;
      invalidCountInput.dispatchEvent({ type: Fixtures.InputEvent, target: invalidCountInput });
      assert.equal(invalidCountInput.getAttribute(Fixtures.AriaInvalid), null);

      container.querySelector(Fixtures.Selector.SectionOpeningBtn).click();
      const locInput = container.querySelector(t4.Selector.OpeningLocation);
      locInput.value = t4.OpeningLocation;
      locInput.dispatchEvent({ type: Fixtures.InputEvent, target: locInput });

      const summaryOpeningBtn = container.querySelector(t4.Selector.SummaryJumpOpening);
      assert.notEqual(summaryOpeningBtn, null);
      const summaryDot = summaryOpeningBtn.querySelector(t4.Selector.StatusDot);
      assert.notEqual(summaryDot, null);
      assert.ok(summaryOpeningBtn.textContent.includes(t4.StatusReadyLabel));
      assert.equal(summaryDot.className, t4.StatusDotReadyClass);

      const dayInput = container.querySelector(t4.Selector.OpeningDay);
      dayInput.value = Fixtures.InvalidDayValue;
      dayInput.dispatchEvent({ type: Fixtures.InputEvent, target: dayInput });
      assert.equal(container.querySelector(t4.Selector.SummaryJumpOpening), summaryOpeningBtn);
      assert.ok(summaryOpeningBtn.textContent.includes(t4.StatusAttentionLabel));
      assert.equal(summaryDot.className, t4.StatusDotAttentionClass);

      dayInput.value = t4.OpeningDayTwo;
      dayInput.dispatchEvent({ type: Fixtures.InputEvent, target: dayInput });
      assert.ok(summaryOpeningBtn.textContent.includes(t4.StatusReadyLabel));
      assert.equal(summaryDot.className, t4.StatusDotReadyClass);
    } finally {
      view.destroy();
    }
  });

  it('Task C2 fixes: validates character knowledgeDomains and glossary knownBy in BuilderDraftState, and preserves deepNotes/knowledgeDomains across BuilderWorldSection template apply, AI generate, and template save', async () => {
    const suite = Object.freeze({
      Zero: 0,
      One: 1,
      Two: 2,
      EmptyText: '',
      CampaignTitle: 'Depth Validation Campaign',
      TarynName: 'Taryn',
      TarynSlug: 'taryn',
      TermApplied: 'Vault Seal',
      DeepApplied: 'Counter-rotating inner ring.',
      TermGenerated: 'Silent Sigil',
      DeepGenerated: 'Chalk mark above cellar lintel.',
      DomainsArcaneRuins: Object.freeze(['arcane', 'ruins']),
      DomainsUnderworld: Object.freeze(['underworld']),
      BadDomainHtml: 'bad<tag>',
      BadDomainLineSep: 'bad\u2028domain',
      BadDomainSurrogate: 'bad\uD800domain',
      BadKnownByString: 'not-an-array',
      BadKnownByForbidden: Object.freeze(['char<bad>']),
      BadKnownByEmpty: Object.freeze(['   ']),
      BadKnownByLineSep: Object.freeze(['char\u2029id']),
      BadKnownBySurrogate: Object.freeze(['char\uD800id']),
      TemplateId: 'wt-c2-depth',
      TemplateName: 'Specialist World',
      SavedTemplateName: 'Saved Specialist World',
      SavedTemplateId: 'wt-c2-saved',
      CategoryLore: 'lore',
      WtLoadToggle: '#builder-wt-load-toggle',
      WtPickPrefix: '#builder-wt-pick-',
      WtApplyBtn: '#builder-wt-apply-btn',
      GenerateBtn: '#builder-glossary-generate-btn',
      WtSaveToggle: '#builder-wt-save-toggle',
      WtSaveName: '#builder-wt-save-name',
      WtSaveSubmit: '#builder-wt-save-submit-btn',
    });

    for (const badDomain of [suite.BadDomainHtml, suite.BadDomainLineSep, suite.BadDomainSurrogate]) {
      const charDraft = BuilderDraftState.createEmptyDraft();
      charDraft.scenario.title = suite.CampaignTitle;
      const castMember = BuilderDraftState.createEmptyCharacter({ isPlayer: false });
      castMember.name = suite.TarynName;
      castMember.slug = suite.TarynSlug;
      castMember.knowledgeDomainsText = badDomain;
      charDraft.cast.push(castMember);
      const validation = BuilderDraftState.validateFullDraft(charDraft);
      assert.equal(validation.valid, false);
      assert.ok(
        validation.errors.some(
          (err) => err.fieldId === `${BuilderDraftState.FieldIds.CastKnowledgeDomainsPrefix}${suite.Zero}` &&
            err.summaryFieldId === `${BuilderDraftState.FieldIds.CastEditPrefix}${suite.Zero}` &&
            err.fieldId !== `${BuilderDraftState.FieldIds.CastAliasesPrefix}${suite.Zero}`,
        ),
      );
    }

    const playerDomainDraft = BuilderDraftState.createEmptyDraft();
    playerDomainDraft.scenario.title = suite.CampaignTitle;
    playerDomainDraft.playerIncluded = true;
    playerDomainDraft.player.name = suite.TarynName;
    playerDomainDraft.player.slug = suite.TarynSlug;
    playerDomainDraft.player.knowledgeDomainsText = suite.BadDomainHtml;
    const playerValidation = BuilderDraftState.validateFullDraft(playerDomainDraft);
    assert.equal(playerValidation.valid, false);
    assert.ok(
      playerValidation.errors.some(
        (err) => err.fieldId === BuilderDraftState.FieldIds.PlayerKnowledgeDomains &&
          err.summaryFieldId === BuilderDraftState.FieldIds.PlayerEditBtn &&
          err.fieldId !== BuilderDraftState.FieldIds.PlayerAliases,
      ),
    );

    for (const badKnownBy of [
      suite.BadKnownByString,
      suite.BadKnownByForbidden,
      suite.BadKnownByEmpty,
      suite.BadKnownByLineSep,
      suite.BadKnownBySurrogate,
    ]) {
      const glossaryDraft = BuilderDraftState.createEmptyDraft();
      glossaryDraft.scenario.title = suite.CampaignTitle;
      glossaryDraft.world.glossary.push({
        term: suite.TermApplied,
        category: suite.CategoryLore,
        aliases: [],
        definition: suite.EmptyText,
        deepNotes: suite.DeepApplied,
        knowledgeDomains: [...suite.DomainsArcaneRuins],
        knownBy: badKnownBy,
        secretNotes: suite.EmptyText,
        alwaysActive: false,
      });
      const validation = BuilderDraftState.validateFullDraft(glossaryDraft);
      assert.equal(validation.valid, false);
      assert.ok(
        validation.errors.some(
          (err) => err.fieldId === `${BuilderDraftState.FieldIds.GlossaryDefinitionPrefix}${suite.Zero}`,
        ),
      );
    }

    const { documentRef, createShellRoot } = createFakeDom();
    const root = createShellRoot();
    const container = root.querySelector(Fixtures.Selector.BuilderView);
    const draft = BuilderDraftState.createEmptyDraft();
    draft.scenario.title = suite.CampaignTitle;
    const savedWorldPayloads = [];
    const generateCalls = [];

    const worldSection = new BuilderWorldSection({
      documentRef,
      api: {
        getProtocolDefaults: async () => ({ groups: [] }),
        listWorldTemplates: async () => ({
          items: [
            {
              id: suite.TemplateId,
              name: suite.TemplateName,
              description: suite.EmptyText,
              tags: [],
              variableCount: suite.Zero,
              entryCount: suite.One,
              hasEncounterDefaults: false,
              hasRuleDefaults: false,
            },
          ],
          total: suite.One,
          nextCursor: null,
        }),
        getWorldTemplate: async () => ({
          template: {
            id: suite.TemplateId,
            name: suite.TemplateName,
            description: suite.EmptyText,
            tags: [],
            variables: [],
            entries: [
              {
                id: suite.TemplateId,
                term: suite.TermApplied,
                category: suite.CategoryLore,
                aliases: [],
                definition: suite.EmptyText,
                deepNotes: suite.DeepApplied,
                knowledgeDomains: [...suite.DomainsArcaneRuins],
                knownBy: [],
                secretNotes: suite.EmptyText,
                alwaysActive: false,
                defaultIncluded: true,
              },
            ],
            defaults: {},
          },
        }),
        previewWorldTemplate: async () => ({
          resolved: {
            entries: [
              {
                id: suite.TemplateId,
                term: suite.TermApplied,
                category: suite.CategoryLore,
                aliases: [],
                definition: suite.EmptyText,
                deepNotes: suite.DeepApplied,
                knowledgeDomains: [...suite.DomainsArcaneRuins],
                knownBy: [],
                secretNotes: suite.EmptyText,
                alwaysActive: false,
              },
            ],
            defaults: {},
            warnings: [],
            errors: [],
          },
        }),
        generateGlossary: async (payload) => {
          generateCalls.push(payload);
          return [
            {
              term: suite.TermGenerated,
              category: suite.CategoryLore,
              aliases: [],
              definition: suite.EmptyText,
              deepNotes: suite.DeepGenerated,
              knowledgeDomains: [...suite.DomainsUnderworld],
              knownBy: [],
              secretNotes: suite.EmptyText,
              alwaysActive: false,
            },
          ];
        },
        createWorldTemplate: async (payload) => {
          savedWorldPayloads.push(payload);
          WorldTemplate.validateInput(payload);
          return { template: { id: suite.SavedTemplateId, ...payload } };
        },
      },
      onDraftMutated: () => {},
      onRerender: () => {
        worldSection.render(container, draft);
      },
      onAlert: () => {},
      isOpen: () => true,
    });

    try {
      worldSection.render(container, draft);
      container.querySelector(suite.WtLoadToggle).click();
      await waitUntil(() => container.querySelector(`${suite.WtPickPrefix}${suite.TemplateId}`) !== null);
      container.querySelector(`${suite.WtPickPrefix}${suite.TemplateId}`).click();
      await waitUntil(() => container.querySelector(suite.WtApplyBtn) !== null);
      container.querySelector(suite.WtApplyBtn).click();
      await waitUntil(() => draft.world.glossary.length === suite.One);

      assert.equal(draft.world.glossary[suite.Zero].definition, suite.EmptyText);
      assert.equal(draft.world.glossary[suite.Zero].deepNotes, suite.DeepApplied);
      assert.deepEqual(draft.world.glossary[suite.Zero].knowledgeDomains, [...suite.DomainsArcaneRuins]);
      assert.deepEqual(draft.world.glossary[suite.Zero].knownBy, []);

      container.querySelector(suite.GenerateBtn).click();
      await waitUntil(() => draft.world.glossary.length === suite.Two);

      assert.equal(generateCalls[suite.Zero].existingEntries[suite.Zero].deepNotes, suite.DeepApplied);
      assert.deepEqual(
        generateCalls[suite.Zero].existingEntries[suite.Zero].knowledgeDomains,
        [...suite.DomainsArcaneRuins],
      );
      assert.equal(draft.world.glossary[suite.One].definition, suite.EmptyText);
      assert.equal(draft.world.glossary[suite.One].deepNotes, suite.DeepGenerated);
      assert.deepEqual(draft.world.glossary[suite.One].knowledgeDomains, [...suite.DomainsUnderworld]);
      assert.deepEqual(draft.world.glossary[suite.One].knownBy, []);

      container.querySelector(suite.WtSaveToggle).click();
      const saveNameInput = container.querySelector(suite.WtSaveName);
      saveNameInput.value = suite.SavedTemplateName;
      saveNameInput.dispatchEvent({ type: Fixtures.InputEvent, target: saveNameInput });
      container.querySelector(suite.WtSaveSubmit).click();
      await waitUntil(() => savedWorldPayloads.length === suite.One);

      assert.equal(savedWorldPayloads[suite.Zero].entries.length, suite.Two);
      assert.equal(savedWorldPayloads[suite.Zero].entries[suite.Zero].definition, suite.EmptyText);
      assert.equal(savedWorldPayloads[suite.Zero].entries[suite.Zero].deepNotes, suite.DeepApplied);
      assert.deepEqual(
        savedWorldPayloads[suite.Zero].entries[suite.Zero].knowledgeDomains,
        [...suite.DomainsArcaneRuins],
      );
      assert.equal(savedWorldPayloads[suite.Zero].entries[suite.One].deepNotes, suite.DeepGenerated);
      assert.deepEqual(
        savedWorldPayloads[suite.Zero].entries[suite.One].knowledgeDomains,
        [...suite.DomainsUnderworld],
      );
    } finally {
      worldSection.destroy();
    }
  });

  it('Task 2 relational knowledge: supports optional about on knowledge entries across BuilderDraftState, CharacterEditorView Builder mode, Save to Library, and SqliteStore launch', async () => {
    const suite = Object.freeze({
      Zero: 0,
      One: 1,
      Two: 2,
      MaxAboutLength: 60,
      OverMaxAboutLength: 61,
      EmptyText: '',
      RepeatChar: 'a',
      CampaignTitle: 'Knowledge Builder Campaign',
      AstorionName: 'Astorion',
      AstorionSlug: 'astorion',
      KindKnowledge: 'knowledge',
      KindRelationship: 'relationship',
      TopicSilverSkin: 'Silver-Skin',
      TopicPadded: '  Silver-Skin  ',
      TopicInvalid: 'bad<tag>',
      TopicPunctuation: '---',
      TextWithTopic: 'Knows the brooch channels storm magic.',
      TextSecondSameTopic: 'Also suspects its twin sits in the vault.',
      TextNoTopic: 'Knows the city gates lock after curfew.',
      ExpectedTopicLabel: 'Topic or person (optional)',
      SaveLabel: 'Astorion Card',
      AttrAriaRequired: 'aria-required',
      Selector: Object.freeze({
        SectionBasics: '#char-editor-section-btn-basics',
        AddLoreBtn: '#char-editor-add-lorebook-btn',
        LoreKindPrefix: '#char-editor-lore-kind-',
        LoreAboutPrefix: '#char-editor-lore-about-',
        LoreTextPrefix: '#char-editor-lore-text-',
        SaveBtn: '#char-editor-save-btn',
        SaveLibToggle: '#char-save-library-toggle',
        SaveLibForm: '#char-save-library-form',
        SaveLibLabel: '#char-save-library-label',
        FieldLabel: '.field-label',
        RequiredMarker: '.required-marker',
        OptionTag: 'option',
      }),
    });

    const badTopicDraft = BuilderDraftState.createEmptyDraft();
    badTopicDraft.scenario.title = suite.CampaignTitle;
    const badMember = BuilderDraftState.createEmptyCharacter({ isPlayer: false });
    badMember.name = suite.AstorionName;
    badMember.slug = suite.AstorionSlug;
    badMember.lorebookEntries = [
      { kind: suite.KindKnowledge, about: suite.TopicInvalid, text: suite.TextWithTopic },
    ];
    badTopicDraft.cast.push(badMember);
    assert.equal(BuilderDraftState.validateFullDraft(badTopicDraft).valid, false);

    badMember.lorebookEntries = [
      {
        kind: suite.KindKnowledge,
        about: suite.RepeatChar.repeat(suite.OverMaxAboutLength),
        text: suite.TextWithTopic,
      },
    ];
    assert.equal(BuilderDraftState.validateFullDraft(badTopicDraft).valid, false);

    badMember.lorebookEntries = [
      { kind: suite.KindKnowledge, about: suite.TopicPunctuation, text: suite.TextWithTopic },
    ];
    assert.equal(BuilderDraftState.validateFullDraft(badTopicDraft).valid, false);

    const { documentRef, createShellRoot } = createFakeDom();
    const root = createShellRoot();
    const editorContainer = root.querySelector(Fixtures.Selector.CharacterEditorView);
    const modalRoot = root.querySelector(Fixtures.Selector.ModalRoot);
    const confirmModal = new ConfirmModal({ modalRoot, documentRef });
    const draft = BuilderDraftState.createEmptyDraft();
    draft.scenario.title = suite.CampaignTitle;
    const castMember = BuilderDraftState.createEmptyCharacter({ isPlayer: false });
    castMember.name = suite.AstorionName;
    castMember.slug = suite.AstorionSlug;
    draft.cast.push(castMember);

    const savedTemplatePayloads = [];
    const savedDrafts = [];
    const editor = new CharacterEditorView({
      container: editorContainer,
      documentRef,
      confirmModal,
      api: {
        createCharacterTemplate: async (payload) => {
          savedTemplatePayloads.push(payload);
          return { characterTemplate: { id: suite.AstorionSlug, ...payload } };
        },
      },
      onSaved: (nextDraft) => {
        savedDrafts.push(nextDraft);
        draft.cast[suite.Zero] = nextDraft;
      },
      onCancel: () => {},
    });

    editor.open({
      sourceMode: CharacterEditorView.Mode.Builder,
      initialSection: CharacterEditorView.Section.Lorebook,
      draftTarget: { kind: Fixtures.RoleCast, index: suite.Zero, isNew: false },
      characterDraft: castMember,
      campaignTitle: suite.CampaignTitle,
    });

    editorContainer.querySelector(suite.Selector.AddLoreBtn).click();
    const kindSelect = editorContainer.querySelector(`${suite.Selector.LoreKindPrefix}${suite.Zero}`);
    const kindValues = kindSelect.querySelectorAll(suite.Selector.OptionTag).map((opt) => opt.value);
    assert.equal(kindValues.includes(suite.KindRelationship), false);

    kindSelect.value = suite.KindKnowledge;
    kindSelect.dispatchEvent({ type: Fixtures.ChangeEvent, target: kindSelect });
    const knowledgeAbout = editorContainer.querySelector(`${suite.Selector.LoreAboutPrefix}${suite.Zero}`);
    assert.notEqual(knowledgeAbout, null);
    assert.equal(knowledgeAbout.required, false);
    assert.equal(knowledgeAbout.getAttribute(suite.AttrAriaRequired), null);
    assert.equal(knowledgeAbout.maxLength, suite.MaxAboutLength);
    const topicLabel = editorContainer
      .querySelectorAll(suite.Selector.FieldLabel)
      .find((label) => label.textContent.includes(suite.ExpectedTopicLabel));
    assert.notEqual(topicLabel, undefined);
    assert.equal(topicLabel.querySelector(suite.Selector.RequiredMarker), null);

    knowledgeAbout.value = suite.TopicInvalid;
    knowledgeAbout.dispatchEvent({ type: Fixtures.InputEvent, target: knowledgeAbout });
    const textInputBad = editorContainer.querySelector(`${suite.Selector.LoreTextPrefix}${suite.Zero}`);
    textInputBad.value = suite.TextWithTopic;
    textInputBad.dispatchEvent({ type: Fixtures.InputEvent, target: textInputBad });
    editorContainer.querySelector(suite.Selector.SaveBtn).click();
    assert.equal(savedDrafts.length, suite.Zero);
    assert.equal(
      editorContainer.querySelector(`${suite.Selector.LoreAboutPrefix}${suite.Zero}`).getAttribute(Fixtures.AriaInvalid),
      Fixtures.TrueStr,
    );

    const aboutWithTopic = editorContainer.querySelector(`${suite.Selector.LoreAboutPrefix}${suite.Zero}`);
    aboutWithTopic.value = suite.TopicPadded;
    aboutWithTopic.dispatchEvent({ type: Fixtures.InputEvent, target: aboutWithTopic });

    editorContainer.querySelector(suite.Selector.AddLoreBtn).click();
    const kindOne = editorContainer.querySelector(`${suite.Selector.LoreKindPrefix}${suite.One}`);
    kindOne.value = suite.KindKnowledge;
    kindOne.dispatchEvent({ type: Fixtures.ChangeEvent, target: kindOne });
    const aboutOne = editorContainer.querySelector(`${suite.Selector.LoreAboutPrefix}${suite.One}`);
    aboutOne.value = suite.TopicSilverSkin;
    aboutOne.dispatchEvent({ type: Fixtures.InputEvent, target: aboutOne });
    const textOne = editorContainer.querySelector(`${suite.Selector.LoreTextPrefix}${suite.One}`);
    textOne.value = suite.TextSecondSameTopic;
    textOne.dispatchEvent({ type: Fixtures.InputEvent, target: textOne });

    editorContainer.querySelector(suite.Selector.AddLoreBtn).click();
    const kindTwo = editorContainer.querySelector(`${suite.Selector.LoreKindPrefix}${suite.Two}`);
    kindTwo.value = suite.KindKnowledge;
    kindTwo.dispatchEvent({ type: Fixtures.ChangeEvent, target: kindTwo });
    const textTwo = editorContainer.querySelector(`${suite.Selector.LoreTextPrefix}${suite.Two}`);
    textTwo.value = suite.TextNoTopic;
    textTwo.dispatchEvent({ type: Fixtures.InputEvent, target: textTwo });

    editorContainer.querySelector(suite.Selector.SectionBasics).click();
    editorContainer.querySelector(suite.Selector.SaveLibToggle).click();
    const saveLibLabel = editorContainer.querySelector(suite.Selector.SaveLibLabel);
    saveLibLabel.value = suite.SaveLabel;
    saveLibLabel.dispatchEvent({ type: Fixtures.InputEvent, target: saveLibLabel });
    const saveLibForm = editorContainer.querySelector(suite.Selector.SaveLibForm);
    saveLibForm.dispatchEvent({ type: Fixtures.SubmitEvent, target: saveLibForm, preventDefault: () => {} });
    await waitUntil(() => savedTemplatePayloads.length === suite.One);
    assert.deepEqual(savedTemplatePayloads[suite.Zero].lorebookEntries, [
      { kind: suite.KindKnowledge, about: suite.TopicSilverSkin, text: suite.TextWithTopic },
      { kind: suite.KindKnowledge, about: suite.TopicSilverSkin, text: suite.TextSecondSameTopic },
      { kind: suite.KindKnowledge, about: null, text: suite.TextNoTopic },
    ]);

    editorContainer.querySelector(suite.Selector.SaveBtn).click();
    await waitUntil(() => savedDrafts.length === suite.One);
    assert.deepEqual(draft.cast[suite.Zero].lorebookEntries, [
      { kind: suite.KindKnowledge, about: suite.TopicSilverSkin, text: suite.TextWithTopic },
      { kind: suite.KindKnowledge, about: suite.TopicSilverSkin, text: suite.TextSecondSameTopic },
      { kind: suite.KindKnowledge, about: null, text: suite.TextNoTopic },
    ]);

    const validation = BuilderDraftState.validateFullDraft(draft);
    assert.equal(validation.valid, true);
    const wizardPayload = BuilderDraftState.toWizardPayload(draft);
    assert.deepEqual(wizardPayload.cast[suite.Zero].lorebookEntries, [
      { kind: suite.KindKnowledge, about: suite.TopicSilverSkin, text: suite.TextWithTopic },
      { kind: suite.KindKnowledge, about: suite.TopicSilverSkin, text: suite.TextSecondSameTopic },
      { kind: suite.KindKnowledge, about: null, text: suite.TextNoTopic },
    ]);

    const store = new SqliteStore(Fixtures.MemoryDbPath);
    try {
      const created = store.createCampaignFromWizard(wizardPayload);
      const createdAstorion = created.characters.find((character) => character.slug === suite.AstorionSlug);
      const entriesPage = store.listCardEntries(created.campaign.id, createdAstorion.id, {});
      assert.equal(entriesPage.items.length, draft.cast[suite.Zero].lorebookEntries.length);
      assert.deepEqual(
        entriesPage.items.map((entry) => ({ kind: entry.kind, aboutName: entry.aboutName, text: entry.text })),
        [
          { kind: suite.KindKnowledge, aboutName: suite.TopicSilverSkin, text: suite.TextWithTopic },
          { kind: suite.KindKnowledge, aboutName: suite.TopicSilverSkin, text: suite.TextSecondSameTopic },
          { kind: suite.KindKnowledge, aboutName: null, text: suite.TextNoTopic },
        ],
      );
    } finally {
      store.close();
      editor.destroy();
    }
  });

  it('edits scenario.visualStyle in BuilderScenarioSection, validates bounds, and persists through from-wizard launch', async () => {
    const visualSuite = Object.freeze({
      Zero: 0,
      One: 1,
      OverCustomLimit: 501,
      PresetDarkOil: 'dark_oil',
      PresetInvalid: 'neon_glitch',
      AspectPortrait: '3:4',
      AspectInvalid: '21:9',
      CustomStyleNotes: 'Muted candlelit chiaroscuro, parchment grain',
      NulCustomStyle: 'bad\0style',
      RepeatChar: 'x',
      CampaignTitle: 'Lantern Court',
      OpeningLocation: 'Glass Conservatory',
      SelectPreset: '#builder-visual-style-preset',
      SelectAspect: '#builder-visual-aspect-ratio',
      InputCustom: '#builder-visual-custom-style',
      ChangeEvent: 'change',
      InputEvent: 'input',
      DivTag: 'div',
    });

    const env = createFakeDom();
    const container = env.documentRef.createElement(visualSuite.DivTag);
    env.documentRef.body.append(container);
    const draft = BuilderDraftState.createEmptyDraft();
    draft.scenario.title = visualSuite.CampaignTitle;
    draft.opening.location = visualSuite.OpeningLocation;
    let mutatedCount = visualSuite.Zero;

    const scenarioSection = new BuilderScenarioSection({
      documentRef: env.documentRef,
      api: { generateScenario: async () => ({}) },
      getCatalog: () => null,
      onDraftMutated: () => {
        mutatedCount += visualSuite.One;
      },
      onRerender: () => {
        scenarioSection.render(container, draft);
      },
      onAlert: () => {},
      isOpenCheck: () => true,
    });

    try {
      scenarioSection.render(container, draft);
      const presetSelect = container.querySelector(visualSuite.SelectPreset);
      const aspectSelect = container.querySelector(visualSuite.SelectAspect);
      const customInput = container.querySelector(visualSuite.InputCustom);
      assert.notEqual(presetSelect, null);
      assert.notEqual(aspectSelect, null);
      assert.notEqual(customInput, null);

      presetSelect.value = visualSuite.PresetDarkOil;
      presetSelect.dispatchEvent({ type: visualSuite.ChangeEvent, target: presetSelect });
      aspectSelect.value = visualSuite.AspectPortrait;
      aspectSelect.dispatchEvent({ type: visualSuite.ChangeEvent, target: aspectSelect });
      customInput.value = visualSuite.CustomStyleNotes;
      customInput.dispatchEvent({ type: visualSuite.InputEvent, target: customInput });

      assert.equal(mutatedCount, visualSuite.One + visualSuite.One + visualSuite.One);
      assert.deepEqual(draft.scenario.visualStyle, {
        stylePreset: visualSuite.PresetDarkOil,
        customStyle: visualSuite.CustomStyleNotes,
        aspectRatio: visualSuite.AspectPortrait,
      });

      const normalized = BuilderDraftState.normalizeDraft(draft);
      assert.deepEqual(normalized.scenario.visualStyle, draft.scenario.visualStyle);

      const validCheck = BuilderDraftState.validateFullDraft(draft);
      assert.equal(validCheck.valid, true);

      const wizardPayload = BuilderDraftState.toWizardPayload(draft);
      assert.deepEqual(wizardPayload.visualStyle, {
        stylePreset: visualSuite.PresetDarkOil,
        customStyle: visualSuite.CustomStyleNotes,
        aspectRatio: visualSuite.AspectPortrait,
      });

      const store = new SqliteStore(Fixtures.MemoryDbPath);
      try {
        const created = store.createCampaignFromWizard(wizardPayload);
        assert.deepEqual(created.campaign.visualStyle, {
          stylePreset: visualSuite.PresetDarkOil,
          customStyle: visualSuite.CustomStyleNotes,
          aspectRatio: visualSuite.AspectPortrait,
        });
      } finally {
        store.close();
      }

      const invalidDraft = BuilderDraftState.normalizeDraft(draft);
      invalidDraft.scenario.visualStyle.stylePreset = visualSuite.PresetInvalid;
      invalidDraft.scenario.visualStyle.aspectRatio = visualSuite.AspectInvalid;
      invalidDraft.scenario.visualStyle.customStyle = visualSuite.NulCustomStyle;
      const badCheck = BuilderDraftState.validateFullDraft(invalidDraft);
      assert.equal(badCheck.valid, false);
      assert.ok(badCheck.errors.some((err) => err.fieldId === BuilderDraftState.FieldIds.VisualStylePreset));
      assert.ok(badCheck.errors.some((err) => err.fieldId === BuilderDraftState.FieldIds.VisualStyleAspect));
      assert.ok(badCheck.errors.some((err) => err.fieldId === BuilderDraftState.FieldIds.VisualStyleCustom));

      invalidDraft.scenario.visualStyle.customStyle = visualSuite.RepeatChar.repeat(visualSuite.OverCustomLimit);
      const longCheck = BuilderDraftState.validateFullDraft(invalidDraft);
      assert.equal(longCheck.valid, false);
      assert.ok(longCheck.errors.some((err) => err.fieldId === BuilderDraftState.FieldIds.VisualStyleCustom));
    } finally {
      scenarioSection.destroy();
    }
  });

  it('shows the Reply Length help line under the control', () => {
    const hintSuite = Object.freeze({
      Zero: 0,
      One: 1,
      SelectReplyLength: '#builder-scenario-reply-length',
      HintSelector: '.field-hint',
      HintText: 'The most a turn may run. The Director decides each turn how much the moment needs.',
      DivTag: 'div',
    });

    const env = createFakeDom();
    const container = env.documentRef.createElement(hintSuite.DivTag);
    env.documentRef.body.append(container);
    const draft = BuilderDraftState.createEmptyDraft();
    const scenarioSection = new BuilderScenarioSection({
      documentRef: env.documentRef,
      api: { generateScenario: async () => ({}) },
      getCatalog: () => null,
      onDraftMutated: () => {},
      onRerender: () => {},
      onAlert: () => {},
      isOpenCheck: () => true,
    });

    try {
      for (let renderPass = hintSuite.Zero; renderPass <= hintSuite.One; renderPass += hintSuite.One) {
        scenarioSection.render(container, draft);
        const replyLengthSelect = container.querySelector(hintSuite.SelectReplyLength);
        const fieldChildren = replyLengthSelect.parentNode.children;
        const shownHints = container
          .querySelectorAll(hintSuite.HintSelector)
          .filter((hint) => hint.textContent === hintSuite.HintText);
        assert.equal(shownHints.length, hintSuite.One);
        assert.equal(shownHints[hintSuite.Zero].parentNode, replyLengthSelect.parentNode);
        assert.equal(fieldChildren.indexOf(shownHints[hintSuite.Zero]) > fieldChildren.indexOf(replyLengthSelect), true);
      }
    } finally {
      scenarioSection.destroy();
    }
  });

  it('Task 2: BuilderCharactersSection + CharacterEditorView preserve presetRelationships across AI generate, Library load, and Save-to-Library', async () => {
    const suite = Object.freeze({
      Zero: 0,
      One: 1,
      Two: 2,
      Title: 'Preset Preservation Campaign',
      GenCastName: 'Tralliska the Gray',
      GenCastSlug: 'tralliska',
      GenTargetName: 'Frost Stormcrown',
      GenBond: 'Sworn brother and sister after a past romance.',
      GenTemp: 'Guarded warmth by the hearth.',
      LibTemplateId: 'tpl-preset-cast-1',
      LibTemplateLabel: 'Sylphira (Library)',
      LibCastName: 'Sylphira',
      LibCastSlug: 'sylphira',
      LibTargetName: 'Taryn',
      LibBond: 'Uneasy truce forged under siege.',
      LibFacetText: 'Respects Taryn under pressure.',
      LibMilestoneSummary: 'Shared the seal key in the archive.',
      SavedLabel: 'Tralliska Saved With Presets',
      DivTag: 'div',
      Selector: Object.freeze({
        CastAiToggle: '#builder-cast-ai-toggle',
        GenerateCastBtn: '#builder-generate-cast-btn',
        CastLibraryToggle: '#builder-cast-library-toggle',
        PickLibTemplate: '#builder-library-pick-cast-tpl-preset-cast-1',
        CastEditZero: '#builder-cast-edit-0',
        SaveLibToggle: '#char-save-library-toggle',
        SaveLibForm: '#char-save-library-form',
        SaveLibLabel: '#char-save-library-label',
      }),
    });

    const env = createFakeDom();
    const container = env.documentRef.createElement(suite.DivTag);
    const editorContainer = env.documentRef.createElement(suite.DivTag);
    const modalRoot = env.documentRef.createElement(suite.DivTag);
    env.documentRef.body.append(container, editorContainer, modalRoot);
    const confirmModal = new ConfirmModal({ modalRoot, documentRef: env.documentRef });
    const draft = BuilderDraftState.createEmptyDraft();
    draft.scenario.title = suite.Title;

    const savedTemplatePayloads = [];
    const libraryTemplate = {
      id: suite.LibTemplateId,
      role: Fixtures.RoleCast,
      label: suite.LibTemplateLabel,
      name: suite.LibCastName,
      slug: suite.LibCastSlug,
      aliases: [],
      tier: BuilderDraftState.Tier.Main,
      avatarToken: Fixtures.CastTemplateToken,
      avatarInitials: Fixtures.Empty,
      hasAvatar: false,
      avatarUpdatedAt: null,
      card: {},
      lorebookEntries: [],
      presetRelationships: [
        {
          toLabel: suite.LibTargetName,
          bond: suite.LibBond,
          temperature: Fixtures.Empty,
          visibility: BuilderDraftState.RelationshipVisibility.Hidden,
          pinned: true,
          facets: [
            {
              kind: BuilderDraftState.RelationshipFacetKind.Respects,
              text: suite.LibFacetText,
              strength: BuilderDraftState.RelationshipFacetStrength.Steady,
              visibility: BuilderDraftState.RelationshipVisibility.Hidden,
              pinned: true,
            },
          ],
          milestones: [
            {
              summary: suite.LibMilestoneSummary,
              weight: BuilderDraftState.RelationshipMilestoneWeight.Core,
              day: suite.One,
              sceneNumber: suite.One,
              turnSeq: suite.Zero,
              visibility: BuilderDraftState.RelationshipVisibility.Hidden,
              pinned: true,
            },
          ],
        },
      ],
    };

    const mockApi = {
      generateCharacter: async () => ({
        name: suite.GenCastName,
        slug: suite.GenCastSlug,
        aliases: [],
        card: {},
        lorebookEntries: [],
        presetRelationships: [
          {
            toLabel: suite.GenTargetName,
            bond: suite.GenBond,
            temperature: suite.GenTemp,
            visibility: BuilderDraftState.RelationshipVisibility.Hidden,
            pinned: true,
            facets: [],
            milestones: [],
          },
        ],
      }),
      listCharacterTemplates: async () => ({
        items: [libraryTemplate],
        total: suite.One,
        nextCursor: null,
      }),
      getCharacterTemplate: async () => ({ characterTemplate: libraryTemplate }),
      createCharacterTemplate: async (payload) => {
        savedTemplatePayloads.push(payload);
        return { characterTemplate: { id: Fixtures.DraftIdDup, ...payload } };
      },
    };

    const editor = new CharacterEditorView({
      container: editorContainer,
      documentRef: env.documentRef,
      api: mockApi,
      confirmModal,
    });

    const charsSection = new BuilderCharactersSection({
      documentRef: env.documentRef,
      api: mockApi,
      onDraftMutated: () => {},
      onRerender: () => {
        charsSection.renderCast(container, draft);
      },
      onAlert: () => {},
      onEditCharacter: ({ kind, index, isNew, characterDraft }) => {
        editor.open({
          sourceMode: CharacterEditorView.Mode.Builder,
          draftTarget: { kind, index, isNew },
          characterDraft,
          campaignTitle: suite.Title,
        });
      },
      isOpenCheck: () => true,
    });

    try {
      charsSection.renderCast(container, draft);
      container.querySelector(suite.Selector.CastAiToggle).click();
      container.querySelector(suite.Selector.GenerateCastBtn).click();
      await waitUntil(() => draft.cast.length === suite.One);
      assert.equal(draft.cast[suite.Zero].presetRelationships.length, suite.One);
      assert.equal(draft.cast[suite.Zero].presetRelationships[suite.Zero].toLabel, suite.GenTargetName);
      assert.equal(draft.cast[suite.Zero].presetRelationships[suite.Zero].bond, suite.GenBond);
      assert.equal(draft.cast[suite.Zero].presetRelationships[suite.Zero].temperature, suite.GenTemp);

      container.querySelector(suite.Selector.CastLibraryToggle).click();
      await waitUntil(() => container.querySelector(suite.Selector.PickLibTemplate) !== null);
      container.querySelector(suite.Selector.PickLibTemplate).click();
      await waitUntil(() => draft.cast.length === suite.Two);
      assert.equal(draft.cast[suite.One].presetRelationships.length, suite.One);
      assert.equal(draft.cast[suite.One].presetRelationships[suite.Zero].toLabel, suite.LibTargetName);
      assert.equal(draft.cast[suite.One].presetRelationships[suite.Zero].facets.length, suite.One);
      assert.equal(draft.cast[suite.One].presetRelationships[suite.Zero].milestones.length, suite.One);

      container.querySelector(suite.Selector.CastEditZero).click();
      editorContainer.querySelector(suite.Selector.SaveLibToggle).click();
      const saveLabelInput = editorContainer.querySelector(suite.Selector.SaveLibLabel);
      saveLabelInput.value = suite.SavedLabel;
      saveLabelInput.dispatchEvent({ type: Fixtures.InputEvent, target: saveLabelInput });
      const saveLibForm = editorContainer.querySelector(suite.Selector.SaveLibForm);
      saveLibForm.dispatchEvent({ type: Fixtures.SubmitEvent, target: saveLibForm, preventDefault: () => {} });
      await waitUntil(() => savedTemplatePayloads.length === suite.One);
      assert.equal(savedTemplatePayloads[suite.Zero].presetRelationships.length, suite.One);
      assert.equal(savedTemplatePayloads[suite.Zero].presetRelationships[suite.Zero].toLabel, suite.GenTargetName);
      assert.equal(savedTemplatePayloads[suite.Zero].presetRelationships[suite.Zero].bond, suite.GenBond);
      assert.equal(savedTemplatePayloads[suite.Zero].presetRelationships[suite.Zero].temperature, suite.GenTemp);
    } finally {
      editor.destroy();
      charsSection.destroy();
    }
  });

  it('Task 6 Step 2B: CharacterEditorView Builder mode mounts RelationshipsSection Draft adapter editing presetRelationships and converts legacy relationship lorebook on import', async () => {
    const suite = Object.freeze({
      Zero: 0,
      One: 1,
      Two: 2,
      LegacyRelKind: 'relationship',
      LegacyTarget: 'Old Rowan',
      LegacyBond: 'Distrusts Old Rowan after the toll gate ambush.',
      CastName: 'Lysandra',
      CastSlug: 'lysandra',
      NewTarget: 'Warden Garrow',
      NewBond: 'Respects his discipline at the northern bridge.',
      NewTemp: 'Cautious since yesterday.',
      FacetKind: 'trusts',
      FacetStrength: 'deep',
      FacetText: 'Counts on him when blades are drawn.',
      MilestoneSummary: 'Held the eastern watch together through the storm.',
      MilestoneWeight: 'core',
      Selector: Object.freeze({
        RelAddBtn: '#char-rel-add-btn',
        RelForm: '#char-rel-form',
        RelTo: '#char-rel-to',
        RelBond: '#char-rel-bond',
        RelTemp: '#char-rel-temperature',
        RelToggle: '#char-rel-toggle-1',
        FacetAddBtn: '#char-rel-facet-add-1',
        FacetKind: '#char-rel-kind',
        FacetStrength: '#char-rel-strength',
        FacetText: '#char-rel-text',
        MilestoneAddBtn: '#char-rel-milestone-add-1',
        MilestoneSummary: '#char-rel-summary-input',
        MilestoneWeight: '#char-rel-weight',
        SaveBtn: '#char-editor-save-btn',
        ToggleBar: '.world-state-toggle-bar',
        ActionsEnd: '.action-row-end',
        ButtonTag: 'button',
      }),
      CancelLabel: 'Cancel',
      SaveLabel: 'Save',
      DivTag: 'div',
      SubmitEvent: 'submit',
    });

    const normalizedLegacy = BuilderDraftState.normalizeDraft({
      cast: [
        {
          name: suite.CastName,
          slug: suite.CastSlug,
          lorebookEntries: [
            { kind: suite.LegacyRelKind, about: suite.LegacyTarget, text: suite.LegacyBond },
          ],
        },
      ],
    });
    assert.equal(normalizedLegacy.cast[suite.Zero].lorebookEntries.length, suite.Zero);
    assert.equal(normalizedLegacy.cast[suite.Zero].presetRelationships.length, suite.One);
    assert.equal(normalizedLegacy.cast[suite.Zero].presetRelationships[suite.Zero].toLabel, suite.LegacyTarget);
    assert.equal(normalizedLegacy.cast[suite.Zero].presetRelationships[suite.Zero].bond, suite.LegacyBond);

    const { documentRef } = createFakeDom();
    const container = documentRef.createElement(suite.DivTag);
    const modalRoot = documentRef.createElement(suite.DivTag);
    documentRef.body.append(container, modalRoot);
    const confirmModal = new ConfirmModal({ modalRoot, documentRef });
    let savedCount = suite.Zero;
    const editor = new CharacterEditorView({
      container,
      documentRef,
      confirmModal,
      api: {},
      onSaved: (nextDraft) => {
        normalizedLegacy.cast[suite.Zero] = nextDraft;
        savedCount += suite.One;
      },
    });

    try {
      editor.open({
        sourceMode: CharacterEditorView.Mode.Builder,
        initialSection: CharacterEditorView.Section.Relationships,
        draftTarget: { kind: Fixtures.RoleCast, index: suite.Zero, isNew: false },
        characterDraft: normalizedLegacy.cast[suite.Zero],
      });

      container.querySelector(suite.Selector.RelAddBtn).click();
      const rootForm = container.querySelector(suite.Selector.RelForm);
      assert.notEqual(rootForm, null);
      assert.equal(rootForm.children[suite.One].className, suite.Selector.ToggleBar.slice(suite.One));
      const footerButtons = rootForm.querySelector(suite.Selector.ActionsEnd).querySelectorAll(suite.Selector.ButtonTag);
      assert.deepEqual(footerButtons.map((btn) => btn.textContent), [suite.CancelLabel, suite.SaveLabel]);

      const toInput = container.querySelector(suite.Selector.RelTo);
      toInput.value = suite.NewTarget;
      toInput.dispatchEvent({ type: Fixtures.InputEvent, target: toInput });
      const bondInput = container.querySelector(suite.Selector.RelBond);
      bondInput.value = suite.NewBond;
      bondInput.dispatchEvent({ type: Fixtures.InputEvent, target: bondInput });
      const tempInput = container.querySelector(suite.Selector.RelTemp);
      tempInput.value = suite.NewTemp;
      tempInput.dispatchEvent({ type: Fixtures.InputEvent, target: tempInput });
      rootForm.dispatchEvent({ type: suite.SubmitEvent, target: rootForm, preventDefault: () => {} });

      container.querySelector(suite.Selector.RelToggle).click();
      container.querySelector(suite.Selector.FacetAddBtn).click();
      const facetKind = container.querySelector(suite.Selector.FacetKind);
      facetKind.value = suite.FacetKind;
      facetKind.dispatchEvent({ type: Fixtures.ChangeEvent, target: facetKind });
      const facetStrength = container.querySelector(suite.Selector.FacetStrength);
      facetStrength.value = suite.FacetStrength;
      facetStrength.dispatchEvent({ type: Fixtures.ChangeEvent, target: facetStrength });
      const facetText = container.querySelector(suite.Selector.FacetText);
      facetText.value = suite.FacetText;
      facetText.dispatchEvent({ type: Fixtures.InputEvent, target: facetText });
      const facetForm = container.querySelector(suite.Selector.RelForm);
      facetForm.dispatchEvent({ type: suite.SubmitEvent, target: facetForm, preventDefault: () => {} });

      container.querySelector(suite.Selector.MilestoneAddBtn).click();
      const milestoneSummary = container.querySelector(suite.Selector.MilestoneSummary);
      milestoneSummary.value = suite.MilestoneSummary;
      milestoneSummary.dispatchEvent({ type: Fixtures.InputEvent, target: milestoneSummary });
      const milestoneWeight = container.querySelector(suite.Selector.MilestoneWeight);
      milestoneWeight.value = suite.MilestoneWeight;
      milestoneWeight.dispatchEvent({ type: Fixtures.ChangeEvent, target: milestoneWeight });
      const milestoneForm = container.querySelector(suite.Selector.RelForm);
      milestoneForm.dispatchEvent({ type: suite.SubmitEvent, target: milestoneForm, preventDefault: () => {} });

      container.querySelector(suite.Selector.SaveBtn).click();
      await waitUntil(() => savedCount === suite.One);

      assert.equal(normalizedLegacy.cast[suite.Zero].presetRelationships.length, suite.Two);
      assert.equal(normalizedLegacy.cast[suite.Zero].presetRelationships[suite.One].toLabel, suite.NewTarget);
      assert.equal(normalizedLegacy.cast[suite.Zero].presetRelationships[suite.One].temperature, suite.NewTemp);
      assert.equal(normalizedLegacy.cast[suite.Zero].presetRelationships[suite.One].facets.length, suite.One);
      assert.equal(normalizedLegacy.cast[suite.Zero].presetRelationships[suite.One].facets[suite.Zero].text, suite.FacetText);
      assert.equal(normalizedLegacy.cast[suite.Zero].presetRelationships[suite.One].milestones.length, suite.One);
      assert.equal(
        normalizedLegacy.cast[suite.Zero].presetRelationships[suite.One].milestones[suite.Zero].summary,
        suite.MilestoneSummary,
      );
    } finally {
      editor.destroy();
    }
  });

  it('Task 6 Fix Round 1 M1 & M4: Draft RelationshipsSection in CharacterEditorView uses single-line bond input, validates preset parity and strict Day/Scene, and BuilderCharactersSection keeps summary DOM IDs unique after remove + add', async () => {
    const suite = Object.freeze({
      Zero: 0,
      One: 1,
      Two: 2,
      Three: 3,
      SixHundredOne: 601,
      FourHundredOne: 401,
      DivTag: 'div',
      TextareaTag: 'TEXTAREA',
      AutoGrowWrapClass: 'auto-grow-wrap',
      ReplicatedValueAttr: 'data-replicated-value',
      SubmitEvent: 'submit',
      AlphaName: 'Alpha',
      AlphaSlug: 'alpha',
      BetaName: 'Beta',
      BetaSlug: 'beta',
      GammaName: 'Gamma',
      GammaSlug: 'gamma',
      ExistingTargetQuoted: '"Frost"',
      ExistingBond: 'Old watchmates.',
      DuplicateTargetSan: 'Frost-san',
      BareArticleTarget: 'The',
      BareHonorificTarget: '-san',
      ValidTarget: 'Sylphira',
      MultilineBond: 'Line one\nLine two',
      AngleBracketBond: 'Trusts <Frost>',
      ValidBond: 'Steadfast allies.',
      RepeatChar: 'a',
      BadFacetText: 'Holds <grudge>',
      ValidFacetText: 'Respects her calm under siege.',
      BadMilestoneSummary: 'Line one\nLine two',
      ValidMilestoneSummary: 'Shared the last ration at the wall.',
      FractionalDay: '1.5',
      ZeroDay: '0',
      NegativeScene: '-2',
      ValidDayText: '2',
      ValidSceneText: '3',
      Selector: Object.freeze({
        RelAdd: '#char-rel-add-btn',
        RelForm: '#char-rel-form',
        RelTo: '#char-rel-to',
        RelBond: '#char-rel-bond',
        RelToggleZero: '#char-rel-toggle-0',
        FacetAddZero: '#char-rel-facet-add-0',
        FacetText: '#char-rel-text',
        MilestoneAddZero: '#char-rel-milestone-add-0',
        MilestoneSummary: '#char-rel-summary-input',
        MilestoneDay: '#char-rel-day',
        MilestoneScene: '#char-rel-scene',
        SaveBtn: '#char-editor-save-btn',
        AlertDanger: '.inline-alert.is-danger',
        RemoveCastZero: '#builder-cast-remove-0',
        CastCardZero: '#builder-cast-card-0',
        CastCardOne: '#builder-cast-card-1',
        CastEditZero: '#builder-cast-edit-0',
        CastEditOne: '#builder-cast-edit-1',
      }),
    });

    const draft = BuilderDraftState.createEmptyDraft();
    const memberAlpha = BuilderDraftState.createEmptyCharacter({ isPlayer: false });
    memberAlpha.name = suite.AlphaName;
    memberAlpha.slug = suite.AlphaSlug;
    memberAlpha.presetRelationships = [
      {
        toLabel: suite.ExistingTargetQuoted,
        bond: suite.ExistingBond,
        temperature: Fixtures.Empty,
        visibility: BuilderDraftState.RelationshipVisibility.Hidden,
        pinned: true,
        facets: [],
        milestones: [],
      },
    ];
    const memberBeta = BuilderDraftState.createEmptyCharacter({ isPlayer: false });
    memberBeta.name = suite.BetaName;
    memberBeta.slug = suite.BetaSlug;
    draft.cast = [memberAlpha, memberBeta];

    const { documentRef } = createFakeDom();
    const container = documentRef.createElement(suite.DivTag);
    const editorContainer = documentRef.createElement(suite.DivTag);
    const modalRoot = documentRef.createElement(suite.DivTag);
    documentRef.body.append(container, editorContainer, modalRoot);
    const confirmModal = new ConfirmModal({ modalRoot, documentRef });
    let savedCount = suite.Zero;
    const editor = new CharacterEditorView({
      container: editorContainer,
      documentRef,
      confirmModal,
      api: {},
      onSaved: (nextDraft) => {
        draft.cast[suite.Zero] = nextDraft;
        savedCount += suite.One;
      },
    });
    const charsSection = new BuilderCharactersSection({
      documentRef,
      api: {
        listCharacterTemplates: async () => ({ items: [], total: suite.Zero, nextCursor: null }),
      },
      onDraftMutated: () => {},
      onRerender: () => {
        charsSection.renderCast(container, draft);
      },
      onAlert: () => {},
      isOpenCheck: () => true,
    });

    /**
     * @param {object} node
     * @param {Array<string>} collected
     * @returns {void}
     */
    const collectAllIds = (node, collected) => {
      if (typeof node?.id === typeof suite.DivTag && node.id.length > suite.Zero) {
        collected.push(node.id);
      }
      if (Array.isArray(node?.children)) {
        for (const childNode of node.children) {
          collectAllIds(childNode, collected);
        }
      }
    };

    try {
      editor.open({
        sourceMode: CharacterEditorView.Mode.Builder,
        initialSection: CharacterEditorView.Section.Relationships,
        draftTarget: { kind: Fixtures.RoleCast, index: suite.Zero, isNew: false },
        characterDraft: draft.cast[suite.Zero],
      });

      editorContainer.querySelector(suite.Selector.RelAdd).click();
      const bondInput = editorContainer.querySelector(suite.Selector.RelBond);
      assert.notEqual(bondInput, null);
      assert.equal(bondInput.tagName, suite.TextareaTag);
      assert.equal(bondInput.parentNode.className, suite.AutoGrowWrapClass);
      assert.equal(bondInput.parentNode.getAttribute(suite.ReplicatedValueAttr), Fixtures.Empty);

      const invalidRootCases = [
        { to: suite.DuplicateTargetSan, bond: suite.ValidBond },
        { to: suite.BareArticleTarget, bond: suite.ValidBond },
        { to: suite.BareHonorificTarget, bond: suite.ValidBond },
        { to: suite.ValidTarget, bond: suite.MultilineBond },
        { to: suite.ValidTarget, bond: suite.AngleBracketBond },
        { to: suite.ValidTarget, bond: suite.RepeatChar.repeat(suite.SixHundredOne) },
      ];
      for (const badCase of invalidRootCases) {
        const toField = editorContainer.querySelector(suite.Selector.RelTo);
        toField.value = badCase.to;
        toField.dispatchEvent({ type: Fixtures.InputEvent, target: toField });
        const bondField = editorContainer.querySelector(suite.Selector.RelBond);
        bondField.value = badCase.bond;
        bondField.dispatchEvent({ type: Fixtures.InputEvent, target: bondField });
        const rootForm = editorContainer.querySelector(suite.Selector.RelForm);
        rootForm.dispatchEvent({ type: suite.SubmitEvent, target: rootForm, preventDefault: () => {} });
        assert.notEqual(editorContainer.querySelector(suite.Selector.AlertDanger), null);
      }

      editorContainer.querySelector(suite.Selector.RelAdd).click();
      editorContainer.querySelector(suite.Selector.RelToggleZero).click();
      editorContainer.querySelector(suite.Selector.FacetAddZero).click();
      for (const badFacetText of [suite.BadFacetText, suite.RepeatChar.repeat(suite.FourHundredOne)]) {
        const facetInput = editorContainer.querySelector(suite.Selector.FacetText);
        facetInput.value = badFacetText;
        facetInput.dispatchEvent({ type: Fixtures.InputEvent, target: facetInput });
        const facetForm = editorContainer.querySelector(suite.Selector.RelForm);
        facetForm.dispatchEvent({ type: suite.SubmitEvent, target: facetForm, preventDefault: () => {} });
        assert.notEqual(editorContainer.querySelector(suite.Selector.AlertDanger), null);
      }
      const validFacetInput = editorContainer.querySelector(suite.Selector.FacetText);
      validFacetInput.value = suite.ValidFacetText;
      validFacetInput.dispatchEvent({ type: Fixtures.InputEvent, target: validFacetInput });
      const validFacetForm = editorContainer.querySelector(suite.Selector.RelForm);
      validFacetForm.dispatchEvent({ type: suite.SubmitEvent, target: validFacetForm, preventDefault: () => {} });

      editorContainer.querySelector(suite.Selector.MilestoneAddZero).click();
      const invalidMilestoneCases = [
        { summary: suite.ValidMilestoneSummary, day: suite.FractionalDay, scene: Fixtures.Empty },
        { summary: suite.ValidMilestoneSummary, day: suite.ZeroDay, scene: Fixtures.Empty },
        { summary: suite.ValidMilestoneSummary, day: Fixtures.Empty, scene: suite.NegativeScene },
        { summary: suite.BadMilestoneSummary, day: Fixtures.Empty, scene: Fixtures.Empty },
      ];
      for (const badMilestone of invalidMilestoneCases) {
        const summaryField = editorContainer.querySelector(suite.Selector.MilestoneSummary);
        summaryField.value = badMilestone.summary;
        summaryField.dispatchEvent({ type: Fixtures.InputEvent, target: summaryField });
        const dayField = editorContainer.querySelector(suite.Selector.MilestoneDay);
        dayField.value = badMilestone.day;
        dayField.dispatchEvent({ type: Fixtures.InputEvent, target: dayField });
        const sceneField = editorContainer.querySelector(suite.Selector.MilestoneScene);
        sceneField.value = badMilestone.scene;
        sceneField.dispatchEvent({ type: Fixtures.InputEvent, target: sceneField });
        const milestoneForm = editorContainer.querySelector(suite.Selector.RelForm);
        milestoneForm.dispatchEvent({ type: suite.SubmitEvent, target: milestoneForm, preventDefault: () => {} });
        assert.notEqual(editorContainer.querySelector(suite.Selector.AlertDanger), null);
      }

      const goodSummaryField = editorContainer.querySelector(suite.Selector.MilestoneSummary);
      goodSummaryField.value = suite.ValidMilestoneSummary;
      goodSummaryField.dispatchEvent({ type: Fixtures.InputEvent, target: goodSummaryField });
      const goodDayField = editorContainer.querySelector(suite.Selector.MilestoneDay);
      goodDayField.value = suite.ValidDayText;
      goodDayField.dispatchEvent({ type: Fixtures.InputEvent, target: goodDayField });
      const goodSceneField = editorContainer.querySelector(suite.Selector.MilestoneScene);
      goodSceneField.value = suite.ValidSceneText;
      goodSceneField.dispatchEvent({ type: Fixtures.InputEvent, target: goodSceneField });
      const goodMilestoneForm = editorContainer.querySelector(suite.Selector.RelForm);
      goodMilestoneForm.dispatchEvent({ type: suite.SubmitEvent, target: goodMilestoneForm, preventDefault: () => {} });

      editorContainer.querySelector(suite.Selector.SaveBtn).click();
      await waitUntil(() => savedCount === suite.One);
      assert.equal(draft.cast[suite.Zero].presetRelationships[suite.Zero].facets.length, suite.One);
      assert.equal(draft.cast[suite.Zero].presetRelationships[suite.Zero].milestones.length, suite.One);
      assert.equal(draft.cast[suite.Zero].presetRelationships[suite.Zero].milestones[suite.Zero].day, suite.Two);
      assert.equal(draft.cast[suite.Zero].presetRelationships[suite.Zero].milestones[suite.Zero].sceneNumber, suite.Three);

      charsSection.renderCast(container, draft);
      container.querySelector(suite.Selector.RemoveCastZero).click();
      const memberGamma = BuilderDraftState.createEmptyCharacter({ isPlayer: false });
      memberGamma.name = suite.GammaName;
      memberGamma.slug = suite.GammaSlug;
      draft.cast.push(memberGamma);
      charsSection.renderCast(container, draft);

      assert.notEqual(container.querySelector(suite.Selector.CastCardZero), null);
      assert.notEqual(container.querySelector(suite.Selector.CastCardOne), null);
      assert.notEqual(container.querySelector(suite.Selector.CastEditZero), null);
      assert.notEqual(container.querySelector(suite.Selector.CastEditOne), null);
      const renderedIds = [];
      collectAllIds(container, renderedIds);
      assert.equal(renderedIds.length, new Set(renderedIds).size);
    } finally {
      editor.destroy();
      charsSection.destroy();
    }
  });

  it('Task 6 Fix Round 2 L2-new: Draft RelationshipsSection milestone edit inside CharacterEditorView preserves existing turnSeq while new milestones default turnSeq to null', async () => {
    const suite = Object.freeze({
      Zero: 0,
      One: 1,
      Two: 2,
      TurnTwelve: 12,
      DivTag: 'div',
      AlphaName: 'Aurelia',
      AlphaSlug: 'aurelia',
      TargetName: 'Frost',
      BondText: 'Trusted harbor ally.',
      OriginalSummary: 'Pulled her out of the flooded cellar.',
      EditedSummary: 'Pulled her out of the flooded cellar and swore an oath.',
      AddedSummary: 'Shared watch on the western tower.',
      WeightCore: 'core',
      VisibilityPublic: 'public',
      TurnChipTwelve: 'Turn #12',
      SubmitEvent: 'submit',
      Selector: Object.freeze({
        RelToggleZero: '#char-rel-toggle-0',
        MilestoneEditZero: '#char-rel-milestone-edit-0-0',
        MilestoneAddZero: '#char-rel-milestone-add-0',
        MilestoneSummaryZero: '#char-rel-summary-input',
        RelFormZero: '#char-rel-form',
        SaveBtn: '#char-editor-save-btn',
      }),
    });

    const draft = BuilderDraftState.createEmptyDraft();
    const memberAlpha = BuilderDraftState.createEmptyCharacter({ isPlayer: false });
    memberAlpha.name = suite.AlphaName;
    memberAlpha.slug = suite.AlphaSlug;
    memberAlpha.presetRelationships = [
      {
        toLabel: suite.TargetName,
        bond: suite.BondText,
        temperature: Fixtures.Empty,
        visibility: suite.VisibilityPublic,
        pinned: true,
        facets: [],
        milestones: [
          {
            summary: suite.OriginalSummary,
            weight: suite.WeightCore,
            day: suite.Two,
            sceneNumber: suite.One,
            turnSeq: suite.TurnTwelve,
            visibility: suite.VisibilityPublic,
            pinned: true,
          },
        ],
      },
    ];
    draft.cast = [memberAlpha];

    const { documentRef } = createFakeDom();
    const container = documentRef.createElement(suite.DivTag);
    const modalRoot = documentRef.createElement(suite.DivTag);
    documentRef.body.append(container, modalRoot);
    const confirmModal = new ConfirmModal({ modalRoot, documentRef });
    let savedCount = suite.Zero;
    const editor = new CharacterEditorView({
      container,
      documentRef,
      confirmModal,
      api: {},
      onSaved: (nextDraft) => {
        draft.cast[suite.Zero] = nextDraft;
        savedCount += suite.One;
      },
    });

    try {
      editor.open({
        sourceMode: CharacterEditorView.Mode.Builder,
        initialSection: CharacterEditorView.Section.Relationships,
        draftTarget: { kind: Fixtures.RoleCast, index: suite.Zero, isNew: false },
        characterDraft: draft.cast[suite.Zero],
      });

      container.querySelector(suite.Selector.RelToggleZero).click();
      assert.equal(container.textContent.includes(suite.TurnChipTwelve), true);

      container.querySelector(suite.Selector.MilestoneEditZero).click();
      const editSummary = container.querySelector(suite.Selector.MilestoneSummaryZero);
      editSummary.value = suite.EditedSummary;
      editSummary.dispatchEvent({ type: Fixtures.InputEvent, target: editSummary });
      const editForm = container.querySelector(suite.Selector.RelFormZero);
      editForm.dispatchEvent({ type: suite.SubmitEvent, target: editForm, preventDefault: () => {} });

      assert.equal(container.textContent.includes(suite.TurnChipTwelve), true);

      container.querySelector(suite.Selector.MilestoneAddZero).click();
      const addSummary = container.querySelector(suite.Selector.MilestoneSummaryZero);
      addSummary.value = suite.AddedSummary;
      addSummary.dispatchEvent({ type: Fixtures.InputEvent, target: addSummary });
      const addForm = container.querySelector(suite.Selector.RelFormZero);
      addForm.dispatchEvent({ type: suite.SubmitEvent, target: addForm, preventDefault: () => {} });

      container.querySelector(suite.Selector.SaveBtn).click();
      await waitUntil(() => savedCount === suite.One);
      assert.equal(draft.cast[suite.Zero].presetRelationships[suite.Zero].milestones[suite.Zero].summary, suite.EditedSummary);
      assert.equal(draft.cast[suite.Zero].presetRelationships[suite.Zero].milestones[suite.Zero].turnSeq, suite.TurnTwelve);
      assert.equal(draft.cast[suite.Zero].presetRelationships[suite.Zero].milestones.length, suite.Two);
      assert.equal(draft.cast[suite.Zero].presetRelationships[suite.Zero].milestones[suite.One].turnSeq, null);
    } finally {
      editor.destroy();
    }
  });
});

const WorldDefaultSuite = Object.freeze({
  Title: 'Lantern Court',
  Location: 'Glass Conservatory',
  FantasyKey: 'fantasy',
  ModernKey: 'modern_day',
  MagicKey: 'magic',
  WithKey: 'with',
  WithoutKey: 'without',
  NoneText: 'There is none.',
  NoSetKey: '',
  NotAString: 5,
  NotAVariant: 3,
  OtherKey: 'other',
  OtherValue: 'x',
  PayloadKey: 'worldDefault',
  SetSelect: '#builder-world-default',
  MagicSelect: '#builder-world-variant-magic',
  DivTag: 'div',
  ChangeEvent: 'change',
  FailureMessage: 'world defaults unavailable',
  Zero: 0,
  One: 1,
  Two: 2,
});

/**
 * @param {object} api
 * @param {(message: string) => void} onAlert
 * @returns {{section: BuilderScenarioSection, container: object, draft: Record<string, unknown>, render: () => void}}
 */
function mountScenarioSection(api, onAlert) {
  const env = createFakeDom();
  const container = env.documentRef.createElement(WorldDefaultSuite.DivTag);
  env.documentRef.body.append(container);
  const draft = BuilderDraftState.createEmptyDraft();
  let section = null;
  /**
   * @returns {void}
   */
  const render = () => {
    section.render(container, draft);
  };
  section = new BuilderScenarioSection({
    documentRef: env.documentRef,
    api,
    onRerender: render,
    onAlert,
  });
  return { section, container, draft, render };
}

/**
 * @param {object} select
 * @param {string} value
 * @returns {void}
 */
function chooseOption(select, value) {
  select.value = value;
  select.dispatchEvent({ type: WorldDefaultSuite.ChangeEvent, target: select });
}

describe('Builder world default', () => {
  it('a draft\'s world default reaches the wizard and the campaign holds the headings', () => {
    const readyDraft = BuilderDraftState.createEmptyDraft();
    readyDraft.scenario.title = WorldDefaultSuite.Title;
    readyDraft.opening.location = WorldDefaultSuite.Location;
    assert.equal(
      Object.hasOwn(BuilderDraftState.toWizardPayload(readyDraft), WorldDefaultSuite.PayloadKey),
      false,
    );

    readyDraft.worldDefault = WorldDefaultSuite.FantasyKey;
    readyDraft.worldDefaultVariants = { [WorldDefaultSuite.MagicKey]: WorldDefaultSuite.WithoutKey };
    const payload = BuilderDraftState.toWizardPayload(readyDraft);
    assert.equal(payload.worldDefault, WorldDefaultSuite.FantasyKey);
    assert.deepEqual(payload.worldDefaultVariants, readyDraft.worldDefaultVariants);

    const store = new SqliteStore(Fixtures.MemoryDbPath);
    try {
      const created = store.createCampaignFromWizard(payload);
      assert.equal(created.campaign.worldDefault, WorldDefaultSuite.FantasyKey);
      const magicEntry = store.listAllGlossaryEntries(created.campaign.id)
        .find((entry) => entry.worldDefaultHeading === WorldDefaultSuite.MagicKey);
      assert.ok(magicEntry.definition.includes(WorldDefaultSuite.NoneText));
    } finally {
      store.close();
    }

    assert.equal(
      BuilderDraftState.fromLegacyDraft({ worldDefault: WorldDefaultSuite.FantasyKey }).draft.worldDefault,
      WorldDefaultSuite.FantasyKey,
    );
    assert.equal(
      BuilderDraftState.normalizeDraft({ worldDefault: WorldDefaultSuite.NotAString }).worldDefault,
      WorldDefaultSuite.NoSetKey,
    );
    assert.deepEqual(
      BuilderDraftState.normalizeDraft({
        worldDefaultVariants: {
          [WorldDefaultSuite.MagicKey]: WorldDefaultSuite.NotAVariant,
          [WorldDefaultSuite.OtherKey]: WorldDefaultSuite.OtherValue,
        },
      }).worldDefaultVariants,
      { [WorldDefaultSuite.OtherKey]: WorldDefaultSuite.OtherValue },
    );
  });

  it('the scenario section shows the select, a version select for Fantasy, and clears versions on change', async () => {
    const sets = JSON.parse(JSON.stringify(new WorldDefaults().list()));
    const mounted = mountScenarioSection({ getWorldDefaultSets: async () => ({ sets }) }, () => {});
    const bare = mountScenarioSection({}, () => {});
    try {
      mounted.render();
      await waitUntil(() => mounted.container.querySelector(WorldDefaultSuite.SetSelect) !== null);
      assert.equal(mounted.container.querySelector(WorldDefaultSuite.SetSelect).value, WorldDefaultSuite.NoSetKey);

      chooseOption(mounted.container.querySelector(WorldDefaultSuite.SetSelect), WorldDefaultSuite.FantasyKey);
      const magicSelect = mounted.container.querySelector(WorldDefaultSuite.MagicSelect);
      assert.equal(magicSelect.value, WorldDefaultSuite.WithKey);
      chooseOption(magicSelect, WorldDefaultSuite.WithoutKey);
      assert.deepEqual(mounted.draft.worldDefaultVariants, {
        [WorldDefaultSuite.MagicKey]: WorldDefaultSuite.WithoutKey,
      });

      chooseOption(mounted.container.querySelector(WorldDefaultSuite.SetSelect), WorldDefaultSuite.ModernKey);
      assert.equal(mounted.draft.worldDefault, WorldDefaultSuite.ModernKey);
      assert.deepEqual(mounted.draft.worldDefaultVariants, {});
      assert.equal(mounted.container.querySelector(WorldDefaultSuite.MagicSelect), null);

      bare.render();
      assert.equal(bare.container.querySelector(WorldDefaultSuite.SetSelect), null);
    } finally {
      mounted.section.destroy();
      bare.section.destroy();
    }
  });

  it('a failed sets request is not retried within an opening and is tried again on the next', async () => {
    const loadingText = BuilderScenarioSection.Settings.Text.LoadingWorldDefaults;
    const sets = JSON.parse(JSON.stringify(new WorldDefaults().list()));
    const alerts = [];
    let failedCalls = WorldDefaultSuite.Zero;
    const failing = mountScenarioSection({
      getWorldDefaultSets: async () => {
        failedCalls += WorldDefaultSuite.One;
        if (failedCalls === WorldDefaultSuite.One) {
          throw new Error(WorldDefaultSuite.FailureMessage);
        }
        return { sets };
      },
    }, (message) => {
      alerts.push(message);
    });
    let pendingCalls = WorldDefaultSuite.Zero;
    const pending = mountScenarioSection({
      getWorldDefaultSets: () => {
        pendingCalls += WorldDefaultSuite.One;
        return createDeferred().promise;
      },
    }, () => {});
    try {
      failing.render();
      assert.ok(failing.container.textContent.includes(loadingText));
      await waitUntil(() => failing.container.querySelector(WorldDefaultSuite.SetSelect) !== null);
      failing.render();
      assert.equal(failedCalls, WorldDefaultSuite.One);
      assert.equal(alerts.length, WorldDefaultSuite.One);
      failing.section.close();
      failing.render();
      assert.equal(failedCalls, WorldDefaultSuite.Two);
      await waitUntil(() => failing.container.querySelector(WorldDefaultSuite.SetSelect) !== null);
      assert.equal(failing.container.textContent.includes(loadingText), false);
      const offered = failing.container.querySelector(WorldDefaultSuite.SetSelect)
        .querySelectorAll(Fixtures.Selector.OptionTag)
        .map((option) => option.value);
      assert.deepEqual(offered, [WorldDefaultSuite.NoSetKey, ...sets.map((worldSet) => worldSet.key)]);

      pending.render();
      pending.render();
      assert.equal(pendingCalls, WorldDefaultSuite.One);
      pending.section.close();
      pending.render();
      assert.equal(pendingCalls, WorldDefaultSuite.Two);
    } finally {
      failing.section.destroy();
      pending.section.destroy();
    }
  });

  it('a stored set stays selected when the sets request fails', async () => {
    const mounted = mountScenarioSection({
      getWorldDefaultSets: async () => {
        throw new Error(WorldDefaultSuite.FailureMessage);
      },
    }, () => {});
    mounted.draft.worldDefault = WorldDefaultSuite.FantasyKey;
    try {
      mounted.render();
      await waitUntil(() => mounted.container.querySelector(WorldDefaultSuite.SetSelect) !== null);
      assert.equal(mounted.container.querySelector(WorldDefaultSuite.SetSelect).value, WorldDefaultSuite.FantasyKey);
      assert.equal(mounted.container.querySelector(WorldDefaultSuite.MagicSelect), null);
    } finally {
      mounted.section.destroy();
    }
  });
});

const DirectorInitiativeBuilderSuite = Object.freeze({
  Zero: 0,
  One: 1,
  Four: 4,
  BogusInitiative: 'bogus_initiative',
  Labels: Object.freeze([
    'Wait for player',
    'Balanced',
    'Pull the plot',
  ]),
  HintText: 'How proactively the Director drives NPCs, active opposition, and scene transitions. Lower it as the player character takes the lead.',
  Selector: Object.freeze({
    DirectorInitiative: '#builder-scenario-director-initiative',
    ReplyLength: '#builder-scenario-reply-length',
    RefusalPolicy: '#builder-scenario-refusal-policy',
    OptionTag: 'option',
    Hint: '.field-hint',
    GridTwoClass: 'form-grid-two',
  }),
  Ensemble: Object.freeze({
    Title: 'Echoes of Eldoria',
    Premise: 'Border wardens investigate a missing sheep-run and delayed relief patrol.',
    SecretPremise: 'Dorn stalled the patrol at the magistrate’s behest.',
    Location: 'The Sheep-Run Past the Old Lime Kiln',
    Day: '2',
    FactKey: 'patrol',
    FactText: 'Dorn’s relief patrol is two hours overdue.',
    HookOne: 'A shepherd reports fresh boot prints beyond the old lime kiln.',
    HookTwo: 'A sealed courier pouch was found beneath the watchtower steps.',
    GlossaryTerm: 'Old Lime Kiln',
    GlossaryDef: 'Ruined stone kiln marking the boundary of the high pasture.',
    Cast: Object.freeze([
      Object.freeze({ name: 'Frost', slug: 'frost' }),
      Object.freeze({ name: 'Seraphina', slug: 'seraphina' }),
      Object.freeze({ name: 'Faye', slug: 'faye' }),
      Object.freeze({ name: 'Artemis', slug: 'artemis' }),
    ]),
  }),
  Solo: Object.freeze({
    Title: 'Solo Watchtower',
    Premise: 'A lone ranger tracks signal fires along the frost ridge.',
    Location: 'North Ridge Watchtower',
  }),
});

describe('Director initiative UI (Builder)', () => {
  it('defaults, normalizes legacy/bogus drafts, renders inside proseGrid with hint, and persists Ensemble and Solo wizard payloads', () => {
    const suite = DirectorInitiativeBuilderSuite;

    const emptyDraft = BuilderDraftState.createEmptyDraft();
    assert.equal(emptyDraft.scenario.directorInitiative, BuilderDraftState.DirectorInitiative.Balanced);

    const bogusNormalized = BuilderDraftState.normalizeDraft({
      scenario: { directorInitiative: suite.BogusInitiative },
    });
    assert.equal(bogusNormalized.scenario.directorInitiative, BuilderDraftState.DirectorInitiative.Balanced);

    const pullNormalized = BuilderDraftState.normalizeDraft({
      scenario: { directorInitiative: BuilderDraftState.DirectorInitiative.PullThePlot },
    });
    assert.equal(pullNormalized.scenario.directorInitiative, BuilderDraftState.DirectorInitiative.PullThePlot);

    const waitLegacy = BuilderDraftState.fromLegacyDraft({
      step: suite.One,
      scenario: { directorInitiative: BuilderDraftState.DirectorInitiative.WaitForPlayer },
    });
    assert.equal(waitLegacy.draft.scenario.directorInitiative, BuilderDraftState.DirectorInitiative.WaitForPlayer);

    const bogusLegacy = BuilderDraftState.fromLegacyDraft({
      step: suite.One,
      scenario: { directorInitiative: suite.BogusInitiative },
    });
    assert.equal(bogusLegacy.draft.scenario.directorInitiative, BuilderDraftState.DirectorInitiative.Balanced);

    let mutationCount = suite.Zero;
    const env = createFakeDom();
    const container = env.documentRef.createElement(WorldDefaultSuite.DivTag);
    env.documentRef.body.append(container);
    const draft = BuilderDraftState.createEmptyDraft();
    const section = new BuilderScenarioSection({
      documentRef: env.documentRef,
      api: {},
      /**
       * @returns {void}
       */
      onDraftMutated: () => {
        mutationCount += suite.One;
      },
      /**
       * @returns {void}
       */
      onRerender: () => {
        section.render(container, draft);
      },
    });

    try {
      section.render(container, draft);
      const initiativeSelect = container.querySelector(suite.Selector.DirectorInitiative);
      const replyLengthSelect = container.querySelector(suite.Selector.ReplyLength);
      const refusalPolicySelect = container.querySelector(suite.Selector.RefusalPolicy);
      assert.notEqual(initiativeSelect, null);

      const proseGrid = replyLengthSelect.parentNode.parentNode;
      assert.equal(proseGrid.className, suite.Selector.GridTwoClass);
      assert.equal(refusalPolicySelect.parentNode.parentNode, proseGrid);
      assert.equal(initiativeSelect.parentNode.parentNode, proseGrid);
      assert.equal(initiativeSelect.value, BuilderDraftState.DirectorInitiative.Balanced);
      assert.deepEqual(
        initiativeSelect.querySelectorAll(suite.Selector.OptionTag).map((optionEl) => optionEl.textContent),
        suite.Labels,
      );
      const hintEl = initiativeSelect.parentNode.querySelector(suite.Selector.Hint);
      assert.notEqual(hintEl, null);
      assert.equal(hintEl.textContent, suite.HintText);

      chooseOption(initiativeSelect, BuilderDraftState.DirectorInitiative.PullThePlot);
      assert.equal(draft.scenario.directorInitiative, BuilderDraftState.DirectorInitiative.PullThePlot);
      assert.equal(mutationCount, suite.One);

      section.render(container, draft, { disabled: true });
      assert.equal(container.querySelector(suite.Selector.DirectorInitiative).disabled, true);
    } finally {
      section.destroy();
    }

    const store = new SqliteStore(Fixtures.MemoryDbPath);
    try {
      draft.scenario.title = suite.Ensemble.Title;
      draft.scenario.premise = suite.Ensemble.Premise;
      draft.scenario.secretPremise = suite.Ensemble.SecretPremise;
      draft.scenario.hooks = [suite.Ensemble.HookOne, suite.Ensemble.HookTwo];
      draft.cast = suite.Ensemble.Cast.map((memberDef) => ({
        ...BuilderDraftState.createEmptyCharacter({ isPlayer: false }),
        name: memberDef.name,
        slug: memberDef.slug,
      }));
      draft.world.glossary = [{
        term: suite.Ensemble.GlossaryTerm,
        aliasesText: Fixtures.Empty,
        definition: suite.Ensemble.GlossaryDef,
        deepNotes: Fixtures.Empty,
        secretNotes: Fixtures.Empty,
        alwaysActive: true,
      }];
      draft.opening.location = suite.Ensemble.Location;
      draft.opening.day = suite.Ensemble.Day;
      draft.opening.facts = [{ key: suite.Ensemble.FactKey, text: suite.Ensemble.FactText }];

      const ensemblePayload = BuilderDraftState.toWizardPayload(draft);
      assert.equal(ensemblePayload.directorInitiative, BuilderDraftState.DirectorInitiative.PullThePlot);
      const ensembleCreated = store.createCampaignFromWizard(ensemblePayload);
      assert.equal(
        store.getCampaign(ensembleCreated.campaign.id).directorInitiative,
        BuilderDraftState.DirectorInitiative.PullThePlot,
      );
      assert.equal(ensembleCreated.characters.length, suite.Four);

      const soloDraft = BuilderDraftState.createEmptyDraft({
        campaignType: BuilderDraftState.CampaignType.Solo,
      });
      soloDraft.scenario.title = suite.Solo.Title;
      soloDraft.scenario.premise = suite.Solo.Premise;
      soloDraft.scenario.directorInitiative = BuilderDraftState.DirectorInitiative.WaitForPlayer;
      soloDraft.opening.location = suite.Solo.Location;

      const soloPayload = BuilderDraftState.toWizardPayload(soloDraft);
      assert.equal(soloPayload.directorInitiative, BuilderDraftState.DirectorInitiative.WaitForPlayer);
      const soloCreated = store.createCampaignFromWizard(soloPayload);
      assert.equal(
        store.getCampaign(soloCreated.campaign.id).directorInitiative,
        BuilderDraftState.DirectorInitiative.WaitForPlayer,
      );
    } finally {
      store.close();
    }
  });
});

const AmbienceAndExplicitBuilderSuite = Object.freeze({
  Zero: 0,
  One: 1,
  Six: 6,
  BogusCadence: 'always',
  ExplicitOpenLabel: 'Explicit (world-driven)',
  AmbienceLabels: Object.freeze(['Off', 'Occasional', 'Steady']),
  AmbienceHint: 'Steady keeps background life moving on every beat/scene turn.',
  DraftTitle: 'Everyday Ecstasy Builder',
  DraftPremise: 'An open-plan downtown office where ambient life never stalls.',
  DraftLocation: 'Softward Inc., Frost\'s office',
  ModernSetKey: 'modern_day',
  Selector: Object.freeze({
    ContentCeiling: '#builder-scenario-content-ceiling',
    AmbienceCadence: '#builder-scenario-ambience-cadence',
    WorldDefault: '#builder-world-default',
    OptionTag: 'option',
    Hint: '.field-hint',
  }),
});

describe('Ambience cadence & Explicit (world-driven) UI (Builder)', () => {
  it('exposes 4th ceiling and Ambience select (including bare mount without getWorldDefaultSets), round-trips draft persistence, and launches wizard payload', async () => {
    const suite = AmbienceAndExplicitBuilderSuite;

    const emptyDraft = BuilderDraftState.createEmptyDraft();
    assert.equal(emptyDraft.scenario.ambienceCadence, BuilderDraftState.AmbienceCadence.Occasional);

    const bogusNormalized = BuilderDraftState.normalizeDraft({
      scenario: { ambienceCadence: suite.BogusCadence },
    });
    assert.equal(bogusNormalized.scenario.ambienceCadence, BuilderDraftState.AmbienceCadence.Occasional);

    const legacyMapped = BuilderDraftState.fromLegacyDraft({
      step: suite.One,
      scenario: {
        contentCeiling: BuilderDraftState.ContentCeiling.ExplicitOpen,
        ambienceCadence: BuilderDraftState.AmbienceCadence.Steady,
      },
    });
    assert.equal(legacyMapped.draft.scenario.contentCeiling, BuilderDraftState.ContentCeiling.ExplicitOpen);
    assert.equal(legacyMapped.draft.scenario.ambienceCadence, BuilderDraftState.AmbienceCadence.Steady);

    let bareMutations = suite.Zero;
    const bareEnv = createFakeDom();
    const bareContainer = bareEnv.documentRef.createElement(WorldDefaultSuite.DivTag);
    bareEnv.documentRef.body.append(bareContainer);
    const bareDraft = BuilderDraftState.createEmptyDraft();
    const bareSection = new BuilderScenarioSection({
      documentRef: bareEnv.documentRef,
      api: {},
      /**
       * @returns {void}
       */
      onDraftMutated: () => {
        bareMutations += suite.One;
      },
      /**
       * @returns {void}
       */
      onRerender: () => {
        bareSection.render(bareContainer, bareDraft);
      },
    });
    try {
      bareSection.render(bareContainer, bareDraft);
      assert.equal(bareContainer.querySelector(suite.Selector.WorldDefault), null);
      const ceilingSelect = bareContainer.querySelector(suite.Selector.ContentCeiling);
      const ambienceSelect = bareContainer.querySelector(suite.Selector.AmbienceCadence);
      assert.notEqual(ceilingSelect, null);
      assert.notEqual(ambienceSelect, null);
      const ceilingLabels = ceilingSelect
        .querySelectorAll(suite.Selector.OptionTag)
        .map((optionEl) => optionEl.textContent);
      assert.equal(ceilingLabels.includes(suite.ExplicitOpenLabel), true);
      assert.deepEqual(
        ambienceSelect.querySelectorAll(suite.Selector.OptionTag).map((optionEl) => optionEl.textContent),
        suite.AmbienceLabels,
      );
      assert.equal(ambienceSelect.value, BuilderDraftState.AmbienceCadence.Occasional);
      assert.equal(ambienceSelect.parentNode.querySelector(suite.Selector.Hint).textContent, suite.AmbienceHint);

      chooseOption(ceilingSelect, BuilderDraftState.ContentCeiling.ExplicitOpen);
      chooseOption(ambienceSelect, BuilderDraftState.AmbienceCadence.Steady);
      assert.equal(bareDraft.scenario.contentCeiling, BuilderDraftState.ContentCeiling.ExplicitOpen);
      assert.equal(bareDraft.scenario.ambienceCadence, BuilderDraftState.AmbienceCadence.Steady);
      assert.equal(bareMutations, suite.One + suite.One);

      bareSection.render(bareContainer, bareDraft, { disabled: true });
      assert.equal(bareContainer.querySelector(suite.Selector.AmbienceCadence).disabled, true);
    } finally {
      bareSection.destroy();
    }

    const sets = JSON.parse(JSON.stringify(new WorldDefaults().list()));
    const withDefaults = mountScenarioSection({ getWorldDefaultSets: async () => ({ sets }) }, () => {});
    try {
      withDefaults.render();
      await waitUntil(() => withDefaults.container.querySelector(suite.Selector.WorldDefault) !== null);
      assert.notEqual(withDefaults.container.querySelector(suite.Selector.AmbienceCadence), null);
    } finally {
      withDefaults.section.destroy();
    }

    const store = new SqliteStore(Fixtures.MemoryDbPath);
    try {
      const draft = BuilderDraftState.createEmptyDraft({
        campaignType: BuilderDraftState.CampaignType.Solo,
      });
      draft.scenario.title = suite.DraftTitle;
      draft.scenario.premise = suite.DraftPremise;
      draft.scenario.contentCeiling = BuilderDraftState.ContentCeiling.ExplicitOpen;
      draft.scenario.ambienceCadence = BuilderDraftState.AmbienceCadence.Steady;
      draft.worldDefault = suite.ModernSetKey;
      draft.opening.location = suite.DraftLocation;

      const savedDraft = store.createBuilderDraft({
        title: draft.scenario.title,
        campaignType: draft.campaignType,
        activeSection: BuilderDraftState.Section.Scenario,
        draft,
      });
      const reloadedDraft = BuilderDraftState.normalizeDraft(store.getBuilderDraft(savedDraft.id).draft);
      assert.equal(reloadedDraft.scenario.contentCeiling, BuilderDraftState.ContentCeiling.ExplicitOpen);
      assert.equal(reloadedDraft.scenario.ambienceCadence, BuilderDraftState.AmbienceCadence.Steady);

      const payload = BuilderDraftState.toWizardPayload(reloadedDraft);
      assert.equal(payload.contentCeiling, BuilderDraftState.ContentCeiling.ExplicitOpen);
      assert.equal(payload.ambienceCadence, BuilderDraftState.AmbienceCadence.Steady);

      const created = store.createCampaignFromWizard(payload);
      const persisted = store.getCampaign(created.campaign.id);
      assert.equal(persisted.contentCeiling, BuilderDraftState.ContentCeiling.ExplicitOpen);
      assert.equal(persisted.ambienceCadence, BuilderDraftState.AmbienceCadence.Steady);
      assert.equal(persisted.streetLifePools.length, suite.Six);
    } finally {
      store.close();
    }
  });
});

describe('uncapped builder group size inputs and validation', () => {
  const GroupSuite = Object.freeze({
    SelectorGroupMin: '#builder-group-min',
    SelectorGroupMax: '#builder-group-max',
    MaxAttr: 'max',
    Title: 'Crowd Test',
    Premise: 'An uncapped crowd test premise.',
    Location: 'Grand Plaza',
    MinValidText: '25',
    MaxValidText: '3000',
    MinValidNum: 25,
    MaxValidNum: 3000,
    ZeroText: '0',
    DecimalText: '2.5',
    FiftyText: '50',
    FortyNineText: '49',
    GroupMinId: 'builder-group-min',
    GroupMaxId: 'builder-group-max',
  });

  it('omits max attribute on BuilderWorldSection group size inputs and validates uncapped ranges', () => {
    const { documentRef, createShellRoot } = createFakeDom();
    const root = createShellRoot();
    const container = root.querySelector(Fixtures.Selector.BuilderView);
    const draft = BuilderDraftState.createEmptyDraft({
      campaignType: BuilderDraftState.CampaignType.Solo,
    });
    draft.scenario.title = GroupSuite.Title;
    draft.scenario.premise = GroupSuite.Premise;
    draft.opening.location = GroupSuite.Location;

    const section = new BuilderWorldSection({
      documentRef,
      api: {
        getProtocolDefaults: async () => ({ groups: [] }),
      },
      onDraftMutated: () => {},
      onRerender: () => {
        section.render(container, draft);
      },
      onAlert: () => {},
      isOpen: () => true,
    });
    try {
      section.render(container, draft);
      const minInput = container.querySelector(GroupSuite.SelectorGroupMin);
      const maxInput = container.querySelector(GroupSuite.SelectorGroupMax);
      assert.notEqual(minInput, null);
      assert.notEqual(maxInput, null);
      assert.equal(minInput.getAttribute(GroupSuite.MaxAttr), null);
      assert.equal(maxInput.getAttribute(GroupSuite.MaxAttr), null);

      minInput.value = GroupSuite.MinValidText;
      minInput.dispatchEvent({ type: Fixtures.InputEvent, target: minInput });
      maxInput.value = GroupSuite.MaxValidText;
      maxInput.dispatchEvent({ type: Fixtures.InputEvent, target: maxInput });

      const validErrors = BuilderDraftState.validateFullDraft(draft).errors.filter(
        (err) => err.fieldId === GroupSuite.GroupMinId || err.fieldId === GroupSuite.GroupMaxId,
      );
      assert.deepEqual(validErrors, []);
      const payload = BuilderDraftState.toWizardPayload(draft);
      assert.equal(payload.encounterConfig.groupSizeMin, GroupSuite.MinValidNum);
      assert.equal(payload.encounterConfig.groupSizeMax, GroupSuite.MaxValidNum);

      draft.world.encounterConfig.groupSizeMin = GroupSuite.ZeroText;
      draft.world.encounterConfig.groupSizeMax = GroupSuite.MaxValidText;
      assert.equal(
        BuilderDraftState.validateFullDraft(draft).errors.some((err) => err.fieldId === GroupSuite.GroupMinId),
        true,
      );

      draft.world.encounterConfig.groupSizeMin = GroupSuite.DecimalText;
      assert.equal(
        BuilderDraftState.validateFullDraft(draft).errors.some((err) => err.fieldId === GroupSuite.GroupMinId),
        true,
      );

      draft.world.encounterConfig.groupSizeMin = GroupSuite.FiftyText;
      draft.world.encounterConfig.groupSizeMax = GroupSuite.FortyNineText;
      assert.equal(
        BuilderDraftState.validateFullDraft(draft).errors.some((err) => err.fieldId === GroupSuite.GroupMaxId),
        true,
      );
    } finally {
      section.destroy();
    }
  });
});

const ExplicitNsfwBuilderSuite = Object.freeze({
  SuiteName: 'Task 3: Explicit / NSFW ceiling and explicit world defaults UI (Builder)',
  Zero: 0,
  One: 1,
  Six: 6,
  GlossaryLimit: 50,
  ExplicitNsfwLabel: 'Explicit / NSFW',
  ExplicitCheckboxLabel: 'Include explicit world defaults (consenting adults only)',
  ModernSetKey: 'modern_day',
  FantasySetKey: 'fantasy',
  NoSetKey: '',
  IntimacyHeadingKey: 'intimacy',
  WorldDefaultExplicitProp: 'worldDefaultExplicit',
  DraftTitle: 'Sunlit Explicit Builder',
  DraftPremise: 'A candid consenting-adult neighborhood.',
  DraftLocation: 'Front porch',
  ForbiddenMinorPattern: /\b(?:kid|kids|child|children|school|schools|minor|minors)\b/i,
  Selector: Object.freeze({
    ContentCeiling: '#builder-scenario-content-ceiling',
    WorldDefault: '#builder-world-default',
    WorldDefaultExplicit: '#builder-world-default-explicit',
    MagicVariant: '#builder-world-variant-magic',
    OptionTag: 'option',
    InputOrSelect: 'select, input',
  }),
});

describe(ExplicitNsfwBuilderSuite.SuiteName, () => {
  it('round-trips Explicit / NSFW and worldDefaultExplicit through BuilderDraftState, auto-syncs & resets manual override across drafts, and places checkbox above variant selects', async () => {
    const suite = ExplicitNsfwBuilderSuite;

    assert.equal(
      BuilderDraftState.usesExplicitWorldDefaults(BuilderDraftState.ContentCeiling.ExplicitOpen),
      true,
    );
    assert.equal(
      BuilderDraftState.usesExplicitWorldDefaults(BuilderDraftState.ContentCeiling.ExplicitNsfw),
      true,
    );
    assert.equal(
      BuilderDraftState.usesExplicitWorldDefaults(BuilderDraftState.ContentCeiling.Explicit),
      false,
    );
    assert.equal(
      BuilderDraftState.usesExplicitWorldDefaults(BuilderDraftState.ContentCeiling.Sensual),
      false,
    );

    const freshDraft = BuilderDraftState.createEmptyDraft();
    assert.equal(freshDraft.worldDefaultExplicit, false);
    assert.equal(Object.hasOwn(BuilderDraftState.toWizardPayload(freshDraft), suite.WorldDefaultExplicitProp), false);

    const legacyExplicitOmitted = BuilderDraftState.fromLegacyDraft({
      step: suite.One,
      scenario: { contentCeiling: BuilderDraftState.ContentCeiling.ExplicitNsfw },
      worldDefault: suite.ModernSetKey,
    }).draft;
    assert.equal(legacyExplicitOmitted.scenario.contentCeiling, BuilderDraftState.ContentCeiling.ExplicitNsfw);
    assert.equal(legacyExplicitOmitted.worldDefaultExplicit, true);

    const legacyExplicitOptOut = BuilderDraftState.fromLegacyDraft({
      step: suite.One,
      scenario: { contentCeiling: BuilderDraftState.ContentCeiling.ExplicitNsfw },
      worldDefault: suite.ModernSetKey,
      worldDefaultExplicit: false,
    }).draft;
    assert.equal(legacyExplicitOptOut.worldDefaultExplicit, false);

    const legacyPlayerLedOmitted = BuilderDraftState.normalizeDraft({
      scenario: { contentCeiling: BuilderDraftState.ContentCeiling.Explicit },
      worldDefault: suite.ModernSetKey,
    });
    assert.equal(legacyPlayerLedOmitted.worldDefaultExplicit, false);

    const legacyNoSetExplicitTrue = BuilderDraftState.normalizeDraft({
      worldDefault: suite.NoSetKey,
      worldDefaultExplicit: true,
    });
    assert.equal(legacyNoSetExplicitTrue.worldDefaultExplicit, false);

    const sets = JSON.parse(JSON.stringify(new WorldDefaults().list()));
    const mounted = mountScenarioSection({ getWorldDefaultSets: async () => ({ sets }) }, () => {});
    try {
      mounted.render();
      await waitUntil(() => mounted.container.querySelector(suite.Selector.WorldDefault) !== null);

      const ceilingSelect = mounted.container.querySelector(suite.Selector.ContentCeiling);
      const nsfwOption = ceilingSelect
        .querySelectorAll(suite.Selector.OptionTag)
        .find((optionEl) => optionEl.value === BuilderDraftState.ContentCeiling.ExplicitNsfw);
      assert.notEqual(nsfwOption, undefined);
      assert.equal(nsfwOption.value, BuilderDraftState.ContentCeiling.ExplicitNsfw);
      assert.equal(nsfwOption.textContent, suite.ExplicitNsfwLabel);

      assert.equal(mounted.container.querySelector(suite.Selector.WorldDefaultExplicit), null);

      chooseOption(mounted.container.querySelector(suite.Selector.WorldDefault), suite.FantasySetKey);
      const explicitCheckbox = mounted.container.querySelector(suite.Selector.WorldDefaultExplicit);
      const magicVariant = mounted.container.querySelector(suite.Selector.MagicVariant);
      assert.notEqual(explicitCheckbox, null);
      assert.notEqual(magicVariant, null);
      assert.equal(explicitCheckbox.checked, false);
      assert.equal(explicitCheckbox.parentNode.textContent.includes(suite.ExplicitCheckboxLabel), true);

      const orderedIds = mounted.container
        .querySelectorAll(suite.Selector.InputOrSelect)
        .map((control) => control.id);
      const worldDefaultIdx = orderedIds.indexOf(suite.Selector.WorldDefault.slice(suite.One));
      const explicitIdx = orderedIds.indexOf(suite.Selector.WorldDefaultExplicit.slice(suite.One));
      const magicIdx = orderedIds.indexOf(suite.Selector.MagicVariant.slice(suite.One));
      assert.equal(explicitIdx > worldDefaultIdx, true);
      assert.equal(explicitIdx < magicIdx, true);

      mounted.section.render(mounted.container, mounted.draft, { disabled: true });
      assert.equal(mounted.container.querySelector(suite.Selector.ContentCeiling).disabled, true);
      assert.equal(mounted.container.querySelector(suite.Selector.WorldDefaultExplicit).disabled, true);
      mounted.render();

      chooseOption(
        mounted.container.querySelector(suite.Selector.ContentCeiling),
        BuilderDraftState.ContentCeiling.ExplicitNsfw,
      );
      assert.equal(mounted.draft.worldDefaultExplicit, true);
      assert.equal(mounted.container.querySelector(suite.Selector.WorldDefaultExplicit).checked, true);

      chooseOption(
        mounted.container.querySelector(suite.Selector.ContentCeiling),
        BuilderDraftState.ContentCeiling.Explicit,
      );
      assert.equal(mounted.draft.worldDefaultExplicit, false);
      assert.equal(mounted.container.querySelector(suite.Selector.WorldDefaultExplicit).checked, false);

      chooseOption(
        mounted.container.querySelector(suite.Selector.ContentCeiling),
        BuilderDraftState.ContentCeiling.ExplicitOpen,
      );
      assert.equal(mounted.draft.worldDefaultExplicit, true);
      assert.equal(mounted.container.querySelector(suite.Selector.WorldDefaultExplicit).checked, true);

      const checkboxBeforeManual = mounted.container.querySelector(suite.Selector.WorldDefaultExplicit);
      checkboxBeforeManual.checked = false;
      checkboxBeforeManual.dispatchEvent({ type: Fixtures.ChangeEvent, target: checkboxBeforeManual });
      assert.equal(mounted.draft.worldDefaultExplicit, false);

      chooseOption(
        mounted.container.querySelector(suite.Selector.ContentCeiling),
        BuilderDraftState.ContentCeiling.ExplicitNsfw,
      );
      assert.equal(mounted.draft.worldDefaultExplicit, false);
      assert.equal(mounted.container.querySelector(suite.Selector.WorldDefaultExplicit).checked, false);

      chooseOption(mounted.container.querySelector(suite.Selector.WorldDefault), suite.NoSetKey);
      assert.equal(mounted.draft.worldDefaultExplicit, false);
      assert.equal(mounted.container.querySelector(suite.Selector.WorldDefaultExplicit), null);

      chooseOption(mounted.container.querySelector(suite.Selector.WorldDefault), suite.ModernSetKey);
      assert.equal(mounted.draft.worldDefaultExplicit, true);
      assert.equal(mounted.container.querySelector(suite.Selector.WorldDefaultExplicit).checked, true);

      const checkboxBeforeSwitch = mounted.container.querySelector(suite.Selector.WorldDefaultExplicit);
      checkboxBeforeSwitch.checked = false;
      checkboxBeforeSwitch.dispatchEvent({ type: Fixtures.ChangeEvent, target: checkboxBeforeSwitch });
      assert.equal(mounted.draft.worldDefaultExplicit, false);

      const secondDraft = BuilderDraftState.createEmptyDraft();
      secondDraft.worldDefault = suite.ModernSetKey;
      mounted.section.render(mounted.container, secondDraft);
      const secondCeiling = mounted.container.querySelector(suite.Selector.ContentCeiling);
      chooseOption(secondCeiling, BuilderDraftState.ContentCeiling.ExplicitNsfw);
      assert.equal(secondDraft.worldDefaultExplicit, true);
    } finally {
      mounted.section.destroy();
    }

    const store = new SqliteStore(Fixtures.MemoryDbPath);
    try {
      const draft = BuilderDraftState.createEmptyDraft({
        campaignType: BuilderDraftState.CampaignType.Solo,
      });
      draft.scenario.title = suite.DraftTitle;
      draft.scenario.premise = suite.DraftPremise;
      draft.scenario.contentCeiling = BuilderDraftState.ContentCeiling.ExplicitNsfw;
      draft.worldDefault = suite.ModernSetKey;
      draft.worldDefaultExplicit = true;
      draft.opening.location = suite.DraftLocation;

      const saved = store.createBuilderDraft({
        title: draft.scenario.title,
        campaignType: draft.campaignType,
        activeSection: BuilderDraftState.Section.Scenario,
        draft,
      });
      const reloaded = BuilderDraftState.normalizeDraft(store.getBuilderDraft(saved.id).draft);
      assert.equal(reloaded.scenario.contentCeiling, BuilderDraftState.ContentCeiling.ExplicitNsfw);
      assert.equal(reloaded.worldDefaultExplicit, true);

      const payload = BuilderDraftState.toWizardPayload(reloaded);
      assert.equal(payload.contentCeiling, BuilderDraftState.ContentCeiling.ExplicitNsfw);
      assert.equal(payload.worldDefaultExplicit, true);

      const created = store.createCampaignFromWizard(payload);
      const persisted = store.getCampaign(created.campaign.id);
      assert.equal(persisted.contentCeiling, BuilderDraftState.ContentCeiling.ExplicitNsfw);
      assert.equal(persisted.worldDefaultExplicit, true);
      assert.equal(persisted.streetLifePools.length, suite.Six);
      for (const pool of persisted.streetLifePools) {
        for (const line of pool.lines) {
          assert.equal(suite.ForbiddenMinorPattern.test(line), false);
        }
      }
      const glossaryEntries = store.listGlossaryEntries(persisted.id, { limit: suite.GlossaryLimit }).items;
      assert.equal(
        glossaryEntries.some((entry) => entry.worldDefaultHeading === suite.IntimacyHeadingKey),
        true,
      );
    } finally {
      store.close();
    }
  });

  it('Task 4 end-to-end: WorldsApp Builder <-> CharacterEditorView preserves draft on Cancel/Save, sends slug+knowledgeDomains on Save to Library, and flushes draft before Open Library', async () => {
    const suite = Object.freeze({
      Zero: 0,
      One: 1,
      Two: 2,
      DraftTitle: 'Lantern Harbor Builder',
      CastName: 'Corvus Vane',
      CastSlug: 'corvus_vane',
      DomainsInput: 'arcane, harbor_law',
      ExpectedDomains: Object.freeze(['arcane', 'harbor_law']),
      SavedTemplateId: 'ct-builder-saved-1',
      SavedTemplateLabel: 'Corvus Vane (Lantern Harbor Builder)',
      MethodPost: 'POST',
      DraftsCreateRoute: 'POST /api/builder/drafts',
      DraftsUpdatePrefix: 'PATCH /api/builder/drafts/',
      TemplatesCreateRoute: 'POST /api/library/characters',
      TemplatesGetPrefix: 'GET /api/library/characters/',
      Slash: '/',
      EventOrderFlush: 'builder_draft_flush',
      EventOrderLibraryGet: 'library_template_get',
    });

    const { documentRef, windowRef, createShellRoot } = createFakeDom();
    const root = createShellRoot();
    documentRef.body.append(root);

    const savedTemplates = new Map();
    const draftSaveBodies = [];
    const createdTemplatePayloads = [];
    const timeline = [];
    let draftListCalls = suite.Zero;

    /**
     * @param {string} url
     * @param {RequestInit} [init]
     * @returns {Promise<Response>}
     * @throws {Error}
     */
    const fakeFetch = async (url, init = {}) => {
      const parsed = new URL(url, Fixtures.BaseOrigin);
      const method = init.method ?? Fixtures.Http.Get;
      const route = `${method} ${parsed.pathname}`;

      if (route === Fixtures.Http.HealthRoute) {
        return jsonResponse(Fixtures.OkStatus, {
          status: Fixtures.HealthStatusOk,
          apiKeyConfigured: true,
          sync: { mode: Fixtures.SyncModeLocalOnly, status: Fixtures.SyncModeLocalOnly },
          dailySpend: { totalUsd: Fixtures.Zero, unpricedCount: Fixtures.Zero, callCount: Fixtures.Zero },
        });
      }
      if (route === Fixtures.Http.SettingsRoute) {
        return jsonResponse(Fixtures.OkStatus, {
          models: { director: Fixtures.ModelDirector, composer: Fixtures.ModelComposer },
          sceneStyles: SceneStyle.Defaults,
          publicOdds: Fixtures.Ten,
          privateOdds: Fixtures.Five,
          scribeInterval: Fixtures.Five,
          pedantEnabled: false,
          dailyWarnUsd: null,
          apiKey: { configured: true, source: Fixtures.ApiKeySourceEnv },
        });
      }
      if (route === Fixtures.Http.ModelsRoute) {
        return jsonResponse(Fixtures.OkStatus, { defaults: {}, openrouter: [], fetchedAt: null, stale: false, warning: null });
      }
      if (route === Fixtures.Http.CampaignsRoute) {
        return jsonResponse(Fixtures.OkStatus, { items: [], total: Fixtures.Zero, nextCursor: null });
      }
      if (route === Fixtures.Http.ProtocolDefaultsRoute) {
        return jsonResponse(Fixtures.OkStatus, { groups: [] });
      }
      if (route === Fixtures.Http.WorldTemplatesRoute) {
        return jsonResponse(Fixtures.OkStatus, { items: [], total: Fixtures.Zero, nextCursor: null });
      }
      if (route === `${Fixtures.Http.Get} ${Fixtures.Http.DraftsRoute.split(Fixtures.Space)[Fixtures.One]}`) {
        draftListCalls += suite.One;
        return jsonResponse(Fixtures.OkStatus, { items: [], total: Fixtures.Zero, nextCursor: null });
      }
      if (route === suite.DraftsCreateRoute || route.startsWith(suite.DraftsUpdatePrefix)) {
        const body = JSON.parse(init.body);
        draftSaveBodies.push(body);
        timeline.push(suite.EventOrderFlush);
        return jsonResponse(Fixtures.OkStatus, {
          draft: { id: Fixtures.DraftIdOne, ...body },
        });
      }
      if (route === suite.TemplatesCreateRoute && method === suite.MethodPost) {
        const body = JSON.parse(init.body);
        createdTemplatePayloads.push(body);
        const created = {
          id: suite.SavedTemplateId,
          ...body,
          hasAvatar: false,
          avatarUpdatedAt: null,
          avatarPrompt: Fixtures.Empty,
        };
        savedTemplates.set(created.id, created);
        return jsonResponse(Fixtures.CreatedStatus, { characterTemplate: created });
      }
      if (route.startsWith(suite.TemplatesGetPrefix)) {
        timeline.push(suite.EventOrderLibraryGet);
        const targetId = parsed.pathname.split(suite.Slash).pop();
        return jsonResponse(Fixtures.OkStatus, { characterTemplate: savedTemplates.get(targetId) ?? null });
      }
      if (route === Fixtures.Http.CharacterTemplatesRoute) {
        const items = [...savedTemplates.values()];
        return jsonResponse(Fixtures.OkStatus, { items, total: items.length, nextCursor: null });
      }
      return jsonResponse(Fixtures.OkStatus, {});
    };

    const api = new WorldsApi({ csrfToken: Fixtures.CsrfToken, fetchImpl: fakeFetch, documentRef });
    const app = new WorldsApp({
      api,
      rootElement: root,
      documentRef,
      windowRef,
      brainRefreshDebounceMs: Fixtures.Zero,
      successAutoDismissMs: Fixtures.FastDebounceMs,
    });

    try {
      await app.init();
      root.querySelector(Fixtures.Selector.BuilderBtn).click();
      await waitUntil(() => root.querySelector(Fixtures.Selector.ScenarioTitle) !== null);
      const listCallsAfterInitialOpen = draftListCalls;

      const titleInput = root.querySelector(Fixtures.Selector.ScenarioTitle);
      titleInput.value = suite.DraftTitle;
      titleInput.dispatchEvent({ type: Fixtures.InputEvent, target: titleInput });

      root.querySelector(Fixtures.Selector.SectionCastBtn).click();
      root.querySelector(Fixtures.Selector.CastAddBlankBtn).click();
      await waitUntil(() => !root.querySelector(Fixtures.Selector.CharacterEditorView).classList.contains(Fixtures.HiddenClass));
      assert.equal(root.querySelector(Fixtures.Selector.BuilderView).classList.contains(Fixtures.HiddenClass), true);

      root.querySelector(Fixtures.Selector.EditorCancelBtn).click();
      assert.equal(root.querySelector(Fixtures.Selector.BuilderView).classList.contains(Fixtures.HiddenClass), false);
      assert.equal(root.querySelector(Fixtures.Selector.CastCardZero), null);
      assert.equal(root.querySelector(Fixtures.Selector.DraftTitle).textContent, suite.DraftTitle);
      assert.equal(draftListCalls, listCallsAfterInitialOpen);

      root.querySelector(Fixtures.Selector.CastAddBlankBtn).click();
      const nameInput = root.querySelector(Fixtures.Selector.EditorNameInput);
      nameInput.value = suite.CastName;
      nameInput.dispatchEvent({ type: Fixtures.InputEvent, target: nameInput });
      root.querySelector(Fixtures.Selector.EditorSectionRole).click();
      const domainsInput = root.querySelector(Fixtures.Selector.EditorKnowledgeDomains);
      domainsInput.value = suite.DomainsInput;
      domainsInput.dispatchEvent({ type: Fixtures.InputEvent, target: domainsInput });

      root.querySelector(Fixtures.Selector.EditorSaveBtn).click();
      await waitUntil(() => !root.querySelector(Fixtures.Selector.BuilderView).classList.contains(Fixtures.HiddenClass));
      assert.equal(draftListCalls, listCallsAfterInitialOpen);
      assert.ok(root.querySelector(Fixtures.Selector.CastCardZero).textContent.includes(suite.CastName));
      assert.equal(root.querySelector(Fixtures.Selector.DraftTitle).textContent, suite.DraftTitle);

      root.querySelector(Fixtures.Selector.CastEditZero).click();
      root.querySelector(Fixtures.Selector.EditorSaveLibToggle).click();
      const saveLibLabel = root.querySelector(Fixtures.Selector.EditorSaveLibLabel);
      assert.equal(saveLibLabel.value, suite.SavedTemplateLabel);
      const saveLibForm = root.querySelector(Fixtures.Selector.EditorSaveLibForm);
      saveLibForm.dispatchEvent({ type: Fixtures.SubmitEvent, target: saveLibForm, preventDefault: () => {} });
      await waitUntil(() => root.querySelector(Fixtures.Selector.EditorOpenLibBtn) !== null);

      assert.equal(createdTemplatePayloads.length, suite.One);
      assert.equal(createdTemplatePayloads[suite.Zero].slug, suite.CastSlug);
      assert.deepEqual(createdTemplatePayloads[suite.Zero].knowledgeDomains, [...suite.ExpectedDomains]);

      timeline.length = suite.Zero;
      root.querySelector(Fixtures.Selector.EditorOpenLibBtn).click();
      await waitUntil(() => timeline.includes(suite.EventOrderLibraryGet));

      assert.ok(draftSaveBodies.length >= suite.One);
      assert.equal(
        draftSaveBodies[draftSaveBodies.length - suite.One].draft.cast[suite.Zero].name,
        suite.CastName,
      );
      const flushIdx = timeline.indexOf(suite.EventOrderFlush);
      const libGetIdx = timeline.indexOf(suite.EventOrderLibraryGet);
      assert.ok(flushIdx >= suite.Zero && flushIdx < libGetIdx);
      await waitUntil(
        () => !root.querySelector(Fixtures.Selector.CharacterEditorView).classList.contains(Fixtures.HiddenClass) &&
          root.querySelector(Fixtures.Selector.EditorNameInput)?.value === suite.CastName,
      );
    } finally {
      app.destroy();
    }
  });

  it('populates and persists generated knowledgeDomains across BuilderCharactersSection quick AI and CharacterEditorView Builder AI (M1)', async () => {
    const suite = Object.freeze({
      Zero: 0,
      One: 1,
      PlayerName: 'Soren Gale',
      PlayerSlug: 'soren',
      PlayerDomainsRaw: Object.freeze(['  alchemy  ', '', ' navigation ']),
      PlayerDomainsExpected: 'alchemy, navigation',
      CastName: 'Kaelen Cross',
      CastSlug: 'kaelen',
      CastDomainsRaw: Object.freeze([' clockwork ', '   ', 'siegecraft']),
      CastDomainsExpected: 'clockwork, siegecraft',
      EditorName: 'Mirella Thorne',
      EditorSlug: 'mirella',
      EditorDomainsRaw: Object.freeze([' herbalism ', '', 'cartography']),
      EditorDomainsExpected: 'herbalism, cartography',
      ScenarioTitle: 'Brass Citadel',
      Selector: Object.freeze({
        PlayerAiToggle: '#builder-player-ai-toggle',
        GeneratePlayerBtn: '#builder-generate-player-btn',
        CastAiToggle: '#builder-cast-ai-toggle',
        GenerateCastBtn: '#builder-generate-cast-btn',
        EditorAiToggle: '#char-editor-ai-toggle-btn',
        EditorAiGenerate: '#char-editor-ai-generate-btn',
        EditorSectionRole: '#char-editor-section-btn-role',
        EditorDomainsInput: '#char-knowledge-domains-input',
        EditorSaveBtn: '#char-editor-save-btn',
      }),
    });

    const { documentRef, createShellRoot } = createFakeDom();
    const root = createShellRoot();
    const playerHost = documentRef.createElement(Fixtures.Dom.HtmlDiv);
    const castHost = documentRef.createElement(Fixtures.Dom.HtmlDiv);
    const editorHost = root.querySelector(Fixtures.Selector.CharacterEditorView);
    const modalRoot = root.querySelector(Fixtures.Selector.ModalRoot);
    const confirmModal = new ConfirmModal({ modalRoot, documentRef });
    const draft = BuilderDraftState.createEmptyDraft();
    draft.scenario.title = suite.ScenarioTitle;

    let sectionGenPlayerCalls = suite.Zero;
    let sectionGenCastCalls = suite.Zero;
    const mockApi = {
      generatePlayer: async () => {
        sectionGenPlayerCalls += suite.One;
        return {
          name: suite.PlayerName,
          slug: suite.PlayerSlug,
          aliases: [],
          knowledgeDomains: [...suite.PlayerDomainsRaw],
          card: BuilderDraftState.createEmptyCharacter().card,
        };
      },
      generateCharacter: async () => {
        sectionGenCastCalls += suite.One;
        return {
          name: suite.CastName,
          slug: suite.CastSlug,
          aliases: [],
          knowledgeDomains: [...suite.CastDomainsRaw],
          tier: BuilderDraftState.Tier.Main,
          card: BuilderDraftState.createEmptyCharacter().card,
        };
      },
    };

    const charsSection = new BuilderCharactersSection({
      documentRef,
      api: mockApi,
      onDraftMutated: () => {},
      onRerender: () => {
        charsSection.renderPlayer(playerHost, draft);
        charsSection.renderCast(castHost, draft);
      },
      onAlert: () => {},
      isOpenCheck: () => true,
    });

    charsSection.renderPlayer(playerHost, draft);
    playerHost.querySelector(suite.Selector.PlayerAiToggle).click();
    playerHost.querySelector(suite.Selector.GeneratePlayerBtn).click();
    await waitUntil(() => sectionGenPlayerCalls === suite.One && draft.player.name === suite.PlayerName);
    assert.equal(draft.player.knowledgeDomainsText, suite.PlayerDomainsExpected);

    charsSection.renderCast(castHost, draft);
    castHost.querySelector(suite.Selector.CastAiToggle).click();
    castHost.querySelector(suite.Selector.GenerateCastBtn).click();
    await waitUntil(() => sectionGenCastCalls === suite.One && draft.cast.length === suite.One);
    assert.equal(draft.cast[suite.Zero].knowledgeDomainsText, suite.CastDomainsExpected);

    let savedDraft = null;
    const editorApi = {
      generateCharacter: async () => ({
        name: suite.EditorName,
        slug: suite.EditorSlug,
        aliases: [],
        knowledgeDomains: [...suite.EditorDomainsRaw],
        tier: BuilderDraftState.Tier.Main,
        card: BuilderDraftState.createEmptyCharacter().card,
      }),
    };
    const editor = new CharacterEditorView({
      container: editorHost,
      documentRef,
      api: editorApi,
      confirmModal,
      onSaved: (entity) => {
        savedDraft = entity;
      },
    });
    try {
      editor.open({
        sourceMode: CharacterEditorView.Mode.Builder,
        draftTarget: { kind: BuilderCharactersSection.Settings.RoleCast, index: null, isNew: true },
        characterDraft: BuilderDraftState.createEmptyCharacter({ isPlayer: false }),
        worldContext: BuilderDraftState.buildScenarioContext(draft),
        campaignTitle: suite.ScenarioTitle,
      });
      editorHost.querySelector(suite.Selector.EditorAiToggle).click();
      editorHost.querySelector(suite.Selector.EditorAiGenerate).click();
      await waitUntil(() => editorHost.querySelector(Fixtures.Selector.EditorNameInput)?.value === suite.EditorName);

      editorHost.querySelector(suite.Selector.EditorSectionRole).click();
      assert.equal(
        editorHost.querySelector(suite.Selector.EditorDomainsInput).value,
        suite.EditorDomainsExpected,
      );
      editorHost.querySelector(suite.Selector.EditorSaveBtn).click();
      await waitUntil(() => savedDraft !== null);
      assert.equal(savedDraft.knowledgeDomainsText, suite.EditorDomainsExpected);
    } finally {
      editor.destroy();
    }
  });

  it('forwards sibling cast and player context to Builder AI, deduplicates generated slugs, removes castNames, and blocks duplicate Builder Save names and slugs (M2)', async () => {
    const suite = Object.freeze({
      Zero: 0,
      One: 1,
      Two: 2,
      UpdatedAtIso: '2026-12-28T00:00:00Z',
      ScenarioTitle: 'Shattered Quay',
      PlayerName: 'Rowan Vale',
      PlayerSlug: 'rowan',
      ExistingCastName: 'Lyra Vance',
      ExistingCastSlug: 'lyra',
      GeneratedTwinName: 'Lyra Twin',
      ExpectedDedupSlug: 'lyra-2',
      DuplicateNameVariant: '  LYRA VANCE  ',
      UniqueSlug: 'lyra-unique',
      UniqueName: 'Cassian Orlov',
      DuplicatePlayerSlugVariant: 'ROWAN',
      RegenFieldName: 'personalitySummary',
      RegenFieldValue: 'Guarded and methodical under pressure.',
      ExistingCastKey: 'existingCast',
      AriaInvalidAttr: 'aria-invalid',
      AriaTrue: 'true',
      InvalidClass: 'is-invalid',
      Selector: Object.freeze({
        EditorAiToggle: '#char-editor-ai-toggle-btn',
        EditorAiGenerate: '#char-editor-ai-generate-btn',
        EditorSlugInput: '#char-editor-slug-input',
        EditorSectionPersonality: '#char-editor-section-btn-personality',
        EditorSectionRole: '#char-editor-section-btn-role',
        EditorRegenPersonality: '#char-regen-personalitySummary',
        EditorSaveBtn: '#char-editor-save-btn',
        AlertDanger: '.inline-alert.is-danger',
      }),
    });

    const { documentRef, createShellRoot } = createFakeDom();
    const root = createShellRoot();
    const builderContainer = root.querySelector(Fixtures.Selector.BuilderView);
    const editorContainer = root.querySelector(Fixtures.Selector.CharacterEditorView);
    const modalRoot = root.querySelector(Fixtures.Selector.ModalRoot);
    const confirmModal = new ConfirmModal({ modalRoot, documentRef });

    const seedDraft = BuilderDraftState.createEmptyDraft();
    seedDraft.scenario.title = suite.ScenarioTitle;
    seedDraft.playerIncluded = true;
    seedDraft.player.name = suite.PlayerName;
    seedDraft.player.slug = suite.PlayerSlug;
    const existingMember = BuilderDraftState.createEmptyCharacter({ isPlayer: false });
    existingMember.name = suite.ExistingCastName;
    existingMember.slug = suite.ExistingCastSlug;
    seedDraft.cast.push(existingMember);

    const genCharPayloads = [];
    const regenPayloads = [];
    const savedEvents = [];
    const openedPayloads = [];
    let builderView = null;

    const mockApi = {
      listBuilderDrafts: async () => ({
        items: [{ id: Fixtures.DraftIdOne, title: suite.ScenarioTitle, activeSection: BuilderDraftState.Section.Cast, updatedAt: suite.UpdatedAtIso }],
        total: suite.One,
        nextCursor: null,
      }),
      getBuilderDraft: async () => ({
        draft: {
          id: Fixtures.DraftIdOne,
          title: suite.ScenarioTitle,
          campaignType: seedDraft.campaignType,
          activeSection: BuilderDraftState.Section.Cast,
          draft: seedDraft,
        },
      }),
      updateBuilderDraft: async (id, payload) => ({ draft: { id, ...payload } }),
      getProtocolDefaults: async () => ({ groups: [] }),
      generateCharacter: async (payload) => {
        genCharPayloads.push(payload);
        return {
          name: suite.GeneratedTwinName,
          slug: suite.ExistingCastSlug,
          aliases: [],
          tier: BuilderDraftState.Tier.Main,
          card: BuilderDraftState.createEmptyCharacter().card,
        };
      },
      regenerateCharacterField: async (payload) => {
        regenPayloads.push(payload);
        return {
          fieldName: suite.RegenFieldName,
          value: suite.RegenFieldValue,
        };
      },
    };

    const editor = new CharacterEditorView({
      container: editorContainer,
      documentRef,
      api: mockApi,
      confirmModal,
      onSaved: (entity, meta) => {
        savedEvents.push({ entity, meta });
        builderView.applyEditedCharacter(meta.draftTarget, entity);
      },
    });

    builderView = new BuilderView({
      container: builderContainer,
      documentRef,
      storage: null,
      api: mockApi,
      confirmModal,
      autoSaveDebounceMs: Fixtures.TimeoutMs,
      onEditCharacter: (editorPayload) => {
        openedPayloads.push(editorPayload);
        editor.open({
          sourceMode: CharacterEditorView.Mode.Builder,
          ...editorPayload,
        });
      },
    });

    try {
      assert.throws(
        () => editor.open({
          sourceMode: CharacterEditorView.Mode.Builder,
          draftTarget: { kind: BuilderCharactersSection.Settings.RoleCast, index: null, isNew: true },
          castNames: [suite.ExistingCastName],
        }),
        TypeError,
      );

      await builderView.open();
      builderContainer.querySelector(Fixtures.Selector.CastAddBlankBtn).click();
      assert.equal(openedPayloads.length, suite.One);
      assert.equal(openedPayloads[suite.Zero].existingCast.length, suite.One);
      assert.equal(openedPayloads[suite.Zero].existingCast[suite.Zero].name, suite.ExistingCastName);
      assert.equal(openedPayloads[suite.Zero].playerContext.name, suite.PlayerName);

      editorContainer.querySelector(suite.Selector.EditorAiToggle).click();
      editorContainer.querySelector(suite.Selector.EditorAiGenerate).click();
      await waitUntil(() => genCharPayloads.length === suite.One && editorContainer.querySelector(Fixtures.Selector.EditorNameInput)?.value === suite.GeneratedTwinName);

      assert.equal(genCharPayloads[suite.Zero].player.name, suite.PlayerName);
      assert.equal(genCharPayloads[suite.Zero].existingCast.length, suite.One);
      assert.equal(genCharPayloads[suite.Zero].existingCast[suite.Zero].name, suite.ExistingCastName);
      assert.equal(
        editorContainer.querySelector(suite.Selector.EditorSlugInput).value,
        suite.ExpectedDedupSlug,
      );

      editorContainer.querySelector(suite.Selector.EditorSectionPersonality).click();
      editorContainer.querySelector(suite.Selector.EditorRegenPersonality).click();
      await waitUntil(() => regenPayloads.length === suite.One);
      assert.equal(regenPayloads[suite.Zero].player.name, suite.PlayerName);
      assert.equal(Object.hasOwn(regenPayloads[suite.Zero], suite.ExistingCastKey), false);

      editorContainer.querySelector(Fixtures.Selector.EditorSectionBasics).click();
      const nameInput = editorContainer.querySelector(Fixtures.Selector.EditorNameInput);
      const slugInput = editorContainer.querySelector(suite.Selector.EditorSlugInput);
      nameInput.value = suite.DuplicateNameVariant;
      nameInput.dispatchEvent({ type: Fixtures.InputEvent, target: nameInput });
      slugInput.value = suite.UniqueSlug;
      slugInput.dispatchEvent({ type: Fixtures.InputEvent, target: slugInput });
      editorContainer.querySelector(suite.Selector.EditorSectionRole).click();
      editorContainer.querySelector(suite.Selector.EditorSaveBtn).click();

      assert.equal(savedEvents.length, suite.Zero);
      const invalidNameInput = editorContainer.querySelector(Fixtures.Selector.EditorNameInput);
      assert.ok(invalidNameInput !== null);
      assert.equal(invalidNameInput.getAttribute(suite.AriaInvalidAttr), suite.AriaTrue);
      assert.equal(invalidNameInput.classList.contains(suite.InvalidClass), true);
      assert.ok(editorContainer.querySelector(suite.Selector.AlertDanger) !== null);
      assert.equal(documentRef.activeElement, invalidNameInput);

      invalidNameInput.value = suite.UniqueName;
      invalidNameInput.dispatchEvent({ type: Fixtures.InputEvent, target: invalidNameInput });
      const slugForDup = editorContainer.querySelector(suite.Selector.EditorSlugInput);
      slugForDup.value = suite.DuplicatePlayerSlugVariant;
      slugForDup.dispatchEvent({ type: Fixtures.InputEvent, target: slugForDup });
      editorContainer.querySelector(suite.Selector.EditorSectionRole).click();
      editorContainer.querySelector(suite.Selector.EditorSaveBtn).click();

      assert.equal(savedEvents.length, suite.Zero);
      const invalidSlugInput = editorContainer.querySelector(suite.Selector.EditorSlugInput);
      assert.ok(invalidSlugInput !== null);
      assert.equal(invalidSlugInput.getAttribute(suite.AriaInvalidAttr), suite.AriaTrue);
      assert.equal(invalidSlugInput.classList.contains(suite.InvalidClass), true);
      assert.ok(editorContainer.querySelector(suite.Selector.AlertDanger) !== null);
      assert.equal(documentRef.activeElement, invalidSlugInput);

      editor.close();
      builderContainer.querySelector(Fixtures.Selector.CastEditZero).click();
      assert.equal(openedPayloads.length, suite.Two);
      assert.equal(openedPayloads[suite.One].existingCast.length, suite.Zero);
      editorContainer.querySelector(suite.Selector.EditorSaveBtn).click();
      await waitUntil(() => savedEvents.length === suite.One);
      assert.equal(savedEvents[suite.Zero].entity.name, suite.ExistingCastName);
    } finally {
      editor.destroy();
      await builderView.flushAndClose();
      builderView.destroy();
    }
  });

  it('rejects unknown string keys, symbol keys, non-plain options, and non-function callbacks in BuilderView and BuilderCharactersSection constructors (M3)', () => {
    const suite = Object.freeze({
      BadCallbackStr: 'not-a-function',
      BadCallbackNum: 42,
      UnknownValue: true,
      SymbolDescription: 'unexpected-option',
    });

    const { documentRef, createShellRoot } = createFakeDom();
    const root = createShellRoot();
    const builderContainer = root.querySelector(Fixtures.Selector.BuilderView);
    const modalRoot = root.querySelector(Fixtures.Selector.ModalRoot);
    const confirmModal = new ConfirmModal({ modalRoot, documentRef });
    const mockApi = {};
    const extraSymbol = Symbol(suite.SymbolDescription);

    assert.throws(
      () => new BuilderView({
        container: builderContainer,
        documentRef,
        api: mockApi,
        confirmModal,
        unknownOptionKey: suite.UnknownValue,
      }),
      TypeError,
    );
    assert.throws(
      () => new BuilderView({
        container: builderContainer,
        documentRef,
        api: mockApi,
        confirmModal,
        [extraSymbol]: suite.UnknownValue,
      }),
      TypeError,
    );
    assert.throws(() => new BuilderView(new Date()), TypeError);
    assert.throws(
      () => new BuilderView({
        container: builderContainer,
        documentRef,
        api: mockApi,
        confirmModal,
        onEditCharacter: suite.BadCallbackStr,
      }),
      TypeError,
    );
    assert.throws(
      () => new BuilderView({
        container: builderContainer,
        documentRef,
        api: mockApi,
        confirmModal,
        getCatalog: suite.BadCallbackNum,
      }),
      TypeError,
    );

    assert.throws(
      () => new BuilderCharactersSection({
        documentRef,
        api: mockApi,
        unknownSectionKey: suite.UnknownValue,
      }),
      TypeError,
    );
    assert.throws(
      () => new BuilderCharactersSection({
        documentRef,
        api: mockApi,
        [extraSymbol]: suite.UnknownValue,
      }),
      TypeError,
    );
    assert.throws(() => new BuilderCharactersSection(new Date()), TypeError);
    assert.throws(
      () => new BuilderCharactersSection({
        documentRef,
        api: mockApi,
        onEditCharacter: suite.BadCallbackStr,
      }),
      TypeError,
    );
    assert.throws(
      () => new BuilderCharactersSection({
        documentRef,
        api: mockApi,
        onDraftMutated: suite.BadCallbackNum,
      }),
      TypeError,
    );
  });

  it('restores documentRef.activeElement to #builder-player-edit-btn and #builder-cast-edit-0 after WorldsApp Builder Save (L1)', async () => {
    const suite = Object.freeze({
      PlayerName: 'Alden Brooks',
      CastName: 'Nadia Voss',
      UpdatedCastName: 'Nadia Voss-Kerr',
      DraftsCreateRoute: 'POST /api/builder-drafts',
      DraftsUpdatePrefix: 'PUT /api/builder-drafts/',
      Selector: Object.freeze({
        SectionPlayerBtn: '#builder-section-btn-player',
        PlayerIncludedCheckbox: '#builder-player-included-checkbox',
        PlayerEditBtn: '#builder-player-edit-btn',
      }),
    });

    const { documentRef, windowRef, createShellRoot } = createFakeDom();
    const root = createShellRoot();
    documentRef.body.append(root);

    /**
     * @param {string} url
     * @param {RequestInit} [init]
     * @returns {Promise<Response>}
     * @throws {Error}
     */
    const fakeFetch = async (url, init = {}) => {
      const parsed = new URL(url, Fixtures.BaseOrigin);
      const method = init.method ?? Fixtures.Http.Get;
      const route = `${method} ${parsed.pathname}`;

      if (route === Fixtures.Http.HealthRoute) {
        return jsonResponse(Fixtures.OkStatus, {
          status: Fixtures.HealthStatusOk,
          apiKeyConfigured: true,
          sync: { mode: Fixtures.SyncModeLocalOnly, status: Fixtures.SyncModeLocalOnly },
          dailySpend: { totalUsd: Fixtures.Zero, unpricedCount: Fixtures.Zero, callCount: Fixtures.Zero },
        });
      }
      if (route === Fixtures.Http.SettingsRoute) {
        return jsonResponse(Fixtures.OkStatus, {
          models: { director: Fixtures.ModelDirector, composer: Fixtures.ModelComposer },
          sceneStyles: SceneStyle.Defaults,
          publicOdds: Fixtures.Ten,
          privateOdds: Fixtures.Five,
          scribeInterval: Fixtures.Five,
          pedantEnabled: false,
          dailyWarnUsd: null,
          apiKey: { configured: true, source: Fixtures.ApiKeySourceEnv },
        });
      }
      if (route === Fixtures.Http.ModelsRoute) {
        return jsonResponse(Fixtures.OkStatus, { defaults: {}, openrouter: [], fetchedAt: null, stale: false, warning: null });
      }
      if (route === Fixtures.Http.CampaignsRoute) {
        return jsonResponse(Fixtures.OkStatus, { items: [], total: Fixtures.Zero, nextCursor: null });
      }
      if (route === Fixtures.Http.ProtocolDefaultsRoute) {
        return jsonResponse(Fixtures.OkStatus, { groups: [] });
      }
      if (route === `${Fixtures.Http.Get} ${Fixtures.Http.DraftsRoute.split(Fixtures.Space)[Fixtures.One]}`) {
        return jsonResponse(Fixtures.OkStatus, { items: [], total: Fixtures.Zero, nextCursor: null });
      }
      if (route === suite.DraftsCreateRoute || route.startsWith(suite.DraftsUpdatePrefix)) {
        const body = JSON.parse(init.body);
        return jsonResponse(Fixtures.OkStatus, { draft: { id: Fixtures.DraftIdOne, ...body } });
      }
      return jsonResponse(Fixtures.OkStatus, {});
    };

    const api = new WorldsApi({ csrfToken: Fixtures.CsrfToken, fetchImpl: fakeFetch, documentRef });
    const app = new WorldsApp({
      api,
      rootElement: root,
      documentRef,
      windowRef,
      brainRefreshDebounceMs: Fixtures.Zero,
      successAutoDismissMs: Fixtures.FastDebounceMs,
    });

    try {
      await app.init();
      root.querySelector(Fixtures.Selector.BuilderBtn).click();
      await waitUntil(() => root.querySelector(Fixtures.Selector.ScenarioTitle) !== null);

      root.querySelector(suite.Selector.SectionPlayerBtn).click();
      const playerIncludeBox = root.querySelector(suite.Selector.PlayerIncludedCheckbox);
      playerIncludeBox.checked = true;
      playerIncludeBox.dispatchEvent({ type: Fixtures.ChangeEvent, target: playerIncludeBox });
      root.querySelector(suite.Selector.PlayerEditBtn).click();
      await waitUntil(() => !root.querySelector(Fixtures.Selector.CharacterEditorView).classList.contains(Fixtures.HiddenClass));
      const playerNameInput = root.querySelector(Fixtures.Selector.EditorNameInput);
      playerNameInput.value = suite.PlayerName;
      playerNameInput.dispatchEvent({ type: Fixtures.InputEvent, target: playerNameInput });
      const playerSaveBtn = root.querySelector(Fixtures.Selector.EditorSaveBtn);
      playerSaveBtn.focus();
      playerSaveBtn.click();

      await waitUntil(() => !root.querySelector(Fixtures.Selector.BuilderView).classList.contains(Fixtures.HiddenClass));
      assert.equal(root.querySelector(Fixtures.Selector.CharacterEditorView).classList.contains(Fixtures.HiddenClass), true);
      assert.equal(documentRef.activeElement, root.querySelector(suite.Selector.PlayerEditBtn));

      root.querySelector(Fixtures.Selector.SectionCastBtn).click();
      root.querySelector(Fixtures.Selector.CastAddBlankBtn).click();
      await waitUntil(() => !root.querySelector(Fixtures.Selector.CharacterEditorView).classList.contains(Fixtures.HiddenClass));
      const castNameInput = root.querySelector(Fixtures.Selector.EditorNameInput);
      castNameInput.value = suite.CastName;
      castNameInput.dispatchEvent({ type: Fixtures.InputEvent, target: castNameInput });
      const castSaveBtn = root.querySelector(Fixtures.Selector.EditorSaveBtn);
      castSaveBtn.focus();
      castSaveBtn.click();

      await waitUntil(() => !root.querySelector(Fixtures.Selector.BuilderView).classList.contains(Fixtures.HiddenClass));
      assert.equal(documentRef.activeElement, root.querySelector(Fixtures.Selector.CastEditZero));

      root.querySelector(Fixtures.Selector.CastEditZero).click();
      await waitUntil(() => !root.querySelector(Fixtures.Selector.CharacterEditorView).classList.contains(Fixtures.HiddenClass));
      const editCastNameInput = root.querySelector(Fixtures.Selector.EditorNameInput);
      editCastNameInput.value = suite.UpdatedCastName;
      editCastNameInput.dispatchEvent({ type: Fixtures.InputEvent, target: editCastNameInput });
      const editCastSaveBtn = root.querySelector(Fixtures.Selector.EditorSaveBtn);
      editCastSaveBtn.focus();
      editCastSaveBtn.click();

      await waitUntil(() => !root.querySelector(Fixtures.Selector.BuilderView).classList.contains(Fixtures.HiddenClass));
      assert.equal(documentRef.activeElement, root.querySelector(Fixtures.Selector.CastEditZero));
    } finally {
      app.destroy();
    }
  });
});

describe('Task 3: World direction in BuilderDraftState and BuilderScenarioSection', () => {
  it('renders World direction with live counter, validates control chars and length while allowing < and >, persists in draft, and forwards in buildScenarioContext and launch payload', () => {
    const suite = Object.freeze({
      Zero: 0,
      One: 1,
      OverLimitCount: 2001,
      FillChar: 'd',
      MaxCounterSuffix: '/2000',
      Title: 'Direction Builder Test',
      ValidDirection: 'Everyone initiates casually; use <style>explicit</style> without euphemism.',
      ControlDirection: 'Invalid\u0007control character',
      NonStringDirection: 42,
      HostTag: 'div',
      Selector: Object.freeze({
        WorldDirection: '#builder-scenario-world-direction',
        WorldDirectionCounter: '#builder-world-direction-counter',
      }),
    });

    const normalizedMissing = BuilderDraftState.normalizeDraft({
      scenario: { title: suite.Title, worldDirection: suite.NonStringDirection },
    });
    assert.equal(normalizedMissing.scenario.worldDirection, Fixtures.Empty);

    const normalizedValid = BuilderDraftState.normalizeDraft({
      scenario: { title: suite.Title, worldDirection: suite.ValidDirection },
    });
    assert.equal(normalizedValid.scenario.worldDirection, suite.ValidDirection);

    const validResult = BuilderDraftState.validateFullDraft(normalizedValid);
    assert.equal(
      validResult.errors.some((err) => err.fieldId === BuilderDraftState.FieldIds.ScenarioWorldDirection),
      false,
    );

    const controlDraft = BuilderDraftState.normalizeDraft({
      scenario: { title: suite.Title, worldDirection: suite.ControlDirection },
    });
    const controlResult = BuilderDraftState.validateFullDraft(controlDraft);
    assert.equal(
      controlResult.errors.some((err) => err.fieldId === BuilderDraftState.FieldIds.ScenarioWorldDirection),
      true,
    );

    const overLenDraft = BuilderDraftState.normalizeDraft({
      scenario: { title: suite.Title, worldDirection: suite.FillChar.repeat(suite.OverLimitCount) },
    });
    const overLenResult = BuilderDraftState.validateFullDraft(overLenDraft);
    assert.equal(
      overLenResult.errors.some((err) => err.fieldId === BuilderDraftState.FieldIds.ScenarioWorldDirection),
      true,
    );

    const scenarioContext = BuilderDraftState.buildScenarioContext(normalizedValid);
    assert.equal(scenarioContext.worldDirection, suite.ValidDirection);

    const wizardPayload = BuilderDraftState.toWizardPayload(normalizedValid);
    assert.equal(wizardPayload.worldDirection, suite.ValidDirection);

    const { documentRef } = createFakeDom();
    const container = documentRef.createElement(suite.HostTag);
    const draft = BuilderDraftState.createEmptyDraft();
    let mutatedCount = suite.Zero;
    const section = new BuilderScenarioSection({
      documentRef,
      api: {},
      onDraftMutated: () => {
        mutatedCount += suite.One;
      },
    });
    section.render(container, draft);

    const directionInput = container.querySelector(suite.Selector.WorldDirection);
    const directionCounter = container.querySelector(suite.Selector.WorldDirectionCounter);
    assert.notEqual(directionInput, null);
    assert.equal(directionCounter.textContent, `${suite.Zero}${suite.MaxCounterSuffix}`);

    directionInput.value = suite.ValidDirection;
    directionInput.dispatchEvent({ type: Fixtures.InputEvent, target: directionInput });
    assert.equal(draft.scenario.worldDirection, suite.ValidDirection);
    assert.equal(
      directionCounter.textContent,
      `${Array.from(suite.ValidDirection).length}${suite.MaxCounterSuffix}`,
    );
    assert.equal(mutatedCount, suite.One);
  });

  it('BuilderScenarioSection renders collapsible Prose dials with presets, BuilderView auto-expands on validation failure, and wizard launch forwards all 8 dials', async () => {
    const suite = Object.freeze({
      Zero: 0,
      One: 1,
      Title: 'Moonlit Spire',
      AllDefault: 'All default',
      FiveActive: '5 active',
      SixActive: '6 active',
      CustomFocus: 'Uncover the harbor informant',
      InvalidFocus: 'Bad <focus>',
      CustomAvoid: 'orbs, suddenly',
      WizardCampaignId: 'camp-wiz-dials',
      AriaInvalid: 'aria-invalid',
      TrueStr: 'true',
      OptionTag: 'option',
      Selector: Object.freeze({
        ProseDialsSection: `#${BuilderDraftState.FieldIds.ProseDialsSection}`,
        ProseDialsBadge: '#builder-prose-dials-badge',
        NoirPresetBtn: '#builder-prose-preset-sparse_noir',
        ResetDialsBtn: '#builder-prose-reset-dials-btn',
        DensitySelect: `#${BuilderDraftState.FieldIds.ScenarioProseDensity}`,
        RegisterSelect: `#${BuilderDraftState.FieldIds.ScenarioVocabularyRegister}`,
        ShowTellSelect: `#${BuilderDraftState.FieldIds.ScenarioShowTell}`,
        PovTightnessSelect: `#${BuilderDraftState.FieldIds.ScenarioPovTightness}`,
        SessionFocusInput: `#${BuilderDraftState.FieldIds.ScenarioSessionFocus}`,
        AvoidWordsInput: `#${BuilderDraftState.FieldIds.ScenarioAvoidWords}`,
      }),
    });

    const emptyDraft = BuilderDraftState.createEmptyDraft();
    assert.deepEqual(
      {
        styleAnchor: emptyDraft.scenario.styleAnchor,
        proseDensity: emptyDraft.scenario.proseDensity,
        vocabularyRegister: emptyDraft.scenario.vocabularyRegister,
        showTell: emptyDraft.scenario.showTell,
        povTightness: emptyDraft.scenario.povTightness,
        genreFlavor: emptyDraft.scenario.genreFlavor,
        avoidWords: emptyDraft.scenario.avoidWords,
        sessionFocus: emptyDraft.scenario.sessionFocus,
      },
      ProseDialOptions.defaultDialValues(),
    );

    const invalidDraft = BuilderDraftState.normalizeDraft({
      scenario: {
        title: suite.Title,
        sessionFocus: suite.InvalidFocus,
      },
    });
    const invalidValidation = BuilderDraftState.validateFullDraft(invalidDraft);
    assert.equal(invalidValidation.valid, false);
    const dialErr = invalidValidation.errors.find(
      (err) => err.fieldId === BuilderDraftState.FieldIds.ScenarioSessionFocus,
    );
    assert.notEqual(dialErr, undefined);
    assert.equal(dialErr.expandProseDialsSection, true);

    const { documentRef, createShellRoot } = createFakeDom();
    const root = createShellRoot();
    const container = root.querySelector(Fixtures.Selector.BuilderView);
    const modalRoot = root.querySelector(Fixtures.Selector.ModalRoot);
    const confirmModal = new ConfirmModal({ modalRoot, documentRef });
    const wizardPayloads = [];

    const view = new BuilderView({
      container,
      documentRef,
      storage: null,
      api: {
        listBuilderDrafts: async () => ({ items: [], total: Fixtures.Zero, nextCursor: null }),
        createBuilderDraft: async (payload) => ({ draft: { id: Fixtures.DraftIdOne, ...payload } }),
        updateBuilderDraft: async (id, payload) => ({ draft: { id, ...payload } }),
        createCampaignFromWizard: async (payload) => {
          wizardPayloads.push(payload);
          return { campaign: { id: suite.WizardCampaignId, title: payload.title } };
        },
      },
      confirmModal,
      onCampaignCreated: async () => {},
      autoSaveDebounceMs: Fixtures.TimeoutMs,
    });

    try {
      await view.open();
      const titleInput = container.querySelector(Fixtures.Selector.ScenarioTitle);
      titleInput.value = suite.Title;
      titleInput.dispatchEvent({ type: Fixtures.InputEvent, target: titleInput });

      const dialsSectionBefore = container.querySelector(suite.Selector.ProseDialsSection);
      assert.equal(dialsSectionBefore.open, false);
      assert.equal(container.querySelector(suite.Selector.ProseDialsBadge).textContent, suite.AllDefault);

      const densityOptions = container.querySelector(suite.Selector.DensitySelect).querySelectorAll(suite.OptionTag);
      assert.deepEqual(
        densityOptions.map((opt) => opt.value),
        ProseDialOptions.DensityOptions.map((opt) => opt.value),
      );

      const focusInputBefore = container.querySelector(suite.Selector.SessionFocusInput);
      focusInputBefore.value = suite.InvalidFocus;
      focusInputBefore.dispatchEvent({ type: Fixtures.InputEvent, target: focusInputBefore });

      container.querySelector(Fixtures.Selector.SectionOpeningBtn).click();
      container.querySelector(Fixtures.Selector.CreateCampaignBtn).click();

      const dialsSectionAfter = container.querySelector(suite.Selector.ProseDialsSection);
      assert.equal(dialsSectionAfter.open, true);
      const focusedInput = container.querySelector(suite.Selector.SessionFocusInput);
      assert.equal(focusedInput.getAttribute(suite.AriaInvalid), suite.TrueStr);
      assert.equal(documentRef.activeElement, focusedInput);
      assert.equal(wizardPayloads.length, suite.Zero);

      container.querySelector(suite.Selector.NoirPresetBtn).click();
      assert.equal(container.querySelector(suite.Selector.DensitySelect).value, ProseDialOptions.Density.Sparse);
      assert.equal(container.querySelector(suite.Selector.RegisterSelect).value, ProseDialOptions.Register.Hardboiled);
      assert.equal(container.querySelector(suite.Selector.ShowTellSelect).value, ProseDialOptions.ShowTell.StrictShow);
      assert.equal(container.querySelector(suite.Selector.PovTightnessSelect).value, ProseDialOptions.PovTightness.Tight);

      const repairedFocus = container.querySelector(suite.Selector.SessionFocusInput);
      repairedFocus.value = suite.CustomFocus;
      repairedFocus.dispatchEvent({ type: Fixtures.InputEvent, target: repairedFocus });
      assert.equal(container.querySelector(suite.Selector.ProseDialsBadge).textContent, suite.SixActive);

      container.querySelector(suite.Selector.ResetDialsBtn).click();
      assert.equal(container.querySelector(suite.Selector.DensitySelect).value, ProseDialOptions.Density.Unset);
      assert.equal(container.querySelector(suite.Selector.ProseDialsBadge).textContent, suite.AllDefault);

      container.querySelector(suite.Selector.NoirPresetBtn).click();
      assert.equal(container.querySelector(suite.Selector.ProseDialsBadge).textContent, suite.FiveActive);
      const avoidInput = container.querySelector(suite.Selector.AvoidWordsInput);
      avoidInput.value = suite.CustomAvoid;
      avoidInput.dispatchEvent({ type: Fixtures.InputEvent, target: avoidInput });

      container.querySelector(Fixtures.Selector.SectionOpeningBtn).click();
      container.querySelector(Fixtures.Selector.CreateCampaignBtn).click();
      await waitUntil(() => wizardPayloads.length === suite.One);

      const launched = wizardPayloads[suite.Zero];
      assert.equal(launched.proseDensity, ProseDialOptions.Density.Sparse);
      assert.equal(launched.vocabularyRegister, ProseDialOptions.Register.Hardboiled);
      assert.equal(launched.showTell, ProseDialOptions.ShowTell.StrictShow);
      assert.equal(launched.povTightness, ProseDialOptions.PovTightness.Tight);
      assert.equal(launched.avoidWords, suite.CustomAvoid);
      assert.equal(launched.styleAnchor, Fixtures.Empty);
      assert.equal(launched.sessionFocus, Fixtures.Empty);
      assert.ok(launched.genreFlavor.length > suite.Zero);
    } finally {
      view.destroy();
    }
  });
});
