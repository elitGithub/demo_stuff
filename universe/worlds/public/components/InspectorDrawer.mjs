import { AlertBanner } from './AlertBanner.mjs';
import { AppearancePrefs } from './AppearancePrefs.mjs';
import { BrainTab } from './BrainTab.mjs';
import { CollapsibleSection } from './CollapsibleSection.mjs';
import { EncountersTab } from './EncountersTab.mjs';
import { ErrorText } from './ErrorText.mjs';
import { FocusKeeper } from './FocusKeeper.mjs';
import { GlossaryTab } from './GlossaryTab.mjs';
import { ImageProviderOptionView } from './ImageProviderOptionView.mjs';
import { ItemsSubTab } from './ItemsSubTab.mjs';
import { ModalLayer } from './ModalLayer.mjs';
import { ModelCatalogView } from './ModelCatalogView.mjs';
import { ProseDialOptions } from './ProseDialOptions.mjs';
import { RelationsSubTab } from './RelationsSubTab.mjs';
import { SceneStyleOptions } from './SceneStyleOptions.mjs';
import { SceneStyleProfileEditor } from './SceneStyleProfileEditor.mjs';
import { TimeOfDayOptions } from './TimeOfDayOptions.mjs';

export class InspectorDrawer {
  static #SceneTabId = 'scene';
  static #CastTabId = 'cast';
  static #EncountersTabId = 'encounters';
  static #GlossaryTabId = 'glossary';
  static #MemoryTabId = 'memory';
  static #FindingsTabId = 'findings';
  static #BrainTabId = 'brain';
  static #BrainStopId = 'brain-stop';
  static #SettingsTabId = 'settings';
  static #SoloCampaignType = 'solo';
  static #EscapeKey = 'Escape';
  static #OverlayCallbackTypeError = 'callbacks.isOverlayAboveDrawerOpen must be null or a function.';
  static #BrainNoCampaignMessage = 'Select or create a campaign to see its brain.';
  static #GlossaryNoCampaignMessage = 'Select or create a campaign to manage world lore and story hooks.';
  static #EncountersNoCampaignMessage = 'Select or create a campaign to manage encounters.';

  static #Group = Object.freeze({
    Now: 'now',
    Cast: 'cast',
    World: 'world',
    Book: 'book',
    Settings: 'settings',
  });

  static #WorldSub = Object.freeze({
    Lore: 'lore',
    Hooks: 'hooks',
  });

  static #SubTabButtonIdPrefix = 'drawer-subtab-';

  static #EnsembleTabs = Object.freeze([
    Object.freeze({ id: InspectorDrawer.#Group.Now, label: 'Now' }),
    Object.freeze({ id: InspectorDrawer.#Group.Cast, label: 'Cast' }),
    Object.freeze({ id: InspectorDrawer.#Group.World, label: 'World' }),
    Object.freeze({ id: InspectorDrawer.#Group.Book, label: 'Book' }),
    Object.freeze({ id: InspectorDrawer.#Group.Settings, label: 'Settings' }),
  ]);

  static #SoloTabs = Object.freeze([
    Object.freeze({ id: InspectorDrawer.#Group.Now, label: 'Now' }),
    Object.freeze({ id: InspectorDrawer.#Group.Cast, label: 'Cast' }),
    Object.freeze({ id: InspectorDrawer.#Group.World, label: 'World' }),
    Object.freeze({ id: InspectorDrawer.#Group.Settings, label: 'Settings' }),
  ]);

  static #SubTabCopy = Object.freeze({
    MainAndRecurring: 'Main & Recurring',
    PlayerAndCast: 'Player & Cast',
    WalkOns: 'Encounters & NPCs',
    Encounters: 'Encounters',
    Lore: 'Lore',
    Hooks: 'Hooks',
    Memory: 'Memory',
    Findings: 'Findings',
    Brain: 'Brain',
    Book: 'Book',
    OutOfDate: 'Out of date',
    SubtabsClass: 'drawer-subtabs',
    SubtabBtnClass: 'subtab-btn',
    SubtabActiveClass: 'subtab-btn is-active',
    PendingDotClass: 'pending-dot',
    BookOutOfDateTitle: 'Memory out of date',
    BookOutOfDateAriaLabel: 'Book — Memory out of date',
    AriaLabel: 'aria-label',
    AriaHidden: 'aria-hidden',
    TitleAttr: 'title',
    SpanTag: 'span',
    WarningBadgeClass: 'is-warning',
    AriaSelected: 'aria-selected',
    RoleTablist: 'tablist',
    RoleTab: 'tab',
    TrueValue: 'true',
    FalseValue: 'false',
  });

  static #NowHud = Object.freeze({
    AlertsCardClass: 'inspector-section now-alerts-card',
    AlertsTitle: 'Alerts',
    AlertFindingsBtnId: 'now-alert-findings-btn',
    AlertBrainBtnId: 'now-alert-brain-btn',
    AlertBtnClass: 'btn btn-secondary btn-compact now-alert-btn',
    AlertListClass: 'now-alerts-list',
    SceneCardClass: 'inspector-section now-scene-card',
    ShowSceneBtnId: 'now-show-scene-btn',
    ShowSceneLabel: 'Show scene',
    EditSceneBtnId: 'now-edit-scene-btn',
    EditSceneLabel: 'Edit scene',
    CancelSceneBtnId: 'scene-edit-cancel-btn',
    SaveSceneBtnId: 'scene-edit-save-btn',
    SaveLabel: 'Save',
    CancelLabel: 'Cancel',
    SceneSummaryClass: 'now-scene-summary',
    SceneLocationClass: 'now-scene-location',
    SceneTimeClass: 'now-scene-time',
    UnspecifiedLocation: 'Unspecified location',
    DayPrefix: 'Day ',
    DotSep: ' · ',
    WeekdayOpen: ' (',
    WeekdayClose: ')',
    FactsHeading: 'Scene facts',
    FactsListClass: 'now-facts-list',
    FactRowClass: 'now-fact-row',
    FactKeyClass: 'now-fact-key',
    FactTextClass: 'now-fact-text',
    NoFactsLabel: 'No scene facts recorded.',
    HereTitle: 'Here Right Now',
    HereCardClass: 'inspector-section now-here-card',
    PresentHeading: 'Present',
    RemoteHeading: 'Remote',
    SubheadingClass: 'now-subheading',
    CastListClass: 'now-cast-list',
    CastRowClass: 'now-cast-row',
    CastMainClass: 'now-cast-main',
    CastLinkClass: 'now-cast-link',
    NoPresentLabel: 'No one is physically here right now.',
    WalkOnLabel: 'NPC',
    WalkOnPillClass: 'walkon-pill',
    AbsentSectionId: 'now-absent-cast-section',
    AbsentSectionKey: 'absent',
    AbsentTitlePrefix: 'Absent (',
    AbsentTitleSuffix: ')',
    HooksTitle: 'Active Story Hooks',
    HooksCardClass: 'inspector-section now-hooks-card',
    HooksManageBtnId: 'now-manage-hooks-btn',
    ManageLabel: 'Manage',
    HooksListClass: 'card-list',
    HookItemClass: 'item-card',
    NoActiveHooksLabel: 'No active story hooks right now.',
    UnusedPrefix: 'Unused hooks: ',
    HookActiveStatus: 'active',
    HookUnusedStatus: 'unused',
    ActiveLabel: 'Active',
    ConsequencePrefix: 'Consequence: ',
    AvatarContainerClass: 'now-avatar',
    AvatarImgClass: 'now-avatar-img',
    AvatarBadgeClass: 'now-avatar-badge',
    CastAvatarContainerClass: 'cast-avatar',
    CastAvatarImgClass: 'cast-avatar-img',
    CastAvatarBadgeClass: 'cast-avatar-badge',
    AvatarValidTokens: new Set(['sage', 'rose', 'amber', 'slate', 'plum', 'teal', 'indigo', 'coral']),
    AvatarPlayerToken: 'player',
    AvatarSlateToken: 'slate',
    DefaultInitials: 'CH',
    WhitespacePattern: /\s+/,
    PublicLabel: 'Public',
    PrivateLabel: 'Private',
    BusyLabels: Object.freeze({
      empty: 'Empty',
      sparse: 'Sparse',
      busy: 'Busy',
      packed: 'Packed',
    }),
    SettingLabels: Object.freeze({
      indoors: 'Indoors',
      outdoors: 'Outdoors',
    }),
  });

  static #Flashback = Object.freeze({
    BadgeLabel: 'Flashback',
    BadgeClass: 'scene-ribbon-flashback-badge',
    EraFallback: 'Past',
    SuspendedSectionClass: 'inspector-section inspector-suspended-summary',
    SuspendedHeading: 'Suspended Present Scene',
    SuspendedParticipantsLabel: 'Present company: ',
    SuspendedNoParticipants: 'No participants',
    ClockPausedHint: 'Present-day clock is paused during a flashback.',
    HooksPausedHint: 'Present-day hooks are paused during a flashback and resume when it ends.',
    CommaSpace: ', ',
    RemoteSuffix: ' (remote)',
    NpcPresenceActive: 'active',
    NpcPresenceRemote: 'remote',
    SectionTag: 'section',
    HeadingTag: 'h3',
    One: 1,
  });

  static #AvatarSettings = Object.freeze({
    SectionHeading: 'Image Generation',
    FieldLabel: 'Default avatar image model',
    InputId: 'settings-avatar-image-model',
    SelectId: 'settings-avatar-image-model-select',
    Placeholder: 'Optional OpenRouter image model (e.g. google/gemini-2.5-flash-image)',
    QuickPickAriaLabel: 'Default avatar image model quick pick',
    SceneFieldLabel: 'Default scene image model',
    SceneInputId: 'settings-scene-image-model',
    SceneSelectId: 'settings-scene-image-model-select',
    SceneQuickPickAriaLabel: 'Default scene image model quick pick',
    EmptyOption: 'None (choose image model...)',
    ModerationSelectId: 'settings-image-moderation',
    SafetyToleranceSelectId: 'settings-image-safety-tolerance',
    ModerationDraftKey: 'imageModeration',
    SafetyToleranceDraftKey: 'imageSafetyTolerance',
    OptionTag: 'option',
    ParagraphTag: 'p',
    FieldHintClass: 'field-hint',
  });

  static #MemorySections = Object.freeze([
    { id: 'items', label: 'Items' },
    { id: 'relations', label: 'Relations & Pacts' },
    { id: 'subjects', label: 'Subjects' },
    { id: 'facts', label: 'Facts' },
    { id: 'threads', label: 'Threads' },
    { id: 'rulings', label: 'Rulings' },
  ]);

  static #WorldStateUi = Object.freeze({
    ItemsSectionId: 'items',
    RelationsSectionId: 'relations',
    MigratedAtKey: 'worldStateMigratedAt',
    Zero: 0,
    One: 1,
    Empty: '',
    StringType: 'string',
    ObjectType: 'object',
    FunctionType: 'function',
    Phase: Object.freeze({
      Idle: 'idle',
      Running: 'running',
      Error: 'error',
      Review: 'review',
    }),
    HolderKind: Object.freeze({
      Place: 'place',
      Storage: 'storage',
    }),
    Ids: Object.freeze({
      Banner: 'memory-migration-banner',
      PreviewBtn: 'memory-migration-preview-btn',
      DismissBtn: 'memory-migration-dismiss-btn',
      ModalBackdrop: 'memory-migration-modal',
      ModalTitle: 'memory-migration-modal-title',
      CloseBtn: 'memory-migration-close-btn',
      CancelBtn: 'memory-migration-cancel-btn',
      RetryBtn: 'memory-migration-retry-btn',
      ApplyBtn: 'memory-migration-apply-btn',
      ProgressBar: 'memory-migration-progress-bar',
      ProgressLabel: 'memory-migration-progress-label',
      ProgressCount: 'memory-migration-progress-count',
      KeptBox: 'memory-migration-kept-box',
      ItemCheckPrefix: 'migration-item-check-',
      RelCheckPrefix: 'migration-rel-check-',
      PactCheckPrefix: 'migration-pact-check-',
      RetireCheckPrefix: 'migration-retire-check-',
    }),
    Css: Object.freeze({
      Banner: 'world-state-migration-banner',
      BannerHeader: 'section-header',
      BannerTitle: 'item-title',
      BannerCopy: 'item-meta',
      BannerActions: 'world-state-migration-actions',
      Backdrop: 'modal-backdrop',
      ModalCard: 'modal-card world-state-migration-modal',
      ModalHeader: 'modal-header',
      ModalTitle: 'modal-title',
      ModalBody: 'modal-body world-state-migration-body',
      ModalFooter: 'modal-footer',
      ModalFooterActions: 'modal-footer-actions',
      GroupHeading: 'world-state-migration-group-title',
      Checklist: 'world-state-migration-list',
      CheckRow: 'checkbox-row world-state-migration-row',
      RowDetail: 'item-meta',
      DuplicateBox: 'world-state-duplicate-box',
      ProgressPanel: 'migration-progress-panel',
      ProgressBar: 'migration-progress-bar',
      ProgressLabel: 'migration-progress-label',
      ProgressCount: 'item-meta migration-progress-count',
      KeptBox: 'migration-kept-box',
      KeptRow: 'migration-kept-row',
      KeptReason: 'item-meta migration-kept-reason',
      HolderBadge: 'badge migration-holder-badge',
      ItemRowContent: 'migration-item-row-content',
      RetireSnippet: 'migration-retire-snippet',
      AlertWarning: 'inline-alert is-warning',
      AlertDanger: 'inline-alert is-danger',
      AlertInfo: 'inline-alert',
    }),
    Copy: Object.freeze({
      BannerTitle: 'Migrate legacy world state to tables',
      BelongingSingular: ' belonging fact',
      BelongingPlural: ' belonging facts',
      RelationSingular: ' relation fact',
      RelationPlural: ' relation facts',
      CountJoin: ' and ',
      BannerSuffix: ' can be converted into structured Items, Relationships & Pacts tables.',
      BannerGenericSuffix: ' legacy facts can be converted into structured Items, Relationships & Pacts tables.',
      PreviewBtn: 'Preview migration',
      PreviewingBtn: 'Previewing...',
      DismissBtn: 'Dismiss',
      DismissingBtn: 'Dismissing...',
      ModalTitle: 'Review World-State Migration',
      CloseBtn: 'Close',
      CancelBtn: 'Cancel',
      RetryBtn: 'Retry',
      ApplyBtn: 'Apply migration',
      ApplyingBtn: 'Applying...',
      PreparingLabel: 'Preparing world-state migration preview...',
      FactsProcessedSep: ' / ',
      FactsProcessedSuffix: ' facts analyzed',
      ItemsHeadingPrefix: 'Proposed Items (',
      RelsHeadingPrefix: 'Proposed Standing Relationships (',
      PactsHeadingPrefix: 'Proposed Pacts & Oaths (',
      RetiredHeadingPrefix: 'Legacy Scribe Facts to Retire (',
      KeptHeadingPrefix: 'Kept in Scribe (untouched) (',
      DuplicatesHeading: 'Flagged Superseded / Duplicate Facts',
      HeadingSuffix: ')',
      EmptyPreview: 'No structured entries proposed. Apply to mark this campaign migrated to structured world-state tables, or cancel.',
      KeptOnlyPreview: 'No structured entries proposed. All listed legacy facts stay in Scribe; apply to switch this campaign to structured world-state tables, or cancel.',
      PlaceBadge: 'place',
      StorageBadge: 'storage',
      HiddenTag: ' [hidden]',
      PinnedTag: ' [pinned]',
      RelArrow: ' -> ',
      PactArrow: ' <-> ',
      ColonSpace: ': ',
      CommaSpace: ', ',
      SupersededBy: ' superseded by ',
      DashSpace: ' - ',
      RetireDash: ' — ',
      ReasonPrefix: 'Reason: ',
      ParenOpen: ' (',
      ParenClose: ')',
    }),
    Tag: Object.freeze({
      Div: 'div',
      H2: 'h2',
      H3: 'h3',
      H4: 'h4',
      P: 'p',
      Span: 'span',
      Label: 'label',
      Input: 'input',
      Progress: 'progress',
    }),
    Attr: Object.freeze({
      Role: 'role',
      Dialog: 'dialog',
      AriaModal: 'aria-modal',
      AriaLabelledBy: 'aria-labelledby',
      AriaLive: 'aria-live',
      AriaPolite: 'polite',
      TrueStr: 'true',
      CheckboxType: 'checkbox',
      Max: 'max',
      Value: 'value',
    }),
    Event: Object.freeze({
      Click: 'click',
      Change: 'change',
    }),
    Variant: Object.freeze({
      Primary: 'primary',
      Secondary: 'secondary',
      Ghost: 'ghost',
    }),
  });

  static #ModelSlots = Object.freeze([
    { key: 'director', label: 'Director model' },
    { key: 'composer', label: 'Narrator model' },
    { key: 'main', label: 'Main character model' },
    { key: 'recurring', label: 'Recurring character model' },
    { key: 'scribe', label: 'Scribe model' },
    { key: 'pedant', label: 'Pedant model' },
    { key: 'muse', label: 'Muse model' },
    { key: 'bookPass', label: 'Book pass model' },
    { key: 'brainRound', label: 'Brain round model' },
    Object.freeze({ key: 'proseFallback', label: 'Prose Fallback (optional)', optional: true }),
    Object.freeze({ key: 'logicFallback', label: 'Logic Fallback (optional)', optional: true }),
  ]);

  static #ReasoningValues = Object.freeze({
    Default: 'default',
    None: 'none',
    Minimal: 'minimal',
    Low: 'low',
    Medium: 'medium',
    High: 'high',
  });

  static #ReasoningOptions = Object.freeze([
    Object.freeze({ value: InspectorDrawer.#ReasoningValues.Default, label: 'Provider default' }),
    Object.freeze({ value: InspectorDrawer.#ReasoningValues.None, label: 'Off (none)' }),
    Object.freeze({ value: InspectorDrawer.#ReasoningValues.Minimal, label: 'Minimal' }),
    Object.freeze({ value: InspectorDrawer.#ReasoningValues.Low, label: 'Low' }),
    Object.freeze({ value: InspectorDrawer.#ReasoningValues.Medium, label: 'Medium' }),
    Object.freeze({ value: InspectorDrawer.#ReasoningValues.High, label: 'High' }),
  ]);

  static #ReasoningValueSet = Object.freeze(
    new Set(InspectorDrawer.#ReasoningOptions.map((optionDef) => optionDef.value)),
  );

  static #SamplingSlotDefaults = Object.freeze({
    director: Object.freeze({
      temperature: 0.3,
      minP: null,
      frequencyPenalty: null,
      presencePenalty: null,
      reasoning: InspectorDrawer.#ReasoningValues.Minimal,
    }),
    composer: Object.freeze({
      temperature: 0.7,
      minP: 0.06,
      frequencyPenalty: 0.15,
      presencePenalty: 0.15,
      reasoning: InspectorDrawer.#ReasoningValues.None,
    }),
    main: Object.freeze({
      temperature: 0.7,
      minP: 0.06,
      frequencyPenalty: 0.15,
      presencePenalty: 0.15,
      reasoning: InspectorDrawer.#ReasoningValues.None,
    }),
    recurring: Object.freeze({
      temperature: 0.7,
      minP: 0.06,
      frequencyPenalty: 0.15,
      presencePenalty: 0.15,
      reasoning: InspectorDrawer.#ReasoningValues.None,
    }),
    scribe: Object.freeze({
      temperature: 0.2,
      minP: null,
      frequencyPenalty: null,
      presencePenalty: null,
      reasoning: InspectorDrawer.#ReasoningValues.Minimal,
    }),
    pedant: Object.freeze({
      temperature: 0.2,
      minP: null,
      frequencyPenalty: null,
      presencePenalty: null,
      reasoning: InspectorDrawer.#ReasoningValues.None,
    }),
    muse: Object.freeze({
      temperature: 0.7,
      minP: 0.06,
      frequencyPenalty: 0.15,
      presencePenalty: 0.15,
      reasoning: InspectorDrawer.#ReasoningValues.Minimal,
    }),
    bookPass: Object.freeze({
      temperature: 0.2,
      minP: null,
      frequencyPenalty: null,
      presencePenalty: null,
      reasoning: InspectorDrawer.#ReasoningValues.Low,
    }),
    brainRound: Object.freeze({
      temperature: 0.3,
      minP: null,
      frequencyPenalty: null,
      presencePenalty: null,
      reasoning: InspectorDrawer.#ReasoningValues.Minimal,
    }),
    proseFallback: Object.freeze({
      temperature: 0.7,
      minP: 0.06,
      frequencyPenalty: 0.15,
      presencePenalty: 0.15,
      reasoning: InspectorDrawer.#ReasoningValues.Minimal,
    }),
    logicFallback: Object.freeze({
      temperature: 0.3,
      minP: null,
      frequencyPenalty: null,
      presencePenalty: null,
      reasoning: InspectorDrawer.#ReasoningValues.Minimal,
    }),
  });

  static #SamplingFields = Object.freeze({
    Temperature: 'temperature',
    MinP: 'minP',
    FrequencyPenalty: 'frequencyPenalty',
    PresencePenalty: 'presencePenalty',
    Reasoning: 'reasoning',
  });

  static #SamplingInputIdPrefix = Object.freeze({
    Temperature: 'settings-temp-',
    MinP: 'settings-minp-',
    FrequencyPenalty: 'settings-freqpen-',
    PresencePenalty: 'settings-prespen-',
    Reasoning: 'settings-reasoning-',
  });

  static #SamplingBounds = Object.freeze({
    MinTemperature: 0,
    MaxTemperature: 2,
    TemperatureStep: '0.05',
    MinPMin: 0,
    MinPMax: 1,
    MinPStep: '0.01',
    MinPenalty: -2,
    MaxPenalty: 2,
    PenaltyStep: '0.05',
  });

  static #SamplingLabels = Object.freeze({
    Temperature: 'Temperature',
    MinP: 'Min P',
    FrequencyPenalty: 'Freq. penalty',
    PresencePenalty: 'Pres. penalty',
    Reasoning: 'Reasoning',
    TemperaturePlaceholder: 'Blank = default',
    MinPPlaceholder: 'Blank = omit',
    PenaltyPlaceholder: 'Blank = omit',
    GridClass: 'form-grid-two',
    NumberInputType: 'number',
    ControlClass: 'field-control',
    InputEvent: 'input',
    SelectTag: 'select',
    OptionTag: 'option',
    ChangeEvent: 'change',
    ReasoningInvalidSuffix: ' Reasoning must be a valid option.',
  });

  static #NumericSamplingSpecs = Object.freeze([
    Object.freeze({
      field: InspectorDrawer.#SamplingFields.Temperature,
      idPrefix: InspectorDrawer.#SamplingInputIdPrefix.Temperature,
      label: InspectorDrawer.#SamplingLabels.Temperature,
      min: InspectorDrawer.#SamplingBounds.MinTemperature,
      max: InspectorDrawer.#SamplingBounds.MaxTemperature,
      step: InspectorDrawer.#SamplingBounds.TemperatureStep,
      placeholder: InspectorDrawer.#SamplingLabels.TemperaturePlaceholder,
    }),
    Object.freeze({
      field: InspectorDrawer.#SamplingFields.MinP,
      idPrefix: InspectorDrawer.#SamplingInputIdPrefix.MinP,
      label: InspectorDrawer.#SamplingLabels.MinP,
      min: InspectorDrawer.#SamplingBounds.MinPMin,
      max: InspectorDrawer.#SamplingBounds.MinPMax,
      step: InspectorDrawer.#SamplingBounds.MinPStep,
      placeholder: InspectorDrawer.#SamplingLabels.MinPPlaceholder,
    }),
    Object.freeze({
      field: InspectorDrawer.#SamplingFields.FrequencyPenalty,
      idPrefix: InspectorDrawer.#SamplingInputIdPrefix.FrequencyPenalty,
      label: InspectorDrawer.#SamplingLabels.FrequencyPenalty,
      min: InspectorDrawer.#SamplingBounds.MinPenalty,
      max: InspectorDrawer.#SamplingBounds.MaxPenalty,
      step: InspectorDrawer.#SamplingBounds.PenaltyStep,
      placeholder: InspectorDrawer.#SamplingLabels.PenaltyPlaceholder,
    }),
    Object.freeze({
      field: InspectorDrawer.#SamplingFields.PresencePenalty,
      idPrefix: InspectorDrawer.#SamplingInputIdPrefix.PresencePenalty,
      label: InspectorDrawer.#SamplingLabels.PresencePenalty,
      min: InspectorDrawer.#SamplingBounds.MinPenalty,
      max: InspectorDrawer.#SamplingBounds.MaxPenalty,
      step: InspectorDrawer.#SamplingBounds.PenaltyStep,
      placeholder: InspectorDrawer.#SamplingLabels.PenaltyPlaceholder,
    }),
  ]);

  static #DecimalNumberPattern = /^[+-]?(?:\d+(?:\.\d+)?|\.\d+)$/;

  static #SceneStylesHeading = 'Scene styles (defaults for new campaigns)';

  static #StyleNone = 'none';
  static #StyleNoneLabel = 'Normal';
  static #StyleAutomaticValue = '';
  static #StyleAutomaticLabel = 'Automatic';
  static #SceneStylePinId = 'scene-style-pin';
  static #SceneStyleKey = 'style';
  static #PinnedStyleKey = 'pinnedStyle';

  static #SceneTime = Object.freeze({
    SelectId: 'scene-time-input',
    SelectTag: 'select',
    OptionTag: 'option',
    ControlClass: 'field-control',
    ChangeEvent: 'change',
    FieldLabel: 'Time label',
  });
  static #SceneFields = Object.freeze({
    DefaultDay: '1',
    PublicType: 'public',
    PrivateType: 'private',
    LocationInputId: 'scene-location-input',
    BusySelectId: 'scene-busy-select',
    SettingSelectId: 'scene-setting-select',
    DayOfWeekInputId: 'scene-day-of-week-input',
    FactKeyPrefix: 'scene-fact-key-',
    FactTextPrefix: 'scene-fact-text-',
    FactRemovePrefix: 'scene-fact-remove-',
    FactAddButtonId: 'scene-fact-add-btn',
    BusyLabel: 'Busy level',
    SettingLabel: 'Setting',
    DayOfWeekLabel: 'Day of week',
    DayOfWeekPlaceholder: 'Optional (e.g. Tuesday)',
    FactsHeading: 'Scene facts',
    AddFactLabel: 'Add fact',
    FactKeyPlaceholder: 'Fact key',
    FactTextPlaceholder: 'Fact text',
    FactKeyAriaLabel: 'Scene fact key',
    FactTextAriaLabel: 'Scene fact text',
    RemoveLabel: 'Remove',
    MaxDayOfWeekLength: 32,
    MaxSceneFacts: 20,
    MaxFactKeyLength: 40,
    MaxFactTextLength: 200,
    RemoveCount: 1,
    ControlClass: 'field-control',
    GridTwoClass: 'form-grid-two',
    GroupClass: 'field-group',
    HeaderClass: 'section-header',
    LabelClass: 'field-label',
    FactsListClass: 'scene-fact-list',
    FactRowClass: 'scene-fact-row',
    FactKeyClass: 'field-control scene-fact-key',
    FactTextClass: 'field-control scene-fact-text',
    DivTag: 'div',
    SpanTag: 'span',
    InputTag: 'input',
    SelectTag: 'select',
    OptionTag: 'option',
    TextType: 'text',
    InputEvent: 'input',
    ChangeEvent: 'change',
    GhostVariant: 'ghost',
    SecondaryVariant: 'secondary',
    FactKeyForbiddenPattern: /[\p{Cc}<>:]/u,
    TextForbiddenPattern: /[\p{Cc}<>]/u,
    FactKeyForbiddenError: 'Scene fact keys must not contain <, >, :, or control characters.',
    FactKeyEmptyError: 'Every scene fact must have a non-empty key.',
    FactKeyTooLongError: 'Scene fact keys must be 40 characters or fewer.',
    FactKeyDuplicateError: 'Duplicate scene fact key: ',
    FactTextForbiddenError: 'Scene fact text must not contain <, >, or control characters.',
    FactTextEmptyError: 'Every scene fact must have non-empty text.',
    FactTextTooLongError: 'Scene fact text must be 200 characters or fewer.',
    TooManyFactsError: 'A scene can have at most 20 facts.',
    DayOfWeekForbiddenError: 'Day of week must not contain <, >, or control characters.',
    DayOfWeekTooLongError: 'Day of week must be 32 characters or fewer.',
    MalformedTextError: 'Scene fields must contain valid well-formed text.',
  });
  static #BusyLevelOptions = Object.freeze([
    Object.freeze({ value: '', label: '(Unset)' }),
    Object.freeze({ value: 'empty', label: 'Empty' }),
    Object.freeze({ value: 'sparse', label: 'Sparse' }),
    Object.freeze({ value: 'busy', label: 'Busy' }),
    Object.freeze({ value: 'packed', label: 'Packed' }),
  ]);
  static #SceneSettingOptions = Object.freeze([
    Object.freeze({ value: '', label: '(Unset)' }),
    Object.freeze({ value: 'indoors', label: 'Indoors' }),
    Object.freeze({ value: 'outdoors', label: 'Outdoors' }),
  ]);
  static #SceneBusyValueSet = Object.freeze(
    new Set(InspectorDrawer.#BusyLevelOptions.filter((optionDef) => optionDef.value !== '').map((optionDef) => optionDef.value)),
  );
  static #SceneSettingValueSet = Object.freeze(
    new Set(InspectorDrawer.#SceneSettingOptions.filter((optionDef) => optionDef.value !== '').map((optionDef) => optionDef.value)),
  );
  static #MaxRepliesInputId = 'settings-max-replies';
  static #ReplyReserveInputId = 'settings-reply-reserve';
  static #SceneStyleTextareaIdPrefix = 'settings-scene-style-';
  static #MaxRepliesMin = 1;
  static #MaxRepliesMax = 5;
  static #ReplyReserveMin = 1;
  static #DefaultMaxReplies = 1;
  static #DefaultReplyReserve = 3000;
  static #BrainRoundTurnsInputId = 'settings-brain-round-turns';
  static #BrainRoundTurnsLabel = 'Turns a brain round reads in full';
  static #BrainRoundTurnsMin = 10;
  static #DefaultBrainRoundTurns = 50;
  static #BrainRoundAutoApply = Object.freeze({
    InputId: 'settings-brain-round-auto-apply',
    Label: 'Auto-apply scene-break Brain Rounds',
    LabelTag: 'label',
    InputTag: 'input',
    SpanTag: 'span',
    RowClass: 'checkbox-row',
    CheckboxType: 'checkbox',
    ChangeEvent: 'change',
  });
  static #SoloDirectorHistoryTurnsInputId = 'settings-solo-director-history-turns';
  static #SoloDirectorHistoryTurnsLabel = 'Solo Director history (turns)';
  static #DefaultSoloDirectorHistoryTurns = 24;
  static #SoloDirectorHistoryTurnsMin = 2;
  static #SoloDirectorHistoryTurnsMax = 100;
  static #BookPassIntervalInputId = 'settings-book-pass-interval';
  static #BookPassIntervalLabel = 'Book pass interval (scenes)';
  static #DefaultBookPassInterval = 1;
  static #BookPassIntervalMin = 0;
  static #BookPassIntervalMax = 50;
  static #MemoryBookPass = Object.freeze({
    ButtonId: 'memory-book-pass-btn',
    Label: 'Run book pass',
    BusyLabel: 'Auditing...',
    HeaderActionsClass: 'header-actions',
    SkippedNoTurns: 'no_scene_turns',
    SkippedNoModel: 'model_not_configured',
    SkippedNoTurnsMessage: 'Book pass skipped: no completed scene turns to audit yet.',
    SkippedNoModelMessage: 'Book pass skipped: Book pass model is not configured.',
    SkippedGenericPrefix: 'Book pass skipped: ',
    ScenePrefix: 'Book pass (Scene ',
    SceneSuffix: '): ',
    CleanSuffix: 'Book already clean.',
    UpdatedSuffix: ' updated',
    ThreadsClosedSingular: '1 thread closed',
    ThreadsClosedPluralSuffix: ' threads closed',
    ThreadsOpenedSingular: '1 thread opened',
    ThreadsOpenedPluralSuffix: ' threads opened',
    FactsEndedSingular: '1 fact ended',
    FactsEndedPluralSuffix: ' facts ended',
    WorldStateUpdatedSuffix: ' world-state updated',
    WarningsPrefix: ' Warnings: ',
    WarningsOnlyPrefix: 'Warnings: ',
    WarningSeparator: '; ',
    MemoryUpdatePrefix: 'Memory updated: ',
    MemoryUpdateWarningPrefix: 'Memory updated with warnings: ',
    PartSeparator: ', ',
    Period: '.',
    One: 1,
  });
  static #TellScribe = Object.freeze({
    Title: 'Tell Scribe',
    InstructionLabel: 'Instruction',
    Placeholder: 'State a canonical ruling or fact update directly to Scribe...',
    InputId: 'tell-scribe-input',
    InputRows: 2,
    PreviewButtonLabel: 'Preview changes',
    PreviewBusyLabel: 'Previewing...',
    ApplyButtonLabel: 'Apply to book',
    ApplyBusyLabel: 'Applying...',
    CancelLabel: 'Cancel',
    EmptyInstructionError: 'Enter an instruction for Scribe first.',
    ProposedChangesTitle: 'Proposed book changes',
    RefusedPrefix: 'Refused: ',
    RefusedSeparator: '; ',
    PrimaryVariant: 'primary',
    SecondaryVariant: 'secondary',
    SectionTag: 'section',
    HeadingTag: 'h3',
    TextareaTag: 'textarea',
    DivTag: 'div',
    InputEvent: 'input',
    SectionClass: 'inspector-section',
    SectionTitleClass: 'section-title',
    FieldControlClass: 'field-control',
    ActionRowClass: 'action-row-end',
    CardClass: 'item-card',
    ItemTitleClass: 'item-title',
    ItemCopyClass: 'item-copy',
  });
  static #BookConceal = Object.freeze({
    ButtonLabel: 'Conceal',
    ButtonIdPrefix: 'memory-conceal-btn-',
    FormIdPrefix: 'memory-conceal-form-',
    CheckboxIdPrefix: 'memory-conceal-knower-',
    CancelIdPrefix: 'memory-conceal-cancel-',
    SaveIdPrefix: 'memory-conceal-save-',
    HeadingLabel: 'Who currently knows this fact?',
    CancelLabel: 'Cancel',
    SaveLabel: 'Save',
    SavingLabel: 'Saving...',
    EmptyKnowersError: 'Select at least one character who knows this fact.',
    EveryoneValue: 'Everyone',
    FormTag: 'form',
    DivTag: 'div',
    SpanTag: 'span',
    LabelTag: 'label',
    InputTag: 'input',
    CheckboxType: 'checkbox',
    SubmitType: 'submit',
    ChangeEvent: 'change',
    SubmitEvent: 'submit',
    PrimaryVariant: 'primary',
    SecondaryVariant: 'secondary',
    FormClass: 'lorebook-form',
    FieldGroupClass: 'field-group',
    FieldLabelClass: 'field-label',
    CheckboxGridClass: 'template-checkbox-grid',
    CheckboxRowClass: 'checkbox-row',
    ActionRowClass: 'action-row-end',
    StringType: 'string',
    FunctionType: 'function',
  });
  static #FactScope = Object.freeze({
    Public: 'public',
    Domain: 'domain',
    Scene: 'scene',
    Hidden: 'hidden',
    EveryoneValue: 'Everyone',
    HiddenLabel: 'Hidden',
    SceneLabel: 'Scene only',
    DomainPrefix: 'Domain: ',
    DomainSeparator: ', ',
    WarningClass: 'is-warning',
    HeaderRowClass: 'item-card-row',
    DivTag: 'div',
  });
  static #IntegerPattern = /^\d+$/;
  static #SceneStyleMetaClass = 'item-meta scene-style-meta';
  static #SceneStyleStatusClass = 'scene-style-status';
  static #SettingsStylesSectionClass = 'settings-styles-section';
  static #SettingsStyleTextareaClass = 'field-control settings-style-textarea';

  static #FilterPlaceholder = 'Filter OpenRouter models...';
  static #RefreshButtonId = 'settings-refresh-models';
  static #CloseButtonId = 'drawer-close';
  static #OpenButtonIdPrefix = 'cast-open-';
  static #OpenButtonLabel = 'Edit';
  static #TabButtonIdPrefix = 'drawer-tab-';
  static #ApplyDefaultsButtonId = 'settings-apply-defaults';
  static #GlobalDefaultsEditorButtonId = 'settings-global-defaults-editor';
  static #BackToCampaignSettingsButtonId = 'settings-back-to-campaign';
  static #ClearKeyButtonId = 'settings-clear-key';
  static #CancelButtonId = 'settings-cancel';
  static #SaveButtonId = 'settings-save';
  static #ScrollSelector = '.drawer-body';
  static #EmptyText = '';
  static #SettingsNumbers = Object.freeze({
    Zero: 0,
    DecimalRadix: 10,
  });
  static #SettingsText = Object.freeze({
    NoCampaignHeading: 'Models & Defaults',
    CampaignHeading: 'Campaign models & sampling (this campaign only)',
    GlobalEditorHeading: 'Global model & sampling defaults (for new campaigns)',
    SuggestedDefaultsButton: 'Apply suggested defaults',
    UseDefaultsButton: 'Use defaults',
    UseCatalogDefaultsButton: 'Use catalog defaults',
    GlobalEditorButton: 'Global default editor',
    BackToCampaignButton: 'Back to campaign settings',
    SaveButton: 'Save',
    SaveGlobalButton: 'Save global defaults',
    CancelButton: 'Cancel',
    SavingLabel: 'Saving...',
    SavedSuccess: 'Settings saved.',
    GlobalSavedSuccess: 'Global defaults saved.',
    KeyClearedSuccess: 'Saved key override cleared.',
    PrefillNotice: 'Suggested unrestricted defaults are prefilled below. Review and click Save to apply.',
    ModelFilterLabel: 'Model picker filter',
    ModelFilterId: 'settings-model-filter',
    ModelInputIdPrefix: 'settings-model-',
    ModelPickerIdPrefix: 'settings-model-picker-',
    ModelPlaceholder: 'provider/model-name',
    OptionalGlobalPlaceholder: 'None (optional)',
    OptionalCampaignPlaceholder: 'None (inherit global)',
    QuickPickSuffix: ' quick pick',
    FormClass: 'inspector-section',
    TitleClass: 'section-title',
    CatalogBarClass: 'model-catalog-bar',
    ModeActionsClass: 'settings-mode-actions',
    CatalogStatusClass: 'item-meta',
    SlotGroupClass: 'model-slot-group',
    ControlClass: 'field-control',
    PickerClass: 'field-control model-picker-select',
    FooterClass: 'action-row-end',
    FormTag: 'form',
    HeadingTag: 'h3',
    DivTag: 'div',
    InputTag: 'input',
    SelectTag: 'select',
    SearchType: 'search',
    TextType: 'text',
    NumberType: 'number',
    IntegerStep: '1',
    SubmitType: 'submit',
    InputEvent: 'input',
    ChangeEvent: 'change',
    SubmitEvent: 'submit',
    PrimaryVariant: 'primary',
    SecondaryVariant: 'secondary',
    InfoLevel: 'info',
    WarningLevel: 'warning',
    DangerLevel: 'danger',
    SuccessLevel: 'success',
    AriaLabelAttr: 'aria-label',
    ReplaceWarningsOption: 'replaceWarnings',
    PublicOddsError: 'Default public odds must be a non-negative integer.',
    PrivateOddsError: 'Default private odds must be a non-negative integer.',
    ScribeIntervalError: 'Default Scribe interval must be a non-negative integer.',
    DailyWarnError: 'Daily spend warning must be a non-negative number or blank.',
  });
  static #ProseDialsUi = Object.freeze({
    CardId: 'inspector-prose-dials-form',
    BadgeId: 'inspector-prose-dials-badge',
    DensityId: 'inspector-prose-density',
    ShowTellId: 'inspector-prose-show-tell',
    PovTightnessId: 'inspector-prose-pov-tightness',
    SessionFocusId: 'inspector-prose-session-focus',
    CancelBtnId: 'inspector-prose-dials-cancel',
    SaveBtnId: 'inspector-prose-dials-save',
    CardClass: 'inspector-section inspector-prose-dials-card',
    HeaderClass: 'prose-card-header',
    BadgeClass: 'prose-dials-badge',
    BadgeActiveClass: 'prose-dials-badge is-active',
    GridClass: 'prose-dials-grid',
    Heading: 'Campaign prose dials',
    DensityLabel: 'Prose density',
    ShowTellLabel: 'Show / tell',
    PovTightnessLabel: 'POV tightness',
    SessionFocusLabel: 'Session focus',
    SessionFocusPlaceholder: 'Optional arc focus for this session (max 300 chars)',
    SaveButton: 'Save prose dials',
    SavedSuccess: 'Prose dials saved.',
    SectionTag: 'section',
    SpanTag: 'span',
    OptionTag: 'option',
    KeydownEvent: 'keydown',
    EnterKey: 'Enter',
    AriaInvalidAttr: 'aria-invalid',
    TrueAttr: 'true',
    HashPrefix: '#',
  });

  static #CastSearchInputId = 'cast-search-input';
  static #CastArchiveCheckId = 'cast-include-archived';
  static #SceneManageEncountersBtnId = 'scene-manage-encounters-btn';
  static #ScenePresenceIdPrefix = 'scene-presence-';
  static #RemoteBadgeSuffix = ' (Remote)';
  static #ManageInEncountersLabel = 'NPCs';
  static #MaxCastQueryLength = 100;
  static #ControlCharPattern = /\p{Cc}/u;
  static #CastSearchPlaceholder = 'Search cast by name, slug, or alias...';
  static #SearchLabel = 'Search';
  static #ClearLabel = 'Clear';
  static #LoadingLabel = 'Loading...';
  static #QueryTooLongMessage = `Search text must be ${InspectorDrawer.#MaxCastQueryLength} characters or fewer.`;
  static #QueryControlCharMessage = 'Search text must not contain control characters.';
  static #CastLoadingMessage = 'Loading cast...';
  static #CastFailedMessage = 'Cast could not be loaded.';
  static #CastTitle = 'Cast';
  static #MemoryBusyKey = Object.freeze({ Loading: 'loading', LoadingMore: 'loadingMore' });
  static #CastLoadState = Object.freeze({ Loading: 'loading', Ready: 'ready', Failed: 'failed' });
  static #PresentMode = Object.freeze({ value: 'present', label: 'Present', rank: 0 });
  static #RemoteMode = Object.freeze({ value: 'remote', label: 'Remote', rank: 1 });
  static #AbsentMode = Object.freeze({ value: 'absent', label: 'Absent', rank: 2 });
  static #PresenceModes = Object.freeze([
    InspectorDrawer.#PresentMode,
    InspectorDrawer.#RemoteMode,
    InspectorDrawer.#AbsentMode,
  ]);
  static #Findings = Object.freeze({
    DismissAllButtonId: 'findings-dismiss-all-btn',
    DismissAllLabel: 'Dismiss all',
    KindContradiction: 'contradiction',
    KindSecretLeak: 'secret_leak',
    KindNameMismatch: 'name_mismatch',
    ContradictionBadgeLabel: 'Contradiction',
    SecretLeakBadgeLabel: 'Secret Leak',
    NameMismatchBadgeLabel: 'Name Mismatch',
    ActionDismissed: 'dismissed',
    ActionTold: 'told',
    ActionRuled: 'ruled',
    KeepBookLabel: 'Keep book',
    DismissLabel: 'Dismiss',
    OverrideButtonLabel: 'Override book',
    AddAliasButtonLabel: 'Add alias',
    FallbackToldLabel: 'They were told',
    ToldLabelSuffix: ' was told',
    WorkingLabel: 'Working...',
    OverrideInputLabel: 'Replacement book fact (leave empty to remove)',
    OverridePlaceholder: 'Leave empty to remove the book fact',
    OverrideHelperNote: 'Keep book leaves the Scribe Book as-is. Override book writes the value above into the book (or removes the fact if empty).',
    AliasInputLabel: 'Alias to add to book',
    AliasPlaceholder: 'Enter alias to add',
    AliasHelperNote: 'Dismiss ignores the misspelling. Add alias records the value above as a known name.',
    ToldHelperNote: 'Records that this speaker already knew the hidden fact.',
    BookPrefix: 'Book: ',
    StoryPrefix: 'Story: ',
    MisspellingQuoteOpen: '"',
    MisspellingArrow: '" -> ',
    MisspellingQuestion: '?',
    ReplacementInputIdPrefix: 'finding-replacement-',
    PrimaryVariant: 'primary',
    GhostVariant: 'ghost',
    CardListClass: 'card-list',
    CardClass: 'item-card',
    HeaderRowClass: 'item-card-row',
    ItemTitleClass: 'item-title',
    ItemMetaClass: 'item-meta',
    ActionRowClass: 'action-row-end',
    FieldControlClass: 'field-control',
    WarningBadgeClass: 'is-warning',
    DivTag: 'div',
    SpanTag: 'span',
    InputTag: 'input',
    InputTypeText: 'text',
    InputEvent: 'input',
    Zero: 0,
    FunctionType: 'function',
    StringType: 'string',
    TurnPrefix: 'Turn #',
    JumpToTurnAriaPrefix: 'Jump to turn ',
    TurnJumpButtonClass: 'finding-turn-jump',
    ExcerptClass: 'item-meta finding-excerpt',
    StorySpeakerPrefix: 'Story (',
    StorySpeakerSuffix: '): ',
    SpeakerExcerptSuffix: ': "',
    QuoteClose: '"',
    JumpingLabel: 'Jumping...',
    AriaLabelAttr: 'aria-label',
  });

  static #AppearanceUi = Object.freeze({
    SectionTag: 'section',
    CardClass: 'inspector-section appearance-card',
    HeaderClass: 'section-header',
    SpanTag: 'span',
    LabelTag: 'label',
    ButtonTag: 'button',
    FieldGroupClass: 'field-group',
    FieldLabelClass: 'field-label',
    PillGroupClass: 'pill-group',
    PillBtnClass: 'pill-btn',
    PillBtnActiveClass: 'pill-btn is-active',
    ButtonType: 'button',
    ClickEvent: 'click',
    RoleGroup: 'group',
    RoleAttr: 'role',
    AriaPressedAttr: 'aria-pressed',
    ForAttr: 'for',
    Title: 'Appearance',
    LocalBadge: 'Saved in this browser',
    ThemeLabel: 'Theme',
    ThemeDarkId: 'appearance-theme-dark',
    ThemeDarkLabel: 'Warm Ink (Dark)',
    ThemeLightId: 'appearance-theme-light',
    ThemeLightLabel: 'Warm Paper (Light)',
    ProseFontLabel: 'Prose font',
    FontSansId: 'appearance-font-sans',
    FontSansLabel: 'Clean Sans',
    FontSerifId: 'appearance-font-serif',
    FontSerifLabel: 'Editorial Serif',
    ProseSizeLabel: 'Prose font size',
    SizeRowClass: 'appearance-size-row',
    SizeValueId: 'appearance-font-size-value',
    SizeValueClass: 'appearance-size-value',
    SliderId: 'appearance-font-size',
    SliderType: 'range',
    SliderClass: 'appearance-slider',
    PixelSuffix: 'px',
    ResetBtnId: 'appearance-reset-btn',
    ResetLabel: 'Reset',
  });

  static #SceneParticipants = Object.freeze({
    Heading: 'Participants',
    EmptyLabel: 'No cast or encounter NPCs loaded yet.',
    ListClass: 'scene-participants-list',
    RowClass: 'scene-participant-row',
    IdentityClass: 'scene-participant-identity',
    NameClass: 'scene-participant-name',
    SelectClass: 'field-control scene-participant-select',
    CastSelectPrefix: 'scene-edit-cast-',
    NpcSelectPrefix: 'scene-edit-npc-',
    LoadMoreBtnId: 'scene-edit-npc-load-more-btn',
    LoadMoreLabel: 'Load more',
    LoadingLabel: 'Loading...',
    PresenceAriaSuffix: ' presence',
    QuickAddToggleBtnId: 'scene-quick-add-npc-toggle',
    QuickAddToggleLabel: '+ Add NPC',
    QuickAddPanelClass: 'scene-quick-add-panel',
    QuickAddHeaderLabel: 'Add encounter NPC',
    QuickAddNameInputId: 'scene-quick-add-name',
    QuickAddNameLabel: 'Name',
    QuickAddNamePlaceholder: 'Name (e.g. Captain Alric)',
    QuickAddRoleInputId: 'scene-quick-add-role',
    QuickAddRoleLabel: 'Role',
    QuickAddRolePlaceholder: 'Optional role (e.g. Watch captain)',
    QuickAddAppearanceInputId: 'scene-quick-add-appearance',
    QuickAddAppearanceLabel: 'Appearance / notes',
    QuickAddAppearancePlaceholder: 'Optional appearance or quick notes',
    QuickAddPresenceSelectId: 'scene-quick-add-presence',
    QuickAddPresenceLabel: 'Presence',
    QuickAddCancelBtnId: 'scene-quick-add-cancel',
    QuickAddSubmitBtnId: 'scene-quick-add-submit',
    QuickAddSubmitLabel: 'Add to scene',
    QuickAddSavingLabel: 'Adding...',
    QuickAddNameRequiredError: 'NPC name is required.',
    QuickAddNameTooLongError: 'NPC name must be 80 characters or fewer.',
    QuickAddRoleTooLongError: 'NPC role must be 120 characters or fewer.',
    QuickAddAppearanceTooLongError: 'NPC appearance must be 600 characters or fewer.',
    QuickAddForbiddenCharsError: 'NPC fields must not contain <, >, or control characters.',
    RequiredMarkerClass: 'required-marker',
    RequiredMarkerText: '*',
    InvalidControlClass: 'field-control is-invalid',
    AriaInvalidAttr: 'aria-invalid',
    AriaRequiredAttr: 'aria-required',
    PagerFooterClass: 'pager-footer',
    ShowingPrefix: 'Showing ',
    ShowingOf: ' of ',
    ShowingDepartedSuffix: ' departed NPCs',
    WalkOnPresenceIdPrefix: 'scene-walkon-presence-',
    DepartedLoadMoreBtnId: 'now-absent-load-more-btn',
    PillBtnClass: 'pill-btn',
    PillBtnLoadingClass: 'pill-btn is-loading',
    PillGroupClass: 'pill-group',
    ItemCardRowClass: 'item-card-row',
    ItemMetaClass: 'item-meta',
    ButtonTag: 'button',
    ButtonType: 'button',
    LabelTag: 'label',
    ClickEvent: 'click',
    KeydownEvent: 'keydown',
    EnterKey: 'Enter',
    ForAttr: 'for',
    AriaHiddenAttr: 'aria-hidden',
    StringType: 'string',
    ObjectType: 'object',
    FunctionType: 'function',
    MaxNameLength: 80,
    MaxRoleLength: 120,
    MaxAppearanceLength: 600,
    One: 1,
    PlayerBadgeLabel: 'Player',
    RecurringBadgeLabel: 'Recurring',
    MainBadgeLabel: 'Main',
    RecurringTier: 'recurring',
    WarningBadgeClass: 'is-warning',
    NpcPresenceOptions: Object.freeze([
      Object.freeze({ value: EncountersTab.Presence.Active, label: 'Present' }),
      Object.freeze({ value: EncountersTab.Presence.Remote, label: 'Remote' }),
      Object.freeze({ value: EncountersTab.Presence.Departed, label: 'Absent' }),
    ]),
    QuickAddPresenceOptions: Object.freeze([
      Object.freeze({ value: EncountersTab.Presence.Active, label: 'Present' }),
      Object.freeze({ value: EncountersTab.Presence.Remote, label: 'Remote' }),
    ]),
  });

  #drawerElement;
  #backdropElement;
  #modalRoot;
  #documentRef;
  #callbacks;
  #appearancePrefs;
  #onChangeAppearance;
  #firstWarningElement = null;
  #brainTab;
  #glossaryTab;
  #encountersTab;
  #itemsSubTab;
  #relationsSubTab;
  #successAutoDismissMs;
  #bookPassSuccessCancel = null;
  #settingsSuccessCancel = null;
  #brainWaiting = 0;

  #isOpen = false;
  #activeGroup = InspectorDrawer.#Group.Now;
  #castSubTab = InspectorDrawer.#CastTabId;
  #worldSubTab = InspectorDrawer.#WorldSub.Lore;
  #bookSubTab = InspectorDrawer.#MemoryTabId;
  #sceneEditing = false;
  #liveHooks = [];
  #nowAbsentOpen = new Set();
  #campaign = null;
  #escapeHandler = null;
  #migrationBackdropElement = null;

  #sceneDraft = {
    location: '',
    day: InspectorDrawer.#SceneFields.DefaultDay,
    timeLabel: TimeOfDayOptions.Default,
    sceneType: InspectorDrawer.#SceneFields.PublicType,
    busyLevel: InspectorDrawer.#EmptyText,
    setting: InspectorDrawer.#EmptyText,
    dayOfWeek: InspectorDrawer.#EmptyText,
    facts: [],
    castPresence: new Map(),
    npcPresence: new Map(),
    npcInitialPresence: new Map(),
  };
  #sceneSaving = false;
  #sceneStyleBusy = false;
  #sceneStyleRequestSeq = 0;
  #presenceBusyId = null;
  #presenceRequestSeq = 0;
  #walkOnBusyId = null;
  #walkOnRequestSeq = 0;
  #sceneError = '';
  #sceneCast = [];
  #sceneCastOrder = [];
  #liveActiveEncounterNpcs = [];
  #liveRemoteEncounterNpcs = [];
  #liveDepartedEncounterNpcs = [];
  #liveDepartedEncounterNpcsTotal = 0;
  #liveDepartedEncounterNpcsNextCursor = null;
  #liveDepartedLoadingMore = false;
  #quickAddNpcOpen = false;
  #quickAddNpcSaving = false;
  #quickAddNpcError = InspectorDrawer.#EmptyText;
  #quickAddNpcNameInvalid = false;
  #quickAddNpcDraft = {
    name: InspectorDrawer.#EmptyText,
    role: InspectorDrawer.#EmptyText,
    appearance: InspectorDrawer.#EmptyText,
    presence: EncountersTab.Presence.Active,
  };
  #castLoadState = InspectorDrawer.#CastLoadState.Ready;
  #castRequestSeq = 0;
  #memoryBusySeq = {
    [InspectorDrawer.#MemoryBusyKey.Loading]: 0,
    [InspectorDrawer.#MemoryBusyKey.LoadingMore]: 0,
  };

  #castData = {
    items: [],
    total: 0,
    nextCursor: null,
    includeArchived: false,
    query: '',
    queryDraft: '',
    loadingMore: false,
    busyCharId: null,
    openingCharId: null,
    editFailure: null,
    error: '',
  };

  #memoryData = {
    section: 'subjects',
    query: '',
    queryDraft: '',
    items: [],
    total: 0,
    nextCursor: null,
    dirty: false,
    lastTurnSeq: 0,
    turnsSinceScribe: 0,
    worldStateMigratedAt: null,
    legacyWorldStateCount: 0,
    legacyWorldStateCounts: { belongingCount: 0, relationCount: 0, total: 0 },
    counts: { subjects: 0, facts: 0, relations: 0, threads: 0, rulings: 0 },
    loading: false,
    loadingMore: false,
    updating: false,
    bookPassRunning: false,
    bookPassNotice: '',
    bookPassNoticeLevel: 'info',
    error: '',
    tellInstruction: '',
    tellPreview: null,
    tellWorking: false,
    tellCommitting: false,
    tellError: '',
    concealingFactId: null,
    concealSelectedSubjectIds: [],
    concealSaving: false,
    concealError: '',
  };

  #migrationState = {
    previewing: false,
    dismissing: false,
    applying: false,
    bannerError: '',
    applyError: '',
    modalOpen: false,
    phase: InspectorDrawer.#WorldStateUi.Phase.Idle,
    progress: null,
    previewError: InspectorDrawer.#WorldStateUi.Empty,
    abortController: null,
    preview: null,
    selectedItemIndices: new Set(),
    selectedRelationshipIndices: new Set(),
    selectedPactIndices: new Set(),
    selectedRetiredFactIds: new Set(),
  };

  #findingsData = {
    items: [],
    total: 0,
    nextCursor: null,
    loadingMore: false,
    resolvingId: null,
    replacements: new Map(),
    error: '',
    rulingsItems: [],
    rulingsTotal: 0,
    rulingsNextCursor: null,
    rulingsLoadingMore: false,
  };
  #jumpingFindingId = null;
  #externalBusy = false;

  #settingsData = {
    serverSettings: null,
    modelCatalog: null,
    modelCatalogLoading: false,
    modelCatalogError: '',
    dismissedCatalogWarning: '',
    refreshFocusPending: false,
    modelFilter: '',
    warnings: [],
    prefilledDefaults: false,
    editingGlobalDefaults: false,
    modelDraftDirty: false,
    nonModelDraftDirty: false,
    globalDraftDirty: false,
    proseDialsDirty: false,
    proseDialsSaving: false,
    proseDialsError: '',
    proseDialsSuccess: '',
    proseDialsDraft: ProseDialOptions.normalizeDialValues(null),
    activeSceneStyle: SceneStyleOptions[InspectorDrawer.#SettingsNumbers.Zero].value,
    draft: {
      models: InspectorDrawer.#buildEmptyModelsDraft(),
      sampling: InspectorDrawer.#buildSamplingDraft(null),
      sceneStyleProfiles: Object.fromEntries(
        SceneStyleOptions.map((styleOpt) => [
          styleOpt.value,
          ProseDialOptions.normalizeSceneStyleProfile(styleOpt, null, null),
        ]),
      ),
      publicOdds: '8',
      privateOdds: '30',
      scribeInterval: '1',
      bookPassInterval: String(InspectorDrawer.#DefaultBookPassInterval),
      maxRepliesPerCharacter: String(InspectorDrawer.#DefaultMaxReplies),
      replyReserve: String(InspectorDrawer.#DefaultReplyReserve),
      brainRoundTurns: String(InspectorDrawer.#DefaultBrainRoundTurns),
      brainRoundAutoApply: true,
      soloDirectorHistoryTurns: String(InspectorDrawer.#DefaultSoloDirectorHistoryTurns),
      pedantEnabled: true,
      dailyWarnUsd: '',
      avatarImageModel: '',
      sceneImageModel: '',
      imageModeration: ImageProviderOptionView.DefaultOptionValue,
      imageSafetyTolerance: ImageProviderOptionView.DefaultOptionValue,
      openRouterApiKey: '',
    },
    globalDraft: {
      models: InspectorDrawer.#buildEmptyModelsDraft(),
      sampling: InspectorDrawer.#buildSamplingDraft(null),
    },
    saving: false,
    clearingKey: false,
    error: '',
    success: '',
  };

  /**
   * @param {{drawerElement: HTMLElement, backdropElement: HTMLElement, modalRoot?: HTMLElement | null, documentRef?: Document | null, callbacks: Record<string, Function> & {onJumpToTurn?: ((target: {turnId: string, turnSeq: number | null, beatId: string | null}) => Promise<void> | void) | null}, appearancePrefs?: unknown, onChangeAppearance?: ((prefs: Readonly<{theme: string, proseFont: string, proseSize: number}>) => void) | null, successAutoDismissMs?: number}} [options]
   * @throws {TypeError}
   */
  constructor(options = {}) {
    if (options === null || typeof options !== 'object' || Array.isArray(options)) {
      throw new TypeError('InspectorDrawer options must be a plain object.');
    }
    const {
      drawerElement,
      backdropElement,
      modalRoot = null,
      documentRef = null,
      callbacks,
      appearancePrefs = null,
      onChangeAppearance = null,
      successAutoDismissMs = AlertBanner.DefaultSuccessAutoDismissMs,
    } = options;
    if (drawerElement === null || typeof drawerElement !== 'object' || backdropElement === null || typeof backdropElement !== 'object') {
      throw new TypeError('drawerElement and backdropElement are required.');
    }
    if (callbacks === null || typeof callbacks !== 'object') {
      throw new TypeError('InspectorDrawer callbacks object is required.');
    }
    if (
      callbacks.isOverlayAboveDrawerOpen !== undefined &&
      callbacks.isOverlayAboveDrawerOpen !== null &&
      typeof callbacks.isOverlayAboveDrawerOpen !== InspectorDrawer.#WorldStateUi.FunctionType
    ) {
      throw new TypeError(InspectorDrawer.#OverlayCallbackTypeError);
    }
    this.#drawerElement = drawerElement;
    this.#backdropElement = backdropElement;
    this.#modalRoot = modalRoot !== null && typeof modalRoot === InspectorDrawer.#WorldStateUi.ObjectType
      ? modalRoot
      : null;
    this.#documentRef = documentRef ?? (typeof document !== 'undefined' ? document : null);
    this.#callbacks = callbacks;
    this.#successAutoDismissMs = successAutoDismissMs;
    this.#appearancePrefs = AppearancePrefs.normalize(appearancePrefs);
    this.#onChangeAppearance = typeof onChangeAppearance === 'function'
      ? onChangeAppearance
      : typeof callbacks.onChangeAppearance === 'function'
        ? callbacks.onChangeAppearance
        : null;
    this.#brainTab = new BrainTab({
      documentRef: this.#documentRef,
      callbacks: this.#callbacks,
      /**
       * @param {string} [focusId]
       * @returns {void}
       */
      requestRender: (focusId = '') => {
        if (this.getActiveTab() === InspectorDrawer.#BrainTabId) {
          this.#renderKeepingFocus(focusId);
        }
      },
    });
    const glossaryCallbacks = Object.create(this.#callbacks);
    if (typeof this.#callbacks.onGenerateGlossary === 'function') {
      /**
       * @param {Record<string, unknown>} payload
       * @returns {Promise<Array<object>>}
       */
      glossaryCallbacks.onGenerateEntries = (payload) => this.#callbacks.onGenerateGlossary(payload);
    }
    this.#glossaryTab = new GlossaryTab({
      documentRef: this.#documentRef,
      callbacks: glossaryCallbacks,
      /**
       * @param {string} [focusId]
       * @returns {void}
       */
      requestRender: (focusId = '') => {
        if (this.getActiveTab() === InspectorDrawer.#GlossaryTabId) {
          this.#renderKeepingFocus(focusId);
        }
      },
    });
    this.#glossaryTab.setViewMode(this.#worldSubTab);
    const encountersCallbacks = Object.create(this.#callbacks);
    if (typeof this.#callbacks.onDeriveEncounterConfig === 'function') {
      /**
       * @param {Record<string, unknown>} payload
       * @returns {Promise<object>}
       */
      encountersCallbacks.onDeriveConfig = (payload) => this.#callbacks.onDeriveEncounterConfig(payload);
    }
    if (typeof this.#callbacks.onGenerateEncounterNpcs === 'function') {
      /**
       * @param {Record<string, unknown>} payload
       * @returns {Promise<Array<object>>}
       */
      encountersCallbacks.onGenerateNpcs = (payload) => this.#callbacks.onGenerateEncounterNpcs(payload);
    }
    this.#encountersTab = new EncountersTab({
      documentRef: this.#documentRef,
      callbacks: encountersCallbacks,
      successAutoDismissMs: this.#successAutoDismissMs,
      /**
       * @param {string} [focusId]
       * @returns {void}
       */
      requestRender: (focusId = '') => {
        if (this.getActiveTab() === InspectorDrawer.#EncountersTabId) {
          this.#renderKeepingFocus(focusId);
        }
      },
    });
    this.#itemsSubTab = new ItemsSubTab({
      documentRef: this.#documentRef,
      callbacks: this.#callbacks,
      /**
       * @param {string} [focusId]
       * @returns {void}
       */
      requestRender: (focusId = InspectorDrawer.#WorldStateUi.Empty) => {
        if (this.getActiveTab() === InspectorDrawer.#MemoryTabId) {
          this.#renderKeepingFocus(focusId);
        }
      },
    });
    this.#relationsSubTab = new RelationsSubTab({
      documentRef: this.#documentRef,
      modalRoot: this.#modalRoot,
      callbacks: this.#callbacks,
      /**
       * @param {string} [focusId]
       * @returns {void}
       */
      requestRender: (focusId = InspectorDrawer.#WorldStateUi.Empty) => {
        if (this.getActiveTab() === InspectorDrawer.#MemoryTabId) {
          this.#renderKeepingFocus(focusId);
        } else {
          this.#relationsSubTab.renderRestructureModal();
        }
      },
    });

    this.#backdropElement.addEventListener('click', () => {
      this.setOpen(false);
    });
  }

  /**
   * @param {boolean} open
   * @returns {void}
   */
  setOpen(open) {
    this.#isOpen = Boolean(open);
    const wasEditingGlobal = this.#settingsData.editingGlobalDefaults;
    this.#settingsData.editingGlobalDefaults = false;
    this.#settingsData.globalDraftDirty = false;
    if (this.#campaign !== null && !this.#settingsData.modelDraftDirty) {
      this.#hydrateCampaignModelDraft();
    }
    if (this.#campaign !== null && !this.#settingsData.proseDialsDirty) {
      this.#hydrateCampaignProseDialsDraft();
    }
    if (this.#isOpen) {
      this.#drawerElement.classList.add('is-open');
      this.#backdropElement.classList.remove('is-hidden');
      const currentLeaf = this.getActiveTab();
      if (currentLeaf === InspectorDrawer.#SceneTabId) {
        this.#resortSceneCast();
        this.#renderKeepingFocus();
      } else if (currentLeaf === InspectorDrawer.#SettingsTabId && (this.#campaign !== null || wasEditingGlobal)) {
        this.#renderKeepingFocus();
      }
      if (this.#escapeHandler === null && this.#documentRef !== null && typeof this.#documentRef.addEventListener === 'function') {
        this.#escapeHandler = (event) => {
          if (event.defaultPrevented) {
            return;
          }
          if (event.key === InspectorDrawer.#EscapeKey && this.#isOpen) {
            if (
              typeof this.#callbacks.isConfirmOpen === InspectorDrawer.#WorldStateUi.FunctionType &&
              this.#callbacks.isConfirmOpen()
            ) {
              return;
            }
            if (
              typeof this.#callbacks.isBlockingModalOpen === InspectorDrawer.#WorldStateUi.FunctionType &&
              this.#callbacks.isBlockingModalOpen()
            ) {
              return;
            }
            if (this.#migrationState.modalOpen) {
              if (this.#migrationState.applying) {
                return;
              }
              event.preventDefault();
              this.#closeMigrationModal();
              this.render();
              return;
            }
            if (this.#relationsSubTab.handleEscape()) {
              event.preventDefault();
              return;
            }
            if (
              typeof this.#callbacks.isOverlayAboveDrawerOpen === InspectorDrawer.#WorldStateUi.FunctionType &&
              this.#callbacks.isOverlayAboveDrawerOpen()
            ) {
              return;
            }
            event.preventDefault();
            this.setOpen(false);
          }
        };
        this.#documentRef.addEventListener('keydown', this.#escapeHandler);
      }
    } else {
      this.#drawerElement.classList.remove('is-open');
      this.#backdropElement.classList.add('is-hidden');
      if (this.getActiveTab() === InspectorDrawer.#SettingsTabId && wasEditingGlobal) {
        this.#renderKeepingFocus();
      }
      if (this.#escapeHandler !== null && this.#documentRef !== null && typeof this.#documentRef.removeEventListener === 'function') {
        this.#documentRef.removeEventListener('keydown', this.#escapeHandler);
        this.#escapeHandler = null;
      }
    }
    if (typeof this.#callbacks.onOpenChange === 'function') {
      this.#callbacks.onOpenChange(this.#isOpen);
    }
  }

  /**
   * @returns {boolean}
   */
  isOpen() {
    return this.#isOpen;
  }

  /**
   * @returns {string}
   */
  getActiveTab() {
    switch (this.#activeGroup) {
      case InspectorDrawer.#Group.Now:
        return InspectorDrawer.#SceneTabId;
      case InspectorDrawer.#Group.Cast:
        return this.#castSubTab;
      case InspectorDrawer.#Group.World:
        return InspectorDrawer.#GlossaryTabId;
      case InspectorDrawer.#Group.Book:
        return this.#bookSubTab;
      case InspectorDrawer.#Group.Settings:
        return InspectorDrawer.#SettingsTabId;
      default:
        return InspectorDrawer.#SceneTabId;
    }
  }

  /**
   * @returns {string}
   */
  getActiveSubTab() {
    switch (this.#activeGroup) {
      case InspectorDrawer.#Group.Cast:
        return this.#castSubTab;
      case InspectorDrawer.#Group.World:
        return this.#worldSubTab;
      case InspectorDrawer.#Group.Book:
        return this.#bookSubTab;
      default:
        return this.getActiveTab();
    }
  }

  /**
   * @param {string} tabId
   * @returns {boolean}
   */
  isTabActive(tabId) {
    return tabId === this.getActiveTab() || tabId === this.getActiveSubTab() || tabId === this.#activeGroup;
  }

  /**
   * @returns {void}
   */
  openSceneEditor() {
    this.#hydrateSceneDraftFromCampaign(this.#campaign);
    this.#resetQuickAddNpcState();
    this.#sceneError = InspectorDrawer.#EmptyText;
    this.#sceneEditing = true;
    this.#activeGroup = InspectorDrawer.#Group.Now;
    this.#commitTabSelection({ focusId: InspectorDrawer.#SceneFields.LocationInputId });
  }

  /**
   * @param {string} tabId
   * @returns {void}
   */
  setTab(tabId) {
    const isSolo = this.#campaign !== null && this.#campaign.campaignType === InspectorDrawer.#SoloCampaignType;
    switch (tabId) {
      case InspectorDrawer.#Group.Now:
      case InspectorDrawer.#SceneTabId:
        this.#activeGroup = InspectorDrawer.#Group.Now;
        break;
      case InspectorDrawer.#CastTabId:
        this.#activeGroup = InspectorDrawer.#Group.Cast;
        this.#castSubTab = InspectorDrawer.#CastTabId;
        break;
      case InspectorDrawer.#EncountersTabId:
        this.#activeGroup = InspectorDrawer.#Group.Cast;
        this.#castSubTab = InspectorDrawer.#EncountersTabId;
        break;
      case InspectorDrawer.#Group.World:
        this.#activeGroup = InspectorDrawer.#Group.World;
        break;
      case InspectorDrawer.#GlossaryTabId:
      case InspectorDrawer.#WorldSub.Lore:
        this.#activeGroup = InspectorDrawer.#Group.World;
        this.#worldSubTab = InspectorDrawer.#WorldSub.Lore;
        break;
      case InspectorDrawer.#WorldSub.Hooks:
        this.#activeGroup = InspectorDrawer.#Group.World;
        this.#worldSubTab = InspectorDrawer.#WorldSub.Hooks;
        break;
      case InspectorDrawer.#Group.Book:
        if (isSolo) {
          return;
        }
        this.#activeGroup = InspectorDrawer.#Group.Book;
        break;
      case InspectorDrawer.#MemoryTabId:
        if (isSolo) {
          return;
        }
        this.#activeGroup = InspectorDrawer.#Group.Book;
        this.#bookSubTab = InspectorDrawer.#MemoryTabId;
        break;
      case InspectorDrawer.#FindingsTabId:
        if (isSolo) {
          return;
        }
        this.#activeGroup = InspectorDrawer.#Group.Book;
        this.#bookSubTab = InspectorDrawer.#FindingsTabId;
        break;
      case InspectorDrawer.#BrainTabId:
        if (isSolo) {
          return;
        }
        this.#activeGroup = InspectorDrawer.#Group.Book;
        this.#bookSubTab = InspectorDrawer.#BrainTabId;
        break;
      case InspectorDrawer.#SettingsTabId:
        this.#activeGroup = InspectorDrawer.#Group.Settings;
        break;
      default:
        return;
    }
    this.#commitTabSelection();
  }

  /**
   * @param {{focusId?: string | null}} [options]
   * @returns {void}
   */
  #commitTabSelection({ focusId = null } = {}) {
    if (this.#activeGroup === InspectorDrawer.#Group.World) {
      this.#glossaryTab.setViewMode(this.#worldSubTab, { render: false });
    }
    const activeLeaf = this.getActiveTab();
    if (activeLeaf === InspectorDrawer.#SceneTabId) {
      this.#resortSceneCast();
    }
    if (focusId !== null) {
      this.#renderMovingFocus(focusId);
    } else {
      this.#renderKeepingFocus();
    }
    if (typeof this.#callbacks.onTabChange === 'function') {
      void this.#callbacks.onTabChange(activeLeaf);
    }
  }

  /**
   * @param {boolean} busy
   * @returns {void}
   */
  setExternalBusy(busy) {
    const nextBusy = Boolean(busy);
    if (this.#externalBusy === nextBusy) {
      return;
    }
    this.#externalBusy = nextBusy;
    if (this.getActiveTab() === InspectorDrawer.#SettingsTabId) {
      this.#renderKeepingFocus();
    }
  }

  /**
   * @param {object | null} campaign
   * @param {{resetDraft?: boolean, skipEncounterLoad?: boolean, forceSettingsHydrate?: boolean, forceModelHydrate?: boolean, forceProseDialsHydrate?: boolean}} [options]
   * @returns {void}
   */
  setCampaign(
    campaign,
    {
      resetDraft = true,
      skipEncounterLoad = false,
      forceSettingsHydrate = false,
      forceModelHydrate = false,
      forceProseDialsHydrate = false,
    } = {},
  ) {
    const previousId = this.#campaign?.id ?? null;
    this.#campaign = campaign;
    const nextId = campaign?.id ?? null;
    const allowedTabs = this.#tabsForCampaign(campaign);
    if (!allowedTabs.some((tab) => tab.id === this.#activeGroup)) {
      this.#activeGroup = InspectorDrawer.#Group.Now;
    }
    if (previousId !== nextId) {
      this.#sceneEditing = false;
      this.#sceneSaving = false;
      this.#liveHooks = [];
      this.#nowAbsentOpen.clear();
      this.#settingsData.editingGlobalDefaults = false;
      this.#settingsData.modelDraftDirty = false;
      this.#settingsData.globalDraftDirty = false;
      this.#settingsData.proseDialsDirty = false;
      this.#settingsData.proseDialsSaving = false;
      this.#settingsData.proseDialsError = InspectorDrawer.#EmptyText;
      this.#settingsData.proseDialsSuccess = InspectorDrawer.#EmptyText;
      this.#settingsData.error = InspectorDrawer.#EmptyText;
      this.#setSettingsSuccess(InspectorDrawer.#EmptyText);
      this.#sceneStyleRequestSeq += InspectorDrawer.#SceneParticipants.One;
      this.#presenceRequestSeq += InspectorDrawer.#SceneParticipants.One;
      this.#walkOnRequestSeq += InspectorDrawer.#SceneParticipants.One;
      this.#castRequestSeq += InspectorDrawer.#SceneParticipants.One;
      this.#sceneStyleBusy = false;
      this.#presenceBusyId = null;
      this.#walkOnBusyId = null;
      this.#sceneCast = [];
      this.#sceneCastOrder = [];
      this.#liveActiveEncounterNpcs = [];
      this.#liveRemoteEncounterNpcs = [];
      this.#liveDepartedEncounterNpcs = [];
      this.#liveDepartedEncounterNpcsTotal = InspectorDrawer.#SettingsNumbers.Zero;
      this.#liveDepartedEncounterNpcsNextCursor = null;
      this.#liveDepartedLoadingMore = false;
      this.#jumpingFindingId = null;
      this.#resetQuickAddNpcState();
    }
    if (resetDraft || previousId !== nextId) {
      this.#hydrateSceneDraftFromCampaign(campaign);
      this.#resetQuickAddNpcState();
      this.#sceneError = InspectorDrawer.#EmptyText;
      if (previousId !== nextId || forceSettingsHydrate || forceModelHydrate || !this.#settingsData.modelDraftDirty) {
        this.#settingsData.modelDraftDirty = false;
        if (campaign !== null) {
          this.#hydrateCampaignModelDraft();
        } else if (this.#settingsData.serverSettings !== null) {
          this.#hydrateNoCampaignModelDraft(this.#settingsData.serverSettings);
        }
      }
    }
    if (previousId !== nextId || forceSettingsHydrate || forceProseDialsHydrate || !this.#settingsData.proseDialsDirty) {
      this.#settingsData.proseDialsDirty = false;
      this.#hydrateCampaignProseDialsDraft();
    }
    this.#encountersTab.setCampaign(campaign, { resetDraft });
    const inFlashback = campaign?.sceneState?.flashback !== null && campaign?.sceneState?.flashback !== undefined;
    this.#glossaryTab.setCampaign(nextId, {
      campaignTitle: campaign?.title ?? InspectorDrawer.#EmptyText,
      inFlashback,
      worldDefault: campaign?.worldDefault,
      worldDefaultExplicit: Boolean(campaign?.worldDefaultExplicit),
    });
    if (previousId !== nextId) {
      this.#castLoadState = nextId === null
        ? InspectorDrawer.#CastLoadState.Ready
        : InspectorDrawer.#CastLoadState.Loading;
      this.#castData.items = [];
      this.#castData.total = 0;
      this.#castData.nextCursor = null;
      this.#castData.query = '';
      this.#castData.queryDraft = '';
      this.#castData.loadingMore = false;
      this.#castData.busyCharId = null;
      this.#castData.openingCharId = null;
      this.#castData.editFailure = null;
      this.#castData.error = '';
      this.#memoryData.items = [];
      this.#memoryData.total = 0;
      this.#memoryData.nextCursor = null;
      this.#memoryData.dirty = false;
      this.#memoryData.loading = false;
      this.#memoryData.loadingMore = false;
      this.#memoryData.updating = false;
      this.#memoryData.bookPassRunning = false;
      this.#setBookPassNotice(InspectorDrawer.#EmptyText, InspectorDrawer.#SettingsText.InfoLevel);
      this.#findingsData.items = [];
      this.#findingsData.total = 0;
      this.#findingsData.nextCursor = null;
      this.#findingsData.loadingMore = false;
      this.#findingsData.rulingsItems = [];
      this.#findingsData.rulingsTotal = 0;
      this.#findingsData.rulingsNextCursor = null;
      this.#findingsData.rulingsLoadingMore = false;
      this.#memoryData.tellInstruction = '';
      this.#memoryData.tellPreview = null;
      this.#memoryData.tellError = '';
      this.#memoryData.concealingFactId = null;
      this.#memoryData.concealSelectedSubjectIds = [];
      this.#memoryData.concealSaving = false;
      this.#memoryData.concealError = '';
      this.#memoryData.query = '';
      this.#memoryData.queryDraft = '';
      this.#memoryData.worldStateMigratedAt = campaign?.worldStateMigratedAt ?? null;
      this.#memoryData.legacyWorldStateCount = InspectorDrawer.#WorldStateUi.Zero;
      this.#memoryData.legacyWorldStateCounts = {
        belongingCount: InspectorDrawer.#WorldStateUi.Zero,
        relationCount: InspectorDrawer.#WorldStateUi.Zero,
        total: InspectorDrawer.#WorldStateUi.Zero,
      };
      this.#closeMigrationModal();
      this.#migrationState.previewing = false;
      this.#migrationState.dismissing = false;
      this.#migrationState.bannerError = InspectorDrawer.#WorldStateUi.Empty;
      this.#itemsSubTab.setCampaign(nextId);
      this.#relationsSubTab.setCampaign(nextId, campaign?.relationshipsRestructuredAt ?? null);
      this.#findingsData.replacements = new Map();
      this.#findingsData.error = '';
      this.#brainWaiting = 0;
      this.#brainTab.setCampaign(nextId);
      if (nextId !== null) {
        const activeLeaf = this.getActiveTab();
        if (activeLeaf === InspectorDrawer.#BrainTabId && typeof this.#callbacks.onLoadBrain === 'function') {
          void this.#callbacks.onLoadBrain();
        } else if (
          activeLeaf === InspectorDrawer.#GlossaryTabId &&
          typeof this.#callbacks.onLoadGlossary === 'function'
        ) {
          void this.#callbacks.onLoadGlossary({ query: '', category: null, after: null, append: false });
        } else if (
          !skipEncounterLoad &&
          activeLeaf === InspectorDrawer.#EncountersTabId &&
          typeof this.#callbacks.onLoadEncounterNpcs === 'function'
        ) {
          void this.#callbacks.onLoadEncounterNpcs();
        }
      }
    } else {
      this.#relationsSubTab.setCampaign(nextId, campaign?.relationshipsRestructuredAt ?? null);
    }
    if (this.#documentRef !== null) {
      FocusKeeper.keep({
        documentRef: this.#documentRef,
        containerElement: this.#drawerElement,
        scrollSelector: InspectorDrawer.#ScrollSelector,
        renderFn: () => {
          this.render();
        },
      });
    } else {
      this.render();
    }
  }

  /**
   * @param {{items: Array<object>, total: number, nextCursor: string | null}} page
   * @param {{append?: boolean, includeArchived?: boolean, query?: string}} [options]
   * @returns {void}
   */
  setCastPage(
    page,
    { append = false, includeArchived = this.#castData.includeArchived, query = this.#castData.query } = {},
  ) {
    this.#castData.includeArchived = Boolean(includeArchived);
    this.#castData.query = query;
    this.#castData.items = append ? [...this.#castData.items, ...(page.items ?? [])] : [...(page.items ?? [])];
    this.#castData.total = Number.isInteger(page.total) ? page.total : this.#castData.items.length;
    this.#castData.nextCursor = page.nextCursor ?? null;
    this.#castData.loadingMore = false;
    this.#castData.error = '';
    this.#castData.editFailure = null;
    this.#castLoadState = InspectorDrawer.#CastLoadState.Ready;
    this.#renderKeepingFocus();
  }

  /**
   * @param {Array<object>} characters
   * @returns {void}
   */
  setSceneCast(characters) {
    this.#sceneCast = Array.isArray(characters) ? characters.filter((character) => !character.archived) : [];
    this.#castLoadState = InspectorDrawer.#CastLoadState.Ready;
    const keptIds = new Set(this.#sceneCastOrder);
    const isSameSet = keptIds.size === this.#sceneCast.length
      && this.#sceneCast.every((character) => keptIds.has(character.id));
    if (!isSameSet) {
      this.#resortSceneCast();
    }
    this.#glossaryTab.setCharacters(this.#sceneCast);
    this.#encountersTab.setCharacters(this.#sceneCast);
    this.#syncWorldStateEntities();
    if (this.#sceneEditing) {
      const modeOf = this.#buildModeResolver();
      for (const character of this.#sceneCast) {
        if (!this.#sceneDraft.castPresence.has(character.id)) {
          this.#sceneDraft.castPresence.set(character.id, modeOf(character).value);
        }
      }
    }
    this.#renderKeepingFocus();
  }

  /**
   * @returns {void}
   */
  setSceneCastFailed() {
    if (this.#castLoadState === InspectorDrawer.#CastLoadState.Loading) {
      this.#castLoadState = InspectorDrawer.#CastLoadState.Failed;
      this.#renderKeepingFocus();
    }
  }

  /**
   * @param {object | null} character
   * @returns {void}
   */
  updateCharacter(character) {
    if (character === null || typeof character !== 'object' || typeof character.id !== 'string') {
      return;
    }
    let changed = false;
    if (character.archived) {
      const nextSceneCast = this.#sceneCast.filter((entry) => entry.id !== character.id);
      if (nextSceneCast.length !== this.#sceneCast.length) {
        this.#sceneCast = nextSceneCast;
        this.#resortSceneCast();
        changed = true;
      }
    } else if (this.#sceneCast.some((entry) => entry.id === character.id)) {
      this.#sceneCast = this.#sceneCast.map((entry) => {
        return entry.id === character.id ? character : entry;
      });
      changed = true;
    }
    if (this.#castData.items.some((entry) => entry.id === character.id)) {
      this.#castData.items = this.#castData.items.map((entry) => {
        return entry.id === character.id ? character : entry;
      });
      changed = true;
    }
    if (changed) {
      this.#glossaryTab.setCharacters(this.#sceneCast);
      this.#encountersTab.setCharacters(this.#sceneCast);
      this.#renderKeepingFocus();
    }
  }

  /**
   * @param {object} memoryPage
   * @param {{append?: boolean}} [options]
   * @returns {void}
   */
  setMemoryPage(memoryPage, { append = false } = {}) {
    const ws = InspectorDrawer.#WorldStateUi;
    const isStructuredSection =
      this.#memoryData.section === ws.ItemsSectionId ||
      this.#memoryData.section === ws.RelationsSectionId;
    if (!isStructuredSection) {
      this.#memoryData.section = memoryPage.section ?? this.#memoryData.section;
    }
    this.#memoryData.items = append ? [...this.#memoryData.items, ...(memoryPage.items ?? [])] : [...(memoryPage.items ?? [])];
    this.#memoryData.total = Number.isInteger(memoryPage.total) ? memoryPage.total : this.#memoryData.items.length;
    this.#memoryData.nextCursor = memoryPage.nextCursor ?? null;
    this.#memoryData.dirty = Boolean(memoryPage.dirty);
    this.#memoryData.lastTurnSeq = Number.isInteger(memoryPage.lastTurnSeq) ? memoryPage.lastTurnSeq : 0;
    this.#memoryData.turnsSinceScribe = Number.isInteger(memoryPage.turnsSinceScribe) ? memoryPage.turnsSinceScribe : 0;
    if (Object.hasOwn(memoryPage, ws.MigratedAtKey)) {
      this.#memoryData.worldStateMigratedAt = memoryPage.worldStateMigratedAt ?? null;
    }
    if (Number.isInteger(memoryPage.legacyWorldStateCount)) {
      this.#memoryData.legacyWorldStateCount = memoryPage.legacyWorldStateCount;
    }
    if (
      memoryPage.legacyWorldStateCounts !== null &&
      memoryPage.legacyWorldStateCounts !== undefined &&
      typeof memoryPage.legacyWorldStateCounts === ws.ObjectType
    ) {
      this.#memoryData.legacyWorldStateCounts = {
        belongingCount: Number.isInteger(memoryPage.legacyWorldStateCounts.belongingCount)
          ? memoryPage.legacyWorldStateCounts.belongingCount
          : ws.Zero,
        relationCount: Number.isInteger(memoryPage.legacyWorldStateCounts.relationCount)
          ? memoryPage.legacyWorldStateCounts.relationCount
          : ws.Zero,
        total: Number.isInteger(memoryPage.legacyWorldStateCounts.total)
          ? memoryPage.legacyWorldStateCounts.total
          : this.#memoryData.legacyWorldStateCount,
      };
    } else if (Number.isInteger(memoryPage.legacyWorldStateCount)) {
      this.#memoryData.legacyWorldStateCounts = {
        belongingCount: ws.Zero,
        relationCount: ws.Zero,
        total: memoryPage.legacyWorldStateCount,
      };
    }
    if (memoryPage.counts !== null && typeof memoryPage.counts === 'object') {
      this.#memoryData.counts = { ...memoryPage.counts };
    }
    this.#memoryData.loading = false;
    this.#memoryData.loadingMore = false;
    this.#memoryData.error = '';
    this.render();
  }

  /**
   * @param {{items?: ReadonlyArray<object>, total?: number, page?: number, pageSize?: number}} pageData
   * @returns {void}
   */
  setItemsPage(pageData) {
    this.#itemsSubTab.setPage(pageData);
  }

  /**
   * @param {boolean} isLoading
   * @returns {void}
   */
  setItemsLoading(isLoading) {
    this.#itemsSubTab.setLoading(isLoading);
  }

  /**
   * @param {string} message
   * @returns {void}
   */
  setItemsError(message) {
    this.#itemsSubTab.setError(message);
  }

  /**
   * @returns {Readonly<{status: string, holder: string, query: string, page: number, pageSize: number}>}
   */
  getItemsQueryParams() {
    return this.#itemsSubTab.getQueryParams();
  }

  /**
   * @param {{relationships?: ReadonlyArray<object>, relationshipsTotal?: number, relationshipsRestructuredAt?: string | null, pacts?: ReadonlyArray<object>, pactsTotal?: number, page?: number, pactPage?: number, pageSize?: number}} data
   * @returns {void}
   */
  setRelationshipsData(data) {
    this.#relationsSubTab.setData(data);
  }

  /**
   * @param {boolean} isLoading
   * @returns {void}
   */
  setRelationshipsLoading(isLoading) {
    this.#relationsSubTab.setLoading(isLoading);
  }

  /**
   * @param {string} message
   * @returns {void}
   */
  setRelationshipsError(message) {
    this.#relationsSubTab.setError(message);
  }

  /**
   * @returns {Readonly<{query: string, pactStatus: string, page: number, pactPage: number, pageSize: number}>}
   */
  getRelationshipsQueryParams() {
    return this.#relationsSubTab.getQueryParams();
  }

  /**
   * @returns {void}
   */
  #syncWorldStateEntities() {
    const entities = {
      characters: this.#sceneCast,
      encounterNpcs: [
        ...this.#liveActiveEncounterNpcs,
        ...this.#liveRemoteEncounterNpcs,
        ...this.#liveDepartedEncounterNpcs,
      ],
    };
    this.#itemsSubTab.setEntities(entities);
    this.#relationsSubTab.setEntities(entities);
  }

  /**
   * @returns {void}
   */
  #closeMigrationModal() {
    const ws = InspectorDrawer.#WorldStateUi;
    const activeController = this.#migrationState.abortController;
    this.#migrationState.abortController = null;
    if (activeController !== null && !activeController.signal.aborted) {
      activeController.abort();
    }
    this.#migrationState.modalOpen = false;
    this.#migrationState.phase = ws.Phase.Idle;
    this.#migrationState.progress = null;
    this.#migrationState.previewError = ws.Empty;
    this.#migrationState.preview = null;
    this.#migrationState.previewing = false;
    this.#migrationState.applying = false;
    this.#migrationState.applyError = ws.Empty;
    this.#migrationState.selectedItemIndices = new Set();
    this.#migrationState.selectedRelationshipIndices = new Set();
    this.#migrationState.selectedPactIndices = new Set();
    this.#migrationState.selectedRetiredFactIds = new Set();
    if (this.#modalRoot !== null) {
      ModalLayer.unmount(this.#modalRoot, this.#migrationBackdropElement);
      this.#migrationBackdropElement = null;
    }
  }

  /**
   * @returns {Promise<void>}
   */
  async #startMigrationPreview() {
    const ws = InspectorDrawer.#WorldStateUi;
    if (
      this.#migrationState.previewing ||
      this.#migrationState.dismissing ||
      this.#migrationState.applying ||
      typeof this.#callbacks.onPreviewWorldStateMigration !== ws.FunctionType
    ) {
      return;
    }
    const controller = new AbortController();
    const switchSeq = this.#castRequestSeq;
    this.#migrationState.abortController = controller;
    this.#migrationState.previewing = true;
    this.#migrationState.modalOpen = true;
    this.#migrationState.phase = ws.Phase.Running;
    this.#migrationState.progress = null;
    this.#migrationState.previewError = ws.Empty;
    this.#migrationState.preview = null;
    this.#migrationState.bannerError = ws.Empty;
    this.#migrationState.applyError = ws.Empty;
    this.render();
    try {
      const previewResponse = await this.#callbacks.onPreviewWorldStateMigration({
        signal: controller.signal,
        /**
         * @param {object} progressData
         * @returns {void}
         */
        onProgress: (progressData) => {
          if (
            switchSeq !== this.#castRequestSeq ||
            !this.#migrationState.modalOpen ||
            this.#migrationState.phase !== ws.Phase.Running ||
            this.#migrationState.abortController !== controller
          ) {
            return;
          }
          this.#migrationState.progress = progressData;
          this.render();
        },
      });
      if (
        switchSeq !== this.#castRequestSeq ||
        !this.#migrationState.modalOpen ||
        this.#migrationState.abortController !== controller ||
        controller.signal.aborted
      ) {
        return;
      }
      const preview = previewResponse?.preview ?? previewResponse;
      const proposedItems = Array.isArray(preview?.items) ? preview.items : [];
      const proposedRelationships = Array.isArray(preview?.relationships) ? preview.relationships : [];
      const proposedPacts = Array.isArray(preview?.pacts) ? preview.pacts : [];
      const retiredFactIds = Array.isArray(preview?.retiredFactIds) ? preview.retiredFactIds : [];
      this.#migrationState.abortController = null;
      this.#migrationState.previewing = false;
      this.#migrationState.progress = null;
      this.#migrationState.previewError = ws.Empty;
      this.#migrationState.preview = {
        items: proposedItems,
        relationships: proposedRelationships,
        pacts: proposedPacts,
        retiredFactIds,
        retiredFactDetails: Array.isArray(preview?.retiredFactDetails) ? preview.retiredFactDetails : [],
        flaggedDuplicates: Array.isArray(preview?.flaggedDuplicates) ? preview.flaggedDuplicates : [],
        keptInScribe: Array.isArray(preview?.keptInScribe) ? preview.keptInScribe : [],
        warnings: Array.isArray(preview?.warnings) ? preview.warnings : [],
      };
      this.#migrationState.selectedItemIndices = new Set(proposedItems.map((entry, idx) => idx));
      this.#migrationState.selectedRelationshipIndices = new Set(
        proposedRelationships.map((entry, idx) => idx),
      );
      this.#migrationState.selectedPactIndices = new Set(proposedPacts.map((entry, idx) => idx));
      this.#migrationState.selectedRetiredFactIds = new Set(retiredFactIds);
      this.#migrationState.applyError = ws.Empty;
      this.#migrationState.phase = ws.Phase.Review;
      this.render();
    } catch (previewError) {
      if (controller.signal.aborted) {
        if (this.#migrationState.abortController === controller) {
          this.#migrationState.abortController = null;
          this.#migrationState.previewing = false;
        }
        return;
      }
      if (
        switchSeq !== this.#castRequestSeq ||
        !this.#migrationState.modalOpen ||
        this.#migrationState.abortController !== controller
      ) {
        return;
      }
      this.#migrationState.abortController = null;
      this.#migrationState.previewing = false;
      this.#migrationState.progress = null;
      this.#migrationState.phase = ws.Phase.Error;
      this.#migrationState.previewError = ErrorText.of(previewError);
      this.render();
    }
  }

  /**
   * @param {{items: Array<object>, total: number, nextCursor: string | null}} page
   * @param {{append?: boolean}} [options]
   * @returns {void}
   */
  setFindingsPage(page, { append = false } = {}) {
    this.#findingsData.items = append ? [...this.#findingsData.items, ...(page.items ?? [])] : [...(page.items ?? [])];
    this.#findingsData.total = Number.isInteger(page.total) ? page.total : this.#findingsData.items.length;
    this.#findingsData.nextCursor = page.nextCursor ?? null;
    if (!append) {
      const presentIds = new Set(this.#findingsData.items.map((item) => item.id));
      for (const storedId of this.#findingsData.replacements.keys()) {
        if (!presentIds.has(storedId)) {
          this.#findingsData.replacements.delete(storedId);
        }
      }
    }
    this.#findingsData.loadingMore = false;
    this.#findingsData.error = '';
    this.render();
  }

  /**
   * @param {{items: Array<object>, total: number, nextCursor: string | null}} page
   * @param {{append?: boolean}} [options]
   * @returns {void}
   */
  setRulingsPage(page, { append = false } = {}) {
    this.#findingsData.rulingsItems = append
      ? [...this.#findingsData.rulingsItems, ...(page.items ?? [])]
      : [...(page.items ?? [])];
    this.#findingsData.rulingsTotal = Number.isInteger(page.total)
      ? page.total
      : this.#findingsData.rulingsItems.length;
    this.#findingsData.rulingsNextCursor = page.nextCursor ?? null;
    this.#findingsData.rulingsLoadingMore = false;
    this.render();
  }

  /**
   * @param {{items: Array<object>, total: number, nextCursor: string | null}} page
   * @param {{append?: boolean, query?: string, category?: string | null}} [options]
   * @returns {void}
   */
  setGlossaryPage(page, options) {
    this.#glossaryTab.setPage(page, options);
  }

  /**
   * @param {boolean} isLoading
   * @returns {void}
   */
  setGlossaryLoading(isLoading) {
    this.#glossaryTab.setLoading(isLoading);
  }

  /**
   * @param {string} message
   * @returns {void}
   */
  setGlossaryError(message) {
    this.#glossaryTab.setError(message);
  }

  /**
   * @param {string} entryId
   * @returns {void}
   */
  closeGlossaryEditForm(entryId) {
    this.#glossaryTab.closeEditForm(entryId);
  }

  /**
   * @returns {string}
   */
  getGlossaryQuery() {
    return this.#glossaryTab.getQuery();
  }

  /**
   * @returns {string | null}
   */
  getGlossaryCategory() {
    return this.#glossaryTab.getCategory();
  }

  /**
   * @param {Array<object>} hooks
   * @returns {void}
   */
  setHooks(hooks) {
    this.#liveHooks = Array.isArray(hooks) ? [...hooks] : [];
    this.#glossaryTab.setHooks(hooks);
    if (this.getActiveTab() === InspectorDrawer.#SceneTabId) {
      this.#renderKeepingFocus();
    }
  }

  /**
   * @param {boolean} isLoading
   * @returns {void}
   */
  setHooksLoading(isLoading) {
    this.#glossaryTab.setHooksLoading(isLoading);
  }

  /**
   * @param {string} message
   * @returns {void}
   */
  setHooksError(message) {
    this.#glossaryTab.setHooksError(message);
  }

  /**
   * @param {Array<object>} hooks
   * @returns {void}
   */
  applyLiveHooks(hooks) {
    if (Array.isArray(hooks)) {
      this.#liveHooks = [...hooks];
    }
    this.#glossaryTab.applyLiveHooks(hooks);
    if (this.getActiveTab() === InspectorDrawer.#SceneTabId) {
      this.#renderKeepingFocus();
    }
  }

  /**
   * @param {Array<object>} currentItems
   * @param {Array<object>} incomingItems
   * @param {boolean} append
   * @returns {Array<object>}
   */
  static #mergeLiveNpcBucket(currentItems, incomingItems, append) {
    if (!append) {
      return incomingItems;
    }
    const existingIds = new Set(currentItems.map((npc) => npc.id));
    const appended = incomingItems.filter((npc) => !existingIds.has(npc.id));
    return [...currentItems, ...appended];
  }

  /**
   * @param {{activePage?: {items: Array<object>, total: number, nextCursor: string | null} | null, remotePage?: {items: Array<object>, total: number, nextCursor: string | null} | null, pastPage?: {items: Array<object>, total: number, nextCursor: string | null} | null, appendActive?: boolean, appendRemote?: boolean, appendPast?: boolean}} [options]
   * @returns {void}
   */
  setEncounterNpcsPages(options = {}) {
    if (options !== null && typeof options === InspectorDrawer.#SceneParticipants.ObjectType) {
      if (options.activePage !== undefined && options.activePage !== null) {
        const incomingActive = Array.isArray(options.activePage.items)
          ? options.activePage.items.filter(
              (npc) => npc !== null && typeof npc === InspectorDrawer.#SceneParticipants.ObjectType && EncountersTab.presenceOf(npc) === EncountersTab.Presence.Active,
            )
          : [];
        this.#liveActiveEncounterNpcs = InspectorDrawer.#mergeLiveNpcBucket(
          this.#liveActiveEncounterNpcs,
          incomingActive,
          options.appendActive === true,
        );
        if (this.#sceneEditing) {
          this.#mergeMissingDraftNpcPresence(incomingActive);
        }
      }
      if (options.remotePage !== undefined && options.remotePage !== null) {
        const incomingRemote = Array.isArray(options.remotePage.items)
          ? options.remotePage.items.filter(
              (npc) => npc !== null && typeof npc === InspectorDrawer.#SceneParticipants.ObjectType && EncountersTab.presenceOf(npc) === EncountersTab.Presence.Remote,
            )
          : [];
        this.#liveRemoteEncounterNpcs = InspectorDrawer.#mergeLiveNpcBucket(
          this.#liveRemoteEncounterNpcs,
          incomingRemote,
          options.appendRemote === true,
        );
        if (this.#sceneEditing) {
          this.#mergeMissingDraftNpcPresence(incomingRemote);
        }
      }
      if (options.pastPage !== undefined && options.pastPage !== null) {
        const incomingPast = Array.isArray(options.pastPage.items)
          ? options.pastPage.items.filter(
              (npc) => npc !== null && typeof npc === InspectorDrawer.#SceneParticipants.ObjectType && EncountersTab.presenceOf(npc) === EncountersTab.Presence.Departed,
            )
          : [];
        const previousDeparted = this.#liveDepartedEncounterNpcs;
        let nextDeparted = InspectorDrawer.#mergeLiveNpcBucket(
          previousDeparted,
          incomingPast,
          options.appendPast === true,
        );
        if (this.#sceneEditing && options.appendPast !== true) {
          const incomingIds = new Set(
            [...this.#liveActiveEncounterNpcs, ...this.#liveRemoteEncounterNpcs, ...nextDeparted]
              .filter(
                (npc) => npc !== null &&
                  typeof npc === InspectorDrawer.#SceneParticipants.ObjectType &&
                  typeof npc.id === InspectorDrawer.#SceneParticipants.StringType,
              )
              .map((npc) => npc.id),
          );
          const preservedEdited = previousDeparted.filter((npc) => {
            if (
              npc === null ||
              typeof npc !== InspectorDrawer.#SceneParticipants.ObjectType ||
              typeof npc.id !== InspectorDrawer.#SceneParticipants.StringType ||
              incomingIds.has(npc.id)
            ) {
              return false;
            }
            const draftPresence = this.#sceneDraft.npcPresence.get(npc.id);
            const initialPresence = this.#sceneDraft.npcInitialPresence.get(npc.id);
            return draftPresence !== undefined && initialPresence !== undefined && draftPresence !== initialPresence;
          });
          if (preservedEdited.length > InspectorDrawer.#SettingsNumbers.Zero) {
            nextDeparted = [...nextDeparted, ...preservedEdited];
          }
        }
        this.#liveDepartedEncounterNpcs = nextDeparted;
        this.#liveDepartedEncounterNpcsTotal = Number.isInteger(options.pastPage.total)
          ? options.pastPage.total
          : this.#liveDepartedEncounterNpcs.length;
        this.#liveDepartedEncounterNpcsNextCursor = options.pastPage.nextCursor ?? null;
        this.#liveDepartedLoadingMore = false;
        if (this.#sceneEditing) {
          this.#mergeMissingDraftNpcPresence(incomingPast);
        }
      }
    }
    this.#encountersTab.setNpcsPages(options);
    this.#syncWorldStateEntities();
    if (this.getActiveTab() === InspectorDrawer.#SceneTabId) {
      this.#renderKeepingFocus();
    }
  }

  /**
   * @param {{active?: boolean | null, remote?: boolean | null, past?: boolean | null}} [options]
   * @returns {void}
   */
  setEncountersLoading(options) {
    this.#encountersTab.setLoading(options);
  }

  /**
   * @param {string} message
   * @returns {void}
   */
  setEncountersError(message) {
    this.#liveDepartedLoadingMore = false;
    this.#encountersTab.setError(message);
    if (
      this.getActiveTab() === InspectorDrawer.#SceneTabId &&
      typeof message === InspectorDrawer.#SceneParticipants.StringType &&
      message.trim().length > InspectorDrawer.#SettingsNumbers.Zero
    ) {
      this.#sceneError = message;
      this.#renderKeepingFocus();
    }
  }

  /**
   * @param {Array<object>} npcs
   * @returns {void}
   */
  setLiveActiveEncounterNpcs(npcs) {
    if (!Array.isArray(npcs)) {
      return;
    }
    const activeItems = [];
    const remoteItems = [];
    for (const npc of npcs) {
      if (npc === null || typeof npc !== InspectorDrawer.#SceneParticipants.ObjectType) {
        continue;
      }
      const npcPresence = EncountersTab.presenceOf(npc);
      if (npcPresence === EncountersTab.Presence.Active) {
        activeItems.push(npc);
      } else if (npcPresence === EncountersTab.Presence.Remote) {
        remoteItems.push(npc);
      }
    }
    this.#liveActiveEncounterNpcs = activeItems;
    this.#liveRemoteEncounterNpcs = remoteItems;
    this.#syncWorldStateEntities();
    if (this.#sceneEditing) {
      this.#mergeMissingDraftNpcPresence([...activeItems, ...remoteItems]);
    }
    if (this.getActiveTab() === InspectorDrawer.#SceneTabId) {
      this.#renderKeepingFocus();
    }
  }

  /**
   * @param {Array<object>} npcs
   * @returns {void}
   */
  applyLiveEncounterNpcs(npcs) {
    this.#encountersTab.applyLiveNpcs(npcs);
    if (!Array.isArray(npcs)) {
      return;
    }
    const activeItems = [];
    const remoteItems = [];
    const departedItems = [];
    for (const npc of npcs) {
      if (npc === null || typeof npc !== InspectorDrawer.#SceneParticipants.ObjectType) {
        continue;
      }
      const npcPresence = EncountersTab.presenceOf(npc);
      if (npcPresence === EncountersTab.Presence.Active) {
        activeItems.push(npc);
      } else if (npcPresence === EncountersTab.Presence.Remote) {
        remoteItems.push(npc);
      } else {
        departedItems.push(npc);
      }
    }
    this.#liveActiveEncounterNpcs = activeItems;
    this.#liveRemoteEncounterNpcs = remoteItems;
    this.#liveDepartedEncounterNpcs = departedItems;
    this.#liveDepartedEncounterNpcsTotal = departedItems.length;
    this.#liveDepartedEncounterNpcsNextCursor = null;
    this.#liveDepartedLoadingMore = false;
    this.#syncWorldStateEntities();
    if (this.#sceneEditing) {
      this.#mergeMissingDraftNpcPresence([...activeItems, ...remoteItems, ...departedItems]);
    }
    if (this.getActiveTab() === InspectorDrawer.#SceneTabId) {
      this.#renderKeepingFocus();
    }
  }

  /**
   * @param {unknown} [prefs]
   * @returns {void}
   */
  setAppearancePrefs(prefs = null) {
    this.#appearancePrefs = AppearancePrefs.normalize(prefs);
    if (this.getActiveTab() === InspectorDrawer.#SettingsTabId) {
      this.#renderKeepingFocus();
    }
  }

  /**
   * @param {object} settings
   * @param {{forceModelHydrate?: boolean, forceNonModelHydrate?: boolean, forceGlobalHydrate?: boolean}} [options]
   * @returns {void}
   */
  setSettings(settings, { forceModelHydrate = false, forceNonModelHydrate = false, forceGlobalHydrate = false } = {}) {
    this.#settingsData.serverSettings = settings;
    this.#brainTab.setTurnsInFull(settings.brainRoundTurns);
    const anyForce = forceModelHydrate || forceNonModelHydrate || forceGlobalHydrate;
    const anyDirtyBefore =
      this.#settingsData.modelDraftDirty ||
      this.#settingsData.nonModelDraftDirty ||
      this.#settingsData.globalDraftDirty;
    if (forceNonModelHydrate || !this.#settingsData.nonModelDraftDirty) {
      this.#settingsData.nonModelDraftDirty = false;
      this.#hydrateGlobalNonModelDraft(settings);
    }
    if (forceGlobalHydrate || !this.#settingsData.globalDraftDirty) {
      this.#settingsData.globalDraftDirty = false;
      this.#hydrateGlobalModelDraft();
    }
    if (this.#campaign === null) {
      if (forceModelHydrate || !this.#settingsData.modelDraftDirty) {
        this.#settingsData.modelDraftDirty = false;
        this.#hydrateNoCampaignModelDraft(settings);
      }
    } else if (!this.#settingsData.clearingKey && (forceModelHydrate || !this.#settingsData.modelDraftDirty)) {
      this.#settingsData.modelDraftDirty = false;
      this.#hydrateCampaignModelDraft();
    }
    if (anyForce || !anyDirtyBefore) {
      this.#settingsData.error = InspectorDrawer.#EmptyText;
    }
    const hasAnyDirty =
      this.#settingsData.modelDraftDirty ||
      this.#settingsData.nonModelDraftDirty ||
      this.#settingsData.globalDraftDirty ||
      this.#settingsData.proseDialsDirty;
    if (this.getActiveTab() === InspectorDrawer.#SettingsTabId && hasAnyDirty) {
      this.#renderKeepingFocus();
    } else {
      this.render();
    }
  }

  /**
   * @param {{covered: number, pending: number, needsReview: number, running: boolean, modelConfigured: boolean, lastRound: object | null}} status
   * @returns {void}
   */
  setBrainStatus(status) {
    this.setBrainWaitingCounts({ pending: status.pending, needsReview: status.needsReview });
    this.#brainTab.setStatus(status);
  }

  /**
   * @param {{pending: number, needsReview: number}} counts
   * @returns {void}
   */
  setBrainWaitingCounts({ pending, needsReview }) {
    const waitingBefore = this.#brainWaiting;
    this.#brainWaiting = pending + needsReview;
    this.#brainTab.setWaitingCounts({ pending, needsReview });
    if (waitingBefore !== this.#brainWaiting && this.#documentRef !== null) {
      this.#applyBookBadgeContent(
        this.#drawerElement.querySelector(`#${InspectorDrawer.#TabButtonIdPrefix}${InspectorDrawer.#Group.Book}`),
      );
      this.#applyBrainSubBadgeContent(
        this.#drawerElement.querySelector(`#${InspectorDrawer.#SubTabButtonIdPrefix}${InspectorDrawer.#BrainTabId}`),
      );
    }
  }

  /**
   * @param {{items: Array<object>, nextCursor: string | null}} page
   * @returns {void}
   */
  mergeBrainProposalsRefresh(page) {
    this.#brainTab.mergeProposalsRefresh(page);
  }

  /**
   * @param {{items: Array<object>, nextCursor: string | null}} page
   * @returns {void}
   */
  mergeBrainReviewRefresh(page) {
    this.#brainTab.mergeReviewRefresh(page);
  }

  /**
   * @param {boolean} isRefreshing
   * @returns {void}
   */
  setBrainListsRefreshing(isRefreshing) {
    this.#brainTab.setListsRefreshing(isRefreshing);
  }

  /**
   * @returns {{characters: number, proposals: {rows: number, complete: boolean}, review: {rows: number, complete: boolean}}}
   */
  getBrainShownRows() {
    return this.#brainTab.getShownRows();
  }

  /**
   * @param {{items: Array<object>, total: number, nextCursor: string | null}} page
   * @param {{append?: boolean}} [options]
   * @returns {void}
   */
  setBrainCharactersPage(page, options) {
    this.#brainTab.setCharactersPage(page, options);
  }

  /**
   * @param {{items: Array<object>, total: number, nextCursor: string | null}} page
   * @param {{append: boolean}} options
   * @returns {void}
   */
  setBrainProposalsPage(page, options) {
    this.#brainTab.setProposalsPage(page, options);
  }

  /**
   * @param {{items: Array<object>, total: number, nextCursor: string | null}} page
   * @param {{append: boolean}} options
   * @returns {void}
   */
  setBrainReviewPage(page, options) {
    this.#brainTab.setReviewPage(page, options);
  }

  /**
   * @param {string} characterId
   * @param {{items: Array<object>, total: number, nextCursor: string | null}} page
   * @param {{append?: boolean}} [options]
   * @returns {void}
   */
  setBrainSummariesPage(characterId, page, options) {
    this.#brainTab.setSummariesPage(characterId, page, options);
  }

  /**
   * @param {{stopping: boolean} | null} state
   * @returns {void}
   * @throws {TypeError}
   */
  setBrainRunning(state) {
    const activeElement = this.#documentRef === null ? null : this.#documentRef.activeElement;
    const stopHadFocus = activeElement !== null && activeElement.id === InspectorDrawer.#BrainStopId;
    const stopGoes = state === null || state.stopping;
    this.#brainTab.setRunning(state);
    if (stopHadFocus && stopGoes) {
      const brainTarget = this.#drawerElement.querySelector(
        `#${InspectorDrawer.#SubTabButtonIdPrefix}${InspectorDrawer.#BrainTabId}`,
      ) ?? this.#drawerElement.querySelector(
        `#${InspectorDrawer.#TabButtonIdPrefix}${InspectorDrawer.#Group.Book}`,
      );
      brainTarget?.focus();
    }
  }

  /**
   * @param {{event: string, data: object}} roundEvent
   * @returns {void}
   */
  applyBrainRoundEvent(roundEvent) {
    this.#brainTab.applyRoundEvent(roundEvent);
  }

  /**
   * @param {string} message
   * @returns {void}
   */
  setBrainError(message) {
    this.#brainTab.setError(message);
  }

  /**
   * @param {object | null} modelCatalog
   * @returns {void}
   */
  setModelCatalog(modelCatalog) {
    this.#settingsData.modelCatalog = modelCatalog;
    this.#settingsData.modelCatalogLoading = false;
    this.#settingsData.modelCatalogError = InspectorDrawer.#EmptyText;
    this.#settingsData.dismissedCatalogWarning = InspectorDrawer.#EmptyText;
    this.#applyBlankModelDefaults();
    this.#renderCatalogUpdate();
  }

  /**
   * @param {boolean} isLoading
   * @returns {void}
   */
  setModelCatalogLoading(isLoading) {
    this.#settingsData.modelCatalogLoading = Boolean(isLoading);
    if (this.#settingsData.modelCatalogLoading) {
      this.#settingsData.modelCatalogError = '';
    }
    this.#renderCatalogUpdate();
  }

  /**
   * @param {unknown} errorMessage
   * @returns {void}
   */
  setModelCatalogError(errorMessage) {
    this.#settingsData.modelCatalogLoading = false;
    this.#settingsData.modelCatalogError = typeof errorMessage === 'string' ? errorMessage : String(errorMessage ?? '');
    this.#renderCatalogUpdate();
  }

  /**
   * @param {Array<string>} warnings
   * @returns {void}
   * @throws {TypeError}
   */
  setSettingsWarnings(warnings) {
    this.#settingsData.warnings = [...warnings];
    this.render();
  }

  /**
   * @returns {void}
   */
  render() {
    if (this.#documentRef === null) {
      return;
    }

    this.#firstWarningElement = null;
    const header = this.#documentRef.createElement('div');
    header.className = 'drawer-header';

    const title = this.#documentRef.createElement('h2');
    title.className = 'drawer-title';
    title.textContent = 'Inspector';

    const closeButton = this.#buildButton('Close', {
      id: InspectorDrawer.#CloseButtonId,
      variant: 'ghost',
      compact: true,
      onClick: () => {
        this.setOpen(false);
      },
    });
    closeButton.classList.add('drawer-close-btn');
    header.append(title, closeButton);

    const tabBar = this.#documentRef.createElement('div');
    tabBar.className = 'drawer-tabs';
    tabBar.setAttribute('role', 'tablist');

    for (const tab of this.#tabsForCampaign()) {
      const isSelected = this.#activeGroup === tab.id;
      const tabButton = this.#documentRef.createElement('button');
      tabButton.id = `${InspectorDrawer.#TabButtonIdPrefix}${tab.id}`;
      tabButton.type = 'button';
      tabButton.className = isSelected ? 'tab-btn is-active' : 'tab-btn';
      tabButton.setAttribute('role', 'tab');
      tabButton.setAttribute('aria-selected', isSelected ? 'true' : 'false');

      const tabLabel = this.#documentRef.createElement('span');
      tabLabel.textContent = tab.label;
      tabButton.append(tabLabel);

      if (tab.id === InspectorDrawer.#Group.Book) {
        this.#applyBookBadgeContent(tabButton);
      }

      tabButton.addEventListener('click', () => {
        if (!this.#tabsForCampaign().some((item) => item.id === tab.id)) {
          return;
        }
        this.#activeGroup = tab.id;
        this.#commitTabSelection();
      });
      tabBar.append(tabButton);
    }

    const body = this.#documentRef.createElement('div');
    body.className = 'drawer-body';

    const isSoloCampaign = this.#campaign !== null && this.#campaign.campaignType === InspectorDrawer.#SoloCampaignType;
    let subTabItems = null;
    let activeSubId = InspectorDrawer.#EmptyText;
    let onSelectSubTab = null;

    if (this.#activeGroup === InspectorDrawer.#Group.Cast) {
      subTabItems = [
        {
          id: InspectorDrawer.#CastTabId,
          label: isSoloCampaign ? InspectorDrawer.#SubTabCopy.PlayerAndCast : InspectorDrawer.#SubTabCopy.MainAndRecurring,
        },
        {
          id: InspectorDrawer.#EncountersTabId,
          label: isSoloCampaign ? InspectorDrawer.#SubTabCopy.Encounters : InspectorDrawer.#SubTabCopy.WalkOns,
        },
      ];
      activeSubId = this.#castSubTab;
      onSelectSubTab = (subId) => {
        this.#castSubTab = subId;
        this.#commitTabSelection();
      };
    } else if (this.#activeGroup === InspectorDrawer.#Group.World) {
      subTabItems = [
        { id: InspectorDrawer.#WorldSub.Lore, label: InspectorDrawer.#SubTabCopy.Lore },
        { id: InspectorDrawer.#WorldSub.Hooks, label: InspectorDrawer.#SubTabCopy.Hooks },
      ];
      activeSubId = this.#worldSubTab;
      onSelectSubTab = (subId) => {
        this.#worldSubTab = subId;
        this.#commitTabSelection();
      };
    } else if (this.#activeGroup === InspectorDrawer.#Group.Book && !isSoloCampaign) {
      subTabItems = [
        { id: InspectorDrawer.#MemoryTabId, label: InspectorDrawer.#SubTabCopy.Memory },
        { id: InspectorDrawer.#FindingsTabId, label: InspectorDrawer.#SubTabCopy.Findings },
        { id: InspectorDrawer.#BrainTabId, label: InspectorDrawer.#SubTabCopy.Brain },
      ];
      activeSubId = this.#bookSubTab;
      onSelectSubTab = (subId) => {
        this.#bookSubTab = subId;
        this.#commitTabSelection();
      };
    }

    if (subTabItems !== null) {
      const subBar = this.#documentRef.createElement('div');
      subBar.className = InspectorDrawer.#SubTabCopy.SubtabsClass;
      subBar.setAttribute('role', InspectorDrawer.#SubTabCopy.RoleTablist);
      for (const item of subTabItems) {
        const isSelected = activeSubId === item.id;
        const btn = this.#documentRef.createElement('button');
        btn.id = `${InspectorDrawer.#SubTabButtonIdPrefix}${item.id}`;
        btn.type = 'button';
        btn.className = isSelected
          ? InspectorDrawer.#SubTabCopy.SubtabActiveClass
          : InspectorDrawer.#SubTabCopy.SubtabBtnClass;
        btn.setAttribute('role', InspectorDrawer.#SubTabCopy.RoleTab);
        btn.setAttribute(
          InspectorDrawer.#SubTabCopy.AriaSelected,
          isSelected ? InspectorDrawer.#SubTabCopy.TrueValue : InspectorDrawer.#SubTabCopy.FalseValue,
        );
        const labelSpan = this.#documentRef.createElement('span');
        labelSpan.textContent = item.label;
        btn.append(labelSpan);

        if (item.id === InspectorDrawer.#FindingsTabId && this.#findingsData.total > 0) {
          btn.append(this.#buildBadge(String(this.#findingsData.total), 'is-warning'));
        }
        if (item.id === InspectorDrawer.#MemoryTabId && this.#memoryData.dirty) {
          btn.append(this.#buildBadge(InspectorDrawer.#SubTabCopy.OutOfDate, 'is-dirty'));
        }
        if (item.id === InspectorDrawer.#BrainTabId) {
          this.#applyBrainSubBadgeContent(btn);
        }

        btn.addEventListener('click', () => {
          onSelectSubTab(item.id);
        });
        subBar.append(btn);
      }
      body.append(subBar);
    }

    switch (this.getActiveTab()) {
      case InspectorDrawer.#SceneTabId: {
        if (this.#campaign === null) {
          body.append(this.#buildAlert('Select or create a campaign to manage Scene and Presence.', 'info'));
          break;
        }
        const sceneState = this.#campaign.sceneState ?? {
          sceneNumber: 1,
          day: 1,
          timeLabel: TimeOfDayOptions.Default,
          location: '',
          sceneType: 'public',
          busyLevel: null,
          setting: null,
          dayOfWeek: null,
          facts: [],
          presentIds: [],
          remoteIds: [],
          offscreenNotes: {},
          [InspectorDrawer.#SceneStyleKey]: InspectorDrawer.#StyleNone,
          [InspectorDrawer.#PinnedStyleKey]: null,
        };
        const isEnsemble = this.#campaign.campaignType !== InspectorDrawer.#SoloCampaignType;
        const activeFlashback = sceneState.flashback !== null && typeof sceneState.flashback === 'object'
          ? sceneState.flashback
          : null;
        const castReady = this.#castLoadState === InspectorDrawer.#CastLoadState.Ready;
        const modeOf = this.#buildModeResolver();
        const orderedCast = [];
        const presentCast = [];
        const remoteCast = [];
        const absentCast = [];
        if (castReady) {
          const sceneCastById = new Map(this.#sceneCast.map((character) => [character.id, character]));
          for (const characterId of this.#sceneCastOrder) {
            const character = sceneCastById.get(characterId);
            if (character === undefined) {
              continue;
            }
            orderedCast.push(character);
            const modeValue = modeOf(character).value;
            if (modeValue === InspectorDrawer.#PresentMode.value) {
              presentCast.push(character);
            } else if (modeValue === InspectorDrawer.#RemoteMode.value) {
              remoteCast.push(character);
            } else {
              absentCast.push(character);
            }
          }
        }

        if (this.#sceneError.length > InspectorDrawer.#SettingsNumbers.Zero) {
          body.append(
            this.#buildAlert(this.#sceneError, InspectorDrawer.#SettingsText.DangerLevel, () => {
              this.#sceneError = InspectorDrawer.#EmptyText;
              this.#renderKeepingFocus();
            }),
          );
        }

        if (isEnsemble && (this.#findingsData.total > 0 || this.#brainWaiting > 0)) {
          const alertsCard = this.#documentRef.createElement(InspectorDrawer.#SceneFields.DivTag);
          alertsCard.className = InspectorDrawer.#NowHud.AlertsCardClass;
          const alertsHead = this.#documentRef.createElement(InspectorDrawer.#SceneFields.DivTag);
          alertsHead.className = InspectorDrawer.#SceneFields.HeaderClass;
          const alertsTitle = this.#documentRef.createElement('h3');
          alertsTitle.className = InspectorDrawer.#SettingsText.TitleClass;
          alertsTitle.textContent = InspectorDrawer.#NowHud.AlertsTitle;
          alertsHead.append(alertsTitle);

          const alertsList = this.#documentRef.createElement(InspectorDrawer.#SceneFields.DivTag);
          alertsList.className = InspectorDrawer.#NowHud.AlertListClass;
          if (this.#findingsData.total > 0) {
            const noun = this.#findingsData.total === 1 ? 'finding' : 'findings';
            const findingsAlertBtn = this.#buildButton(
              `${this.#findingsData.total} open Pedant ${noun}`,
              {
                id: InspectorDrawer.#NowHud.AlertFindingsBtnId,
                variant: 'secondary',
                compact: true,
                onClick: () => {
                  this.setTab(InspectorDrawer.#FindingsTabId);
                },
              },
            );
            findingsAlertBtn.className = InspectorDrawer.#NowHud.AlertBtnClass;
            alertsList.append(findingsAlertBtn);
          }
          if (this.#brainWaiting > 0) {
            const brainAlertBtn = this.#buildButton(
              `Brain approval pending (${this.#brainWaiting})`,
              {
                id: InspectorDrawer.#NowHud.AlertBrainBtnId,
                variant: 'secondary',
                compact: true,
                onClick: () => {
                  this.setTab(InspectorDrawer.#BrainTabId);
                },
              },
            );
            brainAlertBtn.className = InspectorDrawer.#NowHud.AlertBtnClass;
            alertsList.append(brainAlertBtn);
          }
          alertsCard.append(alertsHead, alertsList);
          body.append(alertsCard);
        }

        const sceneCard = this.#documentRef.createElement(
          this.#sceneEditing ? InspectorDrawer.#SettingsText.FormTag : 'section',
        );
        sceneCard.className = InspectorDrawer.#NowHud.SceneCardClass;

        const sceneHead = this.#documentRef.createElement(InspectorDrawer.#SceneFields.DivTag);
        sceneHead.className = InspectorDrawer.#SceneFields.HeaderClass;
        const sceneTitle = this.#documentRef.createElement('h3');
        sceneTitle.className = InspectorDrawer.#SettingsText.TitleClass;
        sceneTitle.textContent = `Scene #${sceneState.sceneNumber}`;
        sceneHead.append(sceneTitle);

        if (!this.#sceneEditing) {
          const sceneHeadActions = this.#documentRef.createElement(InspectorDrawer.#SceneFields.DivTag);
          sceneHeadActions.className = InspectorDrawer.#MemoryBookPass.HeaderActionsClass;
          if (typeof this.#callbacks.onShowScene === InspectorDrawer.#BookConceal.FunctionType) {
            const showSceneBtn = this.#buildButton(InspectorDrawer.#NowHud.ShowSceneLabel, {
              id: InspectorDrawer.#NowHud.ShowSceneBtnId,
              variant: InspectorDrawer.#SceneFields.SecondaryVariant,
              compact: true,
              onClick: () => {
                this.#callbacks.onShowScene(showSceneBtn);
              },
            });
            sceneHeadActions.append(showSceneBtn);
          }
          sceneHeadActions.append(
            this.#buildButton(InspectorDrawer.#NowHud.EditSceneLabel, {
              id: InspectorDrawer.#NowHud.EditSceneBtnId,
              variant: InspectorDrawer.#SceneFields.SecondaryVariant,
              compact: true,
              onClick: () => {
                this.#hydrateSceneDraftFromCampaign(this.#campaign);
                this.#resetQuickAddNpcState();
                this.#sceneEditing = true;
                this.#sceneError = InspectorDrawer.#EmptyText;
                this.#renderMovingFocus(InspectorDrawer.#SceneFields.LocationInputId);
              },
            }),
          );
          sceneHead.append(sceneHeadActions);
          sceneCard.append(sceneHead);

          const summaryBlock = this.#documentRef.createElement(InspectorDrawer.#SceneFields.DivTag);
          summaryBlock.className = InspectorDrawer.#NowHud.SceneSummaryClass;

          if (activeFlashback !== null) {
            const flashbackBadge = this.#documentRef.createElement(InspectorDrawer.#SceneFields.SpanTag);
            flashbackBadge.className = InspectorDrawer.#Flashback.BadgeClass;
            flashbackBadge.textContent = InspectorDrawer.#Flashback.BadgeLabel;
            summaryBlock.append(flashbackBadge);
          }

          const rawLocation = typeof sceneState.location === 'string'
            ? sceneState.location.trim()
            : InspectorDrawer.#EmptyText;
          const locationEl = this.#documentRef.createElement(InspectorDrawer.#SceneFields.DivTag);
          locationEl.className = InspectorDrawer.#NowHud.SceneLocationClass;
          locationEl.textContent = rawLocation.length > 0
            ? rawLocation
            : InspectorDrawer.#NowHud.UnspecifiedLocation;

          const timeEl = this.#documentRef.createElement(InspectorDrawer.#SceneFields.DivTag);
          timeEl.className = InspectorDrawer.#NowHud.SceneTimeClass;
          if (activeFlashback !== null) {
            const eraText = typeof activeFlashback.eraLabel === 'string' &&
              activeFlashback.eraLabel.trim().length > InspectorDrawer.#SettingsNumbers.Zero
              ? activeFlashback.eraLabel.trim()
              : InspectorDrawer.#Flashback.EraFallback;
            timeEl.textContent = eraText;
          } else {
            const dayNum = Number.isInteger(sceneState.day) && sceneState.day >= 1 ? sceneState.day : 1;
            const timeText = TimeOfDayOptions.labelOrDefault(sceneState.timeLabel);
            const weekdayText = typeof sceneState.dayOfWeek === 'string' && sceneState.dayOfWeek.trim().length > 0
              ? `${InspectorDrawer.#NowHud.WeekdayOpen}${sceneState.dayOfWeek.trim()}${InspectorDrawer.#NowHud.WeekdayClose}`
              : InspectorDrawer.#EmptyText;
            timeEl.textContent = `${InspectorDrawer.#NowHud.DayPrefix}${dayNum}${InspectorDrawer.#NowHud.DotSep}${timeText}${weekdayText}`;
          }

          const conditionRow = this.#documentRef.createElement(InspectorDrawer.#SceneFields.DivTag);
          conditionRow.className = 'pill-group';
          conditionRow.append(
            this.#buildBadge(
              sceneState.sceneType === InspectorDrawer.#SceneFields.PrivateType
                ? InspectorDrawer.#NowHud.PrivateLabel
                : InspectorDrawer.#NowHud.PublicLabel,
            ),
          );
          const busyText = InspectorDrawer.#NowHud.BusyLabels[sceneState.busyLevel] ?? InspectorDrawer.#EmptyText;
          if (busyText.length > 0) {
            conditionRow.append(this.#buildBadge(busyText));
          }
          const settingText = InspectorDrawer.#NowHud.SettingLabels[sceneState.setting] ?? InspectorDrawer.#EmptyText;
          if (settingText.length > 0) {
            conditionRow.append(this.#buildBadge(settingText));
          }
          summaryBlock.append(locationEl, timeEl, conditionRow);
          sceneCard.append(summaryBlock);

          const factsBlock = this.#documentRef.createElement(InspectorDrawer.#SceneFields.DivTag);
          factsBlock.className = InspectorDrawer.#SceneFields.GroupClass;
          const factsTitle = this.#documentRef.createElement(InspectorDrawer.#SceneFields.SpanTag);
          factsTitle.className = InspectorDrawer.#SceneFields.LabelClass;
          const currentFacts = Array.isArray(sceneState.facts) ? sceneState.facts : [];
          factsTitle.textContent = `${InspectorDrawer.#NowHud.FactsHeading} (${currentFacts.length})`;
          factsBlock.append(factsTitle);
          if (currentFacts.length > 0) {
            const factsList = this.#documentRef.createElement(InspectorDrawer.#SceneFields.DivTag);
            factsList.className = InspectorDrawer.#NowHud.FactsListClass;
            for (const factItem of currentFacts) {
              const factRowEl = this.#documentRef.createElement(InspectorDrawer.#SceneFields.DivTag);
              factRowEl.className = InspectorDrawer.#NowHud.FactRowClass;
              const factKeyEl = this.#documentRef.createElement(InspectorDrawer.#SceneFields.SpanTag);
              factKeyEl.className = InspectorDrawer.#NowHud.FactKeyClass;
              factKeyEl.textContent = typeof factItem?.key === 'string' ? factItem.key : InspectorDrawer.#EmptyText;
              const factTextEl = this.#documentRef.createElement(InspectorDrawer.#SceneFields.SpanTag);
              factTextEl.className = InspectorDrawer.#NowHud.FactTextClass;
              factTextEl.textContent = typeof factItem?.text === 'string' ? factItem.text : InspectorDrawer.#EmptyText;
              factRowEl.append(factKeyEl, factTextEl);
              factsList.append(factRowEl);
            }
            factsBlock.append(factsList);
          } else {
            const noFactsEl = this.#documentRef.createElement(InspectorDrawer.#SceneFields.DivTag);
            noFactsEl.className = InspectorDrawer.#SettingsText.CatalogStatusClass;
            noFactsEl.textContent = InspectorDrawer.#NowHud.NoFactsLabel;
            factsBlock.append(noFactsEl);
          }
          sceneCard.append(factsBlock);
        } else {
          sceneCard.append(sceneHead);

          const locationInput = this.#documentRef.createElement('input');
          locationInput.id = 'scene-location-input';
          locationInput.type = 'text';
          locationInput.className = 'field-control';
          locationInput.value = this.#sceneDraft.location;
          locationInput.disabled = this.#sceneSaving;
          locationInput.placeholder = 'Current location';
          locationInput.addEventListener('input', () => {
            this.#sceneDraft.location = locationInput.value;
          });
          sceneCard.append(this.#buildField('Location', locationInput));

          const timeRow = this.#documentRef.createElement('div');
          timeRow.className = 'form-grid-two';

          const clockDisabled = this.#sceneSaving || activeFlashback !== null;
          const dayInput = this.#documentRef.createElement('input');
          dayInput.id = 'scene-day-input';
          dayInput.type = 'number';
          dayInput.min = '1';
          dayInput.step = '1';
          dayInput.className = 'field-control';
          dayInput.value = this.#sceneDraft.day;
          dayInput.disabled = clockDisabled;
          dayInput.addEventListener('input', () => {
            this.#sceneDraft.day = dayInput.value;
          });
          timeRow.append(this.#buildField('Day', dayInput));

          const timeSelect = this.#documentRef.createElement(InspectorDrawer.#SceneTime.SelectTag);
          timeSelect.id = InspectorDrawer.#SceneTime.SelectId;
          timeSelect.className = InspectorDrawer.#SceneTime.ControlClass;
          timeSelect.disabled = clockDisabled;
          for (const timeLabel of TimeOfDayOptions.Labels) {
            const timeOption = this.#documentRef.createElement(InspectorDrawer.#SceneTime.OptionTag);
            timeOption.value = timeLabel;
            timeOption.textContent = timeLabel;
            timeSelect.append(timeOption);
          }
          timeSelect.value = this.#sceneDraft.timeLabel;
          timeSelect.addEventListener(InspectorDrawer.#SceneTime.ChangeEvent, () => {
            this.#sceneDraft.timeLabel = timeSelect.value;
          });
          timeRow.append(this.#buildField(InspectorDrawer.#SceneTime.FieldLabel, timeSelect));
          sceneCard.append(timeRow);

          const typeGroup = this.#documentRef.createElement('div');
          typeGroup.className = 'field-group';
          const typeLabel = this.#documentRef.createElement('span');
          typeLabel.className = 'field-label';
          typeLabel.textContent = 'Visibility';
          const typePills = this.#documentRef.createElement('div');
          typePills.className = 'pill-group';

          for (const modeOption of [
            { value: 'public', label: 'Public' },
            { value: 'private', label: 'Private' },
          ]) {
            const isSelected = this.#sceneDraft.sceneType === modeOption.value;
            const modeBtn = this.#documentRef.createElement('button');
            modeBtn.type = 'button';
            modeBtn.className = isSelected ? 'pill-btn is-active' : 'pill-btn';
            modeBtn.disabled = this.#sceneSaving;
            modeBtn.textContent = modeOption.label;
            modeBtn.addEventListener('click', () => {
              this.#sceneDraft.sceneType = modeOption.value;
              this.render();
            });
            typePills.append(modeBtn);
          }
          typeGroup.append(typeLabel, typePills);
          sceneCard.append(typeGroup);

          const environmentRow = this.#documentRef.createElement(InspectorDrawer.#SceneFields.DivTag);
          environmentRow.className = InspectorDrawer.#SceneFields.GridTwo;
          const envSelectSpecs = [
            {
              id: InspectorDrawer.#SceneFields.BusySelectId,
              label: InspectorDrawer.#SceneFields.BusyLabel,
              options: InspectorDrawer.#BusyLevelOptions,
              value: this.#sceneDraft.busyLevel,
              onChange: (nextVal) => {
                this.#sceneDraft.busyLevel = nextVal;
              },
            },
            {
              id: InspectorDrawer.#SceneFields.SettingSelectId,
              label: InspectorDrawer.#SceneFields.SettingLabel,
              options: InspectorDrawer.#SceneSettingOptions,
              value: this.#sceneDraft.setting,
              onChange: (nextVal) => {
                this.#sceneDraft.setting = nextVal;
              },
            },
          ];
          for (const selectSpec of envSelectSpecs) {
            const selectEl = this.#documentRef.createElement(InspectorDrawer.#SceneFields.SelectTag);
            selectEl.id = selectSpec.id;
            selectEl.className = InspectorDrawer.#SceneFields.ControlClass;
            selectEl.disabled = this.#sceneSaving;
            for (const optionDef of selectSpec.options) {
              const optionEl = this.#documentRef.createElement(InspectorDrawer.#SceneFields.OptionTag);
              optionEl.value = optionDef.value;
              optionEl.textContent = optionDef.label;
              selectEl.append(optionEl);
            }
            selectEl.value = selectSpec.value;
            selectEl.addEventListener(InspectorDrawer.#SceneFields.ChangeEvent, () => {
              selectSpec.onChange(selectEl.value);
            });
            environmentRow.append(this.#buildField(selectSpec.label, selectEl));
          }
          sceneCard.append(environmentRow);

          const dayOfWeekInput = this.#documentRef.createElement(InspectorDrawer.#SceneFields.InputTag);
          dayOfWeekInput.id = InspectorDrawer.#SceneFields.DayOfWeekInputId;
          dayOfWeekInput.type = InspectorDrawer.#SceneFields.TextType;
          dayOfWeekInput.className = InspectorDrawer.#SceneFields.ControlClass;
          dayOfWeekInput.maxLength = InspectorDrawer.#SceneFields.MaxDayOfWeekLength;
          dayOfWeekInput.placeholder = InspectorDrawer.#SceneFields.DayOfWeekPlaceholder;
          dayOfWeekInput.value = this.#sceneDraft.dayOfWeek;
          dayOfWeekInput.disabled = clockDisabled;
          dayOfWeekInput.addEventListener(InspectorDrawer.#SceneFields.InputEvent, () => {
            this.#sceneDraft.dayOfWeek = dayOfWeekInput.value;
          });
          sceneCard.append(this.#buildField(InspectorDrawer.#SceneFields.DayOfWeekLabel, dayOfWeekInput));
          if (activeFlashback !== null) {
            const clockPausedHint = this.#documentRef.createElement(InspectorDrawer.#SceneFields.DivTag);
            clockPausedHint.className = InspectorDrawer.#SettingsText.CatalogStatusClass;
            clockPausedHint.textContent = InspectorDrawer.#Flashback.ClockPausedHint;
            sceneCard.append(clockPausedHint);
          }

          const factsGroup = this.#documentRef.createElement(InspectorDrawer.#SceneFields.DivTag);
          factsGroup.className = InspectorDrawer.#SceneFields.GroupClass;
          const factsHeader = this.#documentRef.createElement(InspectorDrawer.#SceneFields.DivTag);
          factsHeader.className = InspectorDrawer.#SceneFields.HeaderClass;
          const factsLabel = this.#documentRef.createElement(InspectorDrawer.#SceneFields.SpanTag);
          factsLabel.className = InspectorDrawer.#SceneFields.LabelClass;
          factsLabel.textContent = InspectorDrawer.#SceneFields.FactsHeading;
          const addFactButton = this.#buildButton(InspectorDrawer.#SceneFields.AddFactLabel, {
            id: InspectorDrawer.#SceneFields.FactAddButtonId,
            variant: InspectorDrawer.#SceneFields.SecondaryVariant,
            compact: true,
            disabled: this.#sceneSaving || this.#sceneDraft.facts.length >= InspectorDrawer.#SceneFields.MaxSceneFacts,
            onClick: () => {
              if (this.#sceneDraft.facts.length >= InspectorDrawer.#SceneFields.MaxSceneFacts) {
                return;
              }
              const nextIndex = this.#sceneDraft.facts.length;
              this.#sceneDraft.facts.push({
                key: InspectorDrawer.#EmptyText,
                text: InspectorDrawer.#EmptyText,
              });
              this.#renderMovingFocus(`${InspectorDrawer.#SceneFields.FactKeyPrefix}${nextIndex}`);
            },
          });
          factsHeader.append(factsLabel, addFactButton);
          factsGroup.append(factsHeader);

          if (this.#sceneDraft.facts.length > InspectorDrawer.#SettingsNumbers.Zero) {
            const factsList = this.#documentRef.createElement(InspectorDrawer.#SceneFields.DivTag);
            factsList.className = InspectorDrawer.#SceneFields.FactsListClass;
            for (let factIndex = 0; factIndex < this.#sceneDraft.facts.length; factIndex += 1) {
              const factRow = this.#sceneDraft.facts[factIndex];
              const rowEl = this.#documentRef.createElement(InspectorDrawer.#SceneFields.DivTag);
              rowEl.className = InspectorDrawer.#SceneFields.FactRowClass;

              const keyInput = this.#documentRef.createElement(InspectorDrawer.#SceneFields.InputTag);
              keyInput.id = `${InspectorDrawer.#SceneFields.FactKeyPrefix}${factIndex}`;
              keyInput.type = InspectorDrawer.#SceneFields.TextType;
              keyInput.className = InspectorDrawer.#SceneFields.FactKeyClass;
              keyInput.maxLength = InspectorDrawer.#SceneFields.MaxFactKeyLength;
              keyInput.placeholder = InspectorDrawer.#SceneFields.FactKeyPlaceholder;
              keyInput.setAttribute(InspectorDrawer.#SettingsText.AriaLabelAttr, InspectorDrawer.#SceneFields.FactKeyAriaLabel);
              keyInput.value = factRow.key;
              keyInput.disabled = this.#sceneSaving;
              keyInput.addEventListener(InspectorDrawer.#SceneFields.InputEvent, () => {
                factRow.key = keyInput.value;
              });

              const textInput = this.#documentRef.createElement(InspectorDrawer.#SceneFields.InputTag);
              textInput.id = `${InspectorDrawer.#SceneFields.FactTextPrefix}${factIndex}`;
              textInput.type = InspectorDrawer.#SceneFields.TextType;
              textInput.className = InspectorDrawer.#SceneFields.FactTextClass;
              textInput.maxLength = InspectorDrawer.#SceneFields.MaxFactTextLength;
              textInput.placeholder = InspectorDrawer.#SceneFields.FactTextPlaceholder;
              textInput.setAttribute(InspectorDrawer.#SettingsText.AriaLabelAttr, InspectorDrawer.#SceneFields.FactTextAriaLabel);
              textInput.value = factRow.text;
              textInput.disabled = this.#sceneSaving;
              textInput.addEventListener(InspectorDrawer.#SceneFields.InputEvent, () => {
                factRow.text = textInput.value;
              });

              const removeFactBtn = this.#buildButton(InspectorDrawer.#SceneFields.RemoveLabel, {
                id: `${InspectorDrawer.#SceneFields.FactRemovePrefix}${factIndex}`,
                variant: InspectorDrawer.#SceneFields.GhostVariant,
                compact: true,
                disabled: this.#sceneSaving,
                onClick: () => {
                  this.#sceneDraft.facts.splice(factIndex, InspectorDrawer.#SceneFields.RemoveCount);
                  const nextFocusId = this.#sceneDraft.facts.length === InspectorDrawer.#SettingsNumbers.Zero
                    ? InspectorDrawer.#SceneFields.FactAddButtonId
                    : `${InspectorDrawer.#SceneFields.FactKeyPrefix}${Math.max(0, factIndex - 1)}`;
                  this.#renderMovingFocus(nextFocusId);
                },
              });
              rowEl.append(keyInput, textInput, removeFactBtn);
              factsList.append(rowEl);
            }
            factsGroup.append(factsList);
          }
          sceneCard.append(factsGroup);

          const participantsCfg = InspectorDrawer.#SceneParticipants;
          const participantsGroup = this.#documentRef.createElement(InspectorDrawer.#SceneFields.DivTag);
          participantsGroup.className = InspectorDrawer.#SceneFields.GroupClass;
          const participantsHeader = this.#documentRef.createElement(InspectorDrawer.#SceneFields.DivTag);
          participantsHeader.className = InspectorDrawer.#SceneFields.HeaderClass;
          const participantsLabel = this.#documentRef.createElement(InspectorDrawer.#SceneFields.SpanTag);
          participantsLabel.className = InspectorDrawer.#SceneFields.LabelClass;
          participantsLabel.textContent = participantsCfg.Heading;
          participantsHeader.append(participantsLabel);
          if (typeof this.#callbacks.onCreateEncounterNpc === participantsCfg.FunctionType) {
            participantsHeader.append(
              this.#buildButton(participantsCfg.QuickAddToggleLabel, {
                id: participantsCfg.QuickAddToggleBtnId,
                variant: InspectorDrawer.#SceneFields.SecondaryVariant,
                compact: true,
                disabled: this.#sceneSaving || this.#quickAddNpcSaving,
                onClick: () => {
                  this.#quickAddNpcOpen = !this.#quickAddNpcOpen;
                  this.#quickAddNpcError = InspectorDrawer.#EmptyText;
                  this.#quickAddNpcNameInvalid = false;
                  this.#renderMovingFocus(
                    this.#quickAddNpcOpen
                      ? participantsCfg.QuickAddNameInputId
                      : participantsCfg.QuickAddToggleBtnId,
                  );
                },
              }),
            );
          }
          participantsGroup.append(participantsHeader);

          if (this.#quickAddNpcOpen && typeof this.#callbacks.onCreateEncounterNpc === participantsCfg.FunctionType) {
            /**
             * @returns {Promise<void>}
             */
            const submitQuickAdd = async () => {
              if (this.#quickAddNpcSaving || this.#sceneSaving) {
                return;
              }
              const rawName = this.#quickAddNpcDraft.name;
              const rawRole = this.#quickAddNpcDraft.role;
              const rawAppearance = this.#quickAddNpcDraft.appearance;
              if (!rawName.isWellFormed() || !rawRole.isWellFormed() || !rawAppearance.isWellFormed()) {
                this.#quickAddNpcError = InspectorDrawer.#SceneFields.MalformedTextError;
                this.#renderKeepingFocus(participantsCfg.QuickAddNameInputId);
                return;
              }
              if (
                InspectorDrawer.#SceneFields.TextForbiddenPattern.test(rawName) ||
                InspectorDrawer.#SceneFields.TextForbiddenPattern.test(rawRole) ||
                InspectorDrawer.#SceneFields.TextForbiddenPattern.test(rawAppearance)
              ) {
                this.#quickAddNpcError = participantsCfg.QuickAddForbiddenCharsError;
                this.#renderKeepingFocus(participantsCfg.QuickAddNameInputId);
                return;
              }
              const trimmedName = rawName.trim();
              const trimmedRole = rawRole.trim();
              const trimmedAppearance = rawAppearance.trim();
              if (Array.from(trimmedName).length === InspectorDrawer.#SettingsNumbers.Zero) {
                this.#quickAddNpcNameInvalid = true;
                this.#quickAddNpcError = participantsCfg.QuickAddNameRequiredError;
                this.#renderMovingFocus(participantsCfg.QuickAddNameInputId);
                return;
              }
              if (Array.from(trimmedName).length > participantsCfg.MaxNameLength) {
                this.#quickAddNpcNameInvalid = true;
                this.#quickAddNpcError = participantsCfg.QuickAddNameTooLongError;
                this.#renderMovingFocus(participantsCfg.QuickAddNameInputId);
                return;
              }
              if (Array.from(trimmedRole).length > participantsCfg.MaxRoleLength) {
                this.#quickAddNpcError = participantsCfg.QuickAddRoleTooLongError;
                this.#renderMovingFocus(participantsCfg.QuickAddRoleInputId);
                return;
              }
              if (Array.from(trimmedAppearance).length > participantsCfg.MaxAppearanceLength) {
                this.#quickAddNpcError = participantsCfg.QuickAddAppearanceTooLongError;
                this.#renderMovingFocus(participantsCfg.QuickAddAppearanceInputId);
                return;
              }

              const campaignAtAdd = this.#campaign?.id ?? null;
              const targetPresence = this.#quickAddNpcDraft.presence === EncountersTab.Presence.Remote
                ? EncountersTab.Presence.Remote
                : EncountersTab.Presence.Active;
              this.#quickAddNpcSaving = true;
              this.#quickAddNpcError = InspectorDrawer.#EmptyText;
              this.#quickAddNpcNameInvalid = false;
              this.#renderKeepingFocus(participantsCfg.QuickAddSubmitBtnId);
              try {
                const createdNpc = await this.#callbacks.onCreateEncounterNpc({
                  name: trimmedName,
                  role: trimmedRole,
                  appearance: trimmedAppearance,
                  presence: targetPresence,
                });
                if ((this.#campaign?.id ?? null) !== campaignAtAdd) {
                  return;
                }
                if (
                  createdNpc !== null &&
                  typeof createdNpc === participantsCfg.ObjectType &&
                  typeof createdNpc.id === participantsCfg.StringType &&
                  createdNpc.id.length > InspectorDrawer.#SettingsNumbers.Zero
                ) {
                  const createdPresence = EncountersTab.presenceOf(createdNpc);
                  if (createdPresence === EncountersTab.Presence.Active) {
                    this.#liveActiveEncounterNpcs = InspectorDrawer.#mergeLiveNpcBucket(
                      this.#liveActiveEncounterNpcs,
                      [createdNpc],
                      true,
                    );
                  } else if (createdPresence === EncountersTab.Presence.Remote) {
                    this.#liveRemoteEncounterNpcs = InspectorDrawer.#mergeLiveNpcBucket(
                      this.#liveRemoteEncounterNpcs,
                      [createdNpc],
                      true,
                    );
                  }
                  this.#sceneDraft.npcInitialPresence.set(createdNpc.id, createdPresence);
                  this.#sceneDraft.npcPresence.set(createdNpc.id, createdPresence);
                }
                this.#resetQuickAddNpcState();
                this.#renderMovingFocus(participantsCfg.QuickAddToggleBtnId);
              } catch (addError) {
                if ((this.#campaign?.id ?? null) === campaignAtAdd) {
                  this.#quickAddNpcSaving = false;
                  this.#quickAddNpcError = ErrorText.of(addError);
                  this.#renderKeepingFocus(participantsCfg.QuickAddSubmitBtnId);
                }
              }
            };

            /**
             * @param {KeyboardEvent} keyEvent
             * @returns {void}
             */
            const onQuickAddKeydown = (keyEvent) => {
              if (keyEvent.key === participantsCfg.EnterKey) {
                keyEvent.preventDefault();
                keyEvent.stopPropagation();
                void submitQuickAdd();
              }
            };

            const quickAddPanel = this.#documentRef.createElement(InspectorDrawer.#SceneFields.DivTag);
            quickAddPanel.className = participantsCfg.QuickAddPanelClass;

            const quickAddTitle = this.#documentRef.createElement(InspectorDrawer.#SceneFields.SpanTag);
            quickAddTitle.className = InspectorDrawer.#SceneFields.LabelClass;
            quickAddTitle.textContent = participantsCfg.QuickAddHeaderLabel;
            quickAddPanel.append(quickAddTitle);

            if (this.#quickAddNpcError.length > InspectorDrawer.#SettingsNumbers.Zero) {
              quickAddPanel.append(
                this.#buildAlert(this.#quickAddNpcError, InspectorDrawer.#SettingsText.DangerLevel, () => {
                  this.#quickAddNpcError = InspectorDrawer.#EmptyText;
                  this.#renderKeepingFocus();
                }),
              );
            }

            const nameGroup = this.#documentRef.createElement(InspectorDrawer.#SceneFields.DivTag);
            nameGroup.className = InspectorDrawer.#SceneFields.GroupClass;
            const nameLabel = this.#documentRef.createElement(participantsCfg.LabelTag);
            nameLabel.className = InspectorDrawer.#SceneFields.LabelClass;
            nameLabel.setAttribute(participantsCfg.ForAttr, participantsCfg.QuickAddNameInputId);
            nameLabel.textContent = participantsCfg.QuickAddNameLabel;
            const requiredMarker = this.#documentRef.createElement(InspectorDrawer.#SceneFields.SpanTag);
            requiredMarker.className = participantsCfg.RequiredMarkerClass;
            requiredMarker.setAttribute(participantsCfg.AriaHiddenAttr, InspectorDrawer.#SubTabCopy.TrueValue);
            requiredMarker.textContent = participantsCfg.RequiredMarkerText;
            nameLabel.append(requiredMarker);

            const nameInput = this.#documentRef.createElement(InspectorDrawer.#SceneFields.InputTag);
            nameInput.id = participantsCfg.QuickAddNameInputId;
            nameInput.type = InspectorDrawer.#SceneFields.TextType;
            nameInput.className = this.#quickAddNpcNameInvalid
              ? participantsCfg.InvalidControlClass
              : InspectorDrawer.#SceneFields.ControlClass;
            nameInput.maxLength = participantsCfg.MaxNameLength;
            nameInput.placeholder = participantsCfg.QuickAddNamePlaceholder;
            nameInput.setAttribute(participantsCfg.AriaRequiredAttr, InspectorDrawer.#SubTabCopy.TrueValue);
            if (this.#quickAddNpcNameInvalid) {
              nameInput.setAttribute(participantsCfg.AriaInvalidAttr, InspectorDrawer.#SubTabCopy.TrueValue);
            }
            nameInput.value = this.#quickAddNpcDraft.name;
            nameInput.disabled = this.#sceneSaving || this.#quickAddNpcSaving;
            nameInput.addEventListener(InspectorDrawer.#SceneFields.InputEvent, () => {
              this.#quickAddNpcDraft.name = nameInput.value;
              if (this.#quickAddNpcNameInvalid && nameInput.value.trim().length > InspectorDrawer.#SettingsNumbers.Zero) {
                this.#quickAddNpcNameInvalid = false;
                nameInput.className = InspectorDrawer.#SceneFields.ControlClass;
                nameInput.removeAttribute(participantsCfg.AriaInvalidAttr);
              }
            });
            nameInput.addEventListener(participantsCfg.KeydownEvent, onQuickAddKeydown);
            nameGroup.append(nameLabel, nameInput);
            quickAddPanel.append(nameGroup);

            const roleAndPresenceRow = this.#documentRef.createElement(InspectorDrawer.#SceneFields.DivTag);
            roleAndPresenceRow.className = InspectorDrawer.#SceneFields.GridTwoClass;

            const roleInput = this.#documentRef.createElement(InspectorDrawer.#SceneFields.InputTag);
            roleInput.id = participantsCfg.QuickAddRoleInputId;
            roleInput.type = InspectorDrawer.#SceneFields.TextType;
            roleInput.className = InspectorDrawer.#SceneFields.ControlClass;
            roleInput.maxLength = participantsCfg.MaxRoleLength;
            roleInput.placeholder = participantsCfg.QuickAddRolePlaceholder;
            roleInput.value = this.#quickAddNpcDraft.role;
            roleInput.disabled = this.#sceneSaving || this.#quickAddNpcSaving;
            roleInput.addEventListener(InspectorDrawer.#SceneFields.InputEvent, () => {
              this.#quickAddNpcDraft.role = roleInput.value;
            });
            roleInput.addEventListener(participantsCfg.KeydownEvent, onQuickAddKeydown);
            roleAndPresenceRow.append(this.#buildField(participantsCfg.QuickAddRoleLabel, roleInput));

            const presenceSelect = this.#documentRef.createElement(InspectorDrawer.#SceneFields.SelectTag);
            presenceSelect.id = participantsCfg.QuickAddPresenceSelectId;
            presenceSelect.className = InspectorDrawer.#SceneFields.ControlClass;
            presenceSelect.disabled = this.#sceneSaving || this.#quickAddNpcSaving;
            for (const presenceOpt of participantsCfg.QuickAddPresenceOptions) {
              const optionEl = this.#documentRef.createElement(InspectorDrawer.#SceneFields.OptionTag);
              optionEl.value = presenceOpt.value;
              optionEl.textContent = presenceOpt.label;
              presenceSelect.append(optionEl);
            }
            presenceSelect.value = this.#quickAddNpcDraft.presence;
            presenceSelect.addEventListener(InspectorDrawer.#SceneFields.ChangeEvent, () => {
              this.#quickAddNpcDraft.presence = presenceSelect.value;
            });
            roleAndPresenceRow.append(this.#buildField(participantsCfg.QuickAddPresenceLabel, presenceSelect));
            quickAddPanel.append(roleAndPresenceRow);

            const appearanceInput = this.#documentRef.createElement(InspectorDrawer.#SceneFields.InputTag);
            appearanceInput.id = participantsCfg.QuickAddAppearanceInputId;
            appearanceInput.type = InspectorDrawer.#SceneFields.TextType;
            appearanceInput.className = InspectorDrawer.#SceneFields.ControlClass;
            appearanceInput.maxLength = participantsCfg.MaxAppearanceLength;
            appearanceInput.placeholder = participantsCfg.QuickAddAppearancePlaceholder;
            appearanceInput.value = this.#quickAddNpcDraft.appearance;
            appearanceInput.disabled = this.#sceneSaving || this.#quickAddNpcSaving;
            appearanceInput.addEventListener(InspectorDrawer.#SceneFields.InputEvent, () => {
              this.#quickAddNpcDraft.appearance = appearanceInput.value;
            });
            appearanceInput.addEventListener(participantsCfg.KeydownEvent, onQuickAddKeydown);
            quickAddPanel.append(this.#buildField(participantsCfg.QuickAddAppearanceLabel, appearanceInput));

            const quickAddActions = this.#documentRef.createElement(InspectorDrawer.#SceneFields.DivTag);
            quickAddActions.className = InspectorDrawer.#SettingsText.FooterClass;
            quickAddActions.append(
              this.#buildButton(InspectorDrawer.#NowHud.CancelLabel, {
                id: participantsCfg.QuickAddCancelBtnId,
                variant: InspectorDrawer.#SceneFields.SecondaryVariant,
                compact: true,
                disabled: this.#quickAddNpcSaving,
                onClick: () => {
                  if (this.#quickAddNpcSaving) {
                    return;
                  }
                  this.#resetQuickAddNpcState();
                  this.#renderMovingFocus(participantsCfg.QuickAddToggleBtnId);
                },
              }),
              this.#buildButton(participantsCfg.QuickAddSubmitLabel, {
                id: participantsCfg.QuickAddSubmitBtnId,
                variant: InspectorDrawer.#SettingsText.PrimaryVariant,
                compact: true,
                type: participantsCfg.ButtonType,
                busy: this.#quickAddNpcSaving,
                busyLabel: participantsCfg.QuickAddSavingLabel,
                disabled: this.#sceneSaving,
                onClick: submitQuickAdd,
              }),
            );
            quickAddPanel.append(quickAddActions);
            participantsGroup.append(quickAddPanel);
          }

          const editCastList = isEnsemble && castReady ? orderedCast : [];
          const editWalkOnList = this.#collectLoadedEncounterNpcs();
          if (
            editCastList.length === InspectorDrawer.#SettingsNumbers.Zero &&
            editWalkOnList.length === InspectorDrawer.#SettingsNumbers.Zero
          ) {
            const emptyParticipantsMeta = this.#documentRef.createElement(InspectorDrawer.#SceneFields.DivTag);
            emptyParticipantsMeta.className = participantsCfg.ItemMetaClass;
            emptyParticipantsMeta.textContent = participantsCfg.EmptyLabel;
            participantsGroup.append(emptyParticipantsMeta);
          } else {
            const participantsList = this.#documentRef.createElement(InspectorDrawer.#SceneFields.DivTag);
            participantsList.className = participantsCfg.ListClass;

            for (const character of editCastList) {
              const rowEl = this.#documentRef.createElement(InspectorDrawer.#SceneFields.DivTag);
              rowEl.className = participantsCfg.RowClass;

              const identityEl = this.#documentRef.createElement(InspectorDrawer.#SceneFields.DivTag);
              identityEl.className = participantsCfg.IdentityClass;
              const nameSpan = this.#documentRef.createElement(InspectorDrawer.#SceneFields.SpanTag);
              nameSpan.className = participantsCfg.NameClass;
              nameSpan.textContent = character.name;
              identityEl.append(nameSpan);
              if (character.isPlayer) {
                identityEl.append(this.#buildBadge(participantsCfg.PlayerBadgeLabel, participantsCfg.WarningBadgeClass));
              } else {
                identityEl.append(
                  this.#buildBadge(
                    character.tier === participantsCfg.RecurringTier
                      ? participantsCfg.RecurringBadgeLabel
                      : participantsCfg.MainBadgeLabel,
                  ),
                );
              }

              const castSelect = this.#documentRef.createElement(InspectorDrawer.#SceneFields.SelectTag);
              castSelect.id = `${participantsCfg.CastSelectPrefix}${character.id}`;
              castSelect.className = participantsCfg.SelectClass;
              castSelect.disabled = this.#sceneSaving;
              castSelect.setAttribute(
                InspectorDrawer.#SettingsText.AriaLabelAttr,
                `${character.name}${participantsCfg.PresenceAriaSuffix}`,
              );
              for (const modeOpt of InspectorDrawer.#PresenceModes) {
                const optionEl = this.#documentRef.createElement(InspectorDrawer.#SceneFields.OptionTag);
                optionEl.value = modeOpt.value;
                optionEl.textContent = modeOpt.label;
                castSelect.append(optionEl);
              }
              castSelect.value = this.#sceneDraft.castPresence.get(character.id) ?? modeOf(character).value;
              castSelect.addEventListener(InspectorDrawer.#SceneFields.ChangeEvent, () => {
                this.#sceneDraft.castPresence.set(character.id, castSelect.value);
              });

              rowEl.append(identityEl, castSelect);
              participantsList.append(rowEl);
            }

            for (const npc of editWalkOnList) {
              const npcName = typeof npc.name === participantsCfg.StringType ? npc.name.trim() : InspectorDrawer.#EmptyText;
              const npcHandle = typeof npc.handle === participantsCfg.StringType ? npc.handle.trim() : InspectorDrawer.#EmptyText;
              const npcLabel = npcName.length > InspectorDrawer.#SettingsNumbers.Zero ? npcName : npcHandle;
              if (
                npcLabel.length === InspectorDrawer.#SettingsNumbers.Zero ||
                typeof npc.id !== participantsCfg.StringType ||
                npc.id.length === InspectorDrawer.#SettingsNumbers.Zero
              ) {
                continue;
              }
              const rowEl = this.#documentRef.createElement(InspectorDrawer.#SceneFields.DivTag);
              rowEl.className = participantsCfg.RowClass;

              const identityEl = this.#documentRef.createElement(InspectorDrawer.#SceneFields.DivTag);
              identityEl.className = participantsCfg.IdentityClass;
              const nameSpan = this.#documentRef.createElement(InspectorDrawer.#SceneFields.SpanTag);
              nameSpan.className = participantsCfg.NameClass;
              nameSpan.textContent = npcLabel;
              const walkOnPill = this.#documentRef.createElement(InspectorDrawer.#SceneFields.SpanTag);
              walkOnPill.className = InspectorDrawer.#NowHud.WalkOnPillClass;
              walkOnPill.textContent = InspectorDrawer.#NowHud.WalkOnLabel;
              identityEl.append(nameSpan, walkOnPill);

              if (EncountersTab.isMerged(npc)) {
                rowEl.append(identityEl);
                this.#appendMergedNote(rowEl, npc);
                participantsList.append(rowEl);
                continue;
              }

              const npcSelect = this.#documentRef.createElement(InspectorDrawer.#SceneFields.SelectTag);
              npcSelect.id = `${participantsCfg.NpcSelectPrefix}${npc.id}`;
              npcSelect.className = participantsCfg.SelectClass;
              npcSelect.disabled = this.#sceneSaving;
              npcSelect.setAttribute(
                InspectorDrawer.#SettingsText.AriaLabelAttr,
                `${npcLabel}${participantsCfg.PresenceAriaSuffix}`,
              );
              for (const npcOpt of participantsCfg.NpcPresenceOptions) {
                const optionEl = this.#documentRef.createElement(InspectorDrawer.#SceneFields.OptionTag);
                optionEl.value = npcOpt.value;
                optionEl.textContent = npcOpt.label;
                npcSelect.append(optionEl);
              }
              npcSelect.value = this.#sceneDraft.npcPresence.get(npc.id) ?? EncountersTab.presenceOf(npc);
              npcSelect.addEventListener(InspectorDrawer.#SceneFields.ChangeEvent, () => {
                this.#sceneDraft.npcPresence.set(npc.id, npcSelect.value);
              });

              rowEl.append(identityEl, npcSelect);
              participantsList.append(rowEl);
            }

            participantsGroup.append(participantsList);
          }

          if (
            this.#liveDepartedEncounterNpcsNextCursor !== null &&
            typeof this.#callbacks.onLoadMoreEncounterNpcs === participantsCfg.FunctionType
          ) {
            participantsGroup.append(this.#buildDepartedLoadMoreRow(participantsCfg.LoadMoreBtnId));
          }

          sceneCard.append(participantsGroup);

          const saveSceneRow = this.#documentRef.createElement('div');
          saveSceneRow.className = 'action-row-end';
          saveSceneRow.append(
            this.#buildButton(InspectorDrawer.#NowHud.CancelLabel, {
              id: InspectorDrawer.#NowHud.CancelSceneBtnId,
              variant: 'secondary',
              compact: true,
              disabled: this.#sceneSaving || this.#quickAddNpcSaving,
              onClick: () => {
                if (this.#sceneSaving || this.#quickAddNpcSaving) {
                  return;
                }
                this.#hydrateSceneDraftFromCampaign(this.#campaign);
                this.#resetQuickAddNpcState();
                this.#sceneError = InspectorDrawer.#EmptyText;
                this.#sceneEditing = false;
                this.#renderMovingFocus(InspectorDrawer.#NowHud.EditSceneBtnId);
              },
            }),
            this.#buildButton(InspectorDrawer.#NowHud.SaveLabel, {
              id: InspectorDrawer.#NowHud.SaveSceneBtnId,
              variant: 'primary',
              compact: true,
              type: 'submit',
              busy: this.#sceneSaving,
              busyLabel: 'Saving...',
              disabled: this.#quickAddNpcSaving,
            }),
          );
          sceneCard.append(saveSceneRow);

          sceneCard.addEventListener('submit', async (event) => {
            event.preventDefault();
            if (this.#sceneSaving || this.#quickAddNpcSaving) {
              return;
            }
            const isInFlashback = activeFlashback !== null;
            let dayNumber = null;
            let dayOfWeek = null;
            if (!isInFlashback) {
              dayNumber = Number.parseInt(this.#sceneDraft.day, 10);
              if (!/^\d+$/.test(this.#sceneDraft.day.trim()) || !Number.isSafeInteger(dayNumber) || dayNumber < 1) {
                this.#sceneError = 'Day must be an integer >= 1.';
                this.render();
                return;
              }
              if (!this.#sceneDraft.dayOfWeek.isWellFormed()) {
                this.#sceneError = InspectorDrawer.#SceneFields.MalformedTextError;
                this.render();
                return;
              }
              if (InspectorDrawer.#SceneFields.TextForbiddenPattern.test(this.#sceneDraft.dayOfWeek)) {
                this.#sceneError = InspectorDrawer.#SceneFields.DayOfWeekForbiddenError;
                this.render();
                return;
              }
              const trimmedDayOfWeek = this.#sceneDraft.dayOfWeek.trim();
              if (Array.from(trimmedDayOfWeek).length > InspectorDrawer.#SceneFields.MaxDayOfWeekLength) {
                this.#sceneError = InspectorDrawer.#SceneFields.DayOfWeekTooLongError;
                this.render();
                return;
              }
              dayOfWeek = trimmedDayOfWeek.length > InspectorDrawer.#SettingsNumbers.Zero
                ? trimmedDayOfWeek
                : null;
            }
            const busyLevel = InspectorDrawer.#SceneBusyValueSet.has(this.#sceneDraft.busyLevel)
              ? this.#sceneDraft.busyLevel
              : null;
            const setting = InspectorDrawer.#SceneSettingValueSet.has(this.#sceneDraft.setting)
              ? this.#sceneDraft.setting
              : null;
            if (this.#sceneDraft.facts.length > InspectorDrawer.#SceneFields.MaxSceneFacts) {
              this.#sceneError = InspectorDrawer.#SceneFields.TooManyFactsError;
              this.render();
              return;
            }
            const seenFactKeys = new Set();
            const facts = [];
            for (const factRow of this.#sceneDraft.facts) {
              if (!factRow.key.isWellFormed() || !factRow.text.isWellFormed()) {
                this.#sceneError = InspectorDrawer.#SceneFields.MalformedTextError;
                this.render();
                return;
              }
              if (InspectorDrawer.#SceneFields.FactKeyForbiddenPattern.test(factRow.key)) {
                this.#sceneError = InspectorDrawer.#SceneFields.FactKeyForbiddenError;
                this.render();
                return;
              }
              const normalizedKey = factRow.key.trim().toLowerCase();
              const keyLen = Array.from(normalizedKey).length;
              if (keyLen === InspectorDrawer.#SettingsNumbers.Zero) {
                this.#sceneError = InspectorDrawer.#SceneFields.FactKeyEmptyError;
                this.render();
                return;
              }
              if (keyLen > InspectorDrawer.#SceneFields.MaxFactKeyLength) {
                this.#sceneError = InspectorDrawer.#SceneFields.FactKeyTooLongError;
                this.render();
                return;
              }
              if (seenFactKeys.has(normalizedKey)) {
                this.#sceneError = `${InspectorDrawer.#SceneFields.FactKeyDuplicateError}${normalizedKey}`;
                this.render();
                return;
              }
              seenFactKeys.add(normalizedKey);
              if (InspectorDrawer.#SceneFields.TextForbiddenPattern.test(factRow.text)) {
                this.#sceneError = InspectorDrawer.#SceneFields.FactTextForbiddenError;
                this.render();
                return;
              }
              const normalizedText = factRow.text.trim();
              const textLen = Array.from(normalizedText).length;
              if (textLen === InspectorDrawer.#SettingsNumbers.Zero) {
                this.#sceneError = InspectorDrawer.#SceneFields.FactTextEmptyError;
                this.render();
                return;
              }
              if (textLen > InspectorDrawer.#SceneFields.MaxFactTextLength) {
                this.#sceneError = InspectorDrawer.#SceneFields.FactTextTooLongError;
                this.render();
                return;
              }
              facts.push({ key: normalizedKey, text: normalizedText });
            }

            const scenePatch = isInFlashback
              ? {
                  location: this.#sceneDraft.location,
                  sceneType: this.#sceneDraft.sceneType,
                  busyLevel,
                  setting,
                  facts,
                }
              : {
                  location: this.#sceneDraft.location,
                  day: dayNumber,
                  timeLabel: this.#sceneDraft.timeLabel,
                  sceneType: this.#sceneDraft.sceneType,
                  busyLevel,
                  setting,
                  dayOfWeek,
                  facts,
                };

            if (isEnsemble && castReady) {
              const baselinePresentSet = new Set(Array.isArray(sceneState.presentIds) ? sceneState.presentIds : []);
              const baselineRemoteSet = new Set(Array.isArray(sceneState.remoteIds) ? sceneState.remoteIds : []);
              let castPresenceChanged = false;
              const nextPresentIds = [];
              const nextRemoteIds = [];
              for (const character of this.#sceneCast) {
                const baselineMode = baselinePresentSet.has(character.id)
                  ? InspectorDrawer.#PresentMode.value
                  : baselineRemoteSet.has(character.id)
                    ? InspectorDrawer.#RemoteMode.value
                    : InspectorDrawer.#AbsentMode.value;
                const draftMode = this.#sceneDraft.castPresence.get(character.id) ?? baselineMode;
                if (draftMode !== baselineMode) {
                  castPresenceChanged = true;
                }
                if (draftMode === InspectorDrawer.#PresentMode.value) {
                  nextPresentIds.push(character.id);
                } else if (draftMode === InspectorDrawer.#RemoteMode.value) {
                  nextRemoteIds.push(character.id);
                }
              }
              if (castPresenceChanged) {
                scenePatch.presentIds = nextPresentIds;
                scenePatch.remoteIds = nextRemoteIds;
              }
            }

            const loadedNpcPresenceById = new Map();
            const mergedNpcIds = new Set();
            for (const npc of this.#collectLoadedEncounterNpcs()) {
              if (EncountersTab.isMerged(npc)) {
                mergedNpcIds.add(npc.id);
              }
              if (typeof npc.id === InspectorDrawer.#SceneParticipants.StringType && !loadedNpcPresenceById.has(npc.id)) {
                loadedNpcPresenceById.set(npc.id, EncountersTab.presenceOf(npc));
              }
            }
            const changedNpcPresence = [];
            for (const [npcId, draftPresence] of this.#sceneDraft.npcPresence.entries()) {
              const baselinePresence = loadedNpcPresenceById.get(npcId) ?? this.#sceneDraft.npcInitialPresence.get(npcId);
              if (!mergedNpcIds.has(npcId) && baselinePresence !== undefined && draftPresence !== baselinePresence) {
                changedNpcPresence.push({ id: npcId, presence: draftPresence });
              }
            }

            const campaignAtSave = this.#campaign?.id ?? null;
            this.#sceneSaving = true;
            this.#sceneError = InspectorDrawer.#EmptyText;
            this.render();
            try {
              if (changedNpcPresence.length > InspectorDrawer.#SettingsNumbers.Zero) {
                await this.#callbacks.onSaveScene(scenePatch, {
                  encounterNpcPresence: changedNpcPresence,
                });
              } else {
                await this.#callbacks.onSaveScene(scenePatch);
              }
              if ((this.#campaign?.id ?? null) === campaignAtSave) {
                this.#sceneEditing = false;
                this.#resetQuickAddNpcState();
              }
            } catch (saveError) {
              if ((this.#campaign?.id ?? null) === campaignAtSave) {
                this.#sceneError = ErrorText.of(saveError);
              }
            } finally {
              if ((this.#campaign?.id ?? null) === campaignAtSave) {
                this.#sceneSaving = false;
                this.render();
              }
            }
          });
        }
        body.append(sceneCard);

        if (activeFlashback !== null && activeFlashback.suspendedScene !== null && typeof activeFlashback.suspendedScene === 'object') {
          const suspended = activeFlashback.suspendedScene;
          const suspendedSection = this.#documentRef.createElement(InspectorDrawer.#Flashback.SectionTag);
          suspendedSection.className = InspectorDrawer.#Flashback.SuspendedSectionClass;

          const suspendedHead = this.#documentRef.createElement(InspectorDrawer.#SceneFields.DivTag);
          suspendedHead.className = InspectorDrawer.#SceneFields.HeaderClass;
          const suspendedTitle = this.#documentRef.createElement(InspectorDrawer.#Flashback.HeadingTag);
          suspendedTitle.className = InspectorDrawer.#SettingsText.TitleClass;
          suspendedTitle.textContent = InspectorDrawer.#Flashback.SuspendedHeading;
          suspendedHead.append(suspendedTitle);
          suspendedSection.append(suspendedHead);

          const suspendedLocText = typeof suspended.location === 'string' &&
            suspended.location.trim().length > InspectorDrawer.#SettingsNumbers.Zero
            ? suspended.location.trim()
            : InspectorDrawer.#NowHud.UnspecifiedLocation;
          const suspendedLocEl = this.#documentRef.createElement(InspectorDrawer.#SceneFields.DivTag);
          suspendedLocEl.className = InspectorDrawer.#NowHud.SceneLocationClass;
          suspendedLocEl.textContent = suspendedLocText;

          const suspendedDay = Number.isInteger(suspended.day) && suspended.day >= InspectorDrawer.#Flashback.One
            ? suspended.day
            : InspectorDrawer.#Flashback.One;
          const suspendedTime = TimeOfDayOptions.labelOrDefault(suspended.timeLabel);
          const suspendedWeekday = typeof suspended.dayOfWeek === 'string' &&
            suspended.dayOfWeek.trim().length > InspectorDrawer.#SettingsNumbers.Zero
            ? `${InspectorDrawer.#NowHud.WeekdayOpen}${suspended.dayOfWeek.trim()}${InspectorDrawer.#NowHud.WeekdayClose}`
            : InspectorDrawer.#EmptyText;
          const suspendedTimeEl = this.#documentRef.createElement(InspectorDrawer.#SceneFields.DivTag);
          suspendedTimeEl.className = InspectorDrawer.#NowHud.SceneTimeClass;
          suspendedTimeEl.textContent = `${InspectorDrawer.#NowHud.DayPrefix}${suspendedDay}${InspectorDrawer.#NowHud.DotSep}${suspendedTime}${suspendedWeekday}`;

          const castById = new Map(this.#sceneCast.map((character) => [character.id, character]));
          const suspendedNames = [];
          const seenSuspendedIds = new Set();
          if (Array.isArray(suspended.presentIds)) {
            for (const charId of suspended.presentIds) {
              if (typeof charId === 'string' && !seenSuspendedIds.has(charId)) {
                seenSuspendedIds.add(charId);
                const matched = castById.get(charId);
                if (matched !== undefined && typeof matched.name === 'string' && matched.name.trim().length > InspectorDrawer.#SettingsNumbers.Zero) {
                  suspendedNames.push(matched.name.trim());
                }
              }
            }
          }
          if (Array.isArray(suspended.remoteIds)) {
            for (const charId of suspended.remoteIds) {
              if (typeof charId === 'string' && !seenSuspendedIds.has(charId)) {
                seenSuspendedIds.add(charId);
                const matched = castById.get(charId);
                if (matched !== undefined && typeof matched.name === 'string' && matched.name.trim().length > InspectorDrawer.#SettingsNumbers.Zero) {
                  suspendedNames.push(`${matched.name.trim()}${InspectorDrawer.#Flashback.RemoteSuffix}`);
                }
              }
            }
          }
          if (Array.isArray(activeFlashback.suspendedEncounterNpcs)) {
            for (const npc of activeFlashback.suspendedEncounterNpcs) {
              if (npc === null || typeof npc !== 'object') {
                continue;
              }
              const isActiveNpc = npc.presence === InspectorDrawer.#Flashback.NpcPresenceActive;
              const isRemoteNpc = npc.presence === InspectorDrawer.#Flashback.NpcPresenceRemote;
              if (!isActiveNpc && !isRemoteNpc) {
                continue;
              }
              const npcName = typeof npc.name === 'string' && npc.name.trim().length > InspectorDrawer.#SettingsNumbers.Zero
                ? npc.name.trim()
                : (typeof npc.handle === 'string' ? npc.handle.trim() : InspectorDrawer.#EmptyText);
              if (npcName.length > InspectorDrawer.#SettingsNumbers.Zero) {
                suspendedNames.push(
                  isRemoteNpc ? `${npcName}${InspectorDrawer.#Flashback.RemoteSuffix}` : npcName,
                );
              }
            }
          }
          const suspendedPeopleEl = this.#documentRef.createElement(InspectorDrawer.#SceneFields.DivTag);
          suspendedPeopleEl.className = InspectorDrawer.#SettingsText.CatalogStatusClass;
          suspendedPeopleEl.textContent = `${InspectorDrawer.#Flashback.SuspendedParticipantsLabel}${
            suspendedNames.length > InspectorDrawer.#SettingsNumbers.Zero
              ? suspendedNames.join(InspectorDrawer.#Flashback.CommaSpace)
              : InspectorDrawer.#Flashback.SuspendedNoParticipants
          }`;

          suspendedSection.append(suspendedLocEl, suspendedTimeEl, suspendedPeopleEl);
          body.append(suspendedSection);
        }

        const styleSection = this.#documentRef.createElement('section');
        styleSection.className = 'inspector-section';

        const styleHead = this.#documentRef.createElement('div');
        styleHead.className = 'section-header';
        const styleTitle = this.#documentRef.createElement('h3');
        styleTitle.className = 'section-title';
        styleTitle.textContent = 'Scene Style';
        styleHead.append(styleTitle);
        if (this.#sceneStyleBusy) {
          const styleStatus = this.#documentRef.createElement('span');
          styleStatus.className = InspectorDrawer.#SceneStyleStatusClass;
          styleStatus.textContent = 'Saving...';
          styleHead.append(styleStatus);
        }
        styleSection.append(styleHead);

        const rawPinnedValue = typeof sceneState[InspectorDrawer.#PinnedStyleKey] === 'string'
          ? sceneState[InspectorDrawer.#PinnedStyleKey]
          : null;
        const validPinnedValue = rawPinnedValue !== null &&
          (rawPinnedValue === InspectorDrawer.#StyleNone ||
            SceneStyleOptions.some((styleOpt) => styleOpt.value === rawPinnedValue))
          ? rawPinnedValue
          : null;
        const rawSceneStyleValue = typeof sceneState[InspectorDrawer.#SceneStyleKey] === 'string'
          ? sceneState[InspectorDrawer.#SceneStyleKey]
          : InspectorDrawer.#StyleNone;
        const activeStyleValue = validPinnedValue !== null ? validPinnedValue : rawSceneStyleValue;
        const matchedStyleOpt = SceneStyleOptions.find(
          (styleOpt) => styleOpt.value === activeStyleValue,
        );
        const activeStyleLabel = matchedStyleOpt !== undefined
          ? matchedStyleOpt.label
          : InspectorDrawer.#StyleNoneLabel;

        const activeStyleMeta = this.#documentRef.createElement('div');
        activeStyleMeta.className = InspectorDrawer.#SceneStyleMetaClass;
        activeStyleMeta.textContent = validPinnedValue !== null
          ? `Active style: ${activeStyleLabel} (pinned)`
          : `Active style: ${activeStyleLabel}`;
        styleSection.append(activeStyleMeta);

        const styleSelect = this.#documentRef.createElement('select');
        styleSelect.id = InspectorDrawer.#SceneStylePinId;
        styleSelect.className = this.#sceneStyleBusy ? 'field-control is-loading' : 'field-control';
        styleSelect.disabled = this.#sceneStyleBusy;

        const autoOption = this.#documentRef.createElement('option');
        autoOption.value = InspectorDrawer.#StyleAutomaticValue;
        autoOption.textContent = InspectorDrawer.#StyleAutomaticLabel;
        styleSelect.append(autoOption);

        for (const styleOpt of SceneStyleOptions) {
          const optionElement = this.#documentRef.createElement('option');
          optionElement.value = styleOpt.value;
          optionElement.textContent = styleOpt.label;
          styleSelect.append(optionElement);
        }

        const selectedPinValue = SceneStyleOptions.some(
          (styleOpt) => styleOpt.value === validPinnedValue,
        )
          ? validPinnedValue
          : InspectorDrawer.#StyleAutomaticValue;
        styleSelect.value = selectedPinValue;

        styleSelect.addEventListener('change', async () => {
          if (this.#sceneStyleBusy) {
            return;
          }
          const nextValue = styleSelect.value;
          const nextPinnedStyle = nextValue === InspectorDrawer.#StyleAutomaticValue ? null : nextValue;
          this.#sceneStyleRequestSeq += 1;
          const requestSeq = this.#sceneStyleRequestSeq;
          this.#sceneStyleBusy = true;
          this.#sceneError = '';
          FocusKeeper.keep({
            documentRef: this.#documentRef,
            containerElement: this.#drawerElement,
            scrollSelector: InspectorDrawer.#ScrollSelector,
            renderFn: () => {
              this.render();
            },
          });
          try {
            await this.#callbacks.onSetPinnedStyle(nextPinnedStyle);
          } catch (pinError) {
            if (this.#sceneStyleRequestSeq === requestSeq) {
              this.#sceneError = ErrorText.of(pinError);
            }
          } finally {
            if (this.#sceneStyleRequestSeq !== requestSeq) {
              return;
            }
            this.#sceneStyleBusy = false;
            if (this.getActiveTab() === InspectorDrawer.#SceneTabId) {
              FocusKeeper.keep({
                documentRef: this.#documentRef,
                containerElement: this.#drawerElement,
                scrollSelector: InspectorDrawer.#ScrollSelector,
                renderFn: () => {
                  this.render();
                },
                returnFocusId: InspectorDrawer.#SceneStylePinId,
              });
            }
          }
        });

        styleSection.append(this.#buildField('Scene style', styleSelect));
        body.append(styleSection);

        const hereCard = this.#documentRef.createElement('section');
        hereCard.className = InspectorDrawer.#NowHud.HereCardClass;
        const hereHead = this.#documentRef.createElement('div');
        hereHead.className = 'section-header';
        const hereTitle = this.#documentRef.createElement('h3');
        hereTitle.className = 'section-title';
        hereTitle.textContent = InspectorDrawer.#NowHud.HereTitle;
        const manageWalkOnsBtn = this.#buildButton(
          isEnsemble ? InspectorDrawer.#ManageInEncountersLabel : InspectorDrawer.#SubTabCopy.Encounters,
          {
            id: InspectorDrawer.#SceneManageEncountersBtnId,
            variant: 'secondary',
            compact: true,
            onClick: () => {
              this.setTab(InspectorDrawer.#EncountersTabId);
            },
          },
        );
        hereHead.append(hereTitle, manageWalkOnsBtn);
        hereCard.append(hereHead);

        const offscreenNotes = sceneState.offscreenNotes !== null && typeof sceneState.offscreenNotes === 'object'
          ? sceneState.offscreenNotes
          : {};
        const shownNoteKeys = new Set();
        const noteByCharacterId = new Map();
        for (const character of this.#sceneCast) {
          for (const noteKey of [character.id, character.slug]) {
            const noteValue = offscreenNotes[noteKey];
            if (!noteByCharacterId.has(character.id) && typeof noteValue === 'string' && noteValue.trim().length > 0) {
              noteByCharacterId.set(character.id, noteValue.trim());
              shownNoteKeys.add(noteKey);
            }
          }
        }

        if (this.#castLoadState === InspectorDrawer.#CastLoadState.Loading) {
          hereCard.append(this.#buildAlert(InspectorDrawer.#CastLoadingMessage, 'info'));
        } else if (this.#castLoadState === InspectorDrawer.#CastLoadState.Failed) {
          hereCard.append(this.#buildAlert(InspectorDrawer.#CastFailedMessage, 'danger'));
        }

        if (castReady || this.#liveActiveEncounterNpcs.length > InspectorDrawer.#SettingsNumbers.Zero) {
          const presentSubhead = this.#documentRef.createElement(InspectorDrawer.#SceneFields.DivTag);
          presentSubhead.className = InspectorDrawer.#NowHud.SubheadingClass;
          presentSubhead.textContent = InspectorDrawer.#NowHud.PresentHeading;
          hereCard.append(presentSubhead);

          if (
            presentCast.length === InspectorDrawer.#SettingsNumbers.Zero &&
            this.#liveActiveEncounterNpcs.length === InspectorDrawer.#SettingsNumbers.Zero
          ) {
            const noPresentMeta = this.#documentRef.createElement(InspectorDrawer.#SceneFields.DivTag);
            noPresentMeta.className = InspectorDrawer.#SceneParticipants.ItemMetaClass;
            noPresentMeta.textContent = InspectorDrawer.#NowHud.NoPresentLabel;
            hereCard.append(noPresentMeta);
          } else {
            const presentList = this.#documentRef.createElement(InspectorDrawer.#SceneFields.DivTag);
            presentList.className = InspectorDrawer.#NowHud.CastListClass;
            for (const character of presentCast) {
              presentList.append(
                this.#buildHereCastRow(character, {
                  currentMode: InspectorDrawer.#PresentMode.value,
                  isEnsemble,
                  presenceModes: InspectorDrawer.#PresenceModes,
                  noteText: InspectorDrawer.#EmptyText,
                }),
              );
            }
            for (const npc of this.#liveActiveEncounterNpcs) {
              const walkOnRow = this.#buildHereWalkOnRow(npc, {
                currentPresence: EncountersTab.Presence.Active,
                suffix: InspectorDrawer.#EmptyText,
                showMeta: false,
              });
              if (walkOnRow !== null) {
                presentList.append(walkOnRow);
              }
            }
            hereCard.append(presentList);
          }
        }

        if (
          remoteCast.length > InspectorDrawer.#SettingsNumbers.Zero ||
          this.#liveRemoteEncounterNpcs.length > InspectorDrawer.#SettingsNumbers.Zero
        ) {
          const remoteSubhead = this.#documentRef.createElement(InspectorDrawer.#SceneFields.DivTag);
          remoteSubhead.className = InspectorDrawer.#NowHud.SubheadingClass;
          remoteSubhead.textContent = InspectorDrawer.#NowHud.RemoteHeading;
          hereCard.append(remoteSubhead);

          const remoteList = this.#documentRef.createElement(InspectorDrawer.#SceneFields.DivTag);
          remoteList.className = InspectorDrawer.#NowHud.CastListClass;
          for (const character of remoteCast) {
            remoteList.append(
              this.#buildHereCastRow(character, {
                currentMode: InspectorDrawer.#RemoteMode.value,
                isEnsemble,
                presenceModes: InspectorDrawer.#PresenceModes,
                noteText: InspectorDrawer.#EmptyText,
              }),
            );
          }
          for (const npc of this.#liveRemoteEncounterNpcs) {
            const walkOnRow = this.#buildHereWalkOnRow(npc, {
              currentPresence: EncountersTab.Presence.Remote,
              suffix: InspectorDrawer.#RemoteBadgeSuffix,
              showMeta: false,
            });
            if (walkOnRow !== null) {
              remoteList.append(walkOnRow);
            }
          }
          hereCard.append(remoteList);
        }

        const absentCastCount = castReady && isEnsemble ? absentCast.length : InspectorDrawer.#SettingsNumbers.Zero;
        const absentTotal = absentCastCount + this.#liveDepartedEncounterNpcsTotal;
        if (absentTotal > InspectorDrawer.#SettingsNumbers.Zero) {
          const absentCollapsible = CollapsibleSection.build({
            documentRef: this.#documentRef,
            id: InspectorDrawer.#NowHud.AbsentSectionId,
            key: InspectorDrawer.#NowHud.AbsentSectionKey,
            title: `${InspectorDrawer.#NowHud.AbsentTitlePrefix}${absentTotal}${InspectorDrawer.#NowHud.AbsentTitleSuffix}`,
            openKeys: this.#nowAbsentOpen,
          });
          const summonModes = [InspectorDrawer.#PresentMode, InspectorDrawer.#RemoteMode];
          const absentList = this.#documentRef.createElement(InspectorDrawer.#SceneFields.DivTag);
          absentList.className = InspectorDrawer.#NowHud.CastListClass;
          if (castReady && isEnsemble) {
            for (const character of absentCast) {
              absentList.append(
                this.#buildHereCastRow(character, {
                  currentMode: InspectorDrawer.#AbsentMode.value,
                  isEnsemble: true,
                  presenceModes: summonModes,
                  noteText: noteByCharacterId.get(character.id) ?? InspectorDrawer.#EmptyText,
                }),
              );
            }
          }
          for (const npc of this.#liveDepartedEncounterNpcs) {
            const walkOnRow = this.#buildHereWalkOnRow(npc, {
              currentPresence: EncountersTab.Presence.Departed,
              suffix: InspectorDrawer.#EmptyText,
              showMeta: true,
            });
            if (walkOnRow !== null) {
              absentList.append(walkOnRow);
            }
          }
          absentCollapsible.content.append(absentList);
          if (
            this.#liveDepartedEncounterNpcsNextCursor !== null &&
            typeof this.#callbacks.onLoadMoreEncounterNpcs === InspectorDrawer.#SceneParticipants.FunctionType
          ) {
            absentCollapsible.content.append(
              this.#buildDepartedLoadMoreRow(InspectorDrawer.#SceneParticipants.DepartedLoadMoreBtnId),
            );
          }
          hereCard.append(absentCollapsible.details);
        }

        if (castReady) {
          const extraNotes = Object.entries(offscreenNotes).filter(([noteKey, noteValue]) => {
            return !shownNoteKeys.has(noteKey) && typeof noteValue === 'string' && noteValue.trim().length > 0;
          });
          if (extraNotes.length > 0) {
            const notesMeta = this.#documentRef.createElement('div');
            notesMeta.className = 'item-meta';
            notesMeta.textContent = `Other off-screen notes: ${extraNotes.map(([noteKey, noteVal]) => `${noteKey}: ${noteVal}`).join(' | ')}`;
            hereCard.append(notesMeta);
          }
        }
        body.append(hereCard);

        const hooksCard = this.#documentRef.createElement('section');
        hooksCard.className = InspectorDrawer.#NowHud.HooksCardClass;
        const hooksHead = this.#documentRef.createElement('div');
        hooksHead.className = 'section-header';
        const hooksTitle = this.#documentRef.createElement('h3');
        hooksTitle.className = 'section-title';
        hooksTitle.textContent = InspectorDrawer.#NowHud.HooksTitle;
        const manageHooksBtn = this.#buildButton(InspectorDrawer.#NowHud.ManageLabel, {
          id: InspectorDrawer.#NowHud.HooksManageBtnId,
          variant: 'secondary',
          compact: true,
          disabled: activeFlashback !== null,
          onClick: () => {
            if (activeFlashback === null) {
              this.setTab(InspectorDrawer.#WorldSub.Hooks);
            }
          },
        });
        hooksHead.append(hooksTitle, manageHooksBtn);
        hooksCard.append(hooksHead);
        if (activeFlashback !== null) {
          const hooksPausedNote = this.#documentRef.createElement(InspectorDrawer.#SceneFields.DivTag);
          hooksPausedNote.className = InspectorDrawer.#SettingsText.CatalogStatusClass;
          hooksPausedNote.textContent = InspectorDrawer.#Flashback.HooksPausedHint;
          hooksCard.append(hooksPausedNote);
        }

        const activeHooks = this.#liveHooks.filter(
          (hook) => hook !== null && typeof hook === 'object' && hook.status === InspectorDrawer.#NowHud.HookActiveStatus,
        );
        const unusedHooksCount = this.#liveHooks.filter(
          (hook) => hook !== null && typeof hook === 'object' && hook.status === InspectorDrawer.#NowHud.HookUnusedStatus,
        ).length;

        if (activeHooks.length === 0) {
          const emptyHooksMeta = this.#documentRef.createElement('div');
          emptyHooksMeta.className = 'item-meta';
          emptyHooksMeta.textContent = InspectorDrawer.#NowHud.NoActiveHooksLabel;
          hooksCard.append(emptyHooksMeta);
        } else {
          const hooksList = this.#documentRef.createElement('div');
          hooksList.className = InspectorDrawer.#NowHud.HooksListClass;
          for (const hook of activeHooks) {
            const hookItem = this.#documentRef.createElement('div');
            hookItem.className = InspectorDrawer.#NowHud.HookItemClass;
            const hookRow = this.#documentRef.createElement('div');
            hookRow.className = 'item-card-row';
            const codeLabel = typeof hook.code === 'string' && hook.code.trim().length > 0
              ? hook.code.trim()
              : InspectorDrawer.#EmptyText;
            if (codeLabel.length > 0) {
              const codeSpan = this.#documentRef.createElement('span');
              codeSpan.className = 'item-title';
              codeSpan.textContent = codeLabel;
              hookRow.append(codeSpan);
            }
            hookRow.append(this.#buildBadge(InspectorDrawer.#NowHud.ActiveLabel, 'is-success'));
            const hookCopy = this.#documentRef.createElement('p');
            hookCopy.className = 'item-copy';
            hookCopy.textContent = typeof hook.text === 'string' ? hook.text : InspectorDrawer.#EmptyText;
            hookItem.append(hookRow, hookCopy);
            if (typeof hook.consequence === 'string' && hook.consequence.trim().length > 0) {
              const consequenceMeta = this.#documentRef.createElement('div');
              consequenceMeta.className = 'item-meta';
              consequenceMeta.textContent = `${InspectorDrawer.#NowHud.ConsequencePrefix}${hook.consequence.trim()}`;
              hookItem.append(consequenceMeta);
            }
            hooksList.append(hookItem);
          }
          hooksCard.append(hooksList);
        }

        const unusedMeta = this.#documentRef.createElement('div');
        unusedMeta.className = 'item-meta';
        unusedMeta.textContent = `${InspectorDrawer.#NowHud.UnusedPrefix}${unusedHooksCount}`;
        hooksCard.append(unusedMeta);
        body.append(hooksCard);
        break;
      }

      case InspectorDrawer.#GlossaryTabId: {
        if (this.#campaign === null) {
          body.append(this.#buildAlert(InspectorDrawer.#GlossaryNoCampaignMessage, 'info'));
          break;
        }
        body.append(this.#glossaryTab.build());
        break;
      }

      case InspectorDrawer.#EncountersTabId: {
        if (this.#campaign === null) {
          body.append(this.#buildAlert(InspectorDrawer.#EncountersNoCampaignMessage, 'info'));
          break;
        }
        body.append(this.#encountersTab.build());
        break;
      }

      case 'cast': {
        if (this.#campaign === null) {
          body.append(this.#buildAlert('Select or create a campaign to manage characters.', 'info'));
          break;
        }
        const castSection = this.#documentRef.createElement('section');
        castSection.className = 'inspector-section';

        const castHeader = this.#documentRef.createElement('div');
        castHeader.className = 'section-header';
        const castTitle = this.#documentRef.createElement('h3');
        castTitle.className = 'section-title';
        const isCastReady = this.#castLoadState === InspectorDrawer.#CastLoadState.Ready;
        castTitle.textContent = isCastReady
          ? `${InspectorDrawer.#CastTitle} (${this.#castData.total})`
          : InspectorDrawer.#CastTitle;
        const addCharBtn = this.#buildButton('Add Character', {
          variant: 'primary',
          compact: true,
          onClick: () => {
            this.#callbacks.onAddCharacter();
          },
        });
        castHeader.append(castTitle, addCharBtn);
        castSection.append(castHeader);

        if (!isCastReady) {
          castSection.append(
            this.#castLoadState === InspectorDrawer.#CastLoadState.Loading
              ? this.#buildAlert(InspectorDrawer.#CastLoadingMessage, 'info')
              : this.#buildAlert(InspectorDrawer.#CastFailedMessage, 'danger'),
          );
          body.append(castSection);
          break;
        }

        const archiveRow = this.#documentRef.createElement('label');
        archiveRow.className = 'checkbox-row';
        const archiveCheck = this.#documentRef.createElement('input');
        archiveCheck.type = 'checkbox';
        archiveCheck.id = InspectorDrawer.#CastArchiveCheckId;
        archiveCheck.checked = this.#castData.includeArchived;
        archiveCheck.disabled = this.#castData.loadingMore;
        archiveCheck.addEventListener('change', async () => {
          if (this.#castData.loadingMore) {
            return;
          }
          const requestSeq = this.#castRequestSeq;
          const previousIncludeArchived = this.#castData.includeArchived;
          this.#castData.includeArchived = archiveCheck.checked;
          this.#castData.loadingMore = true;
          this.#castData.error = '';
          this.#renderKeepingFocus(InspectorDrawer.#CastArchiveCheckId);
          try {
            await this.#callbacks.onReloadCast(this.#castData.includeArchived, this.#castData.query);
            this.#releaseCastRequest(requestSeq, InspectorDrawer.#CastArchiveCheckId, previousIncludeArchived);
          } catch (loadError) {
            if (requestSeq === this.#castRequestSeq) {
              this.#castData.includeArchived = previousIncludeArchived;
              this.#castData.loadingMore = false;
              this.#castData.error = ErrorText.of(loadError);
              this.#renderKeepingFocus(InspectorDrawer.#CastArchiveCheckId);
            }
          }
        });
        const archiveLabel = this.#documentRef.createElement('span');
        archiveLabel.textContent = 'Include archived';
        archiveRow.append(archiveCheck, archiveLabel);
        castSection.append(archiveRow);

        const castSearchForm = this.#documentRef.createElement('form');
        castSearchForm.className = 'action-row-split';
        const castSearchInput = this.#documentRef.createElement('input');
        castSearchInput.id = InspectorDrawer.#CastSearchInputId;
        castSearchInput.type = 'search';
        castSearchInput.className = 'field-control';
        castSearchInput.maxLength = InspectorDrawer.#MaxCastQueryLength;
        castSearchInput.placeholder = InspectorDrawer.#CastSearchPlaceholder;
        castSearchInput.setAttribute('aria-label', InspectorDrawer.#CastSearchPlaceholder);
        castSearchInput.value = this.#castData.queryDraft;
        castSearchInput.addEventListener('input', () => {
          this.#castData.queryDraft = castSearchInput.value;
        });
        castSearchForm.append(
          castSearchInput,
          this.#buildButton(InspectorDrawer.#SearchLabel, {
            variant: 'secondary',
            compact: true,
            type: 'submit',
            busy: this.#castData.loadingMore,
            busyLabel: InspectorDrawer.#LoadingLabel,
          }),
        );
        if (this.#castData.query.length > 0) {
          castSearchForm.append(
            this.#buildButton(InspectorDrawer.#ClearLabel, {
              variant: 'ghost',
              compact: true,
              disabled: this.#castData.loadingMore,
              onClick: async () => {
                if (this.#castData.loadingMore) {
                  return;
                }
                this.#castData.queryDraft = '';
                await this.#searchCast('');
              },
            }),
          );
        }
        castSearchForm.addEventListener('submit', async (event) => {
          event.preventDefault();
          if (this.#castData.loadingMore) {
            return;
          }
          const draft = this.#castData.queryDraft;
          if (draft.length > InspectorDrawer.#MaxCastQueryLength) {
            this.#castData.error = InspectorDrawer.#QueryTooLongMessage;
            this.#renderKeepingFocus(InspectorDrawer.#CastSearchInputId);
            return;
          }
          if (InspectorDrawer.#ControlCharPattern.test(draft)) {
            this.#castData.error = InspectorDrawer.#QueryControlCharMessage;
            this.#renderKeepingFocus(InspectorDrawer.#CastSearchInputId);
            return;
          }
          await this.#searchCast(draft.trim());
        });
        castSection.append(castSearchForm);

        if (this.#castData.error.length > InspectorDrawer.#SettingsNumbers.Zero) {
          castSection.append(
            this.#buildAlert(this.#castData.error, InspectorDrawer.#SettingsText.DangerLevel, () => {
              this.#castData.error = InspectorDrawer.#EmptyText;
              this.#renderKeepingFocus();
            }),
          );
        }

        if (this.#castData.items.length === 0) {
          castSection.append(this.#buildAlert('No characters found.', 'info'));
        } else {
          const list = this.#documentRef.createElement('div');
          list.className = 'card-list';
          for (const character of this.#castData.items) {
            const card = this.#documentRef.createElement('div');
            card.className = 'item-card';

            const row = this.#documentRef.createElement('div');
            row.className = 'item-card-row';

            const identity = this.#documentRef.createElement('div');
            identity.className = 'turn-meta';
            const avatar = this.#buildCharacterAvatar(character, {
              containerClass: InspectorDrawer.#NowHud.CastAvatarContainerClass,
              imgClass: InspectorDrawer.#NowHud.CastAvatarImgClass,
              badgeClass: InspectorDrawer.#NowHud.CastAvatarBadgeClass,
            });

            const nameEl = this.#documentRef.createElement('span');
            nameEl.className = 'item-title';
            nameEl.textContent = character.name;

            identity.append(avatar, nameEl);
            identity.append(this.#buildBadge(`@${character.slug}`));
            identity.append(this.#buildBadge(character.tier === 'recurring' ? 'Recurring' : 'Main'));
            if (character.isPlayer) {
              identity.append(this.#buildBadge('Player', 'is-warning'));
            }
            if (character.archived) {
              identity.append(this.#buildBadge('Archived', 'is-danger'));
            }
            row.append(identity);
            card.append(row);

            if (typeof character.modelOverride === 'string' && character.modelOverride.trim().length > 0) {
              const modelMeta = this.#documentRef.createElement('div');
              modelMeta.className = 'item-meta';
              modelMeta.textContent = `Model override: ${character.modelOverride}`;
              card.append(modelMeta);
            }
            if (character.card.personalitySummary.trim().length > 0) {
              const personaEl = this.#documentRef.createElement('p');
              personaEl.className = 'item-copy';
              personaEl.textContent = character.card.personalitySummary.length > 180
                ? `${character.card.personalitySummary.slice(0, 177)}...`
                : character.card.personalitySummary;
              card.append(personaEl);
            }

            const isCharBusy = this.#castData.busyCharId === character.id;
            const actions = this.#documentRef.createElement('div');
            actions.className = 'action-row-end';

            const openBtn = this.#buildButton(InspectorDrawer.#OpenButtonLabel, {
              id: `${InspectorDrawer.#OpenButtonIdPrefix}${character.id}`,
              variant: 'secondary',
              compact: true,
              busy: this.#castData.openingCharId === character.id,
              busyLabel: 'Opening...',
              disabled: isCharBusy || this.#castData.openingCharId !== null,
              onClick: async () => {
                if (this.#castData.busyCharId !== null || this.#castData.openingCharId !== null) {
                  return;
                }
                const openSeq = this.#castRequestSeq;
                this.#castData.openingCharId = character.id;
                this.#castData.error = '';
                this.#castData.editFailure = null;
                this.render();
                let failed = false;
                try {
                  if (typeof this.#callbacks.onOpenCharacter === 'function') {
                    await this.#callbacks.onOpenCharacter(character, openBtn);
                  }
                } catch (openError) {
                  if (openSeq === this.#castRequestSeq) {
                    failed = true;
                    this.#castData.editFailure = {
                      characterId: character.id,
                      message: ErrorText.of(openError),
                    };
                  }
                } finally {
                  if (openSeq === this.#castRequestSeq) {
                    this.#castData.openingCharId = null;
                    this.#renderKeepingFocus();
                  }
                }
                if (failed && openSeq === this.#castRequestSeq) {
                  this.#drawerElement.querySelector(`#${InspectorDrawer.#OpenButtonIdPrefix}${character.id}`)?.focus();
                }
              },
            });

            const archiveBtn = this.#buildButton(character.archived ? 'Restore' : 'Archive', {
              variant: 'secondary',
              compact: true,
              busy: isCharBusy,
              busyLabel: 'Updating...',
              onClick: async () => {
                if (this.#castData.busyCharId !== null || this.#castData.openingCharId !== null) {
                  return;
                }
                const archiveSeq = this.#castRequestSeq;
                this.#castData.busyCharId = character.id;
                this.#castData.error = '';
                this.render();
                try {
                  await this.#callbacks.onToggleArchiveCharacter(character);
                } catch (archiveError) {
                  if (archiveSeq === this.#castRequestSeq) {
                    this.#castData.error = ErrorText.of(archiveError);
                  }
                } finally {
                  if (archiveSeq === this.#castRequestSeq) {
                    this.#castData.busyCharId = null;
                    this.render();
                  }
                }
              },
            });

            const deleteBtn = this.#buildButton('Delete', {
              variant: 'danger',
              compact: true,
              disabled: isCharBusy,
              onClick: () => {
                this.#callbacks.onDeleteCharacter(character);
              },
            });

            actions.append(openBtn, archiveBtn, deleteBtn);
            card.append(actions);
            if (this.#castData.editFailure !== null && this.#castData.editFailure.characterId === character.id) {
              card.append(
                this.#buildAlert(this.#castData.editFailure.message, InspectorDrawer.#SettingsText.DangerLevel, () => {
                  this.#castData.editFailure = null;
                  this.#renderKeepingFocus();
                }),
              );
            }
            list.append(card);
          }
          castSection.append(list);
        }

        castSection.append(
          this.#buildPager({
            shownCount: this.#castData.items.length,
            totalCount: this.#castData.total,
            nextCursor: this.#castData.nextCursor,
            loading: this.#castData.loadingMore,
            onLoadMore: async () => {
              if (this.#castData.loadingMore) {
                return;
              }
              const requestSeq = this.#castRequestSeq;
              this.#castData.loadingMore = true;
              this.#castData.error = '';
              this.#renderKeepingFocus();
              try {
                await this.#callbacks.onLoadMoreCast(
                  this.#castData.nextCursor,
                  this.#castData.includeArchived,
                  this.#castData.query,
                );
                this.#releaseCastRequest(requestSeq);
              } catch (loadError) {
                if (requestSeq === this.#castRequestSeq) {
                  this.#castData.loadingMore = false;
                  this.#castData.error = ErrorText.of(loadError);
                  this.#renderKeepingFocus();
                }
              }
            },
          }),
        );
        body.append(castSection);
        break;
      }

      case 'memory': {
        if (this.#campaign === null) {
          body.append(this.#buildAlert('Select or create a campaign to inspect Scribe memory.', 'info'));
          break;
        }

        const tellCopy = InspectorDrawer.#TellScribe;
        const tellSection = this.#documentRef.createElement(tellCopy.SectionTag);
        tellSection.className = tellCopy.SectionClass;
        const tellTitle = this.#documentRef.createElement(tellCopy.HeadingTag);
        tellTitle.className = tellCopy.SectionTitleClass;
        tellTitle.textContent = tellCopy.Title;
        tellSection.append(tellTitle);

        const tellArea = this.#documentRef.createElement(tellCopy.TextareaTag);
        tellArea.id = tellCopy.InputId;
        tellArea.rows = tellCopy.InputRows;
        tellArea.className = tellCopy.FieldControlClass;
        tellArea.placeholder = tellCopy.Placeholder;
        tellArea.value = this.#memoryData.tellInstruction;
        tellArea.disabled = this.#memoryData.tellWorking || this.#memoryData.tellCommitting;
        tellArea.addEventListener(tellCopy.InputEvent, () => {
          this.#memoryData.tellInstruction = tellArea.value;
        });
        tellSection.append(this.#buildField(tellCopy.InstructionLabel, tellArea));

        const workRow = this.#documentRef.createElement(tellCopy.DivTag);
        workRow.className = tellCopy.ActionRowClass;
        workRow.append(
          this.#buildButton(tellCopy.PreviewButtonLabel, {
            variant: tellCopy.SecondaryVariant,
            busy: this.#memoryData.tellWorking,
            busyLabel: tellCopy.PreviewBusyLabel,
            disabled: this.#memoryData.tellCommitting,
            onClick: async () => {
              if (
                this.#memoryData.tellWorking ||
                this.#memoryData.tellInstruction.trim().length === InspectorDrawer.#SettingsNumbers.Zero
              ) {
                this.#memoryData.tellError = tellCopy.EmptyInstructionError;
                this.render();
                return;
              }
              this.#memoryData.tellWorking = true;
              this.#memoryData.tellError = InspectorDrawer.#EmptyText;
              this.render();
              try {
                this.#memoryData.tellPreview = await this.#callbacks.onTellPreview(this.#memoryData.tellInstruction);
              } catch (tellError) {
                this.#memoryData.tellError = ErrorText.of(tellError);
              } finally {
                this.#memoryData.tellWorking = false;
                this.render();
              }
            },
          }),
        );
        tellSection.append(workRow);

        if (this.#memoryData.tellError.length > InspectorDrawer.#SettingsNumbers.Zero) {
          tellSection.append(
            this.#buildAlert(this.#memoryData.tellError, InspectorDrawer.#SettingsText.DangerLevel, () => {
              this.#memoryData.tellError = InspectorDrawer.#EmptyText;
              this.#renderKeepingFocus();
            }),
          );
        }

        if (this.#memoryData.tellPreview !== null) {
          const preview = this.#memoryData.tellPreview;
          const previewBox = this.#documentRef.createElement(tellCopy.DivTag);
          previewBox.className = tellCopy.CardClass;

          const previewTitle = this.#documentRef.createElement(tellCopy.DivTag);
          previewTitle.className = tellCopy.ItemTitleClass;
          previewTitle.textContent = tellCopy.ProposedChangesTitle;
          previewBox.append(previewTitle);

          const changes = Array.isArray(preview.changes) ? preview.changes : [];
          for (const line of changes) {
            const lineEl = this.#documentRef.createElement(tellCopy.DivTag);
            lineEl.className = tellCopy.ItemCopyClass;
            lineEl.textContent = line;
            previewBox.append(lineEl);
          }

          if (Array.isArray(preview.refused) && preview.refused.length > InspectorDrawer.#SettingsNumbers.Zero) {
            const refusedMsg = preview.refused
              .map((entry) => (typeof entry === 'string' ? entry : entry.reason ?? JSON.stringify(entry)))
              .join(tellCopy.RefusedSeparator);
            previewBox.append(
              this.#buildAlert(`${tellCopy.RefusedPrefix}${refusedMsg}`, InspectorDrawer.#SettingsText.WarningLevel, () => {
                preview.refused = [];
                this.#renderKeepingFocus();
              }),
            );
          }

          const previewActions = this.#documentRef.createElement(tellCopy.DivTag);
          previewActions.className = tellCopy.ActionRowClass;
          previewActions.append(
            this.#buildButton(tellCopy.CancelLabel, {
              variant: tellCopy.SecondaryVariant,
              compact: true,
              disabled: this.#memoryData.tellCommitting,
              onClick: () => {
                this.#memoryData.tellPreview = null;
                this.#memoryData.tellError = InspectorDrawer.#EmptyText;
                this.render();
              },
            }),
            this.#buildButton(tellCopy.ApplyButtonLabel, {
              variant: tellCopy.PrimaryVariant,
              compact: true,
              busy: this.#memoryData.tellCommitting,
              busyLabel: tellCopy.ApplyBusyLabel,
              disabled:
                !Array.isArray(preview.operations) ||
                preview.operations.length === InspectorDrawer.#SettingsNumbers.Zero,
              onClick: async () => {
                if (this.#memoryData.tellCommitting) {
                  return;
                }
                this.#memoryData.tellCommitting = true;
                this.#memoryData.tellError = InspectorDrawer.#EmptyText;
                this.render();
                try {
                  await this.#callbacks.onTellCommit(preview.operations);
                  this.#memoryData.tellPreview = null;
                  this.#memoryData.tellInstruction = InspectorDrawer.#EmptyText;
                } catch (commitError) {
                  this.#memoryData.tellError = ErrorText.of(commitError);
                } finally {
                  this.#memoryData.tellCommitting = false;
                  this.render();
                }
              },
            }),
          );
          previewBox.append(previewActions);
          tellSection.append(previewBox);
        }
        body.append(tellSection);

        const bookSection = this.#documentRef.createElement('section');
        bookSection.className = 'inspector-section';

        const bookHeader = this.#documentRef.createElement('div');
        bookHeader.className = 'section-header';

        const bookTitleGroup = this.#documentRef.createElement('div');
        bookTitleGroup.className = 'turn-meta';
        const bookTitle = this.#documentRef.createElement('h3');
        bookTitle.className = 'section-title';
        bookTitle.textContent = 'Memory (Book)';
        bookTitleGroup.append(bookTitle);
        if (this.#memoryData.dirty) {
          bookTitleGroup.append(this.#buildBadge('Memory out of date', 'is-dirty'));
        }

        const runBookPassBtn = this.#buildButton(InspectorDrawer.#MemoryBookPass.Label, {
          id: InspectorDrawer.#MemoryBookPass.ButtonId,
          variant: InspectorDrawer.#SettingsText.SecondaryVariant,
          compact: true,
          busy: this.#memoryData.bookPassRunning,
          busyLabel: InspectorDrawer.#MemoryBookPass.BusyLabel,
          disabled:
            this.#memoryData.updating ||
            this.#memoryData.loading ||
            this.#memoryData.loadingMore ||
            typeof this.#callbacks.onRunBookPass !== InspectorDrawer.#Findings.FunctionType,
          onClick: async () => {
            if (
              this.#memoryData.bookPassRunning ||
              this.#memoryData.updating ||
              this.#memoryData.loading ||
              this.#memoryData.loadingMore ||
              typeof this.#callbacks.onRunBookPass !== InspectorDrawer.#Findings.FunctionType
            ) {
              return;
            }
            const switchSeq = this.#castRequestSeq;
            this.#memoryData.bookPassRunning = true;
            this.#memoryData.error = InspectorDrawer.#EmptyText;
            this.#setBookPassNotice(InspectorDrawer.#EmptyText, InspectorDrawer.#SettingsText.InfoLevel);
            this.render();
            try {
              const summary = await this.#callbacks.onRunBookPass();
              if (switchSeq !== this.#castRequestSeq) {
                return;
              }
              if (summary !== null && typeof summary === InspectorDrawer.#WorldStateUi.ObjectType) {
                const worldStateAuditApplied = Number(
                  summary.worldStateAuditApplied ?? InspectorDrawer.#SettingsNumbers.Zero,
                );
                const passWarnings = Array.isArray(summary.warnings)
                  ? summary.warnings.filter(
                      (entry) =>
                        typeof entry === InspectorDrawer.#WorldStateUi.StringType &&
                        entry.trim().length > InspectorDrawer.#SettingsNumbers.Zero,
                    )
                  : [];
                const warningsSuffix = passWarnings.length > InspectorDrawer.#SettingsNumbers.Zero
                  ? `${InspectorDrawer.#MemoryBookPass.WarningsPrefix}${passWarnings.join(InspectorDrawer.#MemoryBookPass.WarningSeparator)}`
                  : InspectorDrawer.#EmptyText;
                if (summary.ran !== true) {
                  let skippedNotice;
                  if (summary.skippedReason === InspectorDrawer.#MemoryBookPass.SkippedNoTurns) {
                    skippedNotice = InspectorDrawer.#MemoryBookPass.SkippedNoTurnsMessage;
                  } else if (summary.skippedReason === InspectorDrawer.#MemoryBookPass.SkippedNoModel) {
                    skippedNotice = InspectorDrawer.#MemoryBookPass.SkippedNoModelMessage;
                  } else {
                    skippedNotice = `${InspectorDrawer.#MemoryBookPass.SkippedGenericPrefix}${String(summary.skippedReason ?? InspectorDrawer.#EmptyText)}${InspectorDrawer.#MemoryBookPass.Period}`;
                  }
                  this.#setBookPassNotice(`${skippedNotice}${warningsSuffix}`, InspectorDrawer.#SettingsText.WarningLevel);
                } else {
                  const scenePrefix = `${InspectorDrawer.#MemoryBookPass.ScenePrefix}${summary.sceneNumber}${InspectorDrawer.#MemoryBookPass.SceneSuffix}`;
                  const operationsAdded = Number(summary.operationsAdded ?? InspectorDrawer.#SettingsNumbers.Zero);
                  let doneNotice;
                  if (
                    operationsAdded <= InspectorDrawer.#SettingsNumbers.Zero &&
                    worldStateAuditApplied <= InspectorDrawer.#SettingsNumbers.Zero &&
                    passWarnings.length === InspectorDrawer.#SettingsNumbers.Zero
                  ) {
                    doneNotice = `${scenePrefix}${InspectorDrawer.#MemoryBookPass.CleanSuffix}`;
                  } else {
                    const summaryParts = [];
                    if (operationsAdded > InspectorDrawer.#SettingsNumbers.Zero) {
                      summaryParts.push(`${operationsAdded}${InspectorDrawer.#MemoryBookPass.UpdatedSuffix}`);
                      const threadsClosed = Number(summary.threadsClosed ?? InspectorDrawer.#SettingsNumbers.Zero);
                      const threadsOpened = Number(summary.threadsOpened ?? InspectorDrawer.#SettingsNumbers.Zero);
                      const factsEnded = Number(summary.factsEnded ?? InspectorDrawer.#SettingsNumbers.Zero);
                      if (threadsClosed > InspectorDrawer.#SettingsNumbers.Zero) {
                        summaryParts.push(
                          threadsClosed === InspectorDrawer.#MemoryBookPass.One
                            ? InspectorDrawer.#MemoryBookPass.ThreadsClosedSingular
                            : `${threadsClosed}${InspectorDrawer.#MemoryBookPass.ThreadsClosedPluralSuffix}`,
                        );
                      }
                      if (threadsOpened > InspectorDrawer.#SettingsNumbers.Zero) {
                        summaryParts.push(
                          threadsOpened === InspectorDrawer.#MemoryBookPass.One
                            ? InspectorDrawer.#MemoryBookPass.ThreadsOpenedSingular
                            : `${threadsOpened}${InspectorDrawer.#MemoryBookPass.ThreadsOpenedPluralSuffix}`,
                        );
                      }
                      if (factsEnded > InspectorDrawer.#SettingsNumbers.Zero) {
                        summaryParts.push(
                          factsEnded === InspectorDrawer.#MemoryBookPass.One
                            ? InspectorDrawer.#MemoryBookPass.FactsEndedSingular
                            : `${factsEnded}${InspectorDrawer.#MemoryBookPass.FactsEndedPluralSuffix}`,
                        );
                      }
                    }
                    if (worldStateAuditApplied > InspectorDrawer.#SettingsNumbers.Zero) {
                      summaryParts.push(
                        `${worldStateAuditApplied}${InspectorDrawer.#MemoryBookPass.WorldStateUpdatedSuffix}`,
                      );
                    }
                    if (summaryParts.length > InspectorDrawer.#SettingsNumbers.Zero) {
                      doneNotice = `${scenePrefix}${summaryParts.join(InspectorDrawer.#MemoryBookPass.PartSeparator)}${InspectorDrawer.#MemoryBookPass.Period}${warningsSuffix}`;
                    } else {
                      doneNotice = `${scenePrefix}${InspectorDrawer.#MemoryBookPass.WarningsOnlyPrefix}${passWarnings.join(InspectorDrawer.#MemoryBookPass.WarningSeparator)}`;
                    }
                  }
                  const noticeLevel = passWarnings.length > InspectorDrawer.#SettingsNumbers.Zero
                    ? InspectorDrawer.#SettingsText.WarningLevel
                    : InspectorDrawer.#SettingsText.SuccessLevel;
                  this.#setBookPassNotice(doneNotice, noticeLevel);
                }
              }
            } catch (bookPassError) {
              if (switchSeq === this.#castRequestSeq) {
                this.#memoryData.error = ErrorText.of(bookPassError);
              }
            } finally {
              if (switchSeq === this.#castRequestSeq) {
                this.#memoryData.bookPassRunning = false;
                this.render();
              }
            }
          },
        });

        const updateMemBtn = this.#buildButton('Update Memory', {
          variant: 'primary',
          compact: true,
          busy: this.#memoryData.updating,
          busyLabel: 'Updating...',
          disabled: this.#memoryData.bookPassRunning,
          onClick: async () => {
            if (this.#memoryData.updating || this.#memoryData.bookPassRunning) {
              return;
            }
            const switchSeq = this.#castRequestSeq;
            this.#memoryData.updating = true;
            this.#memoryData.error = InspectorDrawer.#EmptyText;
            this.#setBookPassNotice(InspectorDrawer.#EmptyText, InspectorDrawer.#SettingsText.InfoLevel);
            this.render();
            try {
              const updateResult = await this.#callbacks.onUpdateMemory();
              if (
                switchSeq === this.#castRequestSeq &&
                updateResult !== null &&
                updateResult !== undefined &&
                typeof updateResult === InspectorDrawer.#WorldStateUi.ObjectType
              ) {
                const worldStateApplied = Number(
                  updateResult.worldStateApplied ?? InspectorDrawer.#SettingsNumbers.Zero,
                );
                const updateWarnings = Array.isArray(updateResult.warnings)
                  ? updateResult.warnings.filter(
                      (entry) =>
                        typeof entry === InspectorDrawer.#WorldStateUi.StringType &&
                        entry.trim().length > InspectorDrawer.#SettingsNumbers.Zero,
                    )
                  : [];
                if (updateWarnings.length > InspectorDrawer.#SettingsNumbers.Zero) {
                  const joinedWarnings = updateWarnings.join(InspectorDrawer.#MemoryBookPass.WarningSeparator);
                  const noticeText = worldStateApplied > InspectorDrawer.#SettingsNumbers.Zero
                    ? `${InspectorDrawer.#MemoryBookPass.MemoryUpdatePrefix}${worldStateApplied}${InspectorDrawer.#MemoryBookPass.WorldStateUpdatedSuffix}${InspectorDrawer.#MemoryBookPass.Period}${InspectorDrawer.#MemoryBookPass.WarningsPrefix}${joinedWarnings}`
                    : `${InspectorDrawer.#MemoryBookPass.MemoryUpdateWarningPrefix}${joinedWarnings}`;
                  this.#setBookPassNotice(noticeText, InspectorDrawer.#SettingsText.WarningLevel);
                } else if (worldStateApplied > InspectorDrawer.#SettingsNumbers.Zero) {
                  this.#setBookPassNotice(
                    `${InspectorDrawer.#MemoryBookPass.MemoryUpdatePrefix}${worldStateApplied}${InspectorDrawer.#MemoryBookPass.WorldStateUpdatedSuffix}${InspectorDrawer.#MemoryBookPass.Period}`,
                    InspectorDrawer.#SettingsText.SuccessLevel,
                  );
                }
              }
            } catch (memError) {
              if (switchSeq === this.#castRequestSeq) {
                this.#memoryData.error = ErrorText.of(memError);
              }
            } finally {
              if (switchSeq === this.#castRequestSeq) {
                this.#memoryData.updating = false;
                this.render();
              }
            }
          },
        });
        const bookHeaderActions = this.#documentRef.createElement(InspectorDrawer.#SettingsText.DivTag);
        bookHeaderActions.className = InspectorDrawer.#MemoryBookPass.HeaderActionsClass;
        bookHeaderActions.append(runBookPassBtn, updateMemBtn);
        bookHeader.append(bookTitleGroup, bookHeaderActions);
        bookSection.append(bookHeader);

        const statsLine = this.#documentRef.createElement('div');
        statsLine.className = 'item-meta';
        statsLine.textContent = `Turns since Scribe: ${this.#memoryData.turnsSinceScribe} · Last read seq: #${this.#memoryData.lastTurnSeq}`;
        bookSection.append(statsLine);

        const ws = InspectorDrawer.#WorldStateUi;
        const isMigrated =
          (typeof this.#campaign?.worldStateMigratedAt === ws.StringType &&
            this.#campaign.worldStateMigratedAt.length > ws.Zero) ||
          (typeof this.#memoryData.worldStateMigratedAt === ws.StringType &&
            this.#memoryData.worldStateMigratedAt.length > ws.Zero);
        if (!isMigrated && this.#memoryData.legacyWorldStateCount > ws.Zero) {
          const banner = this.#documentRef.createElement(ws.Tag.Div);
          banner.id = ws.Ids.Banner;
          banner.className = ws.Css.Banner;

          const bannerHeader = this.#documentRef.createElement(ws.Tag.Div);
          bannerHeader.className = ws.Css.BannerHeader;
          const bannerTitle = this.#documentRef.createElement(ws.Tag.H4);
          bannerTitle.className = ws.Css.BannerTitle;
          bannerTitle.textContent = ws.Copy.BannerTitle;
          bannerHeader.append(bannerTitle);
          banner.append(bannerHeader);

          const counts = this.#memoryData.legacyWorldStateCounts;
          const countParts = [];
          if (counts.belongingCount > ws.Zero) {
            countParts.push(
              `${counts.belongingCount}${counts.belongingCount === ws.One ? ws.Copy.BelongingSingular : ws.Copy.BelongingPlural}`,
            );
          }
          if (counts.relationCount > ws.Zero) {
            countParts.push(
              `${counts.relationCount}${counts.relationCount === ws.One ? ws.Copy.RelationSingular : ws.Copy.RelationPlural}`,
            );
          }
          const bannerCopy = this.#documentRef.createElement(ws.Tag.P);
          bannerCopy.className = ws.Css.BannerCopy;
          bannerCopy.textContent = countParts.length > ws.Zero
            ? `${countParts.join(ws.Copy.CountJoin)}${ws.Copy.BannerSuffix}`
            : `${this.#memoryData.legacyWorldStateCount}${ws.Copy.BannerGenericSuffix}`;
          banner.append(bannerCopy);

          if (this.#migrationState.bannerError.length > ws.Zero) {
            banner.append(
              AlertBanner.build({
                documentRef: this.#documentRef,
                message: this.#migrationState.bannerError,
                className: ws.Css.AlertDanger,
                isAlertRole: true,
                onDismiss: () => {
                  this.#migrationState.bannerError = ws.Empty;
                  this.#renderKeepingFocus();
                },
              }),
            );
          }

          const bannerActions = this.#documentRef.createElement(ws.Tag.Div);
          bannerActions.className = ws.Css.BannerActions;
          bannerActions.append(
            this.#buildButton(ws.Copy.DismissBtn, {
              id: ws.Ids.DismissBtn,
              variant: ws.Variant.Ghost,
              compact: true,
              busy: this.#migrationState.dismissing,
              busyLabel: ws.Copy.DismissingBtn,
              disabled:
                this.#migrationState.previewing ||
                typeof this.#callbacks.onDismissWorldStateMigration !== ws.FunctionType,
              onClick: async () => {
                if (
                  this.#migrationState.dismissing ||
                  this.#migrationState.previewing ||
                  typeof this.#callbacks.onDismissWorldStateMigration !== ws.FunctionType
                ) {
                  return;
                }
                const switchSeq = this.#castRequestSeq;
                this.#migrationState.dismissing = true;
                this.#migrationState.bannerError = ws.Empty;
                this.render();
                try {
                  await this.#callbacks.onDismissWorldStateMigration();
                  if (switchSeq === this.#castRequestSeq) {
                    this.#closeMigrationModal();
                  }
                } catch (dismissError) {
                  if (switchSeq === this.#castRequestSeq) {
                    this.#migrationState.bannerError = ErrorText.of(dismissError);
                  }
                } finally {
                  if (switchSeq === this.#castRequestSeq) {
                    this.#migrationState.dismissing = false;
                    this.render();
                  }
                }
              },
            }),
            this.#buildButton(ws.Copy.PreviewBtn, {
              id: ws.Ids.PreviewBtn,
              variant: ws.Variant.Primary,
              compact: true,
              busy: this.#migrationState.previewing,
              busyLabel: ws.Copy.PreviewingBtn,
              disabled:
                this.#migrationState.dismissing ||
                typeof this.#callbacks.onPreviewWorldStateMigration !== ws.FunctionType,
              onClick: async () => {
                await this.#startMigrationPreview();
              },
            }),
          );
          banner.append(bannerActions);
          bookSection.append(banner);
        }

        const memoryNavigationBusy =
          this.#memoryData.loading || this.#memoryData.bookPassRunning || this.#memoryData.updating;
        const sectionPills = this.#documentRef.createElement('div');
        sectionPills.className = 'pill-group';
        for (const sectionEntry of InspectorDrawer.#MemorySections) {
          const isCurrent = this.#memoryData.section === sectionEntry.id;
          let count;
          if (sectionEntry.id === ws.ItemsSectionId) {
            count = this.#itemsSubTab.getTotal();
          } else if (sectionEntry.id === ws.RelationsSectionId) {
            count = this.#relationsSubTab.getCombinedTotal();
          } else {
            count = this.#memoryData.counts[sectionEntry.id] ?? ws.Zero;
          }
          const btn = this.#documentRef.createElement('button');
          btn.type = 'button';
          btn.className = isCurrent ? 'pill-btn is-active' : 'pill-btn';
          btn.disabled = memoryNavigationBusy;
          btn.textContent = `${sectionEntry.label} (${count})`;
          btn.addEventListener('click', async () => {
            if (this.#memoryData.loading || this.#memoryData.bookPassRunning || this.#memoryData.updating) {
              return;
            }
            this.#memoryData.section = sectionEntry.id;
            this.#memoryData.concealingFactId = null;
            this.#memoryData.concealSelectedSubjectIds = [];
            this.#memoryData.concealError = InspectorDrawer.#EmptyText;
            if (sectionEntry.id === ws.ItemsSectionId) {
              if (typeof this.#callbacks.onLoadItems === ws.FunctionType) {
                const switchSeq = this.#castRequestSeq;
                this.#itemsSubTab.setLoading(true);
                try {
                  await this.#callbacks.onLoadItems(this.#itemsSubTab.getQueryParams());
                } catch (itemsLoadError) {
                  if (switchSeq === this.#castRequestSeq) {
                    this.#itemsSubTab.setError(ErrorText.of(itemsLoadError));
                  }
                } finally {
                  if (switchSeq === this.#castRequestSeq) {
                    this.#itemsSubTab.setLoading(false);
                  }
                }
              } else {
                this.#renderKeepingFocus();
              }
              return;
            }
            if (sectionEntry.id === ws.RelationsSectionId) {
              if (typeof this.#callbacks.onLoadRelationships === ws.FunctionType) {
                const switchSeq = this.#castRequestSeq;
                this.#relationsSubTab.setLoading(true);
                try {
                  await this.#callbacks.onLoadRelationships(this.#relationsSubTab.getQueryParams());
                } catch (relsLoadError) {
                  if (switchSeq === this.#castRequestSeq) {
                    this.#relationsSubTab.setError(ErrorText.of(relsLoadError));
                  }
                } finally {
                  if (switchSeq === this.#castRequestSeq) {
                    this.#relationsSubTab.setLoading(false);
                  }
                }
              } else {
                this.#renderKeepingFocus();
              }
              return;
            }
            await this.#loadMemory(InspectorDrawer.#MemoryBusyKey.Loading, {
              section: sectionEntry.id,
              query: this.#memoryData.query,
            });
          });
          sectionPills.append(btn);
        }
        bookSection.append(sectionPills);

        if (this.#memoryData.bookPassNotice.length > InspectorDrawer.#SettingsNumbers.Zero) {
          bookSection.append(
            this.#buildAlert(this.#memoryData.bookPassNotice, this.#memoryData.bookPassNoticeLevel, () => {
              this.#setBookPassNotice(InspectorDrawer.#EmptyText, InspectorDrawer.#SettingsText.InfoLevel);
              this.#renderKeepingFocus();
            }),
          );
        }

        if (this.#memoryData.error.length > InspectorDrawer.#SettingsNumbers.Zero) {
          bookSection.append(
            this.#buildAlert(this.#memoryData.error, InspectorDrawer.#SettingsText.DangerLevel, () => {
              this.#memoryData.error = InspectorDrawer.#EmptyText;
              this.#renderKeepingFocus();
            }),
          );
        }

        if (this.#memoryData.section === ws.ItemsSectionId) {
          bookSection.append(this.#itemsSubTab.build());
        } else if (this.#memoryData.section === ws.RelationsSectionId) {
          bookSection.append(this.#relationsSubTab.build());
        } else {
        const searchForm = this.#documentRef.createElement('form');
        searchForm.className = 'action-row-split';
        const searchInput = this.#documentRef.createElement('input');
        searchInput.type = 'search';
        searchInput.className = 'field-control';
        searchInput.placeholder = 'Filter memory entries...';
        searchInput.value = this.#memoryData.queryDraft;
        searchInput.disabled = this.#memoryData.bookPassRunning || this.#memoryData.updating;
        searchInput.addEventListener('input', () => {
          this.#memoryData.queryDraft = searchInput.value;
        });
        const searchBtn = this.#buildButton('Search', {
          variant: 'secondary',
          compact: true,
          type: 'submit',
          busy: this.#memoryData.loading,
          busyLabel: 'Loading...',
          disabled: this.#memoryData.bookPassRunning || this.#memoryData.updating,
        });
        searchForm.append(searchInput, searchBtn);
        if (this.#memoryData.query.length > 0) {
          searchForm.append(
            this.#buildButton('Clear', {
              variant: 'ghost',
              compact: true,
              disabled: memoryNavigationBusy,
              onClick: async () => {
                if (this.#memoryData.loading || this.#memoryData.bookPassRunning || this.#memoryData.updating) {
                  return;
                }
                this.#memoryData.query = '';
                this.#memoryData.queryDraft = '';
                await this.#loadMemory(InspectorDrawer.#MemoryBusyKey.Loading, {
                  section: this.#memoryData.section,
                  query: '',
                });
              },
            }),
          );
        }
        searchForm.addEventListener('submit', async (event) => {
          event.preventDefault();
          if (this.#memoryData.loading || this.#memoryData.bookPassRunning || this.#memoryData.updating) {
            return;
          }
          this.#memoryData.query = this.#memoryData.queryDraft.trim();
          await this.#loadMemory(InspectorDrawer.#MemoryBusyKey.Loading, {
            section: this.#memoryData.section,
            query: this.#memoryData.query,
          });
        });
        bookSection.append(searchForm);

        if (this.#memoryData.items.length === 0) {
          bookSection.append(this.#buildAlert('No matching entries in this section.', 'info'));
        } else {
          const itemList = this.#documentRef.createElement('div');
          itemList.className = 'card-list';
          for (const item of this.#memoryData.items) {
            const card = this.#documentRef.createElement('div');
            card.className = 'item-card';
            if (this.#memoryData.section === 'subjects') {
              const titleEl = this.#documentRef.createElement('div');
              titleEl.className = 'item-title';
              titleEl.textContent = `${item.label} (${item.kind})`;
              card.append(titleEl);
              if (item.name && item.name !== item.label) {
                const nameMeta = this.#documentRef.createElement('div');
                nameMeta.className = 'item-meta';
                nameMeta.textContent = `Full name: ${item.name}`;
                card.append(nameMeta);
              }
              if (Array.isArray(item.aka) && item.aka.length > 0) {
                const akaMeta = this.#documentRef.createElement('div');
                akaMeta.className = 'item-meta';
                akaMeta.textContent = `Aliases: ${item.aka.join(', ')}`;
                card.append(akaMeta);
              }
            } else if (this.#memoryData.section === 'threads') {
              const titleRow = this.#documentRef.createElement('div');
              titleRow.className = 'item-card-row';
              const titleEl = this.#documentRef.createElement('div');
              titleEl.className = 'item-title';
              titleEl.textContent = item.subjectLabel ? `${item.subjectLabel}: thread` : 'Story thread';
              const statusBadge = item.closed === null
                ? this.#buildBadge('Open', 'is-success')
                : this.#buildBadge(`Closed: ${item.closed.how ?? 'resolved'}`);
              titleRow.append(titleEl, statusBadge);
              const copyEl = this.#documentRef.createElement('p');
              copyEl.className = 'item-copy';
              copyEl.textContent = item.text;
              card.append(titleRow, copyEl);
            } else {
              const headerRow = this.#documentRef.createElement('div');
              headerRow.className = 'item-card-row';
              const titleEl = this.#documentRef.createElement('div');
              titleEl.className = 'item-title';
              const targetPart = item.targetLabel ? ` -> ${item.targetLabel}` : '';
              titleEl.textContent = `${item.subjectLabel} · ${item.category}${targetPart}`;
              headerRow.append(titleEl);
              this.#appendScopeBadge(headerRow, item);
              if (item.pinned) {
                headerRow.append(this.#buildBadge('Pinned'));
              }
              const copyEl = this.#documentRef.createElement('p');
              copyEl.className = 'item-copy';
              copyEl.textContent = item.text;
              card.append(headerRow, copyEl, this.#buildKnownByRow(item.knownByLabels));

              const concealCfg = InspectorDrawer.#BookConceal;
              const canConceal =
                typeof this.#callbacks.onConcealBookFact === concealCfg.FunctionType &&
                typeof item.id === concealCfg.StringType &&
                item.id.length > InspectorDrawer.#SettingsNumbers.Zero &&
                (item.knownBy === concealCfg.EveryoneValue || !item.hidden);
              if (canConceal) {
                const isConcealOpen = this.#memoryData.concealingFactId === item.id;
                if (!isConcealOpen) {
                  const concealActionRow = this.#documentRef.createElement(concealCfg.DivTag);
                  concealActionRow.className = concealCfg.ActionRowClass;
                  concealActionRow.append(
                    this.#buildButton(concealCfg.ButtonLabel, {
                      id: `${concealCfg.ButtonIdPrefix}${item.id}`,
                      variant: concealCfg.SecondaryVariant,
                      compact: true,
                      disabled: this.#memoryData.concealSaving || memoryNavigationBusy,
                      onClick: () => {
                        if (this.#memoryData.concealSaving) {
                          return;
                        }
                        const presentSet = new Set(
                          Array.isArray(this.#campaign?.sceneState?.presentIds)
                            ? this.#campaign.sceneState.presentIds
                            : [],
                        );
                        const defaultKnowers = [];
                        const addDefaultKnower = (rawSubjectId) => {
                          if (
                            typeof rawSubjectId === concealCfg.StringType &&
                            rawSubjectId.trim().length > InspectorDrawer.#SettingsNumbers.Zero
                          ) {
                            const trimmedSubjectId = rawSubjectId.trim();
                            if (!defaultKnowers.includes(trimmedSubjectId)) {
                              defaultKnowers.push(trimmedSubjectId);
                            }
                          }
                        };
                        addDefaultKnower(item.subjectId);
                        for (const castMember of this.#sceneCast) {
                          if (presentSet.has(castMember.id)) {
                            addDefaultKnower(castMember.scribeSubjectId);
                          }
                        }
                        this.#memoryData.concealingFactId = item.id;
                        this.#memoryData.concealSelectedSubjectIds = defaultKnowers;
                        this.#memoryData.concealError = InspectorDrawer.#EmptyText;
                        const firstFocusId = defaultKnowers.length > InspectorDrawer.#SettingsNumbers.Zero
                          ? `${concealCfg.CheckboxIdPrefix}${item.id}-${defaultKnowers[InspectorDrawer.#SettingsNumbers.Zero]}`
                          : `${concealCfg.CancelIdPrefix}${item.id}`;
                        this.#renderMovingFocus(firstFocusId);
                      },
                    }),
                  );
                  card.append(concealActionRow);
                } else {
                  const concealForm = this.#documentRef.createElement(concealCfg.FormTag);
                  concealForm.id = `${concealCfg.FormIdPrefix}${item.id}`;
                  concealForm.className = concealCfg.FormClass;

                  const knowerChoices = [];
                  const seenSubjects = new Set();
                  if (
                    typeof item.subjectId === concealCfg.StringType &&
                    item.subjectId.trim().length > InspectorDrawer.#SettingsNumbers.Zero
                  ) {
                    const ownerSubjectId = item.subjectId.trim();
                    seenSubjects.add(ownerSubjectId);
                    knowerChoices.push({
                      subjectId: ownerSubjectId,
                      label:
                        typeof item.subjectLabel === concealCfg.StringType &&
                        item.subjectLabel.trim().length > InspectorDrawer.#SettingsNumbers.Zero
                          ? item.subjectLabel
                          : ownerSubjectId,
                    });
                  }
                  for (const castMember of this.#sceneCast) {
                    if (
                      typeof castMember.scribeSubjectId !== concealCfg.StringType ||
                      castMember.scribeSubjectId.trim().length === InspectorDrawer.#SettingsNumbers.Zero
                    ) {
                      continue;
                    }
                    const memberSubjectId = castMember.scribeSubjectId.trim();
                    if (seenSubjects.has(memberSubjectId)) {
                      continue;
                    }
                    seenSubjects.add(memberSubjectId);
                    knowerChoices.push({
                      subjectId: memberSubjectId,
                      label:
                        typeof castMember.name === concealCfg.StringType &&
                        castMember.name.trim().length > InspectorDrawer.#SettingsNumbers.Zero
                          ? castMember.name
                          : memberSubjectId,
                    });
                  }

                  const concealGroup = this.#documentRef.createElement(concealCfg.DivTag);
                  concealGroup.className = concealCfg.FieldGroupClass;
                  const concealHeading = this.#documentRef.createElement(concealCfg.SpanTag);
                  concealHeading.className = concealCfg.FieldLabelClass;
                  concealHeading.textContent = concealCfg.HeadingLabel;
                  const knowerGrid = this.#documentRef.createElement(concealCfg.DivTag);
                  knowerGrid.className = concealCfg.CheckboxGridClass;
                  const selectedSet = new Set(this.#memoryData.concealSelectedSubjectIds);
                  for (const knowerChoice of knowerChoices) {
                    const knowerRow = this.#documentRef.createElement(concealCfg.LabelTag);
                    knowerRow.className = concealCfg.CheckboxRowClass;
                    const knowerCheck = this.#documentRef.createElement(concealCfg.InputTag);
                    knowerCheck.id = `${concealCfg.CheckboxIdPrefix}${item.id}-${knowerChoice.subjectId}`;
                    knowerCheck.type = concealCfg.CheckboxType;
                    knowerCheck.checked = selectedSet.has(knowerChoice.subjectId);
                    knowerCheck.disabled = this.#memoryData.concealSaving;
                    knowerCheck.addEventListener(concealCfg.ChangeEvent, () => {
                      if (knowerCheck.checked) {
                        if (!this.#memoryData.concealSelectedSubjectIds.includes(knowerChoice.subjectId)) {
                          this.#memoryData.concealSelectedSubjectIds = [
                            ...this.#memoryData.concealSelectedSubjectIds,
                            knowerChoice.subjectId,
                          ];
                        }
                      } else {
                        this.#memoryData.concealSelectedSubjectIds = this.#memoryData.concealSelectedSubjectIds.filter(
                          (existingId) => existingId !== knowerChoice.subjectId,
                        );
                      }
                    });
                    const knowerName = this.#documentRef.createElement(concealCfg.SpanTag);
                    knowerName.textContent = knowerChoice.label;
                    knowerRow.append(knowerCheck, knowerName);
                    knowerGrid.append(knowerRow);
                  }
                  concealGroup.append(concealHeading, knowerGrid);
                  concealForm.append(concealGroup);

                  if (this.#memoryData.concealError.length > InspectorDrawer.#SettingsNumbers.Zero) {
                    concealForm.append(
                      this.#buildAlert(this.#memoryData.concealError, InspectorDrawer.#SettingsText.DangerLevel, () => {
                        this.#memoryData.concealError = InspectorDrawer.#EmptyText;
                        this.#renderKeepingFocus();
                      }),
                    );
                  }

                  const formActions = this.#documentRef.createElement(concealCfg.DivTag);
                  formActions.className = concealCfg.ActionRowClass;
                  formActions.append(
                    this.#buildButton(concealCfg.CancelLabel, {
                      id: `${concealCfg.CancelIdPrefix}${item.id}`,
                      variant: concealCfg.SecondaryVariant,
                      compact: true,
                      disabled: this.#memoryData.concealSaving,
                      onClick: () => {
                        if (this.#memoryData.concealSaving) {
                          return;
                        }
                        this.#memoryData.concealingFactId = null;
                        this.#memoryData.concealSelectedSubjectIds = [];
                        this.#memoryData.concealError = InspectorDrawer.#EmptyText;
                        this.#renderMovingFocus(`${concealCfg.ButtonIdPrefix}${item.id}`);
                      },
                    }),
                    this.#buildButton(concealCfg.SaveLabel, {
                      id: `${concealCfg.SaveIdPrefix}${item.id}`,
                      variant: concealCfg.PrimaryVariant,
                      compact: true,
                      type: concealCfg.SubmitType,
                      busy: this.#memoryData.concealSaving,
                      busyLabel: concealCfg.SavingLabel,
                    }),
                  );
                  concealForm.append(formActions);

                  concealForm.addEventListener(concealCfg.SubmitEvent, async (submitEvent) => {
                    submitEvent.preventDefault();
                    if (this.#memoryData.concealSaving) {
                      return;
                    }
                    if (this.#memoryData.concealSelectedSubjectIds.length === InspectorDrawer.#SettingsNumbers.Zero) {
                      this.#memoryData.concealError = concealCfg.EmptyKnowersError;
                      this.#renderKeepingFocus();
                      return;
                    }
                    const campaignAtSubmit = this.#campaign?.id ?? null;
                    this.#memoryData.concealSaving = true;
                    this.#memoryData.concealError = InspectorDrawer.#EmptyText;
                    this.#renderKeepingFocus(`${concealCfg.SaveIdPrefix}${item.id}`);
                    try {
                      await this.#callbacks.onConcealBookFact({
                        factId: item.id,
                        knowerSubjectIds: [...this.#memoryData.concealSelectedSubjectIds],
                      });
                      if ((this.#campaign?.id ?? null) === campaignAtSubmit) {
                        this.#memoryData.concealingFactId = null;
                        this.#memoryData.concealSelectedSubjectIds = [];
                        this.#memoryData.concealSaving = false;
                        this.#memoryData.concealError = InspectorDrawer.#EmptyText;
                        this.#renderKeepingFocus();
                      }
                    } catch (concealSubmitError) {
                      if ((this.#campaign?.id ?? null) === campaignAtSubmit) {
                        this.#memoryData.concealSaving = false;
                        this.#memoryData.concealError = ErrorText.of(concealSubmitError);
                        this.#renderKeepingFocus();
                      }
                    }
                  });
                  card.append(concealForm);
                }
              }
            }
            itemList.append(card);
          }
          bookSection.append(itemList);
        }

        bookSection.append(
          this.#buildPager({
            shownCount: this.#memoryData.items.length,
            totalCount: this.#memoryData.total,
            nextCursor: this.#memoryData.nextCursor,
            loading: this.#memoryData.loadingMore,
            onLoadMore: async () => {
              await this.#loadMemory(InspectorDrawer.#MemoryBusyKey.LoadingMore, {
                section: this.#memoryData.section,
                query: this.#memoryData.query,
                after: this.#memoryData.nextCursor,
                append: true,
              });
            },
          }),
        );
        }

        if (this.#migrationState.modalOpen) {
          const backdrop = this.#documentRef.createElement(ws.Tag.Div);
          backdrop.id = ws.Ids.ModalBackdrop;
          backdrop.className = ws.Css.Backdrop;
          ModalLayer.bindBackdropDismiss(backdrop, {
            shouldDismiss: () => (
              !this.#migrationState.applying &&
              !(typeof this.#callbacks.isConfirmOpen === ws.FunctionType && this.#callbacks.isConfirmOpen())
            ),
            onDismiss: () => {
              this.#closeMigrationModal();
              this.render();
            },
          });

          const modalCard = this.#documentRef.createElement(ws.Tag.Div);
          modalCard.className = ws.Css.ModalCard;
          modalCard.setAttribute(ws.Attr.Role, ws.Attr.Dialog);
          modalCard.setAttribute(ws.Attr.AriaModal, ws.Attr.TrueStr);
          modalCard.setAttribute(ws.Attr.AriaLabelledBy, ws.Ids.ModalTitle);

          const modalHeader = this.#documentRef.createElement(ws.Tag.Div);
          modalHeader.className = ws.Css.ModalHeader;
          const modalTitle = this.#documentRef.createElement(ws.Tag.H2);
          modalTitle.id = ws.Ids.ModalTitle;
          modalTitle.className = ws.Css.ModalTitle;
          modalTitle.textContent = ws.Copy.ModalTitle;
          const closeBtn = this.#buildButton(ws.Copy.CloseBtn, {
            id: ws.Ids.CloseBtn,
            variant: ws.Variant.Ghost,
            compact: true,
            disabled: this.#migrationState.applying,
            onClick: () => {
              if (!this.#migrationState.applying) {
                this.#closeMigrationModal();
                this.render();
              }
            },
          });
          modalHeader.append(modalTitle, closeBtn);

          const modalBody = this.#documentRef.createElement(ws.Tag.Div);
          modalBody.className = ws.Css.ModalBody;

          const modalFooter = this.#documentRef.createElement(ws.Tag.Div);
          modalFooter.className = ws.Css.ModalFooter;
          const footerActions = this.#documentRef.createElement(ws.Tag.Div);
          footerActions.className = ws.Css.ModalFooterActions;

          if (this.#migrationState.phase === ws.Phase.Running) {
            const progress = this.#migrationState.progress;
            const progressPanel = this.#documentRef.createElement(ws.Tag.Div);
            progressPanel.className = ws.Css.ProgressPanel;
            progressPanel.setAttribute(ws.Attr.AriaLive, ws.Attr.AriaPolite);

            const statusLabel = this.#documentRef.createElement(ws.Tag.P);
            statusLabel.id = ws.Ids.ProgressLabel;
            statusLabel.className = ws.Css.ProgressLabel;
            statusLabel.textContent =
              typeof progress?.label === ws.StringType && progress.label.trim().length > ws.Zero
                ? progress.label
                : ws.Copy.PreparingLabel;

            const progressBar = this.#documentRef.createElement(ws.Tag.Progress);
            progressBar.id = ws.Ids.ProgressBar;
            progressBar.className = ws.Css.ProgressBar;
            progressPanel.append(statusLabel, progressBar);

            const totalFacts = Number(progress?.totalFacts ?? ws.Zero);
            if (Number.isFinite(totalFacts) && totalFacts > ws.Zero) {
              const rawProcessed = Number(progress?.processedFacts ?? ws.Zero);
              const clampedProcessed = Number.isFinite(rawProcessed)
                ? Math.max(ws.Zero, Math.min(rawProcessed, totalFacts))
                : ws.Zero;
              progressBar.setAttribute(ws.Attr.Max, String(totalFacts));
              progressBar.setAttribute(ws.Attr.Value, String(clampedProcessed));
              const countMeta = this.#documentRef.createElement(ws.Tag.Div);
              countMeta.id = ws.Ids.ProgressCount;
              countMeta.className = ws.Css.ProgressCount;
              countMeta.textContent = `${clampedProcessed}${ws.Copy.FactsProcessedSep}${totalFacts}${ws.Copy.FactsProcessedSuffix}`;
              progressPanel.append(countMeta);
            }

            modalBody.append(progressPanel);
            footerActions.append(
              this.#buildButton(ws.Copy.CancelBtn, {
                id: ws.Ids.CancelBtn,
                variant: ws.Variant.Secondary,
                onClick: () => {
                  this.#closeMigrationModal();
                  this.render();
                },
              }),
            );
          } else if (this.#migrationState.phase === ws.Phase.Error) {
            modalBody.append(
              AlertBanner.build({
                documentRef: this.#documentRef,
                message: this.#migrationState.previewError,
                className: ws.Css.AlertDanger,
                isAlertRole: true,
              }),
            );
            footerActions.append(
              this.#buildButton(ws.Copy.CloseBtn, {
                id: ws.Ids.CancelBtn,
                variant: ws.Variant.Secondary,
                onClick: () => {
                  this.#closeMigrationModal();
                  this.render();
                },
              }),
              this.#buildButton(ws.Copy.RetryBtn, {
                id: ws.Ids.RetryBtn,
                variant: ws.Variant.Primary,
                disabled: typeof this.#callbacks.onPreviewWorldStateMigration !== ws.FunctionType,
                onClick: async () => {
                  await this.#startMigrationPreview();
                },
              }),
            );
          } else if (this.#migrationState.preview !== null) {
            const preview = this.#migrationState.preview;
            for (const warningText of preview.warnings) {
              modalBody.append(
                AlertBanner.build({
                  documentRef: this.#documentRef,
                  message: warningText,
                  className: ws.Css.AlertWarning,
                }),
              );
            }

            if (preview.flaggedDuplicates.length > ws.Zero) {
              const dupBox = this.#documentRef.createElement(ws.Tag.Div);
              dupBox.className = ws.Css.DuplicateBox;
              const dupTitle = this.#documentRef.createElement(ws.Tag.H3);
              dupTitle.className = ws.Css.GroupHeading;
              dupTitle.textContent = ws.Copy.DuplicatesHeading;
              dupBox.append(dupTitle);
              for (const dupEntry of preview.flaggedDuplicates) {
                const dupLine = this.#documentRef.createElement(ws.Tag.P);
                dupLine.className = ws.Css.RowDetail;
                const supersededText = Array.isArray(dupEntry.supersededBy) && dupEntry.supersededBy.length > ws.Zero
                  ? `${ws.Copy.SupersededBy}${dupEntry.supersededBy.join(ws.Copy.CommaSpace)}`
                  : ws.Empty;
                const reasonText = typeof dupEntry.reason === ws.StringType && dupEntry.reason.length > ws.Zero
                  ? `${ws.Copy.DashSpace}${dupEntry.reason}`
                  : ws.Empty;
                dupLine.textContent = `${dupEntry.factId}${supersededText}${reasonText}`;
                dupBox.append(dupLine);
              }
              modalBody.append(dupBox);
            }

            if (Array.isArray(preview.keptInScribe) && preview.keptInScribe.length > ws.Zero) {
              const keptBox = this.#documentRef.createElement(ws.Tag.Div);
              keptBox.id = ws.Ids.KeptBox;
              keptBox.className = ws.Css.KeptBox;
              const keptTitle = this.#documentRef.createElement(ws.Tag.H3);
              keptTitle.className = ws.Css.GroupHeading;
              keptTitle.textContent = `${ws.Copy.KeptHeadingPrefix}${preview.keptInScribe.length}${ws.Copy.HeadingSuffix}`;
              keptBox.append(keptTitle);
              for (const keptEntry of preview.keptInScribe) {
                const keptRow = this.#documentRef.createElement(ws.Tag.Div);
                keptRow.className = ws.Css.KeptRow;
                const subjectPart =
                  typeof keptEntry?.subjectLabel === ws.StringType && keptEntry.subjectLabel.trim().length > ws.Zero
                    ? `${ws.Copy.RetireDash}${keptEntry.subjectLabel.trim()}`
                    : ws.Empty;
                const textPart =
                  typeof keptEntry?.text === ws.StringType && keptEntry.text.trim().length > ws.Zero
                    ? `${ws.Copy.ColonSpace}${keptEntry.text.trim()}`
                    : ws.Empty;
                const keptSummary = this.#documentRef.createElement(ws.Tag.P);
                keptSummary.className = ws.Css.RowDetail;
                keptSummary.textContent = `${keptEntry?.factId ?? ws.Empty}${subjectPart}${textPart}`;
                keptRow.append(keptSummary);
                if (typeof keptEntry?.reason === ws.StringType && keptEntry.reason.trim().length > ws.Zero) {
                  const keptReason = this.#documentRef.createElement(ws.Tag.P);
                  keptReason.className = ws.Css.KeptReason;
                  keptReason.textContent = `${ws.Copy.ReasonPrefix}${keptEntry.reason.trim()}`;
                  keptRow.append(keptReason);
                }
                keptBox.append(keptRow);
              }
              modalBody.append(keptBox);
            }

            const hasAnyProposal =
              preview.items.length > ws.Zero ||
              preview.relationships.length > ws.Zero ||
              preview.pacts.length > ws.Zero ||
              preview.retiredFactIds.length > ws.Zero;
            if (!hasAnyProposal) {
              const emptyMessage =
                Array.isArray(preview.keptInScribe) && preview.keptInScribe.length > ws.Zero
                  ? ws.Copy.KeptOnlyPreview
                  : ws.Copy.EmptyPreview;
              modalBody.append(
                AlertBanner.build({
                  documentRef: this.#documentRef,
                  message: emptyMessage,
                  className: ws.Css.AlertInfo,
                }),
              );
            }

            if (preview.items.length > ws.Zero) {
              const groupHeading = this.#documentRef.createElement(ws.Tag.H3);
              groupHeading.className = ws.Css.GroupHeading;
              groupHeading.textContent = `${ws.Copy.ItemsHeadingPrefix}${preview.items.length}${ws.Copy.HeadingSuffix}`;
              const listEl = this.#documentRef.createElement(ws.Tag.Div);
              listEl.className = ws.Css.Checklist;
              for (let itemIndex = ws.Zero; itemIndex < preview.items.length; itemIndex += ws.One) {
                const entry = preview.items[itemIndex];
                const row = this.#documentRef.createElement(ws.Tag.Label);
                row.className = ws.Css.CheckRow;
                const checkbox = this.#documentRef.createElement(ws.Tag.Input);
                checkbox.id = `${ws.Ids.ItemCheckPrefix}${itemIndex}`;
                checkbox.type = ws.Attr.CheckboxType;
                checkbox.checked = this.#migrationState.selectedItemIndices.has(itemIndex);
                checkbox.disabled = this.#migrationState.applying;
                checkbox.addEventListener(ws.Event.Change, () => {
                  if (checkbox.checked) {
                    this.#migrationState.selectedItemIndices.add(itemIndex);
                  } else {
                    this.#migrationState.selectedItemIndices.delete(itemIndex);
                  }
                });
                const contentSpan = this.#documentRef.createElement(ws.Tag.Span);
                contentSpan.className = ws.Css.ItemRowContent;
                const textSpan = this.#documentRef.createElement(ws.Tag.Span);
                const qtySuffix = typeof entry.quantityText === ws.StringType && entry.quantityText.length > ws.Zero
                  ? `${ws.Copy.DashSpace}${entry.quantityText}`
                  : ws.Empty;
                const hiddenSuffix = entry.visibility === ItemsSubTab.Visibility.Hidden ? ws.Copy.HiddenTag : ws.Empty;
                const pinnedSuffix = entry.pinned ? ws.Copy.PinnedTag : ws.Empty;
                textSpan.textContent = `${entry.name}${ws.Copy.ParenOpen}${entry.holderLabel ?? entry.holder ?? ws.Empty}${ws.Copy.ParenClose}${qtySuffix}${hiddenSuffix}${pinnedSuffix}`;
                contentSpan.append(textSpan);
                if (entry.holderKind === ws.HolderKind.Place || entry.holderKind === ws.HolderKind.Storage) {
                  const holderBadge = this.#documentRef.createElement(ws.Tag.Span);
                  holderBadge.className = ws.Css.HolderBadge;
                  holderBadge.textContent =
                    entry.holderKind === ws.HolderKind.Place ? ws.Copy.PlaceBadge : ws.Copy.StorageBadge;
                  contentSpan.append(holderBadge);
                }
                row.append(checkbox, contentSpan);
                listEl.append(row);
              }
              modalBody.append(groupHeading, listEl);
            }

            if (preview.relationships.length > ws.Zero) {
              const groupHeading = this.#documentRef.createElement(ws.Tag.H3);
              groupHeading.className = ws.Css.GroupHeading;
              groupHeading.textContent = `${ws.Copy.RelsHeadingPrefix}${preview.relationships.length}${ws.Copy.HeadingSuffix}`;
              const listEl = this.#documentRef.createElement(ws.Tag.Div);
              listEl.className = ws.Css.Checklist;
              for (let relIndex = ws.Zero; relIndex < preview.relationships.length; relIndex += ws.One) {
                const entry = preview.relationships[relIndex];
                const row = this.#documentRef.createElement(ws.Tag.Label);
                row.className = ws.Css.CheckRow;
                const checkbox = this.#documentRef.createElement(ws.Tag.Input);
                checkbox.id = `${ws.Ids.RelCheckPrefix}${relIndex}`;
                checkbox.type = ws.Attr.CheckboxType;
                checkbox.checked = this.#migrationState.selectedRelationshipIndices.has(relIndex);
                checkbox.disabled = this.#migrationState.applying;
                checkbox.addEventListener(ws.Event.Change, () => {
                  if (checkbox.checked) {
                    this.#migrationState.selectedRelationshipIndices.add(relIndex);
                  } else {
                    this.#migrationState.selectedRelationshipIndices.delete(relIndex);
                  }
                });
                const textSpan = this.#documentRef.createElement(ws.Tag.Span);
                textSpan.textContent = `${entry.fromLabel ?? entry.from ?? ws.Empty}${ws.Copy.RelArrow}${entry.toLabel ?? entry.to ?? ws.Empty}${ws.Copy.ColonSpace}${entry.bond}`;
                row.append(checkbox, textSpan);
                listEl.append(row);
              }
              modalBody.append(groupHeading, listEl);
            }

            if (preview.pacts.length > ws.Zero) {
              const groupHeading = this.#documentRef.createElement(ws.Tag.H3);
              groupHeading.className = ws.Css.GroupHeading;
              groupHeading.textContent = `${ws.Copy.PactsHeadingPrefix}${preview.pacts.length}${ws.Copy.HeadingSuffix}`;
              const listEl = this.#documentRef.createElement(ws.Tag.Div);
              listEl.className = ws.Css.Checklist;
              for (let pactIndex = ws.Zero; pactIndex < preview.pacts.length; pactIndex += ws.One) {
                const entry = preview.pacts[pactIndex];
                const row = this.#documentRef.createElement(ws.Tag.Label);
                row.className = ws.Css.CheckRow;
                const checkbox = this.#documentRef.createElement(ws.Tag.Input);
                checkbox.id = `${ws.Ids.PactCheckPrefix}${pactIndex}`;
                checkbox.type = ws.Attr.CheckboxType;
                checkbox.checked = this.#migrationState.selectedPactIndices.has(pactIndex);
                checkbox.disabled = this.#migrationState.applying;
                checkbox.addEventListener(ws.Event.Change, () => {
                  if (checkbox.checked) {
                    this.#migrationState.selectedPactIndices.add(pactIndex);
                  } else {
                    this.#migrationState.selectedPactIndices.delete(pactIndex);
                  }
                });
                const textSpan = this.#documentRef.createElement(ws.Tag.Span);
                textSpan.textContent = `${entry.fromLabel ?? entry.from ?? ws.Empty}${ws.Copy.PactArrow}${entry.toLabel ?? entry.to ?? ws.Empty}${ws.Copy.ColonSpace}${entry.summary}`;
                row.append(checkbox, textSpan);
                listEl.append(row);
              }
              modalBody.append(groupHeading, listEl);
            }

            if (preview.retiredFactIds.length > ws.Zero) {
              const retiredDetailsById = new Map();
              if (Array.isArray(preview.retiredFactDetails)) {
                for (const detail of preview.retiredFactDetails) {
                  if (
                    detail !== null &&
                    typeof detail === ws.ObjectType &&
                    typeof detail.factId === ws.StringType &&
                    detail.factId.length > ws.Zero
                  ) {
                    retiredDetailsById.set(detail.factId, detail);
                  }
                }
              }
              const groupHeading = this.#documentRef.createElement(ws.Tag.H3);
              groupHeading.className = ws.Css.GroupHeading;
              groupHeading.textContent = `${ws.Copy.RetiredHeadingPrefix}${preview.retiredFactIds.length}${ws.Copy.HeadingSuffix}`;
              const listEl = this.#documentRef.createElement(ws.Tag.Div);
              listEl.className = ws.Css.Checklist;
              for (const factId of preview.retiredFactIds) {
                const row = this.#documentRef.createElement(ws.Tag.Label);
                row.className = ws.Css.CheckRow;
                const checkbox = this.#documentRef.createElement(ws.Tag.Input);
                checkbox.id = `${ws.Ids.RetireCheckPrefix}${factId}`;
                checkbox.type = ws.Attr.CheckboxType;
                checkbox.checked = this.#migrationState.selectedRetiredFactIds.has(factId);
                checkbox.disabled = this.#migrationState.applying;
                checkbox.addEventListener(ws.Event.Change, () => {
                  if (checkbox.checked) {
                    this.#migrationState.selectedRetiredFactIds.add(factId);
                  } else {
                    this.#migrationState.selectedRetiredFactIds.delete(factId);
                  }
                });
                const textSpan = this.#documentRef.createElement(ws.Tag.Span);
                const detail = retiredDetailsById.get(factId) ?? null;
                if (detail !== null) {
                  textSpan.className = ws.Css.RetireSnippet;
                  const subjectPart =
                    typeof detail.subjectLabel === ws.StringType && detail.subjectLabel.trim().length > ws.Zero
                      ? `${ws.Copy.RetireDash}${detail.subjectLabel.trim()}`
                      : ws.Empty;
                  const textPart =
                    typeof detail.text === ws.StringType && detail.text.trim().length > ws.Zero
                      ? `${ws.Copy.ColonSpace}${detail.text.trim()}`
                      : ws.Empty;
                  textSpan.textContent = `${factId}${subjectPart}${textPart}`;
                } else {
                  textSpan.textContent = factId;
                }
                row.append(checkbox, textSpan);
                listEl.append(row);
              }
              modalBody.append(groupHeading, listEl);
            }

            if (this.#migrationState.applyError.length > ws.Zero) {
              modalBody.append(
                AlertBanner.build({
                  documentRef: this.#documentRef,
                  message: this.#migrationState.applyError,
                  className: ws.Css.AlertDanger,
                  isAlertRole: true,
                  onDismiss: () => {
                    this.#migrationState.applyError = ws.Empty;
                    this.render();
                  },
                }),
              );
            }

            footerActions.append(
              this.#buildButton(ws.Copy.CancelBtn, {
                id: ws.Ids.CancelBtn,
                variant: ws.Variant.Secondary,
                disabled: this.#migrationState.applying,
                onClick: () => {
                  if (!this.#migrationState.applying) {
                    this.#closeMigrationModal();
                    this.render();
                  }
                },
              }),
              this.#buildButton(ws.Copy.ApplyBtn, {
                id: ws.Ids.ApplyBtn,
                variant: ws.Variant.Primary,
                busy: this.#migrationState.applying,
                busyLabel: ws.Copy.ApplyingBtn,
                disabled: typeof this.#callbacks.onApplyWorldStateMigration !== ws.FunctionType,
                onClick: async () => {
                  if (
                    this.#migrationState.applying ||
                    typeof this.#callbacks.onApplyWorldStateMigration !== ws.FunctionType
                  ) {
                    return;
                  }
                  const switchSeq = this.#castRequestSeq;
                  const payload = {
                    items: preview.items.filter((entry, idx) => this.#migrationState.selectedItemIndices.has(idx)),
                    relationships: preview.relationships.filter((entry, idx) =>
                      this.#migrationState.selectedRelationshipIndices.has(idx),
                    ),
                    pacts: preview.pacts.filter((entry, idx) => this.#migrationState.selectedPactIndices.has(idx)),
                    retiredFactIds: preview.retiredFactIds.filter((factId) =>
                      this.#migrationState.selectedRetiredFactIds.has(factId),
                    ),
                  };
                  this.#migrationState.applying = true;
                  this.#migrationState.applyError = ws.Empty;
                  this.render();
                  try {
                    await this.#callbacks.onApplyWorldStateMigration(payload);
                    if (switchSeq === this.#castRequestSeq) {
                      this.#closeMigrationModal();
                      this.render();
                    }
                  } catch (applyError) {
                    if (switchSeq === this.#castRequestSeq) {
                      this.#migrationState.applying = false;
                      this.#migrationState.applyError = ErrorText.of(applyError);
                      this.render();
                    }
                  }
                },
              }),
            );
          }

          modalFooter.append(footerActions);
          modalCard.append(modalHeader, modalBody, modalFooter);
          backdrop.append(modalCard);

          if (this.#modalRoot !== null) {
            this.#migrationBackdropElement = ModalLayer.mount(
              this.#modalRoot,
              this.#migrationBackdropElement,
              backdrop,
            );
          } else {
            bookSection.append(backdrop);
          }
        } else {
          this.#relationsSubTab.renderRestructureModal();
        }

        body.append(bookSection);
        break;
      }

      case InspectorDrawer.#BrainTabId: {
        if (this.#campaign === null) {
          body.append(this.#buildAlert(InspectorDrawer.#BrainNoCampaignMessage, 'info'));
          break;
        }
        body.append(this.#brainTab.build());
        break;
      }

      case 'findings': {
        if (this.#campaign === null) {
          body.append(this.#buildAlert('Select or create a campaign to review findings and rulings.', 'info'));
          break;
        }

        const openSection = this.#documentRef.createElement('section');
        openSection.className = 'inspector-section';
        const openHeader = this.#documentRef.createElement(InspectorDrawer.#Findings.DivTag);
        openHeader.className = InspectorDrawer.#Findings.HeaderRowClass;
        const openTitle = this.#documentRef.createElement('h3');
        openTitle.className = 'section-title';
        openTitle.textContent = `Open Findings (${this.#findingsData.total})`;
        openHeader.append(openTitle);
        const isJumping = this.#jumpingFindingId !== null;
        if (
          this.#findingsData.total > InspectorDrawer.#Findings.Zero &&
          typeof this.#callbacks.onDismissAllFindings === InspectorDrawer.#Findings.FunctionType
        ) {
          openHeader.append(
            this.#buildButton(InspectorDrawer.#Findings.DismissAllLabel, {
              id: InspectorDrawer.#Findings.DismissAllButtonId,
              variant: InspectorDrawer.#Findings.GhostVariant,
              compact: true,
              disabled: this.#findingsData.resolvingId !== null || isJumping,
              onClick: () => {
                if (
                  this.#findingsData.resolvingId !== null ||
                  this.#jumpingFindingId !== null ||
                  this.#findingsData.total <= InspectorDrawer.#Findings.Zero
                ) {
                  return;
                }
                this.#callbacks.onDismissAllFindings(this.#findingsData.total);
              },
            }),
          );
        }
        openSection.append(openHeader);

        if (this.#findingsData.error.length > InspectorDrawer.#SettingsNumbers.Zero) {
          openSection.append(
            this.#buildAlert(this.#findingsData.error, InspectorDrawer.#SettingsText.DangerLevel, () => {
              this.#findingsData.error = InspectorDrawer.#EmptyText;
              this.#renderKeepingFocus();
            }),
          );
        }

        if (this.#findingsData.items.length === 0) {
          openSection.append(this.#buildAlert('No open Pedant findings.', 'info'));
        } else {
          const findingsCopy = InspectorDrawer.#Findings;
          const findingsList = this.#documentRef.createElement(findingsCopy.DivTag);
          findingsList.className = findingsCopy.CardListClass;
          for (const finding of this.#findingsData.items) {
            const card = this.#documentRef.createElement(findingsCopy.DivTag);
            card.className = findingsCopy.CardClass;

            const subjectName = this.#trimFindingText(finding.subjectName);
            const category = this.#trimFindingText(finding.category);
            const bookText = this.#trimFindingText(finding.bookText);
            const quote = this.#trimFindingText(finding.quote);
            const summary = this.#trimFindingText(finding.summary);
            const turnSeq = Number.isInteger(finding.turnSeq) && finding.turnSeq > findingsCopy.Zero
              ? finding.turnSeq
              : null;
            const turnId = this.#trimFindingText(finding.turnId);
            const turnBeatId = this.#trimFindingText(finding.turnBeatId) || null;
            const turnSpeaker = this.#trimFindingText(finding.turnSpeaker);
            const turnExcerpt = this.#trimFindingText(finding.turnExcerpt);

            const headRow = this.#documentRef.createElement(findingsCopy.DivTag);
            headRow.className = findingsCopy.HeaderRowClass;
            const kindLabel = finding.kind === findingsCopy.KindSecretLeak
              ? findingsCopy.SecretLeakBadgeLabel
              : finding.kind === findingsCopy.KindNameMismatch
                ? findingsCopy.NameMismatchBadgeLabel
                : findingsCopy.ContradictionBadgeLabel;
            headRow.append(this.#buildBadge(kindLabel, findingsCopy.WarningBadgeClass));
            if (finding.kind !== findingsCopy.KindNameMismatch && category.length > findingsCopy.Zero) {
              const categoryEl = this.#documentRef.createElement(findingsCopy.SpanTag);
              categoryEl.className = findingsCopy.ItemMetaClass;
              categoryEl.textContent = category;
              headRow.append(categoryEl);
            }
            if (turnSeq !== null && turnId.length > findingsCopy.Zero) {
              if (typeof this.#callbacks.onJumpToTurn === findingsCopy.FunctionType) {
                const jumpBtn = this.#buildButton(`${findingsCopy.TurnPrefix}${turnSeq}`, {
                  variant: findingsCopy.GhostVariant,
                  compact: true,
                  busy: this.#jumpingFindingId === finding.id,
                  busyLabel: findingsCopy.JumpingLabel,
                  disabled: isJumping || this.#findingsData.resolvingId !== null,
                  onClick: async () => {
                    if (this.#jumpingFindingId !== null || this.#findingsData.resolvingId !== null) {
                      return;
                    }
                    const switchSeq = this.#castRequestSeq;
                    this.#jumpingFindingId = finding.id;
                    this.#findingsData.error = InspectorDrawer.#EmptyText;
                    this.render();
                    try {
                      await this.#callbacks.onJumpToTurn({
                        turnId,
                        turnSeq,
                        beatId: turnBeatId,
                      });
                    } catch (jumpError) {
                      if (this.#castRequestSeq === switchSeq) {
                        this.#findingsData.error = ErrorText.of(jumpError);
                      }
                    } finally {
                      if (this.#castRequestSeq === switchSeq) {
                        if (this.#jumpingFindingId === finding.id) {
                          this.#jumpingFindingId = null;
                        }
                        this.render();
                      }
                    }
                  },
                });
                jumpBtn.classList.add(findingsCopy.TurnJumpButtonClass);
                jumpBtn.setAttribute(findingsCopy.AriaLabelAttr, `${findingsCopy.JumpToTurnAriaPrefix}${turnSeq}`);
                headRow.append(jumpBtn);
              } else {
                const turnMetaEl = this.#documentRef.createElement(findingsCopy.SpanTag);
                turnMetaEl.className = findingsCopy.ItemMetaClass;
                turnMetaEl.textContent = `${findingsCopy.TurnPrefix}${turnSeq}`;
                headRow.append(turnMetaEl);
              }
            }
            card.append(headRow);

            const isResolving = this.#findingsData.resolvingId === finding.id;
            const actionRow = this.#documentRef.createElement(findingsCopy.DivTag);
            actionRow.className = findingsCopy.ActionRowClass;

            switch (finding.kind) {
              case findingsCopy.KindSecretLeak: {
                this.#appendFindingTitle(card, summary.length > findingsCopy.Zero ? summary : subjectName);
                this.#appendFindingDetails(card, bookText, quote, turnExcerpt, turnSpeaker);

                const speakerId = this.#trimFindingText(finding.speakerCharacterId);
                const factId = this.#trimFindingText(finding.factId);
                const speaker = speakerId.length === findingsCopy.Zero
                  ? null
                  : this.#sceneCast.find((character) => character.id === speakerId) ??
                    this.#castData.items.find((character) => character.id === speakerId) ??
                    null;
                const speakerName = this.#trimFindingText(speaker?.name);
                const toldLabel = speakerName.length > findingsCopy.Zero
                  ? `${speakerName}${findingsCopy.ToldLabelSuffix}`
                  : findingsCopy.FallbackToldLabel;

                const toldHelp = this.#documentRef.createElement(findingsCopy.DivTag);
                toldHelp.className = findingsCopy.ItemMetaClass;
                toldHelp.textContent = findingsCopy.ToldHelperNote;
                card.append(toldHelp);

                const canTell = factId.length > findingsCopy.Zero && speakerId.length > findingsCopy.Zero;
                actionRow.append(
                  this.#buildButton(findingsCopy.DismissLabel, {
                    variant: findingsCopy.GhostVariant,
                    compact: true,
                    busy: isResolving,
                    busyLabel: findingsCopy.WorkingLabel,
                    disabled: isJumping,
                    onClick: () => this.#resolveFindingCard(finding.id, { action: findingsCopy.ActionDismissed }),
                  }),
                  this.#buildButton(toldLabel, {
                    variant: findingsCopy.PrimaryVariant,
                    compact: true,
                    busy: isResolving,
                    busyLabel: findingsCopy.WorkingLabel,
                    disabled: !canTell || isJumping,
                    onClick: async () => {
                      if (!canTell) {
                        return;
                      }
                      await this.#resolveFindingCard(finding.id, { action: findingsCopy.ActionTold });
                    },
                  }),
                );
                break;
              }
              case findingsCopy.KindNameMismatch: {
                const titleText = quote.length > findingsCopy.Zero && subjectName.length > findingsCopy.Zero
                  ? `${findingsCopy.MisspellingQuoteOpen}${quote}${findingsCopy.MisspellingArrow}${subjectName}${findingsCopy.MisspellingQuestion}`
                  : summary;
                this.#appendFindingTitle(card, titleText);
                if (turnExcerpt.length > findingsCopy.Zero) {
                  const excerptEl = this.#documentRef.createElement(findingsCopy.DivTag);
                  excerptEl.className = findingsCopy.ExcerptClass;
                  excerptEl.textContent = turnSpeaker.length > findingsCopy.Zero
                    ? `${turnSpeaker}${findingsCopy.SpeakerExcerptSuffix}${turnExcerpt}${findingsCopy.QuoteClose}`
                    : `${findingsCopy.MisspellingQuoteOpen}${turnExcerpt}${findingsCopy.QuoteClose}`;
                  card.append(excerptEl);
                }

                const initialValue = this.#getFindingReplacementValue(finding);
                const addAliasBtn = this.#buildButton(findingsCopy.AddAliasButtonLabel, {
                  variant: findingsCopy.PrimaryVariant,
                  compact: true,
                  busy: isResolving,
                  busyLabel: findingsCopy.WorkingLabel,
                  disabled: isResolving || isJumping || initialValue.trim().length === findingsCopy.Zero,
                  onClick: async () => {
                    const trimmed = this.#getFindingReplacementValue(finding).trim();
                    if (trimmed.length === findingsCopy.Zero) {
                      return;
                    }
                    await this.#resolveFindingCard(
                      finding.id,
                      { action: findingsCopy.ActionRuled, replacementText: trimmed },
                      { clearReplacement: true },
                    );
                  },
                });
                const replacementInput = this.#buildFindingReplacementInput(
                  finding,
                  findingsCopy.AliasPlaceholder,
                  isResolving,
                  () => {
                    addAliasBtn.disabled = isResolving || isJumping || replacementInput.value.trim().length === findingsCopy.Zero;
                  },
                );
                card.append(this.#buildField(findingsCopy.AliasInputLabel, replacementInput));

                const aliasHelp = this.#documentRef.createElement(findingsCopy.DivTag);
                aliasHelp.className = findingsCopy.ItemMetaClass;
                aliasHelp.textContent = findingsCopy.AliasHelperNote;
                card.append(aliasHelp);

                actionRow.append(
                  this.#buildButton(findingsCopy.DismissLabel, {
                    variant: findingsCopy.GhostVariant,
                    compact: true,
                    busy: isResolving,
                    busyLabel: findingsCopy.WorkingLabel,
                    disabled: isJumping,
                    onClick: () => this.#resolveFindingCard(
                      finding.id,
                      { action: findingsCopy.ActionDismissed },
                      { clearReplacement: true },
                    ),
                  }),
                  addAliasBtn,
                );
                break;
              }
              case findingsCopy.KindContradiction:
              default: {
                this.#appendFindingTitle(card, subjectName.length > findingsCopy.Zero ? subjectName : summary);
                this.#appendFindingDetails(card, bookText, quote, turnExcerpt, turnSpeaker);

                const replacementInput = this.#buildFindingReplacementInput(
                  finding,
                  findingsCopy.OverridePlaceholder,
                  isResolving,
                );
                card.append(this.#buildField(findingsCopy.OverrideInputLabel, replacementInput));

                const overrideHelp = this.#documentRef.createElement(findingsCopy.DivTag);
                overrideHelp.className = findingsCopy.ItemMetaClass;
                overrideHelp.textContent = findingsCopy.OverrideHelperNote;
                card.append(overrideHelp);

                actionRow.append(
                  this.#buildButton(findingsCopy.KeepBookLabel, {
                    variant: findingsCopy.GhostVariant,
                    compact: true,
                    busy: isResolving,
                    busyLabel: findingsCopy.WorkingLabel,
                    disabled: isJumping,
                    onClick: () => this.#resolveFindingCard(
                      finding.id,
                      { action: findingsCopy.ActionDismissed },
                      { clearReplacement: true },
                    ),
                  }),
                  this.#buildButton(findingsCopy.OverrideButtonLabel, {
                    variant: findingsCopy.PrimaryVariant,
                    compact: true,
                    busy: isResolving,
                    busyLabel: findingsCopy.WorkingLabel,
                    disabled: isJumping,
                    onClick: async () => {
                      const trimmed = this.#getFindingReplacementValue(finding).trim();
                      await this.#resolveFindingCard(
                        finding.id,
                        {
                          action: findingsCopy.ActionRuled,
                          replacementText: trimmed.length > findingsCopy.Zero ? trimmed : null,
                        },
                        { clearReplacement: true },
                      );
                    },
                  }),
                );
                break;
              }
            }
            card.append(actionRow);
            findingsList.append(card);
          }
          openSection.append(findingsList);
        }

        openSection.append(
          this.#buildPager({
            shownCount: this.#findingsData.items.length,
            totalCount: this.#findingsData.total,
            nextCursor: this.#findingsData.nextCursor,
            loading: this.#findingsData.loadingMore,
            onLoadMore: async () => {
              const switchSeq = this.#castRequestSeq;
              this.#findingsData.loadingMore = true;
              this.render();
              try {
                await this.#callbacks.onLoadMoreFindings(this.#findingsData.nextCursor);
              } catch (loadError) {
                if (switchSeq === this.#castRequestSeq) {
                  this.#findingsData.loadingMore = false;
                  this.#findingsData.error = ErrorText.of(loadError);
                  this.render();
                }
              }
            },
          }),
        );
        body.append(openSection);

        const rulingsSection = this.#documentRef.createElement('section');
        rulingsSection.className = 'inspector-section';
        const rulingsTitle = this.#documentRef.createElement('h3');
        rulingsTitle.className = 'section-title';
        rulingsTitle.textContent = `Active Rulings (${this.#findingsData.rulingsTotal})`;
        rulingsSection.append(rulingsTitle);

        if (this.#findingsData.rulingsItems.length === 0) {
          rulingsSection.append(this.#buildAlert('No active operator rulings yet.', 'info'));
        } else {
          const rulingsList = this.#documentRef.createElement('div');
          rulingsList.className = 'card-list';
          for (const ruling of this.#findingsData.rulingsItems) {
            const card = this.#documentRef.createElement('div');
            card.className = 'item-card';
            const scopeCfg = InspectorDrawer.#FactScope;
            const headerRow = this.#documentRef.createElement(scopeCfg.DivTag);
            headerRow.className = scopeCfg.HeaderRowClass;
            const titleEl = this.#documentRef.createElement('div');
            titleEl.className = 'item-title';
            const targetPart = ruling.targetLabel ? ` -> ${ruling.targetLabel}` : '';
            titleEl.textContent = `${ruling.subjectLabel} · ${ruling.category}${targetPart}`;
            headerRow.append(titleEl);
            this.#appendScopeBadge(headerRow, ruling);
            const copyEl = this.#documentRef.createElement('p');
            copyEl.className = 'item-copy';
            copyEl.textContent = ruling.text;
            card.append(headerRow, copyEl, this.#buildKnownByRow(ruling.knownByLabels));
            rulingsList.append(card);
          }
          rulingsSection.append(rulingsList);
        }

        rulingsSection.append(
          this.#buildPager({
            shownCount: this.#findingsData.rulingsItems.length,
            totalCount: this.#findingsData.rulingsTotal,
            nextCursor: this.#findingsData.rulingsNextCursor,
            loading: this.#findingsData.rulingsLoadingMore,
            onLoadMore: async () => {
              const switchSeq = this.#castRequestSeq;
              this.#findingsData.rulingsLoadingMore = true;
              this.render();
              try {
                await this.#callbacks.onLoadMoreRulings(this.#findingsData.rulingsNextCursor);
              } catch (loadError) {
                if (switchSeq === this.#castRequestSeq) {
                  this.#findingsData.rulingsLoadingMore = false;
                  this.#findingsData.error = ErrorText.of(loadError);
                  this.render();
                }
              }
            },
          }),
        );
        body.append(rulingsSection);
        break;
      }

      case InspectorDrawer.#SettingsTabId: {
        const appearanceCard = this.#documentRef.createElement(InspectorDrawer.#AppearanceUi.SectionTag);
        appearanceCard.className = InspectorDrawer.#AppearanceUi.CardClass;

        const appearanceHeader = this.#documentRef.createElement(InspectorDrawer.#SettingsText.DivTag);
        appearanceHeader.className = InspectorDrawer.#AppearanceUi.HeaderClass;

        const appearanceTitle = this.#documentRef.createElement(InspectorDrawer.#SettingsText.HeadingTag);
        appearanceTitle.className = InspectorDrawer.#SettingsText.TitleClass;
        appearanceTitle.textContent = InspectorDrawer.#AppearanceUi.Title;

        const appearanceScope = this.#documentRef.createElement(InspectorDrawer.#AppearanceUi.SpanTag);
        appearanceScope.className = InspectorDrawer.#SettingsText.CatalogStatusClass;
        appearanceScope.textContent = InspectorDrawer.#AppearanceUi.LocalBadge;

        appearanceHeader.append(appearanceTitle, appearanceScope);
        appearanceCard.append(appearanceHeader);

        appearanceCard.append(
          this.#buildAppearanceChoiceGroup({
            groupLabel: InspectorDrawer.#AppearanceUi.ThemeLabel,
            options: [
              {
                id: InspectorDrawer.#AppearanceUi.ThemeDarkId,
                value: AppearancePrefs.Theme.Dark,
                label: InspectorDrawer.#AppearanceUi.ThemeDarkLabel,
              },
              {
                id: InspectorDrawer.#AppearanceUi.ThemeLightId,
                value: AppearancePrefs.Theme.Light,
                label: InspectorDrawer.#AppearanceUi.ThemeLightLabel,
              },
            ],
            activeValue: this.#appearancePrefs.theme,
            onSelect: (nextTheme, buttonId) => {
              this.#appearancePrefs = AppearancePrefs.normalize({
                ...this.#appearancePrefs,
                theme: nextTheme,
              });
              this.#renderKeepingFocus(buttonId);
              this.#onChangeAppearance?.(this.#appearancePrefs);
            },
          }),
          this.#buildAppearanceChoiceGroup({
            groupLabel: InspectorDrawer.#AppearanceUi.ProseFontLabel,
            options: [
              {
                id: InspectorDrawer.#AppearanceUi.FontSansId,
                value: AppearancePrefs.ProseFont.Sans,
                label: InspectorDrawer.#AppearanceUi.FontSansLabel,
              },
              {
                id: InspectorDrawer.#AppearanceUi.FontSerifId,
                value: AppearancePrefs.ProseFont.Serif,
                label: InspectorDrawer.#AppearanceUi.FontSerifLabel,
              },
            ],
            activeValue: this.#appearancePrefs.proseFont,
            onSelect: (nextFont, buttonId) => {
              this.#appearancePrefs = AppearancePrefs.normalize({
                ...this.#appearancePrefs,
                proseFont: nextFont,
              });
              this.#renderKeepingFocus(buttonId);
              this.#onChangeAppearance?.(this.#appearancePrefs);
            },
          }),
        );

        const sizeGroup = this.#documentRef.createElement(InspectorDrawer.#SettingsText.DivTag);
        sizeGroup.className = InspectorDrawer.#AppearanceUi.FieldGroupClass;

        const sizeRow = this.#documentRef.createElement(InspectorDrawer.#SettingsText.DivTag);
        sizeRow.className = InspectorDrawer.#AppearanceUi.SizeRowClass;

        const sizeLabel = this.#documentRef.createElement(InspectorDrawer.#AppearanceUi.LabelTag);
        sizeLabel.className = InspectorDrawer.#AppearanceUi.FieldLabelClass;
        sizeLabel.setAttribute(InspectorDrawer.#AppearanceUi.ForAttr, InspectorDrawer.#AppearanceUi.SliderId);
        sizeLabel.textContent = InspectorDrawer.#AppearanceUi.ProseSizeLabel;

        const sizeValue = this.#documentRef.createElement(InspectorDrawer.#AppearanceUi.SpanTag);
        sizeValue.id = InspectorDrawer.#AppearanceUi.SizeValueId;
        sizeValue.className = InspectorDrawer.#AppearanceUi.SizeValueClass;
        sizeValue.textContent = `${this.#appearancePrefs.proseSize}${InspectorDrawer.#AppearanceUi.PixelSuffix}`;

        sizeRow.append(sizeLabel, sizeValue);

        const sizeSlider = this.#documentRef.createElement(InspectorDrawer.#SettingsText.InputTag);
        sizeSlider.id = InspectorDrawer.#AppearanceUi.SliderId;
        sizeSlider.type = InspectorDrawer.#AppearanceUi.SliderType;
        sizeSlider.className = InspectorDrawer.#AppearanceUi.SliderClass;
        sizeSlider.min = String(AppearancePrefs.ProseSize.Min);
        sizeSlider.max = String(AppearancePrefs.ProseSize.Max);
        sizeSlider.step = String(AppearancePrefs.ProseSize.Step);
        sizeSlider.value = String(this.#appearancePrefs.proseSize);
        sizeSlider.addEventListener(InspectorDrawer.#SettingsText.InputEvent, () => {
          const nextPrefs = AppearancePrefs.normalize({
            ...this.#appearancePrefs,
            proseSize: sizeSlider.value,
          });
          this.#appearancePrefs = nextPrefs;
          sizeValue.textContent = `${nextPrefs.proseSize}${InspectorDrawer.#AppearanceUi.PixelSuffix}`;
          this.#onChangeAppearance?.(nextPrefs);
        });

        sizeGroup.append(sizeRow, sizeSlider);
        appearanceCard.append(sizeGroup);

        const appearanceFooter = this.#documentRef.createElement(InspectorDrawer.#SettingsText.DivTag);
        appearanceFooter.className = InspectorDrawer.#SettingsText.FooterClass;
        appearanceFooter.append(
          this.#buildButton(InspectorDrawer.#AppearanceUi.ResetLabel, {
            id: InspectorDrawer.#AppearanceUi.ResetBtnId,
            variant: InspectorDrawer.#SettingsText.SecondaryVariant,
            compact: true,
            onClick: () => {
              this.#appearancePrefs = AppearancePrefs.defaults();
              this.#renderKeepingFocus(InspectorDrawer.#AppearanceUi.ResetBtnId);
              this.#onChangeAppearance?.(this.#appearancePrefs);
            },
          }),
        );
        appearanceCard.append(appearanceFooter);
        body.append(appearanceCard);

        const busy = this.#settingsData.saving || this.#settingsData.clearingKey;
        const catalog = this.#settingsData.modelCatalog;
        const hasCampaign = this.#campaign !== null;
        const editingGlobalDefaults = hasCampaign && this.#settingsData.editingGlobalDefaults;

        if (
          hasCampaign &&
          !editingGlobalDefaults &&
          typeof this.#callbacks.onSaveCampaignProseDials === InspectorDrawer.#WorldStateUi.FunctionType
        ) {
          const dialsUi = InspectorDrawer.#ProseDialsUi;
          const dialsDraft = this.#settingsData.proseDialsDraft;
          const dialsBusy = this.#settingsData.proseDialsSaving || this.#externalBusy;

          const dialsCard = this.#documentRef.createElement(dialsUi.SectionTag);
          dialsCard.id = dialsUi.CardId;
          dialsCard.className = dialsUi.CardClass;

          const dialsHeader = this.#documentRef.createElement(InspectorDrawer.#SettingsText.DivTag);
          dialsHeader.className = dialsUi.HeaderClass;
          const dialsHeading = this.#documentRef.createElement(InspectorDrawer.#SettingsText.HeadingTag);
          dialsHeading.className = InspectorDrawer.#SettingsText.TitleClass;
          dialsHeading.textContent = dialsUi.Heading;

          const dialsBadge = this.#documentRef.createElement(dialsUi.SpanTag);
          dialsBadge.id = dialsUi.BadgeId;
          /**
           * @returns {void}
           */
          const syncLiveDialsBadge = () => {
            const activeCount = ProseDialOptions.countActiveDials(dialsDraft, ProseDialOptions.LiveDialKeys);
            dialsBadge.className = activeCount > InspectorDrawer.#SettingsNumbers.Zero
              ? dialsUi.BadgeActiveClass
              : dialsUi.BadgeClass;
            dialsBadge.textContent = ProseDialOptions.formatActiveBadge(activeCount);
          };
          syncLiveDialsBadge();
          dialsHeader.append(dialsHeading, dialsBadge);
          dialsCard.append(dialsHeader);

          /**
           * @returns {Promise<void>}
           */
          const submitLiveProseDials = async () => {
            if (this.#settingsData.proseDialsSaving || this.#externalBusy || this.#campaign === null) {
              return;
            }
            const validationError = ProseDialOptions.validateProseDials({
              ...ProseDialOptions.defaultDialValues(),
              proseDensity: dialsDraft.proseDensity,
              showTell: dialsDraft.showTell,
              povTightness: dialsDraft.povTightness,
              sessionFocus: dialsDraft.sessionFocus,
            });
            if (validationError !== null) {
              const liveFieldIds = {
                [ProseDialOptions.DialField.ProseDensity]: dialsUi.DensityId,
                [ProseDialOptions.DialField.ShowTell]: dialsUi.ShowTellId,
                [ProseDialOptions.DialField.PovTightness]: dialsUi.PovTightnessId,
                [ProseDialOptions.DialField.SessionFocus]: dialsUi.SessionFocusId,
              };
              const targetId = liveFieldIds[validationError.field] ?? dialsUi.SessionFocusId;
              this.#settingsData.proseDialsError = validationError.message;
              this.#settingsData.proseDialsSuccess = InspectorDrawer.#EmptyText;
              this.#renderMovingFocus(targetId);
              const invalidEl = this.#drawerElement.querySelector(`${dialsUi.HashPrefix}${targetId}`);
              if (invalidEl !== null) {
                invalidEl.setAttribute(dialsUi.AriaInvalidAttr, dialsUi.TrueAttr);
              }
              return;
            }
            const targetCampaignId = this.#campaign.id;
            this.#settingsData.proseDialsSaving = true;
            this.#settingsData.proseDialsError = InspectorDrawer.#EmptyText;
            this.#settingsData.proseDialsSuccess = InspectorDrawer.#EmptyText;
            this.#renderKeepingFocus(dialsUi.SaveBtnId);
            try {
              await this.#callbacks.onSaveCampaignProseDials(targetCampaignId, {
                proseDensity: dialsDraft.proseDensity,
                showTell: dialsDraft.showTell,
                povTightness: dialsDraft.povTightness,
                sessionFocus: dialsDraft.sessionFocus,
              });
              if (this.#campaign?.id === targetCampaignId) {
                this.#settingsData.proseDialsDirty = false;
                this.#settingsData.proseDialsSuccess = dialsUi.SavedSuccess;
              }
            } catch (saveDialsError) {
              if (this.#campaign?.id === targetCampaignId) {
                this.#settingsData.proseDialsError = ErrorText.of(saveDialsError);
              }
            } finally {
              if (this.#campaign?.id === targetCampaignId) {
                this.#settingsData.proseDialsSaving = false;
                this.#renderKeepingFocus(dialsUi.SaveBtnId);
              }
            }
          };

          const dialsGrid = this.#documentRef.createElement(InspectorDrawer.#SettingsText.DivTag);
          dialsGrid.className = dialsUi.GridClass;

          const liveSelectSpecs = [
            {
              id: dialsUi.DensityId,
              label: dialsUi.DensityLabel,
              key: ProseDialOptions.DialField.ProseDensity,
              options: ProseDialOptions.DensityOptions,
            },
            {
              id: dialsUi.ShowTellId,
              label: dialsUi.ShowTellLabel,
              key: ProseDialOptions.DialField.ShowTell,
              options: ProseDialOptions.ShowTellOptions,
            },
            {
              id: dialsUi.PovTightnessId,
              label: dialsUi.PovTightnessLabel,
              key: ProseDialOptions.DialField.PovTightness,
              options: ProseDialOptions.PovTightnessOptions,
            },
          ];
          for (const spec of liveSelectSpecs) {
            const selectEl = this.#documentRef.createElement(InspectorDrawer.#SettingsText.SelectTag);
            selectEl.id = spec.id;
            selectEl.className = InspectorDrawer.#SettingsText.ControlClass;
            selectEl.disabled = dialsBusy;
            for (const optionEntry of spec.options) {
              const optionEl = this.#documentRef.createElement(dialsUi.OptionTag);
              optionEl.value = optionEntry.value;
              optionEl.textContent = optionEntry.label;
              selectEl.append(optionEl);
            }
            selectEl.value = dialsDraft[spec.key];
            selectEl.addEventListener(InspectorDrawer.#SettingsText.ChangeEvent, () => {
              dialsDraft[spec.key] = selectEl.value;
              this.#settingsData.proseDialsDirty = true;
              this.#settingsData.proseDialsSuccess = InspectorDrawer.#EmptyText;
              syncLiveDialsBadge();
            });
            dialsGrid.append(this.#buildField(spec.label, selectEl));
          }

          const sessionFocusInput = this.#documentRef.createElement(InspectorDrawer.#SettingsText.InputTag);
          sessionFocusInput.id = dialsUi.SessionFocusId;
          sessionFocusInput.type = InspectorDrawer.#SettingsText.TextType;
          sessionFocusInput.className = InspectorDrawer.#SettingsText.ControlClass;
          sessionFocusInput.maxLength = ProseDialOptions.Limits.MaxSessionFocusLength;
          sessionFocusInput.placeholder = dialsUi.SessionFocusPlaceholder;
          sessionFocusInput.value = dialsDraft.sessionFocus;
          sessionFocusInput.disabled = dialsBusy;
          sessionFocusInput.addEventListener(InspectorDrawer.#SettingsText.InputEvent, () => {
            dialsDraft.sessionFocus = sessionFocusInput.value;
            this.#settingsData.proseDialsDirty = true;
            this.#settingsData.proseDialsSuccess = InspectorDrawer.#EmptyText;
            syncLiveDialsBadge();
          });
          sessionFocusInput.addEventListener(dialsUi.KeydownEvent, (keyEvent) => {
            if (keyEvent.key === dialsUi.EnterKey) {
              keyEvent.preventDefault();
              void submitLiveProseDials();
            }
          });
          dialsGrid.append(this.#buildField(dialsUi.SessionFocusLabel, sessionFocusInput));
          dialsCard.append(dialsGrid);

          if (this.#settingsData.proseDialsError.length > InspectorDrawer.#SettingsNumbers.Zero) {
            dialsCard.append(
              this.#buildAlert(this.#settingsData.proseDialsError, InspectorDrawer.#SettingsText.DangerLevel, () => {
                this.#settingsData.proseDialsError = InspectorDrawer.#EmptyText;
                this.#renderKeepingFocus();
              }),
            );
          }
          if (this.#settingsData.proseDialsSuccess.length > InspectorDrawer.#SettingsNumbers.Zero) {
            dialsCard.append(
              this.#buildAlert(this.#settingsData.proseDialsSuccess, InspectorDrawer.#SettingsText.SuccessLevel, () => {
                this.#settingsData.proseDialsSuccess = InspectorDrawer.#EmptyText;
                this.#renderKeepingFocus();
              }),
            );
          }

          const dialsFooter = this.#documentRef.createElement(InspectorDrawer.#SettingsText.DivTag);
          dialsFooter.className = InspectorDrawer.#SettingsText.FooterClass;
          dialsFooter.append(
            this.#buildButton(InspectorDrawer.#SettingsText.CancelButton, {
              id: dialsUi.CancelBtnId,
              variant: InspectorDrawer.#SettingsText.SecondaryVariant,
              compact: true,
              disabled: dialsBusy,
              onClick: () => {
                if (this.#settingsData.proseDialsSaving || this.#externalBusy) {
                  return;
                }
                this.#settingsData.proseDialsDirty = false;
                this.#settingsData.proseDialsError = InspectorDrawer.#EmptyText;
                this.#settingsData.proseDialsSuccess = InspectorDrawer.#EmptyText;
                this.#hydrateCampaignProseDialsDraft();
                this.#renderKeepingFocus(dialsUi.CancelBtnId);
              },
            }),
            this.#buildButton(dialsUi.SaveButton, {
              id: dialsUi.SaveBtnId,
              variant: InspectorDrawer.#SettingsText.PrimaryVariant,
              compact: true,
              busy: this.#settingsData.proseDialsSaving,
              busyLabel: InspectorDrawer.#SettingsText.SavingLabel,
              disabled: dialsBusy,
              onClick: () => submitLiveProseDials(),
            }),
          );
          dialsCard.append(dialsFooter);
          body.append(dialsCard);
        }

        const settingsForm = this.#documentRef.createElement(InspectorDrawer.#SettingsText.FormTag);
        settingsForm.className = InspectorDrawer.#SettingsText.FormClass;
        settingsForm.noValidate = true;

        const settingsTitle = this.#documentRef.createElement(InspectorDrawer.#SettingsText.HeadingTag);
        settingsTitle.className = InspectorDrawer.#SettingsText.TitleClass;
        settingsTitle.textContent = editingGlobalDefaults
          ? InspectorDrawer.#SettingsText.GlobalEditorHeading
          : hasCampaign
            ? InspectorDrawer.#SettingsText.CampaignHeading
            : InspectorDrawer.#SettingsText.NoCampaignHeading;
        settingsForm.append(settingsTitle);

        const catalogBar = this.#documentRef.createElement(InspectorDrawer.#SettingsText.DivTag);
        catalogBar.className = InspectorDrawer.#SettingsText.CatalogBarClass;

        const catalogButtons = this.#documentRef.createElement(InspectorDrawer.#SettingsText.DivTag);
        catalogButtons.className = InspectorDrawer.#SettingsText.ModeActionsClass;

        const refreshModelsBtn = this.#buildButton(ModelCatalogView.RefreshLabel, {
          id: InspectorDrawer.#RefreshButtonId,
          variant: InspectorDrawer.#SettingsText.SecondaryVariant,
          compact: true,
          busy: this.#settingsData.modelCatalogLoading,
          busyLabel: ModelCatalogView.RefreshBusyLabel,
          disabled: busy || typeof this.#callbacks.onRefreshModels !== 'function',
          onClick: () => {
            this.#settingsData.refreshFocusPending = true;
            return this.#callbacks.onRefreshModels();
          },
        });

        if (editingGlobalDefaults) {
          const globalDraft = this.#settingsData.globalDraft;
          const useCatalogDefaultsBtn = this.#buildButton(InspectorDrawer.#SettingsText.UseCatalogDefaultsButton, {
            id: InspectorDrawer.#ApplyDefaultsButtonId,
            variant: InspectorDrawer.#SettingsText.SecondaryVariant,
            compact: true,
            disabled: busy || !catalog?.defaults,
            onClick: () => {
              if (!catalog?.defaults) {
                return;
              }
              this.#settingsData.globalDraftDirty = true;
              for (const slot of InspectorDrawer.#ModelSlots) {
                if (typeof catalog.defaults[slot.key] === 'string') {
                  globalDraft.models[slot.key] = catalog.defaults[slot.key];
                }
              }
              globalDraft.sampling = InspectorDrawer.#buildSamplingDraft(null);
              this.#setSettingsSuccess(InspectorDrawer.#EmptyText);
              this.render();
            },
          });

          const backToCampaignBtn = this.#buildButton(InspectorDrawer.#SettingsText.BackToCampaignButton, {
            id: InspectorDrawer.#BackToCampaignSettingsButtonId,
            variant: InspectorDrawer.#SettingsText.SecondaryVariant,
            compact: true,
            disabled: busy,
            onClick: () => {
              if (!busy) {
                this.#exitGlobalDefaultsEditor();
              }
            },
          });

          catalogButtons.append(useCatalogDefaultsBtn, refreshModelsBtn, backToCampaignBtn);
          catalogBar.append(catalogButtons);

          this.#renderModelAndSamplingFields({
            targetForm: settingsForm,
            catalogBar,
            targetModels: globalDraft.models,
            targetSampling: globalDraft.sampling,
            busy,
            isCampaignMode: false,
            onDirty: () => {
              this.#settingsData.globalDraftDirty = true;
            },
          });
          this.#appendSettingsAlerts(settingsForm);

          const globalFooter = this.#documentRef.createElement(InspectorDrawer.#SettingsText.DivTag);
          globalFooter.className = InspectorDrawer.#SettingsText.FooterClass;
          globalFooter.append(
            this.#buildButton(InspectorDrawer.#SettingsText.CancelButton, {
              id: InspectorDrawer.#CancelButtonId,
              variant: InspectorDrawer.#SettingsText.SecondaryVariant,
              disabled: busy,
              onClick: () => {
                if (!busy) {
                  this.#exitGlobalDefaultsEditor();
                }
              },
            }),
            this.#buildButton(InspectorDrawer.#SettingsText.SaveGlobalButton, {
              id: InspectorDrawer.#SaveButtonId,
              variant: InspectorDrawer.#SettingsText.PrimaryVariant,
              type: InspectorDrawer.#SettingsText.SubmitType,
              busy: this.#settingsData.saving,
              busyLabel: InspectorDrawer.#SettingsText.SavingLabel,
              disabled: busy,
            }),
          );
          settingsForm.append(globalFooter);

          settingsForm.addEventListener(InspectorDrawer.#SettingsText.SubmitEvent, async (event) => {
            event.preventDefault();
            if (busy) {
              return;
            }
            const samplingResult = this.#parseSamplingDraft(globalDraft.sampling);
            if (!samplingResult.ok) {
              this.#settingsData.error = samplingResult.error;
              this.render();
              return;
            }
            this.#settingsData.saving = true;
            this.#settingsData.error = InspectorDrawer.#EmptyText;
            this.#setSettingsSuccess(InspectorDrawer.#EmptyText);
            this.#settingsData.warnings = [];
            this.render();
            try {
              await this.#callbacks.onSaveSettings({
                models: { ...globalDraft.models },
                sampling: samplingResult.sampling,
              });
              this.#settingsData.globalDraftDirty = false;
              this.#setSettingsSuccess(InspectorDrawer.#SettingsText.GlobalSavedSuccess);
            } catch (saveError) {
              this.#settingsData.error = ErrorText.of(saveError);
            } finally {
              this.#settingsData.saving = false;
              this.render();
              if (this.#firstWarningElement !== null) {
                FocusKeeper.reveal(this.#firstWarningElement);
              }
            }
          });

          body.append(settingsForm);
          break;
        }

        const draft = this.#settingsData.draft;
        if (!hasCampaign && this.#settingsData.prefilledDefaults) {
          settingsForm.append(
            this.#buildAlert(
              InspectorDrawer.#SettingsText.PrefillNotice,
              InspectorDrawer.#SettingsText.InfoLevel,
            ),
          );
        }

        if (hasCampaign) {
          const useDefaultsBtn = this.#buildButton(InspectorDrawer.#SettingsText.UseDefaultsButton, {
            id: InspectorDrawer.#ApplyDefaultsButtonId,
            variant: InspectorDrawer.#SettingsText.SecondaryVariant,
            compact: true,
            disabled: busy || (this.#settingsData.serverSettings === null && !catalog?.defaults),
            onClick: () => {
              this.#settingsData.modelDraftDirty = true;
              const serverModels = this.#settingsData.serverSettings?.models;
              const catalogDefaults = catalog?.defaults;
              for (const slot of InspectorDrawer.#ModelSlots) {
                const rawServerSlot = serverModels !== null && typeof serverModels === 'object' && typeof serverModels[slot.key] === 'string'
                  ? serverModels[slot.key]
                  : null;
                const globalSlot = rawServerSlot !== null
                  ? rawServerSlot.trim()
                  : InspectorDrawer.#EmptyText;
                const catalogSlot = catalogDefaults !== null && typeof catalogDefaults === 'object' && typeof catalogDefaults[slot.key] === 'string'
                  ? catalogDefaults[slot.key]
                  : InspectorDrawer.#EmptyText;
                if (slot.optional === true) {
                  draft.models[slot.key] = rawServerSlot !== null ? rawServerSlot : catalogSlot;
                } else {
                  draft.models[slot.key] = globalSlot.length > InspectorDrawer.#SettingsNumbers.Zero
                    ? rawServerSlot
                    : catalogSlot;
                }
              }
              draft.sampling = InspectorDrawer.#buildSamplingDraft(this.#settingsData.serverSettings?.sampling);
              this.#setSettingsSuccess(InspectorDrawer.#EmptyText);
              this.render();
            },
          });

          const globalEditorBtn = this.#buildButton(InspectorDrawer.#SettingsText.GlobalEditorButton, {
            id: InspectorDrawer.#GlobalDefaultsEditorButtonId,
            variant: InspectorDrawer.#SettingsText.SecondaryVariant,
            compact: true,
            disabled: busy,
            onClick: () => {
              if (busy) {
                return;
              }
              this.#settingsData.globalDraftDirty = false;
              this.#hydrateGlobalModelDraft();
              this.#settingsData.editingGlobalDefaults = true;
              this.#settingsData.error = InspectorDrawer.#EmptyText;
              this.#setSettingsSuccess(InspectorDrawer.#EmptyText);
              this.render();
            },
          });

          catalogButtons.append(useDefaultsBtn, globalEditorBtn, refreshModelsBtn);
        } else {
          const applyDefaultsBtn = this.#buildButton(InspectorDrawer.#SettingsText.SuggestedDefaultsButton, {
            id: InspectorDrawer.#ApplyDefaultsButtonId,
            variant: InspectorDrawer.#SettingsText.SecondaryVariant,
            compact: true,
            disabled: busy || !catalog?.defaults,
            onClick: () => {
              if (!catalog?.defaults) {
                return;
              }
              this.#settingsData.modelDraftDirty = true;
              for (const slot of InspectorDrawer.#ModelSlots) {
                if (typeof catalog.defaults[slot.key] === 'string') {
                  draft.models[slot.key] = catalog.defaults[slot.key];
                }
              }
              this.#settingsData.prefilledDefaults = true;
              this.#setSettingsSuccess(InspectorDrawer.#EmptyText);
              this.render();
            },
          });
          catalogButtons.append(applyDefaultsBtn, refreshModelsBtn);
        }
        catalogBar.append(catalogButtons);

        this.#renderModelAndSamplingFields({
          targetForm: settingsForm,
          catalogBar,
          targetModels: draft.models,
          targetSampling: draft.sampling,
          busy,
          isCampaignMode: hasCampaign,
          onDirty: () => {
            this.#settingsData.modelDraftDirty = true;
          },
        });

        const oddsGrid = this.#documentRef.createElement('div');
        oddsGrid.className = 'form-grid-two';

        const pubInput = this.#documentRef.createElement('input');
        pubInput.id = 'settings-public-odds';
        pubInput.type = 'number';
        pubInput.min = '0';
        pubInput.step = '1';
        pubInput.className = 'field-control';
        pubInput.value = draft.publicOdds;
        pubInput.disabled = busy;
        pubInput.addEventListener('input', () => {
          draft.publicOdds = pubInput.value;
          this.#settingsData.nonModelDraftDirty = true;
        });
        oddsGrid.append(this.#buildField('Default public odds', pubInput));

        const privInput = this.#documentRef.createElement('input');
        privInput.id = 'settings-private-odds';
        privInput.type = 'number';
        privInput.min = '0';
        privInput.step = '1';
        privInput.className = 'field-control';
        privInput.value = draft.privateOdds;
        privInput.disabled = busy;
        privInput.addEventListener('input', () => {
          draft.privateOdds = privInput.value;
          this.#settingsData.nonModelDraftDirty = true;
        });
        oddsGrid.append(this.#buildField('Default private odds', privInput));

        const intervalInput = this.#documentRef.createElement('input');
        intervalInput.id = 'settings-scribe-interval';
        intervalInput.type = 'number';
        intervalInput.min = '0';
        intervalInput.step = '1';
        intervalInput.className = 'field-control';
        intervalInput.value = draft.scribeInterval;
        intervalInput.disabled = busy;
        intervalInput.addEventListener('input', () => {
          draft.scribeInterval = intervalInput.value;
          this.#settingsData.nonModelDraftDirty = true;
        });
        oddsGrid.append(this.#buildField('Default Scribe interval', intervalInput));

        const bookPassIntervalInput = this.#documentRef.createElement(InspectorDrawer.#SettingsText.InputTag);
        bookPassIntervalInput.id = InspectorDrawer.#BookPassIntervalInputId;
        bookPassIntervalInput.type = InspectorDrawer.#SettingsText.NumberType;
        bookPassIntervalInput.min = String(InspectorDrawer.#BookPassIntervalMin);
        bookPassIntervalInput.max = String(InspectorDrawer.#BookPassIntervalMax);
        bookPassIntervalInput.step = InspectorDrawer.#SettingsText.IntegerStep;
        bookPassIntervalInput.className = InspectorDrawer.#SettingsText.ControlClass;
        bookPassIntervalInput.value = draft.bookPassInterval;
        bookPassIntervalInput.disabled = busy;
        bookPassIntervalInput.addEventListener(InspectorDrawer.#SettingsText.InputEvent, () => {
          draft.bookPassInterval = bookPassIntervalInput.value;
          this.#settingsData.nonModelDraftDirty = true;
        });
        oddsGrid.append(this.#buildField(InspectorDrawer.#BookPassIntervalLabel, bookPassIntervalInput));

        const warnInput = this.#documentRef.createElement('input');
        warnInput.id = 'settings-daily-warn';
        warnInput.type = 'number';
        warnInput.min = '0';
        warnInput.step = '0.01';
        warnInput.className = 'field-control';
        warnInput.placeholder = 'Optional (blank = off)';
        warnInput.value = draft.dailyWarnUsd;
        warnInput.disabled = busy;
        warnInput.addEventListener('input', () => {
          draft.dailyWarnUsd = warnInput.value;
          this.#settingsData.nonModelDraftDirty = true;
        });
        oddsGrid.append(this.#buildField('Daily spend warning ($)', warnInput));

        const maxRepliesInput = this.#documentRef.createElement('input');
        maxRepliesInput.id = InspectorDrawer.#MaxRepliesInputId;
        maxRepliesInput.type = 'number';
        maxRepliesInput.min = String(InspectorDrawer.#MaxRepliesMin);
        maxRepliesInput.max = String(InspectorDrawer.#MaxRepliesMax);
        maxRepliesInput.step = '1';
        maxRepliesInput.className = 'field-control';
        maxRepliesInput.value = draft.maxRepliesPerCharacter;
        maxRepliesInput.disabled = busy;
        maxRepliesInput.addEventListener('input', () => {
          draft.maxRepliesPerCharacter = maxRepliesInput.value;
          this.#settingsData.nonModelDraftDirty = true;
        });
        oddsGrid.append(this.#buildField('Replies per character per turn', maxRepliesInput));

        const replyReserveInput = this.#documentRef.createElement('input');
        replyReserveInput.id = InspectorDrawer.#ReplyReserveInputId;
        replyReserveInput.type = 'number';
        replyReserveInput.min = String(InspectorDrawer.#ReplyReserveMin);
        replyReserveInput.step = '1';
        replyReserveInput.className = 'field-control';
        replyReserveInput.value = draft.replyReserve;
        replyReserveInput.disabled = busy;
        replyReserveInput.addEventListener('input', () => {
          draft.replyReserve = replyReserveInput.value;
          this.#settingsData.nonModelDraftDirty = true;
        });
        oddsGrid.append(this.#buildField('Reply length cap (tokens)', replyReserveInput));

        const brainRoundTurnsInput = this.#documentRef.createElement('input');
        brainRoundTurnsInput.id = InspectorDrawer.#BrainRoundTurnsInputId;
        brainRoundTurnsInput.type = 'number';
        brainRoundTurnsInput.min = String(InspectorDrawer.#BrainRoundTurnsMin);
        brainRoundTurnsInput.step = '1';
        brainRoundTurnsInput.className = 'field-control';
        brainRoundTurnsInput.value = draft.brainRoundTurns;
        brainRoundTurnsInput.disabled = busy;
        brainRoundTurnsInput.addEventListener('input', () => {
          draft.brainRoundTurns = brainRoundTurnsInput.value;
          this.#settingsData.nonModelDraftDirty = true;
        });
        oddsGrid.append(this.#buildField(InspectorDrawer.#BrainRoundTurnsLabel, brainRoundTurnsInput));

        const soloDirectorHistoryTurnsInput = this.#documentRef.createElement(InspectorDrawer.#SettingsText.InputTag);
        soloDirectorHistoryTurnsInput.id = InspectorDrawer.#SoloDirectorHistoryTurnsInputId;
        soloDirectorHistoryTurnsInput.type = InspectorDrawer.#SettingsText.NumberType;
        soloDirectorHistoryTurnsInput.min = String(InspectorDrawer.#SoloDirectorHistoryTurnsMin);
        soloDirectorHistoryTurnsInput.max = String(InspectorDrawer.#SoloDirectorHistoryTurnsMax);
        soloDirectorHistoryTurnsInput.step = InspectorDrawer.#SettingsText.IntegerStep;
        soloDirectorHistoryTurnsInput.className = InspectorDrawer.#SettingsText.ControlClass;
        soloDirectorHistoryTurnsInput.value = draft.soloDirectorHistoryTurns;
        soloDirectorHistoryTurnsInput.disabled = busy;
        soloDirectorHistoryTurnsInput.addEventListener(InspectorDrawer.#SettingsText.InputEvent, () => {
          draft.soloDirectorHistoryTurns = soloDirectorHistoryTurnsInput.value;
          this.#settingsData.nonModelDraftDirty = true;
        });
        oddsGrid.append(this.#buildField(InspectorDrawer.#SoloDirectorHistoryTurnsLabel, soloDirectorHistoryTurnsInput));

        settingsForm.append(oddsGrid);

        const pedantRow = this.#documentRef.createElement('label');
        pedantRow.className = 'checkbox-row';
        const pedantCheck = this.#documentRef.createElement('input');
        pedantCheck.id = 'settings-pedant-enabled';
        pedantCheck.type = 'checkbox';
        pedantCheck.checked = draft.pedantEnabled;
        pedantCheck.disabled = busy;
        pedantCheck.addEventListener('change', () => {
          draft.pedantEnabled = pedantCheck.checked;
          this.#settingsData.nonModelDraftDirty = true;
        });
        const pedantLabel = this.#documentRef.createElement('span');
        pedantLabel.textContent = 'Enable Pedant continuity checks';
        pedantRow.append(pedantCheck, pedantLabel);
        settingsForm.append(pedantRow);

        const brainAutoApplyConfig = InspectorDrawer.#BrainRoundAutoApply;
        const brainAutoApplyRow = this.#documentRef.createElement(brainAutoApplyConfig.LabelTag);
        brainAutoApplyRow.className = brainAutoApplyConfig.RowClass;
        const brainAutoApplyCheck = this.#documentRef.createElement(brainAutoApplyConfig.InputTag);
        brainAutoApplyCheck.id = brainAutoApplyConfig.InputId;
        brainAutoApplyCheck.type = brainAutoApplyConfig.CheckboxType;
        brainAutoApplyCheck.checked = draft.brainRoundAutoApply;
        brainAutoApplyCheck.disabled = busy;
        brainAutoApplyCheck.addEventListener(brainAutoApplyConfig.ChangeEvent, () => {
          draft.brainRoundAutoApply = brainAutoApplyCheck.checked;
          this.#settingsData.nonModelDraftDirty = true;
        });
        const brainAutoApplyLabel = this.#documentRef.createElement(brainAutoApplyConfig.SpanTag);
        brainAutoApplyLabel.textContent = brainAutoApplyConfig.Label;
        brainAutoApplyRow.append(brainAutoApplyCheck, brainAutoApplyLabel);
        settingsForm.append(brainAutoApplyRow);

        const stylesSection = this.#documentRef.createElement('div');
        stylesSection.className = InspectorDrawer.#SettingsStylesSectionClass;
        const stylesTitle = this.#documentRef.createElement('h4');
        stylesTitle.className = 'section-title';
        stylesTitle.textContent = InspectorDrawer.#SceneStylesHeading;
        stylesSection.append(stylesTitle);

        stylesSection.append(
          SceneStyleProfileEditor.build({
            documentRef: this.#documentRef,
            idPrefix: InspectorDrawer.#SceneStyleTextareaIdPrefix,
            profiles: draft.sceneStyleProfiles,
            activeStyle: this.#settingsData.activeSceneStyle,
            disabled: busy,
            textareaClass: InspectorDrawer.#SettingsStyleTextareaClass,
            /**
             * @param {string} nextStyle
             * @param {string} tabId
             * @returns {void}
             */
            onSelectStyle: (nextStyle, tabId) => {
              this.#settingsData.activeSceneStyle = nextStyle;
              this.#renderKeepingFocus(tabId);
            },
            /**
             * @returns {void}
             */
            onChangeProfile: () => {
              this.#settingsData.nonModelDraftDirty = true;
            },
          }),
        );
        settingsForm.append(stylesSection);

        const avatarSection = this.#documentRef.createElement(InspectorDrawer.#SettingsText.DivTag);
        avatarSection.className = InspectorDrawer.#SettingsStylesSectionClass;
        const avatarTitle = this.#documentRef.createElement('h4');
        avatarTitle.className = InspectorDrawer.#SettingsText.TitleClass;
        avatarTitle.textContent = InspectorDrawer.#AvatarSettings.SectionHeading;
        avatarSection.append(avatarTitle);

        const avatarModelGroup = this.#documentRef.createElement(InspectorDrawer.#SettingsText.DivTag);
        avatarModelGroup.className = InspectorDrawer.#SettingsText.SlotGroupClass;
        const avatarModelInput = this.#documentRef.createElement(InspectorDrawer.#SettingsText.InputTag);
        avatarModelInput.id = InspectorDrawer.#AvatarSettings.InputId;
        avatarModelInput.type = InspectorDrawer.#SettingsText.TextType;
        avatarModelInput.className = InspectorDrawer.#SettingsText.ControlClass;
        avatarModelInput.placeholder = InspectorDrawer.#AvatarSettings.Placeholder;
        avatarModelInput.value = draft.avatarImageModel;
        avatarModelInput.disabled = busy;

        const avatarModelSelect = this.#documentRef.createElement(InspectorDrawer.#SettingsText.SelectTag);
        avatarModelSelect.id = InspectorDrawer.#AvatarSettings.SelectId;
        avatarModelSelect.className = InspectorDrawer.#SettingsText.PickerClass;
        avatarModelSelect.setAttribute(
          InspectorDrawer.#SettingsText.AriaLabelAttr,
          InspectorDrawer.#AvatarSettings.QuickPickAriaLabel,
        );
        avatarModelSelect.disabled = busy;
        this.#populateModelSelect(avatarModelSelect, draft.avatarImageModel, this.#settingsData.modelFilter, {
          emptyOptionText: InspectorDrawer.#AvatarSettings.EmptyOption,
          imageCapableOnly: true,
        });

        avatarModelInput.addEventListener(InspectorDrawer.#SettingsText.InputEvent, () => {
          draft.avatarImageModel = avatarModelInput.value;
          this.#settingsData.nonModelDraftDirty = true;
          this.#populateModelSelect(avatarModelSelect, draft.avatarImageModel, this.#settingsData.modelFilter, {
            emptyOptionText: InspectorDrawer.#AvatarSettings.EmptyOption,
            imageCapableOnly: true,
          });
        });

        avatarModelSelect.addEventListener(InspectorDrawer.#SettingsText.ChangeEvent, () => {
          draft.avatarImageModel = avatarModelSelect.value;
          avatarModelInput.value = avatarModelSelect.value;
          this.#settingsData.nonModelDraftDirty = true;
        });

        avatarModelGroup.append(
          this.#buildField(InspectorDrawer.#AvatarSettings.FieldLabel, avatarModelInput),
          avatarModelSelect,
        );
        avatarSection.append(avatarModelGroup);

        const sceneModelGroup = this.#documentRef.createElement(InspectorDrawer.#SettingsText.DivTag);
        sceneModelGroup.className = InspectorDrawer.#SettingsText.SlotGroupClass;
        const sceneModelInput = this.#documentRef.createElement(InspectorDrawer.#SettingsText.InputTag);
        sceneModelInput.id = InspectorDrawer.#AvatarSettings.SceneInputId;
        sceneModelInput.type = InspectorDrawer.#SettingsText.TextType;
        sceneModelInput.className = InspectorDrawer.#SettingsText.ControlClass;
        sceneModelInput.placeholder = InspectorDrawer.#AvatarSettings.Placeholder;
        sceneModelInput.value = draft.sceneImageModel;
        sceneModelInput.disabled = busy;

        const sceneModelSelect = this.#documentRef.createElement(InspectorDrawer.#SettingsText.SelectTag);
        sceneModelSelect.id = InspectorDrawer.#AvatarSettings.SceneSelectId;
        sceneModelSelect.className = InspectorDrawer.#SettingsText.PickerClass;
        sceneModelSelect.setAttribute(
          InspectorDrawer.#SettingsText.AriaLabelAttr,
          InspectorDrawer.#AvatarSettings.SceneQuickPickAriaLabel,
        );
        sceneModelSelect.disabled = busy;
        this.#populateModelSelect(sceneModelSelect, draft.sceneImageModel, this.#settingsData.modelFilter, {
          emptyOptionText: InspectorDrawer.#AvatarSettings.EmptyOption,
          imageCapableOnly: true,
          preferImageInput: true,
          includeInputRefBadge: true,
        });

        sceneModelInput.addEventListener(InspectorDrawer.#SettingsText.InputEvent, () => {
          draft.sceneImageModel = sceneModelInput.value;
          this.#settingsData.nonModelDraftDirty = true;
          this.#populateModelSelect(sceneModelSelect, draft.sceneImageModel, this.#settingsData.modelFilter, {
            emptyOptionText: InspectorDrawer.#AvatarSettings.EmptyOption,
            imageCapableOnly: true,
            preferImageInput: true,
            includeInputRefBadge: true,
          });
        });

        sceneModelSelect.addEventListener(InspectorDrawer.#SettingsText.ChangeEvent, () => {
          draft.sceneImageModel = sceneModelSelect.value;
          sceneModelInput.value = sceneModelSelect.value;
          this.#settingsData.nonModelDraftDirty = true;
        });

        sceneModelGroup.append(
          this.#buildField(InspectorDrawer.#AvatarSettings.SceneFieldLabel, sceneModelInput),
          sceneModelSelect,
        );
        avatarSection.append(sceneModelGroup);

        const providerOptionControls = [
          {
            id: InspectorDrawer.#AvatarSettings.ModerationSelectId,
            label: ImageProviderOptionView.ModerationLabel,
            draftKey: InspectorDrawer.#AvatarSettings.ModerationDraftKey,
            options: ImageProviderOptionView.ModerationOptions,
          },
          {
            id: InspectorDrawer.#AvatarSettings.SafetyToleranceSelectId,
            label: ImageProviderOptionView.SafetyToleranceLabel,
            draftKey: InspectorDrawer.#AvatarSettings.SafetyToleranceDraftKey,
            options: ImageProviderOptionView.SafetyToleranceOptions,
          },
        ];
        for (const controlSpec of providerOptionControls) {
          const optionSelect = this.#documentRef.createElement(InspectorDrawer.#SettingsText.SelectTag);
          optionSelect.id = controlSpec.id;
          optionSelect.className = InspectorDrawer.#SettingsText.ControlClass;
          optionSelect.disabled = busy;
          for (const optionEntry of controlSpec.options) {
            const optionEl = this.#documentRef.createElement(InspectorDrawer.#AvatarSettings.OptionTag);
            optionEl.value = optionEntry.value;
            optionEl.textContent = optionEntry.label;
            optionSelect.append(optionEl);
          }
          optionSelect.value = draft[controlSpec.draftKey];
          optionSelect.addEventListener(InspectorDrawer.#SettingsText.ChangeEvent, () => {
            draft[controlSpec.draftKey] = optionSelect.value;
            this.#settingsData.nonModelDraftDirty = true;
          });
          avatarSection.append(this.#buildField(controlSpec.label, optionSelect));
        }

        const providerOptionsHint = this.#documentRef.createElement(InspectorDrawer.#AvatarSettings.ParagraphTag);
        providerOptionsHint.className = InspectorDrawer.#AvatarSettings.FieldHintClass;
        providerOptionsHint.textContent = ImageProviderOptionView.HelperText;
        avatarSection.append(providerOptionsHint);
        settingsForm.append(avatarSection);

        const keyCard = this.#documentRef.createElement('div');
        keyCard.className = 'item-card';
        const apiKeyInfo = this.#settingsData.serverSettings?.apiKey ?? { configured: false, source: 'none' };
        const sourceLabel = apiKeyInfo.source === 'secrets'
          ? 'local/secrets.json'
          : apiKeyInfo.source === 'env'
            ? '.env'
            : 'Not configured';
        const keyHeader = this.#documentRef.createElement('div');
        keyHeader.className = 'item-card-row';
        const keyTitle = this.#documentRef.createElement('span');
        keyTitle.className = 'item-title';
        keyTitle.textContent = 'OpenRouter API Key';
        keyHeader.append(
          keyTitle,
          this.#buildBadge(sourceLabel, apiKeyInfo.configured ? 'is-success' : 'is-warning'),
        );
        keyCard.append(keyHeader);

        const apiKeyInput = this.#documentRef.createElement('input');
        apiKeyInput.id = 'settings-api-key';
        apiKeyInput.type = 'password';
        apiKeyInput.autocomplete = 'off';
        apiKeyInput.className = 'field-control';
        apiKeyInput.placeholder = 'Enter new OpenRouter key (blank keeps existing)';
        apiKeyInput.value = draft.openRouterApiKey;
        apiKeyInput.disabled = busy;
        apiKeyInput.addEventListener('input', () => {
          draft.openRouterApiKey = apiKeyInput.value;
          this.#settingsData.nonModelDraftDirty = true;
        });
        keyCard.append(this.#buildField('Override key (saved to local/secrets.json)', apiKeyInput));

        const clearKeyRow = this.#documentRef.createElement('div');
        clearKeyRow.className = 'action-row-end';
        clearKeyRow.append(
          this.#buildButton('Clear saved key', {
            id: InspectorDrawer.#ClearKeyButtonId,
            variant: 'secondary',
            compact: true,
            busy: this.#settingsData.clearingKey,
            busyLabel: 'Clearing...',
            disabled: busy || apiKeyInfo.source !== 'secrets',
            onClick: async () => {
              if (busy) {
                return;
              }
              this.#settingsData.clearingKey = true;
              this.#settingsData.error = InspectorDrawer.#EmptyText;
              this.#setSettingsSuccess(InspectorDrawer.#EmptyText);
              this.render();
              try {
                await this.#callbacks.onSaveSettings({ openRouterApiKey: null }, { replaceWarnings: false });
                draft.openRouterApiKey = InspectorDrawer.#EmptyText;
                this.#setSettingsSuccess(InspectorDrawer.#SettingsText.KeyClearedSuccess);
              } catch (clearError) {
                this.#settingsData.error = ErrorText.of(clearError);
              } finally {
                this.#settingsData.clearingKey = false;
                this.render();
              }
            },
          }),
        );
        keyCard.append(clearKeyRow);
        settingsForm.append(keyCard);

        this.#appendSettingsAlerts(settingsForm);

        const settingsFooter = this.#documentRef.createElement(InspectorDrawer.#SettingsText.DivTag);
        settingsFooter.className = InspectorDrawer.#SettingsText.FooterClass;
        settingsFooter.append(
          this.#buildButton(InspectorDrawer.#SettingsText.CancelButton, {
            id: InspectorDrawer.#CancelButtonId,
            variant: InspectorDrawer.#SettingsText.SecondaryVariant,
            disabled: busy,
            onClick: () => {
              if (busy) {
                return;
              }
              this.#settingsData.modelDraftDirty = false;
              this.#settingsData.nonModelDraftDirty = false;
              if (hasCampaign) {
                this.#setSettingsSuccess(InspectorDrawer.#EmptyText);
                this.#settingsData.error = InspectorDrawer.#EmptyText;
                if (this.#settingsData.serverSettings !== null) {
                  this.#hydrateGlobalNonModelDraft(this.#settingsData.serverSettings);
                }
                this.#hydrateCampaignModelDraft();
                this.render();
              } else if (this.#settingsData.serverSettings !== null) {
                this.#setSettingsSuccess(InspectorDrawer.#EmptyText);
                this.setSettings(this.#settingsData.serverSettings, {
                  forceModelHydrate: true,
                  forceNonModelHydrate: true,
                  forceGlobalHydrate: true,
                });
              }
            },
          }),
          this.#buildButton(InspectorDrawer.#SettingsText.SaveButton, {
            id: InspectorDrawer.#SaveButtonId,
            variant: InspectorDrawer.#SettingsText.PrimaryVariant,
            type: InspectorDrawer.#SettingsText.SubmitType,
            busy: this.#settingsData.saving,
            busyLabel: InspectorDrawer.#SettingsText.SavingLabel,
            disabled: busy,
          }),
        );
        settingsForm.append(settingsFooter);

        settingsForm.addEventListener(InspectorDrawer.#SettingsText.SubmitEvent, async (event) => {
          event.preventDefault();
          if (busy) {
            return;
          }
          const publicOdds = Number.parseInt(draft.publicOdds, InspectorDrawer.#SettingsNumbers.DecimalRadix);
          const privateOdds = Number.parseInt(draft.privateOdds, InspectorDrawer.#SettingsNumbers.DecimalRadix);
          const scribeInterval = Number.parseInt(draft.scribeInterval, InspectorDrawer.#SettingsNumbers.DecimalRadix);
          const trimmedBookPassInterval = draft.bookPassInterval.trim();
          const bookPassInterval = Number.parseInt(
            trimmedBookPassInterval,
            InspectorDrawer.#SettingsNumbers.DecimalRadix,
          );
          const trimmedMaxReplies = draft.maxRepliesPerCharacter.trim();
          const maxRepliesPerCharacter = Number.parseInt(trimmedMaxReplies, InspectorDrawer.#SettingsNumbers.DecimalRadix);
          const trimmedReplyReserve = draft.replyReserve.trim();
          const replyReserve = Number.parseInt(trimmedReplyReserve, InspectorDrawer.#SettingsNumbers.DecimalRadix);
          const trimmedBrainRoundTurns = draft.brainRoundTurns.trim();
          const brainRoundTurns = Number.parseInt(trimmedBrainRoundTurns, InspectorDrawer.#SettingsNumbers.DecimalRadix);
          const trimmedSoloDirectorHistoryTurns = draft.soloDirectorHistoryTurns.trim();
          const soloDirectorHistoryTurns = Number.parseInt(
            trimmedSoloDirectorHistoryTurns,
            InspectorDrawer.#SettingsNumbers.DecimalRadix,
          );
          if (!InspectorDrawer.#IntegerPattern.test(draft.publicOdds.trim()) || !Number.isSafeInteger(publicOdds) || publicOdds < InspectorDrawer.#SettingsNumbers.Zero) {
            this.#settingsData.error = InspectorDrawer.#SettingsText.PublicOddsError;
            this.render();
            return;
          }
          if (!InspectorDrawer.#IntegerPattern.test(draft.privateOdds.trim()) || !Number.isSafeInteger(privateOdds) || privateOdds < InspectorDrawer.#SettingsNumbers.Zero) {
            this.#settingsData.error = InspectorDrawer.#SettingsText.PrivateOddsError;
            this.render();
            return;
          }
          if (!InspectorDrawer.#IntegerPattern.test(draft.scribeInterval.trim()) || !Number.isSafeInteger(scribeInterval) || scribeInterval < InspectorDrawer.#SettingsNumbers.Zero) {
            this.#settingsData.error = InspectorDrawer.#SettingsText.ScribeIntervalError;
            this.render();
            return;
          }
          if (
            !InspectorDrawer.#IntegerPattern.test(trimmedBookPassInterval) ||
            !Number.isSafeInteger(bookPassInterval) ||
            bookPassInterval < InspectorDrawer.#BookPassIntervalMin ||
            bookPassInterval > InspectorDrawer.#BookPassIntervalMax
          ) {
            this.#settingsData.error = `${InspectorDrawer.#BookPassIntervalLabel} must be an integer from ${InspectorDrawer.#BookPassIntervalMin} to ${InspectorDrawer.#BookPassIntervalMax}.`;
            this.render();
            return;
          }
          if (
            !InspectorDrawer.#IntegerPattern.test(trimmedMaxReplies) ||
            !Number.isSafeInteger(maxRepliesPerCharacter) ||
            maxRepliesPerCharacter < InspectorDrawer.#MaxRepliesMin ||
            maxRepliesPerCharacter > InspectorDrawer.#MaxRepliesMax
          ) {
            this.#settingsData.error = `Replies per character per turn must be an integer from ${InspectorDrawer.#MaxRepliesMin} to ${InspectorDrawer.#MaxRepliesMax}.`;
            this.render();
            return;
          }
          if (
            !InspectorDrawer.#IntegerPattern.test(trimmedReplyReserve) ||
            !Number.isSafeInteger(replyReserve) ||
            replyReserve < InspectorDrawer.#ReplyReserveMin
          ) {
            this.#settingsData.error = `Reply length cap (tokens) must be an integer of at least ${InspectorDrawer.#ReplyReserveMin}.`;
            this.render();
            return;
          }
          if (
            !InspectorDrawer.#IntegerPattern.test(trimmedBrainRoundTurns) ||
            !Number.isSafeInteger(brainRoundTurns) ||
            brainRoundTurns < InspectorDrawer.#BrainRoundTurnsMin
          ) {
            this.#settingsData.error = `${InspectorDrawer.#BrainRoundTurnsLabel} must be an integer of at least ${InspectorDrawer.#BrainRoundTurnsMin}.`;
            this.render();
            return;
          }
          if (
            !InspectorDrawer.#IntegerPattern.test(trimmedSoloDirectorHistoryTurns) ||
            !Number.isSafeInteger(soloDirectorHistoryTurns) ||
            soloDirectorHistoryTurns < InspectorDrawer.#SoloDirectorHistoryTurnsMin ||
            soloDirectorHistoryTurns > InspectorDrawer.#SoloDirectorHistoryTurnsMax
          ) {
            this.#settingsData.error = `${InspectorDrawer.#SoloDirectorHistoryTurnsLabel} must be an integer from ${InspectorDrawer.#SoloDirectorHistoryTurnsMin} to ${InspectorDrawer.#SoloDirectorHistoryTurnsMax}.`;
            this.render();
            return;
          }

          let dailyWarnUsd = null;
          const trimmedWarn = draft.dailyWarnUsd.trim();
          if (trimmedWarn.length > InspectorDrawer.#SettingsNumbers.Zero) {
            const parsedWarn = Number(trimmedWarn);
            if (!Number.isFinite(parsedWarn) || parsedWarn < InspectorDrawer.#SettingsNumbers.Zero) {
              this.#settingsData.error = InspectorDrawer.#SettingsText.DailyWarnError;
              this.render();
              return;
            }
            dailyWarnUsd = parsedWarn;
          }

          const samplingResult = this.#parseSamplingDraft(draft.sampling);
          if (!samplingResult.ok) {
            this.#settingsData.error = samplingResult.error;
            this.render();
            return;
          }

          for (const styleOpt of SceneStyleOptions) {
            const styleProfile = draft.sceneStyleProfiles[styleOpt.value];
            const profileError = ProseDialOptions.validateSceneStyleProfile(styleProfile);
            if (profileError !== null) {
              const failingFieldId = SceneStyleProfileEditor.fieldIdFor(
                InspectorDrawer.#SceneStyleTextareaIdPrefix,
                styleOpt.value,
                profileError.field,
              );
              this.#settingsData.activeSceneStyle = styleOpt.value;
              this.#settingsData.error = profileError.message;
              this.#renderMovingFocus(failingFieldId);
              const invalidStyleField = this.#drawerElement.querySelector(
                `${InspectorDrawer.#ProseDialsUi.HashPrefix}${failingFieldId}`,
              );
              if (invalidStyleField !== null) {
                invalidStyleField.setAttribute(
                  InspectorDrawer.#ProseDialsUi.AriaInvalidAttr,
                  InspectorDrawer.#ProseDialsUi.TrueAttr,
                );
              }
              return;
            }
          }

          const sceneStyleProfilesPayload = {};
          for (const styleOpt of SceneStyleOptions) {
            const styleProfile = draft.sceneStyleProfiles[styleOpt.value];
            sceneStyleProfilesPayload[styleOpt.value] = {
              text: styleProfile.text,
              proseDensity: styleProfile.proseDensity,
              showTell: styleProfile.showTell,
              proseSample: styleProfile.proseSample,
            };
          }

          const globalNonModelPatch = {
            sceneStyleProfiles: sceneStyleProfilesPayload,
            publicOdds,
            privateOdds,
            scribeInterval,
            bookPassInterval,
            maxRepliesPerCharacter,
            replyReserve,
            brainRoundTurns,
            brainRoundAutoApply: draft.brainRoundAutoApply,
            soloDirectorHistoryTurns,
            pedantEnabled: draft.pedantEnabled,
            dailyWarnUsd,
            avatarImageModel: draft.avatarImageModel.trim(),
            sceneImageModel: draft.sceneImageModel.trim(),
            imageModeration: draft.imageModeration === ImageProviderOptionView.DefaultOptionValue
              ? null
              : draft.imageModeration,
            imageSafetyTolerance: draft.imageSafetyTolerance === ImageProviderOptionView.DefaultOptionValue
              ? null
              : Number(draft.imageSafetyTolerance),
          };
          const trimmedKey = draft.openRouterApiKey.trim();
          if (trimmedKey.length > InspectorDrawer.#SettingsNumbers.Zero) {
            globalNonModelPatch.openRouterApiKey = trimmedKey;
          }

          this.#settingsData.saving = true;
          this.#settingsData.error = InspectorDrawer.#EmptyText;
          this.#setSettingsSuccess(InspectorDrawer.#EmptyText);
          this.#settingsData.warnings = [];
          this.render();
          try {
            const campaignPatch = {
              models: { ...draft.models },
              sampling: samplingResult.sampling,
            };
            if (hasCampaign) {
              if (typeof this.#callbacks.onSaveCampaignModels === 'function') {
                await this.#callbacks.onSaveCampaignModels(this.#campaign.id, campaignPatch);
                this.#settingsData.modelDraftDirty = false;
                await this.#callbacks.onSaveSettings(globalNonModelPatch, {
                  [InspectorDrawer.#SettingsText.ReplaceWarningsOption]: false,
                });
                this.#settingsData.nonModelDraftDirty = false;
              } else {
                await this.#callbacks.onSaveSettings({
                  ...globalNonModelPatch,
                  ...campaignPatch,
                });
                this.#settingsData.modelDraftDirty = false;
                this.#settingsData.nonModelDraftDirty = false;
              }
            } else {
              await this.#callbacks.onSaveSettings({
                ...globalNonModelPatch,
                ...campaignPatch,
              });
              this.#settingsData.modelDraftDirty = false;
              this.#settingsData.nonModelDraftDirty = false;
            }
            this.#setSettingsSuccess(InspectorDrawer.#SettingsText.SavedSuccess);
          } catch (saveError) {
            this.#settingsData.error = ErrorText.of(saveError);
          } finally {
            this.#settingsData.saving = false;
            this.render();
            if (this.#firstWarningElement !== null) {
              FocusKeeper.reveal(this.#firstWarningElement);
            }
          }
        });

        body.append(settingsForm);
        break;
      }
    }

    this.#drawerElement.replaceChildren(header, tabBar, body);
  }

  /**
   * @param {object | null} [campaign]
   * @returns {ReadonlyArray<{id: string, label: string}>}
   */
  #tabsForCampaign(campaign = this.#campaign) {
    return campaign !== null && campaign.campaignType === InspectorDrawer.#SoloCampaignType
      ? InspectorDrawer.#SoloTabs
      : InspectorDrawer.#EnsembleTabs;
  }

  /**
   * @param {string} targetId
   * @returns {void}
   */
  #renderMovingFocus(targetId) {
    const scrollElementBefore = this.#drawerElement.querySelector(InspectorDrawer.#ScrollSelector);
    const scrollTop = scrollElementBefore === null ? InspectorDrawer.#SettingsNumbers.Zero : scrollElementBefore.scrollTop;
    this.render();
    const scrollElementAfter = this.#drawerElement.querySelector(InspectorDrawer.#ScrollSelector);
    if (scrollElementAfter !== null) {
      scrollElementAfter.scrollTop = scrollTop;
    }
    const target = this.#drawerElement.querySelector(`#${targetId}`);
    target?.focus({ preventScroll: true });
  }

  /**
   * @param {string} [returnFocusId]
   * @returns {void}
   */
  #renderKeepingFocus(returnFocusId = '') {
    FocusKeeper.keep({
      documentRef: this.#documentRef,
      containerElement: this.#drawerElement,
      scrollSelector: InspectorDrawer.#ScrollSelector,
      renderFn: () => {
        this.render();
      },
      returnFocusId,
    });
  }

  /**
   * @returns {(character: {id: string}) => {value: string, label: string, rank: number}}
   */
  #buildModeResolver() {
    const sceneState = this.#campaign?.sceneState ?? null;
    const presentSet = new Set(Array.isArray(sceneState?.presentIds) ? sceneState.presentIds : []);
    const remoteSet = new Set(Array.isArray(sceneState?.remoteIds) ? sceneState.remoteIds : []);
    return (character) => {
      if (presentSet.has(character.id)) {
        return InspectorDrawer.#PresentMode;
      }
      return remoteSet.has(character.id) ? InspectorDrawer.#RemoteMode : InspectorDrawer.#AbsentMode;
    };
  }

  /**
   * @returns {void}
   */
  #resortSceneCast() {
    const modeOf = this.#buildModeResolver();
    this.#sceneCastOrder = [...this.#sceneCast]
      .sort((first, second) => {
        return modeOf(first).rank - modeOf(second).rank
          || first.name.localeCompare(second.name, undefined, { sensitivity: 'base' })
          || first.id.localeCompare(second.id);
      })
      .map((character) => character.id);
  }

  /**
   * @param {string} busyKey
   * @param {{section: string, query: string, after?: string | null, append?: boolean}} loadOptions
   * @returns {Promise<void>}
   */
  async #loadMemory(busyKey, loadOptions) {
    const switchSeq = this.#castRequestSeq;
    this.#memoryBusySeq[busyKey] += 1;
    const busySeq = this.#memoryBusySeq[busyKey];
    this.#memoryData[busyKey] = true;
    this.render();
    try {
      await this.#callbacks.onLoadMemory(loadOptions);
      if (switchSeq === this.#castRequestSeq && busySeq === this.#memoryBusySeq[busyKey] && this.#memoryData[busyKey]) {
        this.#memoryData[busyKey] = false;
        this.#renderKeepingFocus();
      }
    } catch (memoryError) {
      if (switchSeq === this.#castRequestSeq && busySeq === this.#memoryBusySeq[busyKey]) {
        this.#memoryData[busyKey] = false;
        this.#memoryData.error = ErrorText.of(memoryError);
        this.render();
      }
    }
  }

  /**
   * @param {number} requestSeq
   * @param {string} [returnFocusId]
   * @param {boolean | null} [includeArchivedToRestore]
   * @returns {void}
   */
  #releaseCastRequest(requestSeq, returnFocusId = '', includeArchivedToRestore = null) {
    if (requestSeq === this.#castRequestSeq && this.#castData.loadingMore) {
      if (includeArchivedToRestore !== null) {
        this.#castData.includeArchived = includeArchivedToRestore;
      }
      this.#castData.loadingMore = false;
      this.#renderKeepingFocus(returnFocusId);
    }
  }

  /**
   * @param {string} nextQuery
   * @returns {Promise<void>}
   */
  async #searchCast(nextQuery) {
    const requestSeq = this.#castRequestSeq;
    this.#castData.loadingMore = true;
    this.#castData.error = '';
    this.#renderKeepingFocus(InspectorDrawer.#CastSearchInputId);
    try {
      await this.#callbacks.onSearchCast(nextQuery);
      if (requestSeq === this.#castRequestSeq) {
        if (this.#castData.query !== nextQuery) {
          this.#castData.queryDraft = this.#castData.query;
        }
        this.#castData.loadingMore = false;
        this.#renderKeepingFocus(InspectorDrawer.#CastSearchInputId);
      }
    } catch (searchError) {
      if (requestSeq === this.#castRequestSeq) {
        this.#castData.loadingMore = false;
        this.#castData.error = ErrorText.of(searchError);
        this.#renderKeepingFocus(InspectorDrawer.#CastSearchInputId);
      }
    }
  }

  /**
   * @param {string} labelText
   * @param {HTMLElement} controlElement
   * @returns {HTMLElement}
   */
  #buildField(labelText, controlElement) {
    const group = this.#documentRef.createElement('div');
    group.className = 'field-group';
    const label = this.#documentRef.createElement('label');
    label.className = 'field-label';
    if (typeof controlElement.id === 'string' && controlElement.id.length > 0) {
      label.setAttribute('for', controlElement.id);
    }
    label.textContent = labelText;
    group.append(label, controlElement);
    return group;
  }

  /**
   * @param {{groupLabel: string, options: ReadonlyArray<{id: string, value: string, label: string}>, activeValue: string, onSelect: (value: string, buttonId: string) => void}} config
   * @returns {HTMLElement}
   */
  #buildAppearanceChoiceGroup({ groupLabel, options, activeValue, onSelect }) {
    const group = this.#documentRef.createElement(InspectorDrawer.#SettingsText.DivTag);
    group.className = InspectorDrawer.#AppearanceUi.FieldGroupClass;

    const label = this.#documentRef.createElement(InspectorDrawer.#AppearanceUi.SpanTag);
    label.className = InspectorDrawer.#AppearanceUi.FieldLabelClass;
    label.textContent = groupLabel;
    group.append(label);

    const row = this.#documentRef.createElement(InspectorDrawer.#SettingsText.DivTag);
    row.className = InspectorDrawer.#AppearanceUi.PillGroupClass;
    row.setAttribute(InspectorDrawer.#AppearanceUi.RoleAttr, InspectorDrawer.#AppearanceUi.RoleGroup);
    row.setAttribute(InspectorDrawer.#SettingsText.AriaLabelAttr, groupLabel);

    for (const option of options) {
      const isSelected = activeValue === option.value;
      const button = this.#documentRef.createElement(InspectorDrawer.#AppearanceUi.ButtonTag);
      button.id = option.id;
      button.type = InspectorDrawer.#AppearanceUi.ButtonType;
      button.className = isSelected
        ? InspectorDrawer.#AppearanceUi.PillBtnActiveClass
        : InspectorDrawer.#AppearanceUi.PillBtnClass;
      button.setAttribute(
        InspectorDrawer.#AppearanceUi.AriaPressedAttr,
        isSelected ? InspectorDrawer.#SubTabCopy.TrueValue : InspectorDrawer.#SubTabCopy.FalseValue,
      );
      button.textContent = option.label;
      button.addEventListener(InspectorDrawer.#AppearanceUi.ClickEvent, () => {
        onSelect(option.value, button.id);
      });
      row.append(button);
    }

    group.append(row);
    return group;
  }

  /**
   * @param {string} text
   * @param {{id?: string, variant?: 'primary' | 'secondary' | 'ghost' | 'danger', compact?: boolean, busy?: boolean, busyLabel?: string, disabled?: boolean, type?: 'button' | 'submit', onClick?: (() => void | Promise<void>) | null}} [options]
   * @returns {HTMLButtonElement}
   */
  #buildButton(
    text,
    {
      id = '',
      variant = 'secondary',
      compact = false,
      busy = false,
      busyLabel = 'Working...',
      disabled = false,
      type = 'button',
      onClick = null,
    } = {},
  ) {
    const button = this.#documentRef.createElement('button');
    if (id.length > 0) {
      button.id = id;
    }
    button.type = type;
    const classes = ['btn'];
    if (variant === 'danger') {
      classes.push('is-danger');
    } else {
      classes.push(`btn-${variant}`);
    }
    if (compact) {
      classes.push('btn-compact');
    }
    if (busy) {
      classes.push('is-loading');
    }
    button.className = classes.join(' ');
    button.disabled = busy || disabled;
    button.textContent = busy ? busyLabel : text;
    if (typeof onClick === 'function') {
      button.addEventListener('click', () => {
        return onClick();
      });
    }
    return button;
  }

  /**
   * @param {string} text
   * @param {string} [extraClass]
   * @returns {HTMLElement}
   */
  #buildBadge(text, extraClass = '') {
    const badge = this.#documentRef.createElement('span');
    badge.className = extraClass.length > 0 ? `tag-pill ${extraClass}` : 'tag-pill';
    badge.textContent = text;
    return badge;
  }

  /**
   * @param {HTMLElement} container
   * @param {object} item
   * @returns {void}
   */
  #appendScopeBadge(container, item) {
    const scopeCfg = InspectorDrawer.#FactScope;
    if (item.knownByLabels === scopeCfg.EveryoneValue) {
      return;
    }
    const effectiveScope = item.scope ?? (item.hidden ? scopeCfg.Hidden : scopeCfg.Public);
    if (effectiveScope === scopeCfg.Public) {
      return;
    }
    if (effectiveScope === scopeCfg.Hidden || item.hidden === true) {
      container.append(this.#buildBadge(scopeCfg.HiddenLabel, scopeCfg.WarningClass));
      return;
    }
    if (effectiveScope === scopeCfg.Scene) {
      container.append(this.#buildBadge(scopeCfg.SceneLabel));
      return;
    }
    if (
      effectiveScope === scopeCfg.Domain &&
      Array.isArray(item.domains) &&
      item.domains.length > InspectorDrawer.#SettingsNumbers.Zero
    ) {
      container.append(
        this.#buildBadge(`${scopeCfg.DomainPrefix}${item.domains.join(scopeCfg.DomainSeparator)}`),
      );
    }
  }

  /**
   * @returns {void}
   */
  destroy() {
    if (this.#bookPassSuccessCancel !== null) {
      this.#bookPassSuccessCancel();
      this.#bookPassSuccessCancel = null;
    }
    if (this.#settingsSuccessCancel !== null) {
      this.#settingsSuccessCancel();
      this.#settingsSuccessCancel = null;
    }
    this.#encountersTab.destroy();
  }

  /**
   * @param {string} message
   * @param {'info' | 'warning' | 'danger' | 'success'} level
   * @returns {void}
   */
  #setBookPassNotice(message, level) {
    if (this.#bookPassSuccessCancel !== null) {
      this.#bookPassSuccessCancel();
      this.#bookPassSuccessCancel = null;
    }
    this.#memoryData.bookPassNotice = message;
    this.#memoryData.bookPassNoticeLevel = level;
    if (message.length > InspectorDrawer.#SettingsNumbers.Zero && level === InspectorDrawer.#SettingsText.SuccessLevel) {
      this.#bookPassSuccessCancel = AlertBanner.scheduleAutoDismiss(() => {
        this.#bookPassSuccessCancel = null;
        this.#memoryData.bookPassNotice = InspectorDrawer.#EmptyText;
        this.#memoryData.bookPassNoticeLevel = InspectorDrawer.#SettingsText.InfoLevel;
        this.#renderKeepingFocus();
      }, this.#successAutoDismissMs);
    }
  }

  /**
   * @param {string} message
   * @returns {void}
   */
  #setSettingsSuccess(message) {
    if (this.#settingsSuccessCancel !== null) {
      this.#settingsSuccessCancel();
      this.#settingsSuccessCancel = null;
    }
    this.#settingsData.success = message;
    if (message.length > InspectorDrawer.#SettingsNumbers.Zero) {
      this.#settingsSuccessCancel = AlertBanner.scheduleAutoDismiss(() => {
        this.#settingsSuccessCancel = null;
        this.#settingsData.success = InspectorDrawer.#EmptyText;
        this.#renderKeepingFocus();
      }, this.#successAutoDismissMs);
    }
  }

  /**
   * @param {string} message
   * @param {'info' | 'warning' | 'danger' | 'success'} [level]
   * @param {(() => void) | null} [onDismiss]
   * @returns {HTMLElement}
   */
  #buildAlert(message, level = InspectorDrawer.#SettingsText.DangerLevel, onDismiss = null) {
    let levelClass = InspectorDrawer.#EmptyText;
    if (level === InspectorDrawer.#SettingsText.WarningLevel) {
      levelClass = AlertBanner.Css.IsWarning;
    } else if (level === InspectorDrawer.#SettingsText.DangerLevel) {
      levelClass = AlertBanner.Css.IsDanger;
    } else if (level === InspectorDrawer.#SettingsText.SuccessLevel) {
      levelClass = AlertBanner.Css.IsSuccess;
    }
    const className = levelClass.length > InspectorDrawer.#SettingsNumbers.Zero
      ? `${AlertBanner.Css.InlineAlert} ${levelClass}`
      : AlertBanner.Css.InlineAlert;
    return AlertBanner.build({
      documentRef: this.#documentRef,
      message,
      className,
      isAlertRole: level === InspectorDrawer.#SettingsText.DangerLevel,
      onDismiss,
    });
  }

  /**
   * @param {string | Array<string>} knownByLabels
   * @returns {HTMLElement}
   */
  #buildKnownByRow(knownByLabels) {
    const row = this.#documentRef.createElement('div');
    row.className = 'pill-group';
    const prefix = this.#documentRef.createElement('span');
    prefix.className = 'item-meta';
    prefix.textContent = 'Who knows:';
    row.append(prefix);

    if (knownByLabels === 'Everyone') {
      row.append(this.#buildBadge('Everyone', 'is-success'));
    } else if (Array.isArray(knownByLabels) && knownByLabels.length > 0) {
      for (const label of knownByLabels) {
        row.append(this.#buildBadge(String(label)));
      }
    } else {
      row.append(this.#buildBadge('None', 'is-warning'));
    }
    return row;
  }

  /**
   * @param {{shownCount: number, totalCount: number, nextCursor: string | null, loading: boolean, onLoadMore: () => Promise<void>}} options
   * @returns {HTMLElement}
   */
  #buildPager({ shownCount, totalCount, nextCursor, loading, onLoadMore }) {
    const footer = this.#documentRef.createElement('div');
    footer.className = 'pager-footer';

    const countSpan = this.#documentRef.createElement('span');
    countSpan.className = 'item-meta';
    countSpan.textContent = `Showing ${shownCount} of ${totalCount}`;
    footer.append(countSpan);

    if (nextCursor !== null) {
      footer.append(
        this.#buildButton('Load more', {
          variant: 'secondary',
          compact: true,
          busy: loading,
          busyLabel: 'Loading...',
          onClick: onLoadMore,
        }),
      );
    }
    return footer;
  }

  /**
   * @returns {Record<string, string>}
   */
  static #buildEmptyModelsDraft() {
    const models = {};
    for (const slot of InspectorDrawer.#ModelSlots) {
      models[slot.key] = InspectorDrawer.#EmptyText;
    }
    return models;
  }

  /**
   * @param {object} settings
   * @returns {void}
   */
  #hydrateGlobalNonModelDraft(settings) {
    const nextSceneStyleProfiles = {};
    for (const styleOpt of SceneStyleOptions) {
      nextSceneStyleProfiles[styleOpt.value] = ProseDialOptions.normalizeSceneStyleProfile(
        styleOpt,
        settings.sceneStyleProfiles,
        settings.sceneStyles,
      );
    }
    this.#settingsData.draft.sceneStyleProfiles = nextSceneStyleProfiles;
    this.#settingsData.draft.publicOdds = String(settings.publicOdds);
    this.#settingsData.draft.privateOdds = String(settings.privateOdds);
    this.#settingsData.draft.scribeInterval = String(settings.scribeInterval);
    this.#settingsData.draft.bookPassInterval = String(
      settings.bookPassInterval ?? InspectorDrawer.#DefaultBookPassInterval,
    );
    this.#settingsData.draft.maxRepliesPerCharacter = String(settings.maxRepliesPerCharacter);
    this.#settingsData.draft.replyReserve = String(settings.replyReserve);
    this.#settingsData.draft.brainRoundTurns = String(settings.brainRoundTurns);
    this.#settingsData.draft.brainRoundAutoApply = settings.brainRoundAutoApply !== false;
    this.#settingsData.draft.soloDirectorHistoryTurns = String(
      settings.soloDirectorHistoryTurns ?? InspectorDrawer.#DefaultSoloDirectorHistoryTurns,
    );
    this.#settingsData.draft.pedantEnabled = settings.pedantEnabled;
    this.#settingsData.draft.dailyWarnUsd = settings.dailyWarnUsd === null
      ? InspectorDrawer.#EmptyText
      : String(settings.dailyWarnUsd);
    this.#settingsData.draft.avatarImageModel = typeof settings.avatarImageModel === InspectorDrawer.#BookConceal.StringType
      ? settings.avatarImageModel
      : InspectorDrawer.#EmptyText;
    this.#settingsData.draft.sceneImageModel = typeof settings.sceneImageModel === InspectorDrawer.#BookConceal.StringType
      ? settings.sceneImageModel
      : InspectorDrawer.#EmptyText;
    this.#settingsData.draft.imageModeration = typeof settings.imageModeration === InspectorDrawer.#BookConceal.StringType
      ? settings.imageModeration
      : ImageProviderOptionView.DefaultOptionValue;
    this.#settingsData.draft.imageSafetyTolerance = Number.isInteger(settings.imageSafetyTolerance)
      ? String(settings.imageSafetyTolerance)
      : ImageProviderOptionView.DefaultOptionValue;
    this.#settingsData.draft.openRouterApiKey = InspectorDrawer.#EmptyText;
  }

  /**
   * @returns {void}
   */
  #hydrateGlobalModelDraft() {
    const serverSettings = this.#settingsData.serverSettings;
    const serverModels = serverSettings?.models;
    if (serverModels !== null && typeof serverModels === 'object') {
      for (const slot of InspectorDrawer.#ModelSlots) {
        this.#settingsData.globalDraft.models[slot.key] = typeof serverModels[slot.key] === 'string'
          ? serverModels[slot.key]
          : InspectorDrawer.#EmptyText;
      }
    } else {
      this.#settingsData.globalDraft.models = InspectorDrawer.#buildEmptyModelsDraft();
    }
    this.#settingsData.globalDraft.sampling = InspectorDrawer.#buildSamplingDraft(serverSettings?.sampling);
  }

  /**
   * @returns {void}
   */
  #hydrateCampaignProseDialsDraft() {
    this.#settingsData.proseDialsDraft = ProseDialOptions.normalizeDialValues(this.#campaign);
  }

  /**
   * @returns {void}
   */
  #hydrateCampaignModelDraft() {
    const campaignModels = this.#campaign?.models;
    const serverModels = this.#settingsData.serverSettings?.models;
    for (const slot of InspectorDrawer.#ModelSlots) {
      const campaignValue = campaignModels !== null && typeof campaignModels === 'object' && typeof campaignModels[slot.key] === 'string'
        ? campaignModels[slot.key]
        : null;
      const serverValue = serverModels !== null && typeof serverModels === 'object' && typeof serverModels[slot.key] === 'string'
        ? serverModels[slot.key]
        : InspectorDrawer.#EmptyText;
      this.#settingsData.draft.models[slot.key] = campaignValue !== null ? campaignValue : serverValue;
    }
    this.#settingsData.draft.sampling = InspectorDrawer.#buildSamplingDraft(
      this.#campaign?.sampling,
      this.#settingsData.serverSettings?.sampling,
    );
    this.#settingsData.prefilledDefaults = false;
  }

  /**
   * @param {object} settings
   * @returns {void}
   */
  #hydrateNoCampaignModelDraft(settings) {
    const serverModels = settings?.models;
    for (const slot of InspectorDrawer.#ModelSlots) {
      this.#settingsData.draft.models[slot.key] = serverModels !== null && typeof serverModels === 'object' && typeof serverModels[slot.key] === 'string'
        ? serverModels[slot.key]
        : InspectorDrawer.#EmptyText;
    }
    this.#settingsData.draft.sampling = InspectorDrawer.#buildSamplingDraft(settings?.sampling);
    this.#applyBlankModelDefaults();
  }

  /**
   * @returns {void}
   */
  #exitGlobalDefaultsEditor() {
    this.#settingsData.globalDraftDirty = false;
    this.#hydrateGlobalModelDraft();
    this.#settingsData.editingGlobalDefaults = false;
    this.#settingsData.error = InspectorDrawer.#EmptyText;
    this.#setSettingsSuccess(InspectorDrawer.#EmptyText);
    this.render();
  }

  /**
   * @param {{targetForm: HTMLElement, catalogBar: HTMLElement, targetModels: Record<string, string>, targetSampling: Record<string, {temperature: string, minP: string, frequencyPenalty: string, presencePenalty: string, reasoning: string}>, busy: boolean, isCampaignMode?: boolean, onDirty?: (() => void) | null}} options
   * @returns {void}
   */
  #renderModelAndSamplingFields({
    targetForm,
    catalogBar,
    targetModels,
    targetSampling,
    busy,
    isCampaignMode = false,
    onDirty = null,
  }) {
    const catalog = this.#settingsData.modelCatalog;
    const filterInput = this.#documentRef.createElement(InspectorDrawer.#SettingsText.InputTag);
    filterInput.id = InspectorDrawer.#SettingsText.ModelFilterId;
    filterInput.type = InspectorDrawer.#SettingsText.SearchType;
    filterInput.className = InspectorDrawer.#SettingsText.ControlClass;
    filterInput.placeholder = InspectorDrawer.#FilterPlaceholder;
    filterInput.value = this.#settingsData.modelFilter;
    filterInput.disabled = busy;
    catalogBar.append(this.#buildField(InspectorDrawer.#SettingsText.ModelFilterLabel, filterInput));

    const catalogStatusText = ModelCatalogView.statusText(catalog, this.#settingsData.modelCatalogLoading);
    if (catalogStatusText.length > InspectorDrawer.#SettingsNumbers.Zero) {
      const catalogStatus = this.#documentRef.createElement(InspectorDrawer.#SettingsText.DivTag);
      catalogStatus.className = InspectorDrawer.#SettingsText.CatalogStatusClass;
      catalogStatus.textContent = catalogStatusText;
      catalogBar.append(catalogStatus);
    }

    if (this.#settingsData.modelCatalogError.length > InspectorDrawer.#SettingsNumbers.Zero) {
      catalogBar.append(
        this.#buildAlert(this.#settingsData.modelCatalogError, InspectorDrawer.#SettingsText.DangerLevel, () => {
          this.#settingsData.modelCatalogError = InspectorDrawer.#EmptyText;
          this.#renderKeepingFocus();
        }),
      );
    }
    if (
      typeof catalog?.warning === 'string' &&
      catalog.warning.length > InspectorDrawer.#SettingsNumbers.Zero &&
      catalog.warning !== this.#settingsData.dismissedCatalogWarning
    ) {
      catalogBar.append(
        this.#buildAlert(catalog.warning, InspectorDrawer.#SettingsText.WarningLevel, () => {
          this.#settingsData.dismissedCatalogWarning = catalog.warning;
          this.#renderKeepingFocus();
        }),
      );
    }
    targetForm.append(catalogBar);

    const slotPickers = [];
    const optionalPlaceholder = isCampaignMode
      ? InspectorDrawer.#SettingsText.OptionalCampaignPlaceholder
      : InspectorDrawer.#SettingsText.OptionalGlobalPlaceholder;
    for (const slot of InspectorDrawer.#ModelSlots) {
      const isOptionalSlot = slot.optional === true;
      const emptyOptionText = isOptionalSlot ? optionalPlaceholder : ModelCatalogView.SelectPlaceholder;
      const slotGroup = this.#documentRef.createElement(InspectorDrawer.#SettingsText.DivTag);
      slotGroup.className = InspectorDrawer.#SettingsText.SlotGroupClass;

      const slotInput = this.#documentRef.createElement(InspectorDrawer.#SettingsText.InputTag);
      slotInput.id = `${InspectorDrawer.#SettingsText.ModelInputIdPrefix}${slot.key}`;
      slotInput.type = InspectorDrawer.#SettingsText.TextType;
      slotInput.className = InspectorDrawer.#SettingsText.ControlClass;
      slotInput.placeholder = isOptionalSlot ? optionalPlaceholder : InspectorDrawer.#SettingsText.ModelPlaceholder;
      slotInput.value = targetModels[slot.key];
      slotInput.disabled = busy;

      const slotSelect = this.#documentRef.createElement(InspectorDrawer.#SettingsText.SelectTag);
      slotSelect.id = `${InspectorDrawer.#SettingsText.ModelPickerIdPrefix}${slot.key}`;
      slotSelect.className = InspectorDrawer.#SettingsText.PickerClass;
      slotSelect.setAttribute(
        InspectorDrawer.#SettingsText.AriaLabelAttr,
        `${slot.label}${InspectorDrawer.#SettingsText.QuickPickSuffix}`,
      );
      slotSelect.disabled = busy;
      this.#populateModelSelect(slotSelect, targetModels[slot.key], this.#settingsData.modelFilter, {
        emptyOptionText,
      });

      slotInput.addEventListener(InspectorDrawer.#SettingsText.InputEvent, () => {
        targetModels[slot.key] = slotInput.value;
        onDirty?.();
        this.#populateModelSelect(slotSelect, targetModels[slot.key], this.#settingsData.modelFilter, {
          emptyOptionText,
        });
      });

      slotSelect.addEventListener(InspectorDrawer.#SettingsText.ChangeEvent, () => {
        if (slotSelect.value.length > InspectorDrawer.#SettingsNumbers.Zero || isOptionalSlot) {
          targetModels[slot.key] = slotSelect.value;
          slotInput.value = slotSelect.value;
          onDirty?.();
        }
      });

      const samplingGrid = this.#documentRef.createElement(InspectorDrawer.#SettingsText.DivTag);
      samplingGrid.className = InspectorDrawer.#SamplingLabels.GridClass;

      for (const spec of InspectorDrawer.#NumericSamplingSpecs) {
        const numericInput = this.#buildSamplingInput({
          id: `${spec.idPrefix}${slot.key}`,
          min: spec.min,
          max: spec.max,
          step: spec.step,
          placeholder: spec.placeholder,
          value: targetSampling[slot.key][spec.field],
          disabled: busy,
          /**
           * @param {string} nextValue
           * @returns {void}
           */
          onInput: (nextValue) => {
            targetSampling[slot.key][spec.field] = nextValue;
            onDirty?.();
          },
        });
        samplingGrid.append(this.#buildField(spec.label, numericInput));
      }

      const reasoningSelect = this.#documentRef.createElement(InspectorDrawer.#SamplingLabels.SelectTag);
      reasoningSelect.id = `${InspectorDrawer.#SamplingInputIdPrefix.Reasoning}${slot.key}`;
      reasoningSelect.className = InspectorDrawer.#SamplingLabels.ControlClass;
      reasoningSelect.disabled = busy;
      for (const optionDef of InspectorDrawer.#ReasoningOptions) {
        const optionEl = this.#documentRef.createElement(InspectorDrawer.#SamplingLabels.OptionTag);
        optionEl.value = optionDef.value;
        optionEl.textContent = optionDef.label;
        reasoningSelect.append(optionEl);
      }
      reasoningSelect.value = targetSampling[slot.key][InspectorDrawer.#SamplingFields.Reasoning];
      reasoningSelect.addEventListener(InspectorDrawer.#SamplingLabels.ChangeEvent, () => {
        targetSampling[slot.key][InspectorDrawer.#SamplingFields.Reasoning] = reasoningSelect.value;
        onDirty?.();
      });
      samplingGrid.append(this.#buildField(InspectorDrawer.#SamplingLabels.Reasoning, reasoningSelect));

      slotGroup.append(this.#buildField(slot.label, slotInput), slotSelect, samplingGrid);
      targetForm.append(slotGroup);
      slotPickers.push({ slotKey: slot.key, selectElement: slotSelect, emptyOptionText });
    }

    filterInput.addEventListener(InspectorDrawer.#SettingsText.InputEvent, () => {
      this.#settingsData.modelFilter = filterInput.value;
      for (const picker of slotPickers) {
        this.#populateModelSelect(
          picker.selectElement,
          targetModels[picker.slotKey],
          this.#settingsData.modelFilter,
          { emptyOptionText: picker.emptyOptionText },
        );
      }
      const avatarSelect = targetForm.querySelector(`#${InspectorDrawer.#AvatarSettings.SelectId}`);
      if (avatarSelect !== null) {
        this.#populateModelSelect(
          avatarSelect,
          this.#settingsData.draft.avatarImageModel,
          this.#settingsData.modelFilter,
          {
            emptyOptionText: InspectorDrawer.#AvatarSettings.EmptyOption,
            imageCapableOnly: true,
          },
        );
      }
      const sceneSelect = targetForm.querySelector(`#${InspectorDrawer.#AvatarSettings.SceneSelectId}`);
      if (sceneSelect !== null) {
        this.#populateModelSelect(
          sceneSelect,
          this.#settingsData.draft.sceneImageModel,
          this.#settingsData.modelFilter,
          {
            emptyOptionText: InspectorDrawer.#AvatarSettings.EmptyOption,
            imageCapableOnly: true,
            preferImageInput: true,
            includeInputRefBadge: true,
          },
        );
      }
    });
  }

  /**
   * @param {Record<string, {temperature: string, minP: string, frequencyPenalty: string, presencePenalty: string, reasoning: string}>} samplingDraft
   * @returns {{ok: boolean, sampling: Record<string, {temperature: number | null, minP: number | null, frequencyPenalty: number | null, presencePenalty: number | null, reasoning: string}>, error: string}}
   */
  #parseSamplingDraft(samplingDraft) {
    const sampling = {};
    for (const slot of InspectorDrawer.#ModelSlots) {
      const slotDraft = samplingDraft[slot.key];
      const slotSampling = {};
      for (const spec of InspectorDrawer.#NumericSamplingSpecs) {
        const parsed = InspectorDrawer.#parseSamplingInput(
          slotDraft[spec.field],
          slot.label,
          spec.label,
          spec.min,
          spec.max,
        );
        if (!parsed.ok) {
          return { ok: false, sampling: {}, error: parsed.error };
        }
        slotSampling[spec.field] = parsed.value;
      }
      const rawReasoning = slotDraft[InspectorDrawer.#SamplingFields.Reasoning];
      if (typeof rawReasoning !== 'string' || !InspectorDrawer.#ReasoningValueSet.has(rawReasoning)) {
        return {
          ok: false,
          sampling: {},
          error: `${slot.label}${InspectorDrawer.#SamplingLabels.ReasoningInvalidSuffix}`,
        };
      }
      slotSampling[InspectorDrawer.#SamplingFields.Reasoning] = rawReasoning;
      sampling[slot.key] = slotSampling;
    }
    return { ok: true, sampling, error: InspectorDrawer.#EmptyText };
  }

  /**
   * @param {HTMLElement} settingsForm
   * @returns {void}
   */
  #appendSettingsAlerts(settingsForm) {
    if (this.#settingsData.error.length > InspectorDrawer.#SettingsNumbers.Zero) {
      settingsForm.append(
        this.#buildAlert(this.#settingsData.error, InspectorDrawer.#SettingsText.DangerLevel, () => {
          this.#settingsData.error = InspectorDrawer.#EmptyText;
          this.#renderKeepingFocus();
        }),
      );
    }
    if (this.#settingsData.success.length > InspectorDrawer.#SettingsNumbers.Zero) {
      settingsForm.append(
        this.#buildAlert(this.#settingsData.success, InspectorDrawer.#SettingsText.SuccessLevel, () => {
          this.#setSettingsSuccess(InspectorDrawer.#EmptyText);
          this.#renderKeepingFocus();
        }),
      );
    }
    for (let warningIndex = InspectorDrawer.#SettingsNumbers.Zero; warningIndex < this.#settingsData.warnings.length; warningIndex += InspectorDrawer.#MemoryBookPass.One) {
      const settingsWarning = this.#settingsData.warnings[warningIndex];
      const warningAlert = this.#buildAlert(settingsWarning, InspectorDrawer.#SettingsText.WarningLevel, () => {
        this.#settingsData.warnings = this.#settingsData.warnings.filter(
          (entry, candidateIndex) => candidateIndex !== warningIndex,
        );
        this.#renderKeepingFocus();
      });
      settingsForm.append(warningAlert);
      if (this.#firstWarningElement === null) {
        this.#firstWarningElement = warningAlert;
      }
    }
  }

  /**
   * @returns {void}
   */
  #applyBlankModelDefaults() {
    if (this.#campaign !== null) {
      this.#settingsData.prefilledDefaults = false;
      return;
    }
    const defaults = this.#settingsData.modelCatalog?.defaults;
    const serverModels = this.#settingsData.serverSettings?.models;
    if (!defaults || !serverModels) {
      this.#settingsData.prefilledDefaults = false;
      return;
    }
    let filledAny = false;
    for (const slot of InspectorDrawer.#ModelSlots) {
      if (slot.optional === true) {
        continue;
      }
      const serverValue = typeof serverModels[slot.key] === 'string' ? serverModels[slot.key].trim() : InspectorDrawer.#EmptyText;
      const currentDraft = typeof this.#settingsData.draft.models[slot.key] === 'string'
        ? this.#settingsData.draft.models[slot.key].trim()
        : InspectorDrawer.#EmptyText;
      const defaultValue = typeof defaults[slot.key] === 'string' ? defaults[slot.key].trim() : InspectorDrawer.#EmptyText;
      if (
        serverValue.length === InspectorDrawer.#SettingsNumbers.Zero &&
        currentDraft.length === InspectorDrawer.#SettingsNumbers.Zero &&
        defaultValue.length > InspectorDrawer.#SettingsNumbers.Zero
      ) {
        this.#settingsData.draft.models[slot.key] = defaultValue;
        filledAny = true;
      }
    }
    const stillMissingInServer = InspectorDrawer.#ModelSlots.some((slot) => {
      if (slot.optional === true) {
        return false;
      }
      const serverValue = typeof serverModels[slot.key] === 'string' ? serverModels[slot.key].trim() : InspectorDrawer.#EmptyText;
      return serverValue.length === InspectorDrawer.#SettingsNumbers.Zero;
    });
    this.#settingsData.prefilledDefaults = filledAny || stillMissingInServer;
  }

  /**
   * @param {HTMLSelectElement} selectElement
   * @param {string} currentValue
   * @param {string} filterQuery
   * @param {{emptyOptionText?: string, imageCapableOnly?: boolean, preferImageInput?: boolean, includeInputRefBadge?: boolean}} [options]
   * @returns {void}
   */
  #populateModelSelect(
    selectElement,
    currentValue,
    filterQuery,
    {
      emptyOptionText = ModelCatalogView.SelectPlaceholder,
      imageCapableOnly = false,
      preferImageInput = false,
      includeInputRefBadge = false,
    } = {},
  ) {
    ModelCatalogView.populateSelect({
      documentRef: this.#documentRef,
      selectElement,
      catalog: this.#settingsData.modelCatalog,
      currentValue,
      filterQuery,
      emptyOptionText,
      hiddenOptionText: ModelCatalogView.SelectPlaceholder,
      excludeImageOnly: !imageCapableOnly,
      imageCapableOnly,
      preferImageInput,
      includeInputRefBadge,
    });
  }

  /**
   * @returns {void}
   */
  #renderCatalogUpdate() {
    const refreshReturn = FocusKeeper.takeRefreshReturn({
      isLoading: this.#settingsData.modelCatalogLoading,
      isPending: this.#settingsData.refreshFocusPending,
      refreshButtonId: InspectorDrawer.#RefreshButtonId,
    });
    this.#settingsData.refreshFocusPending = refreshReturn.isPending;
    if (this.getActiveTab() !== InspectorDrawer.#SettingsTabId) {
      return;
    }
    FocusKeeper.keep({
      documentRef: this.#documentRef,
      containerElement: this.#drawerElement,
      scrollSelector: InspectorDrawer.#ScrollSelector,
      renderFn: () => {
        this.render();
      },
      returnFocusId: refreshReturn.returnFocusId,
    });
  }

  /**
   * @param {object | null} campaign
   * @returns {void}
   */
  #hydrateSceneDraftFromCampaign(campaign) {
    const scene = campaign?.sceneState ?? null;
    const validBusy = InspectorDrawer.#SceneBusyValueSet.has(scene?.busyLevel)
      ? scene.busyLevel
      : InspectorDrawer.#EmptyText;
    const validSetting = InspectorDrawer.#SceneSettingValueSet.has(scene?.setting)
      ? scene.setting
      : InspectorDrawer.#EmptyText;
    const rawFacts = Array.isArray(scene?.facts) ? scene.facts : [];
    const presentSet = new Set(Array.isArray(scene?.presentIds) ? scene.presentIds : []);
    const remoteSet = new Set(Array.isArray(scene?.remoteIds) ? scene.remoteIds : []);
    const castPresence = new Map();
    for (const character of this.#sceneCast) {
      if (presentSet.has(character.id)) {
        castPresence.set(character.id, InspectorDrawer.#PresentMode.value);
      } else if (remoteSet.has(character.id)) {
        castPresence.set(character.id, InspectorDrawer.#RemoteMode.value);
      } else {
        castPresence.set(character.id, InspectorDrawer.#AbsentMode.value);
      }
    }
    const npcPresence = new Map();
    const npcInitialPresence = new Map();
    for (const npc of this.#collectLoadedEncounterNpcs()) {
      if (typeof npc.id === InspectorDrawer.#SceneParticipants.StringType && !npcPresence.has(npc.id)) {
        const currentPresence = EncountersTab.presenceOf(npc);
        npcPresence.set(npc.id, currentPresence);
        npcInitialPresence.set(npc.id, currentPresence);
      }
    }
    this.#sceneDraft = {
      location: typeof scene?.location === InspectorDrawer.#SceneParticipants.StringType ? scene.location : InspectorDrawer.#EmptyText,
      day: Number.isInteger(scene?.day) ? String(scene.day) : InspectorDrawer.#SceneFields.DefaultDay,
      timeLabel: TimeOfDayOptions.labelOrDefault(scene?.timeLabel),
      sceneType: scene?.sceneType === InspectorDrawer.#SceneFields.PrivateType
        ? InspectorDrawer.#SceneFields.PrivateType
        : InspectorDrawer.#SceneFields.PublicType,
      busyLevel: validBusy,
      setting: validSetting,
      dayOfWeek: typeof scene?.dayOfWeek === InspectorDrawer.#SceneParticipants.StringType ? scene.dayOfWeek : InspectorDrawer.#EmptyText,
      facts: rawFacts.map((factEntry) => ({
        key: typeof factEntry?.key === InspectorDrawer.#SceneParticipants.StringType ? factEntry.key : InspectorDrawer.#EmptyText,
        text: typeof factEntry?.text === InspectorDrawer.#SceneParticipants.StringType ? factEntry.text : InspectorDrawer.#EmptyText,
      })),
      castPresence,
      npcPresence,
      npcInitialPresence,
    };
  }

  /**
   * @returns {void}
   */
  #resetQuickAddNpcState() {
    this.#quickAddNpcOpen = false;
    this.#quickAddNpcSaving = false;
    this.#quickAddNpcError = InspectorDrawer.#EmptyText;
    this.#quickAddNpcNameInvalid = false;
    this.#quickAddNpcDraft = {
      name: InspectorDrawer.#EmptyText,
      role: InspectorDrawer.#EmptyText,
      appearance: InspectorDrawer.#EmptyText,
      presence: EncountersTab.Presence.Active,
    };
  }

  /**
   * @param {Array<object>} npcs
   * @returns {void}
   */
  #mergeMissingDraftNpcPresence(npcs) {
    for (const npc of npcs) {
      if (
        npc !== null &&
        typeof npc === InspectorDrawer.#SceneParticipants.ObjectType &&
        typeof npc.id === InspectorDrawer.#SceneParticipants.StringType
      ) {
        const npcPresence = EncountersTab.presenceOf(npc);
        if (!this.#sceneDraft.npcInitialPresence.has(npc.id)) {
          this.#sceneDraft.npcInitialPresence.set(npc.id, npcPresence);
        }
        if (!this.#sceneDraft.npcPresence.has(npc.id)) {
          this.#sceneDraft.npcPresence.set(npc.id, npcPresence);
        }
      }
    }
  }

  /**
   * @returns {Array<object>}
   */
  #collectLoadedEncounterNpcs() {
    const combined = [];
    const seenIds = new Set();
    for (const npc of [
      ...this.#liveActiveEncounterNpcs,
      ...this.#liveRemoteEncounterNpcs,
      ...this.#liveDepartedEncounterNpcs,
    ]) {
      if (npc === null || typeof npc !== InspectorDrawer.#SceneParticipants.ObjectType) {
        continue;
      }
      if (typeof npc.id === InspectorDrawer.#SceneParticipants.StringType) {
        if (seenIds.has(npc.id)) {
          continue;
        }
        seenIds.add(npc.id);
      }
      combined.push(npc);
    }
    return combined;
  }

  /**
   * @param {string} buttonId
   * @returns {HTMLElement}
   */
  #buildDepartedLoadMoreRow(buttonId) {
    const participantsCfg = InspectorDrawer.#SceneParticipants;
    const footer = this.#documentRef.createElement(InspectorDrawer.#SceneFields.DivTag);
    footer.className = participantsCfg.PagerFooterClass;

    const countSpan = this.#documentRef.createElement(InspectorDrawer.#SceneFields.SpanTag);
    countSpan.className = participantsCfg.ItemMetaClass;
    countSpan.textContent = `${participantsCfg.ShowingPrefix}${this.#liveDepartedEncounterNpcs.length}${participantsCfg.ShowingOf}${this.#liveDepartedEncounterNpcsTotal}${participantsCfg.ShowingDepartedSuffix}`;
    footer.append(countSpan);

    footer.append(
      this.#buildButton(participantsCfg.LoadMoreLabel, {
        id: buttonId,
        variant: InspectorDrawer.#SceneFields.SecondaryVariant,
        compact: true,
        type: participantsCfg.ButtonType,
        busy: this.#liveDepartedLoadingMore,
        busyLabel: participantsCfg.LoadingLabel,
        onClick: async () => {
          if (this.#liveDepartedLoadingMore || this.#liveDepartedEncounterNpcsNextCursor === null) {
            return;
          }
          const requestSeq = this.#walkOnRequestSeq;
          const afterCursor = this.#liveDepartedEncounterNpcsNextCursor;
          this.#liveDepartedLoadingMore = true;
          this.#renderKeepingFocus(buttonId);
          try {
            await this.#callbacks.onLoadMoreEncounterNpcs({
              presence: EncountersTab.Presence.Departed,
              after: afterCursor,
            });
          } catch (loadError) {
            if (requestSeq === this.#walkOnRequestSeq) {
              this.#sceneError = ErrorText.of(loadError);
            }
          } finally {
            if (requestSeq === this.#walkOnRequestSeq) {
              this.#liveDepartedLoadingMore = false;
              if (this.getActiveTab() === InspectorDrawer.#SceneTabId) {
                this.#renderKeepingFocus(buttonId);
              }
            }
          }
        },
      }),
    );
    return footer;
  }

  /**
   * @param {object} character
   * @param {{containerClass: string, imgClass: string, badgeClass: string}} classes
   * @returns {HTMLElement}
   */
  #buildCharacterAvatar(character, { containerClass, imgClass, badgeClass }) {
    const displayName = typeof character.name === 'string' && character.name.trim().length > 0
      ? character.name.trim()
      : InspectorDrawer.#EmptyText;
    const token = InspectorDrawer.#NowHud.AvatarValidTokens.has(character.avatarToken)
      ? character.avatarToken
      : character.isPlayer === true
        ? InspectorDrawer.#NowHud.AvatarPlayerToken
        : InspectorDrawer.#NowHud.AvatarSlateToken;
    let initials = typeof character.avatarInitials === 'string' && character.avatarInitials.trim().length > 0
      ? character.avatarInitials.trim()
      : InspectorDrawer.#EmptyText;
    if (initials.length === 0) {
      const words = displayName.split(InspectorDrawer.#NowHud.WhitespacePattern);
      initials = words.length >= 2
        ? `${words[0][0]}${words[1][0]}`.toUpperCase()
        : (words[0].slice(0, 2).toUpperCase() || InspectorDrawer.#NowHud.DefaultInitials);
    }

    const slot = this.#documentRef.createElement('span');
    slot.className = containerClass;
    slot.setAttribute('aria-hidden', InspectorDrawer.#SubTabCopy.TrueValue);

    const badge = this.#documentRef.createElement('span');
    badge.className = `${badgeClass} avatar-${token}`;
    badge.setAttribute('aria-hidden', InspectorDrawer.#SubTabCopy.TrueValue);
    badge.textContent = initials;

    const avatarUrl = character.hasAvatar === true && typeof this.#callbacks.avatarUrlBuilder === 'function'
      ? this.#callbacks.avatarUrlBuilder(character.id, character.avatarUpdatedAt ?? null)
      : InspectorDrawer.#EmptyText;
    if (typeof avatarUrl === 'string' && avatarUrl.length > 0) {
      const img = this.#documentRef.createElement('img');
      img.className = imgClass;
      img.src = avatarUrl;
      img.alt = InspectorDrawer.#EmptyText;
      img.setAttribute('aria-hidden', InspectorDrawer.#SubTabCopy.TrueValue);
      img.addEventListener('error', () => {
        slot.replaceChildren(badge);
      });
      slot.append(img);
    } else {
      slot.append(badge);
    }
    return slot;
  }

  /**
   * @param {object} character
   * @param {{currentMode: string, isEnsemble: boolean, presenceModes: ReadonlyArray<{value: string, label: string}>, noteText: string}} options
   * @returns {HTMLElement}
   */
  #buildHereCastRow(character, { currentMode, isEnsemble, presenceModes, noteText }) {
    const row = this.#documentRef.createElement('div');
    row.className = InspectorDrawer.#NowHud.CastRowClass;

    const mainRow = this.#documentRef.createElement('div');
    mainRow.className = 'item-card-row';

    const identity = this.#documentRef.createElement('div');
    identity.className = InspectorDrawer.#NowHud.CastMainClass;
    identity.append(
      this.#buildCharacterAvatar(character, {
        containerClass: InspectorDrawer.#NowHud.AvatarContainerClass,
        imgClass: InspectorDrawer.#NowHud.AvatarImgClass,
        badgeClass: InspectorDrawer.#NowHud.AvatarBadgeClass,
      }),
    );

    const nameBtn = this.#documentRef.createElement('button');
    nameBtn.type = 'button';
    nameBtn.className = InspectorDrawer.#NowHud.CastLinkClass;
    nameBtn.textContent = character.name;
    nameBtn.addEventListener('click', () => {
      if (typeof this.#callbacks.onOpenCharacterSheet === 'function') {
        this.#callbacks.onOpenCharacterSheet(character.id, nameBtn);
      }
    });
    identity.append(nameBtn);
    if (character.isPlayer) {
      identity.append(this.#buildBadge('Player', 'is-warning'));
    } else {
      identity.append(this.#buildBadge(character.tier === 'recurring' ? 'Recurring' : 'Main'));
    }
    mainRow.append(identity);

    if (isEnsemble && character.archived !== true && typeof this.#callbacks.onSetPresence === 'function') {
      const isCharBusy = this.#presenceBusyId === character.id;
      const pills = this.#documentRef.createElement('div');
      pills.className = 'pill-group';
      for (const modeOpt of presenceModes) {
        const pill = this.#documentRef.createElement('button');
        pill.id = `${InspectorDrawer.#ScenePresenceIdPrefix}${character.id}-${modeOpt.value}`;
        pill.type = 'button';
        const activeClass = currentMode === modeOpt.value ? ' is-active' : '';
        const loadingClass = isCharBusy ? ' is-loading' : '';
        pill.className = `pill-btn${activeClass}${loadingClass}`;
        pill.disabled = isCharBusy;
        pill.textContent = modeOpt.label;
        pill.addEventListener('click', async () => {
          if (this.#presenceBusyId !== null || currentMode === modeOpt.value) {
            return;
          }
          const requestSeq = this.#presenceRequestSeq;
          this.#presenceBusyId = character.id;
          this.#sceneError = InspectorDrawer.#EmptyText;
          this.#renderKeepingFocus(pill.id);
          try {
            await this.#callbacks.onSetPresence(character.id, modeOpt.value);
          } catch (presenceError) {
            if (requestSeq === this.#presenceRequestSeq) {
              this.#sceneError = ErrorText.of(presenceError);
            }
          } finally {
            if (requestSeq === this.#presenceRequestSeq) {
              this.#presenceBusyId = null;
              if (this.getActiveTab() === InspectorDrawer.#SceneTabId) {
                this.#renderKeepingFocus(pill.id);
              }
            }
          }
        });
        pills.append(pill);
      }
      mainRow.append(pills);
    }

    row.append(mainRow);
    if (noteText.length > 0) {
      const noteEl = this.#documentRef.createElement('div');
      noteEl.className = 'item-meta';
      noteEl.textContent = `Off-screen: ${noteText}`;
      row.append(noteEl);
    }
    return row;
  }

  /**
   * @param {HTMLElement} container
   * @param {{mergedIntoCharacterId?: string | null}} npc
   * @returns {void}
   */
  #appendMergedNote(container, npc) {
    const mergedLabel = EncountersTab.mergedLabel(npc, this.#sceneCast);
    if (mergedLabel === null) {
      return;
    }
    const note = this.#documentRef.createElement(InspectorDrawer.#SceneFields.DivTag);
    note.className = InspectorDrawer.#SceneParticipants.ItemMetaClass;
    note.textContent = mergedLabel;
    container.append(note);
  }

  /**
   * @param {{id?: unknown, name?: unknown, handle?: unknown, role?: unknown, status?: unknown, mergedIntoCharacterId?: string | null} | null | undefined} npc
   * @param {{currentPresence: string, suffix: string, showMeta: boolean}} options
   * @returns {HTMLElement | null}
   */
  #buildHereWalkOnRow(npc, { currentPresence, suffix, showMeta }) {
    const participantsCfg = InspectorDrawer.#SceneParticipants;
    if (npc === null || typeof npc !== participantsCfg.ObjectType) {
      return null;
    }
    const npcName = typeof npc.name === participantsCfg.StringType ? npc.name.trim() : InspectorDrawer.#EmptyText;
    const npcHandle = typeof npc.handle === participantsCfg.StringType ? npc.handle.trim() : InspectorDrawer.#EmptyText;
    const chipLabel = npcName.length > InspectorDrawer.#SettingsNumbers.Zero ? npcName : npcHandle;
    if (chipLabel.length === InspectorDrawer.#SettingsNumbers.Zero) {
      return null;
    }
    const walkOnRow = this.#documentRef.createElement(InspectorDrawer.#SceneFields.DivTag);
    walkOnRow.className = InspectorDrawer.#NowHud.CastRowClass;

    const mainRow = this.#documentRef.createElement(InspectorDrawer.#SceneFields.DivTag);
    mainRow.className = participantsCfg.ItemCardRowClass;

    const walkOnMain = this.#documentRef.createElement(InspectorDrawer.#SceneFields.DivTag);
    walkOnMain.className = InspectorDrawer.#NowHud.CastMainClass;
    walkOnMain.append(this.#buildBadge(`${chipLabel}${suffix}`));
    const walkOnPill = this.#documentRef.createElement(InspectorDrawer.#SceneFields.SpanTag);
    walkOnPill.className = InspectorDrawer.#NowHud.WalkOnPillClass;
    walkOnPill.textContent = InspectorDrawer.#NowHud.WalkOnLabel;
    walkOnMain.append(walkOnPill);
    mainRow.append(walkOnMain);

    const npcId = typeof npc.id === participantsCfg.StringType ? npc.id : InspectorDrawer.#EmptyText;
    if (EncountersTab.isMerged(npc)) {
      this.#appendMergedNote(mainRow, npc);
    } else if (
      npcId.length > InspectorDrawer.#SettingsNumbers.Zero &&
      typeof this.#callbacks.onUpdateEncounterNpc === participantsCfg.FunctionType
    ) {
      const isWalkOnBusy = this.#walkOnBusyId === npcId;
      const pills = this.#documentRef.createElement(InspectorDrawer.#SceneFields.DivTag);
      pills.className = participantsCfg.PillGroupClass;
      const targetOptions = participantsCfg.NpcPresenceOptions.filter(
        (presenceOpt) => presenceOpt.value !== currentPresence,
      );
      for (const presenceOpt of targetOptions) {
        const pill = this.#documentRef.createElement(participantsCfg.ButtonTag);
        pill.id = `${participantsCfg.WalkOnPresenceIdPrefix}${npcId}-${presenceOpt.value}`;
        pill.type = participantsCfg.ButtonType;
        pill.className = isWalkOnBusy ? participantsCfg.PillBtnLoadingClass : participantsCfg.PillBtnClass;
        pill.disabled = isWalkOnBusy;
        pill.textContent = presenceOpt.label;
        pill.addEventListener(participantsCfg.ClickEvent, async () => {
          if (this.#walkOnBusyId !== null) {
            return;
          }
          const requestSeq = this.#walkOnRequestSeq;
          this.#walkOnBusyId = npcId;
          this.#sceneError = InspectorDrawer.#EmptyText;
          this.#renderKeepingFocus(pill.id);
          try {
            await this.#callbacks.onUpdateEncounterNpc(npcId, { presence: presenceOpt.value });
          } catch (walkOnError) {
            if (requestSeq === this.#walkOnRequestSeq) {
              this.#sceneError = ErrorText.of(walkOnError);
            }
          } finally {
            if (requestSeq === this.#walkOnRequestSeq) {
              this.#walkOnBusyId = null;
              if (this.getActiveTab() === InspectorDrawer.#SceneTabId) {
                this.#renderKeepingFocus(pill.id);
              }
            }
          }
        });
        pills.append(pill);
      }
      mainRow.append(pills);
    }

    walkOnRow.append(mainRow);

    if (showMeta) {
      const metaParts = [];
      const roleText = typeof npc.role === participantsCfg.StringType ? npc.role.trim() : InspectorDrawer.#EmptyText;
      const statusText = typeof npc.status === participantsCfg.StringType ? npc.status.trim() : InspectorDrawer.#EmptyText;
      if (roleText.length > InspectorDrawer.#SettingsNumbers.Zero) {
        metaParts.push(roleText);
      }
      if (statusText.length > InspectorDrawer.#SettingsNumbers.Zero) {
        metaParts.push(statusText);
      }
      if (metaParts.length > InspectorDrawer.#SettingsNumbers.Zero) {
        const metaEl = this.#documentRef.createElement(InspectorDrawer.#SceneFields.DivTag);
        metaEl.className = participantsCfg.ItemMetaClass;
        metaEl.textContent = metaParts.join(InspectorDrawer.#NowHud.DotSep);
        walkOnRow.append(metaEl);
      }
    }

    return walkOnRow;
  }

  /**
   * @param {unknown} value
   * @returns {string}
   */
  #trimFindingText(value) {
    return typeof value === InspectorDrawer.#Findings.StringType
      ? value.trim()
      : InspectorDrawer.#EmptyText;
  }

  /**
   * @param {HTMLElement} card
   * @param {string} titleText
   * @returns {void}
   */
  #appendFindingTitle(card, titleText) {
    const findingsCopy = InspectorDrawer.#Findings;
    const titleEl = this.#documentRef.createElement(findingsCopy.DivTag);
    titleEl.className = findingsCopy.ItemTitleClass;
    titleEl.textContent = titleText;
    card.append(titleEl);
  }

  /**
   * @param {HTMLElement} card
   * @param {string} bookText
   * @param {string} quote
   * @param {string} [turnExcerpt]
   * @param {string} [turnSpeaker]
   * @returns {void}
   */
  #appendFindingDetails(
    card,
    bookText,
    quote,
    turnExcerpt = InspectorDrawer.#EmptyText,
    turnSpeaker = InspectorDrawer.#EmptyText,
  ) {
    const findingsCopy = InspectorDrawer.#Findings;
    if (bookText.length > findingsCopy.Zero) {
      const bookEl = this.#documentRef.createElement(findingsCopy.DivTag);
      bookEl.className = findingsCopy.ItemMetaClass;
      bookEl.textContent = `${findingsCopy.BookPrefix}${bookText}`;
      card.append(bookEl);
    }
    const hasExcerpt = turnExcerpt.length > findingsCopy.Zero;
    const storyText = hasExcerpt ? turnExcerpt : quote;
    if (storyText.length > findingsCopy.Zero) {
      const storyEl = this.#documentRef.createElement(findingsCopy.DivTag);
      storyEl.className = hasExcerpt ? findingsCopy.ExcerptClass : findingsCopy.ItemMetaClass;
      storyEl.textContent = hasExcerpt && turnSpeaker.length > findingsCopy.Zero
        ? `${findingsCopy.StorySpeakerPrefix}${turnSpeaker}${findingsCopy.StorySpeakerSuffix}${storyText}`
        : `${findingsCopy.StoryPrefix}${storyText}`;
      card.append(storyEl);
    }
  }

  /**
   * @param {object} finding
   * @returns {string}
   */
  #getFindingReplacementValue(finding) {
    if (this.#findingsData.replacements.has(finding.id)) {
      return this.#findingsData.replacements.get(finding.id);
    }
    return typeof finding.quote === InspectorDrawer.#Findings.StringType
      ? finding.quote
      : InspectorDrawer.#EmptyText;
  }

  /**
   * @param {object} finding
   * @param {string} placeholder
   * @param {boolean} isResolving
   * @param {(() => void) | null} [onInput]
   * @returns {HTMLInputElement}
   */
  #buildFindingReplacementInput(finding, placeholder, isResolving, onInput = null) {
    const findingsCopy = InspectorDrawer.#Findings;
    const replacementInput = this.#documentRef.createElement(findingsCopy.InputTag);
    replacementInput.id = `${findingsCopy.ReplacementInputIdPrefix}${finding.id}`;
    replacementInput.type = findingsCopy.InputTypeText;
    replacementInput.className = findingsCopy.FieldControlClass;
    replacementInput.value = this.#getFindingReplacementValue(finding);
    replacementInput.placeholder = placeholder;
    replacementInput.disabled = isResolving;
    replacementInput.addEventListener(findingsCopy.InputEvent, () => {
      this.#findingsData.replacements.set(finding.id, replacementInput.value);
      if (typeof onInput === findingsCopy.FunctionType) {
        onInput();
      }
    });
    return replacementInput;
  }

  /**
   * @param {string} findingId
   * @param {object} payload
   * @param {{clearReplacement?: boolean}} [options]
   * @returns {Promise<void>}
   */
  async #resolveFindingCard(findingId, payload, options = {}) {
    if (this.#findingsData.resolvingId !== null || this.#jumpingFindingId !== null) {
      return;
    }
    this.#findingsData.resolvingId = findingId;
    this.#findingsData.error = InspectorDrawer.#EmptyText;
    this.render();
    try {
      await this.#callbacks.onResolveFinding(findingId, payload);
      if (options.clearReplacement === true) {
        this.#findingsData.replacements.delete(findingId);
      }
    } catch (resolveError) {
      this.#findingsData.error = ErrorText.of(resolveError);
    } finally {
      this.#findingsData.resolvingId = null;
      this.render();
    }
  }

  /**
   * @param {HTMLButtonElement | null} bookButton
   * @returns {void}
   */
  #applyBookBadgeContent(bookButton) {
    if (bookButton === null) {
      return;
    }
    const copy = InspectorDrawer.#SubTabCopy;
    const labelSpan = this.#documentRef.createElement(copy.SpanTag);
    labelSpan.textContent = copy.Book;
    const children = [labelSpan];
    const bookAlertCount = this.#findingsData.total + this.#brainWaiting;
    if (bookAlertCount > InspectorDrawer.#SettingsNumbers.Zero) {
      children.push(this.#buildBadge(String(bookAlertCount), copy.WarningBadgeClass));
      bookButton.removeAttribute(copy.TitleAttr);
      bookButton.removeAttribute(copy.AriaLabel);
    } else if (this.#memoryData.dirty) {
      const dot = this.#documentRef.createElement(copy.SpanTag);
      dot.className = copy.PendingDotClass;
      dot.setAttribute(copy.AriaHidden, copy.TrueValue);
      children.push(dot);
      bookButton.setAttribute(copy.TitleAttr, copy.BookOutOfDateTitle);
      bookButton.setAttribute(copy.AriaLabel, copy.BookOutOfDateAriaLabel);
    } else {
      bookButton.removeAttribute(copy.TitleAttr);
      bookButton.removeAttribute(copy.AriaLabel);
    }
    bookButton.replaceChildren(...children);
  }

  /**
   * @param {HTMLButtonElement | null} brainButton
   * @returns {void}
   */
  #applyBrainSubBadgeContent(brainButton) {
    if (brainButton === null) {
      return;
    }
    const labelSpan = this.#documentRef.createElement('span');
    labelSpan.textContent = InspectorDrawer.#SubTabCopy.Brain;
    const children = [labelSpan];
    if (this.#brainWaiting > InspectorDrawer.#SettingsNumbers.Zero) {
      const dot = this.#documentRef.createElement('span');
      dot.className = InspectorDrawer.#SubTabCopy.PendingDotClass;
      dot.setAttribute('aria-hidden', InspectorDrawer.#SubTabCopy.TrueValue);
      children.push(dot, this.#buildBadge(String(this.#brainWaiting), 'is-warning'));
    }
    brainButton.replaceChildren(...children);
  }

  /**
   * @param {Record<string, {temperature?: unknown, minP?: unknown, frequencyPenalty?: unknown, presencePenalty?: unknown, reasoning?: unknown}> | null | undefined} rawSampling
   * @param {Record<string, {temperature?: unknown, minP?: unknown, frequencyPenalty?: unknown, presencePenalty?: unknown, reasoning?: unknown}> | null | undefined} [fallbackSampling]
   * @returns {Record<string, {temperature: string, minP: string, frequencyPenalty: string, presencePenalty: string, reasoning: string}>}
   */
  static #buildSamplingDraft(rawSampling = null, fallbackSampling = null) {
    const result = {};
    for (const slot of InspectorDrawer.#ModelSlots) {
      const slotDefaults = InspectorDrawer.#SamplingSlotDefaults[slot.key];
      const rawSlot = rawSampling !== null && typeof rawSampling === 'object' ? rawSampling[slot.key] : null;
      const fallbackSlot = fallbackSampling !== null && typeof fallbackSampling === 'object' ? fallbackSampling[slot.key] : null;
      const slotDraft = {};
      for (const spec of InspectorDrawer.#NumericSamplingSpecs) {
        const rawValue = rawSlot !== null && typeof rawSlot === 'object' && rawSlot[spec.field] !== undefined
          ? rawSlot[spec.field]
          : fallbackSlot !== null && typeof fallbackSlot === 'object' && fallbackSlot[spec.field] !== undefined
            ? fallbackSlot[spec.field]
            : slotDefaults[spec.field];
        slotDraft[spec.field] = typeof rawValue === 'number' && Number.isFinite(rawValue)
          ? String(rawValue)
          : InspectorDrawer.#EmptyText;
      }
      const rawReasoning = rawSlot !== null && typeof rawSlot === 'object'
        ? rawSlot[InspectorDrawer.#SamplingFields.Reasoning]
        : undefined;
      const fallbackReasoning = fallbackSlot !== null && typeof fallbackSlot === 'object'
        ? fallbackSlot[InspectorDrawer.#SamplingFields.Reasoning]
        : undefined;
      slotDraft[InspectorDrawer.#SamplingFields.Reasoning] =
        typeof rawReasoning === 'string' && InspectorDrawer.#ReasoningValueSet.has(rawReasoning)
          ? rawReasoning
          : typeof fallbackReasoning === 'string' && InspectorDrawer.#ReasoningValueSet.has(fallbackReasoning)
            ? fallbackReasoning
            : slotDefaults.reasoning;
      result[slot.key] = slotDraft;
    }
    return result;
  }

  /**
   * @param {{id: string, min: number, max: number, step: string, placeholder: string, value: string, disabled: boolean, onInput: (value: string) => void}} options
   * @returns {HTMLInputElement}
   */
  #buildSamplingInput({ id, min, max, step, placeholder, value, disabled, onInput }) {
    const input = this.#documentRef.createElement('input');
    input.id = id;
    input.type = InspectorDrawer.#SamplingLabels.NumberInputType;
    input.min = String(min);
    input.max = String(max);
    input.step = step;
    input.className = InspectorDrawer.#SamplingLabels.ControlClass;
    input.placeholder = placeholder;
    input.value = value;
    input.disabled = disabled;
    input.addEventListener(InspectorDrawer.#SamplingLabels.InputEvent, () => {
      onInput(input.value);
    });
    return input;
  }

  /**
   * @param {string} rawValue
   * @param {string} slotLabel
   * @param {string} fieldLabel
   * @param {number} minValue
   * @param {number} maxValue
   * @returns {{ok: boolean, value: number | null, error: string}}
   */
  static #parseSamplingInput(rawValue, slotLabel, fieldLabel, minValue, maxValue) {
    const trimmed = rawValue.trim();
    if (trimmed.length === 0) {
      return { ok: true, value: null, error: '' };
    }
    if (!InspectorDrawer.#DecimalNumberPattern.test(trimmed)) {
      return {
        ok: false,
        value: null,
        error: `${slotLabel} ${fieldLabel} must be blank or a number between ${minValue} and ${maxValue}.`,
      };
    }
    const parsed = Number(trimmed);
    if (!Number.isFinite(parsed) || parsed < minValue || parsed > maxValue) {
      return {
        ok: false,
        value: null,
        error: `${slotLabel} ${fieldLabel} must be blank or a number between ${minValue} and ${maxValue}.`,
      };
    }
    return { ok: true, value: parsed === 0 ? 0 : parsed, error: '' };
  }
}
