import { AlertBanner } from './AlertBanner.mjs';
import { CollapsibleSection } from './CollapsibleSection.mjs';
import { ErrorText } from './ErrorText.mjs';
import { FocusKeeper } from './FocusKeeper.mjs';
import { GlossaryTab } from './GlossaryTab.mjs';
import { ModalLayer } from './ModalLayer.mjs';
import { SceneStyleOptions } from './SceneStyleOptions.mjs';
import { VisualStylePresets } from './VisualStylePresets.mjs';
import { WorldDefaultChoices } from './WorldDefaultChoices.mjs';

export class CampaignModal {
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

  static #CampaignTypeOptions = Object.freeze([
    Object.freeze({ value: CampaignModal.#CampaignType.Ensemble, label: 'Ensemble' }),
    Object.freeze({ value: CampaignModal.#CampaignType.Solo, label: 'Solo' }),
  ]);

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
    Object.freeze({ value: CampaignModal.#ReplyLength.Compact, label: 'Compact' }),
    Object.freeze({ value: CampaignModal.#ReplyLength.Standard, label: 'Standard' }),
    Object.freeze({ value: CampaignModal.#ReplyLength.Detailed, label: 'Detailed' }),
    Object.freeze({ value: CampaignModal.#ReplyLength.Novelistic, label: 'Novelistic' }),
  ]);

  static #ReplyLengthSet = Object.freeze(
    new Set(CampaignModal.#ReplyLengthOptions.map((optionDef) => optionDef.value)),
  );

  static #ProsePov = Object.freeze({
    ThirdPerson: 'third_person',
    SecondPerson: 'second_person',
  });

  static #ProsePovOptions = Object.freeze([
    Object.freeze({ value: CampaignModal.#ProsePov.ThirdPerson, label: 'Third person' }),
    Object.freeze({ value: CampaignModal.#ProsePov.SecondPerson, label: 'Second person' }),
  ]);

  static #ProsePovSet = Object.freeze(
    new Set(CampaignModal.#ProsePovOptions.map((optionDef) => optionDef.value)),
  );

  static #ProseTense = Object.freeze({
    Past: 'past',
    Present: 'present',
  });

  static #ProseTenseOptions = Object.freeze([
    Object.freeze({ value: CampaignModal.#ProseTense.Past, label: 'Past' }),
    Object.freeze({ value: CampaignModal.#ProseTense.Present, label: 'Present' }),
  ]);

  static #ProseTenseSet = Object.freeze(
    new Set(CampaignModal.#ProseTenseOptions.map((optionDef) => optionDef.value)),
  );

  static #ContentCeiling = Object.freeze({
    FadeToBlack: 'fade_to_black',
    Sensual: 'sensual',
    Explicit: 'explicit',
    ExplicitOpen: 'explicit_open',
  });

  static #ContentCeilingOptions = Object.freeze([
    Object.freeze({ value: CampaignModal.#ContentCeiling.FadeToBlack, label: 'Fade to black' }),
    Object.freeze({ value: CampaignModal.#ContentCeiling.Sensual, label: 'Sensual (non-graphic)' }),
    Object.freeze({ value: CampaignModal.#ContentCeiling.Explicit, label: 'Explicit (player-led)' }),
    Object.freeze({ value: CampaignModal.#ContentCeiling.ExplicitOpen, label: 'Explicit (world-driven)' }),
  ]);

  static #ContentCeilingSet = Object.freeze(
    new Set(CampaignModal.#ContentCeilingOptions.map((optionDef) => optionDef.value)),
  );

  static #AmbienceCadence = Object.freeze({
    Off: 'off',
    Occasional: 'occasional',
    Steady: 'steady',
  });

  static #AmbienceCadenceOptions = Object.freeze([
    Object.freeze({ value: CampaignModal.#AmbienceCadence.Off, label: 'Off' }),
    Object.freeze({ value: CampaignModal.#AmbienceCadence.Occasional, label: 'Occasional' }),
    Object.freeze({ value: CampaignModal.#AmbienceCadence.Steady, label: 'Steady' }),
  ]);

  static #AmbienceCadenceSet = Object.freeze(
    new Set(CampaignModal.#AmbienceCadenceOptions.map((optionDef) => optionDef.value)),
  );

  static #PoolSetting = Object.freeze({
    Indoors: 'indoors',
    Outdoors: 'outdoors',
  });

  static #PoolSettingOptions = Object.freeze([
    Object.freeze({ value: CampaignModal.#PoolSetting.Indoors, label: 'Indoors' }),
    Object.freeze({ value: CampaignModal.#PoolSetting.Outdoors, label: 'Outdoors' }),
  ]);

  static #PoolSettingSet = Object.freeze(
    new Set(CampaignModal.#PoolSettingOptions.map((optionDef) => optionDef.value)),
  );

  static #AllowedConstructorOptionKeys = Object.freeze(new Set([
    'modalRoot',
    'documentRef',
    'onSave',
    'onRequestDelete',
    'onRequestReset',
    'onOpenBuilder',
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
      value: CampaignModal.#RefusalPolicy.NonExplicitThenFallback,
      label: 'Non-explicit retry, then fallback',
    }),
    Object.freeze({
      value: CampaignModal.#RefusalPolicy.FallbackThenNonExplicit,
      label: 'Fallback model, then non-explicit',
    }),
    Object.freeze({
      value: CampaignModal.#RefusalPolicy.NonExplicitOnly,
      label: 'Non-explicit retry only',
    }),
    Object.freeze({
      value: CampaignModal.#RefusalPolicy.FallbackOnly,
      label: 'Fallback model only',
    }),
  ]);

  static #RefusalPolicySet = Object.freeze(
    new Set(CampaignModal.#RefusalPolicyOptions.map((optionDef) => optionDef.value)),
  );

  static #DirectorInitiative = Object.freeze({
    WaitForPlayer: 'wait_for_player',
    Balanced: 'balanced',
    PullThePlot: 'pull_the_plot',
  });

  static #DirectorInitiativeOptions = Object.freeze([
    Object.freeze({
      value: CampaignModal.#DirectorInitiative.WaitForPlayer,
      label: 'Wait for player',
    }),
    Object.freeze({
      value: CampaignModal.#DirectorInitiative.Balanced,
      label: 'Balanced',
    }),
    Object.freeze({
      value: CampaignModal.#DirectorInitiative.PullThePlot,
      label: 'Pull the plot',
    }),
  ]);

  static #DirectorInitiativeSet = Object.freeze(
    new Set(CampaignModal.#DirectorInitiativeOptions.map((optionDef) => optionDef.value)),
  );

  static #BrainAutoApplyMode = Object.freeze({
    Inherit: 'inherit',
    Auto: 'auto',
    Manual: 'manual',
  });

  static #BrainAutoApplyOptions = Object.freeze([
    Object.freeze({
      value: CampaignModal.#BrainAutoApplyMode.Inherit,
      label: 'Inherit global setting',
    }),
    Object.freeze({
      value: CampaignModal.#BrainAutoApplyMode.Auto,
      label: 'Auto-apply at scene breaks',
    }),
    Object.freeze({
      value: CampaignModal.#BrainAutoApplyMode.Manual,
      label: 'Queue proposals for review',
    }),
  ]);

  static #VisualStylePresetOptions = Object.freeze(
    VisualStylePresets.Presets.map((preset) => Object.freeze({ value: preset.id, label: preset.label })),
  );

  static #VisualStyleAspectOptions = VisualStylePresets.AspectRatios;

  static #Defaults = Object.freeze({
    PublicOdds: 8,
    PrivateOdds: 30,
    ScribeInterval: 10,
    SoloScribeInterval: 0,
    MaxForcedRelationLength: 200,
    MaxProseSampleLength: 2000,
    MaxVisualCustomStyleLength: VisualStylePresets.MaxCustomStyleChars,
    MaxPoolsPerCampaign: 32,
    MaxPoolLabelLength: 60,
    MaxLinesPerPool: 50,
    MaxLineLength: 240,
    TitleRows: 3,
    StyleRows: 2,
    RuleTextRows: 4,
    SceneStyleRows: 3,
    PoolLinesRows: 4,
  });

  static #Ids = Object.freeze({
    ModalTitle: 'campaign-modal-title',
    TitleInput: 'campaign-title-input',
    TypeSelect: 'campaign-type-select',
    TypeBadge: 'campaign-type-badge',
    PremiseInput: 'campaign-premise-input',
    SecretPremiseInput: 'campaign-secret-premise-input',
    StyleInput: 'campaign-style-input',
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
    ForcedRelationInput: 'campaign-forced-relation-input',
    ForcedPresetPrefix: 'campaign-forced-preset-',
    ForcedClearButton: 'campaign-forced-clear',
    PublicOddsInput: 'campaign-public-odds-input',
    PrivateOddsInput: 'campaign-private-odds-input',
    AutoAdvanceClockInput: 'campaign-auto-advance-clock',
    BrainAutoApplySelect: 'campaign-brain-auto-apply-select',
    ScribeIntervalInput: 'campaign-scribe-interval-input',
    PlayerSelect: 'campaign-player-select',
    BuilderButton: 'campaign-open-builder-btn',
    ResetRulesButton: 'campaign-reset-rules-btn',
    ResetStylesButton: 'campaign-reset-styles-btn',
    RuleGroupPrefix: 'campaign-rule-group-',
    RuleEnabledPrefix: 'campaign-rule-enabled-',
    RuleTextPrefix: 'campaign-rule-text-',
    RuleErrorPrefix: 'campaign-rule-error-',
    SceneStylePrefix: 'campaign-scene-style-',
    HookPrefix: 'campaign-hook-',
    WorldDefaultSelect: 'campaign-world-default-select',
    WorldVariantPrefix: 'campaign-world-variant-',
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
    True: 'true',
    DescribedBy: 'aria-describedby',
  });

  static #Css = Object.freeze({
    Backdrop: 'modal-backdrop',
    Card: 'modal-card campaign-modal-card',
    Header: 'modal-header',
    Title: 'modal-title',
    Body: 'modal-body',
    Footer: 'modal-footer',
    FooterActions: 'modal-footer-actions',
    FieldGroup: 'field-group',
    FieldLabel: 'field-label',
    FieldControl: 'field-control',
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
    ButtonPrimary: 'btn btn-primary',
    ButtonPrimaryLoading: 'btn btn-primary is-loading',
    ButtonSecondary: 'btn btn-secondary',
    ButtonSecondaryCompact: 'btn btn-secondary btn-compact',
    ButtonSecondaryCompactLoading: 'btn btn-secondary btn-compact is-loading',
    ButtonGhostCompact: 'btn btn-ghost btn-compact',
    ButtonDanger: 'btn is-danger',
    ButtonDangerCompact: 'btn is-danger btn-compact',
    StreetLifeSection: 'street-life-section',
    StreetLifeActions: 'street-life-actions',
    StreetLifePoolCard: 'street-life-pool-card',
    StreetLifePoolHeader: 'street-life-pool-header',
  });

  static #Text = Object.freeze({
    NewTitle: 'New Campaign',
    EditTitle: 'Edit Campaign',
    OpenBuilder: 'Open Builder',
    Close: 'Close',
    Cancel: 'Cancel',
    Save: 'Save',
    Saving: 'Saving...',
    Delete: 'Delete',
    Reset: 'Reset to turn one',
    Clear: 'Clear',
    TitleLabel: 'Title',
    TitlePlaceholder: 'Campaign title',
    TypeLabel: 'Campaign type',
    PremiseLabel: 'Premise',
    PremisePlaceholder: 'Setting, stakes, and starting situation',
    SecretPremiseLabel: 'Secret premise (hidden from cast)',
    SecretPremisePlaceholder: 'Private player setup, hidden backstory, or GM secrets NPCs do not know yet',
    StyleLabel: 'Style notes',
    StylePlaceholder: 'Tone, prose pacing, and style instructions',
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
    ProseSampleLabel: 'Prose sample (optional)',
    ProseSamplePlaceholder: 'Optional 1–2 paragraph example of the narrative style and cadence you want the Narrator to match',
    ForcedRelationLabel: 'Forced encounter relation',
    ForcedRelationPlaceholder: 'Optional baseline attitude for new encounters',
    PublicOddsLabel: 'Public odds (1/N, 0=off)',
    PrivateOddsLabel: 'Private odds (1/N, 0=off)',
    AutoAdvanceClockLabel: 'Auto-advance clock',
    ScribeIntervalLabel: 'Scribe interval (0=manual)',
    BrainAutoApplyLabel: 'Scene-break Brain Rounds',
    PlayerLabel: 'Player character',
    PlayerNoneOption: '(None - Ensemble / Spectator)',
    RulesHeading: 'Rules',
    RulesLoading: 'Loading rules...',
    RulesLoadFailed: 'Rules could not be loaded: ',
    RuleTextLabel: 'Rule text',
    RuleTextAriaPrefix: 'Rule text: ',
    SceneStylesHeading: 'Scene styles',
    SceneStylesLoading: 'Loading scene styles...',
    SceneStylesLoadFailed: 'Scene styles could not be loaded: ',
    ResetRules: 'Reset rules to defaults',
    ResetStyles: 'Reset scene styles to defaults',
    LoadingDefaults: 'Loading defaults...',
    ResetRulesFailed: 'Could not load default rules: ',
    ResetStylesFailed: 'Could not load default scene styles: ',
    WorldDefaultLabel: 'World default',
    WorldDefaultsLoading: 'Loading world defaults...',
    WorldDefaultsLoadFailed: 'World defaults could not be loaded: ',
    CopyDefaults: 'Copy defaults into this campaign',
    CopyDefaultsHint: 'Save a world default first to copy it.',
    CopiedPrefix: 'Copied headings: ',
    CopiedSuffix: '.',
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
    Options: 'CampaignModal options must be a plain object.',
    UnknownOptionPrefix: 'Unexpected CampaignModal option key: ',
    OpenOptions: 'CampaignModal.open options must be a plain object.',
    UnknownOpenOptionPrefix: 'Unexpected CampaignModal.open option key: ',
    ModalRoot: 'modalRoot element is required.',
    Callbacks: 'onSave and onRequestDelete callbacks are required.',
    OpenBuilder: 'onOpenBuilder must be null or a function.',
    ResetCallback: 'onRequestReset must be null or a function.',
    ConfirmCallback: 'onRequestConfirm must be null or a function.',
    IsConfirmOpen: 'isConfirmOpen must be null or a function.',
    HookCallbacks: 'Hook callbacks must be null or functions.',
    LoadProtocol: 'loadProtocol must be a function.',
    LoadDefaultProtocol: 'loadDefaultProtocol must be null or a function.',
    LoadWorldDefaults: 'loadWorldDefaults must be null or a function.',
    CopyWorldDefaults: 'onCopyWorldDefaults must be null or a function.',
    RuleTextEmpty: 'Rule text cannot be empty. Switch the rule off instead.',
    TitleRequired: 'Title is required.',
    PublicOddsInvalid: 'Public encounter odds must be a non-negative integer.',
    PrivateOddsInvalid: 'Private encounter odds must be a non-negative integer.',
    ScribeIntervalInvalid: 'Scribe interval must be a non-negative integer.',
    ForcedRelationLength: `Forced encounter relation must be at most ${CampaignModal.#Defaults.MaxForcedRelationLength} characters.`,
    ForcedRelationChars: 'Forced encounter relation must not contain <, >, or control characters.',
    ProseSampleLength: `Prose sample must be at most ${CampaignModal.#Defaults.MaxProseSampleLength} characters.`,
    ProseSampleChars: 'Prose sample must not contain NUL or control characters.',
    VisualStyleCustomLength: `Custom visual style notes must be at most ${VisualStylePresets.MaxCustomStyleChars} characters.`,
    VisualStyleCustomNul: 'Custom visual style notes must not contain NUL characters.',
    PoolsTooMany: `At most ${CampaignModal.#Defaults.MaxPoolsPerCampaign} street life place types are allowed.`,
    PoolLabelRequired: 'Each street life place type requires a place name.',
    PoolLabelLength: `Street life place name must be at most ${CampaignModal.#Defaults.MaxPoolLabelLength} characters.`,
    PoolLabelChars: 'Street life place name must not contain <, >, |, or control characters.',
    PoolLabelNone: 'Street life place name cannot be "none".',
    PoolLabelDuplicatePrefix: 'Duplicate street life place name: ',
    PoolLinesRequired: 'Each street life place type requires at least one stroke.',
    PoolLinesTooMany: `Each street life place type may contain at most ${CampaignModal.#Defaults.MaxLinesPerPool} strokes.`,
    PoolLineLength: `Each street life stroke must be at most ${CampaignModal.#Defaults.MaxLineLength} characters.`,
    PoolLineChars: 'Street life strokes must not contain <, >, or control characters.',
  });

  static #DigitsPattern = /^\d+$/;
  static #ForbiddenPattern = /[\p{Cc}<>]/u;
  static #PoolLabelForbiddenPattern = /[\p{Cc}<>|]/u;
  static #LineBreakPattern = /\r?\n/;
  static #ProseSampleForbiddenPattern = /[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/;
  static #NulCharPattern = /\0/;
  static #ScrollSelector = '.modal-card';
  static #Empty = '';
  static #Newline = '\n';
  static #NonePoolLabel = 'none';
  static #ZeroLength = 0;
  static #One = 1;
  static #FirstIndex = 0;
  static #DecimalRadix = 10;
  static #StateKey = Object.freeze({
    ResettingRules: 'resettingRules',
    ResetRulesError: 'resetRulesError',
    ResettingStyles: 'resettingStyles',
    ResetStylesError: 'resetStylesError',
  });
  static #Tag = Object.freeze({
    Div: 'div',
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
  });
  static #InputType = Object.freeze({
    Checkbox: 'checkbox',
    Text: 'text',
  });
  static #Event = Object.freeze({
    Click: 'click',
    Keydown: 'keydown',
    Input: 'input',
    Change: 'change',
  });
  static #Key = Object.freeze({
    Escape: 'Escape',
  });
  static #ValueType = Object.freeze({
    Boolean: 'boolean',
    Function: 'function',
    Object: 'object',
    String: 'string',
    Symbol: 'symbol',
  });
  static #NumberInput = Object.freeze({
    Tag: 'input',
    Type: 'number',
    Min: '0',
    Step: '1',
    Event: 'input',
  });

  #modalRoot;
  #documentRef;
  #onSave;
  #onRequestDelete;
  #onRequestReset;
  #onOpenBuilder;
  #loadHooks;
  #onCreateHook;
  #onUpdateHook;
  #onDeleteHook;
  #onCopyWorldDefaults;
  #onRequestConfirm;
  #isConfirmOpen;
  #state = null;
  #keyHandler = null;
  #backdropElement = null;

  /**
   * @param {{modalRoot: HTMLElement, documentRef?: Document | null, onSave: (payload: Record<string, unknown>, existingCampaign: object | null) => Promise<void>, onRequestDelete: (campaign: object) => void, onRequestReset?: ((campaign: object) => void) | null, onOpenBuilder?: (() => void) | null, loadHooks?: ((campaignId: string) => Promise<Array<object>>) | null, onCreateHook?: ((campaignId: string, payload: {text: string}) => Promise<object | null | void>) | null, onUpdateHook?: ((campaignId: string, hookId: string, patch: Record<string, unknown>) => Promise<object | null | void>) | null, onDeleteHook?: ((campaignId: string, hookId: string) => Promise<void>) | null, onCopyWorldDefaults?: ((campaignId: string) => Promise<{copied: number, skippedWorldDefaultHeadings: string[], poolsCopied?: number, campaign?: object}>) | null, onRequestConfirm?: ((config: {title: string, message: string, confirmLabel?: string, busyLabel?: string, onConfirm: () => Promise<void> | void}) => void) | null, isConfirmOpen?: (() => boolean) | null}} [options]
   * @throws {TypeError}
   */
  constructor(options = {}) {
    CampaignModal.#assertPlainOptions(
      options,
      CampaignModal.#AllowedConstructorOptionKeys,
      CampaignModal.#Errors.Options,
      CampaignModal.#Errors.UnknownOptionPrefix,
    );
    const {
      modalRoot,
      documentRef = null,
      onSave,
      onRequestDelete,
      onRequestReset = null,
      onOpenBuilder = null,
      loadHooks = null,
      onCreateHook = null,
      onUpdateHook = null,
      onDeleteHook = null,
      onCopyWorldDefaults = null,
      onRequestConfirm = null,
      isConfirmOpen = null,
    } = options;
    if (modalRoot === null || typeof modalRoot !== CampaignModal.#ValueType.Object) {
      throw new TypeError(CampaignModal.#Errors.ModalRoot);
    }
    if (typeof onSave !== CampaignModal.#ValueType.Function || typeof onRequestDelete !== CampaignModal.#ValueType.Function) {
      throw new TypeError(CampaignModal.#Errors.Callbacks);
    }
    if (onOpenBuilder !== null && typeof onOpenBuilder !== CampaignModal.#ValueType.Function) {
      throw new TypeError(CampaignModal.#Errors.OpenBuilder);
    }
    if (onRequestReset !== null && typeof onRequestReset !== CampaignModal.#ValueType.Function) {
      throw new TypeError(CampaignModal.#Errors.ResetCallback);
    }
    if (onRequestConfirm !== null && typeof onRequestConfirm !== CampaignModal.#ValueType.Function) {
      throw new TypeError(CampaignModal.#Errors.ConfirmCallback);
    }
    if (isConfirmOpen !== null && typeof isConfirmOpen !== CampaignModal.#ValueType.Function) {
      throw new TypeError(CampaignModal.#Errors.IsConfirmOpen);
    }
    for (const hookFn of [loadHooks, onCreateHook, onUpdateHook, onDeleteHook]) {
      if (hookFn !== null && typeof hookFn !== CampaignModal.#ValueType.Function) {
        throw new TypeError(CampaignModal.#Errors.HookCallbacks);
      }
    }
    if (onCopyWorldDefaults !== null && typeof onCopyWorldDefaults !== CampaignModal.#ValueType.Function) {
      throw new TypeError(CampaignModal.#Errors.CopyWorldDefaults);
    }
    this.#modalRoot = modalRoot;
    this.#documentRef = documentRef ?? (typeof document !== 'undefined' ? document : null);
    this.#onSave = onSave;
    this.#onRequestDelete = onRequestDelete;
    this.#onRequestReset = onRequestReset;
    this.#onOpenBuilder = onOpenBuilder;
    this.#loadHooks = loadHooks;
    this.#onCreateHook = onCreateHook;
    this.#onUpdateHook = onUpdateHook;
    this.#onDeleteHook = onDeleteHook;
    this.#onCopyWorldDefaults = onCopyWorldDefaults;
    this.#onRequestConfirm = onRequestConfirm;
    this.#isConfirmOpen = isConfirmOpen;
  }

  /**
   * @param {{campaign?: object | null, settings?: object | null, characters?: Array<object>, loadProtocol: () => Promise<{groups: Array<object>, sceneStyles: Record<string, string>, timeRollOdds?: number}>, loadDefaultProtocol?: (() => Promise<{groups: Array<object>, sceneStyles: Record<string, string>, timeRollOdds?: number}>) | null, loadWorldDefaults?: (() => Promise<{sets: Array<object>}>) | null}} [options]
   * @returns {void}
   * @throws {TypeError}
   */
  open(options = {}) {
    CampaignModal.#assertPlainOptions(
      options,
      CampaignModal.#AllowedOpenOptionKeys,
      CampaignModal.#Errors.OpenOptions,
      CampaignModal.#Errors.UnknownOpenOptionPrefix,
    );
    const {
      campaign = null,
      settings = null,
      characters = [],
      loadProtocol,
      loadDefaultProtocol = null,
      loadWorldDefaults = null,
    } = options;
    if (typeof loadProtocol !== CampaignModal.#ValueType.Function) {
      throw new TypeError(CampaignModal.#Errors.LoadProtocol);
    }
    if (loadDefaultProtocol !== null && typeof loadDefaultProtocol !== CampaignModal.#ValueType.Function) {
      throw new TypeError(CampaignModal.#Errors.LoadDefaultProtocol);
    }
    if (loadWorldDefaults !== null && typeof loadWorldDefaults !== CampaignModal.#ValueType.Function) {
      throw new TypeError(CampaignModal.#Errors.LoadWorldDefaults);
    }
    this.close();
    const isEdit = campaign !== null && typeof campaign === 'object';
    const campaignType = isEdit && campaign.campaignType === CampaignModal.#CampaignType.Solo
      ? CampaignModal.#CampaignType.Solo
      : CampaignModal.#CampaignType.Ensemble;
    const defaultScribeInterval = String(settings?.scribeInterval ?? CampaignModal.#Defaults.ScribeInterval);
    const initialScribeInterval = isEdit
      ? String(campaign.scribeInterval ?? CampaignModal.#Defaults.ScribeInterval)
      : (campaignType === CampaignModal.#CampaignType.Solo
          ? String(CampaignModal.#Defaults.SoloScribeInterval)
          : defaultScribeInterval);
    const initialForcedRelation = isEdit && typeof campaign.encounterConfig?.forcedRelation === 'string'
      ? campaign.encounterConfig.forcedRelation
      : '';
    const initialVisualStyle = VisualStylePresets.normalizeVisualStyle(isEdit ? campaign.visualStyle : null);
    const storedWorldDefault = isEdit ? (campaign.worldDefault ?? CampaignModal.#Empty) : CampaignModal.#Empty;

    this.#state = {
      campaign: isEdit ? campaign : null,
      characters: Array.isArray(characters) ? characters.filter((entry) => !entry.archived) : [],
      defaultScribeInterval,
      originalForcedRelation: initialForcedRelation.trim(),
      values: {
        campaignType,
        title: isEdit ? String(campaign.title ?? '') : '',
        premise: isEdit ? String(campaign.premise ?? '') : '',
        secretPremise: isEdit ? String(campaign.secretPremise ?? CampaignModal.#Empty) : CampaignModal.#Empty,
        styleNotes: isEdit ? String(campaign.styleNotes ?? '') : '',
        visualStylePreset: initialVisualStyle.stylePreset,
        visualStyleAspectRatio: initialVisualStyle.aspectRatio,
        visualStyleCustom: initialVisualStyle.customStyle,
        replyLength: isEdit && CampaignModal.#ReplyLengthSet.has(campaign.replyLength)
          ? campaign.replyLength
          : CampaignModal.#ReplyLength.Detailed,
        prosePov: isEdit && CampaignModal.#ProsePovSet.has(campaign.prosePov)
          ? campaign.prosePov
          : CampaignModal.#ProsePov.ThirdPerson,
        proseTense: isEdit && CampaignModal.#ProseTenseSet.has(campaign.proseTense)
          ? campaign.proseTense
          : CampaignModal.#ProseTense.Past,
        contentCeiling: isEdit && CampaignModal.#ContentCeilingSet.has(campaign.contentCeiling)
          ? campaign.contentCeiling
          : CampaignModal.#ContentCeiling.Sensual,
        ambienceCadence: isEdit && CampaignModal.#AmbienceCadenceSet.has(campaign.ambienceCadence)
          ? campaign.ambienceCadence
          : CampaignModal.#AmbienceCadence.Occasional,
        refusalPolicy: isEdit && CampaignModal.#RefusalPolicySet.has(campaign.refusalPolicy)
          ? campaign.refusalPolicy
          : CampaignModal.#RefusalPolicy.NonExplicitThenFallback,
        directorInitiative: isEdit && CampaignModal.#DirectorInitiativeSet.has(campaign.directorInitiative)
          ? campaign.directorInitiative
          : CampaignModal.#DirectorInitiative.Balanced,
        proseSample: isEdit && typeof campaign.proseSample === CampaignModal.#ValueType.String
          ? campaign.proseSample
          : CampaignModal.#Empty,
        forcedRelation: initialForcedRelation,
        encounterPublicOdds: isEdit
          ? String(campaign.encounterPublicOdds ?? CampaignModal.#Defaults.PublicOdds)
          : String(settings?.publicOdds ?? CampaignModal.#Defaults.PublicOdds),
        encounterPrivateOdds: isEdit
          ? String(campaign.encounterPrivateOdds ?? CampaignModal.#Defaults.PrivateOdds)
          : String(settings?.privateOdds ?? CampaignModal.#Defaults.PrivateOdds),
        autoAdvanceClock: isEdit
          ? (typeof campaign.autoAdvanceClock === CampaignModal.#ValueType.Boolean
              ? campaign.autoAdvanceClock
              : campaign.timeRollOdds !== CampaignModal.#ZeroLength)
          : true,
        scribeInterval: initialScribeInterval,
        brainAutoApply: isEdit && typeof campaign.brainAutoApply === CampaignModal.#ValueType.Boolean
          ? (campaign.brainAutoApply
              ? CampaignModal.#BrainAutoApplyMode.Auto
              : CampaignModal.#BrainAutoApplyMode.Manual)
          : CampaignModal.#BrainAutoApplyMode.Inherit,
        playerCharacterId: isEdit && typeof campaign.playerCharacterId === 'string'
          ? campaign.playerCharacterId
          : '',
        worldDefault: storedWorldDefault,
        worldDefaultVariants: {},
      },
      streetLifePools: isEdit ? CampaignModal.#poolsToDraft(campaign.streetLifePools) : [],
      poolsCustomized: false,
      storedWorldDefault,
      loadWorldDefaults,
      worldDefaultPhase: CampaignModal.#ProtocolPhase.Loading,
      worldDefaultSets: [],
      worldDefaultError: CampaignModal.#Empty,
      copyingDefaults: false,
      copyNotice: CampaignModal.#Empty,
      copyError: CampaignModal.#Empty,
      protocolPhase: CampaignModal.#ProtocolPhase.Loading,
      protocolError: '',
      loadDefaultProtocol,
      loadedRulesById: new Map(),
      groups: [],
      styleEntries: [],
      openGroups: new Set(),
      ruleErrors: new Set(),
      busy: false,
      resettingRules: false,
      resetRulesError: CampaignModal.#Empty,
      resettingStyles: false,
      resetStylesError: CampaignModal.#Empty,
      hooks: isEdit && this.#loadHooks !== null
        ? GlossaryTab.createEmptyHooksState({ loading: true })
        : null,
      errorMessage: '',
    };
    const state = this.#state;

    if (this.#documentRef !== null && typeof this.#documentRef.addEventListener === CampaignModal.#ValueType.Function) {
      this.#keyHandler = (event) => {
        if (
          event.key === CampaignModal.#Key.Escape &&
          this.#state !== null &&
          !this.#isBusy(this.#state) &&
          !this.#isConfirmOpen?.()
        ) {
          event.preventDefault();
          this.close();
        }
      };
      this.#documentRef.addEventListener(CampaignModal.#Event.Keydown, this.#keyHandler);
    }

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
          state.hooks.error = CampaignModal.#Empty;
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
          state.worldDefaultPhase = CampaignModal.#ProtocolPhase.Loaded;
          this.#renderKeepingFocus();
        },
        (worldError) => {
          if (this.#state !== state) {
            return;
          }
          state.worldDefaultError = ErrorText.of(worldError);
          state.worldDefaultPhase = CampaignModal.#ProtocolPhase.Failed;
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
        state.styleEntries = SceneStyleOptions.map((option) => ({
          option,
          loaded: protocol.sceneStyles[option.value],
          text: protocol.sceneStyles[option.value],
        }));
        state.protocolPhase = CampaignModal.#ProtocolPhase.Loaded;
        this.#renderKeepingFocus();
      },
      (loadError) => {
        if (this.#state !== state) {
          return;
        }
        state.protocolError = ErrorText.of(loadError);
        state.protocolPhase = CampaignModal.#ProtocolPhase.Failed;
        this.#renderKeepingFocus();
      },
    );
  }

  /**
   * @returns {void}
   */
  close() {
    if (this.#keyHandler !== null && this.#documentRef !== null && typeof this.#documentRef.removeEventListener === 'function') {
      this.#documentRef.removeEventListener('keydown', this.#keyHandler);
    }
    this.#keyHandler = null;
    this.#state = null;
    ModalLayer.unmount(this.#modalRoot, this.#backdropElement);
    this.#backdropElement = null;
  }

  /**
   * @param {{initialFocus?: boolean, returnFocusId?: string}} [options]
   * @returns {void}
   */
  #renderKeepingFocus({ initialFocus = false, returnFocusId = '' } = {}) {
    if (this.#documentRef === null) {
      return;
    }
    FocusKeeper.keep({
      documentRef: this.#documentRef,
      containerElement: this.#modalRoot,
      scrollSelector: CampaignModal.#ScrollSelector,
      renderFn: () => {
        this.#render({ initialFocus });
      },
      returnFocusId,
    });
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
    return state.busy || state.resettingRules || state.resettingStyles || state.copyingDefaults || hooksBusy;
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
    const isEdit = state.campaign !== null;
    const canResetProtocol = isEdit
      && state.protocolPhase === CampaignModal.#ProtocolPhase.Loaded
      && typeof state.loadDefaultProtocol === CampaignModal.#ValueType.Function;
    const isSolo = state.values.campaignType === CampaignModal.#CampaignType.Solo;

    const backdrop = this.#documentRef.createElement(CampaignModal.#Tag.Div);
    backdrop.className = CampaignModal.#Css.Backdrop;
    ModalLayer.bindBackdropDismiss(backdrop, {
      shouldDismiss: () => !this.#isBusy(state) && !this.#isConfirmOpen?.(),
      onDismiss: () => {
        this.close();
      },
    });

    const card = this.#documentRef.createElement('form');
    card.className = CampaignModal.#Css.Card;
    card.setAttribute('role', 'dialog');
    card.setAttribute('aria-modal', 'true');
    card.setAttribute('aria-labelledby', CampaignModal.#Ids.ModalTitle);
    card.noValidate = true;

    const header = this.#documentRef.createElement('div');
    header.className = CampaignModal.#Css.Header;

    const titleHeading = this.#documentRef.createElement('h2');
    titleHeading.id = CampaignModal.#Ids.ModalTitle;
    titleHeading.className = CampaignModal.#Css.Title;
    titleHeading.textContent = isEdit ? CampaignModal.#Text.EditTitle : CampaignModal.#Text.NewTitle;

    const headerActions = this.#documentRef.createElement('div');
    headerActions.className = CampaignModal.#Css.FooterActions;

    if (!isEdit && typeof this.#onOpenBuilder === 'function') {
      const builderButton = this.#documentRef.createElement('button');
      builderButton.id = CampaignModal.#Ids.BuilderButton;
      builderButton.type = 'button';
      builderButton.className = CampaignModal.#Css.ButtonSecondaryCompact;
      builderButton.textContent = CampaignModal.#Text.OpenBuilder;
      builderButton.disabled = isBusy;
      builderButton.addEventListener('click', () => {
        if (!this.#isBusy(state)) {
          this.close();
          this.#onOpenBuilder();
        }
      });
      headerActions.append(builderButton);
    }

    const closeButton = this.#documentRef.createElement('button');
    closeButton.type = 'button';
    closeButton.className = CampaignModal.#Css.ButtonGhostCompact;
    closeButton.textContent = CampaignModal.#Text.Close;
    closeButton.disabled = isBusy;
    closeButton.addEventListener('click', () => {
      if (!this.#isBusy(state)) {
        this.close();
      }
    });
    headerActions.append(closeButton);
    header.append(titleHeading, headerActions);

    const body = this.#documentRef.createElement('div');
    body.className = CampaignModal.#Css.Body;

    if (isEdit) {
      const typeGroup = this.#documentRef.createElement('div');
      typeGroup.className = CampaignModal.#Css.FieldGroup;
      const typeLabel = this.#documentRef.createElement('span');
      typeLabel.className = CampaignModal.#Css.FieldLabel;
      typeLabel.textContent = CampaignModal.#Text.TypeLabel;
      const typeBadgeRow = this.#documentRef.createElement('div');
      const typeBadge = this.#documentRef.createElement('span');
      typeBadge.id = CampaignModal.#Ids.TypeBadge;
      typeBadge.className = CampaignModal.#Css.TagPill;
      typeBadge.textContent = CampaignModal.#CampaignTypeLabels[state.values.campaignType];
      typeBadgeRow.append(typeBadge);
      typeGroup.append(typeLabel, typeBadgeRow);
      body.append(typeGroup);
    } else {
      const typeSelect = this.#documentRef.createElement('select');
      typeSelect.id = CampaignModal.#Ids.TypeSelect;
      typeSelect.className = CampaignModal.#Css.FieldControl;
      typeSelect.disabled = isBusy;
      for (const optionDef of CampaignModal.#CampaignTypeOptions) {
        const optionEl = this.#documentRef.createElement('option');
        optionEl.value = optionDef.value;
        optionEl.textContent = optionDef.label;
        typeSelect.append(optionEl);
      }
      typeSelect.value = state.values.campaignType;
      typeSelect.addEventListener('change', () => {
        state.values.campaignType = typeSelect.value;
        state.values.scribeInterval = state.values.campaignType === CampaignModal.#CampaignType.Solo
          ? String(CampaignModal.#Defaults.SoloScribeInterval)
          : state.defaultScribeInterval;
        this.#renderKeepingFocus({ returnFocusId: CampaignModal.#Ids.TypeSelect });
      });
      body.append(this.#createField(CampaignModal.#Text.TypeLabel, typeSelect));
    }

    const titleInput = this.#documentRef.createElement('input');
    titleInput.id = CampaignModal.#Ids.TitleInput;
    titleInput.type = 'text';
    titleInput.className = CampaignModal.#Css.FieldControl;
    titleInput.required = true;
    titleInput.setAttribute('aria-required', 'true');
    titleInput.value = state.values.title;
    titleInput.disabled = isBusy;
    titleInput.placeholder = CampaignModal.#Text.TitlePlaceholder;
    titleInput.addEventListener('input', () => {
      state.values.title = titleInput.value;
    });
    body.append(this.#createField(CampaignModal.#Text.TitleLabel, titleInput, { required: true }));

    const premiseInput = this.#documentRef.createElement('textarea');
    premiseInput.id = CampaignModal.#Ids.PremiseInput;
    premiseInput.className = CampaignModal.#Css.FieldControl;
    premiseInput.rows = CampaignModal.#Defaults.TitleRows;
    premiseInput.value = state.values.premise;
    premiseInput.disabled = isBusy;
    premiseInput.placeholder = CampaignModal.#Text.PremisePlaceholder;
    premiseInput.addEventListener('input', () => {
      state.values.premise = premiseInput.value;
    });
    body.append(this.#createField(CampaignModal.#Text.PremiseLabel, premiseInput));

    const secretPremiseInput = this.#documentRef.createElement(CampaignModal.#Tag.Textarea);
    secretPremiseInput.id = CampaignModal.#Ids.SecretPremiseInput;
    secretPremiseInput.className = CampaignModal.#Css.FieldControl;
    secretPremiseInput.rows = CampaignModal.#Defaults.TitleRows;
    secretPremiseInput.value = state.values.secretPremise;
    secretPremiseInput.disabled = isBusy;
    secretPremiseInput.placeholder = CampaignModal.#Text.SecretPremisePlaceholder;
    secretPremiseInput.addEventListener(CampaignModal.#Event.Input, () => {
      state.values.secretPremise = secretPremiseInput.value;
    });
    body.append(this.#createField(CampaignModal.#Text.SecretPremiseLabel, secretPremiseInput));

    const styleInput = this.#documentRef.createElement('textarea');
    styleInput.id = CampaignModal.#Ids.StyleInput;
    styleInput.className = CampaignModal.#Css.FieldControl;
    styleInput.rows = CampaignModal.#Defaults.StyleRows;
    styleInput.value = state.values.styleNotes;
    styleInput.disabled = isBusy;
    styleInput.placeholder = CampaignModal.#Text.StylePlaceholder;
    styleInput.addEventListener('input', () => {
      state.values.styleNotes = styleInput.value;
    });
    body.append(this.#createField(CampaignModal.#Text.StyleLabel, styleInput));

    if (state.loadWorldDefaults !== null) {
      if (state.worldDefaultPhase !== CampaignModal.#ProtocolPhase.Loaded) {
        body.append(this.#createStatusLine({
          phase: state.worldDefaultPhase,
          loadingText: CampaignModal.#Text.WorldDefaultsLoading,
          failedText: CampaignModal.#Text.WorldDefaultsLoadFailed,
          errorText: state.worldDefaultError,
        }));
      } else {
        const worldDefaultField = this.#createField(
          CampaignModal.#Text.WorldDefaultLabel,
          this.#createSelect({
            id: CampaignModal.#Ids.WorldDefaultSelect,
            options: WorldDefaultChoices.setOptions(state.worldDefaultSets),
            value: state.values.worldDefault,
            disabled: isBusy,
            /**
             * @param {string} nextValue
             * @returns {void}
             */
            onChange: (nextValue) => {
              state.values.worldDefault = nextValue;
              state.values.worldDefaultVariants = {};
              state.copyNotice = CampaignModal.#Empty;
              state.copyError = CampaignModal.#Empty;
              if (!isEdit && !state.poolsCustomized) {
                const defaultPools = CampaignModal.#findWorldDefaultPools(state.worldDefaultSets, nextValue);
                state.streetLifePools = CampaignModal.#poolsToDraft(defaultPools);
              }
              this.#renderKeepingFocus({ returnFocusId: CampaignModal.#Ids.WorldDefaultSelect });
            },
          }),
        );
        body.append(worldDefaultField);

        if (!isEdit) {
          for (const heading of WorldDefaultChoices.variantHeadings(state.worldDefaultSets, state.values.worldDefault)) {
            const options = WorldDefaultChoices.variantOptions(heading);
            body.append(this.#createField(
              heading.label,
              this.#createSelect({
                id: `${CampaignModal.#Ids.WorldVariantPrefix}${heading.key}`,
                options,
                value: state.values.worldDefaultVariants[heading.key] ?? options[CampaignModal.#FirstIndex].value,
                disabled: isBusy,
                /**
                 * @param {string} nextValue
                 * @returns {void}
                 */
                onChange: (nextValue) => {
                  state.values.worldDefaultVariants[heading.key] = nextValue;
                },
              }),
            ));
          }
        } else if (this.#onCopyWorldDefaults !== null) {
          const canCopy = state.storedWorldDefault !== CampaignModal.#Empty
            && state.values.worldDefault === state.storedWorldDefault;
          const copyButton = this.#documentRef.createElement(CampaignModal.#Tag.Button);
          copyButton.id = CampaignModal.#Ids.CopyDefaultsButton;
          copyButton.type = CampaignModal.#ButtonType.Button;
          copyButton.className = state.copyingDefaults
            ? CampaignModal.#Css.ButtonSecondaryCompactLoading
            : CampaignModal.#Css.ButtonSecondaryCompact;
          copyButton.textContent = CampaignModal.#Text.CopyDefaults;
          copyButton.disabled = isBusy || !canCopy;
          copyButton.addEventListener(CampaignModal.#Event.Click, async () => {
            if (this.#isBusy(state)) {
              return;
            }
            state.copyingDefaults = true;
            state.copyNotice = CampaignModal.#Empty;
            state.copyError = CampaignModal.#Empty;
            this.#renderKeepingFocus();
            try {
              const copyResult = await this.#onCopyWorldDefaults(state.campaign.id);
              const { copied, skippedWorldDefaultHeadings } = copyResult;
              const poolsCopied = Number.isInteger(copyResult.poolsCopied)
                ? copyResult.poolsCopied
                : CampaignModal.#ZeroLength;
              if (poolsCopied > CampaignModal.#ZeroLength) {
                const copiedPools = Array.isArray(copyResult.campaign?.streetLifePools)
                  ? copyResult.campaign.streetLifePools
                  : CampaignModal.#findWorldDefaultPools(state.worldDefaultSets, state.values.worldDefault);
                state.streetLifePools = CampaignModal.#poolsToDraft(copiedPools);
                state.poolsCustomized = false;
              }
              state.copyNotice = [
                `${CampaignModal.#Text.CopiedPrefix}${copied}${CampaignModal.#Text.CopiedSuffix}`,
                poolsCopied > CampaignModal.#ZeroLength
                  ? `${CampaignModal.#Text.CopiedPoolsPrefix}${poolsCopied}${CampaignModal.#Text.CopiedPoolsSuffix}`
                  : CampaignModal.#Empty,
                WorldDefaultChoices.skippedNotice(skippedWorldDefaultHeadings),
              ].filter(Boolean).join(CampaignModal.#Text.CopiedSeparator);
            } catch (copyFailure) {
              state.copyError = ErrorText.of(copyFailure);
            }
            state.copyingDefaults = false;
            if (this.#state === state) {
              this.#renderKeepingFocus({ returnFocusId: CampaignModal.#Ids.CopyDefaultsButton });
            }
          });
          worldDefaultField.append(copyButton);

          if (!canCopy) {
            worldDefaultField.append(this.#createHintLine(CampaignModal.#Text.CopyDefaultsHint));
          }
          if (state.copyNotice !== CampaignModal.#Empty) {
            worldDefaultField.append(this.#createHintLine(state.copyNotice));
          }
          if (state.copyError !== CampaignModal.#Empty) {
            worldDefaultField.append(AlertBanner.build({
              documentRef: this.#documentRef,
              message: state.copyError,
              className: CampaignModal.#Css.AlertDanger,
              isAlertRole: true,
              /**
               * @returns {void}
               */
              onDismiss: () => {
                state.copyError = CampaignModal.#Empty;
                this.#renderKeepingFocus();
              },
            }));
          }
        }
      }
    }

    const proseRow = this.#documentRef.createElement(CampaignModal.#Tag.Div);
    proseRow.className = CampaignModal.#Css.FieldPair;
    const replyLengthField = this.#createField(
      CampaignModal.#Text.ReplyLengthLabel,
      this.#createSelect({
        id: CampaignModal.#Ids.ReplyLengthSelect,
        options: CampaignModal.#ReplyLengthOptions,
        value: state.values.replyLength,
        disabled: isBusy,
        /**
         * @param {string} nextValue
         * @returns {void}
         */
        onChange: (nextValue) => {
          state.values.replyLength = nextValue;
        },
      }),
    );
    replyLengthField.append(this.#createHintLine(CampaignModal.#Text.ReplyLengthHint));
    proseRow.append(
      replyLengthField,
      this.#createField(
        CampaignModal.#Text.ProsePovLabel,
        this.#createSelect({
          id: CampaignModal.#Ids.ProsePovSelect,
          options: CampaignModal.#ProsePovOptions,
          value: state.values.prosePov,
          disabled: isBusy,
          /**
           * @param {string} nextValue
           * @returns {void}
           */
          onChange: (nextValue) => {
            state.values.prosePov = nextValue;
          },
        }),
      ),
      this.#createField(
        CampaignModal.#Text.ProseTenseLabel,
        this.#createSelect({
          id: CampaignModal.#Ids.ProseTenseSelect,
          options: CampaignModal.#ProseTenseOptions,
          value: state.values.proseTense,
          disabled: isBusy,
          /**
           * @param {string} nextValue
           * @returns {void}
           */
          onChange: (nextValue) => {
            state.values.proseTense = nextValue;
          },
        }),
      ),
      this.#createField(
        CampaignModal.#Text.ContentCeilingLabel,
        this.#createSelect({
          id: CampaignModal.#Ids.ContentCeilingSelect,
          options: CampaignModal.#ContentCeilingOptions,
          value: state.values.contentCeiling,
          disabled: isBusy,
          /**
           * @param {string} nextValue
           * @returns {void}
           */
          onChange: (nextValue) => {
            state.values.contentCeiling = nextValue;
          },
        }),
      ),
      this.#createField(
        CampaignModal.#Text.RefusalPolicyLabel,
        this.#createSelect({
          id: CampaignModal.#Ids.RefusalPolicySelect,
          options: CampaignModal.#RefusalPolicyOptions,
          value: state.values.refusalPolicy,
          disabled: isBusy,
          /**
           * @param {string} nextValue
           * @returns {void}
           */
          onChange: (nextValue) => {
            state.values.refusalPolicy = nextValue;
          },
        }),
      ),
    );
    const directorInitiativeField = this.#createField(
      CampaignModal.#Text.DirectorInitiativeLabel,
      this.#createSelect({
        id: CampaignModal.#Ids.DirectorInitiativeSelect,
        options: CampaignModal.#DirectorInitiativeOptions,
        value: state.values.directorInitiative,
        disabled: isBusy,
        /**
         * @param {string} nextValue
         * @returns {void}
         */
        onChange: (nextValue) => {
          state.values.directorInitiative = nextValue;
        },
      }),
    );
    directorInitiativeField.append(this.#createHintLine(CampaignModal.#Text.DirectorInitiativeHint));
    proseRow.append(directorInitiativeField);
    body.append(proseRow);

    const proseSampleInput = this.#documentRef.createElement(CampaignModal.#Tag.Textarea);
    proseSampleInput.id = CampaignModal.#Ids.ProseSampleInput;
    proseSampleInput.className = CampaignModal.#Css.FieldControl;
    proseSampleInput.rows = CampaignModal.#Defaults.TitleRows;
    proseSampleInput.maxLength = CampaignModal.#Defaults.MaxProseSampleLength;
    proseSampleInput.value = state.values.proseSample;
    proseSampleInput.disabled = isBusy;
    proseSampleInput.placeholder = CampaignModal.#Text.ProseSamplePlaceholder;
    proseSampleInput.addEventListener(CampaignModal.#Event.Input, () => {
      state.values.proseSample = proseSampleInput.value;
    });
    body.append(this.#createField(CampaignModal.#Text.ProseSampleLabel, proseSampleInput));

    const ambienceField = this.#createField(
      CampaignModal.#Text.AmbienceCadenceLabel,
      this.#createSelect({
        id: CampaignModal.#Ids.AmbienceCadenceSelect,
        options: CampaignModal.#AmbienceCadenceOptions,
        value: state.values.ambienceCadence,
        disabled: isBusy,
        /**
         * @param {string} nextValue
         * @returns {void}
         */
        onChange: (nextValue) => {
          state.values.ambienceCadence = nextValue;
        },
      }),
    );
    ambienceField.append(this.#createHintLine(CampaignModal.#Text.AmbienceCadenceHint));
    body.append(ambienceField);

    const streetLifeSection = this.#documentRef.createElement(CampaignModal.#Tag.Div);
    streetLifeSection.id = CampaignModal.#Ids.StreetLifeSection;
    streetLifeSection.className = CampaignModal.#Css.StreetLifeSection;

    const streetLifeHeader = this.#documentRef.createElement(CampaignModal.#Tag.Div);
    streetLifeHeader.className = CampaignModal.#Css.ProtocolSectionHeader;
    const streetLifeHeading = this.#documentRef.createElement(CampaignModal.#Tag.HeadingThree);
    streetLifeHeading.className = CampaignModal.#Css.SectionTitle;
    streetLifeHeading.textContent = CampaignModal.#Text.StreetLifeHeading;

    const streetLifeActions = this.#documentRef.createElement(CampaignModal.#Tag.Div);
    streetLifeActions.className = CampaignModal.#Css.StreetLifeActions;

    const addPoolButton = this.#documentRef.createElement(CampaignModal.#Tag.Button);
    addPoolButton.id = CampaignModal.#Ids.StreetLifeAddButton;
    addPoolButton.type = CampaignModal.#ButtonType.Button;
    addPoolButton.className = CampaignModal.#Css.ButtonSecondaryCompact;
    addPoolButton.textContent = CampaignModal.#Text.AddPlaceType;
    addPoolButton.disabled = isBusy || state.streetLifePools.length >= CampaignModal.#Defaults.MaxPoolsPerCampaign;
    addPoolButton.addEventListener(CampaignModal.#Event.Click, () => {
      if (this.#isBusy(state) || state.streetLifePools.length >= CampaignModal.#Defaults.MaxPoolsPerCampaign) {
        return;
      }
      const nextIndex = state.streetLifePools.length;
      state.streetLifePools.push({
        label: CampaignModal.#Empty,
        setting: CampaignModal.#PoolSetting.Indoors,
        linesText: CampaignModal.#Empty,
      });
      state.poolsCustomized = true;
      this.#renderKeepingFocus({ returnFocusId: `${CampaignModal.#Ids.StreetLifeLabelPrefix}${nextIndex}` });
    });
    streetLifeActions.append(addPoolButton);

    const selectedDefaultPools = CampaignModal.#findWorldDefaultPools(
      state.worldDefaultSets,
      state.values.worldDefault,
    );
    if (selectedDefaultPools.length > CampaignModal.#ZeroLength && this.#onRequestConfirm !== null) {
      const resetPoolsButton = this.#documentRef.createElement(CampaignModal.#Tag.Button);
      resetPoolsButton.id = CampaignModal.#Ids.StreetLifeResetButton;
      resetPoolsButton.type = CampaignModal.#ButtonType.Button;
      resetPoolsButton.className = CampaignModal.#Css.ButtonSecondaryCompact;
      resetPoolsButton.textContent = CampaignModal.#Text.ResetToDefault;
      resetPoolsButton.disabled = isBusy;
      resetPoolsButton.addEventListener(CampaignModal.#Event.Click, () => {
        if (this.#isBusy(state)) {
          return;
        }
        this.#onRequestConfirm({
          title: CampaignModal.#Text.ResetPoolsTitle,
          message: CampaignModal.#Text.ResetPoolsMessage,
          confirmLabel: CampaignModal.#Text.ResetPoolsConfirm,
          busyLabel: CampaignModal.#Text.ResetPoolsBusy,
          /**
           * @returns {void}
           */
          onConfirm: () => {
            if (this.#state !== state) {
              return;
            }
            const freshDefaultPools = CampaignModal.#findWorldDefaultPools(
              state.worldDefaultSets,
              state.values.worldDefault,
            );
            state.streetLifePools = CampaignModal.#poolsToDraft(freshDefaultPools);
            state.poolsCustomized = false;
            this.#renderKeepingFocus({ returnFocusId: CampaignModal.#Ids.StreetLifeResetButton });
          },
        });
      });
      streetLifeActions.append(resetPoolsButton);
    }

    streetLifeHeader.append(streetLifeHeading, streetLifeActions);
    streetLifeSection.append(streetLifeHeader);

    if (state.streetLifePools.length === CampaignModal.#ZeroLength) {
      streetLifeSection.append(this.#createHintLine(CampaignModal.#Text.StreetLifeEmptyHint));
    } else {
      for (let poolIndex = CampaignModal.#ZeroLength; poolIndex < state.streetLifePools.length; poolIndex += CampaignModal.#One) {
        const poolDraft = state.streetLifePools[poolIndex];
        const poolCard = this.#documentRef.createElement(CampaignModal.#Tag.Div);
        poolCard.className = CampaignModal.#Css.StreetLifePoolCard;

        const poolHeader = this.#documentRef.createElement(CampaignModal.#Tag.Div);
        poolHeader.className = CampaignModal.#Css.StreetLifePoolHeader;

        const labelInput = this.#documentRef.createElement(CampaignModal.#Tag.Input);
        labelInput.id = `${CampaignModal.#Ids.StreetLifeLabelPrefix}${poolIndex}`;
        labelInput.type = CampaignModal.#InputType.Text;
        labelInput.className = CampaignModal.#Css.FieldControl;
        labelInput.required = true;
        labelInput.setAttribute(CampaignModal.#Aria.Required, CampaignModal.#Aria.True);
        labelInput.maxLength = CampaignModal.#Defaults.MaxPoolLabelLength;
        labelInput.value = poolDraft.label;
        labelInput.disabled = isBusy;
        labelInput.placeholder = CampaignModal.#Text.PlaceNamePlaceholder;
        labelInput.addEventListener(CampaignModal.#Event.Input, () => {
          poolDraft.label = labelInput.value;
          state.poolsCustomized = true;
        });

        const settingSelect = this.#createSelect({
          id: `${CampaignModal.#Ids.StreetLifeSettingPrefix}${poolIndex}`,
          options: CampaignModal.#PoolSettingOptions,
          value: poolDraft.setting,
          disabled: isBusy,
          /**
           * @param {string} nextSetting
           * @returns {void}
           */
          onChange: (nextSetting) => {
            poolDraft.setting = nextSetting;
            state.poolsCustomized = true;
          },
        });

        const removePoolButton = this.#documentRef.createElement(CampaignModal.#Tag.Button);
        removePoolButton.id = `${CampaignModal.#Ids.StreetLifeRemovePrefix}${poolIndex}`;
        removePoolButton.type = CampaignModal.#ButtonType.Button;
        removePoolButton.className = CampaignModal.#Css.ButtonDangerCompact;
        removePoolButton.textContent = CampaignModal.#Text.RemovePool;
        removePoolButton.disabled = isBusy;
        removePoolButton.addEventListener(CampaignModal.#Event.Click, () => {
          if (this.#isBusy(state)) {
            return;
          }
          state.streetLifePools.splice(poolIndex, CampaignModal.#One);
          state.poolsCustomized = true;
          this.#renderKeepingFocus({ returnFocusId: CampaignModal.#Ids.StreetLifeAddButton });
        });

        poolHeader.append(
          this.#createField(CampaignModal.#Text.PlaceNameLabel, labelInput, { required: true }),
          this.#createField(CampaignModal.#Text.PoolSettingLabel, settingSelect),
          removePoolButton,
        );

        const linesInput = this.#documentRef.createElement(CampaignModal.#Tag.Textarea);
        linesInput.id = `${CampaignModal.#Ids.StreetLifeLinesPrefix}${poolIndex}`;
        linesInput.className = CampaignModal.#Css.FieldControl;
        linesInput.rows = CampaignModal.#Defaults.PoolLinesRows;
        linesInput.required = true;
        linesInput.setAttribute(CampaignModal.#Aria.Required, CampaignModal.#Aria.True);
        linesInput.value = poolDraft.linesText;
        linesInput.disabled = isBusy;
        linesInput.placeholder = CampaignModal.#Text.PoolStrokesPlaceholder;
        linesInput.addEventListener(CampaignModal.#Event.Input, () => {
          poolDraft.linesText = linesInput.value;
          state.poolsCustomized = true;
        });

        poolCard.append(
          poolHeader,
          this.#createField(CampaignModal.#Text.PoolStrokesLabel, linesInput, { required: true }),
        );
        streetLifeSection.append(poolCard);
      }
    }
    body.append(streetLifeSection);

    const visualStyleRow = this.#documentRef.createElement(CampaignModal.#Tag.Div);
    visualStyleRow.className = CampaignModal.#Css.FieldPair;
    visualStyleRow.append(
      this.#createField(
        CampaignModal.#Text.VisualStylePresetLabel,
        this.#createSelect({
          id: CampaignModal.#Ids.VisualStylePresetSelect,
          options: CampaignModal.#VisualStylePresetOptions,
          value: state.values.visualStylePreset,
          disabled: isBusy,
          onChange: (nextVal) => {
            state.values.visualStylePreset = nextVal;
          },
        }),
      ),
      this.#createField(
        CampaignModal.#Text.VisualStyleAspectLabel,
        this.#createSelect({
          id: CampaignModal.#Ids.VisualStyleAspectSelect,
          options: CampaignModal.#VisualStyleAspectOptions,
          value: state.values.visualStyleAspectRatio,
          disabled: isBusy,
          onChange: (nextVal) => {
            state.values.visualStyleAspectRatio = nextVal;
          },
        }),
      ),
    );
    body.append(visualStyleRow);

    const visualCustomInput = this.#documentRef.createElement(CampaignModal.#Tag.Input);
    visualCustomInput.id = CampaignModal.#Ids.VisualStyleCustomInput;
    visualCustomInput.type = CampaignModal.#InputType.Text;
    visualCustomInput.className = CampaignModal.#Css.FieldControl;
    visualCustomInput.maxLength = CampaignModal.#Defaults.MaxVisualCustomStyleLength;
    visualCustomInput.value = state.values.visualStyleCustom;
    visualCustomInput.disabled = isBusy;
    visualCustomInput.placeholder = CampaignModal.#Text.VisualStyleCustomPlaceholder;
    visualCustomInput.addEventListener(CampaignModal.#Event.Input, () => {
      state.values.visualStyleCustom = visualCustomInput.value;
    });
    body.append(this.#createField(CampaignModal.#Text.VisualStyleCustomLabel, visualCustomInput));

    const forcedInput = this.#documentRef.createElement('input');
    forcedInput.id = CampaignModal.#Ids.ForcedRelationInput;
    forcedInput.type = 'text';
    forcedInput.className = CampaignModal.#Css.FieldControl;
    forcedInput.maxLength = CampaignModal.#Defaults.MaxForcedRelationLength;
    forcedInput.value = state.values.forcedRelation;
    forcedInput.disabled = isBusy;
    forcedInput.placeholder = CampaignModal.#Text.ForcedRelationPlaceholder;
    forcedInput.addEventListener('input', () => {
      state.values.forcedRelation = forcedInput.value;
    });
    const forcedField = this.#createField(CampaignModal.#Text.ForcedRelationLabel, forcedInput);

    const presetRow = this.#documentRef.createElement('div');
    presetRow.className = CampaignModal.#Css.PresetRow;
    const trimmedCurrentPreset = state.values.forcedRelation.trim();
    for (let presetIndex = 0; presetIndex < CampaignModal.#ForcedRelationPresets.length; presetIndex += 1) {
      const presetText = CampaignModal.#ForcedRelationPresets[presetIndex];
      const presetBtn = this.#documentRef.createElement('button');
      presetBtn.id = `${CampaignModal.#Ids.ForcedPresetPrefix}${presetIndex}`;
      presetBtn.type = 'button';
      presetBtn.className = trimmedCurrentPreset === presetText
        ? CampaignModal.#Css.PresetChipActive
        : CampaignModal.#Css.PresetChip;
      presetBtn.textContent = presetText;
      presetBtn.disabled = isBusy;
      presetBtn.addEventListener('click', () => {
        state.values.forcedRelation = presetText;
        this.#renderKeepingFocus({ returnFocusId: presetBtn.id });
      });
      presetRow.append(presetBtn);
    }
    const clearPresetBtn = this.#documentRef.createElement('button');
    clearPresetBtn.id = CampaignModal.#Ids.ForcedClearButton;
    clearPresetBtn.type = 'button';
    clearPresetBtn.className = CampaignModal.#Css.PresetChip;
    clearPresetBtn.textContent = CampaignModal.#Text.Clear;
    clearPresetBtn.disabled = isBusy;
    clearPresetBtn.addEventListener('click', () => {
      state.values.forcedRelation = '';
      this.#renderKeepingFocus({ returnFocusId: CampaignModal.#Ids.ForcedRelationInput });
    });
    presetRow.append(clearPresetBtn);
    forcedField.append(presetRow);
    body.append(forcedField);

    const oddsRow = this.#documentRef.createElement('div');
    oddsRow.className = CampaignModal.#Css.FieldPair;

    oddsRow.append(this.#createField(
      CampaignModal.#Text.PublicOddsLabel,
      this.#createNumberInput({
        id: CampaignModal.#Ids.PublicOddsInput,
        value: state.values.encounterPublicOdds,
        disabled: isBusy,
        onInput: (nextValue) => {
          state.values.encounterPublicOdds = nextValue;
        },
      }),
    ));

    oddsRow.append(this.#createField(
      CampaignModal.#Text.PrivateOddsLabel,
      this.#createNumberInput({
        id: CampaignModal.#Ids.PrivateOddsInput,
        value: state.values.encounterPrivateOdds,
        disabled: isBusy,
        onInput: (nextValue) => {
          state.values.encounterPrivateOdds = nextValue;
        },
      }),
    ));

    if (!isSolo) {
      oddsRow.append(this.#createField(
        CampaignModal.#Text.ScribeIntervalLabel,
        this.#createNumberInput({
          id: CampaignModal.#Ids.ScribeIntervalInput,
          value: state.values.scribeInterval,
          disabled: isBusy,
          onInput: (nextValue) => {
            state.values.scribeInterval = nextValue;
          },
        }),
      ));
    }

    body.append(oddsRow);

    const autoAdvanceRow = this.#documentRef.createElement(CampaignModal.#Tag.Label);
    autoAdvanceRow.className = CampaignModal.#Css.CheckboxRow;
    const autoAdvanceBox = this.#documentRef.createElement(CampaignModal.#Tag.Input);
    autoAdvanceBox.id = CampaignModal.#Ids.AutoAdvanceClockInput;
    autoAdvanceBox.type = CampaignModal.#InputType.Checkbox;
    autoAdvanceBox.checked = state.values.autoAdvanceClock;
    autoAdvanceBox.disabled = isBusy;
    autoAdvanceBox.addEventListener(CampaignModal.#Event.Change, () => {
      state.values.autoAdvanceClock = autoAdvanceBox.checked;
    });
    const autoAdvanceText = this.#documentRef.createElement(CampaignModal.#Tag.Span);
    autoAdvanceText.textContent = CampaignModal.#Text.AutoAdvanceClockLabel;
    autoAdvanceRow.append(autoAdvanceBox, autoAdvanceText);
    body.append(autoAdvanceRow);

    if (!isSolo) {
      body.append(this.#createField(
        CampaignModal.#Text.BrainAutoApplyLabel,
        this.#createSelect({
          id: CampaignModal.#Ids.BrainAutoApplySelect,
          value: state.values.brainAutoApply,
          options: CampaignModal.#BrainAutoApplyOptions,
          disabled: isBusy,
          onChange: (nextValue) => {
            state.values.brainAutoApply = nextValue;
          },
        }),
      ));
    }

    if (isEdit) {
      const playerSelect = this.#documentRef.createElement('select');
      playerSelect.id = CampaignModal.#Ids.PlayerSelect;
      playerSelect.className = CampaignModal.#Css.FieldControl;
      playerSelect.disabled = isBusy;

      const noneOption = this.#documentRef.createElement('option');
      noneOption.value = '';
      noneOption.textContent = CampaignModal.#Text.PlayerNoneOption;
      playerSelect.append(noneOption);

      for (const character of state.characters) {
        const option = this.#documentRef.createElement('option');
        option.value = character.id;
        option.textContent = `${character.name} (@${character.slug})`;
        playerSelect.append(option);
      }
      playerSelect.value = state.values.playerCharacterId;
      playerSelect.addEventListener('change', () => {
        state.values.playerCharacterId = playerSelect.value;
      });
      body.append(this.#createField(CampaignModal.#Text.PlayerLabel, playerSelect));
    }

    body.append(this.#createProtocolSection(state, {
      headingText: CampaignModal.#Text.RulesHeading,
      loadingText: CampaignModal.#Text.RulesLoading,
      failedText: CampaignModal.#Text.RulesLoadFailed,
      headerAction: canResetProtocol
        ? this.#createResetButton({
          id: CampaignModal.#Ids.ResetRulesButton,
          label: CampaignModal.#Text.ResetRules,
          loading: state.resettingRules,
          disabled: isBusy,
          onClick: () => {
            void this.#runProtocolReset(state, {
              flagKey: CampaignModal.#StateKey.ResettingRules,
              errorKey: CampaignModal.#StateKey.ResetRulesError,
              returnFocusId: CampaignModal.#Ids.ResetRulesButton,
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
                if (state.errorMessage === CampaignModal.#Errors.RuleTextEmpty) {
                  state.errorMessage = CampaignModal.#Empty;
                }
                state.groups = nextGroups;
              },
            });
          },
        })
        : null,
      resetErrorText: state.resetRulesError.length > CampaignModal.#ZeroLength
        ? `${CampaignModal.#Text.ResetRulesFailed}${state.resetRulesError}`
        : CampaignModal.#Empty,
      onDismissResetError: () => {
        state.resetRulesError = CampaignModal.#Empty;
        this.#renderKeepingFocus();
      },
      appendLoaded: (section) => {
        for (const [groupIndex, group] of state.groups.entries()) {
          const groupSection = CollapsibleSection.build({
            documentRef: this.#documentRef,
            id: `${CampaignModal.#Ids.RuleGroupPrefix}${groupIndex}`,
            key: group.key,
            title: group.label,
            openKeys: state.openGroups,
          });
          for (const entry of group.entries) {
            const ruleId = entry.rule.ruleId;
            const ruleBlock = this.#documentRef.createElement('div');
            ruleBlock.className = CampaignModal.#Css.FieldGroup;

            const enabledLabel = this.#documentRef.createElement('label');
            enabledLabel.className = CampaignModal.#Css.CheckboxRow;
            const enabledBox = this.#documentRef.createElement('input');
            enabledBox.id = `${CampaignModal.#Ids.RuleEnabledPrefix}${ruleId}`;
            enabledBox.type = 'checkbox';
            enabledBox.checked = entry.enabled;
            enabledBox.disabled = isBusy;
            enabledBox.addEventListener('change', () => {
              entry.enabled = enabledBox.checked;
            });
            const enabledText = this.#documentRef.createElement('span');
            enabledText.textContent = entry.rule.title;
            enabledLabel.append(enabledBox, enabledText);
            ruleBlock.append(enabledLabel);

            if (isEdit) {
              const textInput = this.#documentRef.createElement('textarea');
              textInput.id = `${CampaignModal.#Ids.RuleTextPrefix}${ruleId}`;
              textInput.className = CampaignModal.#Css.FieldControl;
              textInput.rows = CampaignModal.#Defaults.RuleTextRows;
              textInput.value = entry.text;
              textInput.disabled = isBusy;
              textInput.required = true;
              textInput.setAttribute(CampaignModal.#Aria.Required, CampaignModal.#Aria.True);
              textInput.setAttribute(CampaignModal.#Aria.Label, `${CampaignModal.#Text.RuleTextAriaPrefix}${entry.rule.title}`);
              textInput.addEventListener('input', () => {
                entry.text = textInput.value;
              });
              ruleBlock.append(this.#createField(CampaignModal.#Text.RuleTextLabel, textInput, { required: true }));
              if (state.ruleErrors.has(ruleId)) {
                const errorLine = AlertBanner.build({
                  documentRef: this.#documentRef,
                  message: CampaignModal.#Errors.RuleTextEmpty,
                  className: CampaignModal.#Css.AlertDanger,
                  isAlertRole: true,
                  onDismiss: () => {
                    state.ruleErrors.delete(ruleId);
                    this.#renderKeepingFocus();
                  },
                });
                errorLine.id = `${CampaignModal.#Ids.RuleErrorPrefix}${ruleId}`;
                textInput.setAttribute(CampaignModal.#Aria.Invalid, CampaignModal.#Aria.True);
                textInput.setAttribute(CampaignModal.#Aria.DescribedBy, errorLine.id);
                ruleBlock.append(errorLine);
              }
            }
            groupSection.content.append(ruleBlock);
          }
          section.append(groupSection.details);
        }
      },
    }));

    if (isEdit) {
      if (state.hooks !== null) {
        const campaignId = state.campaign.id;
        body.append(
          GlossaryTab.buildStoryHooksSection({
            documentRef: this.#documentRef,
            idPrefix: CampaignModal.#Ids.HookPrefix,
            sectionClass: CampaignModal.#Css.ProtocolSection,
            state: state.hooks,
            isStale: () => this.#state !== state,
            requestRender: (focusId) => this.#renderKeepingFocus({ returnFocusId: focusId }),
            onCreate: typeof this.#onCreateHook === CampaignModal.#ValueType.Function
              ? async (payload) => {
                  const created = await this.#onCreateHook(campaignId, payload);
                  if (created !== null && typeof created === 'object' && typeof created.id === 'string') {
                    return created;
                  }
                  return await this.#loadHooks(campaignId);
                }
              : null,
            onUpdate: typeof this.#onUpdateHook === CampaignModal.#ValueType.Function
              ? async (hookId, patch) => {
                  const updated = await this.#onUpdateHook(campaignId, hookId, patch);
                  if (updated !== null && typeof updated === 'object' && typeof updated.id === 'string') {
                    return updated;
                  }
                  return await this.#loadHooks(campaignId);
                }
              : null,
            onDelete: typeof this.#onDeleteHook === CampaignModal.#ValueType.Function
              ? async (hook) => {
                  await this.#onDeleteHook(campaignId, hook.id);
                }
              : null,
          }),
        );
      }
      body.append(this.#createProtocolSection(state, {
        headingText: CampaignModal.#Text.SceneStylesHeading,
        loadingText: CampaignModal.#Text.SceneStylesLoading,
        failedText: CampaignModal.#Text.SceneStylesLoadFailed,
        headerAction: canResetProtocol
          ? this.#createResetButton({
            id: CampaignModal.#Ids.ResetStylesButton,
            label: CampaignModal.#Text.ResetStyles,
            loading: state.resettingStyles,
            disabled: isBusy,
            onClick: () => {
              void this.#runProtocolReset(state, {
                flagKey: CampaignModal.#StateKey.ResettingStyles,
                errorKey: CampaignModal.#StateKey.ResetStylesError,
                returnFocusId: CampaignModal.#Ids.ResetStylesButton,
                onLoaded: (defaults) => {
                  for (const styleEntry of state.styleEntries) {
                    const nextStyle = defaults.sceneStyles[styleEntry.option.value];
                    if (typeof nextStyle === CampaignModal.#ValueType.String) {
                      styleEntry.text = nextStyle;
                    }
                  }
                },
              });
            },
          })
          : null,
        resetErrorText: state.resetStylesError.length > CampaignModal.#ZeroLength
          ? `${CampaignModal.#Text.ResetStylesFailed}${state.resetStylesError}`
          : CampaignModal.#Empty,
        onDismissResetError: () => {
          state.resetStylesError = CampaignModal.#Empty;
          this.#renderKeepingFocus();
        },
        appendLoaded: (section) => {
          for (const styleEntry of state.styleEntries) {
            const styleTextarea = this.#documentRef.createElement('textarea');
            styleTextarea.id = `${CampaignModal.#Ids.SceneStylePrefix}${styleEntry.option.value}`;
            styleTextarea.className = CampaignModal.#Css.FieldControl;
            styleTextarea.rows = CampaignModal.#Defaults.SceneStyleRows;
            styleTextarea.value = styleEntry.text;
            styleTextarea.disabled = isBusy;
            styleTextarea.addEventListener('input', () => {
              styleEntry.text = styleTextarea.value;
            });
            section.append(this.#createField(styleEntry.option.label, styleTextarea));
          }
        },
      }));
    }

    if (state.errorMessage.length > CampaignModal.#ZeroLength) {
      body.append(
        AlertBanner.build({
          documentRef: this.#documentRef,
          message: state.errorMessage,
          className: CampaignModal.#Css.AlertDanger,
          isAlertRole: true,
          onDismiss: () => {
            state.errorMessage = CampaignModal.#Empty;
            this.#renderKeepingFocus();
          },
        }),
      );
    }

    const footer = this.#documentRef.createElement('div');
    footer.className = CampaignModal.#Css.Footer;

    if (isEdit) {
      if (this.#onRequestReset !== null) {
        footer.append(this.#dangerButton(CampaignModal.#Text.Reset, state, isBusy, this.#onRequestReset));
      }
      footer.append(this.#dangerButton(CampaignModal.#Text.Delete, state, isBusy, this.#onRequestDelete));
    }

    const rightActions = this.#documentRef.createElement('div');
    rightActions.className = CampaignModal.#Css.FooterActions;

    const cancelButton = this.#documentRef.createElement('button');
    cancelButton.type = 'button';
    cancelButton.className = CampaignModal.#Css.ButtonSecondary;
    cancelButton.textContent = CampaignModal.#Text.Cancel;
    cancelButton.disabled = isBusy;
    cancelButton.addEventListener('click', () => {
      if (!this.#isBusy(state)) {
        this.close();
      }
    });

    const saveButton = this.#documentRef.createElement('button');
    saveButton.type = 'submit';
    saveButton.className = state.busy ? CampaignModal.#Css.ButtonPrimaryLoading : CampaignModal.#Css.ButtonPrimary;
    saveButton.textContent = state.busy ? CampaignModal.#Text.Saving : CampaignModal.#Text.Save;
    saveButton.disabled = isBusy;

    rightActions.append(cancelButton, saveButton);
    footer.append(rightActions);

    card.addEventListener('submit', async (event) => {
      event.preventDefault();
      if (this.#isBusy(state)) {
        return;
      }

      const trimmedTitle = state.values.title.trim();
      if (trimmedTitle.length === 0) {
        state.errorMessage = CampaignModal.#Errors.TitleRequired;
        this.#renderKeepingFocus();
        return;
      }

      state.ruleErrors = new Set();
      if (isEdit) {
        for (const group of state.groups) {
          for (const entry of group.entries) {
            if (entry.text.trim().length === 0) {
              state.ruleErrors.add(entry.rule.ruleId);
              state.openGroups.add(group.key);
            }
          }
        }
      }
      if (state.ruleErrors.size > 0) {
        state.errorMessage = CampaignModal.#Errors.RuleTextEmpty;
        this.#renderKeepingFocus();
        return;
      }

      if (CampaignModal.#NulCharPattern.test(state.values.visualStyleCustom)) {
        state.errorMessage = CampaignModal.#Errors.VisualStyleCustomNul;
        this.#renderKeepingFocus();
        return;
      }
      const trimmedVisualCustom = state.values.visualStyleCustom.trim();
      if (trimmedVisualCustom.length > CampaignModal.#Defaults.MaxVisualCustomStyleLength) {
        state.errorMessage = CampaignModal.#Errors.VisualStyleCustomLength;
        this.#renderKeepingFocus();
        return;
      }

      if (CampaignModal.#ProseSampleForbiddenPattern.test(state.values.proseSample)) {
        state.errorMessage = CampaignModal.#Errors.ProseSampleChars;
        this.#renderKeepingFocus();
        return;
      }
      if (Array.from(state.values.proseSample).length > CampaignModal.#Defaults.MaxProseSampleLength) {
        state.errorMessage = CampaignModal.#Errors.ProseSampleLength;
        this.#renderKeepingFocus();
        return;
      }

      if (CampaignModal.#ForbiddenPattern.test(state.values.forcedRelation)) {
        state.errorMessage = CampaignModal.#Errors.ForcedRelationChars;
        this.#renderKeepingFocus();
        return;
      }
      const trimmedForcedRelation = state.values.forcedRelation.trim();
      if (Array.from(trimmedForcedRelation).length > CampaignModal.#Defaults.MaxForcedRelationLength) {
        state.errorMessage = CampaignModal.#Errors.ForcedRelationLength;
        this.#renderKeepingFocus();
        return;
      }

      const publicOdds = Number.parseInt(state.values.encounterPublicOdds, CampaignModal.#DecimalRadix);
      const privateOdds = Number.parseInt(state.values.encounterPrivateOdds, CampaignModal.#DecimalRadix);
      if (
        !CampaignModal.#DigitsPattern.test(state.values.encounterPublicOdds.trim()) ||
        !Number.isSafeInteger(publicOdds) ||
        publicOdds < CampaignModal.#ZeroLength
      ) {
        state.errorMessage = CampaignModal.#Errors.PublicOddsInvalid;
        this.#renderKeepingFocus();
        return;
      }
      if (
        !CampaignModal.#DigitsPattern.test(state.values.encounterPrivateOdds.trim()) ||
        !Number.isSafeInteger(privateOdds) ||
        privateOdds < CampaignModal.#ZeroLength
      ) {
        state.errorMessage = CampaignModal.#Errors.PrivateOddsInvalid;
        this.#renderKeepingFocus();
        return;
      }

      let scribeInterval = CampaignModal.#Defaults.SoloScribeInterval;
      if (isSolo) {
        scribeInterval = isEdit
          ? Number(state.values.scribeInterval)
          : CampaignModal.#Defaults.SoloScribeInterval;
      } else {
        scribeInterval = Number.parseInt(state.values.scribeInterval, CampaignModal.#DecimalRadix);
        if (
          !CampaignModal.#DigitsPattern.test(state.values.scribeInterval.trim()) ||
          !Number.isSafeInteger(scribeInterval) ||
          scribeInterval < CampaignModal.#ZeroLength
        ) {
          state.errorMessage = CampaignModal.#Errors.ScribeIntervalInvalid;
          this.#renderKeepingFocus();
          return;
        }
      }

      if (state.streetLifePools.length > CampaignModal.#Defaults.MaxPoolsPerCampaign) {
        state.errorMessage = CampaignModal.#Errors.PoolsTooMany;
        this.#renderKeepingFocus();
        return;
      }
      const parsedPools = [];
      const seenPoolLabels = new Set();
      for (const poolDraft of state.streetLifePools) {
        if (CampaignModal.#PoolLabelForbiddenPattern.test(poolDraft.label)) {
          state.errorMessage = CampaignModal.#Errors.PoolLabelChars;
          this.#renderKeepingFocus();
          return;
        }
        const trimmedLabel = poolDraft.label.trim();
        if (trimmedLabel.length === CampaignModal.#ZeroLength) {
          state.errorMessage = CampaignModal.#Errors.PoolLabelRequired;
          this.#renderKeepingFocus();
          return;
        }
        if (Array.from(trimmedLabel).length > CampaignModal.#Defaults.MaxPoolLabelLength) {
          state.errorMessage = CampaignModal.#Errors.PoolLabelLength;
          this.#renderKeepingFocus();
          return;
        }
        const foldedLabel = trimmedLabel.toLowerCase();
        if (foldedLabel === CampaignModal.#NonePoolLabel) {
          state.errorMessage = CampaignModal.#Errors.PoolLabelNone;
          this.#renderKeepingFocus();
          return;
        }
        if (seenPoolLabels.has(foldedLabel)) {
          state.errorMessage = `${CampaignModal.#Errors.PoolLabelDuplicatePrefix}${trimmedLabel}`;
          this.#renderKeepingFocus();
          return;
        }
        seenPoolLabels.add(foldedLabel);

        const rawLines = poolDraft.linesText.split(CampaignModal.#LineBreakPattern);
        const parsedLines = [];
        const seenPoolLines = new Set();
        for (const rawLine of rawLines) {
          const trimmedLine = rawLine.trim();
          if (trimmedLine.length === CampaignModal.#ZeroLength) {
            continue;
          }
          if (CampaignModal.#ForbiddenPattern.test(rawLine)) {
            state.errorMessage = CampaignModal.#Errors.PoolLineChars;
            this.#renderKeepingFocus();
            return;
          }
          if (Array.from(trimmedLine).length > CampaignModal.#Defaults.MaxLineLength) {
            state.errorMessage = CampaignModal.#Errors.PoolLineLength;
            this.#renderKeepingFocus();
            return;
          }
          const foldedLine = trimmedLine.toLowerCase();
          if (seenPoolLines.has(foldedLine)) {
            continue;
          }
          seenPoolLines.add(foldedLine);
          parsedLines.push(trimmedLine);
        }
        if (parsedLines.length === CampaignModal.#ZeroLength) {
          state.errorMessage = CampaignModal.#Errors.PoolLinesRequired;
          this.#renderKeepingFocus();
          return;
        }
        if (parsedLines.length > CampaignModal.#Defaults.MaxLinesPerPool) {
          state.errorMessage = CampaignModal.#Errors.PoolLinesTooMany;
          this.#renderKeepingFocus();
          return;
        }
        parsedPools.push({
          label: trimmedLabel,
          setting: CampaignModal.#PoolSettingSet.has(poolDraft.setting)
            ? poolDraft.setting
            : CampaignModal.#PoolSetting.Outdoors,
          lines: parsedLines,
        });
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
        encounterPublicOdds: publicOdds,
        encounterPrivateOdds: privateOdds,
        autoAdvanceClock: state.values.autoAdvanceClock,
        scribeInterval,
      };
      if (isEdit || state.poolsCustomized || parsedPools.length > CampaignModal.#ZeroLength) {
        payload.streetLifePools = parsedPools;
      }
      if (!isSolo) {
        if (state.values.brainAutoApply === CampaignModal.#BrainAutoApplyMode.Auto) {
          payload.brainAutoApply = true;
        } else if (state.values.brainAutoApply === CampaignModal.#BrainAutoApplyMode.Manual) {
          payload.brainAutoApply = false;
        } else {
          payload.brainAutoApply = null;
        }
      }
      if (!isEdit) {
        payload.campaignType = state.values.campaignType;
        if (trimmedForcedRelation.length > 0) {
          payload.encounterConfig = { forcedRelation: trimmedForcedRelation };
        }
        if (state.values.worldDefault !== CampaignModal.#Empty) {
          payload.worldDefault = state.values.worldDefault;
        }
        if (Object.keys(state.values.worldDefaultVariants).length > CampaignModal.#ZeroLength) {
          payload.worldDefaultVariants = state.values.worldDefaultVariants;
        }
      } else {
        if (state.values.worldDefault !== state.storedWorldDefault) {
          payload.worldDefault = state.values.worldDefault === CampaignModal.#Empty ? null : state.values.worldDefault;
        }
        payload.playerCharacterId = state.values.playerCharacterId.length > 0 ? state.values.playerCharacterId : null;
        if (trimmedForcedRelation !== state.originalForcedRelation) {
          const existingConfig = state.campaign.encounterConfig;
          payload.encounterConfig = existingConfig !== null && typeof existingConfig === 'object'
            ? { ...existingConfig, forcedRelation: trimmedForcedRelation }
            : { forcedRelation: trimmedForcedRelation };
        }
      }

      if (state.protocolPhase === CampaignModal.#ProtocolPhase.Loaded) {
        if (!isEdit) {
          payload.ruleSwitches = Object.fromEntries(
            state.groups.flatMap((group) => group.entries.map((entry) => [entry.rule.ruleId, entry.enabled])),
          );
        } else {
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
          if (changedRules.length > 0) {
            payload.rules = changedRules;
          }
          const changedStyles = state.styleEntries
            .filter((styleEntry) => styleEntry.text !== styleEntry.loaded)
            .map((styleEntry) => [styleEntry.option.value, styleEntry.text]);
          if (changedStyles.length > 0) {
            payload.sceneStyles = Object.fromEntries(changedStyles);
          }
        }
      }

      state.busy = true;
      state.errorMessage = '';
      this.#renderKeepingFocus();
      try {
        await this.#onSave(payload, state.campaign);
        this.close();
      } catch (saveError) {
        if (this.#state === state) {
          state.busy = false;
          state.errorMessage = ErrorText.of(saveError);
          this.#renderKeepingFocus();
        }
      }
    });

    card.append(header, body, footer);
    backdrop.append(card);
    this.#backdropElement = ModalLayer.mount(this.#modalRoot, this.#backdropElement, backdrop);

    if (initialFocus && !isBusy && typeof titleInput.focus === CampaignModal.#ValueType.Function) {
      titleInput.focus();
    }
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
    if (options === null || typeof options !== CampaignModal.#ValueType.Object || Array.isArray(options)) {
      throw new TypeError(invalidObjectMessage);
    }
    const prototype = Object.getPrototypeOf(options);
    if (prototype !== Object.prototype && prototype !== null) {
      throw new TypeError(invalidObjectMessage);
    }
    for (const key of Reflect.ownKeys(options)) {
      if (typeof key === CampaignModal.#ValueType.Symbol || !allowedKeys.has(key)) {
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
      if (pool === null || typeof pool !== CampaignModal.#ValueType.Object) {
        continue;
      }
      const label = typeof pool.label === CampaignModal.#ValueType.String
        ? pool.label
        : CampaignModal.#Empty;
      const setting = CampaignModal.#PoolSettingSet.has(pool.setting)
        ? pool.setting
        : CampaignModal.#PoolSetting.Outdoors;
      const linesText = Array.isArray(pool.lines)
        ? pool.lines
          .filter((line) => typeof line === CampaignModal.#ValueType.String)
          .join(CampaignModal.#Newline)
        : CampaignModal.#Empty;
      mapped.push({ label, setting, linesText });
    }
    return mapped;
  }

  /**
   * @param {unknown} sets
   * @param {string} setKey
   * @returns {ReadonlyArray<object>}
   */
  static #findWorldDefaultPools(sets, setKey) {
    if (
      !Array.isArray(sets) ||
      typeof setKey !== CampaignModal.#ValueType.String ||
      setKey === CampaignModal.#Empty
    ) {
      return [];
    }
    const matched = sets.find(
      (candidate) => candidate !== null && typeof candidate === CampaignModal.#ValueType.Object && candidate.key === setKey,
    );
    if (matched === undefined || !Array.isArray(matched.pools)) {
      return [];
    }
    return matched.pools;
  }

  /**
   * @param {string} label
   * @param {{campaign: object | null}} state
   * @param {boolean} isBusy
   * @param {(campaign: object) => void} onRequest
   * @returns {HTMLElement}
   */
  #dangerButton(label, state, isBusy, onRequest) {
    const button = this.#documentRef.createElement(CampaignModal.#Tag.Button);
    button.type = CampaignModal.#ButtonType.Button;
    button.className = CampaignModal.#Css.ButtonDanger;
    button.textContent = label;
    button.disabled = isBusy;
    button.addEventListener(CampaignModal.#Event.Click, () => {
      if (!this.#isBusy(state) && state.campaign !== null) {
        const targetCampaign = state.campaign;
        this.close();
        onRequest(targetCampaign);
      }
    });
    return button;
  }

  /**
   * @param {{id: string, label: string, loading: boolean, disabled: boolean, onClick: () => void}} options
   * @returns {HTMLElement}
   */
  #createResetButton({ id, label, loading, disabled, onClick }) {
    const button = this.#documentRef.createElement(CampaignModal.#Tag.Button);
    button.id = id;
    button.type = CampaignModal.#ButtonType.Button;
    button.className = loading
      ? CampaignModal.#Css.ButtonSecondaryCompactLoading
      : CampaignModal.#Css.ButtonSecondaryCompact;
    button.textContent = loading ? CampaignModal.#Text.LoadingDefaults : label;
    button.disabled = disabled;
    button.addEventListener(CampaignModal.#Event.Click, () => {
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
    if (this.#isBusy(state) || typeof state.loadDefaultProtocol !== CampaignModal.#ValueType.Function) {
      return;
    }
    state[flagKey] = true;
    state[errorKey] = CampaignModal.#Empty;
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
    resetErrorText = CampaignModal.#Empty,
    onDismissResetError = null,
    appendLoaded,
  }) {
    const section = this.#documentRef.createElement(CampaignModal.#Tag.Div);
    section.className = CampaignModal.#Css.ProtocolSection;

    const sectionHeader = this.#documentRef.createElement(CampaignModal.#Tag.Div);
    sectionHeader.className = CampaignModal.#Css.ProtocolSectionHeader;

    const heading = this.#documentRef.createElement(CampaignModal.#Tag.HeadingThree);
    heading.className = CampaignModal.#Css.SectionTitle;
    heading.textContent = headingText;
    sectionHeader.append(heading);
    if (headerAction !== null) {
      sectionHeader.append(headerAction);
    }
    section.append(sectionHeader);

    if (state.protocolPhase === CampaignModal.#ProtocolPhase.Loaded) {
      if (resetErrorText.length > CampaignModal.#ZeroLength) {
        section.append(
          AlertBanner.build({
            documentRef: this.#documentRef,
            message: resetErrorText,
            className: CampaignModal.#Css.AlertDanger,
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
    if (phase !== CampaignModal.#ProtocolPhase.Failed) {
      return this.#createHintLine(loadingText);
    }
    const statusLine = this.#documentRef.createElement(CampaignModal.#Tag.Div);
    statusLine.className = CampaignModal.#Css.AlertDanger;
    statusLine.textContent = `${failedText}${errorText}`;
    return statusLine;
  }

  /**
   * @param {string} text
   * @returns {HTMLElement}
   */
  #createHintLine(text) {
    const hintLine = this.#documentRef.createElement(CampaignModal.#Tag.Div);
    hintLine.className = CampaignModal.#Css.FieldHint;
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
    const group = this.#documentRef.createElement('div');
    group.className = CampaignModal.#Css.FieldGroup;

    const label = this.#documentRef.createElement('label');
    label.className = CampaignModal.#Css.FieldLabel;
    if (typeof controlElement.id === 'string' && controlElement.id.length > 0) {
      label.setAttribute('for', controlElement.id);
    }
    label.textContent = labelText;

    if (required) {
      const marker = this.#documentRef.createElement('span');
      marker.className = CampaignModal.#Css.RequiredMarker;
      marker.setAttribute('aria-hidden', 'true');
      marker.textContent = '*';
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
    const input = this.#documentRef.createElement(CampaignModal.#NumberInput.Tag);
    input.id = id;
    input.type = CampaignModal.#NumberInput.Type;
    input.min = CampaignModal.#NumberInput.Min;
    input.step = CampaignModal.#NumberInput.Step;
    input.className = CampaignModal.#Css.FieldControl;
    input.value = value;
    input.disabled = disabled;
    input.addEventListener(CampaignModal.#NumberInput.Event, () => {
      onInput(input.value);
    });
    return input;
  }

  /**
   * @param {{id: string, options: ReadonlyArray<{value: string, label: string}>, value: string, disabled: boolean, onChange: (value: string) => void}} config
   * @returns {HTMLSelectElement}
   */
  #createSelect({ id, options, value, disabled, onChange }) {
    const select = this.#documentRef.createElement(CampaignModal.#Tag.Select);
    select.id = id;
    select.className = CampaignModal.#Css.FieldControl;
    select.disabled = disabled;
    for (const optionDef of options) {
      const optionEl = this.#documentRef.createElement(CampaignModal.#Tag.Option);
      optionEl.value = optionDef.value;
      optionEl.textContent = optionDef.label;
      select.append(optionEl);
    }
    select.value = value;
    select.addEventListener(CampaignModal.#Event.Change, () => {
      onChange(select.value);
    });
    return select;
  }
}
