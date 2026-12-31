import { AlertBanner } from './AlertBanner.mjs';
import { CollapsibleSection } from './CollapsibleSection.mjs';
import { ErrorText } from './ErrorText.mjs';
import { GlossaryTab } from './GlossaryTab.mjs';
import { ProseDialOptions } from './ProseDialOptions.mjs';
import { SceneStyleOptions } from './SceneStyleOptions.mjs';
import { SceneStyleProfileEditor } from './SceneStyleProfileEditor.mjs';
import { VisualStylePresets } from './VisualStylePresets.mjs';
import { WorldDefaultChoices } from './WorldDefaultChoices.mjs';

export class CampaignEditorView {
  static Mode = Object.freeze({
    Edit: 'edit',
  });

  static Section = Object.freeze({
    Basics: 'basics',
    Prose: 'prose',
    StreetLife: 'street_life',
    Encounters: 'encounters',
    Protocol: 'protocol',
    Hooks: 'hooks',
  });

  static #SectionOrder = Object.freeze([
    CampaignEditorView.Section.Basics,
    CampaignEditorView.Section.Prose,
    CampaignEditorView.Section.StreetLife,
    CampaignEditorView.Section.Encounters,
    CampaignEditorView.Section.Protocol,
    CampaignEditorView.Section.Hooks,
  ]);

  static #SectionLabels = Object.freeze({
    basics: 'Basics',
    prose: 'Prose & Ambience',
    street_life: 'Street Life',
    encounters: 'Encounters & Visuals',
    protocol: 'Rules & Styles',
    hooks: 'Story Hooks',
  });

  static #ProtocolPhase = Object.freeze({
    Loading: 'loading',
    Loaded: 'loaded',
    Failed: 'failed',
  });

  static #CampaignType = Object.freeze({
    Ensemble: 'ensemble',
    Solo: 'solo',
  });

  static #CampaignTypeLabels = Object.freeze({
    ensemble: 'Ensemble',
    solo: 'Solo',
  });

  static #ForcedRelationPresets = Object.freeze([
    'Hostile',
    'Friendly',
    'Friendly + attracted to the player',
    'Wary / guarded',
  ]);

  static #ReplyLength = Object.freeze({
    Compact: 'compact',
    Standard: 'standard',
    Detailed: 'detailed',
    Novelistic: 'novelistic',
  });

  static #ReplyLengthOptions = Object.freeze([
    Object.freeze({ value: CampaignEditorView.#ReplyLength.Compact, label: 'Compact' }),
    Object.freeze({ value: CampaignEditorView.#ReplyLength.Standard, label: 'Standard' }),
    Object.freeze({ value: CampaignEditorView.#ReplyLength.Detailed, label: 'Detailed' }),
    Object.freeze({ value: CampaignEditorView.#ReplyLength.Novelistic, label: 'Novelistic' }),
  ]);

  static #ReplyLengthSet = Object.freeze(
    new Set(CampaignEditorView.#ReplyLengthOptions.map((optionDef) => optionDef.value)),
  );

  static #ProsePov = Object.freeze({
    ThirdPerson: 'third_person',
    SecondPerson: 'second_person',
  });

  static #ProsePovOptions = Object.freeze([
    Object.freeze({ value: CampaignEditorView.#ProsePov.ThirdPerson, label: 'Third person' }),
    Object.freeze({ value: CampaignEditorView.#ProsePov.SecondPerson, label: 'Second person' }),
  ]);

  static #ProsePovSet = Object.freeze(
    new Set(CampaignEditorView.#ProsePovOptions.map((optionDef) => optionDef.value)),
  );

  static #ProseTense = Object.freeze({
    Past: 'past',
    Present: 'present',
  });

  static #ProseTenseOptions = Object.freeze([
    Object.freeze({ value: CampaignEditorView.#ProseTense.Past, label: 'Past' }),
    Object.freeze({ value: CampaignEditorView.#ProseTense.Present, label: 'Present' }),
  ]);

  static #ProseTenseSet = Object.freeze(
    new Set(CampaignEditorView.#ProseTenseOptions.map((optionDef) => optionDef.value)),
  );

  static #ContentCeiling = Object.freeze({
    FadeToBlack: 'fade_to_black',
    Sensual: 'sensual',
    Explicit: 'explicit',
    ExplicitOpen: 'explicit_open',
    ExplicitNsfw: 'explicit_nsfw',
  });

  static #ContentCeilingOptions = Object.freeze([
    Object.freeze({ value: CampaignEditorView.#ContentCeiling.FadeToBlack, label: 'Fade to black' }),
    Object.freeze({ value: CampaignEditorView.#ContentCeiling.Sensual, label: 'Sensual (non-graphic)' }),
    Object.freeze({ value: CampaignEditorView.#ContentCeiling.Explicit, label: 'Explicit (player-led)' }),
    Object.freeze({ value: CampaignEditorView.#ContentCeiling.ExplicitOpen, label: 'Explicit (world-driven)' }),
    Object.freeze({ value: CampaignEditorView.#ContentCeiling.ExplicitNsfw, label: 'Explicit / NSFW' }),
  ]);

  static #ContentCeilingSet = Object.freeze(
    new Set(CampaignEditorView.#ContentCeilingOptions.map((optionDef) => optionDef.value)),
  );

  static #ContentCeilingLabels = Object.freeze(
    Object.fromEntries(CampaignEditorView.#ContentCeilingOptions.map((optionDef) => [optionDef.value, optionDef.label])),
  );

  static #GuidanceKind = Object.freeze({
    Prose: 'prose',
    Director: 'director',
  });

  static #GuidanceFields = Object.freeze([
    Object.freeze({
      kind: CampaignEditorView.#GuidanceKind.Prose,
      valueKey: 'proseContentGuidance',
      customizedKey: 'proseGuidanceCustomized',
      inputId: 'campaign-prose-content-guidance-input',
      statusId: 'campaign-prose-content-guidance-status',
      labelKey: 'ProseContentGuidanceLabel',
      charsErrorKey: 'ProseContentGuidanceChars',
      lengthErrorKey: 'ProseContentGuidanceLength',
    }),
    Object.freeze({
      kind: CampaignEditorView.#GuidanceKind.Director,
      valueKey: 'directorContentGuidance',
      customizedKey: 'directorGuidanceCustomized',
      inputId: 'campaign-director-content-guidance-input',
      statusId: 'campaign-director-content-guidance-status',
      labelKey: 'DirectorContentGuidanceLabel',
      charsErrorKey: 'DirectorContentGuidanceChars',
      lengthErrorKey: 'DirectorContentGuidanceLength',
    }),
  ]);

  static #AmbienceCadence = Object.freeze({
    Off: 'off',
    Occasional: 'occasional',
    Steady: 'steady',
  });

  static #AmbienceCadenceOptions = Object.freeze([
    Object.freeze({ value: CampaignEditorView.#AmbienceCadence.Off, label: 'Off' }),
    Object.freeze({ value: CampaignEditorView.#AmbienceCadence.Occasional, label: 'Occasional' }),
    Object.freeze({ value: CampaignEditorView.#AmbienceCadence.Steady, label: 'Steady' }),
  ]);

  static #AmbienceCadenceSet = Object.freeze(
    new Set(CampaignEditorView.#AmbienceCadenceOptions.map((optionDef) => optionDef.value)),
  );

  static #PoolSetting = Object.freeze({
    Indoors: 'indoors',
    Outdoors: 'outdoors',
  });

  static #PoolSettingOptions = Object.freeze([
    Object.freeze({ value: CampaignEditorView.#PoolSetting.Indoors, label: 'Indoors' }),
    Object.freeze({ value: CampaignEditorView.#PoolSetting.Outdoors, label: 'Outdoors' }),
  ]);

  static #PoolSettingSet = Object.freeze(
    new Set(CampaignEditorView.#PoolSettingOptions.map((optionDef) => optionDef.value)),
  );

  static #AllowedConstructorOptionKeys = Object.freeze(new Set([
    'container',
    'documentRef',
    'onSave',
    'onCancel',
    'onRequestDelete',
    'onRequestReset',
    'loadHooks',
    'onCreateHook',
    'onUpdateHook',
    'onDeleteHook',
    'onCopyWorldDefaults',
    'onRequestConfirm',
    'isConfirmOpen',
  ]));

  static #AllowedOpenOptionKeys = Object.freeze(new Set([
    'campaign',
    'settings',
    'characters',
    'loadProtocol',
    'loadDefaultProtocol',
    'loadWorldDefaults',
  ]));

  static #RefusalPolicy = Object.freeze({
    NonExplicitThenFallback: 'non_explicit_then_fallback',
    FallbackThenNonExplicit: 'fallback_then_non_explicit',
    NonExplicitOnly: 'non_explicit_only',
    FallbackOnly: 'fallback_only',
  });

  static #RefusalPolicyOptions = Object.freeze([
    Object.freeze({
      value: CampaignEditorView.#RefusalPolicy.NonExplicitThenFallback,
      label: 'Non-explicit retry, then fallback',
    }),
    Object.freeze({
      value: CampaignEditorView.#RefusalPolicy.FallbackThenNonExplicit,
      label: 'Fallback model, then non-explicit',
    }),
    Object.freeze({
      value: CampaignEditorView.#RefusalPolicy.NonExplicitOnly,
      label: 'Non-explicit retry only',
    }),
    Object.freeze({
      value: CampaignEditorView.#RefusalPolicy.FallbackOnly,
      label: 'Fallback model only',
    }),
  ]);

  static #RefusalPolicySet = Object.freeze(
    new Set(CampaignEditorView.#RefusalPolicyOptions.map((optionDef) => optionDef.value)),
  );

  static #DirectorInitiative = Object.freeze({
    WaitForPlayer: 'wait_for_player',
    Balanced: 'balanced',
    PullThePlot: 'pull_the_plot',
  });

  static #DirectorInitiativeOptions = Object.freeze([
    Object.freeze({
      value: CampaignEditorView.#DirectorInitiative.WaitForPlayer,
      label: 'Wait for player',
    }),
    Object.freeze({
      value: CampaignEditorView.#DirectorInitiative.Balanced,
      label: 'Balanced',
    }),
    Object.freeze({
      value: CampaignEditorView.#DirectorInitiative.PullThePlot,
      label: 'Pull the plot',
    }),
  ]);

  static #DirectorInitiativeSet = Object.freeze(
    new Set(CampaignEditorView.#DirectorInitiativeOptions.map((optionDef) => optionDef.value)),
  );

  static #BrainAutoApplyMode = Object.freeze({
    Inherit: 'inherit',
    Auto: 'auto',
    Manual: 'manual',
  });

  static #BrainAutoApplyOptions = Object.freeze([
    Object.freeze({
      value: CampaignEditorView.#BrainAutoApplyMode.Inherit,
      label: 'Inherit global setting',
    }),
    Object.freeze({
      value: CampaignEditorView.#BrainAutoApplyMode.Auto,
      label: 'Auto-apply at scene breaks',
    }),
    Object.freeze({
      value: CampaignEditorView.#BrainAutoApplyMode.Manual,
      label: 'Queue proposals for review',
    }),
  ]);

  static #VisualStylePresetOptions = Object.freeze(
    VisualStylePresets.Presets.map((preset) => Object.freeze({ value: preset.id, label: preset.label })),
  );

  static #VisualStyleAspectOptions = VisualStylePresets.AspectRatios;

  static #ScalarValueKeys = Object.freeze([
    'campaignType',
    'title',
    'premise',
    'secretPremise',
    'styleNotes',
    'worldDirection',
    'visualStylePreset',
    'visualStyleAspectRatio',
    'visualStyleCustom',
    'replyLength',
    'prosePov',
    'proseTense',
    'contentCeiling',
    'ambienceCadence',
    'refusalPolicy',
    'directorInitiative',
    'proseSample',
    'styleAnchor',
    'proseDensity',
    'vocabularyRegister',
    'showTell',
    'povTightness',
    'genreFlavor',
    'avoidWords',
    'sessionFocus',
    'forcedRelation',
    'encounterPublicOdds',
    'encounterPrivateOdds',
    'autoAdvanceClock',
    'scribeInterval',
    'brainAutoApply',
    'playerCharacterId',
    'worldDefault',
    'worldDefaultExplicit',
  ]);

  static #Defaults = Object.freeze({
    PublicOdds: 8,
    PrivateOdds: 30,
    ScribeInterval: 10,
    MaxForcedRelationLength: 200,
    MaxProseSampleLength: 2000,
    MaxWorldDirectionLength: 2000,
    MaxContentGuidanceLength: 2000,
    MaxVisualCustomStyleLength: VisualStylePresets.MaxCustomStyleChars,
    MaxPoolsPerCampaign: 32,
    MaxPoolLabelLength: 60,
    MaxLinesPerPool: 50,
    MaxLineLength: 240,
    TitleRows: 3,
    StyleRows: 2,
    RuleTextRows: 4,
    PoolLinesRows: 4,
  });

  static #Ids = Object.freeze({
    EditorTitle: 'campaign-editor-title',
    DirtyPill: 'campaign-editor-dirty-pill',
    BackButton: 'campaign-editor-back-btn',
    SectionHost: 'campaign-editor-section-host',
    SectionButtonPrefix: 'campaign-editor-section-btn-',
    TitleInput: 'campaign-title-input',
    TypeBadge: 'campaign-type-badge',
    PremiseInput: 'campaign-premise-input',
    SecretPremiseInput: 'campaign-secret-premise-input',
    StyleInput: 'campaign-style-input',
    WorldDirectionInput: 'campaign-world-direction-input',
    WorldDirectionCounter: 'campaign-world-direction-counter',
    VisualStylePresetSelect: 'campaign-visual-style-preset-select',
    VisualStyleAspectSelect: 'campaign-visual-aspect-ratio-select',
    VisualStyleCustomInput: 'campaign-visual-custom-style-input',
    ReplyLengthSelect: 'campaign-reply-length-select',
    ProsePovSelect: 'campaign-prose-pov-select',
    ProseTenseSelect: 'campaign-prose-tense-select',
    ContentCeilingSelect: 'campaign-content-ceiling-select',
    RefusalPolicySelect: 'campaign-refusal-policy-select',
    DirectorInitiativeSelect: 'campaign-modal-director-initiative',
    ProseSampleInput: 'campaign-prose-sample-input',
    ProseDialsBadge: 'campaign-prose-dials-badge',
    ProsePresetPrefix: 'campaign-prose-preset-',
    ProseResetDialsButton: 'campaign-prose-reset-dials-btn',
    ProseDensitySelect: 'campaign-prose-density-select',
    VocabularyRegisterSelect: 'campaign-vocabulary-register-select',
    ShowTellSelect: 'campaign-show-tell-select',
    PovTightnessSelect: 'campaign-pov-tightness-select',
    StyleAnchorInput: 'campaign-style-anchor-input',
    GenreFlavorInput: 'campaign-genre-flavor-input',
    SessionFocusInput: 'campaign-session-focus-input',
    AvoidWordsInput: 'campaign-avoid-words-input',
    ForcedRelationInput: 'campaign-forced-relation-input',
    ForcedPresetPrefix: 'campaign-forced-preset-',
    ForcedClearButton: 'campaign-forced-clear',
    PublicOddsInput: 'campaign-public-odds-input',
    PrivateOddsInput: 'campaign-private-odds-input',
    AutoAdvanceClockInput: 'campaign-auto-advance-clock',
    BrainAutoApplySelect: 'campaign-brain-auto-apply-select',
    ScribeIntervalInput: 'campaign-scribe-interval-input',
    PlayerSelect: 'campaign-player-select',
    ResetRulesButton: 'campaign-reset-rules-btn',
    ResetStylesButton: 'campaign-reset-styles-btn',
    ResetContentGuidanceButton: 'campaign-reset-content-guidance-btn',
    RuleGroupPrefix: 'campaign-rule-group-',
    RuleEnabledPrefix: 'campaign-rule-enabled-',
    RuleTextPrefix: 'campaign-rule-text-',
    RuleErrorPrefix: 'campaign-rule-error-',
    SceneStylePrefix: 'campaign-scene-style-',
    HookPrefix: 'campaign-hook-',
    WorldDefaultSelect: 'campaign-world-default-select',
    WorldDefaultExplicitInput: 'campaign-world-default-explicit-input',
    CopyDefaultsButton: 'campaign-copy-defaults-btn',
    AmbienceCadenceSelect: 'campaign-ambience-cadence-select',
    StreetLifeSection: 'campaign-street-life-section',
    StreetLifeAddButton: 'campaign-street-life-add-btn',
    StreetLifeResetButton: 'campaign-street-life-reset-btn',
    StreetLifeLabelPrefix: 'campaign-street-life-label-',
    StreetLifeSettingPrefix: 'campaign-street-life-setting-',
    StreetLifeLinesPrefix: 'campaign-street-life-lines-',
    StreetLifeRemovePrefix: 'campaign-street-life-remove-',
  });

  static #Aria = Object.freeze({
    Label: 'aria-label',
    Invalid: 'aria-invalid',
    Required: 'aria-required',
    Current: 'aria-current',
    CurrentPage: 'page',
    True: 'true',
    DescribedBy: 'aria-describedby',
    Hidden: 'aria-hidden',
    Role: 'role',
    StatusRole: 'status',
    For: 'for',
  });

  static #Css = Object.freeze({
    Shell: 'campaign-editor-shell',
    Topbar: 'campaign-editor-topbar',
    TopbarLeft: 'campaign-editor-topbar-left',
    TopbarRight: 'campaign-editor-topbar-right',
    Title: 'campaign-editor-title',
    DirtyPill: 'status-pill is-warning',
    DirtyPillHidden: 'status-pill is-warning is-hidden',
    Hidden: 'is-hidden',
    Body: 'campaign-editor-body',
    Rail: 'campaign-editor-rail',
    RailButton: 'campaign-editor-rail-btn',
    RailButtonActive: 'campaign-editor-rail-btn is-active',
    RailCount: 'campaign-editor-rail-count',
    Main: 'campaign-editor-main',
    SectionCard: 'campaign-editor-section-card',
    Footer: 'campaign-editor-footer',
    FooterDanger: 'campaign-editor-footer-danger',
    FooterPrimary: 'campaign-editor-footer-primary',
    FieldGroup: 'field-group',
    FieldLabelRow: 'template-field-label-row',
    FieldLabel: 'field-label',
    FieldControl: 'field-control',
    CharCounter: 'template-char-counter',
    RequiredMarker: 'required-marker',
    FieldPair: 'campaign-field-pair',
    AlertDanger: 'inline-alert is-danger',
    FieldHint: 'field-hint',
    SectionTitle: 'section-title',
    ProtocolSection: 'protocol-section',
    ProtocolSectionHeader: 'protocol-section-header',
    CheckboxRow: 'checkbox-row',
    TagPill: 'tag-pill',
    PresetRow: 'preset-chip-row',
    PresetChip: 'preset-chip',
    PresetChipActive: 'preset-chip is-active',
    ProseCardGroup: 'prose-card-group',
    ProseSectionCard: 'prose-section-card',
    ProseSectionCardDials: 'prose-section-card prose-section-card--dials',
    ProseCardHeader: 'prose-card-header',
    ProseDialsBadge: 'prose-dials-badge',
    ProseDialsBadgeActive: 'prose-dials-badge is-active',
    ProseDialsGrid: 'prose-dials-grid',
    PresetPillBar: 'preset-pill-bar',
    StylePillBase: 'style-pill',
    StylePillTokenPrefix: 'style-pill--',
    ButtonPrimary: 'btn btn-primary',
    ButtonPrimaryLoading: 'btn btn-primary is-loading',
    ButtonSecondary: 'btn btn-secondary',
    ButtonSecondaryCompact: 'btn btn-secondary btn-compact',
    ButtonSecondaryCompactLoading: 'btn btn-secondary btn-compact is-loading',
    ButtonDanger: 'btn is-danger',
    ButtonDangerCompact: 'btn is-danger btn-compact',
    StreetLifeSection: 'street-life-section',
    StreetLifeActions: 'street-life-actions',
    StreetLifePoolCard: 'street-life-pool-card',
    StreetLifePoolHeader: 'street-life-pool-header',
  });

  static #Text = Object.freeze({
    EditTitle: 'Edit Campaign',
    UnsavedChanges: 'Unsaved changes',
    BackToPlay: 'Back to Play',
    RailAriaLabel: 'Campaign editor sections',
    Cancel: 'Cancel',
    Save: 'Save',
    Saving: 'Saving...',
    Delete: 'Delete',
    Reset: 'Reset to turn one',
    Clear: 'Clear',
    RequiredStar: '*',
    DiscardTitle: 'Discard unsaved changes?',
    DiscardMessage: 'You have unsaved changes in this campaign. Leave without saving?',
    DiscardConfirm: 'Discard changes',
    DiscardBusy: 'Discarding...',
    TitleLabel: 'Title',
    TitlePlaceholder: 'Campaign title',
    TypeLabel: 'Campaign type',
    PremiseLabel: 'Premise',
    PremisePlaceholder: 'Setting, stakes, and starting situation',
    SecretPremiseLabel: 'Secret premise (hidden from cast)',
    SecretPremisePlaceholder: 'Private player setup, hidden backstory, or GM secrets NPCs do not know yet',
    StyleLabel: 'Style notes',
    StylePlaceholder: 'Tone, prose pacing, and style instructions',
    WorldDirectionLabel: 'World direction (optional)',
    WorldDirectionPlaceholder: 'Standing world-building norms for the AI, e.g. "Everyone initiates casually; keep everyday conversation natural during intimacy; beastkin speak haughtily"',
    CounterSeparator: '/',
    VisualStylePresetLabel: 'Visual style preset',
    VisualStyleAspectLabel: 'Default scene aspect ratio',
    VisualStyleCustomLabel: 'Custom visual style notes',
    VisualStyleCustomPlaceholder: 'Optional recurring art notes for scenes and avatars (max 500 chars)',
    ReplyLengthLabel: 'Reply length',
    ReplyLengthHint: 'The most a turn may run. The Director decides each turn how much the moment needs.',
    ProsePovLabel: 'POV',
    ProseTenseLabel: 'Tense',
    ContentCeilingLabel: 'Content ceiling',
    RefusalPolicyLabel: 'Refusal policy',
    DirectorInitiativeLabel: 'Director initiative',
    DirectorInitiativeHint: 'How proactively the Director drives NPCs, active opposition, and scene transitions. Lower it as the player character takes the lead.',
    CoreProseCardTitle: 'Core Prose & Policy',
    ProseMixingBoardTitle: 'Prose Mixing Board (Optional Dials)',
    ResetDials: 'Reset dials',
    ProseDensityLabel: 'Prose density',
    VocabularyRegisterLabel: 'Vocabulary register',
    ShowTellLabel: 'Show / tell',
    PovTightnessLabel: 'POV tightness',
    StyleAnchorLabel: 'Style anchor',
    StyleAnchorPlaceholder: 'Optional author, voice, or cadence touchstone (max 200 chars)',
    GenreFlavorLabel: 'Genre flavor',
    GenreFlavorPlaceholder: 'Optional genre notes & tone cues (max 300 chars)',
    SessionFocusLabel: 'Session focus',
    SessionFocusPlaceholder: 'Optional arc focus for the current session (max 300 chars)',
    AvoidWordsLabel: 'Avoid words',
    AvoidWordsPlaceholder: 'Comma-separated stale words to avoid (up to 20 terms)',
    AvoidWordsHint: 'Up to 20 comma-separated terms (max 40 characters per term).',
    ProseSampleLabel: 'Prose sample (optional)',
    ProseSamplePlaceholder: 'Optional 1–2 paragraph example of the narrative style and cadence you want the Narrator to match',
    ProseSampleHint: 'Per-scene prose samples in Rules & Styles override this sample for that scene type.',
    ForcedRelationLabel: 'Forced encounter relation',
    ForcedRelationPlaceholder: 'Optional baseline attitude for new encounters',
    PublicOddsLabel: 'Public odds (1/N, 0=off)',
    PrivateOddsLabel: 'Private odds (1/N, 0=off)',
    AutoAdvanceClockLabel: 'Auto-advance clock',
    ScribeIntervalLabel: 'Scribe interval (0=manual)',
    BrainAutoApplyLabel: 'Scene-break Brain Rounds',
    PlayerLabel: 'Player character',
    PlayerNoneOption: '(None - Ensemble / Spectator)',
    PlayerHandlePrefix: ' (@',
    PlayerHandleSuffix: ')',
    RulesHeading: 'Rules',
    RulesLoading: 'Loading rules...',
    RulesLoadFailed: 'Rules could not be loaded: ',
    RuleTextLabel: 'Rule text',
    RuleTextAriaPrefix: 'Rule text: ',
    SceneStylesHeading: 'Scene styles',
    SceneStylesLoading: 'Loading scene styles...',
    SceneStylesLoadFailed: 'Scene styles could not be loaded: ',
    ContentGuidanceHeading: 'Content guidance',
    ContentGuidanceLoading: 'Loading content guidance...',
    ContentGuidanceLoadFailed: 'Content guidance could not be loaded: ',
    ProseContentGuidanceLabel: 'Prose content guidance',
    DirectorContentGuidanceLabel: 'Director content guidance',
    GuidanceDefaultPrefix: 'Using default for ',
    GuidanceCustomOverride: 'Custom override',
    ResetRules: 'Reset rules to defaults',
    ResetStyles: 'Reset scene styles to defaults',
    ResetContentGuidance: 'Reset content guidance to defaults',
    LoadingDefaults: 'Loading defaults...',
    ResetRulesFailed: 'Could not load default rules: ',
    ResetStylesFailed: 'Could not load default scene styles: ',
    ResetContentGuidanceFailed: 'Could not load default content guidance: ',
    WorldDefaultLabel: 'World default',
    WorldDefaultExplicitLabel: 'Include explicit world defaults (consenting adults only)',
    WorldDefaultsLoading: 'Loading world defaults...',
    WorldDefaultsLoadFailed: 'World defaults could not be loaded: ',
    CopyDefaults: 'Copy defaults into this campaign',
    CopyDefaultsHint: 'Select a world default to copy it.',
    CopiedPrefix: 'Copied headings: ',
    CopiedSuffix: '.',
    UpdatedPrefix: 'Updated headings: ',
    UpdatedSuffix: '.',
    CopiedPoolsPrefix: 'Copied place types: ',
    CopiedPoolsSuffix: '.',
    CopiedSeparator: ' ',
    AmbienceCadenceLabel: 'Ambience',
    AmbienceCadenceHint: 'Steady keeps background life moving on every beat/scene turn.',
    StreetLifeHeading: 'Street life',
    StreetLifeEmptyHint: 'No place types yet. Add one or pick a world default.',
    AddPlaceType: '+ Add place type',
    ResetToDefault: 'Reset to default',
    PlaceNameLabel: 'Place name',
    PlaceNamePlaceholder: 'e.g. Office, Tavern / Inn, City',
    PoolSettingLabel: 'Setting',
    PoolStrokesLabel: 'Strokes (one per line)',
    PoolStrokesPlaceholder: 'One ambient background detail per line',
    RemovePool: 'Remove',
    ResetPoolsTitle: 'Reset street life pools',
    ResetPoolsMessage: 'Replace this campaign\'s place types and strokes with the selected world default pools?',
    ResetPoolsConfirm: 'Reset pools',
    ResetPoolsBusy: 'Resetting...',
  });

  static #Errors = Object.freeze({
    Options: 'CampaignEditorView options must be a plain object.',
    UnknownOptionPrefix: 'Unexpected CampaignEditorView option key: ',
    OpenOptions: 'CampaignEditorView.open options must be a plain object.',
    UnknownOpenOptionPrefix: 'Unexpected CampaignEditorView.open option key: ',
    Container: 'container element is required.',
    CampaignObject: 'campaign must be a non-null object.',
    SaveCallback: 'onSave callback is required.',
    CancelCallback: 'onCancel must be null or a function.',
    DeleteCallback: 'onRequestDelete must be null or a function.',
    ResetCallback: 'onRequestReset must be null or a function.',
    ConfirmCallback: 'onRequestConfirm must be null or a function.',
    IsConfirmOpen: 'isConfirmOpen must be null or a function.',
    HookCallbacks: 'Hook callbacks must be null or functions.',
    LoadProtocol: 'loadProtocol must be a function.',
    LoadDefaultProtocol: 'loadDefaultProtocol must be null or a function.',
    LoadWorldDefaults: 'loadWorldDefaults must be null or a function.',
    CopyWorldDefaults: 'onCopyWorldDefaults must be null or a function.',
    ProceedCallback: 'onProceed callback is required.',
    RuleTextEmpty: 'Rule text cannot be empty. Switch the rule off instead.',
    TitleRequired: 'Title is required.',
    PublicOddsInvalid: 'Public encounter odds must be a non-negative integer.',
    PrivateOddsInvalid: 'Private encounter odds must be a non-negative integer.',
    ScribeIntervalInvalid: 'Scribe interval must be a non-negative integer.',
    ForcedRelationLength: `Forced encounter relation must be at most ${CampaignEditorView.#Defaults.MaxForcedRelationLength} characters.`,
    ForcedRelationChars: 'Forced encounter relation must not contain <, >, or control characters.',
    ProseSampleLength: `Prose sample must be at most ${CampaignEditorView.#Defaults.MaxProseSampleLength} characters.`,
    ProseSampleChars: 'Prose sample must not contain NUL or control characters.',
    WorldDirectionLength: `World direction must be at most ${CampaignEditorView.#Defaults.MaxWorldDirectionLength} characters.`,
    WorldDirectionChars: 'World direction must not contain NUL or control characters.',
    ProseContentGuidanceLength: `Prose content guidance must be at most ${CampaignEditorView.#Defaults.MaxContentGuidanceLength} characters.`,
    ProseContentGuidanceChars: 'Prose content guidance must not contain NUL or control characters.',
    DirectorContentGuidanceLength: `Director content guidance must be at most ${CampaignEditorView.#Defaults.MaxContentGuidanceLength} characters.`,
    DirectorContentGuidanceChars: 'Director content guidance must not contain NUL or control characters.',
    VisualStyleCustomLength: `Custom visual style notes must be at most ${VisualStylePresets.MaxCustomStyleChars} characters.`,
    VisualStyleCustomNul: 'Custom visual style notes must not contain NUL characters.',
    PoolsTooMany: `At most ${CampaignEditorView.#Defaults.MaxPoolsPerCampaign} street life place types are allowed.`,
    PoolLabelRequired: 'Each street life place type requires a place name.',
    PoolLabelLength: `Street life place name must be at most ${CampaignEditorView.#Defaults.MaxPoolLabelLength} characters.`,
    PoolLabelChars: 'Street life place name must not contain <, >, |, or control characters.',
    PoolLabelNone: 'Street life place name cannot be "none".',
    PoolLabelDuplicatePrefix: 'Duplicate street life place name: ',
    PoolLinesRequired: 'Each street life place type requires at least one stroke.',
    PoolLinesTooMany: `Each street life place type may contain at most ${CampaignEditorView.#Defaults.MaxLinesPerPool} strokes.`,
    PoolLineLength: `Each street life stroke must be at most ${CampaignEditorView.#Defaults.MaxLineLength} characters.`,
    PoolLineChars: 'Street life strokes must not contain <, >, or control characters.',
  });

  static #DigitsPattern = /^\d+$/;
  static #ForbiddenPattern = /[\p{Cc}<>]/u;
  static #PoolLabelForbiddenPattern = /[\p{Cc}<>|]/u;
  static #LineBreakPattern = /\r?\n/;
  static #ProseSampleForbiddenPattern = /[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/;
  static #NulCharPattern = /\0/;
  static #TextSelectionTypes = Object.freeze(['text', 'search', 'password']);
  static #TextareaTagName = 'TEXTAREA';
  static #Empty = '';
  static #HashPrefix = '#';
  static #Newline = '\n';
  static #NonePoolLabel = 'none';
  static #ZeroLength = 0;
  static #One = 1;
  static #DecimalRadix = 10;
  static #StateKey = Object.freeze({
    ResettingRules: 'resettingRules',
    ResetRulesError: 'resetRulesError',
    ResettingStyles: 'resettingStyles',
    ResetStylesError: 'resetStylesError',
    ResettingContentGuidance: 'resettingContentGuidance',
    ResetContentGuidanceError: 'resetContentGuidanceError',
  });
  static #Tag = Object.freeze({
    Form: 'form',
    Div: 'div',
    Nav: 'nav',
    HeadingTwo: 'h2',
    HeadingThree: 'h3',
    Label: 'label',
    Span: 'span',
    Input: 'input',
    Button: 'button',
    Textarea: 'textarea',
    Select: 'select',
    Option: 'option',
  });
  static #ButtonType = Object.freeze({
    Button: 'button',
    Submit: 'submit',
  });
  static #InputType = Object.freeze({
    Checkbox: 'checkbox',
    Text: 'text',
  });
  static #Event = Object.freeze({
    Click: 'click',
    Input: 'input',
    Change: 'change',
    Submit: 'submit',
  });
  static #ValueType = Object.freeze({
    Boolean: 'boolean',
    Function: 'function',
    Object: 'object',
    String: 'string',
    Symbol: 'symbol',
    Undefined: 'undefined',
  });
  static #NumberInput = Object.freeze({
    Tag: 'input',
    Type: 'number',
    Min: '0',
    Step: '1',
    Event: 'input',
  });

  #container;
  #documentRef;
  #onSave;
  #onCancel;
  #onRequestDelete;
  #onRequestReset;
  #loadHooks;
  #onCreateHook;
  #onUpdateHook;
  #onDeleteHook;
  #onCopyWorldDefaults;
  #onRequestConfirm;
  #isConfirmOpen;
  #state = null;
  #dirtyPillElement = null;

  /**
   * @param {{container: HTMLElement, documentRef?: Document | null, onSave: (payload: Record<string, unknown>, existingCampaign: object) => Promise<void>, onCancel?: (() => void) | null, onRequestDelete?: ((campaign: object) => void) | null, onRequestReset?: ((campaign: object) => void) | null, loadHooks?: ((campaignId: string) => Promise<Array<object>>) | null, onCreateHook?: ((campaignId: string, payload: {text: string}) => Promise<object | null | void>) | null, onUpdateHook?: ((campaignId: string, hookId: string, patch: Record<string, unknown>) => Promise<object | null | void>) | null, onDeleteHook?: ((campaignId: string, hookId: string) => Promise<void>) | null, onCopyWorldDefaults?: ((campaignId: string, options: {worldDefault: string, worldDefaultExplicit: boolean}) => Promise<{copied: number, updated?: number, skippedWorldDefaultHeadings: string[], poolsCopied?: number, campaign?: object}>) | null, onRequestConfirm?: ((config: {title: string, message: string, confirmLabel?: string, busyLabel?: string, onConfirm: () => Promise<void> | void}) => void) | null, isConfirmOpen?: (() => boolean) | null}} [options]
   * @throws {TypeError}
   */
  constructor(options = {}) {
    CampaignEditorView.#assertPlainOptions(
      options,
      CampaignEditorView.#AllowedConstructorOptionKeys,
      CampaignEditorView.#Errors.Options,
      CampaignEditorView.#Errors.UnknownOptionPrefix,
    );
    const {
      container,
      documentRef = null,
      onSave,
      onCancel = null,
      onRequestDelete = null,
      onRequestReset = null,
      loadHooks = null,
      onCreateHook = null,
      onUpdateHook = null,
      onDeleteHook = null,
      onCopyWorldDefaults = null,
      onRequestConfirm = null,
      isConfirmOpen = null,
    } = options;
    if (container === null || typeof container !== CampaignEditorView.#ValueType.Object) {
      throw new TypeError(CampaignEditorView.#Errors.Container);
    }
    if (typeof onSave !== CampaignEditorView.#ValueType.Function) {
      throw new TypeError(CampaignEditorView.#Errors.SaveCallback);
    }
    if (onCancel !== null && typeof onCancel !== CampaignEditorView.#ValueType.Function) {
      throw new TypeError(CampaignEditorView.#Errors.CancelCallback);
    }
    if (onRequestDelete !== null && typeof onRequestDelete !== CampaignEditorView.#ValueType.Function) {
      throw new TypeError(CampaignEditorView.#Errors.DeleteCallback);
    }
    if (onRequestReset !== null && typeof onRequestReset !== CampaignEditorView.#ValueType.Function) {
      throw new TypeError(CampaignEditorView.#Errors.ResetCallback);
    }
    if (onRequestConfirm !== null && typeof onRequestConfirm !== CampaignEditorView.#ValueType.Function) {
      throw new TypeError(CampaignEditorView.#Errors.ConfirmCallback);
    }
    if (isConfirmOpen !== null && typeof isConfirmOpen !== CampaignEditorView.#ValueType.Function) {
      throw new TypeError(CampaignEditorView.#Errors.IsConfirmOpen);
    }
    for (const hookFn of [loadHooks, onCreateHook, onUpdateHook, onDeleteHook]) {
      if (hookFn !== null && typeof hookFn !== CampaignEditorView.#ValueType.Function) {
        throw new TypeError(CampaignEditorView.#Errors.HookCallbacks);
      }
    }
    if (onCopyWorldDefaults !== null && typeof onCopyWorldDefaults !== CampaignEditorView.#ValueType.Function) {
      throw new TypeError(CampaignEditorView.#Errors.CopyWorldDefaults);
    }
    this.#container = container;
    this.#documentRef = documentRef ?? (typeof document !== CampaignEditorView.#ValueType.Undefined ? document : null);
    this.#onSave = onSave;
    this.#onCancel = onCancel;
    this.#onRequestDelete = onRequestDelete;
    this.#onRequestReset = onRequestReset;
    this.#loadHooks = loadHooks;
    this.#onCreateHook = onCreateHook;
    this.#onUpdateHook = onUpdateHook;
    this.#onDeleteHook = onDeleteHook;
    this.#onCopyWorldDefaults = onCopyWorldDefaults;
    this.#onRequestConfirm = onRequestConfirm;
    this.#isConfirmOpen = isConfirmOpen;
  }

  /**
   * @returns {boolean}
   */
  isOpen() {
    return this.#state !== null;
  }

  /**
   * @returns {'edit' | null}
   */
  get mode() {
    if (this.#state === null) {
      return null;
    }
    return CampaignEditorView.Mode.Edit;
  }

  /**
   * @returns {boolean}
   */
  hasUnsavedChanges() {
    const state = this.#state;
    if (state === null) {
      return false;
    }
    for (const key of CampaignEditorView.#ScalarValueKeys) {
      if (state.values[key] !== state.baseline.values[key]) {
        return true;
      }
    }
    if (state.streetLifePools.length !== state.baseline.streetLifePools.length) {
      return true;
    }
    for (let poolIndex = CampaignEditorView.#ZeroLength; poolIndex < state.streetLifePools.length; poolIndex += CampaignEditorView.#One) {
      const currentPool = state.streetLifePools[poolIndex];
      const baselinePool = state.baseline.streetLifePools[poolIndex];
      if (
        currentPool.label !== baselinePool.label ||
        currentPool.setting !== baselinePool.setting ||
        currentPool.linesText !== baselinePool.linesText
      ) {
        return true;
      }
    }
    if (state.protocolPhase === CampaignEditorView.#ProtocolPhase.Loaded) {
      for (const group of state.groups) {
        for (const entry of group.entries) {
          if (
            entry.isNewFromDefaults === true ||
            entry.enabled !== entry.rule.enabled ||
            entry.text.trim() !== entry.rule.text
          ) {
            return true;
          }
        }
      }
      for (const styleEntry of state.styleEntries) {
        if (!ProseDialOptions.areProfilesEqual(styleEntry.profile, styleEntry.loaded)) {
          return true;
        }
      }
      if (
        CampaignEditorView.#effectiveContentGuidance(state, CampaignEditorView.#GuidanceKind.Prose)
          !== state.storedProseContentGuidance ||
        CampaignEditorView.#effectiveContentGuidance(state, CampaignEditorView.#GuidanceKind.Director)
          !== state.storedDirectorContentGuidance
      ) {
        return true;
      }
    }
    if (state.hooks !== null) {
      if (state.hooks.addOpen && state.hooks.addText.trim().length > CampaignEditorView.#ZeroLength) {
        return true;
      }
      if (state.hooks.editingId !== null) {
        const originalHook = state.hooks.items.find((item) => item.id === state.hooks.editingId) ?? null;
        if (originalHook !== null) {
          const originalConsequence = typeof originalHook.consequence === CampaignEditorView.#ValueType.String
            ? originalHook.consequence
            : CampaignEditorView.#Empty;
          if (
            state.hooks.editDraft.text !== originalHook.text ||
            state.hooks.editDraft.status !== originalHook.status ||
            state.hooks.editDraft.consequence !== originalConsequence
          ) {
            return true;
          }
        }
      }
    }
    return false;
  }

  /**
   * @param {() => void} onProceed
   * @returns {void}
   * @throws {TypeError}
   */
  requestDiscardIfDirty(onProceed) {
    if (typeof onProceed !== CampaignEditorView.#ValueType.Function) {
      throw new TypeError(CampaignEditorView.#Errors.ProceedCallback);
    }
    if (this.#state !== null && (this.#isBusy(this.#state) || this.#isConfirmOpen?.())) {
      return;
    }
    if (this.#state === null || !this.hasUnsavedChanges()) {
      onProceed();
      return;
    }
    if (this.#onRequestConfirm === null) {
      onProceed();
      return;
    }
    const capturedState = this.#state;
    this.#onRequestConfirm({
      title: CampaignEditorView.#Text.DiscardTitle,
      message: CampaignEditorView.#Text.DiscardMessage,
      confirmLabel: CampaignEditorView.#Text.DiscardConfirm,
      busyLabel: CampaignEditorView.#Text.DiscardBusy,
      /**
       * @returns {void}
       */
      onConfirm: () => {
        if (this.#state !== capturedState) {
          return;
        }
        onProceed();
      },
    });
  }

  /**
   * @param {{campaign: object, settings?: object | null, characters?: Array<object>, loadProtocol: () => Promise<{groups: Array<object>, sceneStyles: Record<string, string>, contentGuidance?: object, timeRollOdds?: number}>, loadDefaultProtocol?: (() => Promise<{groups: Array<object>, sceneStyles: Record<string, string>, contentGuidance?: object, timeRollOdds?: number}>) | null, loadWorldDefaults?: (() => Promise<{sets: Array<object>}>) | null}} [options]
   * @returns {void}
   * @throws {TypeError}
   */
  open(options = {}) {
    CampaignEditorView.#assertPlainOptions(
      options,
      CampaignEditorView.#AllowedOpenOptionKeys,
      CampaignEditorView.#Errors.OpenOptions,
      CampaignEditorView.#Errors.UnknownOpenOptionPrefix,
    );
    const {
      campaign = null,
      characters = [],
      loadProtocol,
      loadDefaultProtocol = null,
      loadWorldDefaults = null,
    } = options;
    if (
      campaign === null ||
      typeof campaign !== CampaignEditorView.#ValueType.Object ||
      Array.isArray(campaign)
    ) {
      throw new TypeError(CampaignEditorView.#Errors.CampaignObject);
    }
    if (typeof loadProtocol !== CampaignEditorView.#ValueType.Function) {
      throw new TypeError(CampaignEditorView.#Errors.LoadProtocol);
    }
    if (loadDefaultProtocol !== null && typeof loadDefaultProtocol !== CampaignEditorView.#ValueType.Function) {
      throw new TypeError(CampaignEditorView.#Errors.LoadDefaultProtocol);
    }
    if (loadWorldDefaults !== null && typeof loadWorldDefaults !== CampaignEditorView.#ValueType.Function) {
      throw new TypeError(CampaignEditorView.#Errors.LoadWorldDefaults);
    }
    this.close();
    const campaignType = campaign.campaignType === CampaignEditorView.#CampaignType.Solo
      ? CampaignEditorView.#CampaignType.Solo
      : CampaignEditorView.#CampaignType.Ensemble;
    const initialScribeInterval = String(campaign.scribeInterval ?? CampaignEditorView.#Defaults.ScribeInterval);
    const initialForcedRelation = typeof campaign.encounterConfig?.forcedRelation === CampaignEditorView.#ValueType.String
      ? campaign.encounterConfig.forcedRelation
      : CampaignEditorView.#Empty;
    const initialVisualStyle = VisualStylePresets.normalizeVisualStyle(campaign.visualStyle);
    const storedWorldDefault = campaign.worldDefault ?? CampaignEditorView.#Empty;
    const storedWorldDefaultExplicit = storedWorldDefault !== CampaignEditorView.#Empty
      && Boolean(campaign.worldDefaultExplicit);
    const storedProseContentGuidance = typeof campaign.proseContentGuidance === CampaignEditorView.#ValueType.String
      && campaign.proseContentGuidance.trim().length > CampaignEditorView.#ZeroLength
      ? campaign.proseContentGuidance
      : null;
    const storedDirectorContentGuidance = typeof campaign.directorContentGuidance === CampaignEditorView.#ValueType.String
      && campaign.directorContentGuidance.trim().length > CampaignEditorView.#ZeroLength
      ? campaign.directorContentGuidance
      : null;
    const initialPools = CampaignEditorView.#poolsToDraft(campaign.streetLifePools);
    const initialDials = ProseDialOptions.normalizeDialValues(campaign);
    const initialValues = {
      campaignType,
      title: String(campaign.title ?? CampaignEditorView.#Empty),
      premise: String(campaign.premise ?? CampaignEditorView.#Empty),
      secretPremise: String(campaign.secretPremise ?? CampaignEditorView.#Empty),
      styleNotes: String(campaign.styleNotes ?? CampaignEditorView.#Empty),
      worldDirection: typeof campaign.worldDirection === CampaignEditorView.#ValueType.String
        ? campaign.worldDirection
        : CampaignEditorView.#Empty,
      proseContentGuidance: storedProseContentGuidance ?? CampaignEditorView.#Empty,
      directorContentGuidance: storedDirectorContentGuidance ?? CampaignEditorView.#Empty,
      visualStylePreset: initialVisualStyle.stylePreset,
      visualStyleAspectRatio: initialVisualStyle.aspectRatio,
      visualStyleCustom: initialVisualStyle.customStyle,
      replyLength: CampaignEditorView.#ReplyLengthSet.has(campaign.replyLength)
        ? campaign.replyLength
        : CampaignEditorView.#ReplyLength.Detailed,
      prosePov: CampaignEditorView.#ProsePovSet.has(campaign.prosePov)
        ? campaign.prosePov
        : CampaignEditorView.#ProsePov.ThirdPerson,
      proseTense: CampaignEditorView.#ProseTenseSet.has(campaign.proseTense)
        ? campaign.proseTense
        : CampaignEditorView.#ProseTense.Past,
      contentCeiling: CampaignEditorView.#ContentCeilingSet.has(campaign.contentCeiling)
        ? campaign.contentCeiling
        : CampaignEditorView.#ContentCeiling.Sensual,
      ambienceCadence: CampaignEditorView.#AmbienceCadenceSet.has(campaign.ambienceCadence)
        ? campaign.ambienceCadence
        : CampaignEditorView.#AmbienceCadence.Occasional,
      refusalPolicy: CampaignEditorView.#RefusalPolicySet.has(campaign.refusalPolicy)
        ? campaign.refusalPolicy
        : CampaignEditorView.#RefusalPolicy.NonExplicitThenFallback,
      directorInitiative: CampaignEditorView.#DirectorInitiativeSet.has(campaign.directorInitiative)
        ? campaign.directorInitiative
        : CampaignEditorView.#DirectorInitiative.Balanced,
      proseSample: typeof campaign.proseSample === CampaignEditorView.#ValueType.String
        ? campaign.proseSample
        : CampaignEditorView.#Empty,
      ...initialDials,
      forcedRelation: initialForcedRelation,
      encounterPublicOdds: String(campaign.encounterPublicOdds ?? CampaignEditorView.#Defaults.PublicOdds),
      encounterPrivateOdds: String(campaign.encounterPrivateOdds ?? CampaignEditorView.#Defaults.PrivateOdds),
      autoAdvanceClock: typeof campaign.autoAdvanceClock === CampaignEditorView.#ValueType.Boolean
        ? campaign.autoAdvanceClock
        : campaign.timeRollOdds !== CampaignEditorView.#ZeroLength,
      scribeInterval: initialScribeInterval,
      brainAutoApply: typeof campaign.brainAutoApply === CampaignEditorView.#ValueType.Boolean
        ? (campaign.brainAutoApply
            ? CampaignEditorView.#BrainAutoApplyMode.Auto
            : CampaignEditorView.#BrainAutoApplyMode.Manual)
        : CampaignEditorView.#BrainAutoApplyMode.Inherit,
      playerCharacterId: typeof campaign.playerCharacterId === CampaignEditorView.#ValueType.String
        ? campaign.playerCharacterId
        : CampaignEditorView.#Empty,
      worldDefault: storedWorldDefault,
      worldDefaultExplicit: storedWorldDefaultExplicit,
    };

    this.#state = {
      campaign,
      activeSection: CampaignEditorView.Section.Basics,
      characters: Array.isArray(characters) ? characters.filter((entry) => !entry.archived) : [],
      originalForcedRelation: initialForcedRelation.trim(),
      values: initialValues,
      streetLifePools: initialPools,
      baseline: {
        values: { ...initialValues },
        streetLifePools: CampaignEditorView.#clonePoolsDraft(initialPools),
      },
      poolsCustomized: false,
      storedWorldDefault,
      storedWorldDefaultExplicit,
      worldDefaultExplicitManual: false,
      loadWorldDefaults,
      worldDefaultPhase: CampaignEditorView.#ProtocolPhase.Loading,
      worldDefaultSets: [],
      worldDefaultError: CampaignEditorView.#Empty,
      copyingDefaults: false,
      copyNotice: CampaignEditorView.#Empty,
      copyError: CampaignEditorView.#Empty,
      protocolPhase: CampaignEditorView.#ProtocolPhase.Loading,
      protocolError: CampaignEditorView.#Empty,
      loadDefaultProtocol,
      loadedRulesById: new Map(),
      groups: [],
      styleEntries: [],
      activeStyleKey: SceneStyleOptions[CampaignEditorView.#ZeroLength].value,
      defaultContentGuidance: null,
      storedProseContentGuidance,
      storedDirectorContentGuidance,
      proseGuidanceCustomized: storedProseContentGuidance !== null,
      directorGuidanceCustomized: storedDirectorContentGuidance !== null,
      openGroups: new Set(),
      ruleErrors: new Set(),
      busy: false,
      resettingRules: false,
      resetRulesError: CampaignEditorView.#Empty,
      resettingStyles: false,
      resetStylesError: CampaignEditorView.#Empty,
      resettingContentGuidance: false,
      resetContentGuidanceError: CampaignEditorView.#Empty,
      hooks: this.#loadHooks !== null
        ? GlossaryTab.createEmptyHooksState({ loading: true })
        : null,
      errorMessage: CampaignEditorView.#Empty,
    };
    const state = this.#state;

    this.#container.scrollTop = CampaignEditorView.#ZeroLength;
    this.#render({ initialFocus: true });

    if (state.hooks !== null) {
      new Promise((resolve) => {
        resolve(this.#loadHooks(campaign.id));
      }).then(
        (loadedHooks) => {
          if (this.#state !== state || state.hooks === null) {
            return;
          }
          state.hooks.items = Array.isArray(loadedHooks) ? [...loadedHooks] : [];
          state.hooks.loaded = true;
          state.hooks.loading = false;
          state.hooks.error = CampaignEditorView.#Empty;
          this.#renderKeepingFocus();
        },
        (hooksError) => {
          if (this.#state !== state || state.hooks === null) {
            return;
          }
          state.hooks.loading = false;
          state.hooks.error = ErrorText.of(hooksError);
          this.#renderKeepingFocus();
        },
      );
    }

    if (loadWorldDefaults !== null) {
      new Promise((resolve) => {
        resolve(loadWorldDefaults());
      }).then(
        ({ sets }) => {
          if (this.#state !== state) {
            return;
          }
          state.worldDefaultSets = sets;
          state.worldDefaultPhase = CampaignEditorView.#ProtocolPhase.Loaded;
          if (
            !state.poolsCustomized &&
            (
              state.values.worldDefaultExplicit !== state.storedWorldDefaultExplicit ||
              state.values.worldDefault !== state.storedWorldDefault
            )
          ) {
            this.#maybeSwapStockPools(state, {
              nextSetKey: state.values.worldDefault,
              nextExplicit: state.values.worldDefaultExplicit,
            });
          }
          this.#renderKeepingFocus();
        },
        (worldError) => {
          if (this.#state !== state) {
            return;
          }
          state.worldDefaultError = ErrorText.of(worldError);
          state.worldDefaultPhase = CampaignEditorView.#ProtocolPhase.Failed;
          this.#renderKeepingFocus();
        },
      );
    }

    new Promise((resolve) => {
      resolve(loadProtocol());
    }).then(
      (protocol) => {
        if (this.#state !== state) {
          return;
        }
        state.loadedRulesById = new Map();
        state.groups = protocol.groups.map((group) => ({
          key: group.key,
          label: group.label,
          entries: group.rules.map((rule) => {
            state.loadedRulesById.set(rule.ruleId, rule);
            return {
              rule,
              enabled: rule.enabled,
              text: rule.text,
              isNewFromDefaults: false,
            };
          }),
        }));
        state.styleEntries = SceneStyleOptions.map((option) => {
          const normalized = ProseDialOptions.normalizeSceneStyleProfile(
            option,
            protocol.sceneStyleProfiles,
            protocol.sceneStyles,
          );
          return {
            option,
            loaded: { ...normalized },
            profile: { ...normalized },
          };
        });
        state.defaultContentGuidance = protocol.contentGuidance !== undefined && protocol.contentGuidance !== null
          ? protocol.contentGuidance
          : null;
        for (const fieldDef of CampaignEditorView.#GuidanceFields) {
          if (!state[fieldDef.customizedKey]) {
            const seededDefault = CampaignEditorView.#defaultGuidanceFor(
              state.defaultContentGuidance,
              fieldDef.kind,
              state.values.contentCeiling,
            );
            if (seededDefault !== null) {
              state.values[fieldDef.valueKey] = seededDefault;
            }
          }
        }
        state.protocolPhase = CampaignEditorView.#ProtocolPhase.Loaded;
        this.#renderKeepingFocus();
      },
      (loadError) => {
        if (this.#state !== state) {
          return;
        }
        state.protocolError = ErrorText.of(loadError);
        state.protocolPhase = CampaignEditorView.#ProtocolPhase.Failed;
        this.#renderKeepingFocus();
      },
    );
  }

  /**
   * @returns {void}
   */
  close() {
    this.#state = null;
    this.#dirtyPillElement = null;
    this.#container.replaceChildren();
  }

  /**
   * @param {{initialFocus?: boolean, returnFocusId?: string, resetScroll?: boolean}} [options]
   * @returns {void}
   */
  #renderKeepingFocus({ initialFocus = false, returnFocusId = CampaignEditorView.#Empty, resetScroll = false } = {}) {
    if (this.#documentRef === null) {
      return;
    }
    const activeElement = this.#documentRef.activeElement ?? null;
    const hadFocus = activeElement !== null
      && typeof activeElement.id === CampaignEditorView.#ValueType.String
      && activeElement.id.length > CampaignEditorView.#ZeroLength
      && this.#container.contains(activeElement);
    const nothingFocused = activeElement === null || activeElement === this.#documentRef.body;
    const restoreId = hadFocus ? activeElement.id : (nothingFocused ? returnFocusId : CampaignEditorView.#Empty);
    const selectionStart = hadFocus ? activeElement.selectionStart : null;
    const selectionEnd = hadFocus ? activeElement.selectionEnd : null;
    const savedScrollTop = resetScroll ? CampaignEditorView.#ZeroLength : this.#container.scrollTop;

    this.#render({ initialFocus });

    if (restoreId.length > CampaignEditorView.#ZeroLength) {
      const restoredElement = this.#container.querySelector(`${CampaignEditorView.#HashPrefix}${restoreId}`);
      if (restoredElement !== null && typeof restoredElement.focus === CampaignEditorView.#ValueType.Function) {
        restoredElement.focus({ preventScroll: true });
        const keepsSelection = restoredElement.tagName === CampaignEditorView.#TextareaTagName
          || CampaignEditorView.#TextSelectionTypes.includes(restoredElement.type);
        if (
          hadFocus &&
          keepsSelection &&
          typeof restoredElement.setSelectionRange === CampaignEditorView.#ValueType.Function
        ) {
          restoredElement.setSelectionRange(selectionStart, selectionEnd);
        }
      }
    }

    this.#container.scrollTop = savedScrollTop;
  }

  /**
   * @returns {void}
   */
  #syncDirtyIndicator() {
    if (this.#dirtyPillElement === null) {
      return;
    }
    if (this.hasUnsavedChanges()) {
      this.#dirtyPillElement.classList.remove(CampaignEditorView.#Css.Hidden);
    } else {
      this.#dirtyPillElement.classList.add(CampaignEditorView.#Css.Hidden);
    }
  }

  /**
   * @param {object} state
   * @param {string} sectionKey
   * @param {string} fieldId
   * @param {string} message
   * @returns {void}
   */
  #failValidation(state, sectionKey, fieldId, message) {
    state.activeSection = sectionKey;
    state.errorMessage = message;
    this.#renderKeepingFocus({ resetScroll: true });
    const failingField = this.#container.querySelector(`${CampaignEditorView.#HashPrefix}${fieldId}`);
    if (failingField !== null) {
      failingField.setAttribute(CampaignEditorView.#Aria.Invalid, CampaignEditorView.#Aria.True);
      if (typeof failingField.focus === CampaignEditorView.#ValueType.Function) {
        failingField.focus();
      }
    }
  }

  /**
   * @param {object} state
   * @returns {boolean}
   */
  #isBusy(state) {
    const hooksBusy = state.hooks !== null && (
      state.hooks.addSaving ||
      state.hooks.editSaving ||
      state.hooks.busyHookId !== null
    );
    return state.busy
      || state.resettingRules
      || state.resettingStyles
      || state.resettingContentGuidance
      || state.copyingDefaults
      || hooksBusy;
  }

  /**
   * @param {{initialFocus?: boolean}} [options]
   * @returns {void}
   */
  #render({ initialFocus = false } = {}) {
    if (this.#state === null || this.#documentRef === null) {
      return;
    }

    const state = this.#state;
    const isBusy = this.#isBusy(state);
    const canResetProtocol = state.protocolPhase === CampaignEditorView.#ProtocolPhase.Loaded
      && typeof state.loadDefaultProtocol === CampaignEditorView.#ValueType.Function;
    const isSolo = state.values.campaignType === CampaignEditorView.#CampaignType.Solo;

    const form = this.#documentRef.createElement(CampaignEditorView.#Tag.Form);
    form.className = CampaignEditorView.#Css.Shell;
    form.noValidate = true;

    const topbar = this.#documentRef.createElement(CampaignEditorView.#Tag.Div);
    topbar.className = CampaignEditorView.#Css.Topbar;

    const topbarLeft = this.#documentRef.createElement(CampaignEditorView.#Tag.Div);
    topbarLeft.className = CampaignEditorView.#Css.TopbarLeft;

    const titleHeading = this.#documentRef.createElement(CampaignEditorView.#Tag.HeadingTwo);
    titleHeading.id = CampaignEditorView.#Ids.EditorTitle;
    titleHeading.className = CampaignEditorView.#Css.Title;
    titleHeading.textContent = CampaignEditorView.#Text.EditTitle;
    topbarLeft.append(titleHeading);

    const topbarModeBadge = this.#documentRef.createElement(CampaignEditorView.#Tag.Span);
    topbarModeBadge.className = CampaignEditorView.#Css.TagPill;
    topbarModeBadge.textContent = CampaignEditorView.#CampaignTypeLabels[state.values.campaignType];
    topbarLeft.append(topbarModeBadge);

    const dirtyPill = this.#documentRef.createElement(CampaignEditorView.#Tag.Span);
    dirtyPill.id = CampaignEditorView.#Ids.DirtyPill;
    dirtyPill.setAttribute(CampaignEditorView.#Aria.Role, CampaignEditorView.#Aria.StatusRole);
    dirtyPill.className = this.hasUnsavedChanges()
      ? CampaignEditorView.#Css.DirtyPill
      : CampaignEditorView.#Css.DirtyPillHidden;
    dirtyPill.textContent = CampaignEditorView.#Text.UnsavedChanges;
    this.#dirtyPillElement = dirtyPill;
    topbarLeft.append(dirtyPill);

    const topbarRight = this.#documentRef.createElement(CampaignEditorView.#Tag.Div);
    topbarRight.className = CampaignEditorView.#Css.TopbarRight;

    const backButton = this.#documentRef.createElement(CampaignEditorView.#Tag.Button);
    backButton.id = CampaignEditorView.#Ids.BackButton;
    backButton.type = CampaignEditorView.#ButtonType.Button;
    backButton.className = CampaignEditorView.#Css.ButtonSecondaryCompact;
    backButton.textContent = CampaignEditorView.#Text.BackToPlay;
    backButton.disabled = isBusy;
    backButton.addEventListener(CampaignEditorView.#Event.Click, () => {
      if (this.#isBusy(state)) {
        return;
      }
      if (this.#onCancel !== null) {
        this.#onCancel();
        return;
      }
      this.requestDiscardIfDirty(() => {
        this.close();
      });
    });
    topbarRight.append(backButton);
    topbar.append(topbarLeft, topbarRight);
    form.append(topbar);

    if (state.errorMessage.length > CampaignEditorView.#ZeroLength) {
      form.append(
        AlertBanner.build({
          documentRef: this.#documentRef,
          message: state.errorMessage,
          className: CampaignEditorView.#Css.AlertDanger,
          isAlertRole: true,
          /**
           * @returns {void}
           */
          onDismiss: () => {
            state.errorMessage = CampaignEditorView.#Empty;
            this.#renderKeepingFocus();
          },
        }),
      );
    }

    const body = this.#documentRef.createElement(CampaignEditorView.#Tag.Div);
    body.className = CampaignEditorView.#Css.Body;

    const rail = this.#documentRef.createElement(CampaignEditorView.#Tag.Nav);
    rail.className = CampaignEditorView.#Css.Rail;
    rail.setAttribute(CampaignEditorView.#Aria.Label, CampaignEditorView.#Text.RailAriaLabel);

    for (const sectionKey of CampaignEditorView.#SectionOrder) {
      if (sectionKey === CampaignEditorView.Section.Hooks && state.hooks === null) {
        continue;
      }
      const railBtn = this.#documentRef.createElement(CampaignEditorView.#Tag.Button);
      railBtn.id = `${CampaignEditorView.#Ids.SectionButtonPrefix}${sectionKey}`;
      railBtn.type = CampaignEditorView.#ButtonType.Button;
      const isActiveSection = state.activeSection === sectionKey;
      railBtn.className = isActiveSection
        ? CampaignEditorView.#Css.RailButtonActive
        : CampaignEditorView.#Css.RailButton;
      if (isActiveSection) {
        railBtn.setAttribute(CampaignEditorView.#Aria.Current, CampaignEditorView.#Aria.CurrentPage);
      }
      const labelSpan = this.#documentRef.createElement(CampaignEditorView.#Tag.Span);
      labelSpan.textContent = CampaignEditorView.#SectionLabels[sectionKey];
      railBtn.append(labelSpan);

      if (sectionKey === CampaignEditorView.Section.StreetLife) {
        const countPill = this.#documentRef.createElement(CampaignEditorView.#Tag.Span);
        countPill.className = CampaignEditorView.#Css.RailCount;
        countPill.textContent = String(state.streetLifePools.length);
        railBtn.append(countPill);
      } else if (sectionKey === CampaignEditorView.Section.Hooks && state.hooks !== null && state.hooks.loaded) {
        const countPill = this.#documentRef.createElement(CampaignEditorView.#Tag.Span);
        countPill.className = CampaignEditorView.#Css.RailCount;
        countPill.textContent = String(state.hooks.items.length);
        railBtn.append(countPill);
      }

      railBtn.addEventListener(CampaignEditorView.#Event.Click, () => {
        if (state.activeSection === sectionKey) {
          return;
        }
        state.activeSection = sectionKey;
        this.#renderKeepingFocus({
          returnFocusId: `${CampaignEditorView.#Ids.SectionButtonPrefix}${sectionKey}`,
          resetScroll: true,
        });
      });
      rail.append(railBtn);
    }

    const mainCol = this.#documentRef.createElement(CampaignEditorView.#Tag.Div);
    mainCol.className = CampaignEditorView.#Css.Main;

    const sectionHost = this.#documentRef.createElement(CampaignEditorView.#Tag.Div);
    sectionHost.id = CampaignEditorView.#Ids.SectionHost;
    sectionHost.className = CampaignEditorView.#Css.SectionCard;

    let titleInputRef = null;

    if (state.activeSection === CampaignEditorView.Section.Basics) {
      const typeGroup = this.#documentRef.createElement(CampaignEditorView.#Tag.Div);
      typeGroup.className = CampaignEditorView.#Css.FieldGroup;
      const typeLabel = this.#documentRef.createElement(CampaignEditorView.#Tag.Span);
      typeLabel.className = CampaignEditorView.#Css.FieldLabel;
      typeLabel.textContent = CampaignEditorView.#Text.TypeLabel;
      const typeBadgeRow = this.#documentRef.createElement(CampaignEditorView.#Tag.Div);
      const typeBadge = this.#documentRef.createElement(CampaignEditorView.#Tag.Span);
      typeBadge.id = CampaignEditorView.#Ids.TypeBadge;
      typeBadge.className = CampaignEditorView.#Css.TagPill;
      typeBadge.textContent = CampaignEditorView.#CampaignTypeLabels[state.values.campaignType];
      typeBadgeRow.append(typeBadge);
      typeGroup.append(typeLabel, typeBadgeRow);
      sectionHost.append(typeGroup);

      const titleInput = this.#documentRef.createElement(CampaignEditorView.#Tag.Input);
      titleInput.id = CampaignEditorView.#Ids.TitleInput;
      titleInput.type = CampaignEditorView.#InputType.Text;
      titleInput.className = CampaignEditorView.#Css.FieldControl;
      titleInput.required = true;
      titleInput.setAttribute(CampaignEditorView.#Aria.Required, CampaignEditorView.#Aria.True);
      titleInput.value = state.values.title;
      titleInput.disabled = isBusy;
      titleInput.placeholder = CampaignEditorView.#Text.TitlePlaceholder;
      titleInput.addEventListener(CampaignEditorView.#Event.Input, () => {
        state.values.title = titleInput.value;
        this.#syncDirtyIndicator();
      });
      titleInputRef = titleInput;
      sectionHost.append(this.#createField(CampaignEditorView.#Text.TitleLabel, titleInput, { required: true }));

      const premiseInput = this.#documentRef.createElement(CampaignEditorView.#Tag.Textarea);
      premiseInput.id = CampaignEditorView.#Ids.PremiseInput;
      premiseInput.className = CampaignEditorView.#Css.FieldControl;
      premiseInput.rows = CampaignEditorView.#Defaults.TitleRows;
      premiseInput.value = state.values.premise;
      premiseInput.disabled = isBusy;
      premiseInput.placeholder = CampaignEditorView.#Text.PremisePlaceholder;
      premiseInput.addEventListener(CampaignEditorView.#Event.Input, () => {
        state.values.premise = premiseInput.value;
        this.#syncDirtyIndicator();
      });
      sectionHost.append(this.#createField(CampaignEditorView.#Text.PremiseLabel, premiseInput));

      const secretPremiseInput = this.#documentRef.createElement(CampaignEditorView.#Tag.Textarea);
      secretPremiseInput.id = CampaignEditorView.#Ids.SecretPremiseInput;
      secretPremiseInput.className = CampaignEditorView.#Css.FieldControl;
      secretPremiseInput.rows = CampaignEditorView.#Defaults.TitleRows;
      secretPremiseInput.value = state.values.secretPremise;
      secretPremiseInput.disabled = isBusy;
      secretPremiseInput.placeholder = CampaignEditorView.#Text.SecretPremisePlaceholder;
      secretPremiseInput.addEventListener(CampaignEditorView.#Event.Input, () => {
        state.values.secretPremise = secretPremiseInput.value;
        this.#syncDirtyIndicator();
      });
      sectionHost.append(this.#createField(CampaignEditorView.#Text.SecretPremiseLabel, secretPremiseInput));

      const styleInput = this.#documentRef.createElement(CampaignEditorView.#Tag.Textarea);
      styleInput.id = CampaignEditorView.#Ids.StyleInput;
      styleInput.className = CampaignEditorView.#Css.FieldControl;
      styleInput.rows = CampaignEditorView.#Defaults.StyleRows;
      styleInput.value = state.values.styleNotes;
      styleInput.disabled = isBusy;
      styleInput.placeholder = CampaignEditorView.#Text.StylePlaceholder;
      styleInput.addEventListener(CampaignEditorView.#Event.Input, () => {
        state.values.styleNotes = styleInput.value;
        this.#syncDirtyIndicator();
      });
      sectionHost.append(this.#createField(CampaignEditorView.#Text.StyleLabel, styleInput));

      const worldDirectionGroup = this.#documentRef.createElement(CampaignEditorView.#Tag.Div);
      worldDirectionGroup.className = CampaignEditorView.#Css.FieldGroup;
      const worldDirectionLabelRow = this.#documentRef.createElement(CampaignEditorView.#Tag.Div);
      worldDirectionLabelRow.className = CampaignEditorView.#Css.FieldLabelRow;
      const worldDirectionLabel = this.#documentRef.createElement(CampaignEditorView.#Tag.Label);
      worldDirectionLabel.className = CampaignEditorView.#Css.FieldLabel;
      worldDirectionLabel.setAttribute(CampaignEditorView.#Aria.For, CampaignEditorView.#Ids.WorldDirectionInput);
      worldDirectionLabel.textContent = CampaignEditorView.#Text.WorldDirectionLabel;
      const worldDirectionCounter = this.#documentRef.createElement(CampaignEditorView.#Tag.Span);
      worldDirectionCounter.id = CampaignEditorView.#Ids.WorldDirectionCounter;
      worldDirectionCounter.className = CampaignEditorView.#Css.CharCounter;
      worldDirectionCounter.textContent = `${Array.from(state.values.worldDirection).length}${CampaignEditorView.#Text.CounterSeparator}${CampaignEditorView.#Defaults.MaxWorldDirectionLength}`;
      worldDirectionLabelRow.append(worldDirectionLabel, worldDirectionCounter);

      const worldDirectionInput = this.#documentRef.createElement(CampaignEditorView.#Tag.Textarea);
      worldDirectionInput.id = CampaignEditorView.#Ids.WorldDirectionInput;
      worldDirectionInput.className = CampaignEditorView.#Css.FieldControl;
      worldDirectionInput.rows = CampaignEditorView.#Defaults.TitleRows;
      worldDirectionInput.maxLength = CampaignEditorView.#Defaults.MaxWorldDirectionLength;
      worldDirectionInput.value = state.values.worldDirection;
      worldDirectionInput.disabled = isBusy;
      worldDirectionInput.placeholder = CampaignEditorView.#Text.WorldDirectionPlaceholder;
      worldDirectionInput.addEventListener(CampaignEditorView.#Event.Input, () => {
        state.values.worldDirection = worldDirectionInput.value;
        worldDirectionCounter.textContent = `${Array.from(worldDirectionInput.value).length}${CampaignEditorView.#Text.CounterSeparator}${CampaignEditorView.#Defaults.MaxWorldDirectionLength}`;
        this.#syncDirtyIndicator();
      });
      worldDirectionGroup.append(worldDirectionLabelRow, worldDirectionInput);
      sectionHost.append(worldDirectionGroup);

      if (state.loadWorldDefaults !== null) {
        if (state.worldDefaultPhase !== CampaignEditorView.#ProtocolPhase.Loaded) {
          sectionHost.append(this.#createStatusLine({
            phase: state.worldDefaultPhase,
            loadingText: CampaignEditorView.#Text.WorldDefaultsLoading,
            failedText: CampaignEditorView.#Text.WorldDefaultsLoadFailed,
            errorText: state.worldDefaultError,
          }));
        } else {
          const worldDefaultField = this.#createField(
            CampaignEditorView.#Text.WorldDefaultLabel,
            this.#createSelect({
              id: CampaignEditorView.#Ids.WorldDefaultSelect,
              options: WorldDefaultChoices.setOptions(state.worldDefaultSets),
              value: state.values.worldDefault,
              disabled: isBusy,
              /**
               * @param {string} nextValue
               * @returns {void}
               */
              onChange: (nextValue) => {
                state.values.worldDefault = nextValue;
                state.copyNotice = CampaignEditorView.#Empty;
                state.copyError = CampaignEditorView.#Empty;
                if (nextValue === CampaignEditorView.#Empty) {
                  state.values.worldDefaultExplicit = false;
                  state.worldDefaultExplicitManual = false;
                } else if (!state.worldDefaultExplicitManual) {
                  state.values.worldDefaultExplicit = CampaignEditorView.#usesExplicitWorldDefaults(
                    state.values.contentCeiling,
                  );
                }
                this.#maybeSwapStockPools(state, {
                  nextSetKey: nextValue,
                  nextExplicit: state.values.worldDefaultExplicit,
                });
                this.#renderKeepingFocus({ returnFocusId: CampaignEditorView.#Ids.WorldDefaultSelect });
              },
            }),
          );
          if (state.values.worldDefault !== CampaignEditorView.#Empty) {
            const explicitRow = this.#documentRef.createElement(CampaignEditorView.#Tag.Label);
            explicitRow.className = CampaignEditorView.#Css.CheckboxRow;
            const explicitCheckbox = this.#documentRef.createElement(CampaignEditorView.#Tag.Input);
            explicitCheckbox.id = CampaignEditorView.#Ids.WorldDefaultExplicitInput;
            explicitCheckbox.type = CampaignEditorView.#InputType.Checkbox;
            explicitCheckbox.checked = state.values.worldDefaultExplicit;
            explicitCheckbox.disabled = isBusy;
            explicitCheckbox.addEventListener(CampaignEditorView.#Event.Change, () => {
              const nextExplicit = explicitCheckbox.checked;
              state.values.worldDefaultExplicit = nextExplicit;
              state.worldDefaultExplicitManual = true;
              state.copyNotice = CampaignEditorView.#Empty;
              state.copyError = CampaignEditorView.#Empty;
              this.#maybeSwapStockPools(state, {
                nextSetKey: state.values.worldDefault,
                nextExplicit,
              });
              this.#renderKeepingFocus({ returnFocusId: CampaignEditorView.#Ids.WorldDefaultExplicitInput });
            });
            const explicitLabel = this.#documentRef.createElement(CampaignEditorView.#Tag.Span);
            explicitLabel.textContent = CampaignEditorView.#Text.WorldDefaultExplicitLabel;
            explicitRow.append(explicitCheckbox, explicitLabel);
            worldDefaultField.append(explicitRow);
          }
          sectionHost.append(worldDefaultField);

          if (this.#onCopyWorldDefaults !== null) {
            const canCopy = state.values.worldDefault !== CampaignEditorView.#Empty;
            const copyButton = this.#documentRef.createElement(CampaignEditorView.#Tag.Button);
            copyButton.id = CampaignEditorView.#Ids.CopyDefaultsButton;
            copyButton.type = CampaignEditorView.#ButtonType.Button;
            copyButton.className = state.copyingDefaults
              ? CampaignEditorView.#Css.ButtonSecondaryCompactLoading
              : CampaignEditorView.#Css.ButtonSecondaryCompact;
            copyButton.textContent = CampaignEditorView.#Text.CopyDefaults;
            copyButton.disabled = isBusy || !canCopy;
            copyButton.addEventListener(CampaignEditorView.#Event.Click, async () => {
              if (this.#isBusy(state) || state.values.worldDefault === CampaignEditorView.#Empty) {
                return;
              }
              const requestedWorldDefault = state.values.worldDefault;
              const requestedWorldDefaultExplicit = state.values.worldDefaultExplicit;
              state.copyingDefaults = true;
              state.copyNotice = CampaignEditorView.#Empty;
              state.copyError = CampaignEditorView.#Empty;
              this.#renderKeepingFocus();
              try {
                const copyResult = await this.#onCopyWorldDefaults(state.campaign.id, {
                  worldDefault: requestedWorldDefault,
                  worldDefaultExplicit: requestedWorldDefaultExplicit,
                });
                if (this.#state !== state) {
                  return;
                }
                const savedWorldDefault = typeof copyResult?.campaign?.worldDefault === CampaignEditorView.#ValueType.String
                  ? copyResult.campaign.worldDefault
                  : requestedWorldDefault;
                const savedWorldDefaultExplicit = typeof copyResult?.campaign?.worldDefaultExplicit === CampaignEditorView.#ValueType.Boolean
                  ? copyResult.campaign.worldDefaultExplicit
                  : requestedWorldDefaultExplicit;
                state.storedWorldDefault = savedWorldDefault;
                state.baseline.values.worldDefault = savedWorldDefault;
                state.storedWorldDefaultExplicit = savedWorldDefaultExplicit;
                state.baseline.values.worldDefaultExplicit = savedWorldDefaultExplicit;
                const { copied, skippedWorldDefaultHeadings } = copyResult;
                const updated = Number.isInteger(copyResult.updated)
                  ? copyResult.updated
                  : CampaignEditorView.#ZeroLength;
                const poolsCopied = Number.isInteger(copyResult.poolsCopied)
                  ? copyResult.poolsCopied
                  : CampaignEditorView.#ZeroLength;
                if (poolsCopied > CampaignEditorView.#ZeroLength) {
                  const copiedPools = Array.isArray(copyResult.campaign?.streetLifePools)
                    ? copyResult.campaign.streetLifePools
                    : WorldDefaultChoices.poolsFor(
                      state.worldDefaultSets,
                      savedWorldDefault,
                      savedWorldDefaultExplicit,
                    );
                  const copiedPoolsDraft = CampaignEditorView.#poolsToDraft(copiedPools);
                  state.baseline.streetLifePools = CampaignEditorView.#clonePoolsDraft(copiedPoolsDraft);
                  if (!state.poolsCustomized) {
                    state.streetLifePools = CampaignEditorView.#clonePoolsDraft(copiedPoolsDraft);
                  }
                }
                state.copyNotice = [
                  `${CampaignEditorView.#Text.CopiedPrefix}${copied}${CampaignEditorView.#Text.CopiedSuffix}`,
                  updated > CampaignEditorView.#ZeroLength
                    ? `${CampaignEditorView.#Text.UpdatedPrefix}${updated}${CampaignEditorView.#Text.UpdatedSuffix}`
                    : CampaignEditorView.#Empty,
                  poolsCopied > CampaignEditorView.#ZeroLength
                    ? `${CampaignEditorView.#Text.CopiedPoolsPrefix}${poolsCopied}${CampaignEditorView.#Text.CopiedPoolsSuffix}`
                    : CampaignEditorView.#Empty,
                  WorldDefaultChoices.skippedNotice(skippedWorldDefaultHeadings),
                ].filter(Boolean).join(CampaignEditorView.#Text.CopiedSeparator);
              } catch (copyFailure) {
                state.copyError = ErrorText.of(copyFailure);
              }
              state.copyingDefaults = false;
              if (this.#state === state) {
                this.#renderKeepingFocus({ returnFocusId: CampaignEditorView.#Ids.CopyDefaultsButton });
              }
            });
            worldDefaultField.append(copyButton);

            if (!canCopy) {
              worldDefaultField.append(this.#createHintLine(CampaignEditorView.#Text.CopyDefaultsHint));
            }
            if (state.copyNotice !== CampaignEditorView.#Empty) {
              worldDefaultField.append(this.#createHintLine(state.copyNotice));
            }
            if (state.copyError !== CampaignEditorView.#Empty) {
              worldDefaultField.append(AlertBanner.build({
                documentRef: this.#documentRef,
                message: state.copyError,
                className: CampaignEditorView.#Css.AlertDanger,
                isAlertRole: true,
                /**
                 * @returns {void}
                 */
                onDismiss: () => {
                  state.copyError = CampaignEditorView.#Empty;
                  this.#renderKeepingFocus();
                },
              }));
            }
          }
        }
      }
    } else if (state.activeSection === CampaignEditorView.Section.Prose) {
      const proseGroup = this.#documentRef.createElement(CampaignEditorView.#Tag.Div);
      proseGroup.className = CampaignEditorView.#Css.ProseCardGroup;

      const coreProseCard = this.#documentRef.createElement(CampaignEditorView.#Tag.Div);
      coreProseCard.className = CampaignEditorView.#Css.ProseSectionCard;

      const coreProseHeader = this.#documentRef.createElement(CampaignEditorView.#Tag.Div);
      coreProseHeader.className = CampaignEditorView.#Css.ProseCardHeader;
      const coreProseHeading = this.#documentRef.createElement(CampaignEditorView.#Tag.HeadingThree);
      coreProseHeading.className = CampaignEditorView.#Css.SectionTitle;
      coreProseHeading.textContent = CampaignEditorView.#Text.CoreProseCardTitle;
      coreProseHeader.append(coreProseHeading);
      coreProseCard.append(coreProseHeader);

      const proseRow = this.#documentRef.createElement(CampaignEditorView.#Tag.Div);
      proseRow.className = CampaignEditorView.#Css.FieldPair;
      const replyLengthField = this.#createField(
        CampaignEditorView.#Text.ReplyLengthLabel,
        this.#createSelect({
          id: CampaignEditorView.#Ids.ReplyLengthSelect,
          options: CampaignEditorView.#ReplyLengthOptions,
          value: state.values.replyLength,
          disabled: isBusy,
          /**
           * @param {string} nextValue
           * @returns {void}
           */
          onChange: (nextValue) => {
            state.values.replyLength = nextValue;
            this.#syncDirtyIndicator();
          },
        }),
      );
      replyLengthField.append(this.#createHintLine(CampaignEditorView.#Text.ReplyLengthHint));
      proseRow.append(
        replyLengthField,
        this.#createField(
          CampaignEditorView.#Text.ProsePovLabel,
          this.#createSelect({
            id: CampaignEditorView.#Ids.ProsePovSelect,
            options: CampaignEditorView.#ProsePovOptions,
            value: state.values.prosePov,
            disabled: isBusy,
            /**
             * @param {string} nextValue
             * @returns {void}
             */
            onChange: (nextValue) => {
              state.values.prosePov = nextValue;
              this.#syncDirtyIndicator();
            },
          }),
        ),
        this.#createField(
          CampaignEditorView.#Text.ProseTenseLabel,
          this.#createSelect({
            id: CampaignEditorView.#Ids.ProseTenseSelect,
            options: CampaignEditorView.#ProseTenseOptions,
            value: state.values.proseTense,
            disabled: isBusy,
            /**
             * @param {string} nextValue
             * @returns {void}
             */
            onChange: (nextValue) => {
              state.values.proseTense = nextValue;
              this.#syncDirtyIndicator();
            },
          }),
        ),
        this.#createField(
          CampaignEditorView.#Text.ContentCeilingLabel,
          this.#createSelect({
            id: CampaignEditorView.#Ids.ContentCeilingSelect,
            options: CampaignEditorView.#ContentCeilingOptions,
            value: state.values.contentCeiling,
            disabled: isBusy,
            /**
             * @param {string} nextValue
             * @returns {void}
             */
            onChange: (nextValue) => {
              state.values.contentCeiling = nextValue;
              for (const fieldDef of CampaignEditorView.#GuidanceFields) {
                if (!state[fieldDef.customizedKey]) {
                  const nextDefault = CampaignEditorView.#defaultGuidanceFor(
                    state.defaultContentGuidance,
                    fieldDef.kind,
                    nextValue,
                  );
                  if (nextDefault !== null) {
                    state.values[fieldDef.valueKey] = nextDefault;
                  }
                }
              }
              let didSwapPools = false;
              if (!state.worldDefaultExplicitManual && state.values.worldDefault !== CampaignEditorView.#Empty) {
                const previousExplicit = state.values.worldDefaultExplicit;
                const nextExplicit = CampaignEditorView.#usesExplicitWorldDefaults(nextValue);
                if (previousExplicit !== nextExplicit) {
                  state.values.worldDefaultExplicit = nextExplicit;
                  didSwapPools = this.#maybeSwapStockPools(state, {
                    nextSetKey: state.values.worldDefault,
                    nextExplicit,
                  });
                }
              }
              if (didSwapPools) {
                this.#renderKeepingFocus({ returnFocusId: CampaignEditorView.#Ids.ContentCeilingSelect });
              } else {
                this.#syncDirtyIndicator();
              }
            },
          }),
        ),
        this.#createField(
          CampaignEditorView.#Text.RefusalPolicyLabel,
          this.#createSelect({
            id: CampaignEditorView.#Ids.RefusalPolicySelect,
            options: CampaignEditorView.#RefusalPolicyOptions,
            value: state.values.refusalPolicy,
            disabled: isBusy,
            /**
             * @param {string} nextValue
             * @returns {void}
             */
            onChange: (nextValue) => {
              state.values.refusalPolicy = nextValue;
              this.#syncDirtyIndicator();
            },
          }),
        ),
      );
      const directorInitiativeField = this.#createField(
        CampaignEditorView.#Text.DirectorInitiativeLabel,
        this.#createSelect({
          id: CampaignEditorView.#Ids.DirectorInitiativeSelect,
          options: CampaignEditorView.#DirectorInitiativeOptions,
          value: state.values.directorInitiative,
          disabled: isBusy,
          /**
           * @param {string} nextValue
           * @returns {void}
           */
          onChange: (nextValue) => {
            state.values.directorInitiative = nextValue;
            this.#syncDirtyIndicator();
          },
        }),
      );
      directorInitiativeField.append(this.#createHintLine(CampaignEditorView.#Text.DirectorInitiativeHint));
      proseRow.append(directorInitiativeField);
      coreProseCard.append(proseRow);

      const proseSampleInput = this.#documentRef.createElement(CampaignEditorView.#Tag.Textarea);
      proseSampleInput.id = CampaignEditorView.#Ids.ProseSampleInput;
      proseSampleInput.className = CampaignEditorView.#Css.FieldControl;
      proseSampleInput.rows = CampaignEditorView.#Defaults.TitleRows;
      proseSampleInput.maxLength = CampaignEditorView.#Defaults.MaxProseSampleLength;
      proseSampleInput.value = state.values.proseSample;
      proseSampleInput.disabled = isBusy;
      proseSampleInput.placeholder = CampaignEditorView.#Text.ProseSamplePlaceholder;
      proseSampleInput.addEventListener(CampaignEditorView.#Event.Input, () => {
        state.values.proseSample = proseSampleInput.value;
        this.#syncDirtyIndicator();
      });
      const proseSampleField = this.#createField(CampaignEditorView.#Text.ProseSampleLabel, proseSampleInput);
      proseSampleField.append(this.#createHintLine(CampaignEditorView.#Text.ProseSampleHint));
      coreProseCard.append(proseSampleField);

      const ambienceField = this.#createField(
        CampaignEditorView.#Text.AmbienceCadenceLabel,
        this.#createSelect({
          id: CampaignEditorView.#Ids.AmbienceCadenceSelect,
          options: CampaignEditorView.#AmbienceCadenceOptions,
          value: state.values.ambienceCadence,
          disabled: isBusy,
          /**
           * @param {string} nextValue
           * @returns {void}
           */
          onChange: (nextValue) => {
            state.values.ambienceCadence = nextValue;
            this.#syncDirtyIndicator();
          },
        }),
      );
      ambienceField.append(this.#createHintLine(CampaignEditorView.#Text.AmbienceCadenceHint));
      coreProseCard.append(ambienceField);

      const dialsCard = this.#documentRef.createElement(CampaignEditorView.#Tag.Div);
      dialsCard.className = CampaignEditorView.#Css.ProseSectionCardDials;

      const dialsHeader = this.#documentRef.createElement(CampaignEditorView.#Tag.Div);
      dialsHeader.className = CampaignEditorView.#Css.ProseCardHeader;
      const dialsHeading = this.#documentRef.createElement(CampaignEditorView.#Tag.HeadingThree);
      dialsHeading.className = CampaignEditorView.#Css.SectionTitle;
      dialsHeading.textContent = CampaignEditorView.#Text.ProseMixingBoardTitle;
      const dialsBadge = this.#documentRef.createElement(CampaignEditorView.#Tag.Span);
      dialsBadge.id = CampaignEditorView.#Ids.ProseDialsBadge;
      /**
       * @returns {void}
       */
      const syncDialsBadge = () => {
        const activeCount = ProseDialOptions.countActiveDials(state.values);
        dialsBadge.className = activeCount > CampaignEditorView.#ZeroLength
          ? CampaignEditorView.#Css.ProseDialsBadgeActive
          : CampaignEditorView.#Css.ProseDialsBadge;
        dialsBadge.textContent = ProseDialOptions.formatActiveBadge(activeCount);
      };
      syncDialsBadge();
      dialsHeader.append(dialsHeading, dialsBadge);
      dialsCard.append(dialsHeader);

      const presetBar = this.#documentRef.createElement(CampaignEditorView.#Tag.Div);
      presetBar.className = CampaignEditorView.#Css.PresetPillBar;
      for (const presetDef of ProseDialOptions.StarterPresets) {
        const presetBtn = this.#documentRef.createElement(CampaignEditorView.#Tag.Button);
        presetBtn.id = `${CampaignEditorView.#Ids.ProsePresetPrefix}${presetDef.id}`;
        presetBtn.type = CampaignEditorView.#ButtonType.Button;
        presetBtn.className = `${CampaignEditorView.#Css.StylePillBase} ${CampaignEditorView.#Css.StylePillTokenPrefix}${presetDef.token}`;
        presetBtn.textContent = presetDef.label;
        presetBtn.disabled = isBusy;
        presetBtn.addEventListener(CampaignEditorView.#Event.Click, () => {
          if (this.#isBusy(state)) {
            return;
          }
          Object.assign(state.values, presetDef.dials);
          this.#renderKeepingFocus({ returnFocusId: presetBtn.id });
        });
        presetBar.append(presetBtn);
      }

      const resetDialsBtn = this.#documentRef.createElement(CampaignEditorView.#Tag.Button);
      resetDialsBtn.id = CampaignEditorView.#Ids.ProseResetDialsButton;
      resetDialsBtn.type = CampaignEditorView.#ButtonType.Button;
      resetDialsBtn.className = CampaignEditorView.#Css.ButtonSecondaryCompact;
      resetDialsBtn.textContent = CampaignEditorView.#Text.ResetDials;
      resetDialsBtn.disabled = isBusy;
      resetDialsBtn.addEventListener(CampaignEditorView.#Event.Click, () => {
        if (this.#isBusy(state)) {
          return;
        }
        Object.assign(state.values, ProseDialOptions.defaultDialValues());
        this.#renderKeepingFocus({ returnFocusId: CampaignEditorView.#Ids.ProseResetDialsButton });
      });
      presetBar.append(resetDialsBtn);
      dialsCard.append(presetBar);

      const dialsSelectGrid = this.#documentRef.createElement(CampaignEditorView.#Tag.Div);
      dialsSelectGrid.className = CampaignEditorView.#Css.ProseDialsGrid;
      dialsSelectGrid.append(
        this.#createField(
          CampaignEditorView.#Text.ProseDensityLabel,
          this.#createSelect({
            id: CampaignEditorView.#Ids.ProseDensitySelect,
            options: ProseDialOptions.DensityOptions,
            value: state.values.proseDensity,
            disabled: isBusy,
            /**
             * @param {string} nextValue
             * @returns {void}
             */
            onChange: (nextValue) => {
              state.values.proseDensity = nextValue;
              syncDialsBadge();
              this.#syncDirtyIndicator();
            },
          }),
        ),
        this.#createField(
          CampaignEditorView.#Text.VocabularyRegisterLabel,
          this.#createSelect({
            id: CampaignEditorView.#Ids.VocabularyRegisterSelect,
            options: ProseDialOptions.RegisterOptions,
            value: state.values.vocabularyRegister,
            disabled: isBusy,
            /**
             * @param {string} nextValue
             * @returns {void}
             */
            onChange: (nextValue) => {
              state.values.vocabularyRegister = nextValue;
              syncDialsBadge();
              this.#syncDirtyIndicator();
            },
          }),
        ),
        this.#createField(
          CampaignEditorView.#Text.ShowTellLabel,
          this.#createSelect({
            id: CampaignEditorView.#Ids.ShowTellSelect,
            options: ProseDialOptions.ShowTellOptions,
            value: state.values.showTell,
            disabled: isBusy,
            /**
             * @param {string} nextValue
             * @returns {void}
             */
            onChange: (nextValue) => {
              state.values.showTell = nextValue;
              syncDialsBadge();
              this.#syncDirtyIndicator();
            },
          }),
        ),
        this.#createField(
          CampaignEditorView.#Text.PovTightnessLabel,
          this.#createSelect({
            id: CampaignEditorView.#Ids.PovTightnessSelect,
            options: ProseDialOptions.PovTightnessOptions,
            value: state.values.povTightness,
            disabled: isBusy,
            /**
             * @param {string} nextValue
             * @returns {void}
             */
            onChange: (nextValue) => {
              state.values.povTightness = nextValue;
              syncDialsBadge();
              this.#syncDirtyIndicator();
            },
          }),
        ),
      );
      dialsCard.append(dialsSelectGrid);

      const dialsTextRowOne = this.#documentRef.createElement(CampaignEditorView.#Tag.Div);
      dialsTextRowOne.className = CampaignEditorView.#Css.ProseDialsGrid;

      const styleAnchorInput = this.#documentRef.createElement(CampaignEditorView.#Tag.Input);
      styleAnchorInput.id = CampaignEditorView.#Ids.StyleAnchorInput;
      styleAnchorInput.type = CampaignEditorView.#InputType.Text;
      styleAnchorInput.className = CampaignEditorView.#Css.FieldControl;
      styleAnchorInput.maxLength = ProseDialOptions.Limits.MaxStyleAnchorLength;
      styleAnchorInput.value = state.values.styleAnchor;
      styleAnchorInput.disabled = isBusy;
      styleAnchorInput.placeholder = CampaignEditorView.#Text.StyleAnchorPlaceholder;
      styleAnchorInput.addEventListener(CampaignEditorView.#Event.Input, () => {
        state.values.styleAnchor = styleAnchorInput.value;
        syncDialsBadge();
        this.#syncDirtyIndicator();
      });

      const genreFlavorInput = this.#documentRef.createElement(CampaignEditorView.#Tag.Input);
      genreFlavorInput.id = CampaignEditorView.#Ids.GenreFlavorInput;
      genreFlavorInput.type = CampaignEditorView.#InputType.Text;
      genreFlavorInput.className = CampaignEditorView.#Css.FieldControl;
      genreFlavorInput.maxLength = ProseDialOptions.Limits.MaxGenreFlavorLength;
      genreFlavorInput.value = state.values.genreFlavor;
      genreFlavorInput.disabled = isBusy;
      genreFlavorInput.placeholder = CampaignEditorView.#Text.GenreFlavorPlaceholder;
      genreFlavorInput.addEventListener(CampaignEditorView.#Event.Input, () => {
        state.values.genreFlavor = genreFlavorInput.value;
        syncDialsBadge();
        this.#syncDirtyIndicator();
      });

      dialsTextRowOne.append(
        this.#createField(CampaignEditorView.#Text.StyleAnchorLabel, styleAnchorInput),
        this.#createField(CampaignEditorView.#Text.GenreFlavorLabel, genreFlavorInput),
      );
      dialsCard.append(dialsTextRowOne);

      const dialsTextRowTwo = this.#documentRef.createElement(CampaignEditorView.#Tag.Div);
      dialsTextRowTwo.className = CampaignEditorView.#Css.ProseDialsGrid;

      const sessionFocusInput = this.#documentRef.createElement(CampaignEditorView.#Tag.Input);
      sessionFocusInput.id = CampaignEditorView.#Ids.SessionFocusInput;
      sessionFocusInput.type = CampaignEditorView.#InputType.Text;
      sessionFocusInput.className = CampaignEditorView.#Css.FieldControl;
      sessionFocusInput.maxLength = ProseDialOptions.Limits.MaxSessionFocusLength;
      sessionFocusInput.value = state.values.sessionFocus;
      sessionFocusInput.disabled = isBusy;
      sessionFocusInput.placeholder = CampaignEditorView.#Text.SessionFocusPlaceholder;
      sessionFocusInput.addEventListener(CampaignEditorView.#Event.Input, () => {
        state.values.sessionFocus = sessionFocusInput.value;
        syncDialsBadge();
        this.#syncDirtyIndicator();
      });

      const avoidWordsInput = this.#documentRef.createElement(CampaignEditorView.#Tag.Input);
      avoidWordsInput.id = CampaignEditorView.#Ids.AvoidWordsInput;
      avoidWordsInput.type = CampaignEditorView.#InputType.Text;
      avoidWordsInput.className = CampaignEditorView.#Css.FieldControl;
      avoidWordsInput.maxLength = ProseDialOptions.Limits.MaxAvoidWordsLength;
      avoidWordsInput.value = state.values.avoidWords;
      avoidWordsInput.disabled = isBusy;
      avoidWordsInput.placeholder = CampaignEditorView.#Text.AvoidWordsPlaceholder;
      avoidWordsInput.addEventListener(CampaignEditorView.#Event.Input, () => {
        state.values.avoidWords = avoidWordsInput.value;
        syncDialsBadge();
        this.#syncDirtyIndicator();
      });
      const avoidWordsField = this.#createField(CampaignEditorView.#Text.AvoidWordsLabel, avoidWordsInput);
      avoidWordsField.append(this.#createHintLine(CampaignEditorView.#Text.AvoidWordsHint));

      dialsTextRowTwo.append(
        this.#createField(CampaignEditorView.#Text.SessionFocusLabel, sessionFocusInput),
        avoidWordsField,
      );
      dialsCard.append(dialsTextRowTwo);

      proseGroup.append(coreProseCard, dialsCard);
      sectionHost.append(proseGroup);
    } else if (state.activeSection === CampaignEditorView.Section.StreetLife) {
      const streetLifeSection = this.#documentRef.createElement(CampaignEditorView.#Tag.Div);
      streetLifeSection.id = CampaignEditorView.#Ids.StreetLifeSection;
      streetLifeSection.className = CampaignEditorView.#Css.StreetLifeSection;

      const streetLifeHeader = this.#documentRef.createElement(CampaignEditorView.#Tag.Div);
      streetLifeHeader.className = CampaignEditorView.#Css.ProtocolSectionHeader;
      const streetLifeHeading = this.#documentRef.createElement(CampaignEditorView.#Tag.HeadingThree);
      streetLifeHeading.className = CampaignEditorView.#Css.SectionTitle;
      streetLifeHeading.textContent = CampaignEditorView.#Text.StreetLifeHeading;

      const streetLifeActions = this.#documentRef.createElement(CampaignEditorView.#Tag.Div);
      streetLifeActions.className = CampaignEditorView.#Css.StreetLifeActions;

      const addPoolButton = this.#documentRef.createElement(CampaignEditorView.#Tag.Button);
      addPoolButton.id = CampaignEditorView.#Ids.StreetLifeAddButton;
      addPoolButton.type = CampaignEditorView.#ButtonType.Button;
      addPoolButton.className = CampaignEditorView.#Css.ButtonSecondaryCompact;
      addPoolButton.textContent = CampaignEditorView.#Text.AddPlaceType;
      addPoolButton.disabled = isBusy || state.streetLifePools.length >= CampaignEditorView.#Defaults.MaxPoolsPerCampaign;
      addPoolButton.addEventListener(CampaignEditorView.#Event.Click, () => {
        if (this.#isBusy(state) || state.streetLifePools.length >= CampaignEditorView.#Defaults.MaxPoolsPerCampaign) {
          return;
        }
        const nextIndex = state.streetLifePools.length;
        state.streetLifePools.push({
          label: CampaignEditorView.#Empty,
          setting: CampaignEditorView.#PoolSetting.Indoors,
          linesText: CampaignEditorView.#Empty,
        });
        state.poolsCustomized = true;
        this.#renderKeepingFocus({ returnFocusId: `${CampaignEditorView.#Ids.StreetLifeLabelPrefix}${nextIndex}` });
      });
      streetLifeActions.append(addPoolButton);

      const selectedDefaultPools = WorldDefaultChoices.poolsFor(
        state.worldDefaultSets,
        state.values.worldDefault,
        state.values.worldDefaultExplicit,
      );
      if (selectedDefaultPools.length > CampaignEditorView.#ZeroLength && this.#onRequestConfirm !== null) {
        const resetPoolsButton = this.#documentRef.createElement(CampaignEditorView.#Tag.Button);
        resetPoolsButton.id = CampaignEditorView.#Ids.StreetLifeResetButton;
        resetPoolsButton.type = CampaignEditorView.#ButtonType.Button;
        resetPoolsButton.className = CampaignEditorView.#Css.ButtonSecondaryCompact;
        resetPoolsButton.textContent = CampaignEditorView.#Text.ResetToDefault;
        resetPoolsButton.disabled = isBusy;
        resetPoolsButton.addEventListener(CampaignEditorView.#Event.Click, () => {
          if (this.#isBusy(state)) {
            return;
          }
          this.#onRequestConfirm({
            title: CampaignEditorView.#Text.ResetPoolsTitle,
            message: CampaignEditorView.#Text.ResetPoolsMessage,
            confirmLabel: CampaignEditorView.#Text.ResetPoolsConfirm,
            busyLabel: CampaignEditorView.#Text.ResetPoolsBusy,
            /**
             * @returns {void}
             */
            onConfirm: () => {
              if (this.#state !== state) {
                return;
              }
              const freshDefaultPools = WorldDefaultChoices.poolsFor(
                state.worldDefaultSets,
                state.values.worldDefault,
                state.values.worldDefaultExplicit,
              );
              state.streetLifePools = CampaignEditorView.#poolsToDraft(freshDefaultPools);
              state.poolsCustomized = false;
              this.#renderKeepingFocus({ returnFocusId: CampaignEditorView.#Ids.StreetLifeResetButton });
            },
          });
        });
        streetLifeActions.append(resetPoolsButton);
      }

      streetLifeHeader.append(streetLifeHeading, streetLifeActions);
      streetLifeSection.append(streetLifeHeader);

      if (state.streetLifePools.length === CampaignEditorView.#ZeroLength) {
        streetLifeSection.append(this.#createHintLine(CampaignEditorView.#Text.StreetLifeEmptyHint));
      } else {
        for (let poolIndex = CampaignEditorView.#ZeroLength; poolIndex < state.streetLifePools.length; poolIndex += CampaignEditorView.#One) {
          const poolDraft = state.streetLifePools[poolIndex];
          const poolCard = this.#documentRef.createElement(CampaignEditorView.#Tag.Div);
          poolCard.className = CampaignEditorView.#Css.StreetLifePoolCard;

          const poolHeader = this.#documentRef.createElement(CampaignEditorView.#Tag.Div);
          poolHeader.className = CampaignEditorView.#Css.StreetLifePoolHeader;

          const labelInput = this.#documentRef.createElement(CampaignEditorView.#Tag.Input);
          labelInput.id = `${CampaignEditorView.#Ids.StreetLifeLabelPrefix}${poolIndex}`;
          labelInput.type = CampaignEditorView.#InputType.Text;
          labelInput.className = CampaignEditorView.#Css.FieldControl;
          labelInput.required = true;
          labelInput.setAttribute(CampaignEditorView.#Aria.Required, CampaignEditorView.#Aria.True);
          labelInput.maxLength = CampaignEditorView.#Defaults.MaxPoolLabelLength;
          labelInput.value = poolDraft.label;
          labelInput.disabled = isBusy;
          labelInput.placeholder = CampaignEditorView.#Text.PlaceNamePlaceholder;
          labelInput.addEventListener(CampaignEditorView.#Event.Input, () => {
            poolDraft.label = labelInput.value;
            state.poolsCustomized = true;
            this.#syncDirtyIndicator();
          });

          const settingSelect = this.#createSelect({
            id: `${CampaignEditorView.#Ids.StreetLifeSettingPrefix}${poolIndex}`,
            options: CampaignEditorView.#PoolSettingOptions,
            value: poolDraft.setting,
            disabled: isBusy,
            /**
             * @param {string} nextSetting
             * @returns {void}
             */
            onChange: (nextSetting) => {
              poolDraft.setting = nextSetting;
              state.poolsCustomized = true;
              this.#syncDirtyIndicator();
            },
          });

          const removePoolButton = this.#documentRef.createElement(CampaignEditorView.#Tag.Button);
          removePoolButton.id = `${CampaignEditorView.#Ids.StreetLifeRemovePrefix}${poolIndex}`;
          removePoolButton.type = CampaignEditorView.#ButtonType.Button;
          removePoolButton.className = CampaignEditorView.#Css.ButtonDangerCompact;
          removePoolButton.textContent = CampaignEditorView.#Text.RemovePool;
          removePoolButton.disabled = isBusy;
          removePoolButton.addEventListener(CampaignEditorView.#Event.Click, () => {
            if (this.#isBusy(state)) {
              return;
            }
            state.streetLifePools.splice(poolIndex, CampaignEditorView.#One);
            state.poolsCustomized = true;
            this.#renderKeepingFocus({ returnFocusId: CampaignEditorView.#Ids.StreetLifeAddButton });
          });

          poolHeader.append(
            this.#createField(CampaignEditorView.#Text.PlaceNameLabel, labelInput, { required: true }),
            this.#createField(CampaignEditorView.#Text.PoolSettingLabel, settingSelect),
            removePoolButton,
          );

          const linesInput = this.#documentRef.createElement(CampaignEditorView.#Tag.Textarea);
          linesInput.id = `${CampaignEditorView.#Ids.StreetLifeLinesPrefix}${poolIndex}`;
          linesInput.className = CampaignEditorView.#Css.FieldControl;
          linesInput.rows = CampaignEditorView.#Defaults.PoolLinesRows;
          linesInput.required = true;
          linesInput.setAttribute(CampaignEditorView.#Aria.Required, CampaignEditorView.#Aria.True);
          linesInput.value = poolDraft.linesText;
          linesInput.disabled = isBusy;
          linesInput.placeholder = CampaignEditorView.#Text.PoolStrokesPlaceholder;
          linesInput.addEventListener(CampaignEditorView.#Event.Input, () => {
            poolDraft.linesText = linesInput.value;
            state.poolsCustomized = true;
            this.#syncDirtyIndicator();
          });

          poolCard.append(
            poolHeader,
            this.#createField(CampaignEditorView.#Text.PoolStrokesLabel, linesInput, { required: true }),
          );
          streetLifeSection.append(poolCard);
        }
      }
      sectionHost.append(streetLifeSection);
    } else if (state.activeSection === CampaignEditorView.Section.Encounters) {
      const visualStyleRow = this.#documentRef.createElement(CampaignEditorView.#Tag.Div);
      visualStyleRow.className = CampaignEditorView.#Css.FieldPair;
      visualStyleRow.append(
        this.#createField(
          CampaignEditorView.#Text.VisualStylePresetLabel,
          this.#createSelect({
            id: CampaignEditorView.#Ids.VisualStylePresetSelect,
            options: CampaignEditorView.#VisualStylePresetOptions,
            value: state.values.visualStylePreset,
            disabled: isBusy,
            /**
             * @param {string} nextVal
             * @returns {void}
             */
            onChange: (nextVal) => {
              state.values.visualStylePreset = nextVal;
              this.#syncDirtyIndicator();
            },
          }),
        ),
        this.#createField(
          CampaignEditorView.#Text.VisualStyleAspectLabel,
          this.#createSelect({
            id: CampaignEditorView.#Ids.VisualStyleAspectSelect,
            options: CampaignEditorView.#VisualStyleAspectOptions,
            value: state.values.visualStyleAspectRatio,
            disabled: isBusy,
            /**
             * @param {string} nextVal
             * @returns {void}
             */
            onChange: (nextVal) => {
              state.values.visualStyleAspectRatio = nextVal;
              this.#syncDirtyIndicator();
            },
          }),
        ),
      );
      sectionHost.append(visualStyleRow);

      const visualCustomInput = this.#documentRef.createElement(CampaignEditorView.#Tag.Input);
      visualCustomInput.id = CampaignEditorView.#Ids.VisualStyleCustomInput;
      visualCustomInput.type = CampaignEditorView.#InputType.Text;
      visualCustomInput.className = CampaignEditorView.#Css.FieldControl;
      visualCustomInput.maxLength = CampaignEditorView.#Defaults.MaxVisualCustomStyleLength;
      visualCustomInput.value = state.values.visualStyleCustom;
      visualCustomInput.disabled = isBusy;
      visualCustomInput.placeholder = CampaignEditorView.#Text.VisualStyleCustomPlaceholder;
      visualCustomInput.addEventListener(CampaignEditorView.#Event.Input, () => {
        state.values.visualStyleCustom = visualCustomInput.value;
        this.#syncDirtyIndicator();
      });
      sectionHost.append(this.#createField(CampaignEditorView.#Text.VisualStyleCustomLabel, visualCustomInput));

      const forcedInput = this.#documentRef.createElement(CampaignEditorView.#Tag.Input);
      forcedInput.id = CampaignEditorView.#Ids.ForcedRelationInput;
      forcedInput.type = CampaignEditorView.#InputType.Text;
      forcedInput.className = CampaignEditorView.#Css.FieldControl;
      forcedInput.maxLength = CampaignEditorView.#Defaults.MaxForcedRelationLength;
      forcedInput.value = state.values.forcedRelation;
      forcedInput.disabled = isBusy;
      forcedInput.placeholder = CampaignEditorView.#Text.ForcedRelationPlaceholder;
      forcedInput.addEventListener(CampaignEditorView.#Event.Input, () => {
        state.values.forcedRelation = forcedInput.value;
        this.#syncDirtyIndicator();
      });
      const forcedField = this.#createField(CampaignEditorView.#Text.ForcedRelationLabel, forcedInput);

      const presetRow = this.#documentRef.createElement(CampaignEditorView.#Tag.Div);
      presetRow.className = CampaignEditorView.#Css.PresetRow;
      const trimmedCurrentPreset = state.values.forcedRelation.trim();
      for (let presetIndex = CampaignEditorView.#ZeroLength; presetIndex < CampaignEditorView.#ForcedRelationPresets.length; presetIndex += CampaignEditorView.#One) {
        const presetText = CampaignEditorView.#ForcedRelationPresets[presetIndex];
        const presetBtn = this.#documentRef.createElement(CampaignEditorView.#Tag.Button);
        presetBtn.id = `${CampaignEditorView.#Ids.ForcedPresetPrefix}${presetIndex}`;
        presetBtn.type = CampaignEditorView.#ButtonType.Button;
        presetBtn.className = trimmedCurrentPreset === presetText
          ? CampaignEditorView.#Css.PresetChipActive
          : CampaignEditorView.#Css.PresetChip;
        presetBtn.textContent = presetText;
        presetBtn.disabled = isBusy;
        presetBtn.addEventListener(CampaignEditorView.#Event.Click, () => {
          state.values.forcedRelation = presetText;
          this.#renderKeepingFocus({ returnFocusId: presetBtn.id });
        });
        presetRow.append(presetBtn);
      }
      const clearPresetBtn = this.#documentRef.createElement(CampaignEditorView.#Tag.Button);
      clearPresetBtn.id = CampaignEditorView.#Ids.ForcedClearButton;
      clearPresetBtn.type = CampaignEditorView.#ButtonType.Button;
      clearPresetBtn.className = CampaignEditorView.#Css.PresetChip;
      clearPresetBtn.textContent = CampaignEditorView.#Text.Clear;
      clearPresetBtn.disabled = isBusy;
      clearPresetBtn.addEventListener(CampaignEditorView.#Event.Click, () => {
        state.values.forcedRelation = CampaignEditorView.#Empty;
        this.#renderKeepingFocus({ returnFocusId: CampaignEditorView.#Ids.ForcedRelationInput });
      });
      presetRow.append(clearPresetBtn);
      forcedField.append(presetRow);
      sectionHost.append(forcedField);

      const oddsRow = this.#documentRef.createElement(CampaignEditorView.#Tag.Div);
      oddsRow.className = CampaignEditorView.#Css.FieldPair;

      oddsRow.append(this.#createField(
        CampaignEditorView.#Text.PublicOddsLabel,
        this.#createNumberInput({
          id: CampaignEditorView.#Ids.PublicOddsInput,
          value: state.values.encounterPublicOdds,
          disabled: isBusy,
          /**
           * @param {string} nextValue
           * @returns {void}
           */
          onInput: (nextValue) => {
            state.values.encounterPublicOdds = nextValue;
            this.#syncDirtyIndicator();
          },
        }),
      ));

      oddsRow.append(this.#createField(
        CampaignEditorView.#Text.PrivateOddsLabel,
        this.#createNumberInput({
          id: CampaignEditorView.#Ids.PrivateOddsInput,
          value: state.values.encounterPrivateOdds,
          disabled: isBusy,
          /**
           * @param {string} nextValue
           * @returns {void}
           */
          onInput: (nextValue) => {
            state.values.encounterPrivateOdds = nextValue;
            this.#syncDirtyIndicator();
          },
        }),
      ));

      if (!isSolo) {
        oddsRow.append(this.#createField(
          CampaignEditorView.#Text.ScribeIntervalLabel,
          this.#createNumberInput({
            id: CampaignEditorView.#Ids.ScribeIntervalInput,
            value: state.values.scribeInterval,
            disabled: isBusy,
            /**
             * @param {string} nextValue
             * @returns {void}
             */
            onInput: (nextValue) => {
              state.values.scribeInterval = nextValue;
              this.#syncDirtyIndicator();
            },
          }),
        ));
      }

      sectionHost.append(oddsRow);

      const autoAdvanceRow = this.#documentRef.createElement(CampaignEditorView.#Tag.Label);
      autoAdvanceRow.className = CampaignEditorView.#Css.CheckboxRow;
      const autoAdvanceBox = this.#documentRef.createElement(CampaignEditorView.#Tag.Input);
      autoAdvanceBox.id = CampaignEditorView.#Ids.AutoAdvanceClockInput;
      autoAdvanceBox.type = CampaignEditorView.#InputType.Checkbox;
      autoAdvanceBox.checked = state.values.autoAdvanceClock;
      autoAdvanceBox.disabled = isBusy;
      autoAdvanceBox.addEventListener(CampaignEditorView.#Event.Change, () => {
        state.values.autoAdvanceClock = autoAdvanceBox.checked;
        this.#syncDirtyIndicator();
      });
      const autoAdvanceText = this.#documentRef.createElement(CampaignEditorView.#Tag.Span);
      autoAdvanceText.textContent = CampaignEditorView.#Text.AutoAdvanceClockLabel;
      autoAdvanceRow.append(autoAdvanceBox, autoAdvanceText);
      sectionHost.append(autoAdvanceRow);

      if (!isSolo) {
        sectionHost.append(this.#createField(
          CampaignEditorView.#Text.BrainAutoApplyLabel,
          this.#createSelect({
            id: CampaignEditorView.#Ids.BrainAutoApplySelect,
            value: state.values.brainAutoApply,
            options: CampaignEditorView.#BrainAutoApplyOptions,
            disabled: isBusy,
            /**
             * @param {string} nextValue
             * @returns {void}
             */
            onChange: (nextValue) => {
              state.values.brainAutoApply = nextValue;
              this.#syncDirtyIndicator();
            },
          }),
        ));
      }

      const playerSelect = this.#documentRef.createElement(CampaignEditorView.#Tag.Select);
      playerSelect.id = CampaignEditorView.#Ids.PlayerSelect;
      playerSelect.className = CampaignEditorView.#Css.FieldControl;
      playerSelect.disabled = isBusy;

      const noneOption = this.#documentRef.createElement(CampaignEditorView.#Tag.Option);
      noneOption.value = CampaignEditorView.#Empty;
      noneOption.textContent = CampaignEditorView.#Text.PlayerNoneOption;
      playerSelect.append(noneOption);

      for (const character of state.characters) {
        const option = this.#documentRef.createElement(CampaignEditorView.#Tag.Option);
        option.value = character.id;
        option.textContent = `${character.name}${CampaignEditorView.#Text.PlayerHandlePrefix}${character.slug}${CampaignEditorView.#Text.PlayerHandleSuffix}`;
        playerSelect.append(option);
      }
      playerSelect.value = state.values.playerCharacterId;
      playerSelect.addEventListener(CampaignEditorView.#Event.Change, () => {
        state.values.playerCharacterId = playerSelect.value;
        this.#syncDirtyIndicator();
      });
      sectionHost.append(this.#createField(CampaignEditorView.#Text.PlayerLabel, playerSelect));
    } else if (state.activeSection === CampaignEditorView.Section.Protocol) {
      sectionHost.append(this.#createProtocolSection(state, {
        headingText: CampaignEditorView.#Text.RulesHeading,
        loadingText: CampaignEditorView.#Text.RulesLoading,
        failedText: CampaignEditorView.#Text.RulesLoadFailed,
        headerAction: canResetProtocol
          ? this.#createResetButton({
            id: CampaignEditorView.#Ids.ResetRulesButton,
            label: CampaignEditorView.#Text.ResetRules,
            loading: state.resettingRules,
            disabled: isBusy,
            /**
             * @returns {void}
             */
            onClick: () => {
              void this.#runProtocolReset(state, {
                flagKey: CampaignEditorView.#StateKey.ResettingRules,
                errorKey: CampaignEditorView.#StateKey.ResetRulesError,
                returnFocusId: CampaignEditorView.#Ids.ResetRulesButton,
                /**
                 * @param {{groups: Array<object>}} defaults
                 * @returns {void}
                 */
                onLoaded: (defaults) => {
                  const previousGroups = state.groups;
                  const defaultRuleIds = new Set();
                  const nextGroups = defaults.groups.map((group) => ({
                    key: group.key,
                    label: group.label,
                    entries: group.rules.map((defaultRule) => {
                      defaultRuleIds.add(defaultRule.ruleId);
                      const persistedRule = state.loadedRulesById.get(defaultRule.ruleId) ?? null;
                      return {
                        rule: persistedRule ?? defaultRule,
                        enabled: defaultRule.enabled,
                        text: defaultRule.text,
                        isNewFromDefaults: persistedRule === null,
                      };
                    }),
                  }));
                  for (const previousGroup of previousGroups) {
                    for (const entry of previousGroup.entries) {
                      if (state.loadedRulesById.has(entry.rule.ruleId) && !defaultRuleIds.has(entry.rule.ruleId)) {
                        const targetGroup = nextGroups.find((group) => group.key === previousGroup.key) ?? null;
                        if (targetGroup !== null) {
                          targetGroup.entries.push(entry);
                        } else {
                          nextGroups.push({
                            key: previousGroup.key,
                            label: previousGroup.label,
                            entries: [entry],
                          });
                        }
                      }
                    }
                  }
                  state.ruleErrors.clear();
                  if (state.errorMessage === CampaignEditorView.#Errors.RuleTextEmpty) {
                    state.errorMessage = CampaignEditorView.#Empty;
                  }
                  state.groups = nextGroups;
                },
              });
            },
          })
          : null,
        resetErrorText: state.resetRulesError.length > CampaignEditorView.#ZeroLength
          ? `${CampaignEditorView.#Text.ResetRulesFailed}${state.resetRulesError}`
          : CampaignEditorView.#Empty,
        /**
         * @returns {void}
         */
        onDismissResetError: () => {
          state.resetRulesError = CampaignEditorView.#Empty;
          this.#renderKeepingFocus();
        },
        /**
         * @param {HTMLElement} section
         * @returns {void}
         */
        appendLoaded: (section) => {
          for (const [groupIndex, group] of state.groups.entries()) {
            const groupSection = CollapsibleSection.build({
              documentRef: this.#documentRef,
              id: `${CampaignEditorView.#Ids.RuleGroupPrefix}${groupIndex}`,
              key: group.key,
              title: group.label,
              openKeys: state.openGroups,
            });
            for (const entry of group.entries) {
              const ruleId = entry.rule.ruleId;
              const ruleBlock = this.#documentRef.createElement(CampaignEditorView.#Tag.Div);
              ruleBlock.className = CampaignEditorView.#Css.FieldGroup;

              const enabledLabel = this.#documentRef.createElement(CampaignEditorView.#Tag.Label);
              enabledLabel.className = CampaignEditorView.#Css.CheckboxRow;
              const enabledBox = this.#documentRef.createElement(CampaignEditorView.#Tag.Input);
              enabledBox.id = `${CampaignEditorView.#Ids.RuleEnabledPrefix}${ruleId}`;
              enabledBox.type = CampaignEditorView.#InputType.Checkbox;
              enabledBox.checked = entry.enabled;
              enabledBox.disabled = isBusy;
              enabledBox.addEventListener(CampaignEditorView.#Event.Change, () => {
                entry.enabled = enabledBox.checked;
                this.#syncDirtyIndicator();
              });
              const enabledText = this.#documentRef.createElement(CampaignEditorView.#Tag.Span);
              enabledText.textContent = entry.rule.title;
              enabledLabel.append(enabledBox, enabledText);
              ruleBlock.append(enabledLabel);

              const textInput = this.#documentRef.createElement(CampaignEditorView.#Tag.Textarea);
              textInput.id = `${CampaignEditorView.#Ids.RuleTextPrefix}${ruleId}`;
              textInput.className = CampaignEditorView.#Css.FieldControl;
              textInput.rows = CampaignEditorView.#Defaults.RuleTextRows;
              textInput.value = entry.text;
              textInput.disabled = isBusy;
              textInput.required = true;
              textInput.setAttribute(CampaignEditorView.#Aria.Required, CampaignEditorView.#Aria.True);
              textInput.setAttribute(CampaignEditorView.#Aria.Label, `${CampaignEditorView.#Text.RuleTextAriaPrefix}${entry.rule.title}`);
              textInput.addEventListener(CampaignEditorView.#Event.Input, () => {
                entry.text = textInput.value;
                this.#syncDirtyIndicator();
              });
              ruleBlock.append(this.#createField(CampaignEditorView.#Text.RuleTextLabel, textInput, { required: true }));
              if (state.ruleErrors.has(ruleId)) {
                const errorLine = AlertBanner.build({
                  documentRef: this.#documentRef,
                  message: CampaignEditorView.#Errors.RuleTextEmpty,
                  className: CampaignEditorView.#Css.AlertDanger,
                  isAlertRole: true,
                  /**
                   * @returns {void}
                   */
                  onDismiss: () => {
                    state.ruleErrors.delete(ruleId);
                    this.#renderKeepingFocus();
                  },
                });
                errorLine.id = `${CampaignEditorView.#Ids.RuleErrorPrefix}${ruleId}`;
                textInput.setAttribute(CampaignEditorView.#Aria.Invalid, CampaignEditorView.#Aria.True);
                textInput.setAttribute(CampaignEditorView.#Aria.DescribedBy, errorLine.id);
                ruleBlock.append(errorLine);
              }
              groupSection.content.append(ruleBlock);
            }
            section.append(groupSection.details);
          }
        },
      }));

      sectionHost.append(this.#createProtocolSection(state, {
        headingText: CampaignEditorView.#Text.SceneStylesHeading,
        loadingText: CampaignEditorView.#Text.SceneStylesLoading,
        failedText: CampaignEditorView.#Text.SceneStylesLoadFailed,
        headerAction: canResetProtocol
          ? this.#createResetButton({
            id: CampaignEditorView.#Ids.ResetStylesButton,
            label: CampaignEditorView.#Text.ResetStyles,
            loading: state.resettingStyles,
            disabled: isBusy,
            /**
             * @returns {void}
             */
            onClick: () => {
              void this.#runProtocolReset(state, {
                flagKey: CampaignEditorView.#StateKey.ResettingStyles,
                errorKey: CampaignEditorView.#StateKey.ResetStylesError,
                returnFocusId: CampaignEditorView.#Ids.ResetStylesButton,
                /**
                 * @param {{sceneStyles?: Record<string, string>, sceneStyleProfiles?: Record<string, object>}} defaults
                 * @returns {void}
                 */
                onLoaded: (defaults) => {
                  for (const styleEntry of state.styleEntries) {
                    const nextProfile = ProseDialOptions.normalizeSceneStyleProfile(
                      styleEntry.option,
                      defaults.sceneStyleProfiles,
                      defaults.sceneStyles,
                    );
                    styleEntry.profile.text = nextProfile.text;
                    styleEntry.profile.proseDensity = nextProfile.proseDensity;
                    styleEntry.profile.showTell = nextProfile.showTell;
                    styleEntry.profile.proseSample = nextProfile.proseSample;
                  }
                },
              });
            },
          })
          : null,
        resetErrorText: state.resetStylesError.length > CampaignEditorView.#ZeroLength
          ? `${CampaignEditorView.#Text.ResetStylesFailed}${state.resetStylesError}`
          : CampaignEditorView.#Empty,
        /**
         * @returns {void}
         */
        onDismissResetError: () => {
          state.resetStylesError = CampaignEditorView.#Empty;
          this.#renderKeepingFocus();
        },
        /**
         * @param {HTMLElement} section
         * @returns {void}
         */
        appendLoaded: (section) => {
          const profilesByStyle = Object.fromEntries(
            state.styleEntries.map((styleEntry) => [styleEntry.option.value, styleEntry.profile]),
          );
          section.append(
            SceneStyleProfileEditor.build({
              documentRef: this.#documentRef,
              idPrefix: CampaignEditorView.#Ids.SceneStylePrefix,
              profiles: profilesByStyle,
              activeStyle: state.activeStyleKey,
              disabled: isBusy,
              /**
               * @param {string} nextStyle
               * @param {string} tabId
               * @returns {void}
               */
              onSelectStyle: (nextStyle, tabId) => {
                state.activeStyleKey = nextStyle;
                this.#renderKeepingFocus({ returnFocusId: tabId });
              },
              /**
               * @returns {void}
               */
              onChangeProfile: () => {
                this.#syncDirtyIndicator();
              },
            }),
          );
        },
      }));

      sectionHost.append(this.#createProtocolSection(state, {
        headingText: CampaignEditorView.#Text.ContentGuidanceHeading,
        loadingText: CampaignEditorView.#Text.ContentGuidanceLoading,
        failedText: CampaignEditorView.#Text.ContentGuidanceLoadFailed,
        headerAction: canResetProtocol
          ? this.#createResetButton({
            id: CampaignEditorView.#Ids.ResetContentGuidanceButton,
            label: CampaignEditorView.#Text.ResetContentGuidance,
            loading: state.resettingContentGuidance,
            disabled: isBusy,
            /**
             * @returns {void}
             */
            onClick: () => {
              void this.#runProtocolReset(state, {
                flagKey: CampaignEditorView.#StateKey.ResettingContentGuidance,
                errorKey: CampaignEditorView.#StateKey.ResetContentGuidanceError,
                returnFocusId: CampaignEditorView.#Ids.ResetContentGuidanceButton,
                /**
                 * @param {{contentGuidance?: object}} defaults
                 * @returns {void}
                 */
                onLoaded: (defaults) => {
                  if (defaults.contentGuidance !== undefined && defaults.contentGuidance !== null) {
                    state.defaultContentGuidance = defaults.contentGuidance;
                  }
                  for (const fieldDef of CampaignEditorView.#GuidanceFields) {
                    state.values[fieldDef.valueKey] = CampaignEditorView.#defaultGuidanceFor(
                      state.defaultContentGuidance,
                      fieldDef.kind,
                      state.values.contentCeiling,
                    ) ?? CampaignEditorView.#Empty;
                    state[fieldDef.customizedKey] = false;
                  }
                },
              });
            },
          })
          : null,
        resetErrorText: state.resetContentGuidanceError.length > CampaignEditorView.#ZeroLength
          ? `${CampaignEditorView.#Text.ResetContentGuidanceFailed}${state.resetContentGuidanceError}`
          : CampaignEditorView.#Empty,
        /**
         * @returns {void}
         */
        onDismissResetError: () => {
          state.resetContentGuidanceError = CampaignEditorView.#Empty;
          this.#renderKeepingFocus();
        },
        /**
         * @param {HTMLElement} section
         * @returns {void}
         */
        appendLoaded: (section) => {
          const ceilingLabel = CampaignEditorView.#ContentCeilingLabels[state.values.contentCeiling];
          const defaultStatusText = `${CampaignEditorView.#Text.GuidanceDefaultPrefix}${ceilingLabel}`;
          for (const fieldDef of CampaignEditorView.#GuidanceFields) {
            const guidanceTextarea = this.#documentRef.createElement(CampaignEditorView.#Tag.Textarea);
            guidanceTextarea.id = fieldDef.inputId;
            guidanceTextarea.className = CampaignEditorView.#Css.FieldControl;
            guidanceTextarea.rows = CampaignEditorView.#Defaults.RuleTextRows;
            guidanceTextarea.maxLength = CampaignEditorView.#Defaults.MaxContentGuidanceLength;
            guidanceTextarea.value = state.values[fieldDef.valueKey];
            guidanceTextarea.disabled = isBusy;
            const statusHint = this.#createHintLine(
              CampaignEditorView.#effectiveContentGuidance(state, fieldDef.kind) !== null
                ? CampaignEditorView.#Text.GuidanceCustomOverride
                : defaultStatusText,
            );
            statusHint.id = fieldDef.statusId;
            guidanceTextarea.addEventListener(CampaignEditorView.#Event.Input, () => {
              state.values[fieldDef.valueKey] = guidanceTextarea.value;
              const trimmed = guidanceTextarea.value.trim();
              const currentDefault = CampaignEditorView.#defaultGuidanceFor(
                state.defaultContentGuidance,
                fieldDef.kind,
                state.values.contentCeiling,
              );
              const isCustomized = trimmed.length > CampaignEditorView.#ZeroLength && trimmed !== currentDefault;
              state[fieldDef.customizedKey] = isCustomized;
              statusHint.textContent = isCustomized
                ? CampaignEditorView.#Text.GuidanceCustomOverride
                : defaultStatusText;
              this.#syncDirtyIndicator();
            });
            const fieldGroup = this.#createField(CampaignEditorView.#Text[fieldDef.labelKey], guidanceTextarea);
            fieldGroup.append(statusHint);
            section.append(fieldGroup);
          }
        },
      }));
    } else if (state.activeSection === CampaignEditorView.Section.Hooks && state.hooks !== null) {
      const campaignId = state.campaign.id;
      const hooksSection = GlossaryTab.buildStoryHooksSection({
        documentRef: this.#documentRef,
        idPrefix: CampaignEditorView.#Ids.HookPrefix,
        sectionClass: CampaignEditorView.#Css.ProtocolSection,
        state: state.hooks,
        isStale: () => this.#state !== state,
        requestRender: (focusId) => this.#renderKeepingFocus({ returnFocusId: focusId }),
        onCreate: typeof this.#onCreateHook === CampaignEditorView.#ValueType.Function
          ? async (payload) => {
              const created = await this.#onCreateHook(campaignId, payload);
              if (
                created !== null &&
                typeof created === CampaignEditorView.#ValueType.Object &&
                typeof created.id === CampaignEditorView.#ValueType.String
              ) {
                return created;
              }
              return await this.#loadHooks(campaignId);
            }
          : null,
        onUpdate: typeof this.#onUpdateHook === CampaignEditorView.#ValueType.Function
          ? async (hookId, patch) => {
              const updated = await this.#onUpdateHook(campaignId, hookId, patch);
              if (
                updated !== null &&
                typeof updated === CampaignEditorView.#ValueType.Object &&
                typeof updated.id === CampaignEditorView.#ValueType.String
              ) {
                return updated;
              }
              return await this.#loadHooks(campaignId);
            }
          : null,
        onDelete: typeof this.#onDeleteHook === CampaignEditorView.#ValueType.Function
          ? async (hook) => {
              await this.#onDeleteHook(campaignId, hook.id);
            }
          : null,
      });
      for (const textareaEl of hooksSection.querySelectorAll(CampaignEditorView.#Tag.Textarea)) {
        textareaEl.addEventListener(CampaignEditorView.#Event.Input, () => {
          this.#syncDirtyIndicator();
        });
      }
      for (const selectEl of hooksSection.querySelectorAll(CampaignEditorView.#Tag.Select)) {
        selectEl.addEventListener(CampaignEditorView.#Event.Change, () => {
          this.#syncDirtyIndicator();
        });
      }
      sectionHost.append(hooksSection);
    }

    mainCol.append(sectionHost);
    body.append(rail, mainCol);
    form.append(body);

    const footer = this.#documentRef.createElement(CampaignEditorView.#Tag.Div);
    footer.className = CampaignEditorView.#Css.Footer;

    const dangerActions = this.#documentRef.createElement(CampaignEditorView.#Tag.Div);
    dangerActions.className = CampaignEditorView.#Css.FooterDanger;
    if (this.#onRequestReset !== null) {
      dangerActions.append(this.#dangerButton(CampaignEditorView.#Text.Reset, state, isBusy, this.#onRequestReset));
    }
    if (this.#onRequestDelete !== null) {
      dangerActions.append(this.#dangerButton(CampaignEditorView.#Text.Delete, state, isBusy, this.#onRequestDelete));
    }

    const primaryActions = this.#documentRef.createElement(CampaignEditorView.#Tag.Div);
    primaryActions.className = CampaignEditorView.#Css.FooterPrimary;

    const cancelButton = this.#documentRef.createElement(CampaignEditorView.#Tag.Button);
    cancelButton.type = CampaignEditorView.#ButtonType.Button;
    cancelButton.className = CampaignEditorView.#Css.ButtonSecondary;
    cancelButton.textContent = CampaignEditorView.#Text.Cancel;
    cancelButton.disabled = isBusy;
    cancelButton.addEventListener(CampaignEditorView.#Event.Click, () => {
      if (this.#isBusy(state)) {
        return;
      }
      if (this.#onCancel !== null) {
        this.#onCancel();
        return;
      }
      this.requestDiscardIfDirty(() => {
        this.close();
      });
    });

    const saveButton = this.#documentRef.createElement(CampaignEditorView.#Tag.Button);
    saveButton.type = CampaignEditorView.#ButtonType.Submit;
    saveButton.className = state.busy
      ? CampaignEditorView.#Css.ButtonPrimaryLoading
      : CampaignEditorView.#Css.ButtonPrimary;
    saveButton.textContent = state.busy ? CampaignEditorView.#Text.Saving : CampaignEditorView.#Text.Save;
    saveButton.disabled = isBusy;

    primaryActions.append(cancelButton, saveButton);
    footer.append(dangerActions, primaryActions);
    form.append(footer);

    form.addEventListener(CampaignEditorView.#Event.Submit, async (event) => {
      event.preventDefault();
      if (this.#isBusy(state)) {
        return;
      }

      const trimmedTitle = state.values.title.trim();
      if (trimmedTitle.length === CampaignEditorView.#ZeroLength) {
        this.#failValidation(
          state,
          CampaignEditorView.Section.Basics,
          CampaignEditorView.#Ids.TitleInput,
          CampaignEditorView.#Errors.TitleRequired,
        );
        return;
      }

      if (CampaignEditorView.#ProseSampleForbiddenPattern.test(state.values.worldDirection)) {
        this.#failValidation(
          state,
          CampaignEditorView.Section.Basics,
          CampaignEditorView.#Ids.WorldDirectionInput,
          CampaignEditorView.#Errors.WorldDirectionChars,
        );
        return;
      }
      if (Array.from(state.values.worldDirection).length > CampaignEditorView.#Defaults.MaxWorldDirectionLength) {
        this.#failValidation(
          state,
          CampaignEditorView.Section.Basics,
          CampaignEditorView.#Ids.WorldDirectionInput,
          CampaignEditorView.#Errors.WorldDirectionLength,
        );
        return;
      }

      if (CampaignEditorView.#ProseSampleForbiddenPattern.test(state.values.proseSample)) {
        this.#failValidation(
          state,
          CampaignEditorView.Section.Prose,
          CampaignEditorView.#Ids.ProseSampleInput,
          CampaignEditorView.#Errors.ProseSampleChars,
        );
        return;
      }
      if (Array.from(state.values.proseSample).length > CampaignEditorView.#Defaults.MaxProseSampleLength) {
        this.#failValidation(
          state,
          CampaignEditorView.Section.Prose,
          CampaignEditorView.#Ids.ProseSampleInput,
          CampaignEditorView.#Errors.ProseSampleLength,
        );
        return;
      }

      const proseDialsError = ProseDialOptions.validateProseDials(state.values);
      if (proseDialsError !== null) {
        const dialFieldIds = {
          [ProseDialOptions.DialField.StyleAnchor]: CampaignEditorView.#Ids.StyleAnchorInput,
          [ProseDialOptions.DialField.ProseDensity]: CampaignEditorView.#Ids.ProseDensitySelect,
          [ProseDialOptions.DialField.VocabularyRegister]: CampaignEditorView.#Ids.VocabularyRegisterSelect,
          [ProseDialOptions.DialField.ShowTell]: CampaignEditorView.#Ids.ShowTellSelect,
          [ProseDialOptions.DialField.PovTightness]: CampaignEditorView.#Ids.PovTightnessSelect,
          [ProseDialOptions.DialField.GenreFlavor]: CampaignEditorView.#Ids.GenreFlavorInput,
          [ProseDialOptions.DialField.AvoidWords]: CampaignEditorView.#Ids.AvoidWordsInput,
          [ProseDialOptions.DialField.SessionFocus]: CampaignEditorView.#Ids.SessionFocusInput,
        };
        this.#failValidation(
          state,
          CampaignEditorView.Section.Prose,
          dialFieldIds[proseDialsError.field] ?? CampaignEditorView.#Ids.ProseDensitySelect,
          proseDialsError.message,
        );
        return;
      }

      if (state.streetLifePools.length > CampaignEditorView.#Defaults.MaxPoolsPerCampaign) {
        this.#failValidation(
          state,
          CampaignEditorView.Section.StreetLife,
          CampaignEditorView.#Ids.StreetLifeAddButton,
          CampaignEditorView.#Errors.PoolsTooMany,
        );
        return;
      }
      const parsedPools = [];
      const seenPoolLabels = new Set();
      for (let poolIndex = CampaignEditorView.#ZeroLength; poolIndex < state.streetLifePools.length; poolIndex += CampaignEditorView.#One) {
        const poolDraft = state.streetLifePools[poolIndex];
        const labelFieldId = `${CampaignEditorView.#Ids.StreetLifeLabelPrefix}${poolIndex}`;
        const linesFieldId = `${CampaignEditorView.#Ids.StreetLifeLinesPrefix}${poolIndex}`;
        if (!poolDraft.label.isWellFormed() || CampaignEditorView.#PoolLabelForbiddenPattern.test(poolDraft.label)) {
          this.#failValidation(
            state,
            CampaignEditorView.Section.StreetLife,
            labelFieldId,
            CampaignEditorView.#Errors.PoolLabelChars,
          );
          return;
        }
        const trimmedLabel = poolDraft.label.trim();
        if (trimmedLabel.length === CampaignEditorView.#ZeroLength) {
          this.#failValidation(
            state,
            CampaignEditorView.Section.StreetLife,
            labelFieldId,
            CampaignEditorView.#Errors.PoolLabelRequired,
          );
          return;
        }
        if (Array.from(trimmedLabel).length > CampaignEditorView.#Defaults.MaxPoolLabelLength) {
          this.#failValidation(
            state,
            CampaignEditorView.Section.StreetLife,
            labelFieldId,
            CampaignEditorView.#Errors.PoolLabelLength,
          );
          return;
        }
        const foldedLabel = trimmedLabel.toLowerCase();
        if (foldedLabel === CampaignEditorView.#NonePoolLabel) {
          this.#failValidation(
            state,
            CampaignEditorView.Section.StreetLife,
            labelFieldId,
            CampaignEditorView.#Errors.PoolLabelNone,
          );
          return;
        }
        if (seenPoolLabels.has(foldedLabel)) {
          this.#failValidation(
            state,
            CampaignEditorView.Section.StreetLife,
            labelFieldId,
            `${CampaignEditorView.#Errors.PoolLabelDuplicatePrefix}${trimmedLabel}`,
          );
          return;
        }
        seenPoolLabels.add(foldedLabel);

        const rawLines = poolDraft.linesText.split(CampaignEditorView.#LineBreakPattern);
        const parsedLines = [];
        const seenPoolLines = new Set();
        for (const rawLine of rawLines) {
          const trimmedLine = rawLine.trim();
          if (trimmedLine.length === CampaignEditorView.#ZeroLength) {
            continue;
          }
          if (!rawLine.isWellFormed() || CampaignEditorView.#ForbiddenPattern.test(rawLine)) {
            this.#failValidation(
              state,
              CampaignEditorView.Section.StreetLife,
              linesFieldId,
              CampaignEditorView.#Errors.PoolLineChars,
            );
            return;
          }
          if (Array.from(trimmedLine).length > CampaignEditorView.#Defaults.MaxLineLength) {
            this.#failValidation(
              state,
              CampaignEditorView.Section.StreetLife,
              linesFieldId,
              CampaignEditorView.#Errors.PoolLineLength,
            );
            return;
          }
          const foldedLine = trimmedLine.toLowerCase();
          if (seenPoolLines.has(foldedLine)) {
            continue;
          }
          seenPoolLines.add(foldedLine);
          parsedLines.push(trimmedLine);
        }
        if (parsedLines.length === CampaignEditorView.#ZeroLength) {
          this.#failValidation(
            state,
            CampaignEditorView.Section.StreetLife,
            linesFieldId,
            CampaignEditorView.#Errors.PoolLinesRequired,
          );
          return;
        }
        if (parsedLines.length > CampaignEditorView.#Defaults.MaxLinesPerPool) {
          this.#failValidation(
            state,
            CampaignEditorView.Section.StreetLife,
            linesFieldId,
            CampaignEditorView.#Errors.PoolLinesTooMany,
          );
          return;
        }
        parsedPools.push({
          label: trimmedLabel,
          setting: CampaignEditorView.#PoolSettingSet.has(poolDraft.setting)
            ? poolDraft.setting
            : CampaignEditorView.#PoolSetting.Outdoors,
          lines: parsedLines,
        });
      }

      if (CampaignEditorView.#NulCharPattern.test(state.values.visualStyleCustom)) {
        this.#failValidation(
          state,
          CampaignEditorView.Section.Encounters,
          CampaignEditorView.#Ids.VisualStyleCustomInput,
          CampaignEditorView.#Errors.VisualStyleCustomNul,
        );
        return;
      }
      const trimmedVisualCustom = state.values.visualStyleCustom.trim();
      if (trimmedVisualCustom.length > CampaignEditorView.#Defaults.MaxVisualCustomStyleLength) {
        this.#failValidation(
          state,
          CampaignEditorView.Section.Encounters,
          CampaignEditorView.#Ids.VisualStyleCustomInput,
          CampaignEditorView.#Errors.VisualStyleCustomLength,
        );
        return;
      }

      if (CampaignEditorView.#ForbiddenPattern.test(state.values.forcedRelation)) {
        this.#failValidation(
          state,
          CampaignEditorView.Section.Encounters,
          CampaignEditorView.#Ids.ForcedRelationInput,
          CampaignEditorView.#Errors.ForcedRelationChars,
        );
        return;
      }
      const trimmedForcedRelation = state.values.forcedRelation.trim();
      if (Array.from(trimmedForcedRelation).length > CampaignEditorView.#Defaults.MaxForcedRelationLength) {
        this.#failValidation(
          state,
          CampaignEditorView.Section.Encounters,
          CampaignEditorView.#Ids.ForcedRelationInput,
          CampaignEditorView.#Errors.ForcedRelationLength,
        );
        return;
      }

      const publicOdds = Number.parseInt(state.values.encounterPublicOdds, CampaignEditorView.#DecimalRadix);
      const privateOdds = Number.parseInt(state.values.encounterPrivateOdds, CampaignEditorView.#DecimalRadix);
      if (
        !CampaignEditorView.#DigitsPattern.test(state.values.encounterPublicOdds.trim()) ||
        !Number.isSafeInteger(publicOdds) ||
        publicOdds < CampaignEditorView.#ZeroLength
      ) {
        this.#failValidation(
          state,
          CampaignEditorView.Section.Encounters,
          CampaignEditorView.#Ids.PublicOddsInput,
          CampaignEditorView.#Errors.PublicOddsInvalid,
        );
        return;
      }
      if (
        !CampaignEditorView.#DigitsPattern.test(state.values.encounterPrivateOdds.trim()) ||
        !Number.isSafeInteger(privateOdds) ||
        privateOdds < CampaignEditorView.#ZeroLength
      ) {
        this.#failValidation(
          state,
          CampaignEditorView.Section.Encounters,
          CampaignEditorView.#Ids.PrivateOddsInput,
          CampaignEditorView.#Errors.PrivateOddsInvalid,
        );
        return;
      }

      let scribeInterval = CampaignEditorView.#ZeroLength;
      if (isSolo) {
        scribeInterval = Number(state.values.scribeInterval);
      } else {
        scribeInterval = Number.parseInt(state.values.scribeInterval, CampaignEditorView.#DecimalRadix);
        if (
          !CampaignEditorView.#DigitsPattern.test(state.values.scribeInterval.trim()) ||
          !Number.isSafeInteger(scribeInterval) ||
          scribeInterval < CampaignEditorView.#ZeroLength
        ) {
          this.#failValidation(
            state,
            CampaignEditorView.Section.Encounters,
            CampaignEditorView.#Ids.ScribeIntervalInput,
            CampaignEditorView.#Errors.ScribeIntervalInvalid,
          );
          return;
        }
      }

      state.ruleErrors = new Set();
      let firstFailingRuleId = CampaignEditorView.#Empty;
      for (const group of state.groups) {
        for (const entry of group.entries) {
          if (entry.text.trim().length === CampaignEditorView.#ZeroLength) {
            state.ruleErrors.add(entry.rule.ruleId);
            state.openGroups.add(group.key);
            if (firstFailingRuleId.length === CampaignEditorView.#ZeroLength) {
              firstFailingRuleId = entry.rule.ruleId;
            }
          }
        }
      }
      if (state.ruleErrors.size > CampaignEditorView.#ZeroLength) {
        this.#failValidation(
          state,
          CampaignEditorView.Section.Protocol,
          `${CampaignEditorView.#Ids.RuleTextPrefix}${firstFailingRuleId}`,
          CampaignEditorView.#Errors.RuleTextEmpty,
        );
        return;
      }

      if (state.protocolPhase === CampaignEditorView.#ProtocolPhase.Loaded) {
        for (const styleEntry of state.styleEntries) {
          const styleProfileError = ProseDialOptions.validateSceneStyleProfile(styleEntry.profile);
          if (styleProfileError !== null) {
            state.activeStyleKey = styleEntry.option.value;
            this.#failValidation(
              state,
              CampaignEditorView.Section.Protocol,
              SceneStyleProfileEditor.fieldIdFor(
                CampaignEditorView.#Ids.SceneStylePrefix,
                styleEntry.option.value,
                styleProfileError.field,
              ),
              styleProfileError.message,
            );
            return;
          }
        }
        for (const fieldDef of CampaignEditorView.#GuidanceFields) {
          const guidanceText = state.values[fieldDef.valueKey];
          if (CampaignEditorView.#ProseSampleForbiddenPattern.test(guidanceText)) {
            this.#failValidation(
              state,
              CampaignEditorView.Section.Protocol,
              fieldDef.inputId,
              CampaignEditorView.#Errors[fieldDef.charsErrorKey],
            );
            return;
          }
          if (Array.from(guidanceText).length > CampaignEditorView.#Defaults.MaxContentGuidanceLength) {
            this.#failValidation(
              state,
              CampaignEditorView.Section.Protocol,
              fieldDef.inputId,
              CampaignEditorView.#Errors[fieldDef.lengthErrorKey],
            );
            return;
          }
        }
      }

      const payload = {
        title: trimmedTitle,
        premise: state.values.premise,
        secretPremise: state.values.secretPremise,
        styleNotes: state.values.styleNotes,
        visualStyle: {
          stylePreset: state.values.visualStylePreset,
          customStyle: trimmedVisualCustom,
          aspectRatio: state.values.visualStyleAspectRatio,
        },
        replyLength: state.values.replyLength,
        prosePov: state.values.prosePov,
        proseTense: state.values.proseTense,
        contentCeiling: state.values.contentCeiling,
        ambienceCadence: state.values.ambienceCadence,
        refusalPolicy: state.values.refusalPolicy,
        directorInitiative: state.values.directorInitiative,
        proseSample: state.values.proseSample,
        styleAnchor: state.values.styleAnchor,
        proseDensity: state.values.proseDensity,
        vocabularyRegister: state.values.vocabularyRegister,
        showTell: state.values.showTell,
        povTightness: state.values.povTightness,
        genreFlavor: state.values.genreFlavor,
        avoidWords: state.values.avoidWords,
        sessionFocus: state.values.sessionFocus,
        encounterPublicOdds: publicOdds,
        encounterPrivateOdds: privateOdds,
        autoAdvanceClock: state.values.autoAdvanceClock,
        scribeInterval,
        streetLifePools: parsedPools,
      };
      if (state.values.worldDirection !== state.baseline.values.worldDirection) {
        payload.worldDirection = state.values.worldDirection;
      }
      if (!isSolo) {
        if (state.values.brainAutoApply === CampaignEditorView.#BrainAutoApplyMode.Auto) {
          payload.brainAutoApply = true;
        } else if (state.values.brainAutoApply === CampaignEditorView.#BrainAutoApplyMode.Manual) {
          payload.brainAutoApply = false;
        } else {
          payload.brainAutoApply = null;
        }
      }
      if (state.values.worldDefault !== state.storedWorldDefault) {
        payload.worldDefault = state.values.worldDefault === CampaignEditorView.#Empty
          ? null
          : state.values.worldDefault;
      }
      if (
        state.values.worldDefault !== CampaignEditorView.#Empty &&
        state.values.worldDefaultExplicit !== state.storedWorldDefaultExplicit
      ) {
        payload.worldDefaultExplicit = state.values.worldDefaultExplicit;
      }
      payload.playerCharacterId = state.values.playerCharacterId.length > CampaignEditorView.#ZeroLength
        ? state.values.playerCharacterId
        : null;
      if (trimmedForcedRelation !== state.originalForcedRelation) {
        const existingConfig = state.campaign.encounterConfig;
        payload.encounterConfig = existingConfig !== null && typeof existingConfig === CampaignEditorView.#ValueType.Object
          ? { ...existingConfig, forcedRelation: trimmedForcedRelation }
          : { forcedRelation: trimmedForcedRelation };
      }

      if (state.protocolPhase === CampaignEditorView.#ProtocolPhase.Loaded) {
        const changedRules = [];
        for (const group of state.groups) {
          for (const entry of group.entries) {
            const trimmedText = entry.text.trim();
            if (entry.isNewFromDefaults === true) {
              changedRules.push({
                ruleId: entry.rule.ruleId,
                enabled: entry.enabled,
                text: trimmedText,
              });
              continue;
            }
            const enabledChanged = entry.enabled !== entry.rule.enabled;
            const textChanged = trimmedText !== entry.rule.text;
            if (enabledChanged || textChanged) {
              changedRules.push({
                ruleId: entry.rule.ruleId,
                ...(enabledChanged ? { enabled: entry.enabled } : {}),
                ...(textChanged ? { text: trimmedText } : {}),
              });
            }
          }
        }
        if (changedRules.length > CampaignEditorView.#ZeroLength) {
          payload.rules = changedRules;
        }
        const changedStyleProfiles = state.styleEntries
          .filter((styleEntry) => !ProseDialOptions.areProfilesEqual(styleEntry.profile, styleEntry.loaded))
          .map((styleEntry) => [
            styleEntry.option.value,
            {
              text: styleEntry.profile.text,
              proseDensity: styleEntry.profile.proseDensity,
              showTell: styleEntry.profile.showTell,
              proseSample: styleEntry.profile.proseSample,
            },
          ]);
        if (changedStyleProfiles.length > CampaignEditorView.#ZeroLength) {
          payload.sceneStyleProfiles = Object.fromEntries(changedStyleProfiles);
        }
        const nextProseGuidance = CampaignEditorView.#effectiveContentGuidance(
          state,
          CampaignEditorView.#GuidanceKind.Prose,
        );
        if (nextProseGuidance !== state.storedProseContentGuidance) {
          payload.proseContentGuidance = nextProseGuidance;
        }
        const nextDirectorGuidance = CampaignEditorView.#effectiveContentGuidance(
          state,
          CampaignEditorView.#GuidanceKind.Director,
        );
        if (nextDirectorGuidance !== state.storedDirectorContentGuidance) {
          payload.directorContentGuidance = nextDirectorGuidance;
        }
      }

      state.busy = true;
      state.errorMessage = CampaignEditorView.#Empty;
      this.#renderKeepingFocus();
      try {
        await this.#onSave(payload, state.campaign);
        if (this.#state === state) {
          this.close();
        }
      } catch (saveError) {
        if (this.#state === state) {
          state.busy = false;
          state.errorMessage = ErrorText.of(saveError);
          this.#renderKeepingFocus({ resetScroll: true });
        }
      }
    });

    this.#container.replaceChildren(form);
    this.#syncDirtyIndicator();

    if (initialFocus && !isBusy && titleInputRef !== null && typeof titleInputRef.focus === CampaignEditorView.#ValueType.Function) {
      titleInputRef.focus();
    }
  }

  /**
   * @param {object | null} defaultContentGuidance
   * @param {string} kind
   * @param {string} ceiling
   * @returns {string | null}
   */
  static #defaultGuidanceFor(defaultContentGuidance, kind, ceiling) {
    if (defaultContentGuidance === null || typeof defaultContentGuidance !== CampaignEditorView.#ValueType.Object) {
      return null;
    }
    const bucket = defaultContentGuidance[kind];
    if (bucket === null || typeof bucket !== CampaignEditorView.#ValueType.Object) {
      return null;
    }
    const text = bucket[ceiling];
    return typeof text === CampaignEditorView.#ValueType.String ? text : null;
  }

  /**
   * @param {object} state
   * @param {string} kind
   * @returns {string | null}
   */
  static #effectiveContentGuidance(state, kind) {
    const isProse = kind === CampaignEditorView.#GuidanceKind.Prose;
    const storedValue = isProse
      ? state.storedProseContentGuidance
      : state.storedDirectorContentGuidance;
    if (state.protocolPhase !== CampaignEditorView.#ProtocolPhase.Loaded) {
      return storedValue;
    }
    const rawValue = isProse
      ? state.values.proseContentGuidance
      : state.values.directorContentGuidance;
    const trimmed = rawValue.trim();
    if (trimmed.length === CampaignEditorView.#ZeroLength) {
      return null;
    }
    const defaultText = CampaignEditorView.#defaultGuidanceFor(
      state.defaultContentGuidance,
      kind,
      state.values.contentCeiling,
    );
    if (defaultText !== null && trimmed === defaultText) {
      return null;
    }
    return trimmed;
  }

  /**
   * @param {unknown} options
   * @param {ReadonlySet<string>} allowedKeys
   * @param {string} invalidObjectMessage
   * @param {string} unknownKeyPrefix
   * @returns {void}
   * @throws {TypeError}
   */
  static #assertPlainOptions(options, allowedKeys, invalidObjectMessage, unknownKeyPrefix) {
    if (options === null || typeof options !== CampaignEditorView.#ValueType.Object || Array.isArray(options)) {
      throw new TypeError(invalidObjectMessage);
    }
    const prototype = Object.getPrototypeOf(options);
    if (prototype !== Object.prototype && prototype !== null) {
      throw new TypeError(invalidObjectMessage);
    }
    for (const key of Reflect.ownKeys(options)) {
      if (typeof key === CampaignEditorView.#ValueType.Symbol || !allowedKeys.has(key)) {
        throw new TypeError(`${unknownKeyPrefix}${String(key)}`);
      }
    }
  }

  /**
   * @param {unknown} rawPools
   * @returns {Array<{label: string, setting: string, linesText: string}>}
   */
  static #poolsToDraft(rawPools) {
    if (!Array.isArray(rawPools)) {
      return [];
    }
    const mapped = [];
    for (const pool of rawPools) {
      if (pool === null || typeof pool !== CampaignEditorView.#ValueType.Object) {
        continue;
      }
      const label = typeof pool.label === CampaignEditorView.#ValueType.String
        ? pool.label
        : CampaignEditorView.#Empty;
      const setting = CampaignEditorView.#PoolSettingSet.has(pool.setting)
        ? pool.setting
        : CampaignEditorView.#PoolSetting.Outdoors;
      const linesText = Array.isArray(pool.lines)
        ? pool.lines
          .filter((line) => typeof line === CampaignEditorView.#ValueType.String)
          .join(CampaignEditorView.#Newline)
        : CampaignEditorView.#Empty;
      mapped.push({ label, setting, linesText });
    }
    return mapped;
  }

  /**
   * @param {Array<{label: string, setting: string, linesText: string}>} draftPools
   * @returns {Array<{label: string, setting: string, linesText: string}>}
   */
  static #clonePoolsDraft(draftPools) {
    return draftPools.map((pool) => ({
      label: pool.label,
      setting: pool.setting,
      linesText: pool.linesText,
    }));
  }

  /**
   * @param {string} ceiling
   * @returns {boolean}
   */
  static #usesExplicitWorldDefaults(ceiling) {
    return (
      ceiling === CampaignEditorView.#ContentCeiling.ExplicitOpen ||
      ceiling === CampaignEditorView.#ContentCeiling.ExplicitNsfw
    );
  }

  /**
   * @param {object} state
   * @param {{nextSetKey: string, nextExplicit: boolean}} target
   * @returns {boolean}
   */
  #maybeSwapStockPools(state, { nextSetKey, nextExplicit }) {
    if (
      state.poolsCustomized ||
      state.worldDefaultPhase !== CampaignEditorView.#ProtocolPhase.Loaded
    ) {
      return false;
    }
    const canSwap =
      state.streetLifePools.length === CampaignEditorView.#ZeroLength ||
      state.worldDefaultSets.some(
        (candidateSet) =>
          WorldDefaultChoices.poolsMatchStock(
            state.worldDefaultSets,
            candidateSet.key,
            state.streetLifePools,
            false,
          ) ||
          WorldDefaultChoices.poolsMatchStock(
            state.worldDefaultSets,
            candidateSet.key,
            state.streetLifePools,
            true,
          ),
      );
    if (!canSwap) {
      return false;
    }
    const nextPools = nextSetKey === CampaignEditorView.#Empty
      ? WorldDefaultChoices.Settings.NoSets
      : WorldDefaultChoices.poolsFor(state.worldDefaultSets, nextSetKey, nextExplicit);
    state.streetLifePools = CampaignEditorView.#poolsToDraft(nextPools);
    return true;
  }

  /**
   * @param {string} label
   * @param {{campaign: object}} state
   * @param {boolean} isBusy
   * @param {(campaign: object) => void} onRequest
   * @returns {HTMLElement}
   */
  #dangerButton(label, state, isBusy, onRequest) {
    const button = this.#documentRef.createElement(CampaignEditorView.#Tag.Button);
    button.type = CampaignEditorView.#ButtonType.Button;
    button.className = CampaignEditorView.#Css.ButtonDanger;
    button.textContent = label;
    button.disabled = isBusy;
    button.addEventListener(CampaignEditorView.#Event.Click, () => {
      if (!this.#isBusy(state)) {
        onRequest(state.campaign);
      }
    });
    return button;
  }

  /**
   * @param {{id: string, label: string, loading: boolean, disabled: boolean, onClick: () => void}} options
   * @returns {HTMLElement}
   */
  #createResetButton({ id, label, loading, disabled, onClick }) {
    const button = this.#documentRef.createElement(CampaignEditorView.#Tag.Button);
    button.id = id;
    button.type = CampaignEditorView.#ButtonType.Button;
    button.className = loading
      ? CampaignEditorView.#Css.ButtonSecondaryCompactLoading
      : CampaignEditorView.#Css.ButtonSecondaryCompact;
    button.textContent = loading ? CampaignEditorView.#Text.LoadingDefaults : label;
    button.disabled = disabled;
    button.addEventListener(CampaignEditorView.#Event.Click, () => {
      onClick();
    });
    return button;
  }

  /**
   * @param {object} state
   * @param {{flagKey: string, errorKey: string, returnFocusId: string, onLoaded: (defaults: object) => void}} options
   * @returns {Promise<void>}
   * @throws {Error}
   */
  async #runProtocolReset(state, { flagKey, errorKey, returnFocusId, onLoaded }) {
    if (this.#isBusy(state) || typeof state.loadDefaultProtocol !== CampaignEditorView.#ValueType.Function) {
      return;
    }
    state[flagKey] = true;
    state[errorKey] = CampaignEditorView.#Empty;
    this.#renderKeepingFocus({ returnFocusId });
    try {
      const defaults = await state.loadDefaultProtocol();
      if (this.#state !== state) {
        return;
      }
      onLoaded(defaults);
    } catch (resetError) {
      if (this.#state !== state) {
        return;
      }
      state[errorKey] = ErrorText.of(resetError);
    } finally {
      if (this.#state === state) {
        state[flagKey] = false;
        this.#renderKeepingFocus({ returnFocusId });
      }
    }
  }

  /**
   * @param {object} state
   * @param {{headingText: string, loadingText: string, failedText: string, headerAction?: HTMLElement | null, resetErrorText?: string, onDismissResetError?: (() => void) | null, appendLoaded: (section: HTMLElement) => void}} options
   * @returns {HTMLElement}
   */
  #createProtocolSection(state, {
    headingText,
    loadingText,
    failedText,
    headerAction = null,
    resetErrorText = CampaignEditorView.#Empty,
    onDismissResetError = null,
    appendLoaded,
  }) {
    const section = this.#documentRef.createElement(CampaignEditorView.#Tag.Div);
    section.className = CampaignEditorView.#Css.ProtocolSection;

    const sectionHeader = this.#documentRef.createElement(CampaignEditorView.#Tag.Div);
    sectionHeader.className = CampaignEditorView.#Css.ProtocolSectionHeader;

    const heading = this.#documentRef.createElement(CampaignEditorView.#Tag.HeadingThree);
    heading.className = CampaignEditorView.#Css.SectionTitle;
    heading.textContent = headingText;
    sectionHeader.append(heading);
    if (headerAction !== null) {
      sectionHeader.append(headerAction);
    }
    section.append(sectionHeader);

    if (state.protocolPhase === CampaignEditorView.#ProtocolPhase.Loaded) {
      if (resetErrorText.length > CampaignEditorView.#ZeroLength) {
        section.append(
          AlertBanner.build({
            documentRef: this.#documentRef,
            message: resetErrorText,
            className: CampaignEditorView.#Css.AlertDanger,
            isAlertRole: true,
            onDismiss: onDismissResetError,
          }),
        );
      }
      appendLoaded(section);
      return section;
    }

    section.append(this.#createStatusLine({
      phase: state.protocolPhase,
      loadingText,
      failedText,
      errorText: state.protocolError,
    }));
    return section;
  }

  /**
   * @param {{phase: string, loadingText: string, failedText: string, errorText: string}} options
   * @returns {HTMLElement}
   */
  #createStatusLine({ phase, loadingText, failedText, errorText }) {
    if (phase !== CampaignEditorView.#ProtocolPhase.Failed) {
      return this.#createHintLine(loadingText);
    }
    const statusLine = this.#documentRef.createElement(CampaignEditorView.#Tag.Div);
    statusLine.className = CampaignEditorView.#Css.AlertDanger;
    statusLine.textContent = `${failedText}${errorText}`;
    return statusLine;
  }

  /**
   * @param {string} text
   * @returns {HTMLElement}
   */
  #createHintLine(text) {
    const hintLine = this.#documentRef.createElement(CampaignEditorView.#Tag.Div);
    hintLine.className = CampaignEditorView.#Css.FieldHint;
    hintLine.textContent = text;
    return hintLine;
  }

  /**
   * @param {string} labelText
   * @param {HTMLElement} controlElement
   * @param {{required?: boolean}} [options]
   * @returns {HTMLElement}
   */
  #createField(labelText, controlElement, { required = false } = {}) {
    const group = this.#documentRef.createElement(CampaignEditorView.#Tag.Div);
    group.className = CampaignEditorView.#Css.FieldGroup;

    const label = this.#documentRef.createElement(CampaignEditorView.#Tag.Label);
    label.className = CampaignEditorView.#Css.FieldLabel;
    if (typeof controlElement.id === CampaignEditorView.#ValueType.String && controlElement.id.length > CampaignEditorView.#ZeroLength) {
      label.setAttribute(CampaignEditorView.#Aria.For, controlElement.id);
    }
    label.textContent = labelText;

    if (required) {
      const marker = this.#documentRef.createElement(CampaignEditorView.#Tag.Span);
      marker.className = CampaignEditorView.#Css.RequiredMarker;
      marker.setAttribute(CampaignEditorView.#Aria.Hidden, CampaignEditorView.#Aria.True);
      marker.textContent = CampaignEditorView.#Text.RequiredStar;
      label.append(marker);
    }

    group.append(label, controlElement);
    return group;
  }

  /**
   * @param {{id: string, value: string, disabled: boolean, onInput: (value: string) => void}} options
   * @returns {HTMLElement}
   */
  #createNumberInput({ id, value, disabled, onInput }) {
    const input = this.#documentRef.createElement(CampaignEditorView.#NumberInput.Tag);
    input.id = id;
    input.type = CampaignEditorView.#NumberInput.Type;
    input.min = CampaignEditorView.#NumberInput.Min;
    input.step = CampaignEditorView.#NumberInput.Step;
    input.className = CampaignEditorView.#Css.FieldControl;
    input.value = value;
    input.disabled = disabled;
    input.addEventListener(CampaignEditorView.#NumberInput.Event, () => {
      onInput(input.value);
    });
    return input;
  }

  /**
   * @param {{id: string, options: ReadonlyArray<{value: string, label: string}>, value: string, disabled: boolean, onChange: (value: string) => void}} config
   * @returns {HTMLSelectElement}
   */
  #createSelect({ id, options, value, disabled, onChange }) {
    const select = this.#documentRef.createElement(CampaignEditorView.#Tag.Select);
    select.id = id;
    select.className = CampaignEditorView.#Css.FieldControl;
    select.disabled = disabled;
    for (const optionDef of options) {
      const optionEl = this.#documentRef.createElement(CampaignEditorView.#Tag.Option);
      optionEl.value = optionDef.value;
      optionEl.textContent = optionDef.label;
      select.append(optionEl);
    }
    select.value = value;
    select.addEventListener(CampaignEditorView.#Event.Change, () => {
      onChange(select.value);
    });
    return select;
  }
}
