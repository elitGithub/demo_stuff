import { AlertBanner } from './AlertBanner.mjs';
import { CollapsibleSection } from './CollapsibleSection.mjs';
import { ConfirmModal } from './ConfirmModal.mjs';
import { ErrorText } from './ErrorText.mjs';
import { FocusKeeper } from './FocusKeeper.mjs';
import { GlossaryTab } from './GlossaryTab.mjs';
import { TimeOfDayOptions } from './TimeOfDayOptions.mjs';

export class CampaignBuilderModal {
  static #DraftStorageKey = 'worlds_campaign_builder_draft_v1';
  static #ScrollSelector = '.builder-layout';
  static #Empty = '';
  static #CommaSeparator = ',';
  static #CommaSpace = ', ';
  static #Hyphen = '-';
  static #RequiredStar = '*';
  static #DefaultPlayerSlug = 'player-character';
  static #DecimalRadix = 10;
  static #StatusKind = 'status';
  static #NpcNameFieldKey = 'name';
  static #ButtonVariant = Object.freeze({
    Primary: 'primary',
    Secondary: 'secondary',
    Ghost: 'ghost',
    Danger: 'danger',
  });

  static #CampaignType = Object.freeze({
    Solo: 'solo',
    Ensemble: 'ensemble',
  });

  static #CampaignTypeOptions = Object.freeze([
    Object.freeze({ value: 'solo', label: 'Solo (Narrator-led)' }),
    Object.freeze({ value: 'ensemble', label: 'Ensemble' }),
  ]);

  static #ReplyLength = Object.freeze({
    Compact: 'compact',
    Standard: 'standard',
    Detailed: 'detailed',
    Novelistic: 'novelistic',
  });

  static #ReplyLengthOptions = Object.freeze([
    Object.freeze({ value: CampaignBuilderModal.#ReplyLength.Compact, label: 'Compact' }),
    Object.freeze({ value: CampaignBuilderModal.#ReplyLength.Standard, label: 'Standard' }),
    Object.freeze({ value: CampaignBuilderModal.#ReplyLength.Detailed, label: 'Detailed' }),
    Object.freeze({ value: CampaignBuilderModal.#ReplyLength.Novelistic, label: 'Novelistic' }),
  ]);

  static #ReplyLengthSet = Object.freeze(
    new Set(CampaignBuilderModal.#ReplyLengthOptions.map((optionDef) => optionDef.value)),
  );

  static #ProsePov = Object.freeze({
    ThirdPerson: 'third_person',
    SecondPerson: 'second_person',
  });

  static #ProsePovOptions = Object.freeze([
    Object.freeze({ value: CampaignBuilderModal.#ProsePov.ThirdPerson, label: 'Third person' }),
    Object.freeze({ value: CampaignBuilderModal.#ProsePov.SecondPerson, label: 'Second person' }),
  ]);

  static #ProsePovSet = Object.freeze(
    new Set(CampaignBuilderModal.#ProsePovOptions.map((optionDef) => optionDef.value)),
  );

  static #ProseTense = Object.freeze({
    Past: 'past',
    Present: 'present',
  });

  static #ProseTenseOptions = Object.freeze([
    Object.freeze({ value: CampaignBuilderModal.#ProseTense.Past, label: 'Past' }),
    Object.freeze({ value: CampaignBuilderModal.#ProseTense.Present, label: 'Present' }),
  ]);

  static #ProseTenseSet = Object.freeze(
    new Set(CampaignBuilderModal.#ProseTenseOptions.map((optionDef) => optionDef.value)),
  );

  static #ContentCeiling = Object.freeze({
    FadeToBlack: 'fade_to_black',
    Sensual: 'sensual',
    Explicit: 'explicit',
  });

  static #ContentCeilingOptions = Object.freeze([
    Object.freeze({ value: CampaignBuilderModal.#ContentCeiling.FadeToBlack, label: 'Fade to black' }),
    Object.freeze({ value: CampaignBuilderModal.#ContentCeiling.Sensual, label: 'Sensual (non-graphic)' }),
    Object.freeze({ value: CampaignBuilderModal.#ContentCeiling.Explicit, label: 'Explicit (player-led)' }),
  ]);

  static #ContentCeilingSet = Object.freeze(
    new Set(CampaignBuilderModal.#ContentCeilingOptions.map((optionDef) => optionDef.value)),
  );

  static #RefusalPolicy = Object.freeze({
    NonExplicitThenFallback: 'non_explicit_then_fallback',
    FallbackThenNonExplicit: 'fallback_then_non_explicit',
    NonExplicitOnly: 'non_explicit_only',
    FallbackOnly: 'fallback_only',
  });

  static #RefusalPolicyOptions = Object.freeze([
    Object.freeze({
      value: CampaignBuilderModal.#RefusalPolicy.NonExplicitThenFallback,
      label: 'Non-explicit retry, then fallback',
    }),
    Object.freeze({
      value: CampaignBuilderModal.#RefusalPolicy.FallbackThenNonExplicit,
      label: 'Fallback model, then non-explicit',
    }),
    Object.freeze({
      value: CampaignBuilderModal.#RefusalPolicy.NonExplicitOnly,
      label: 'Non-explicit retry only',
    }),
    Object.freeze({
      value: CampaignBuilderModal.#RefusalPolicy.FallbackOnly,
      label: 'Fallback model only',
    }),
  ]);

  static #RefusalPolicySet = Object.freeze(
    new Set(CampaignBuilderModal.#RefusalPolicyOptions.map((optionDef) => optionDef.value)),
  );

  static #Step = Object.freeze({
    Scenario: 1,
    Player: 2,
    Cast: 3,
    World: 4,
    Opening: 5,
  });

  static #Steps = Object.freeze([
    Object.freeze({ step: 1, label: '1. Scenario' }),
    Object.freeze({ step: 2, label: '2. Player' }),
    Object.freeze({ step: 3, label: '3. Main Cast' }),
    Object.freeze({ step: 4, label: '4. World & Encounters' }),
    Object.freeze({ step: 5, label: '5. Opening Scene' }),
  ]);

  static #OpeningMode = Object.freeze({
    Automatic: 'automatic',
    Player: 'player',
    Assisted: 'assisted',
  });

  static #OpeningModeOptions = Object.freeze([
    Object.freeze({ value: 'automatic', label: 'Automatic' }),
    Object.freeze({ value: 'player', label: 'Player written' }),
    Object.freeze({ value: 'assisted', label: 'Player written with AI help' }),
  ]);

  static #TurnRole = Object.freeze({
    Assistant: 'assistant',
    User: 'user',
  });

  static #TurnRoleOptions = Object.freeze([
    Object.freeze({ value: 'assistant', label: 'Narrator' }),
    Object.freeze({ value: 'user', label: 'Player' }),
  ]);

  static #Tier = Object.freeze({
    Main: 'main',
    Recurring: 'recurring',
  });

  static #TierOptions = Object.freeze([
    Object.freeze({ value: 'main', label: 'Main' }),
    Object.freeze({ value: 'recurring', label: 'Recurring' }),
  ]);

  static #SceneType = Object.freeze({
    Public: 'public',
    Private: 'private',
  });

  static #SceneTypeOptions = Object.freeze([
    Object.freeze({ value: 'public', label: 'Public' }),
    Object.freeze({ value: 'private', label: 'Private' }),
  ]);

  static #TimeLabelOptions = Object.freeze(
    TimeOfDayOptions.Labels.map((timeLabel) => Object.freeze({ value: timeLabel, label: timeLabel })),
  );

  static #ForcedRelationPresets = Object.freeze([
    'Hostile',
    'Friendly',
    'Friendly + attracted to the player',
    'Wary / guarded',
  ]);

  static #WeightedGroups = Object.freeze([
    Object.freeze({ key: 'species', label: 'Species', addLabel: 'Add species' }),
    Object.freeze({ key: 'genders', label: 'Genders', addLabel: 'Add gender' }),
    Object.freeze({ key: 'ageBrackets', label: 'Age brackets', addLabel: 'Add age bracket' }),
    Object.freeze({ key: 'stances', label: 'Stances', addLabel: 'Add stance' }),
  ]);

  static #BusyLevels = Object.freeze([
    Object.freeze({ key: 'empty', label: 'Empty' }),
    Object.freeze({ key: 'sparse', label: 'Sparse' }),
    Object.freeze({ key: 'busy', label: 'Busy' }),
    Object.freeze({ key: 'packed', label: 'Packed' }),
  ]);

  static #SettingKey = Object.freeze({
    Indoors: 'indoors',
    Outdoors: 'outdoors',
  });

  static #DaylightKey = Object.freeze({
    Day: 'day',
    Night: 'night',
  });

  static #TableCells = Object.freeze([
    Object.freeze({ settingKey: CampaignBuilderModal.#SettingKey.Indoors, daylightKey: CampaignBuilderModal.#DaylightKey.Day, label: 'Indoors day' }),
    Object.freeze({ settingKey: CampaignBuilderModal.#SettingKey.Indoors, daylightKey: CampaignBuilderModal.#DaylightKey.Night, label: 'Indoors night' }),
    Object.freeze({ settingKey: CampaignBuilderModal.#SettingKey.Outdoors, daylightKey: CampaignBuilderModal.#DaylightKey.Day, label: 'Outdoors day' }),
    Object.freeze({ settingKey: CampaignBuilderModal.#SettingKey.Outdoors, daylightKey: CampaignBuilderModal.#DaylightKey.Night, label: 'Outdoors night' }),
  ]);

  static #DefaultEncounterTable = Object.freeze({
    empty: Object.freeze({
      indoors: Object.freeze({ day: 30, night: 40 }),
      outdoors: Object.freeze({ day: 20, night: 30 }),
    }),
    sparse: Object.freeze({
      indoors: Object.freeze({ day: 15, night: 20 }),
      outdoors: Object.freeze({ day: 12, night: 15 }),
    }),
    busy: Object.freeze({
      indoors: Object.freeze({ day: 8, night: 12 }),
      outdoors: Object.freeze({ day: 6, night: 10 }),
    }),
    packed: Object.freeze({
      indoors: Object.freeze({ day: 5, night: 6 }),
      outdoors: Object.freeze({ day: 4, night: 5 }),
    }),
  });

  static #LorebookKinds = Object.freeze([
    Object.freeze({ value: 'status', label: 'Status' }),
    Object.freeze({ value: 'relationship', label: 'Relationship' }),
    Object.freeze({ value: 'want', label: 'Want' }),
    Object.freeze({ value: 'belief', label: 'Belief' }),
    Object.freeze({ value: 'like', label: 'Like' }),
    Object.freeze({ value: 'dislike', label: 'Dislike' }),
    Object.freeze({ value: 'sexual_preference', label: 'Sexual preference' }),
    Object.freeze({ value: 'trait', label: 'Trait' }),
    Object.freeze({ value: 'habit', label: 'Habit' }),
    Object.freeze({ value: 'ability', label: 'Ability' }),
    Object.freeze({ value: 'other', label: 'Other' }),
  ]);

  static #CardFieldDefs = Object.freeze([
    Object.freeze({ name: 'age', label: 'Age', single: true, inPlayer: true }),
    Object.freeze({ name: 'hair', label: 'Hair', single: true, inPlayer: true }),
    Object.freeze({ name: 'eyes', label: 'Eyes', single: true, inPlayer: true }),
    Object.freeze({ name: 'height', label: 'Height', single: true, inPlayer: true }),
    Object.freeze({ name: 'body', label: 'Body', single: false, inPlayer: true }),
    Object.freeze({ name: 'face', label: 'Face', single: false, inPlayer: true }),
    Object.freeze({ name: 'features', label: 'Distinguishing features', single: false, inPlayer: true }),
    Object.freeze({ name: 'personalitySummary', label: 'Personality summary', single: false, inPlayer: true }),
    Object.freeze({ name: 'traits', label: 'Traits', single: false, inPlayer: true }),
    Object.freeze({ name: 'habits', label: 'Habits', single: false, inPlayer: false }),
    Object.freeze({ name: 'behavior', label: 'Behavior', single: false, inPlayer: false }),
    Object.freeze({ name: 'likes', label: 'Likes', single: false, inPlayer: false }),
    Object.freeze({ name: 'dislikes', label: 'Dislikes', single: false, inPlayer: false }),
    Object.freeze({ name: 'sexualityOrientation', label: 'Orientation', single: false, inPlayer: false }),
    Object.freeze({ name: 'sexualityKinks', label: 'Kinks', single: false, inPlayer: false }),
    Object.freeze({ name: 'sexualityLikes', label: 'Sexual likes', single: false, inPlayer: false }),
    Object.freeze({ name: 'sexualityDislikes', label: 'Sexual dislikes', single: false, inPlayer: false }),
    Object.freeze({ name: 'speakingStyle', label: 'Speaking style', single: false, inPlayer: false }),
    Object.freeze({ name: 'speakingQuirks', label: 'Speech quirks', single: false, inPlayer: false }),
    Object.freeze({ name: 'scenario', label: 'Scenario', single: false, inPlayer: true }),
    Object.freeze({ name: 'characterNote', label: 'Character note', single: false, inPlayer: true }),
  ]);

  static #PlayerCardFieldDefs = Object.freeze(
    CampaignBuilderModal.#CardFieldDefs.filter((fieldDef) => fieldDef.inPlayer),
  );

  static #NpcFieldDefs = Object.freeze([
    Object.freeze({ key: 'handle', label: 'Handle', placeholder: 'auto-generated if blank', multiline: false }),
    Object.freeze({ key: 'name', label: 'Name', placeholder: 'NPC name', multiline: false }),
    Object.freeze({ key: 'species', label: 'Species', placeholder: 'Species', multiline: false }),
    Object.freeze({ key: 'gender', label: 'Gender', placeholder: 'Gender', multiline: false }),
    Object.freeze({ key: 'age', label: 'Age', placeholder: 'Age', multiline: false }),
    Object.freeze({ key: 'role', label: 'Role', placeholder: 'Role', multiline: false }),
    Object.freeze({ key: 'demeanor', label: 'Demeanor', placeholder: 'Demeanor', multiline: false }),
    Object.freeze({ key: 'status', label: 'Status', placeholder: 'Current status', multiline: false }),
    Object.freeze({ key: 'appearance', label: 'Appearance', placeholder: 'Physical appearance (locked)', multiline: true }),
  ]);

  static #Defaults = Object.freeze({
    TotalSteps: 5,
    HooksCount: 4,
    MinHooks: 1,
    MaxHooks: 10,
    MaxHooksPerCampaign: 50,
    MaxHookTextLength: GlossaryTab.Limits.MaxHookTextLength,
    GlossaryCount: 5,
    MinGlossary: 1,
    MaxGlossary: 15,
    PublicOdds: 8,
    PrivateOdds: 30,
    EnsembleScribeInterval: 10,
    SoloScribeInterval: 0,
    GroupSizeMin: 1,
    GroupSizeMax: 3,
    MinGroupSize: 1,
    MaxGroupSize: 12,
    MinWeight: 1,
    MaxWeight: 10000,
    MinTableOdds: 0,
    MaxTableOdds: 10000,
    MaxWeightedEntries: 30,
    DefaultWeight: 10,
    MaxLabelLength: 80,
    MaxForcedRelationLength: 200,
    MaxProseSampleLength: 2000,
    MaxRegionNotesLength: 1000,
    MaxGlossaryTermLength: 120,
    MaxGlossaryAliases: 20,
    MaxGlossaryDefinitionLength: GlossaryTab.Limits.MaxDefinitionLength,
    MaxGlossarySecretNotesLength: GlossaryTab.Limits.MaxSecretNotesLength,
    MaxSlugLength: 48,
    MaxNameLength: 60,
    MaxLorebookTextLength: 500,
    MaxLorebookAboutLength: 60,
    DefaultDay: 1,
    CompactRows: 2,
    TextareaRows: 3,
    OpeningRows: 5,
    One: 1,
    Zero: 0,
  });

  static #Patterns = Object.freeze({
    Digits: /^\d+$/,
    Slug: /^[a-z0-9][a-z0-9_-]{0,47}$/,
    ForbiddenText: /[\p{Cc}<>]/u,
    SingleLineForbidden: /[\p{Cc}\p{Zl}\p{Zp}<>]/u,
    ProseSampleForbidden: /[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/,
    NameChar: /[\p{L}\p{N}]/u,
    LineBreak: /\r?\n/,
    SpeakerMarkerLine: /^[ \t]*@([^:\r\n]*):(.*)$/,
    SlugStrip: /[^a-z0-9_-]+/g,
    SlugEdge: /^[_-]+|[_-]+$/g,
  });

  static #Key = Object.freeze({
    Escape: 'Escape',
  });

  static #Event = Object.freeze({
    Click: 'click',
    Input: 'input',
    Change: 'change',
    Toggle: 'toggle',
    Keydown: 'keydown',
  });

  static #Tag = Object.freeze({
    Div: 'div',
    Span: 'span',
    HeadingTwo: 'h2',
    HeadingThree: 'h3',
    Paragraph: 'p',
    Label: 'label',
    Input: 'input',
    Textarea: 'textarea',
    Select: 'select',
    Option: 'option',
    Button: 'button',
    Datalist: 'datalist',
    Details: 'details',
    Summary: 'summary',
    Aside: 'aside',
  });

  static #Attr = Object.freeze({
    Role: 'role',
    Dialog: 'dialog',
    AriaModal: 'aria-modal',
    AriaLabelledBy: 'aria-labelledby',
    AriaRequired: 'aria-required',
    AriaLabel: 'aria-label',
    AriaHidden: 'aria-hidden',
    For: 'for',
    List: 'list',
    True: 'true',
  });

  static #InputType = Object.freeze({
    Text: 'text',
    Number: 'number',
    Checkbox: 'checkbox',
    Button: 'button',
  });

  static #RequiredCallbacks = Object.freeze([
    'generateScenario',
    'generatePlayer',
    'generateCharacter',
    'regenerateCharacterField',
    'generateEncounterConfig',
    'generateGlossary',
    'generateOpening',
    'createCampaignFromWizard',
  ]);

  static #Action = Object.freeze({
    Scenario: 'scenario',
    Player: 'player',
    Character: 'character',
    FieldPrefix: 'field:',
    SpeechExample: 'field:speechExample',
    Encounter: 'encounter',
    Glossary: 'glossary',
    GlossaryEntryPrefix: 'glossary:',
    Opening: 'opening',
    Assisted: 'assisted',
    Create: 'create',
  });

  static #RelationshipKind = 'relationship';
  static #SpeechExampleField = 'speechExample';
  static #NarratorReservedName = 'narrator';

  static #Ids = Object.freeze({
    Title: 'builder-modal-title',
    StepIndicator: 'builder-step-indicator',
    CampaignTypeSelect: 'builder-campaign-type',
    ModelOverrideInput: 'builder-model-override',
    ModelOverrideDatalist: 'builder-model-options',
    ResetDraftBtn: 'builder-reset-btn',
    CloseBtn: 'builder-close-btn',
    ConfirmHost: 'builder-confirm-host',
    ResumeBanner: 'builder-resume-banner',
    ResumeDraftBtn: 'builder-resume-draft-btn',
    StartNewBtn: 'builder-start-new-btn',
    SummaryDetails: 'builder-summary-details',
    StepPillPrefix: 'builder-step-pill-',
    ErrorAlert: 'builder-error-alert',
    Step1TypeSelect: 'builder-step1-campaign-type',
    PlotIdeaInput: 'builder-plot-idea',
    HooksCountInput: 'builder-hooks-count',
    GenerateScenarioBtn: 'builder-generate-scenario-btn',
    ScenarioTitleInput: 'builder-scenario-title',
    ScenarioPremiseInput: 'builder-scenario-premise',
    ScenarioSecretPremiseInput: 'builder-scenario-secret-premise',
    ScenarioStyleInput: 'builder-scenario-style',
    ScenarioReplyLengthSelect: 'builder-scenario-reply-length',
    ScenarioProsePovSelect: 'builder-scenario-prose-pov',
    ScenarioProseTenseSelect: 'builder-scenario-prose-tense',
    ScenarioContentCeilingSelect: 'builder-scenario-content-ceiling',
    ScenarioRefusalPolicySelect: 'builder-scenario-refusal-policy',
    ScenarioProseSampleInput: 'builder-scenario-prose-sample',
    HookInputPrefix: 'builder-hook-input-',
    HookRemovePrefix: 'builder-hook-remove-',
    AddHookBtn: 'builder-add-hook-btn',
    Step1NextBtn: 'builder-step1-next-btn',
    PlayerNameHintInput: 'builder-player-name-hint',
    PlayerConceptInput: 'builder-player-concept',
    GeneratePlayerBtn: 'builder-generate-player-btn',
    PlayerNameInput: 'builder-player-name',
    PlayerSlugInput: 'builder-player-slug',
    PlayerAliasesInput: 'builder-player-aliases',
    PlayerCardPrefix: 'builder-player-card-',
    Step2BackBtn: 'builder-step2-back-btn',
    Step2SkipBtn: 'builder-step2-skip-btn',
    Step2NextBtn: 'builder-step2-next-btn',
    CastSkipBtn: 'builder-cast-skip-btn',
    CastExpandBtn: 'builder-cast-expand-btn',
    CastCollapseBtn: 'builder-cast-collapse-btn',
    CastList: 'builder-cast-list',
    CastCardPrefix: 'builder-cast-card-',
    CastEditPrefix: 'builder-cast-edit-',
    CastRemovePrefix: 'builder-cast-remove-',
    CastConceptInput: 'builder-cast-concept',
    CastTierGenerateSelect: 'builder-cast-generate-tier',
    GenerateCastBtn: 'builder-generate-cast-btn',
    CastNameInput: 'builder-cast-name',
    CastSlugInput: 'builder-cast-slug',
    CastAliasesInput: 'builder-cast-aliases',
    CastTierSelect: 'builder-cast-tier',
    CastPresentCheckbox: 'builder-cast-present',
    CastCardFieldPrefix: 'builder-cast-card-field-',
    CastRegenPrefix: 'builder-cast-regen-',
    CastExampleInputPrefix: 'builder-cast-example-',
    CastExampleRemovePrefix: 'builder-cast-example-remove-',
    CastExampleAddBtn: 'builder-cast-example-add',
    CastRegenExampleBtn: 'builder-cast-regen-speechExample',
    CastLoreKindSelect: 'builder-cast-lore-kind',
    CastLoreAboutInput: 'builder-cast-lore-about',
    CastLoreTextInput: 'builder-cast-lore-text',
    CastLoreAddBtn: 'builder-cast-lore-add',
    CastLoreList: 'builder-cast-lore-list',
    CastLoreRemovePrefix: 'builder-cast-lore-remove-',
    CastAcceptBtn: 'builder-cast-accept-btn',
    CastClearBtn: 'builder-cast-clear-btn',
    Step3BackBtn: 'builder-step3-back-btn',
    Step3NextBtn: 'builder-step3-next-btn',
    EncounterRegionPromptInput: 'builder-encounter-region-prompt',
    GenerateEncounterBtn: 'builder-generate-encounter-btn',
    ForcedRelationInput: 'builder-forced-relation',
    ForcedPresetPrefix: 'builder-forced-preset-',
    ForcedClearBtn: 'builder-forced-clear',
    GroupMinInput: 'builder-group-min',
    GroupMaxInput: 'builder-group-max',
    TableSection: 'builder-table-section',
    TableSectionKey: 'builder-encounter-table',
    TableCellPrefix: 'builder-table-',
    TableResetBtn: 'builder-table-reset',
    RegionNotesInput: 'builder-region-notes',
    WeightedAddPrefix: 'builder-weighted-add-',
    WeightedLabelPrefix: 'builder-weighted-label-',
    WeightedWeightPrefix: 'builder-weighted-weight-',
    WeightedRemovePrefix: 'builder-weighted-remove-',
    GlossaryGuidanceInput: 'builder-glossary-guidance',
    GlossaryCountInput: 'builder-glossary-count',
    GenerateGlossaryBtn: 'builder-generate-glossary-btn',
    GlossaryAddTermInput: 'builder-glossary-add-term',
    GlossaryAddCategorySelect: 'builder-glossary-add-category',
    GlossaryAddAliasesInput: 'builder-glossary-add-aliases',
    GlossaryAddDefinitionInput: 'builder-glossary-add-definition',
    GlossaryAddSecretInput: 'builder-glossary-add-secret',
    GlossaryAddAlwaysCheckbox: 'builder-glossary-add-always',
    GlossaryAddBtn: 'builder-glossary-add-btn',
    GlossaryList: 'builder-glossary-list',
    GlossaryCardPrefix: 'builder-glossary-card-',
    GlossaryTermPrefix: 'builder-glossary-term-',
    GlossaryCategoryPrefix: 'builder-glossary-category-',
    GlossaryAliasesPrefix: 'builder-glossary-aliases-',
    GlossaryDefinitionPrefix: 'builder-glossary-definition-',
    GlossarySecretPrefix: 'builder-glossary-secret-',
    GlossaryAlwaysPrefix: 'builder-glossary-always-',
    GlossaryItemGuidancePrefix: 'builder-glossary-item-guidance-',
    GlossaryRegenPrefix: 'builder-glossary-regen-',
    GlossaryRemovePrefix: 'builder-glossary-remove-',
    Step4BackBtn: 'builder-step4-back-btn',
    Step4NextBtn: 'builder-step4-next-btn',
    OpeningLocationInput: 'builder-opening-location',
    OpeningDayInput: 'builder-opening-day',
    OpeningTimeLabelInput: 'builder-opening-time-label',
    OpeningSceneTypeSelect: 'builder-opening-scene-type',
    OpeningModePrefix: 'builder-opening-mode-',
    GenerateOpeningBtn: 'builder-generate-opening-btn',
    OpeningMessageTextarea: 'builder-opening-message',
    AssistedPromptInput: 'builder-assisted-prompt',
    AssistedDraftInput: 'builder-assisted-draft',
    AssistedGenerateBtn: 'builder-assisted-generate-btn',
    AddNarratorTurnBtn: 'builder-add-narrator-turn-btn',
    AddPlayerTurnBtn: 'builder-add-player-turn-btn',
    TurnCardPrefix: 'builder-turn-card-',
    TurnRolePrefix: 'builder-turn-role-',
    TurnUpPrefix: 'builder-turn-up-',
    TurnDownPrefix: 'builder-turn-down-',
    TurnRemovePrefix: 'builder-turn-remove-',
    TurnTextPrefix: 'builder-turn-text-',
    OpeningNpcsSection: 'builder-opening-npcs-section',
    AddOpeningNpcBtn: 'builder-add-opening-npc-btn',
    OpeningNpcCardPrefix: 'builder-opening-npc-',
    OpeningNpcFieldPrefix: 'builder-opening-npc-field-',
    OpeningNpcRemovePrefix: 'builder-opening-npc-remove-',
    Step5BackBtn: 'builder-step5-back-btn',
    CancelBtn: 'builder-cancel-btn',
    CreateCampaignBtn: 'builder-create-btn',
  });

  static #Css = Object.freeze({
    Backdrop: 'modal-backdrop',
    Card: 'modal-card builder-card',
    Header: 'modal-header',
    HeaderControls: 'builder-header-controls',
    Title: 'modal-title',
    Steps: 'builder-steps',
    StepPill: 'builder-step-pill',
    StepPillActive: 'builder-step-pill is-active',
    ResumeBanner: 'builder-resume-banner',
    Layout: 'builder-layout',
    Workspace: 'builder-workspace',
    SummaryPanel: 'builder-summary-panel builder-summary-mobile',
    SummaryList: 'builder-summary-list',
    SummaryItem: 'builder-summary-item',
    Section: 'inspector-section',
    SectionHeader: 'section-header',
    SectionTitle: 'section-title',
    FieldGroup: 'field-group',
    FieldLabel: 'field-label',
    FieldControl: 'field-control',
    RequiredMarker: 'required-marker',
    CheckboxRow: 'checkbox-row',
    GridTwo: 'form-grid-two',
    HeaderActions: 'header-actions',
    ActionsEnd: 'action-row-end',
    ActionsSplit: 'action-row-split',
    Footer: 'modal-footer',
    FooterActions: 'modal-footer-actions',
    AlertInfo: 'inline-alert',
    AlertDanger: 'inline-alert is-danger',
    Hint: 'field-hint',
    Meta: 'item-meta',
    ItemTitle: 'item-title',
    Copy: 'item-copy',
    CardList: 'card-list',
    CastCard: 'builder-cast-card',
    TurnCard: 'builder-turn-card',
    FieldRow: 'builder-field-row',
    HookRow: 'builder-hook-row',
    ModeBar: 'builder-mode-bar',
    PresetRow: 'preset-chip-row',
    PresetChip: 'preset-chip',
    PresetChipActive: 'preset-chip is-active',
    WeightedGroup: 'weighted-group',
    WeightedRow: 'weighted-row',
    WeightInput: 'field-control weighted-weight-input',
    CardSection: 'card-section',
    CardSectionTitle: 'card-section-title',
    CardSectionBody: 'card-section-body',
    ConfirmHost: 'builder-confirm-host',
    ButtonPrimary: 'btn btn-primary',
    ButtonPrimaryLoading: 'btn btn-primary is-loading',
    ButtonSecondary: 'btn btn-secondary',
    ButtonSecondaryLoading: 'btn btn-secondary is-loading',
    ButtonSecondaryCompact: 'btn btn-secondary btn-compact',
    ButtonSecondaryCompactLoading: 'btn btn-secondary btn-compact is-loading',
    ButtonGhostCompact: 'btn btn-ghost btn-compact',
    ButtonDangerCompact: 'btn is-danger btn-compact',
    PillBtn: 'pill-btn',
    PillBtnActive: 'pill-btn is-active',
    TagPill: 'tag-pill',
  });

  static #Text = Object.freeze({
    ModalTitle: 'Campaign Builder',
    CampaignTypeLabel: 'Campaign type',
    ModelOverrideLabel: 'Model override',
    ModelOverridePlaceholder: 'Director slot (default)',
    ResetDraft: 'Reset draft',
    Close: 'Close',
    Cancel: 'Cancel',
    Back: 'Back',
    Skip: 'Skip',
    Continue: 'Continue',
    SkipAndContinue: 'Skip & Continue',
    AcceptAndNext: 'Accept & Next',
    CreateCampaign: 'Create Campaign',
    CreatingCampaign: 'Creating...',
    ResumePrompt: 'Saved Campaign Builder draft found.',
    ResumeDraft: 'Resume Draft',
    StartNew: 'Start New',
    ResetConfirmTitle: 'Reset Campaign Builder draft?',
    ResetConfirmMessage: 'Discard all progress in this Campaign Builder draft and return to Step 1?',
    ResetConfirmLabel: 'Reset Draft',
    ResetBusyLabel: 'Resetting...',
    AcceptedEntriesTitle: 'Accepted Entries',
    ScenarioStepTitle: 'Step 1: Scenario',
    PlotIdeaLabel: 'Plot Idea',
    PlotIdeaPlaceholder: 'Describe your core premise, genre, conflict, and tone...',
    HooksCountLabel: 'Hooks count',
    Generate: 'Generate',
    Regenerate: 'Regenerate',
    Generating: 'Generating...',
    TitleLabel: 'Title',
    TitlePlaceholder: 'Campaign title',
    PremiseLabel: 'Premise',
    PremisePlaceholder: 'Setting, core stakes, and starting situation',
    SecretPremiseLabel: 'Secret premise (hidden from cast)',
    SecretPremisePlaceholder: 'Private player setup, hidden backstory, or GM secrets NPCs do not know yet',
    StyleNotesLabel: 'Style notes',
    StyleNotesPlaceholder: 'Tone, prose pacing, and style instructions',
    ReplyLengthLabel: 'Reply length',
    ProsePovLabel: 'POV',
    ProseTenseLabel: 'Tense',
    ContentCeilingLabel: 'Content ceiling',
    RefusalPolicyLabel: 'Refusal policy',
    ProseSampleLabel: 'Prose sample (optional)',
    ProseSamplePlaceholder: 'Optional 1–2 paragraph example of the narrative style and cadence you want the Narrator to match',
    HooksLabel: 'Story hooks',
    HookPlaceholder: 'Story hook',
    AddHook: 'Add hook',
    Remove: 'Remove',
    PlayerStepTitle: 'Step 2: Player Character',
    PlayerNameHintLabel: 'Name hint (optional)',
    PlayerNameHintPlaceholder: 'Optional name idea',
    PlayerConceptLabel: 'Concept (optional)',
    PlayerConceptPlaceholder: 'Role, background, personality, or traits',
    GeneratePlayer: 'Generate Player',
    RegeneratePlayer: 'Regenerate Player',
    NameLabel: 'Name',
    NamePlaceholder: 'Character name',
    SlugLabel: 'Slug',
    SlugPlaceholder: 'lowercase_slug',
    AliasesLabel: 'Aliases (comma-separated)',
    AliasesPlaceholder: 'Optional comma-separated aliases',
    CastStepTitle: 'Step 3: Main Cast',
    SoloCastNotice: 'Solo campaigns are Narrator-led and do not run Character Brains—skip this step (default: 0 cast) or switch to Ensemble if you want a brain-driven cast.',
    AddOptionalCast: 'Add optional cast anyway',
    HideOptionalCast: 'Hide optional cast',
    AcceptedCastTitle: 'Accepted Cast',
    EmptyCast: 'No cast members accepted yet.',
    CastConceptLabel: 'Character concept (optional)',
    CastConceptPlaceholder: 'Archetype, role, relationships, and voice',
    TierLabel: 'Tier',
    GenerateCharacter: 'Generate Character',
    RegenerateCharacter: 'Regenerate Character',
    PresentLabel: 'Starting present in opening scene',
    Regen: 'Regen',
    Regenerating: 'Regenerating...',
    SpeechExamplesLabel: 'Speech examples',
    SpeechExamplePlaceholder: 'Example line of dialogue',
    AddExample: 'Add example',
    LorebookLabel: 'Lorebook entries',
    LorebookKindLabel: 'Kind',
    LorebookAboutLabel: 'About character',
    LorebookAboutPlaceholder: 'Name of related character',
    LorebookTextLabel: 'Entry text',
    LorebookTextPlaceholder: 'Single-line lorebook fact (<= 500 chars)',
    AddLorebookEntry: 'Add entry',
    AcceptCharacter: 'Accept Character',
    UpdateCharacter: 'Update Character',
    ClearDraft: 'New Character Draft',
    Edit: 'Edit',
    WorldStepTitle: 'Step 4: World & Encounters',
    EncounterSectionTitle: 'Encounter Config',
    RegionPromptLabel: 'Region prompt (optional)',
    RegionPromptPlaceholder: 'Describe regional demographics, hostility/warmth, and group sizes',
    GenerateFromScenario: 'Generate from Scenario',
    RegenerateFromScenario: 'Regenerate from Scenario',
    ForcedRelationLabel: 'Forced encounter relation',
    ForcedRelationPlaceholder: 'Optional baseline attitude for new encounters',
    Clear: 'Clear',
    GroupMinLabel: 'Group size min',
    GroupMaxLabel: 'Group size max',
    TableSectionTitle: 'Encounter odds table (16 cells)',
    TableHint: '0 = never (1 in N chance when busy level & setting are set)',
    ResetTableToDefaults: 'Reset table to defaults',
    RegionNotesLabel: 'Region notes',
    RegionNotesPlaceholder: 'Regional encounter notes and customs',
    RowLabelPlaceholder: 'Label',
    RowWeightPlaceholder: 'Weight',
    GlossarySectionTitle: 'World Lore',
    GuidanceLabel: 'Guidance (optional)',
    GuidancePlaceholder: 'Factions, rules, locations, or concepts to generate',
    CountLabel: 'Count',
    GenerateGlossary: 'Generate World Lore',
    AddGlossaryTitle: 'Add Entry',
    TermLabel: 'Term',
    TermPlaceholder: 'Canonical term',
    CategoryLabel: 'Category',
    DefinitionLabel: 'Content',
    DefinitionPlaceholder: 'Canonical meaning, history, or lore rule (multi-paragraph supported)',
    SecretNotesLabel: 'Secret Notes (optional — Director & Narrator only)',
    SecretNotesPlaceholder: 'Optional GM/Narrator-only hidden facts (never shown to characters)',
    AlwaysIncludeLabel: 'Always include',
    AddEntry: 'Add Entry',
    EntryGuidancePlaceholder: 'Optional guidance to regenerate this entry',
    EmptyGlossary: 'No world lore entries yet.',
    OpeningStepTitle: 'Step 5: Opening Scene',
    LocationLabel: 'Location',
    LocationPlaceholder: 'Opening location',
    DayLabel: 'Day',
    TimeLabel: 'Time label',
    VisibilityLabel: 'Visibility',
    OpeningModeLabel: 'Opening mode',
    GenerateOpening: 'Generate Opening',
    RegenerateOpening: 'Regenerate Opening',
    OpeningMessageLabel: 'Opening Narrator Message',
    OpeningMessagePlaceholder: 'Opening narration shown as Turn #1...',
    SpeakerSyntaxHint: 'Speaker lines: prefix with @: for Narrator or @Name: for a character/NPC beat inside any turn.',
    AddNarratorTurn: 'Add Narrator Turn',
    AddPlayerTurn: 'Add Player Turn',
    TurnRoleLabel: 'Speaker role',
    MoveUp: 'Up',
    MoveDown: 'Down',
    TurnTextPlaceholder: 'Write opening turn prose or @: / @Name: lines...',
    ScenePromptLabel: 'Scene prompt',
    ScenePromptPlaceholder: 'Describe what happens in the opening scene...',
    RoughDraftLabel: 'Rough draft (optional)',
    RoughDraftPlaceholder: 'Optional draft text for AI to expand or revise...',
    SuggestWithAi: 'Suggest / Revise with AI',
    OpeningNpcsTitle: 'Opening Encounter NPCs (Solo)',
    AddOpeningNpc: 'Add Opening NPC',
    EmptyOpeningNpcs: 'No opening encounter NPCs added.',
    EmptyTurns: 'No opening turns added yet.',
    PresentTag: 'Present',
    OffstageTag: 'Offstage',
    AlwaysTag: 'Always',
    OnMentionTag: 'On mention',
    NotSet: '(not set)',
    Skipped: 'Skipped',
    SummaryScenario: 'Scenario',
    SummaryPlayer: 'Player',
    SummaryMainCast: 'Main Cast',
    SummaryZeroCast: '0 cast',
    SummaryWorld: 'World & Encounters',
    SummaryGlossaryPrefix: 'World Lore: ',
    SummaryForcedPrefix: ' | Forced: ',
    SummaryNone: 'none',
    SummaryOpening: 'Opening Scene',
    SummaryPipe: ' | ',
    NpcFallbackPrefix: 'NPC #',
    /**
     * @param {number} npcIndex
     * @returns {string}
     */
    formatNpcFallback(npcIndex) {
      return `${CampaignBuilderModal.#Text.NpcFallbackPrefix}${npcIndex + CampaignBuilderModal.#Defaults.One}`;
    },
  });

  static #Errors = Object.freeze({
    Options: 'CampaignBuilderModal options must be a plain object.',
    ModalRoot: 'modalRoot element is required.',
    Callbacks: 'callbacks must include all required generator and wizard functions.',
    PlotIdeaRequired: 'Plot idea is required to generate a scenario.',
    HooksCountInvalid: `Hooks count must be an integer between ${CampaignBuilderModal.#Defaults.MinHooks} and ${CampaignBuilderModal.#Defaults.MaxHooks}.`,
    HookTextTooLong: `Story hooks must be at most ${CampaignBuilderModal.#Defaults.MaxHookTextLength} characters.`,
    HookTextForbidden: 'Story hooks must not contain <, >, or unsupported control characters.',
    TooManyHooks: `At most ${CampaignBuilderModal.#Defaults.MaxHooksPerCampaign} story hooks are allowed.`,
    TitleRequired: 'Title is required.',
    ProseSampleLength: `Prose sample must be at most ${CampaignBuilderModal.#Defaults.MaxProseSampleLength} characters.`,
    ProseSampleChars: 'Prose sample must not contain NUL or control characters.',
    NameRequired: 'Character name is required.',
    NameTooLong: `Character name must be at most ${CampaignBuilderModal.#Defaults.MaxNameLength} characters.`,
    NameReserved: 'Character name "Narrator" is reserved.',
    SlugRequired: 'Character slug is required.',
    SlugInvalid: 'Slug must be lowercase letters, numbers, underscores, or hyphens starting with a letter or digit.',
    SlugReserved: 'Character slug "narrator" is reserved.',
    SlugDuplicate: 'Character slug must be unique across player and cast.',
    LorebookTextRequired: 'Lorebook entry text is required.',
    LorebookTextInvalid: 'Lorebook entry text must be a single line (<= 500 chars) without < or >.',
    LorebookAboutRequired: 'About character is required for relationship lorebook entries.',
    LorebookAboutInvalid: 'About character must be <= 60 chars without <, >, or control characters.',
    LorebookAboutNeedsName: 'About character must contain at least one letter or number.',
    LorebookDuplicateRelationship: 'Only one relationship lorebook entry is allowed per character.',
    LorebookDuplicateStatus: 'Only one status lorebook entry is allowed per character.',
    GlossaryCountInvalid: `Glossary count must be an integer between ${CampaignBuilderModal.#Defaults.MinGlossary} and ${CampaignBuilderModal.#Defaults.MaxGlossary}.`,
    GlossaryTermRequired: 'Glossary term is required.',
    GlossaryTermInvalid: `Glossary term must be <= ${CampaignBuilderModal.#Defaults.MaxGlossaryTermLength} characters without <, >, or control characters.`,
    GlossaryTermDuplicate: 'Glossary term already exists.',
    GlossaryAliasInvalid: 'Glossary aliases must be <= 120 characters without <, >, or control characters.',
    GlossaryTooManyAliases: `At most ${CampaignBuilderModal.#Defaults.MaxGlossaryAliases} aliases are allowed.`,
    GlossaryDefRequired: 'World lore content is required.',
    GlossaryDefInvalid: `World lore content must be <= ${CampaignBuilderModal.#Defaults.MaxGlossaryDefinitionLength} characters without <, >, or unsupported control characters.`,
    GlossarySecretInvalid: `Secret notes must be <= ${CampaignBuilderModal.#Defaults.MaxGlossarySecretNotesLength} characters without <, >, or unsupported control characters.`,
    GroupMinInvalid: `Group size min must be an integer from ${CampaignBuilderModal.#Defaults.MinGroupSize} to ${CampaignBuilderModal.#Defaults.MaxGroupSize}.`,
    GroupMaxInvalid: `Group size max must be an integer from group size min to ${CampaignBuilderModal.#Defaults.MaxGroupSize}.`,
    EncounterTableInvalid: `Encounter odds table cells must be integers from ${CampaignBuilderModal.#Defaults.MinTableOdds} to ${CampaignBuilderModal.#Defaults.MaxTableOdds}.`,
    ForcedRelationInvalid: `Forced relation must be <= ${CampaignBuilderModal.#Defaults.MaxForcedRelationLength} chars without <, >, or control characters.`,
    RegionNotesInvalid: `Region notes must be <= ${CampaignBuilderModal.#Defaults.MaxRegionNotesLength} chars without <, >, or control characters.`,
    TooManyWeightedRows: `Each weighted table may contain at most ${CampaignBuilderModal.#Defaults.MaxWeightedEntries} rows.`,
    RowLabelRequired: 'Every weighted row must have a non-empty label.',
    RowLabelInvalid: `Weighted row labels must be <= ${CampaignBuilderModal.#Defaults.MaxLabelLength} chars without <, >, or control characters.`,
    RowWeightInvalid: `Weights must be integers from ${CampaignBuilderModal.#Defaults.MinWeight} to ${CampaignBuilderModal.#Defaults.MaxWeight}.`,
    RowDuplicateLabel: 'Duplicate label in weighted table: ',
    DayInvalid: 'Day must be a positive integer.',
    OpeningTurnEmptyBeat: 'Each opening turn must contain at least one non-empty beat after @speaker: markers.',
    NpcIdentityRequired: 'Each opening NPC requires at least one of Name, Species, or Appearance.',
    NpcForbiddenChars: 'Opening NPC fields must not contain <, >, or control characters.',
  });

  #modalRoot;
  #documentRef;
  #storage;
  #callbacks;
  #state = null;
  #keyHandler = null;
  #confirmHost = null;
  #confirmModal = null;
  #sessionVersion = 0;
  #openKeys = new Set();

  /**
   * @param {{modalRoot: HTMLElement, documentRef?: Document | null, storage?: Storage | null, callbacks: Record<string, Function>}} options
   * @throws {TypeError}
   */
  constructor(options = {}) {
    if (options === null || typeof options !== 'object' || Array.isArray(options)) {
      throw new TypeError(CampaignBuilderModal.#Errors.Options);
    }
    const { modalRoot, documentRef = null, storage = undefined, callbacks } = options;
    if (modalRoot === null || typeof modalRoot !== 'object') {
      throw new TypeError(CampaignBuilderModal.#Errors.ModalRoot);
    }
    if (
      callbacks === null ||
      typeof callbacks !== 'object' ||
      CampaignBuilderModal.#RequiredCallbacks.some((name) => typeof callbacks[name] !== 'function')
    ) {
      throw new TypeError(CampaignBuilderModal.#Errors.Callbacks);
    }

    this.#modalRoot = modalRoot;
    this.#documentRef = documentRef ?? (typeof document !== 'undefined' ? document : null);
    this.#callbacks = callbacks;
    if (storage !== undefined) {
      this.#storage = storage;
    } else {
      try {
        this.#storage = typeof localStorage !== 'undefined' ? localStorage : null;
      } catch {
        this.#storage = null;
      }
    }
  }

  /**
   * @param {{defaultCampaignType?: 'solo' | 'ensemble', settings?: object | null, modelOptions?: Array<string | {id: string}>}} [options]
   * @returns {void}
   */
  open({ defaultCampaignType = CampaignBuilderModal.#CampaignType.Solo, settings = null, modelOptions = [] } = {}) {
    this.close();
    this.#sessionVersion += 1;

    const initialType = defaultCampaignType === CampaignBuilderModal.#CampaignType.Ensemble
      ? CampaignBuilderModal.#CampaignType.Ensemble
      : CampaignBuilderModal.#CampaignType.Solo;

    let savedDraft = null;
    if (this.#storage !== null && typeof this.#storage.getItem === 'function') {
      try {
        const rawDraft = this.#storage.getItem(CampaignBuilderModal.#DraftStorageKey);
        if (typeof rawDraft === 'string' && rawDraft.trim().length > 0) {
          const parsedDraft = JSON.parse(rawDraft);
          if (parsedDraft !== null && typeof parsedDraft === 'object' && !Array.isArray(parsedDraft)) {
            savedDraft = parsedDraft;
          }
        }
      } catch {
        savedDraft = null;
      }
    }

    this.#state = this.#createFreshState({
      defaultCampaignType: initialType,
      settings,
      modelOptions,
      pendingResumeDraft: savedDraft,
    });

    if (this.#documentRef !== null && typeof this.#documentRef.addEventListener === 'function') {
      this.#keyHandler = (event) => {
        if (
          event.key === CampaignBuilderModal.#Key.Escape &&
          this.#state !== null &&
          !this.#isBusy() &&
          !this.#isConfirmOpen()
        ) {
          event.preventDefault();
          this.close();
        }
      };
      this.#documentRef.addEventListener(CampaignBuilderModal.#Event.Keydown, this.#keyHandler);
    }

    this.#render({ initialFocus: true });
  }

  /**
   * @returns {void}
   */
  close() {
    this.#sessionVersion += 1;
    if (this.#confirmModal !== null) {
      this.#confirmModal.close();
      this.#confirmModal = null;
    }
    this.#confirmHost = null;
    if (
      this.#keyHandler !== null &&
      this.#documentRef !== null &&
      typeof this.#documentRef.removeEventListener === 'function'
    ) {
      this.#documentRef.removeEventListener(CampaignBuilderModal.#Event.Keydown, this.#keyHandler);
    }
    this.#keyHandler = null;
    this.#state = null;
    this.#openKeys.clear();
    this.#modalRoot.replaceChildren();
  }

  /**
   * @param {{defaultCampaignType: string, settings: object | null, modelOptions: Array<string | {id: string}>, pendingResumeDraft: object | null}} options
   * @returns {object}
   */
  #createFreshState({ defaultCampaignType, settings, modelOptions, pendingResumeDraft }) {
    const publicOdds = Number.isInteger(settings?.publicOdds)
      ? settings.publicOdds
      : CampaignBuilderModal.#Defaults.PublicOdds;
    const privateOdds = Number.isInteger(settings?.privateOdds)
      ? settings.privateOdds
      : CampaignBuilderModal.#Defaults.PrivateOdds;
    const ensembleScribeInterval = Number.isInteger(settings?.scribeInterval)
      ? settings.scribeInterval
      : CampaignBuilderModal.#Defaults.EnsembleScribeInterval;
    const normalizedModels = Array.isArray(modelOptions)
      ? modelOptions
        .map((entry) => (typeof entry === 'string' ? entry : entry?.id))
        .filter((entry) => typeof entry === 'string' && entry.trim().length > 0)
      : [];

    return {
      step: CampaignBuilderModal.#Step.Scenario,
      highestStep: CampaignBuilderModal.#Step.Scenario,
      defaultCampaignType,
      campaignType: defaultCampaignType,
      modelOverride: CampaignBuilderModal.#Empty,
      modelOptions: normalizedModels,
      settings,
      publicOdds,
      privateOdds,
      ensembleScribeInterval,
      summaryOpen: false,
      busyAction: null,
      errorMessage: CampaignBuilderModal.#Empty,
      pendingResumeDraft,
      scenario: {
        plotIdea: CampaignBuilderModal.#Empty,
        hooksCount: String(CampaignBuilderModal.#Defaults.HooksCount),
        title: CampaignBuilderModal.#Empty,
        premise: CampaignBuilderModal.#Empty,
        secretPremise: CampaignBuilderModal.#Empty,
        styleNotes: CampaignBuilderModal.#Empty,
        replyLength: CampaignBuilderModal.#ReplyLength.Detailed,
        prosePov: CampaignBuilderModal.#ProsePov.ThirdPerson,
        proseTense: CampaignBuilderModal.#ProseTense.Past,
        contentCeiling: CampaignBuilderModal.#ContentCeiling.Sensual,
        refusalPolicy: CampaignBuilderModal.#RefusalPolicy.NonExplicitThenFallback,
        proseSample: CampaignBuilderModal.#Empty,
        hooks: [],
        generated: false,
      },
      playerIncluded: false,
      playerGenerated: false,
      playerNameHint: CampaignBuilderModal.#Empty,
      playerConcept: CampaignBuilderModal.#Empty,
      playerSlugManual: false,
      player: CampaignBuilderModal.#emptyCharacterDraft(CampaignBuilderModal.#Tier.Main),
      soloCastExpanded: false,
      cast: [],
      editingCastIndex: null,
      castGenerated: false,
      castConcept: CampaignBuilderModal.#Empty,
      castGenerateTier: CampaignBuilderModal.#Tier.Main,
      castSlugManual: false,
      castDraft: CampaignBuilderModal.#emptyCharacterDraft(CampaignBuilderModal.#Tier.Main),
      castLoreDraft: {
        kind: CampaignBuilderModal.#StatusKind,
        about: CampaignBuilderModal.#Empty,
        text: CampaignBuilderModal.#Empty,
      },
      encounterRegionPrompt: CampaignBuilderModal.#Empty,
      encounterGenerated: false,
      encounterConfig: {
        species: [],
        genders: [],
        ageBrackets: [],
        stances: [],
        forcedRelation: CampaignBuilderModal.#Empty,
        groupSizeMin: String(CampaignBuilderModal.#Defaults.GroupSizeMin),
        groupSizeMax: String(CampaignBuilderModal.#Defaults.GroupSizeMax),
        regionNotes: CampaignBuilderModal.#Empty,
        encounterTable: CampaignBuilderModal.#tableDraftFromSource(null),
      },
      glossaryGuidance: CampaignBuilderModal.#Empty,
      glossaryCount: String(CampaignBuilderModal.#Defaults.GlossaryCount),
      glossaryAddDraft: {
        term: CampaignBuilderModal.#Empty,
        category: GlossaryTab.DefaultLoreCategory,
        aliasesText: CampaignBuilderModal.#Empty,
        definition: CampaignBuilderModal.#Empty,
        secretNotes: CampaignBuilderModal.#Empty,
        alwaysActive: false,
      },
      glossaryItemGuidance: [],
      glossary: [],
      opening: {
        location: CampaignBuilderModal.#Empty,
        day: String(CampaignBuilderModal.#Defaults.DefaultDay),
        timeLabel: TimeOfDayOptions.Default,
        sceneType: CampaignBuilderModal.#SceneType.Public,
        mode: CampaignBuilderModal.#OpeningMode.Automatic,
        generated: false,
        automaticMessage: CampaignBuilderModal.#Empty,
        playerTurns: [],
        assistedPrompt: CampaignBuilderModal.#Empty,
        assistedDraft: CampaignBuilderModal.#Empty,
        assistedTurns: [],
        openingEncounterNpcs: [],
      },
    };
  }

  /**
   * @param {string} tier
   * @returns {object}
   */
  static #emptyCharacterDraft(tier) {
    const card = {};
    for (const fieldDef of CampaignBuilderModal.#CardFieldDefs) {
      card[fieldDef.name] = CampaignBuilderModal.#Empty;
    }
    return {
      name: CampaignBuilderModal.#Empty,
      slug: CampaignBuilderModal.#Empty,
      aliasesText: CampaignBuilderModal.#Empty,
      tier,
      present: true,
      card,
      speechExamples: [],
      lorebookEntries: [],
    };
  }

  /**
   * @param {object | null | undefined} rawCard
   * @returns {{card: Record<string, string>, speechExamples: Array<string>}}
   */
  static #extractCardFields(rawCard) {
    const card = {};
    for (const fieldDef of CampaignBuilderModal.#CardFieldDefs) {
      const value = rawCard !== null && rawCard !== undefined ? rawCard[fieldDef.name] : undefined;
      card[fieldDef.name] = typeof value === 'string' ? value : CampaignBuilderModal.#Empty;
    }
    const speechExamples = Array.isArray(rawCard?.speechExamples)
      ? rawCard.speechExamples.filter((entry) => typeof entry === 'string')
      : [];
    return { card, speechExamples };
  }

  /**
   * @param {object | null} [rawTable]
   * @returns {Record<string, Record<string, Record<string, string>>>}
   */
  static #tableDraftFromSource(rawTable = null) {
    const result = {};
    for (const busyDef of CampaignBuilderModal.#BusyLevels) {
      result[busyDef.key] = {
        [CampaignBuilderModal.#SettingKey.Indoors]: {},
        [CampaignBuilderModal.#SettingKey.Outdoors]: {},
      };
      for (const cellDef of CampaignBuilderModal.#TableCells) {
        const rawCell = rawTable?.[busyDef.key]?.[cellDef.settingKey]?.[cellDef.daylightKey];
        const fallbackValue = CampaignBuilderModal.#DefaultEncounterTable[busyDef.key][cellDef.settingKey][cellDef.daylightKey];
        let textValue = String(fallbackValue);
        if (typeof rawCell === 'string') {
          textValue = rawCell;
        } else if (typeof rawCell === 'number' && Number.isInteger(rawCell)) {
          textValue = String(rawCell);
        }
        result[busyDef.key][cellDef.settingKey][cellDef.daylightKey] = textValue;
      }
    }
    return result;
  }

  /**
   * @param {object | null} rawTable
   * @returns {{ok: boolean, table?: Record<string, Record<string, Record<string, number>>>}}
   */
  static #parseEncounterTable(rawTable) {
    if (rawTable === null || typeof rawTable !== 'object' || Array.isArray(rawTable)) {
      return { ok: false };
    }
    const parsedTable = {};
    for (const busyDef of CampaignBuilderModal.#BusyLevels) {
      const busySource = rawTable[busyDef.key];
      if (busySource === null || typeof busySource !== 'object' || Array.isArray(busySource)) {
        return { ok: false };
      }
      parsedTable[busyDef.key] = {
        [CampaignBuilderModal.#SettingKey.Indoors]: {},
        [CampaignBuilderModal.#SettingKey.Outdoors]: {},
      };
      for (const cellDef of CampaignBuilderModal.#TableCells) {
        const rawCell = busySource[cellDef.settingKey]?.[cellDef.daylightKey];
        let parsedCell = null;
        if (typeof rawCell === 'number') {
          parsedCell = rawCell;
        } else if (typeof rawCell === 'string') {
          const trimmedCell = rawCell.trim();
          if (CampaignBuilderModal.#Patterns.Digits.test(trimmedCell)) {
            parsedCell = Number.parseInt(trimmedCell, CampaignBuilderModal.#DecimalRadix);
          }
        }
        if (
          parsedCell === null ||
          !Number.isInteger(parsedCell) ||
          parsedCell < CampaignBuilderModal.#Defaults.MinTableOdds ||
          parsedCell > CampaignBuilderModal.#Defaults.MaxTableOdds
        ) {
          return { ok: false };
        }
        parsedTable[busyDef.key][cellDef.settingKey][cellDef.daylightKey] = parsedCell;
      }
    }
    return { ok: true, table: parsedTable };
  }

  /**
   * @param {object} rawConfig
   * @returns {object}
   */
  static #normalizeConfigDraft(rawConfig) {
    const mapRows = (rows) => {
      if (!Array.isArray(rows)) {
        return [];
      }
      return rows
        .filter((row) => row !== null && typeof row === 'object')
        .map((row) => ({
          label: typeof row.label === 'string' ? row.label : CampaignBuilderModal.#Empty,
          weight: row.weight === undefined || row.weight === null
            ? String(CampaignBuilderModal.#Defaults.DefaultWeight)
            : String(row.weight),
        }));
    };
    return {
      species: mapRows(rawConfig.species),
      genders: mapRows(rawConfig.genders),
      ageBrackets: mapRows(rawConfig.ageBrackets),
      stances: mapRows(rawConfig.stances),
      forcedRelation: typeof rawConfig.forcedRelation === 'string' ? rawConfig.forcedRelation : CampaignBuilderModal.#Empty,
      groupSizeMin: rawConfig.groupSizeMin === undefined || rawConfig.groupSizeMin === null
        ? String(CampaignBuilderModal.#Defaults.GroupSizeMin)
        : String(rawConfig.groupSizeMin),
      groupSizeMax: rawConfig.groupSizeMax === undefined || rawConfig.groupSizeMax === null
        ? String(CampaignBuilderModal.#Defaults.GroupSizeMax)
        : String(rawConfig.groupSizeMax),
      regionNotes: typeof rawConfig.regionNotes === 'string' ? rawConfig.regionNotes : CampaignBuilderModal.#Empty,
      encounterTable: CampaignBuilderModal.#tableDraftFromSource(rawConfig.encounterTable ?? null),
    };
  }

  /**
   * @param {object} rawNpc
   * @returns {Record<string, string>}
   */
  static #normalizeNpcDraft(rawNpc) {
    const normalized = {};
    for (const fieldDef of CampaignBuilderModal.#NpcFieldDefs) {
      const value = rawNpc[fieldDef.key];
      normalized[fieldDef.key] = typeof value === 'string' ? value : CampaignBuilderModal.#Empty;
    }
    return normalized;
  }

  /**
   * @returns {boolean}
   */
  #isBusy() {
    return this.#state !== null && this.#state.busyAction !== null;
  }

  /**
   * @returns {boolean}
   */
  #isConfirmOpen() {
    return this.#confirmHost !== null && this.#confirmHost.children.length > 0;
  }

  /**
   * @returns {void}
   */
  #saveDraft() {
    if (
      this.#state === null ||
      this.#state.pendingResumeDraft !== null ||
      this.#storage === null ||
      typeof this.#storage.setItem !== 'function'
    ) {
      return;
    }
    const state = this.#state;
    const payload = {
      step: state.step,
      highestStep: state.highestStep,
      campaignType: state.campaignType,
      modelOverride: state.modelOverride,
      scenario: state.scenario,
      playerIncluded: state.playerIncluded,
      playerGenerated: state.playerGenerated,
      playerNameHint: state.playerNameHint,
      playerConcept: state.playerConcept,
      player: state.player,
      soloCastExpanded: state.soloCastExpanded,
      cast: state.cast,
      encounterRegionPrompt: state.encounterRegionPrompt,
      encounterGenerated: state.encounterGenerated,
      encounterConfig: state.encounterConfig,
      glossary: state.glossary,
      opening: state.opening,
    };
    try {
      this.#storage.setItem(CampaignBuilderModal.#DraftStorageKey, JSON.stringify(payload));
    } catch {
    }
  }

  /**
   * @returns {void}
   */
  #clearDraft() {
    if (this.#storage === null || typeof this.#storage.removeItem !== 'function') {
      return;
    }
    try {
      this.#storage.removeItem(CampaignBuilderModal.#DraftStorageKey);
    } catch {
    }
  }

  /**
   * @param {string} [returnFocusId]
   * @returns {void}
   */
  #keepRender(returnFocusId = CampaignBuilderModal.#Empty) {
    if (this.#documentRef === null || this.#state === null) {
      return;
    }
    FocusKeeper.keep({
      documentRef: this.#documentRef,
      containerElement: this.#modalRoot,
      scrollSelector: CampaignBuilderModal.#ScrollSelector,
      renderFn: () => {
        this.#render({ initialFocus: false });
      },
      returnFocusId,
    });
  }

  /**
   * @param {number} nextStep
   * @param {string} [focusId]
   * @returns {void}
   */
  #goToStep(nextStep, focusId = CampaignBuilderModal.#Empty) {
    if (this.#state === null) {
      return;
    }
    this.#state.step = nextStep;
    if (nextStep > this.#state.highestStep) {
      this.#state.highestStep = nextStep;
    }
    this.#state.errorMessage = CampaignBuilderModal.#Empty;
    this.#state.pendingResumeDraft = null;
    this.#saveDraft();
    this.#keepRender(focusId);
  }

  /**
   * @param {string} focusId
   * @returns {void}
   */
  #resetToFreshDraft(focusId) {
    if (this.#state === null) {
      return;
    }
    const currentState = this.#state;
    this.#sessionVersion += 1;
    this.#clearDraft();
    this.#state = this.#createFreshState({
      defaultCampaignType: currentState.defaultCampaignType,
      settings: currentState.settings,
      modelOptions: currentState.modelOptions,
      pendingResumeDraft: null,
    });
    this.#keepRender(focusId);
  }

  /**
   * @param {string} actionKey
   * @param {(version: number) => Promise<void>} taskFn
   * @param {string} [returnFocusId]
   * @returns {Promise<void>}
   */
  async #runAsyncTask(actionKey, taskFn, returnFocusId = CampaignBuilderModal.#Empty) {
    if (this.#state === null || this.#isBusy()) {
      return;
    }
    const state = this.#state;
    const version = this.#sessionVersion;
    state.busyAction = actionKey;
    state.errorMessage = CampaignBuilderModal.#Empty;
    state.pendingResumeDraft = null;
    this.#keepRender(returnFocusId);

    try {
      await taskFn(version);
      if (version !== this.#sessionVersion || this.#state !== state) {
        return;
      }
      state.busyAction = null;
      this.#saveDraft();
      this.#keepRender(returnFocusId);
    } catch (taskError) {
      if (version !== this.#sessionVersion || this.#state !== state) {
        return;
      }
      state.busyAction = null;
      state.errorMessage = ErrorText.of(taskError);
      this.#keepRender(returnFocusId);
    }
  }

  /**
   * @returns {string | null}
   */
  #getModelOverride() {
    if (this.#state === null) {
      return null;
    }
    const trimmed = this.#state.modelOverride.trim();
    return trimmed.length > 0 ? trimmed : null;
  }

  /**
   * @param {string} rawText
   * @param {string} fallbackText
   * @returns {string}
   */
  static #normalizeSlug(rawText, fallbackText) {
    const slugify = (sourceText) =>
      (typeof sourceText === 'string' ? sourceText : CampaignBuilderModal.#Empty)
        .toLowerCase()
        .replace(CampaignBuilderModal.#Patterns.SlugStrip, CampaignBuilderModal.#Hyphen)
        .replace(CampaignBuilderModal.#Patterns.SlugEdge, CampaignBuilderModal.#Empty)
        .slice(0, CampaignBuilderModal.#Defaults.MaxSlugLength)
        .replace(CampaignBuilderModal.#Patterns.SlugEdge, CampaignBuilderModal.#Empty);

    const primary = slugify(rawText);
    return primary.length > 0 ? primary : slugify(fallbackText);
  }

  /**
   * @param {string} rawAliases
   * @returns {Array<string>}
   */
  static #parseAliases(rawAliases) {
    return rawAliases
      .split(CampaignBuilderModal.#CommaSeparator)
      .map((entry) => entry.trim())
      .filter((entry) => entry.length > 0);
  }

  /**
   * @param {Record<string, string>} cardValues
   * @param {Array<string>} speechExamples
   * @returns {Record<string, unknown>}
   */
  static #buildCardPayload(cardValues, speechExamples) {
    const payload = {};
    for (const fieldDef of CampaignBuilderModal.#CardFieldDefs) {
      const value = cardValues[fieldDef.name];
      payload[fieldDef.name] = typeof value === 'string' ? value : CampaignBuilderModal.#Empty;
    }
    payload.speechExamples = speechExamples
      .map((entry) => entry.trim())
      .filter((entry) => entry.length > 0);
    return payload;
  }

  /**
   * @param {string} value
   * @returns {{ok: boolean, error: string}}
   */
  static #validateProseSample(value) {
    if (CampaignBuilderModal.#Patterns.ProseSampleForbidden.test(value)) {
      return { ok: false, error: CampaignBuilderModal.#Errors.ProseSampleChars };
    }
    if (Array.from(value).length > CampaignBuilderModal.#Defaults.MaxProseSampleLength) {
      return { ok: false, error: CampaignBuilderModal.#Errors.ProseSampleLength };
    }
    return { ok: true, error: CampaignBuilderModal.#Empty };
  }

  /**
   * @param {{includeSecretPremise?: boolean, includeProseSettings?: boolean}} [options]
   * @returns {{title: string, premise: string, secretPremise?: string, styleNotes: string, replyLength?: string, prosePov?: string, proseTense?: string, proseSample?: string, hooks: Array<string>}}
   */
  #buildScenarioContext({ includeSecretPremise = false, includeProseSettings = false } = {}) {
    const scenario = this.#state.scenario;
    const context = {
      title: scenario.title.trim(),
      premise: scenario.premise,
      styleNotes: scenario.styleNotes,
      hooks: scenario.hooks.map((hookItem) => hookItem.trim()).filter((hookItem) => hookItem.length > 0),
    };
    if (includeSecretPremise === true) {
      context.secretPremise = scenario.secretPremise;
    }
    if (includeProseSettings === true) {
      context.replyLength = scenario.replyLength;
      context.prosePov = scenario.prosePov;
      context.proseTense = scenario.proseTense;
      context.proseSample = scenario.proseSample;
    }
    return context;
  }

  /**
   * @param {Array<{kind: string, about: string | null, text: string}>} entries
   * @returns {Array<{kind: string, about: string | null, text: string}>}
   */
  static #mapLorebookEntries(entries) {
    return entries.map((entry) => ({
      kind: entry.kind,
      about: entry.kind === CampaignBuilderModal.#RelationshipKind ? entry.about : null,
      text: entry.text,
    }));
  }

  /**
   * @returns {object | null}
   */
  #buildPlayerContext() {
    const state = this.#state;
    if (!state.playerIncluded || state.player.name.trim().length === 0) {
      return null;
    }
    const playerSlug = state.player.slug.trim().length > 0
      ? state.player.slug.trim()
      : CampaignBuilderModal.#normalizeSlug(state.player.name, CampaignBuilderModal.#DefaultPlayerSlug);
    return {
      slug: playerSlug,
      name: state.player.name.trim(),
      aliases: CampaignBuilderModal.#parseAliases(state.player.aliasesText),
      card: CampaignBuilderModal.#buildCardPayload(state.player.card, state.player.speechExamples),
    };
  }

  /**
   * @param {number | null} [excludeIndex]
   * @returns {Array<object>}
   */
  #buildCastContext(excludeIndex = null) {
    return this.#state.cast
      .filter((member, index) => index !== excludeIndex && member.name.trim().length > 0)
      .map((member) => ({
        slug: member.slug.trim(),
        name: member.name.trim(),
        aliases: CampaignBuilderModal.#parseAliases(member.aliasesText),
        tier: member.tier,
        present: Boolean(member.present),
        card: CampaignBuilderModal.#buildCardPayload(member.card, member.speechExamples),
        lorebookEntries: CampaignBuilderModal.#mapLorebookEntries(member.lorebookEntries),
      }));
  }

  /**
   * @param {object} draft
   * @param {Set<string>} takenSlugs
   * @returns {{ok: boolean, error: string, slug: string, name: string}}
   */
  static #validateCharacterDraft(draft, takenSlugs) {
    const trimmedName = draft.name.trim();
    if (trimmedName.length === 0) {
      return { ok: false, error: CampaignBuilderModal.#Errors.NameRequired, slug: CampaignBuilderModal.#Empty, name: CampaignBuilderModal.#Empty };
    }
    if (Array.from(trimmedName).length > CampaignBuilderModal.#Defaults.MaxNameLength) {
      return { ok: false, error: CampaignBuilderModal.#Errors.NameTooLong, slug: CampaignBuilderModal.#Empty, name: CampaignBuilderModal.#Empty };
    }
    if (trimmedName.toLowerCase() === CampaignBuilderModal.#NarratorReservedName) {
      return { ok: false, error: CampaignBuilderModal.#Errors.NameReserved, slug: CampaignBuilderModal.#Empty, name: CampaignBuilderModal.#Empty };
    }
    const slug = draft.slug.trim();
    if (slug.length === 0) {
      return { ok: false, error: CampaignBuilderModal.#Errors.SlugRequired, slug: CampaignBuilderModal.#Empty, name: CampaignBuilderModal.#Empty };
    }
    if (!CampaignBuilderModal.#Patterns.Slug.test(slug)) {
      return { ok: false, error: CampaignBuilderModal.#Errors.SlugInvalid, slug: CampaignBuilderModal.#Empty, name: CampaignBuilderModal.#Empty };
    }
    if (slug === CampaignBuilderModal.#NarratorReservedName) {
      return { ok: false, error: CampaignBuilderModal.#Errors.SlugReserved, slug: CampaignBuilderModal.#Empty, name: CampaignBuilderModal.#Empty };
    }
    if (takenSlugs.has(slug)) {
      return { ok: false, error: CampaignBuilderModal.#Errors.SlugDuplicate, slug: CampaignBuilderModal.#Empty, name: CampaignBuilderModal.#Empty };
    }
    takenSlugs.add(slug);
    return { ok: true, error: CampaignBuilderModal.#Empty, slug, name: trimmedName };
  }

  /**
   * @returns {{ok: boolean, error: string, config?: object}}
   */
  #validateAndBuildEncounterConfig() {
    const config = this.#state.encounterConfig;
    const minText = config.groupSizeMin.trim();
    const maxText = config.groupSizeMax.trim();
    const groupSizeMin = Number.parseInt(minText, CampaignBuilderModal.#DecimalRadix);
    if (
      !CampaignBuilderModal.#Patterns.Digits.test(minText) ||
      !Number.isSafeInteger(groupSizeMin) ||
      groupSizeMin < CampaignBuilderModal.#Defaults.MinGroupSize ||
      groupSizeMin > CampaignBuilderModal.#Defaults.MaxGroupSize
    ) {
      return { ok: false, error: CampaignBuilderModal.#Errors.GroupMinInvalid };
    }
    const groupSizeMax = Number.parseInt(maxText, CampaignBuilderModal.#DecimalRadix);
    if (
      !CampaignBuilderModal.#Patterns.Digits.test(maxText) ||
      !Number.isSafeInteger(groupSizeMax) ||
      groupSizeMax < groupSizeMin ||
      groupSizeMax > CampaignBuilderModal.#Defaults.MaxGroupSize
    ) {
      return { ok: false, error: CampaignBuilderModal.#Errors.GroupMaxInvalid };
    }

    const forcedRelation = config.forcedRelation.trim();
    if (
      Array.from(forcedRelation).length > CampaignBuilderModal.#Defaults.MaxForcedRelationLength ||
      CampaignBuilderModal.#Patterns.ForbiddenText.test(forcedRelation)
    ) {
      return { ok: false, error: CampaignBuilderModal.#Errors.ForcedRelationInvalid };
    }

    const regionNotes = config.regionNotes.trim();
    if (
      Array.from(regionNotes).length > CampaignBuilderModal.#Defaults.MaxRegionNotesLength ||
      CampaignBuilderModal.#Patterns.ForbiddenText.test(regionNotes)
    ) {
      return { ok: false, error: CampaignBuilderModal.#Errors.RegionNotesInvalid };
    }

    const tableCheck = CampaignBuilderModal.#parseEncounterTable(config.encounterTable);
    if (!tableCheck.ok) {
      return { ok: false, error: CampaignBuilderModal.#Errors.EncounterTableInvalid };
    }

    const normalized = {
      forcedRelation,
      groupSizeMin,
      groupSizeMax,
      regionNotes,
      encounterTable: tableCheck.table,
    };

    for (const groupDef of CampaignBuilderModal.#WeightedGroups) {
      const rawRows = config[groupDef.key];
      if (rawRows.length > CampaignBuilderModal.#Defaults.MaxWeightedEntries) {
        return { ok: false, error: CampaignBuilderModal.#Errors.TooManyWeightedRows };
      }
      const seenLabels = new Set();
      const validRows = [];
      for (const row of rawRows) {
        const cleanLabel = row.label.trim();
        if (cleanLabel.length === 0) {
          return { ok: false, error: CampaignBuilderModal.#Errors.RowLabelRequired };
        }
        if (
          Array.from(cleanLabel).length > CampaignBuilderModal.#Defaults.MaxLabelLength ||
          CampaignBuilderModal.#Patterns.ForbiddenText.test(cleanLabel)
        ) {
          return { ok: false, error: CampaignBuilderModal.#Errors.RowLabelInvalid };
        }
        const folded = cleanLabel.toLowerCase();
        if (seenLabels.has(folded)) {
          return { ok: false, error: `${CampaignBuilderModal.#Errors.RowDuplicateLabel}${cleanLabel}` };
        }
        seenLabels.add(folded);
        const weightText = row.weight.trim();
        const weightNum = Number.parseInt(weightText, CampaignBuilderModal.#DecimalRadix);
        if (
          !CampaignBuilderModal.#Patterns.Digits.test(weightText) ||
          !Number.isSafeInteger(weightNum) ||
          weightNum < CampaignBuilderModal.#Defaults.MinWeight ||
          weightNum > CampaignBuilderModal.#Defaults.MaxWeight
        ) {
          return { ok: false, error: CampaignBuilderModal.#Errors.RowWeightInvalid };
        }
        validRows.push({ label: cleanLabel, weight: weightNum });
      }
      normalized[groupDef.key] = validRows;
    }

    return { ok: true, error: CampaignBuilderModal.#Empty, config: normalized };
  }

  /**
   * @param {{term: string, category?: string, aliasesText: string, definition: string, secretNotes?: string, alwaysActive: boolean}} rawEntry
   * @param {Set<string>} existingTerms
   * @returns {{ok: boolean, error: string, entry?: {term: string, category: string, aliases: Array<string>, definition: string, secretNotes: string, alwaysActive: boolean}}}
   */
  static #validateGlossaryEntry(rawEntry, existingTerms) {
    const cleanTerm = rawEntry.term.trim();
    if (cleanTerm.length === 0) {
      return { ok: false, error: CampaignBuilderModal.#Errors.GlossaryTermRequired };
    }
    if (
      Array.from(cleanTerm).length > CampaignBuilderModal.#Defaults.MaxGlossaryTermLength ||
      CampaignBuilderModal.#Patterns.ForbiddenText.test(cleanTerm)
    ) {
      return { ok: false, error: CampaignBuilderModal.#Errors.GlossaryTermInvalid };
    }
    const foldedTerm = cleanTerm.toLowerCase();
    if (existingTerms.has(foldedTerm)) {
      return { ok: false, error: CampaignBuilderModal.#Errors.GlossaryTermDuplicate };
    }
    const rawAliases = CampaignBuilderModal.#parseAliases(rawEntry.aliasesText);
    const seenAliases = new Set();
    const aliases = [];
    for (const aliasItem of rawAliases) {
      if (
        Array.from(aliasItem).length > CampaignBuilderModal.#Defaults.MaxGlossaryTermLength ||
        CampaignBuilderModal.#Patterns.ForbiddenText.test(aliasItem)
      ) {
        return { ok: false, error: CampaignBuilderModal.#Errors.GlossaryAliasInvalid };
      }
      const foldedAlias = aliasItem.toLowerCase();
      if (foldedAlias === foldedTerm || seenAliases.has(foldedAlias)) {
        continue;
      }
      seenAliases.add(foldedAlias);
      aliases.push(aliasItem);
    }
    if (aliases.length > CampaignBuilderModal.#Defaults.MaxGlossaryAliases) {
      return { ok: false, error: CampaignBuilderModal.#Errors.GlossaryTooManyAliases };
    }
    const defCheck = GlossaryTab.validateMultilineText(rawEntry.definition, {
      required: true,
      maxLength: CampaignBuilderModal.#Defaults.MaxGlossaryDefinitionLength,
      requiredError: CampaignBuilderModal.#Errors.GlossaryDefRequired,
      tooLongError: CampaignBuilderModal.#Errors.GlossaryDefInvalid,
      forbiddenError: CampaignBuilderModal.#Errors.GlossaryDefInvalid,
    });
    if (defCheck.error !== null) {
      return { ok: false, error: defCheck.error };
    }
    const secretCheck = GlossaryTab.validateMultilineText(rawEntry.secretNotes, {
      required: false,
      maxLength: CampaignBuilderModal.#Defaults.MaxGlossarySecretNotesLength,
      requiredError: CampaignBuilderModal.#Empty,
      tooLongError: CampaignBuilderModal.#Errors.GlossarySecretInvalid,
      forbiddenError: CampaignBuilderModal.#Errors.GlossarySecretInvalid,
    });
    if (secretCheck.error !== null) {
      return { ok: false, error: secretCheck.error };
    }
    existingTerms.add(foldedTerm);
    return {
      ok: true,
      error: CampaignBuilderModal.#Empty,
      entry: {
        term: cleanTerm,
        category: GlossaryTab.normalizeCategory(rawEntry.category),
        aliases,
        definition: defCheck.value,
        secretNotes: secretCheck.value,
        alwaysActive: Boolean(rawEntry.alwaysActive),
      },
    };
  }

  /**
   * @returns {{ok: boolean, error: string, hooks?: Array<string>, invalidIndex?: number}}
   */
  #validateScenarioHooks() {
    const normalized = [];
    const seen = new Set();
    for (let hookIndex = 0; hookIndex < this.#state.scenario.hooks.length; hookIndex += 1) {
      const hookCheck = GlossaryTab.validateMultilineText(this.#state.scenario.hooks[hookIndex], {
        required: false,
        maxLength: CampaignBuilderModal.#Defaults.MaxHookTextLength,
        requiredError: CampaignBuilderModal.#Empty,
        tooLongError: CampaignBuilderModal.#Errors.HookTextTooLong,
        forbiddenError: CampaignBuilderModal.#Errors.HookTextForbidden,
      });
      if (hookCheck.error !== null) {
        return { ok: false, error: hookCheck.error, invalidIndex: hookIndex };
      }
      if (hookCheck.value.length > CampaignBuilderModal.#Defaults.Zero) {
        const folded = hookCheck.value.toLowerCase();
        if (!seen.has(folded)) {
          seen.add(folded);
          normalized.push(hookCheck.value);
        }
      }
    }
    if (normalized.length > CampaignBuilderModal.#Defaults.MaxHooksPerCampaign) {
      return {
        ok: false,
        error: CampaignBuilderModal.#Errors.TooManyHooks,
        invalidIndex: CampaignBuilderModal.#Defaults.Zero,
      };
    }
    return { ok: true, error: CampaignBuilderModal.#Empty, hooks: normalized };
  }

  /**
   * @returns {{ok: boolean, error: string, entries?: Array<{term: string, category: string, aliases: Array<string>, definition: string, secretNotes: string, alwaysActive: boolean}>, invalidIndex?: number}}
   */
  #validateAndBuildGlossary() {
    const seenTerms = new Set();
    const validatedEntries = [];
    for (let idx = 0; idx < this.#state.glossary.length; idx += 1) {
      const entry = this.#state.glossary[idx];
      const glossCheck = CampaignBuilderModal.#validateGlossaryEntry(
        {
          term: entry.term,
          category: entry.category,
          aliasesText: entry.aliases.join(CampaignBuilderModal.#CommaSpace),
          definition: entry.definition,
          secretNotes: entry.secretNotes,
          alwaysActive: entry.alwaysActive,
        },
        seenTerms,
      );
      if (!glossCheck.ok) {
        return { ok: false, error: glossCheck.error, invalidIndex: idx };
      }
      validatedEntries.push(glossCheck.entry);
    }
    return { ok: true, error: CampaignBuilderModal.#Empty, entries: validatedEntries };
  }

  /**
   * @param {string} label
   * @param {{id?: string, variant?: 'primary' | 'secondary' | 'ghost' | 'danger', compact?: boolean, disabled?: boolean, busy?: boolean, busyLabel?: string, onClick?: () => void}} [options]
   * @returns {HTMLButtonElement}
   */
  #createButton(
    label,
    {
      id = CampaignBuilderModal.#Empty,
      variant = CampaignBuilderModal.#ButtonVariant.Secondary,
      compact = false,
      disabled = false,
      busy = false,
      busyLabel = label,
      onClick = null,
    } = {},
  ) {
    const button = this.#documentRef.createElement(CampaignBuilderModal.#Tag.Button);
    button.type = CampaignBuilderModal.#InputType.Button;
    if (id.length > 0) {
      button.id = id;
    }
    if (variant === CampaignBuilderModal.#ButtonVariant.Primary) {
      button.className = busy ? CampaignBuilderModal.#Css.ButtonPrimaryLoading : CampaignBuilderModal.#Css.ButtonPrimary;
    } else if (variant === CampaignBuilderModal.#ButtonVariant.Danger) {
      button.className = CampaignBuilderModal.#Css.ButtonDangerCompact;
    } else if (variant === CampaignBuilderModal.#ButtonVariant.Ghost) {
      button.className = CampaignBuilderModal.#Css.ButtonGhostCompact;
    } else if (compact) {
      button.className = busy
        ? CampaignBuilderModal.#Css.ButtonSecondaryCompactLoading
        : CampaignBuilderModal.#Css.ButtonSecondaryCompact;
    } else {
      button.className = busy
        ? CampaignBuilderModal.#Css.ButtonSecondaryLoading
        : CampaignBuilderModal.#Css.ButtonSecondary;
    }
    button.textContent = busy ? busyLabel : label;
    button.disabled = disabled || busy;
    if (typeof onClick === 'function') {
      button.addEventListener(CampaignBuilderModal.#Event.Click, onClick);
    }
    return button;
  }

  /**
   * @param {string} id
   * @param {boolean} isBusy
   * @returns {HTMLButtonElement}
   */
  #createCancelButton(id, isBusy) {
    return this.#createButton(CampaignBuilderModal.#Text.Cancel, {
      id,
      disabled: isBusy,
      onClick: () => {
        if (!this.#isBusy()) {
          this.close();
        }
      },
    });
  }

  /**
   * @param {{id: string, label: string, checked: boolean, disabled: boolean, onChange: (checked: boolean) => void}} config
   * @returns {HTMLLabelElement}
   */
  #createCheckboxRow({ id, label, checked, disabled, onChange }) {
    const rowLabel = this.#documentRef.createElement(CampaignBuilderModal.#Tag.Label);
    rowLabel.className = CampaignBuilderModal.#Css.CheckboxRow;
    const checkbox = this.#documentRef.createElement(CampaignBuilderModal.#Tag.Input);
    checkbox.id = id;
    checkbox.type = CampaignBuilderModal.#InputType.Checkbox;
    checkbox.checked = checked;
    checkbox.disabled = disabled;
    checkbox.addEventListener(CampaignBuilderModal.#Event.Change, () => {
      onChange(checkbox.checked);
    });
    const textSpan = this.#documentRef.createElement(CampaignBuilderModal.#Tag.Span);
    textSpan.textContent = label;
    rowLabel.append(checkbox, textSpan);
    return rowLabel;
  }

  /**
   * @param {string} labelText
   * @param {HTMLElement} controlElement
   * @param {{required?: boolean}} [options]
   * @returns {HTMLElement}
   */
  #createField(labelText, controlElement, { required = false } = {}) {
    const group = this.#documentRef.createElement(CampaignBuilderModal.#Tag.Div);
    group.className = CampaignBuilderModal.#Css.FieldGroup;

    const label = this.#documentRef.createElement(CampaignBuilderModal.#Tag.Label);
    label.className = CampaignBuilderModal.#Css.FieldLabel;
    if (typeof controlElement.id === 'string' && controlElement.id.length > 0) {
      label.setAttribute(CampaignBuilderModal.#Attr.For, controlElement.id);
    }
    label.textContent = labelText;

    if (required) {
      const marker = this.#documentRef.createElement(CampaignBuilderModal.#Tag.Span);
      marker.className = CampaignBuilderModal.#Css.RequiredMarker;
      marker.setAttribute(CampaignBuilderModal.#Attr.AriaHidden, CampaignBuilderModal.#Attr.True);
      marker.textContent = CampaignBuilderModal.#RequiredStar;
      label.append(marker);
    }

    group.append(label, controlElement);
    return group;
  }

  /**
   * @param {{id: string, value: string, disabled: boolean, placeholder?: string, required?: boolean, type?: string, min?: string, max?: string, step?: string, rows?: number, maxLength?: number | null, multiline?: boolean, onInput: (value: string) => void}} options
   * @returns {HTMLInputElement | HTMLTextAreaElement}
   */
  #createTextControl({
    id,
    value,
    disabled,
    placeholder = CampaignBuilderModal.#Empty,
    required = false,
    type = CampaignBuilderModal.#InputType.Text,
    min = CampaignBuilderModal.#Empty,
    max = CampaignBuilderModal.#Empty,
    step = CampaignBuilderModal.#Empty,
    rows = CampaignBuilderModal.#Defaults.CompactRows,
    maxLength = null,
    multiline = false,
    onInput,
  }) {
    const control = this.#documentRef.createElement(
      multiline ? CampaignBuilderModal.#Tag.Textarea : CampaignBuilderModal.#Tag.Input,
    );
    control.id = id;
    control.className = CampaignBuilderModal.#Css.FieldControl;
    control.value = value;
    control.disabled = disabled;
    if (placeholder.length > 0) {
      control.placeholder = placeholder;
    }
    if (typeof maxLength === 'number' && maxLength > CampaignBuilderModal.#Defaults.Zero) {
      control.maxLength = maxLength;
    }
    if (required) {
      control.required = true;
      control.setAttribute(CampaignBuilderModal.#Attr.AriaRequired, CampaignBuilderModal.#Attr.True);
    }
    if (multiline) {
      control.rows = rows;
    } else {
      control.type = type;
      if (min.length > 0) {
        control.min = min;
      }
      if (max.length > 0) {
        control.max = max;
      }
      if (step.length > 0) {
        control.step = step;
      }
    }
    control.addEventListener(CampaignBuilderModal.#Event.Input, () => {
      onInput(control.value);
    });
    return control;
  }

  /**
   * @param {{id: string, value: string, options: ReadonlyArray<{value: string, label: string}>, disabled: boolean, onChange: (value: string) => void}} config
   * @returns {HTMLElement}
   */
  #createSelect({ id, value, options, disabled, onChange }) {
    const select = this.#documentRef.createElement(CampaignBuilderModal.#Tag.Select);
    select.id = id;
    select.className = CampaignBuilderModal.#Css.FieldControl;
    select.disabled = disabled;
    for (const optionDef of options) {
      const optionEl = this.#documentRef.createElement(CampaignBuilderModal.#Tag.Option);
      optionEl.value = optionDef.value;
      optionEl.textContent = optionDef.label;
      select.append(optionEl);
    }
    select.value = value;
    select.addEventListener(CampaignBuilderModal.#Event.Change, () => {
      onChange(select.value);
    });
    return select;
  }

  /**
   * @param {HTMLElement} container
   * @param {{fields: ReadonlyArray<{name: string, label: string, single: boolean}>, cardValues: Record<string, string>, idPrefix: string, disabled: boolean, busyAction: string | null, withRegenerate: boolean, onFieldInput: (fieldName: string, value: string) => void, onRegenerateField?: ((fieldName: string) => Promise<void>) | null}} options
   * @returns {void}
   */
  #appendCardFieldInputs(
    container,
    { fields, cardValues, idPrefix, disabled, busyAction, withRegenerate, onFieldInput, onRegenerateField = null },
  ) {
    for (const fieldDef of fields) {
      const control = this.#createTextControl({
        id: `${idPrefix}${fieldDef.name}`,
        value: cardValues[fieldDef.name],
        disabled,
        multiline: !fieldDef.single,
        rows: CampaignBuilderModal.#Defaults.CompactRows,
        onInput: (nextValue) => {
          onFieldInput(fieldDef.name, nextValue);
          this.#saveDraft();
        },
      });
      if (withRegenerate && typeof onRegenerateField === 'function') {
        const row = this.#documentRef.createElement(CampaignBuilderModal.#Tag.Div);
        row.className = CampaignBuilderModal.#Css.FieldRow;
        const fieldAction = `${CampaignBuilderModal.#Action.FieldPrefix}${fieldDef.name}`;
        const regenBtn = this.#createButton(CampaignBuilderModal.#Text.Regen, {
          id: `${CampaignBuilderModal.#Ids.CastRegenPrefix}${fieldDef.name}`,
          compact: true,
          disabled,
          busy: busyAction === fieldAction,
          busyLabel: CampaignBuilderModal.#Text.Regenerating,
          onClick: () => onRegenerateField(fieldDef.name),
        });
        row.append(control, regenBtn);
        const group = this.#createField(fieldDef.label, row);
        const labelEl = group.querySelector(CampaignBuilderModal.#Tag.Label);
        if (labelEl !== null) {
          labelEl.setAttribute(CampaignBuilderModal.#Attr.For, control.id);
        }
        container.append(group);
      } else {
        container.append(this.#createField(fieldDef.label, control));
      }
    }
  }

  /**
   * @param {HTMLElement} container
   * @param {Array<{role: string, text: string}>} turnsList
   * @param {boolean} isBusy
   * @returns {void}
   */
  #renderOpeningTurnComposer(container, turnsList, isBusy) {
    const hint = this.#documentRef.createElement(CampaignBuilderModal.#Tag.Paragraph);
    hint.className = CampaignBuilderModal.#Css.Hint;
    hint.textContent = CampaignBuilderModal.#Text.SpeakerSyntaxHint;
    container.append(hint);

    const addBar = this.#documentRef.createElement(CampaignBuilderModal.#Tag.Div);
    addBar.className = CampaignBuilderModal.#Css.HeaderActions;
    addBar.append(
      this.#createButton(CampaignBuilderModal.#Text.AddNarratorTurn, {
        id: CampaignBuilderModal.#Ids.AddNarratorTurnBtn,
        compact: true,
        disabled: isBusy,
        onClick: () => {
          turnsList.push({ role: CampaignBuilderModal.#TurnRole.Assistant, text: CampaignBuilderModal.#Empty });
          this.#saveDraft();
          this.#keepRender(`${CampaignBuilderModal.#Ids.TurnTextPrefix}${turnsList.length - 1}`);
        },
      }),
      this.#createButton(CampaignBuilderModal.#Text.AddPlayerTurn, {
        id: CampaignBuilderModal.#Ids.AddPlayerTurnBtn,
        compact: true,
        disabled: isBusy,
        onClick: () => {
          turnsList.push({ role: CampaignBuilderModal.#TurnRole.User, text: CampaignBuilderModal.#Empty });
          this.#saveDraft();
          this.#keepRender(`${CampaignBuilderModal.#Ids.TurnTextPrefix}${turnsList.length - 1}`);
        },
      }),
    );
    container.append(addBar);

    if (turnsList.length === 0) {
      const emptyNote = this.#documentRef.createElement(CampaignBuilderModal.#Tag.Paragraph);
      emptyNote.className = CampaignBuilderModal.#Css.Meta;
      emptyNote.textContent = CampaignBuilderModal.#Text.EmptyTurns;
      container.append(emptyNote);
      return;
    }

    const listEl = this.#documentRef.createElement(CampaignBuilderModal.#Tag.Div);
    listEl.className = CampaignBuilderModal.#Css.CardList;
    for (let turnIndex = 0; turnIndex < turnsList.length; turnIndex += 1) {
      const turnItem = turnsList[turnIndex];
      const card = this.#documentRef.createElement(CampaignBuilderModal.#Tag.Div);
      card.id = `${CampaignBuilderModal.#Ids.TurnCardPrefix}${turnIndex}`;
      card.className = CampaignBuilderModal.#Css.TurnCard;

      const cardTop = this.#documentRef.createElement(CampaignBuilderModal.#Tag.Div);
      cardTop.className = CampaignBuilderModal.#Css.ActionsSplit;

      const roleSelect = this.#createSelect({
        id: `${CampaignBuilderModal.#Ids.TurnRolePrefix}${turnIndex}`,
        value: turnItem.role,
        options: CampaignBuilderModal.#TurnRoleOptions,
        disabled: isBusy,
        onChange: (nextRole) => {
          turnItem.role = nextRole;
          this.#saveDraft();
          this.#keepRender(roleSelect.id);
        },
      });
      roleSelect.setAttribute(CampaignBuilderModal.#Attr.AriaLabel, `${CampaignBuilderModal.#Text.TurnRoleLabel} ${turnIndex + 1}`);

      const turnActions = this.#documentRef.createElement(CampaignBuilderModal.#Tag.Div);
      turnActions.className = CampaignBuilderModal.#Css.HeaderActions;
      turnActions.append(
        this.#createButton(CampaignBuilderModal.#Text.MoveUp, {
          id: `${CampaignBuilderModal.#Ids.TurnUpPrefix}${turnIndex}`,
          compact: true,
          disabled: isBusy || turnIndex === 0,
          onClick: () => {
            const swapped = turnsList[turnIndex - 1];
            turnsList[turnIndex - 1] = turnItem;
            turnsList[turnIndex] = swapped;
            this.#saveDraft();
            this.#keepRender(`${CampaignBuilderModal.#Ids.TurnUpPrefix}${turnIndex - 1}`);
          },
        }),
        this.#createButton(CampaignBuilderModal.#Text.MoveDown, {
          id: `${CampaignBuilderModal.#Ids.TurnDownPrefix}${turnIndex}`,
          compact: true,
          disabled: isBusy || turnIndex === turnsList.length - 1,
          onClick: () => {
            const swapped = turnsList[turnIndex + 1];
            turnsList[turnIndex + 1] = turnItem;
            turnsList[turnIndex] = swapped;
            this.#saveDraft();
            this.#keepRender(`${CampaignBuilderModal.#Ids.TurnDownPrefix}${turnIndex + 1}`);
          },
        }),
        this.#createButton(CampaignBuilderModal.#Text.Remove, {
          id: `${CampaignBuilderModal.#Ids.TurnRemovePrefix}${turnIndex}`,
          variant: CampaignBuilderModal.#ButtonVariant.Danger,
          disabled: isBusy,
          onClick: () => {
            turnsList.splice(turnIndex, 1);
            this.#saveDraft();
            this.#keepRender();
          },
        }),
      );

      cardTop.append(roleSelect, turnActions);

      const textArea = this.#createTextControl({
        id: `${CampaignBuilderModal.#Ids.TurnTextPrefix}${turnIndex}`,
        value: turnItem.text,
        disabled: isBusy,
        multiline: true,
        rows: CampaignBuilderModal.#Defaults.TextareaRows,
        placeholder: CampaignBuilderModal.#Text.TurnTextPlaceholder,
        onInput: (nextText) => {
          turnItem.text = nextText;
          this.#saveDraft();
        },
      });

      card.append(cardTop, textArea);
      listEl.append(card);
    }
    container.append(listEl);
  }

  /**
   * @param {HTMLElement} workspace
   * @param {{leftButtons: Array<HTMLButtonElement>, rightButtons: Array<HTMLButtonElement>}} config
   * @returns {void}
   */
  #appendStepFooter(workspace, { leftButtons, rightButtons }) {
    const footer = this.#documentRef.createElement(CampaignBuilderModal.#Tag.Div);
    footer.className = CampaignBuilderModal.#Css.Footer;

    if (leftButtons.length > 0) {
      const leftGroup = this.#documentRef.createElement(CampaignBuilderModal.#Tag.Div);
      leftGroup.className = CampaignBuilderModal.#Css.HeaderActions;
      leftGroup.append(...leftButtons);
      footer.append(leftGroup);
    }

    const rightGroup = this.#documentRef.createElement(CampaignBuilderModal.#Tag.Div);
    rightGroup.className = CampaignBuilderModal.#Css.FooterActions;
    rightGroup.append(...rightButtons);
    footer.append(rightGroup);

    workspace.append(footer);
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
    const isBusy = this.#isBusy();
    const isSolo = state.campaignType === CampaignBuilderModal.#CampaignType.Solo;

    const backdrop = this.#documentRef.createElement(CampaignBuilderModal.#Tag.Div);
    backdrop.className = CampaignBuilderModal.#Css.Backdrop;
    backdrop.addEventListener(CampaignBuilderModal.#Event.Click, (event) => {
      if (event.target === backdrop && !this.#isBusy() && !this.#isConfirmOpen()) {
        this.close();
      }
    });

    const card = this.#documentRef.createElement(CampaignBuilderModal.#Tag.Div);
    card.className = CampaignBuilderModal.#Css.Card;
    card.setAttribute(CampaignBuilderModal.#Attr.Role, CampaignBuilderModal.#Attr.Dialog);
    card.setAttribute(CampaignBuilderModal.#Attr.AriaModal, CampaignBuilderModal.#Attr.True);
    card.setAttribute(CampaignBuilderModal.#Attr.AriaLabelledBy, CampaignBuilderModal.#Ids.Title);

    const header = this.#documentRef.createElement(CampaignBuilderModal.#Tag.Div);
    header.className = CampaignBuilderModal.#Css.Header;

    const titleWrap = this.#documentRef.createElement(CampaignBuilderModal.#Tag.Div);
    const titleHeading = this.#documentRef.createElement(CampaignBuilderModal.#Tag.HeadingTwo);
    titleHeading.id = CampaignBuilderModal.#Ids.Title;
    titleHeading.className = CampaignBuilderModal.#Css.Title;
    titleHeading.textContent = CampaignBuilderModal.#Text.ModalTitle;

    const stepBadge = this.#documentRef.createElement(CampaignBuilderModal.#Tag.Span);
    stepBadge.id = CampaignBuilderModal.#Ids.StepIndicator;
    stepBadge.className = CampaignBuilderModal.#Css.Meta;
    stepBadge.textContent = `Step ${state.step} of ${CampaignBuilderModal.#Defaults.TotalSteps}`;
    titleWrap.append(titleHeading, stepBadge);

    const headerControls = this.#documentRef.createElement(CampaignBuilderModal.#Tag.Div);
    headerControls.className = CampaignBuilderModal.#Css.HeaderControls;

    const headerTypeSelect = this.#createSelect({
      id: CampaignBuilderModal.#Ids.CampaignTypeSelect,
      value: state.campaignType,
      options: CampaignBuilderModal.#CampaignTypeOptions,
      disabled: isBusy,
      onChange: (nextType) => {
        state.campaignType = nextType;
        state.errorMessage = CampaignBuilderModal.#Empty;
        this.#saveDraft();
        this.#keepRender(CampaignBuilderModal.#Ids.CampaignTypeSelect);
      },
    });
    headerTypeSelect.setAttribute(CampaignBuilderModal.#Attr.AriaLabel, CampaignBuilderModal.#Text.CampaignTypeLabel);

    const modelInput = this.#createTextControl({
      id: CampaignBuilderModal.#Ids.ModelOverrideInput,
      value: state.modelOverride,
      disabled: isBusy,
      placeholder: CampaignBuilderModal.#Text.ModelOverridePlaceholder,
      onInput: (nextModel) => {
        state.modelOverride = nextModel;
        this.#saveDraft();
      },
    });
    modelInput.setAttribute(CampaignBuilderModal.#Attr.AriaLabel, CampaignBuilderModal.#Text.ModelOverrideLabel);
    modelInput.setAttribute(CampaignBuilderModal.#Attr.List, CampaignBuilderModal.#Ids.ModelOverrideDatalist);

    const modelDatalist = this.#documentRef.createElement(CampaignBuilderModal.#Tag.Datalist);
    modelDatalist.id = CampaignBuilderModal.#Ids.ModelOverrideDatalist;
    for (const modelId of state.modelOptions) {
      const optionEl = this.#documentRef.createElement(CampaignBuilderModal.#Tag.Option);
      optionEl.value = modelId;
      modelDatalist.append(optionEl);
    }

    const confirmHost = this.#documentRef.createElement(CampaignBuilderModal.#Tag.Div);
    confirmHost.id = CampaignBuilderModal.#Ids.ConfirmHost;
    confirmHost.className = CampaignBuilderModal.#Css.ConfirmHost;
    this.#confirmHost = confirmHost;
    this.#confirmModal = new ConfirmModal({
      modalRoot: confirmHost,
      documentRef: this.#documentRef,
    });

    const resetBtn = this.#createButton(CampaignBuilderModal.#Text.ResetDraft, {
      id: CampaignBuilderModal.#Ids.ResetDraftBtn,
      variant: CampaignBuilderModal.#ButtonVariant.Danger,
      disabled: isBusy,
      onClick: () => {
        if (this.#isBusy() || this.#confirmModal === null) {
          return;
        }
        this.#confirmModal.open({
          title: CampaignBuilderModal.#Text.ResetConfirmTitle,
          message: CampaignBuilderModal.#Text.ResetConfirmMessage,
          confirmLabel: CampaignBuilderModal.#Text.ResetConfirmLabel,
          busyLabel: CampaignBuilderModal.#Text.ResetBusyLabel,
          onConfirm: () => {
            this.#resetToFreshDraft(CampaignBuilderModal.#Ids.PlotIdeaInput);
          },
        });
      },
    });

    const closeBtn = this.#createButton(CampaignBuilderModal.#Text.Close, {
      id: CampaignBuilderModal.#Ids.CloseBtn,
      variant: CampaignBuilderModal.#ButtonVariant.Ghost,
      disabled: isBusy,
      onClick: () => {
        if (!this.#isBusy()) {
          this.close();
        }
      },
    });

    headerControls.append(headerTypeSelect, modelInput, modelDatalist, resetBtn, closeBtn);
    header.append(titleWrap, headerControls);
    card.append(header);

    const stepBar = this.#documentRef.createElement(CampaignBuilderModal.#Tag.Div);
    stepBar.className = CampaignBuilderModal.#Css.Steps;
    for (const stepDef of CampaignBuilderModal.#Steps) {
      const isCurrent = state.step === stepDef.step;
      const isReachable = stepDef.step <= state.highestStep;
      const pillBtn = this.#documentRef.createElement(CampaignBuilderModal.#Tag.Button);
      pillBtn.id = `${CampaignBuilderModal.#Ids.StepPillPrefix}${stepDef.step}`;
      pillBtn.type = CampaignBuilderModal.#InputType.Button;
      pillBtn.className = isCurrent ? CampaignBuilderModal.#Css.StepPillActive : CampaignBuilderModal.#Css.StepPill;
      pillBtn.textContent = stepDef.label;
      pillBtn.disabled = isBusy || !isReachable;
      pillBtn.addEventListener(CampaignBuilderModal.#Event.Click, () => {
        if (!this.#isBusy() && stepDef.step <= state.highestStep) {
          this.#goToStep(stepDef.step);
        }
      });
      stepBar.append(pillBtn);
    }
    card.append(stepBar);

    if (state.pendingResumeDraft !== null) {
      const resumeBanner = this.#documentRef.createElement(CampaignBuilderModal.#Tag.Div);
      resumeBanner.id = CampaignBuilderModal.#Ids.ResumeBanner;
      resumeBanner.className = CampaignBuilderModal.#Css.ResumeBanner;

      const resumeMessage = this.#documentRef.createElement(CampaignBuilderModal.#Tag.Span);
      resumeMessage.textContent = CampaignBuilderModal.#Text.ResumePrompt;

      const resumeActions = this.#documentRef.createElement(CampaignBuilderModal.#Tag.Div);
      resumeActions.className = CampaignBuilderModal.#Css.HeaderActions;
      resumeActions.append(
        this.#createButton(CampaignBuilderModal.#Text.StartNew, {
          id: CampaignBuilderModal.#Ids.StartNewBtn,
          compact: true,
          disabled: isBusy,
          onClick: () => {
            this.#resetToFreshDraft(CampaignBuilderModal.#Ids.PlotIdeaInput);
          },
        }),
        this.#createButton(CampaignBuilderModal.#Text.ResumeDraft, {
          id: CampaignBuilderModal.#Ids.ResumeDraftBtn,
          variant: CampaignBuilderModal.#ButtonVariant.Primary,
          compact: true,
          disabled: isBusy,
          onClick: () => {
            const draft = state.pendingResumeDraft;
            if (draft === null) {
              return;
            }
            const rawStep = Number(draft.step);
            const step = Number.isInteger(rawStep) && rawStep >= CampaignBuilderModal.#Step.Scenario && rawStep <= CampaignBuilderModal.#Step.Opening
              ? rawStep
              : CampaignBuilderModal.#Step.Scenario;
            const rawHighest = Number(draft.highestStep);
            state.step = step;
            state.highestStep = Number.isInteger(rawHighest) && rawHighest >= step && rawHighest <= CampaignBuilderModal.#Step.Opening
              ? rawHighest
              : step;
            state.campaignType = draft.campaignType === CampaignBuilderModal.#CampaignType.Ensemble
              ? CampaignBuilderModal.#CampaignType.Ensemble
              : CampaignBuilderModal.#CampaignType.Solo;
            state.modelOverride = typeof draft.modelOverride === 'string' ? draft.modelOverride : CampaignBuilderModal.#Empty;
            state.pendingResumeDraft = null;
            state.errorMessage = CampaignBuilderModal.#Empty;

            if (draft.scenario && typeof draft.scenario === 'object') {
              state.scenario = {
                plotIdea: typeof draft.scenario.plotIdea === 'string' ? draft.scenario.plotIdea : CampaignBuilderModal.#Empty,
                hooksCount: typeof draft.scenario.hooksCount === 'string'
                  ? draft.scenario.hooksCount
                  : String(CampaignBuilderModal.#Defaults.HooksCount),
                title: typeof draft.scenario.title === 'string' ? draft.scenario.title : CampaignBuilderModal.#Empty,
                premise: typeof draft.scenario.premise === 'string' ? draft.scenario.premise : CampaignBuilderModal.#Empty,
                secretPremise: typeof draft.scenario.secretPremise === 'string' ? draft.scenario.secretPremise : CampaignBuilderModal.#Empty,
                styleNotes: typeof draft.scenario.styleNotes === 'string' ? draft.scenario.styleNotes : CampaignBuilderModal.#Empty,
                replyLength: CampaignBuilderModal.#ReplyLengthSet.has(draft.scenario.replyLength)
                  ? draft.scenario.replyLength
                  : CampaignBuilderModal.#ReplyLength.Detailed,
                prosePov: CampaignBuilderModal.#ProsePovSet.has(draft.scenario.prosePov)
                  ? draft.scenario.prosePov
                  : CampaignBuilderModal.#ProsePov.ThirdPerson,
                proseTense: CampaignBuilderModal.#ProseTenseSet.has(draft.scenario.proseTense)
                  ? draft.scenario.proseTense
                  : CampaignBuilderModal.#ProseTense.Past,
                contentCeiling: CampaignBuilderModal.#ContentCeilingSet.has(draft.scenario.contentCeiling)
                  ? draft.scenario.contentCeiling
                  : CampaignBuilderModal.#ContentCeiling.Sensual,
                refusalPolicy: CampaignBuilderModal.#RefusalPolicySet.has(draft.scenario.refusalPolicy)
                  ? draft.scenario.refusalPolicy
                  : CampaignBuilderModal.#RefusalPolicy.NonExplicitThenFallback,
                proseSample: typeof draft.scenario.proseSample === 'string'
                  ? draft.scenario.proseSample
                  : CampaignBuilderModal.#Empty,
                hooks: Array.isArray(draft.scenario.hooks)
                  ? draft.scenario.hooks.filter((hookItem) => typeof hookItem === 'string')
                  : [],
                generated: Boolean(draft.scenario.generated),
              };
            }

            state.playerIncluded = Boolean(draft.playerIncluded);
            state.playerGenerated = Boolean(draft.playerGenerated);
            state.playerNameHint = typeof draft.playerNameHint === 'string' ? draft.playerNameHint : CampaignBuilderModal.#Empty;
            state.playerConcept = typeof draft.playerConcept === 'string' ? draft.playerConcept : CampaignBuilderModal.#Empty;
            if (draft.player && typeof draft.player === 'object') {
              const extractedPlayer = CampaignBuilderModal.#extractCardFields(draft.player.card);
              state.player = {
                name: typeof draft.player.name === 'string' ? draft.player.name : CampaignBuilderModal.#Empty,
                slug: typeof draft.player.slug === 'string' ? draft.player.slug : CampaignBuilderModal.#Empty,
                aliasesText: typeof draft.player.aliasesText === 'string'
                  ? draft.player.aliasesText
                  : (Array.isArray(draft.player.aliases) ? draft.player.aliases.join(CampaignBuilderModal.#CommaSpace) : CampaignBuilderModal.#Empty),
                tier: CampaignBuilderModal.#Tier.Main,
                present: true,
                card: extractedPlayer.card,
                speechExamples: extractedPlayer.speechExamples,
                lorebookEntries: [],
              };
              state.playerSlugManual = state.player.slug.length > 0;
            }

            state.soloCastExpanded = Boolean(draft.soloCastExpanded);
            if (Array.isArray(draft.cast)) {
              state.cast = draft.cast
                .filter((member) => member !== null && typeof member === 'object')
                .map((member) => {
                  const extracted = CampaignBuilderModal.#extractCardFields(member.card);
                  return {
                    name: typeof member.name === 'string' ? member.name : CampaignBuilderModal.#Empty,
                    slug: typeof member.slug === 'string' ? member.slug : CampaignBuilderModal.#Empty,
                    aliasesText: typeof member.aliasesText === 'string'
                      ? member.aliasesText
                      : (Array.isArray(member.aliases) ? member.aliases.join(CampaignBuilderModal.#CommaSpace) : CampaignBuilderModal.#Empty),
                    tier: member.tier === CampaignBuilderModal.#Tier.Recurring
                      ? CampaignBuilderModal.#Tier.Recurring
                      : CampaignBuilderModal.#Tier.Main,
                    present: member.present !== false,
                    card: extracted.card,
                    speechExamples: extracted.speechExamples,
                    lorebookEntries: Array.isArray(member.lorebookEntries)
                      ? member.lorebookEntries
                        .filter((entry) => entry !== null && typeof entry === 'object')
                        .map((entry) => ({
                          kind: typeof entry.kind === 'string' ? entry.kind : CampaignBuilderModal.#StatusKind,
                          about: typeof entry.about === 'string' ? entry.about : null,
                          text: typeof entry.text === 'string' ? entry.text : CampaignBuilderModal.#Empty,
                        }))
                      : [],
                  };
                });
            }

            if (draft.encounterConfig && typeof draft.encounterConfig === 'object') {
              state.encounterConfig = CampaignBuilderModal.#normalizeConfigDraft(draft.encounterConfig);
            }
            state.encounterGenerated = Boolean(draft.encounterGenerated);
            state.encounterRegionPrompt = typeof draft.encounterRegionPrompt === 'string'
              ? draft.encounterRegionPrompt
              : CampaignBuilderModal.#Empty;

            if (Array.isArray(draft.glossary)) {
              state.glossary = draft.glossary
                .filter((entry) => entry !== null && typeof entry === 'object')
                .map((entry) => ({
                  term: typeof entry.term === 'string' ? entry.term : CampaignBuilderModal.#Empty,
                  category: GlossaryTab.normalizeCategory(entry.category),
                  aliases: Array.isArray(entry.aliases) ? entry.aliases.filter((aliasItem) => typeof aliasItem === 'string') : [],
                  definition: typeof entry.definition === 'string' ? entry.definition : CampaignBuilderModal.#Empty,
                  secretNotes: typeof entry.secretNotes === 'string' ? entry.secretNotes : CampaignBuilderModal.#Empty,
                  alwaysActive: Boolean(entry.alwaysActive),
                }));
              state.glossaryItemGuidance = state.glossary.map(() => CampaignBuilderModal.#Empty);
            }

            if (draft.opening && typeof draft.opening === 'object') {
              const modeValues = Object.values(CampaignBuilderModal.#OpeningMode);
              const restoredMode = modeValues.includes(draft.opening.mode)
                ? draft.opening.mode
                : CampaignBuilderModal.#OpeningMode.Automatic;
              const normalizeTurns = (rawTurns) => {
                if (!Array.isArray(rawTurns)) {
                  return [];
                }
                return rawTurns
                  .filter((turnItem) => turnItem !== null && typeof turnItem === 'object')
                  .map((turnItem) => ({
                    role: turnItem.role === CampaignBuilderModal.#TurnRole.User
                      ? CampaignBuilderModal.#TurnRole.User
                      : CampaignBuilderModal.#TurnRole.Assistant,
                    text: typeof turnItem.text === 'string' ? turnItem.text : CampaignBuilderModal.#Empty,
                  }));
              };
              state.opening = {
                location: typeof draft.opening.location === 'string' ? draft.opening.location : CampaignBuilderModal.#Empty,
                day: typeof draft.opening.day === 'string' || Number.isInteger(draft.opening.day)
                  ? String(draft.opening.day)
                  : String(CampaignBuilderModal.#Defaults.DefaultDay),
                timeLabel: TimeOfDayOptions.labelOrDefault(draft.opening.timeLabel),
                sceneType: draft.opening.sceneType === CampaignBuilderModal.#SceneType.Private
                  ? CampaignBuilderModal.#SceneType.Private
                  : CampaignBuilderModal.#SceneType.Public,
                mode: restoredMode,
                generated: Boolean(draft.opening.generated),
                automaticMessage: typeof draft.opening.automaticMessage === 'string'
                  ? draft.opening.automaticMessage
                  : CampaignBuilderModal.#Empty,
                playerTurns: normalizeTurns(draft.opening.playerTurns),
                assistedPrompt: typeof draft.opening.assistedPrompt === 'string'
                  ? draft.opening.assistedPrompt
                  : CampaignBuilderModal.#Empty,
                assistedDraft: typeof draft.opening.assistedDraft === 'string'
                  ? draft.opening.assistedDraft
                  : CampaignBuilderModal.#Empty,
                assistedTurns: normalizeTurns(draft.opening.assistedTurns),
                openingEncounterNpcs: Array.isArray(draft.opening.openingEncounterNpcs)
                  ? draft.opening.openingEncounterNpcs
                    .filter((npc) => npc !== null && typeof npc === 'object')
                    .map((npc) => CampaignBuilderModal.#normalizeNpcDraft(npc))
                  : [],
              };
            }
            this.#saveDraft();
            this.#keepRender();
          },
        }),
      );
      resumeBanner.append(resumeMessage, resumeActions);
      card.append(resumeBanner);
    }

    const layout = this.#documentRef.createElement(CampaignBuilderModal.#Tag.Div);
    layout.className = CampaignBuilderModal.#Css.Layout;

    const summaryDetails = this.#documentRef.createElement(CampaignBuilderModal.#Tag.Details);
    summaryDetails.id = CampaignBuilderModal.#Ids.SummaryDetails;
    summaryDetails.className = CampaignBuilderModal.#Css.SummaryPanel;
    summaryDetails.open = state.summaryOpen;
    summaryDetails.addEventListener(CampaignBuilderModal.#Event.Toggle, () => {
      state.summaryOpen = summaryDetails.open;
    });

    const summaryToggle = this.#documentRef.createElement(CampaignBuilderModal.#Tag.Summary);
    summaryToggle.className = CampaignBuilderModal.#Css.SectionTitle;
    summaryToggle.textContent = CampaignBuilderModal.#Text.AcceptedEntriesTitle;

    const summaryList = this.#documentRef.createElement(CampaignBuilderModal.#Tag.Div);
    summaryList.className = CampaignBuilderModal.#Css.SummaryList;

    const summaryItems = [
      {
        label: CampaignBuilderModal.#Text.SummaryScenario,
        detail: state.scenario.title.trim().length > 0
          ? `${state.scenario.title.trim()} (${state.campaignType})`
          : `${CampaignBuilderModal.#Text.NotSet} (${state.campaignType})`,
      },
      {
        label: CampaignBuilderModal.#Text.SummaryPlayer,
        detail: state.playerIncluded && state.player.name.trim().length > 0
          ? state.player.name.trim()
          : (state.highestStep > CampaignBuilderModal.#Step.Player ? CampaignBuilderModal.#Text.Skipped : CampaignBuilderModal.#Text.NotSet),
      },
      {
        label: CampaignBuilderModal.#Text.SummaryMainCast,
        detail: state.cast.length > 0
          ? `${state.cast.length}: ${state.cast.map((member) => member.name.trim() || member.slug).join(CampaignBuilderModal.#CommaSpace)}`
          : CampaignBuilderModal.#Text.SummaryZeroCast,
      },
      {
        label: CampaignBuilderModal.#Text.SummaryWorld,
        detail: `${CampaignBuilderModal.#Text.SummaryGlossaryPrefix}${state.glossary.length}${CampaignBuilderModal.#Text.SummaryForcedPrefix}${state.encounterConfig.forcedRelation.trim() || CampaignBuilderModal.#Text.SummaryNone}`,
      },
      {
        label: CampaignBuilderModal.#Text.SummaryOpening,
        detail: `${state.opening.mode}${CampaignBuilderModal.#Text.SummaryPipe}${state.opening.location.trim() || CampaignBuilderModal.#Text.NotSet}`,
      },
    ];

    for (const summaryEntry of summaryItems) {
      const box = this.#documentRef.createElement(CampaignBuilderModal.#Tag.Div);
      box.className = CampaignBuilderModal.#Css.SummaryItem;
      const boxTitle = this.#documentRef.createElement(CampaignBuilderModal.#Tag.Span);
      boxTitle.className = CampaignBuilderModal.#Css.FieldLabel;
      boxTitle.textContent = summaryEntry.label;
      const boxCopy = this.#documentRef.createElement(CampaignBuilderModal.#Tag.Span);
      boxCopy.className = CampaignBuilderModal.#Css.Meta;
      boxCopy.textContent = summaryEntry.detail;
      box.append(boxTitle, boxCopy);
      summaryList.append(box);
    }
    summaryDetails.append(summaryToggle, summaryList);

    const workspace = this.#documentRef.createElement(CampaignBuilderModal.#Tag.Div);
    workspace.className = CampaignBuilderModal.#Css.Workspace;

    if (state.errorMessage.length > 0) {
      const errorBox = AlertBanner.build({
        documentRef: this.#documentRef,
        message: state.errorMessage,
        className: CampaignBuilderModal.#Css.AlertDanger,
        isAlertRole: true,
        onDismiss: () => {
          state.errorMessage = CampaignBuilderModal.#Empty;
          this.#keepRender();
        },
      });
      errorBox.id = CampaignBuilderModal.#Ids.ErrorAlert;
      workspace.append(errorBox);
    }

    if (state.step === CampaignBuilderModal.#Step.Scenario) {
      const section = this.#documentRef.createElement(CampaignBuilderModal.#Tag.Div);
      section.className = CampaignBuilderModal.#Css.Section;

      const sectionTitle = this.#documentRef.createElement(CampaignBuilderModal.#Tag.HeadingThree);
      sectionTitle.className = CampaignBuilderModal.#Css.SectionTitle;
      sectionTitle.textContent = CampaignBuilderModal.#Text.ScenarioStepTitle;
      section.append(sectionTitle);

      const topGrid = this.#documentRef.createElement(CampaignBuilderModal.#Tag.Div);
      topGrid.className = CampaignBuilderModal.#Css.GridTwo;

      const stepTypeSelect = this.#createSelect({
        id: CampaignBuilderModal.#Ids.Step1TypeSelect,
        value: state.campaignType,
        options: CampaignBuilderModal.#CampaignTypeOptions,
        disabled: isBusy,
        onChange: (nextType) => {
          state.campaignType = nextType;
          state.errorMessage = CampaignBuilderModal.#Empty;
          this.#saveDraft();
          this.#keepRender(CampaignBuilderModal.#Ids.Step1TypeSelect);
        },
      });
      topGrid.append(this.#createField(CampaignBuilderModal.#Text.CampaignTypeLabel, stepTypeSelect));

      const hooksCountInput = this.#createTextControl({
        id: CampaignBuilderModal.#Ids.HooksCountInput,
        value: state.scenario.hooksCount,
        disabled: isBusy,
        type: CampaignBuilderModal.#InputType.Number,
        min: String(CampaignBuilderModal.#Defaults.MinHooks),
        max: String(CampaignBuilderModal.#Defaults.MaxHooks),
        step: String(CampaignBuilderModal.#Defaults.One),
        onInput: (nextValue) => {
          state.scenario.hooksCount = nextValue;
          this.#saveDraft();
        },
      });
      topGrid.append(this.#createField(CampaignBuilderModal.#Text.HooksCountLabel, hooksCountInput));
      section.append(topGrid);

      const plotIdeaInput = this.#createTextControl({
        id: CampaignBuilderModal.#Ids.PlotIdeaInput,
        value: state.scenario.plotIdea,
        disabled: isBusy,
        required: true,
        multiline: true,
        rows: CampaignBuilderModal.#Defaults.TextareaRows,
        placeholder: CampaignBuilderModal.#Text.PlotIdeaPlaceholder,
        onInput: (nextValue) => {
          state.scenario.plotIdea = nextValue;
          this.#saveDraft();
        },
      });
      section.append(this.#createField(CampaignBuilderModal.#Text.PlotIdeaLabel, plotIdeaInput, { required: true }));

      const genRow = this.#documentRef.createElement(CampaignBuilderModal.#Tag.Div);
      genRow.className = CampaignBuilderModal.#Css.ActionsEnd;
      genRow.append(
        this.#createButton(
          state.scenario.generated ? CampaignBuilderModal.#Text.Regenerate : CampaignBuilderModal.#Text.Generate,
          {
            id: CampaignBuilderModal.#Ids.GenerateScenarioBtn,
            variant: CampaignBuilderModal.#ButtonVariant.Secondary,
            disabled: isBusy,
            busy: state.busyAction === CampaignBuilderModal.#Action.Scenario,
            busyLabel: CampaignBuilderModal.#Text.Generating,
            onClick: async () => {
              const trimmedPlot = state.scenario.plotIdea.trim();
              if (trimmedPlot.length === 0) {
                state.errorMessage = CampaignBuilderModal.#Errors.PlotIdeaRequired;
                this.#keepRender(CampaignBuilderModal.#Ids.PlotIdeaInput);
                return;
              }
              const hooksCountText = state.scenario.hooksCount.trim();
              const hooksCount = Number.parseInt(hooksCountText, CampaignBuilderModal.#DecimalRadix);
              if (
                !CampaignBuilderModal.#Patterns.Digits.test(hooksCountText) ||
                !Number.isSafeInteger(hooksCount) ||
                hooksCount < CampaignBuilderModal.#Defaults.MinHooks ||
                hooksCount > CampaignBuilderModal.#Defaults.MaxHooks
              ) {
                state.errorMessage = CampaignBuilderModal.#Errors.HooksCountInvalid;
                this.#keepRender(CampaignBuilderModal.#Ids.HooksCountInput);
                return;
              }
              await this.#runAsyncTask(
                CampaignBuilderModal.#Action.Scenario,
                async (version) => {
                  const generated = await this.#callbacks.generateScenario({
                    campaignType: state.campaignType,
                    plotIdea: trimmedPlot,
                    hooksCount,
                    modelOverride: this.#getModelOverride(),
                  });
                  if (version !== this.#sessionVersion || this.#state !== state) {
                    return;
                  }
                  state.scenario.title = typeof generated.title === 'string' ? generated.title : CampaignBuilderModal.#Empty;
                  state.scenario.premise = typeof generated.premise === 'string' ? generated.premise : CampaignBuilderModal.#Empty;
                  state.scenario.secretPremise = typeof generated.secretPremise === 'string' ? generated.secretPremise : CampaignBuilderModal.#Empty;
                  state.scenario.styleNotes = typeof generated.styleNotes === 'string' ? generated.styleNotes : CampaignBuilderModal.#Empty;
                  state.scenario.hooks = Array.isArray(generated.hooks)
                    ? generated.hooks.filter((hookItem) => typeof hookItem === 'string')
                    : [];
                  state.scenario.generated = true;
                },
                CampaignBuilderModal.#Ids.ScenarioTitleInput,
              );
            },
          },
        ),
      );
      section.append(genRow);

      const titleInput = this.#createTextControl({
        id: CampaignBuilderModal.#Ids.ScenarioTitleInput,
        value: state.scenario.title,
        disabled: isBusy,
        required: true,
        placeholder: CampaignBuilderModal.#Text.TitlePlaceholder,
        onInput: (nextValue) => {
          state.scenario.title = nextValue;
          this.#saveDraft();
        },
      });
      section.append(this.#createField(CampaignBuilderModal.#Text.TitleLabel, titleInput, { required: true }));

      const premiseInput = this.#createTextControl({
        id: CampaignBuilderModal.#Ids.ScenarioPremiseInput,
        value: state.scenario.premise,
        disabled: isBusy,
        multiline: true,
        rows: CampaignBuilderModal.#Defaults.TextareaRows,
        placeholder: CampaignBuilderModal.#Text.PremisePlaceholder,
        onInput: (nextValue) => {
          state.scenario.premise = nextValue;
          this.#saveDraft();
        },
      });
      section.append(this.#createField(CampaignBuilderModal.#Text.PremiseLabel, premiseInput));

      const secretPremiseInput = this.#createTextControl({
        id: CampaignBuilderModal.#Ids.ScenarioSecretPremiseInput,
        value: state.scenario.secretPremise,
        disabled: isBusy,
        multiline: true,
        rows: CampaignBuilderModal.#Defaults.TextareaRows,
        placeholder: CampaignBuilderModal.#Text.SecretPremisePlaceholder,
        onInput: (nextValue) => {
          state.scenario.secretPremise = nextValue;
          this.#saveDraft();
        },
      });
      section.append(this.#createField(CampaignBuilderModal.#Text.SecretPremiseLabel, secretPremiseInput));

      const styleInput = this.#createTextControl({
        id: CampaignBuilderModal.#Ids.ScenarioStyleInput,
        value: state.scenario.styleNotes,
        disabled: isBusy,
        multiline: true,
        rows: CampaignBuilderModal.#Defaults.CompactRows,
        placeholder: CampaignBuilderModal.#Text.StyleNotesPlaceholder,
        onInput: (nextValue) => {
          state.scenario.styleNotes = nextValue;
          this.#saveDraft();
        },
      });
      section.append(this.#createField(CampaignBuilderModal.#Text.StyleNotesLabel, styleInput));

      const proseGrid = this.#documentRef.createElement(CampaignBuilderModal.#Tag.Div);
      proseGrid.className = CampaignBuilderModal.#Css.GridTwo;
      proseGrid.append(
        this.#createField(
          CampaignBuilderModal.#Text.ReplyLengthLabel,
          this.#createSelect({
            id: CampaignBuilderModal.#Ids.ScenarioReplyLengthSelect,
            value: state.scenario.replyLength,
            options: CampaignBuilderModal.#ReplyLengthOptions,
            disabled: isBusy,
            /**
             * @param {string} nextValue
             * @returns {void}
             */
            onChange: (nextValue) => {
              state.scenario.replyLength = nextValue;
              this.#saveDraft();
            },
          }),
        ),
        this.#createField(
          CampaignBuilderModal.#Text.ProsePovLabel,
          this.#createSelect({
            id: CampaignBuilderModal.#Ids.ScenarioProsePovSelect,
            value: state.scenario.prosePov,
            options: CampaignBuilderModal.#ProsePovOptions,
            disabled: isBusy,
            /**
             * @param {string} nextValue
             * @returns {void}
             */
            onChange: (nextValue) => {
              state.scenario.prosePov = nextValue;
              this.#saveDraft();
            },
          }),
        ),
        this.#createField(
          CampaignBuilderModal.#Text.ProseTenseLabel,
          this.#createSelect({
            id: CampaignBuilderModal.#Ids.ScenarioProseTenseSelect,
            value: state.scenario.proseTense,
            options: CampaignBuilderModal.#ProseTenseOptions,
            disabled: isBusy,
            /**
             * @param {string} nextValue
             * @returns {void}
             */
            onChange: (nextValue) => {
              state.scenario.proseTense = nextValue;
              this.#saveDraft();
            },
          }),
        ),
        this.#createField(
          CampaignBuilderModal.#Text.ContentCeilingLabel,
          this.#createSelect({
            id: CampaignBuilderModal.#Ids.ScenarioContentCeilingSelect,
            value: state.scenario.contentCeiling,
            options: CampaignBuilderModal.#ContentCeilingOptions,
            disabled: isBusy,
            /**
             * @param {string} nextValue
             * @returns {void}
             */
            onChange: (nextValue) => {
              state.scenario.contentCeiling = nextValue;
              this.#saveDraft();
            },
          }),
        ),
        this.#createField(
          CampaignBuilderModal.#Text.RefusalPolicyLabel,
          this.#createSelect({
            id: CampaignBuilderModal.#Ids.ScenarioRefusalPolicySelect,
            value: state.scenario.refusalPolicy,
            options: CampaignBuilderModal.#RefusalPolicyOptions,
            disabled: isBusy,
            /**
             * @param {string} nextValue
             * @returns {void}
             */
            onChange: (nextValue) => {
              state.scenario.refusalPolicy = nextValue;
              this.#saveDraft();
            },
          }),
        ),
      );
      section.append(proseGrid);

      const proseSampleInput = this.#createTextControl({
        id: CampaignBuilderModal.#Ids.ScenarioProseSampleInput,
        value: state.scenario.proseSample,
        disabled: isBusy,
        multiline: true,
        rows: CampaignBuilderModal.#Defaults.TextareaRows,
        maxLength: CampaignBuilderModal.#Defaults.MaxProseSampleLength,
        placeholder: CampaignBuilderModal.#Text.ProseSamplePlaceholder,
        /**
         * @param {string} nextValue
         * @returns {void}
         */
        onInput: (nextValue) => {
          state.scenario.proseSample = nextValue;
          this.#saveDraft();
        },
      });
      section.append(this.#createField(CampaignBuilderModal.#Text.ProseSampleLabel, proseSampleInput));

      const hooksGroup = this.#documentRef.createElement(CampaignBuilderModal.#Tag.Div);
      hooksGroup.className = CampaignBuilderModal.#Css.FieldGroup;
      const hooksLabel = this.#documentRef.createElement(CampaignBuilderModal.#Tag.Span);
      hooksLabel.className = CampaignBuilderModal.#Css.FieldLabel;
      hooksLabel.textContent = CampaignBuilderModal.#Text.HooksLabel;
      hooksGroup.append(hooksLabel);

      for (let hookIndex = 0; hookIndex < state.scenario.hooks.length; hookIndex += 1) {
        const hookRow = this.#documentRef.createElement(CampaignBuilderModal.#Tag.Div);
        hookRow.className = CampaignBuilderModal.#Css.HookRow;
        const hookInput = this.#createTextControl({
          id: `${CampaignBuilderModal.#Ids.HookInputPrefix}${hookIndex}`,
          value: state.scenario.hooks[hookIndex],
          disabled: isBusy,
          maxLength: CampaignBuilderModal.#Defaults.MaxHookTextLength,
          placeholder: CampaignBuilderModal.#Text.HookPlaceholder,
          onInput: (nextHook) => {
            state.scenario.hooks[hookIndex] = nextHook;
            this.#saveDraft();
          },
        });
        const removeHookBtn = this.#createButton(CampaignBuilderModal.#Text.Remove, {
          id: `${CampaignBuilderModal.#Ids.HookRemovePrefix}${hookIndex}`,
          variant: CampaignBuilderModal.#ButtonVariant.Danger,
          disabled: isBusy,
          onClick: () => {
            state.scenario.hooks.splice(hookIndex, 1);
            this.#saveDraft();
            this.#keepRender();
          },
        });
        hookRow.append(hookInput, removeHookBtn);
        hooksGroup.append(hookRow);
      }

      hooksGroup.append(
        this.#createButton(CampaignBuilderModal.#Text.AddHook, {
          id: CampaignBuilderModal.#Ids.AddHookBtn,
          compact: true,
          disabled: isBusy,
          onClick: () => {
            state.scenario.hooks.push(CampaignBuilderModal.#Empty);
            this.#saveDraft();
            this.#keepRender(`${CampaignBuilderModal.#Ids.HookInputPrefix}${state.scenario.hooks.length - 1}`);
          },
        }),
      );
      section.append(hooksGroup);
      workspace.append(section);

      this.#appendStepFooter(workspace, {
        leftButtons: [
          this.#createCancelButton(CampaignBuilderModal.#Ids.CancelBtn, isBusy),
        ],
        rightButtons: [
          this.#createButton(CampaignBuilderModal.#Text.AcceptAndNext, {
            id: CampaignBuilderModal.#Ids.Step1NextBtn,
            variant: CampaignBuilderModal.#ButtonVariant.Primary,
            disabled: isBusy,
            onClick: () => {
              if (state.scenario.title.trim().length === 0) {
                state.errorMessage = CampaignBuilderModal.#Errors.TitleRequired;
                this.#keepRender(CampaignBuilderModal.#Ids.ScenarioTitleInput);
                return;
              }
              const proseSampleCheck = CampaignBuilderModal.#validateProseSample(state.scenario.proseSample);
              if (!proseSampleCheck.ok) {
                state.errorMessage = proseSampleCheck.error;
                this.#keepRender(CampaignBuilderModal.#Ids.ScenarioProseSampleInput);
                return;
              }
              const hooksCheck = this.#validateScenarioHooks();
              if (!hooksCheck.ok) {
                state.errorMessage = hooksCheck.error;
                this.#keepRender(`${CampaignBuilderModal.#Ids.HookInputPrefix}${hooksCheck.invalidIndex}`);
                return;
              }
              this.#goToStep(CampaignBuilderModal.#Step.Player, CampaignBuilderModal.#Ids.PlayerNameHintInput);
            },
          }),
        ],
      });
    } else if (state.step === CampaignBuilderModal.#Step.Player) {
      const section = this.#documentRef.createElement(CampaignBuilderModal.#Tag.Div);
      section.className = CampaignBuilderModal.#Css.Section;

      const sectionTitle = this.#documentRef.createElement(CampaignBuilderModal.#Tag.HeadingThree);
      sectionTitle.className = CampaignBuilderModal.#Css.SectionTitle;
      sectionTitle.textContent = CampaignBuilderModal.#Text.PlayerStepTitle;
      section.append(sectionTitle);

      const hintInput = this.#createTextControl({
        id: CampaignBuilderModal.#Ids.PlayerNameHintInput,
        value: state.playerNameHint,
        disabled: isBusy,
        placeholder: CampaignBuilderModal.#Text.PlayerNameHintPlaceholder,
        onInput: (nextValue) => {
          state.playerNameHint = nextValue;
          this.#saveDraft();
        },
      });
      section.append(this.#createField(CampaignBuilderModal.#Text.PlayerNameHintLabel, hintInput));

      const conceptInput = this.#createTextControl({
        id: CampaignBuilderModal.#Ids.PlayerConceptInput,
        value: state.playerConcept,
        disabled: isBusy,
        multiline: true,
        rows: CampaignBuilderModal.#Defaults.CompactRows,
        placeholder: CampaignBuilderModal.#Text.PlayerConceptPlaceholder,
        onInput: (nextValue) => {
          state.playerConcept = nextValue;
          this.#saveDraft();
        },
      });
      section.append(this.#createField(CampaignBuilderModal.#Text.PlayerConceptLabel, conceptInput));

      const genRow = this.#documentRef.createElement(CampaignBuilderModal.#Tag.Div);
      genRow.className = CampaignBuilderModal.#Css.ActionsEnd;
      genRow.append(
        this.#createButton(
          state.playerGenerated
            ? CampaignBuilderModal.#Text.RegeneratePlayer
            : CampaignBuilderModal.#Text.GeneratePlayer,
          {
            id: CampaignBuilderModal.#Ids.GeneratePlayerBtn,
            disabled: isBusy,
            busy: state.busyAction === CampaignBuilderModal.#Action.Player,
            busyLabel: CampaignBuilderModal.#Text.Generating,
            onClick: async () => {
              await this.#runAsyncTask(
                CampaignBuilderModal.#Action.Player,
                async (version) => {
                  const generated = await this.#callbacks.generatePlayer({
                    scenario: this.#buildScenarioContext({ includeSecretPremise: true }),
                    nameHint: state.playerNameHint.trim(),
                    concept: state.playerConcept.trim(),
                    modelOverride: this.#getModelOverride(),
                  });
                  if (version !== this.#sessionVersion || this.#state !== state) {
                    return;
                  }
                  const extracted = CampaignBuilderModal.#extractCardFields(generated.card);
                  state.player = {
                    name: typeof generated.name === 'string' ? generated.name : CampaignBuilderModal.#Empty,
                    slug: typeof generated.slug === 'string' ? generated.slug : CampaignBuilderModal.#Empty,
                    aliasesText: Array.isArray(generated.aliases)
                      ? generated.aliases.join(CampaignBuilderModal.#CommaSpace)
                      : CampaignBuilderModal.#Empty,
                    tier: CampaignBuilderModal.#Tier.Main,
                    present: true,
                    card: extracted.card,
                    speechExamples: extracted.speechExamples,
                    lorebookEntries: [],
                  };
                  state.playerSlugManual = state.player.slug.length > 0;
                  state.playerIncluded = true;
                  state.playerGenerated = true;
                },
                CampaignBuilderModal.#Ids.PlayerNameInput,
              );
            },
          },
        ),
      );
      section.append(genRow);

      const identityRow = this.#documentRef.createElement(CampaignBuilderModal.#Tag.Div);
      identityRow.className = CampaignBuilderModal.#Css.GridTwo;

      const playerNameInput = this.#createTextControl({
        id: CampaignBuilderModal.#Ids.PlayerNameInput,
        value: state.player.name,
        disabled: isBusy,
        placeholder: CampaignBuilderModal.#Text.NamePlaceholder,
        onInput: (nextName) => {
          state.player.name = nextName;
          if (!state.playerSlugManual) {
            state.player.slug = CampaignBuilderModal.#normalizeSlug(nextName, CampaignBuilderModal.#Empty);
            playerSlugInput.value = state.player.slug;
          }
          if (nextName.trim().length > 0) {
            state.playerIncluded = true;
          }
          this.#saveDraft();
        },
      });

      const playerSlugInput = this.#createTextControl({
        id: CampaignBuilderModal.#Ids.PlayerSlugInput,
        value: state.player.slug,
        disabled: isBusy,
        placeholder: CampaignBuilderModal.#Text.SlugPlaceholder,
        onInput: (nextSlug) => {
          state.playerSlugManual = true;
          state.player.slug = nextSlug;
          this.#saveDraft();
        },
      });

      identityRow.append(
        this.#createField(CampaignBuilderModal.#Text.NameLabel, playerNameInput),
        this.#createField(CampaignBuilderModal.#Text.SlugLabel, playerSlugInput),
      );
      section.append(identityRow);

      const playerAliasesInput = this.#createTextControl({
        id: CampaignBuilderModal.#Ids.PlayerAliasesInput,
        value: state.player.aliasesText,
        disabled: isBusy,
        placeholder: CampaignBuilderModal.#Text.AliasesPlaceholder,
        onInput: (nextValue) => {
          state.player.aliasesText = nextValue;
          this.#saveDraft();
        },
      });
      section.append(this.#createField(CampaignBuilderModal.#Text.AliasesLabel, playerAliasesInput));

      this.#appendCardFieldInputs(section, {
        fields: CampaignBuilderModal.#PlayerCardFieldDefs,
        cardValues: state.player.card,
        idPrefix: CampaignBuilderModal.#Ids.PlayerCardPrefix,
        disabled: isBusy,
        busyAction: state.busyAction,
        withRegenerate: false,
        onFieldInput: (fieldName, nextValue) => {
          state.player.card[fieldName] = nextValue;
        },
      });

      workspace.append(section);

      this.#appendStepFooter(workspace, {
        leftButtons: [
          this.#createButton(CampaignBuilderModal.#Text.Back, {
            id: CampaignBuilderModal.#Ids.Step2BackBtn,
            disabled: isBusy,
            onClick: () => this.#goToStep(CampaignBuilderModal.#Step.Scenario, CampaignBuilderModal.#Ids.ScenarioTitleInput),
          }),
          this.#createButton(CampaignBuilderModal.#Text.Skip, {
            id: CampaignBuilderModal.#Ids.Step2SkipBtn,
            disabled: isBusy,
            onClick: () => {
              state.playerIncluded = false;
              state.playerGenerated = false;
              state.playerSlugManual = false;
              state.player = CampaignBuilderModal.#emptyCharacterDraft(CampaignBuilderModal.#Tier.Main);
              this.#goToStep(CampaignBuilderModal.#Step.Cast);
            },
          }),
        ],
        rightButtons: [
          this.#createButton(CampaignBuilderModal.#Text.AcceptAndNext, {
            id: CampaignBuilderModal.#Ids.Step2NextBtn,
            variant: CampaignBuilderModal.#ButtonVariant.Primary,
            disabled: isBusy,
            onClick: () => {
              const check = CampaignBuilderModal.#validateCharacterDraft(state.player, new Set());
              if (!check.ok) {
                state.errorMessage = check.error;
                this.#keepRender(CampaignBuilderModal.#Ids.PlayerNameInput);
                return;
              }
              state.player.name = check.name;
              state.player.slug = check.slug;
              state.playerIncluded = true;
              this.#goToStep(CampaignBuilderModal.#Step.Cast);
            },
          }),
        ],
      });
    } else if (state.step === CampaignBuilderModal.#Step.Cast) {
      const section = this.#documentRef.createElement(CampaignBuilderModal.#Tag.Div);
      section.className = CampaignBuilderModal.#Css.Section;

      const sectionTitle = this.#documentRef.createElement(CampaignBuilderModal.#Tag.HeadingThree);
      sectionTitle.className = CampaignBuilderModal.#Css.SectionTitle;
      sectionTitle.textContent = CampaignBuilderModal.#Text.CastStepTitle;
      section.append(sectionTitle);

      if (isSolo) {
        const noticeBox = this.#documentRef.createElement(CampaignBuilderModal.#Tag.Div);
        noticeBox.className = CampaignBuilderModal.#Css.AlertInfo;
        noticeBox.textContent = CampaignBuilderModal.#Text.SoloCastNotice;
        section.append(noticeBox);

        const soloBar = this.#documentRef.createElement(CampaignBuilderModal.#Tag.Div);
        soloBar.className = CampaignBuilderModal.#Css.ActionsSplit;
        soloBar.append(
          this.#createButton(
            state.soloCastExpanded
              ? CampaignBuilderModal.#Text.HideOptionalCast
              : CampaignBuilderModal.#Text.AddOptionalCast,
            {
              id: state.soloCastExpanded
                ? CampaignBuilderModal.#Ids.CastCollapseBtn
                : CampaignBuilderModal.#Ids.CastExpandBtn,
              compact: true,
              disabled: isBusy,
              onClick: () => {
                state.soloCastExpanded = !state.soloCastExpanded;
                this.#saveDraft();
                this.#keepRender();
              },
            },
          ),
        );
        section.append(soloBar);
      }

      if (!isSolo || state.soloCastExpanded) {
        const listHeading = this.#documentRef.createElement(CampaignBuilderModal.#Tag.Span);
        listHeading.className = CampaignBuilderModal.#Css.FieldLabel;
        listHeading.textContent = `${CampaignBuilderModal.#Text.AcceptedCastTitle} (${state.cast.length})`;
        section.append(listHeading);

        if (state.cast.length === 0) {
          const emptyCast = this.#documentRef.createElement(CampaignBuilderModal.#Tag.Paragraph);
          emptyCast.className = CampaignBuilderModal.#Css.Meta;
          emptyCast.textContent = CampaignBuilderModal.#Text.EmptyCast;
          section.append(emptyCast);
        } else {
          const castListEl = this.#documentRef.createElement(CampaignBuilderModal.#Tag.Div);
          castListEl.id = CampaignBuilderModal.#Ids.CastList;
          castListEl.className = CampaignBuilderModal.#Css.CardList;
          for (let castIndex = 0; castIndex < state.cast.length; castIndex += 1) {
            const member = state.cast[castIndex];
            const memberCard = this.#documentRef.createElement(CampaignBuilderModal.#Tag.Div);
            memberCard.id = `${CampaignBuilderModal.#Ids.CastCardPrefix}${castIndex}`;
            memberCard.className = CampaignBuilderModal.#Css.CastCard;

            const cardTop = this.#documentRef.createElement(CampaignBuilderModal.#Tag.Div);
            cardTop.className = CampaignBuilderModal.#Css.ActionsSplit;

            const titleSpan = this.#documentRef.createElement(CampaignBuilderModal.#Tag.Span);
            titleSpan.className = CampaignBuilderModal.#Css.ItemTitle;
            titleSpan.textContent = `${member.name} (@${member.slug})`;

            const badges = this.#documentRef.createElement(CampaignBuilderModal.#Tag.Div);
            badges.className = CampaignBuilderModal.#Css.HeaderActions;
            const tierBadge = this.#documentRef.createElement(CampaignBuilderModal.#Tag.Span);
            tierBadge.className = CampaignBuilderModal.#Css.TagPill;
            tierBadge.textContent = member.tier;
            const presentBadge = this.#documentRef.createElement(CampaignBuilderModal.#Tag.Span);
            presentBadge.className = CampaignBuilderModal.#Css.TagPill;
            presentBadge.textContent = member.present
              ? CampaignBuilderModal.#Text.PresentTag
              : CampaignBuilderModal.#Text.OffstageTag;
            badges.append(tierBadge, presentBadge);
            cardTop.append(titleSpan, badges);

            const cardActions = this.#documentRef.createElement(CampaignBuilderModal.#Tag.Div);
            cardActions.className = CampaignBuilderModal.#Css.ActionsEnd;
            cardActions.append(
              this.#createButton(CampaignBuilderModal.#Text.Edit, {
                id: `${CampaignBuilderModal.#Ids.CastEditPrefix}${castIndex}`,
                compact: true,
                disabled: isBusy,
                onClick: () => {
                  const extracted = CampaignBuilderModal.#extractCardFields(member.card);
                  extracted.speechExamples = [...member.speechExamples];
                  state.editingCastIndex = castIndex;
                  state.castSlugManual = true;
                  state.castDraft = {
                    name: member.name,
                    slug: member.slug,
                    aliasesText: member.aliasesText,
                    tier: member.tier,
                    present: member.present,
                    card: extracted.card,
                    speechExamples: extracted.speechExamples,
                    lorebookEntries: member.lorebookEntries.map((entry) => ({ ...entry })),
                  };
                  this.#keepRender(CampaignBuilderModal.#Ids.CastNameInput);
                },
              }),
              this.#createButton(CampaignBuilderModal.#Text.Remove, {
                id: `${CampaignBuilderModal.#Ids.CastRemovePrefix}${castIndex}`,
                variant: CampaignBuilderModal.#ButtonVariant.Danger,
                disabled: isBusy,
                onClick: () => {
                  state.cast.splice(castIndex, 1);
                  if (state.editingCastIndex === castIndex) {
                    state.editingCastIndex = null;
                    state.castDraft = CampaignBuilderModal.#emptyCharacterDraft(CampaignBuilderModal.#Tier.Main);
                  } else if (state.editingCastIndex !== null && state.editingCastIndex > castIndex) {
                    state.editingCastIndex -= 1;
                  }
                  this.#saveDraft();
                  this.#keepRender();
                },
              }),
            );
            memberCard.append(cardTop, cardActions);
            castListEl.append(memberCard);
          }
          section.append(castListEl);
        }

        const genGrid = this.#documentRef.createElement(CampaignBuilderModal.#Tag.Div);
        genGrid.className = CampaignBuilderModal.#Css.GridTwo;

        const castConceptInput = this.#createTextControl({
          id: CampaignBuilderModal.#Ids.CastConceptInput,
          value: state.castConcept,
          disabled: isBusy,
          multiline: true,
          rows: CampaignBuilderModal.#Defaults.CompactRows,
          placeholder: CampaignBuilderModal.#Text.CastConceptPlaceholder,
          onInput: (nextValue) => {
            state.castConcept = nextValue;
          },
        });
        const castTierGenSelect = this.#createSelect({
          id: CampaignBuilderModal.#Ids.CastTierGenerateSelect,
          value: state.castGenerateTier,
          options: CampaignBuilderModal.#TierOptions,
          disabled: isBusy,
          onChange: (nextTier) => {
            state.castGenerateTier = nextTier;
            state.castDraft.tier = nextTier;
          },
        });
        genGrid.append(
          this.#createField(CampaignBuilderModal.#Text.CastConceptLabel, castConceptInput),
          this.#createField(CampaignBuilderModal.#Text.TierLabel, castTierGenSelect),
        );
        section.append(genGrid);

        const genCastRow = this.#documentRef.createElement(CampaignBuilderModal.#Tag.Div);
        genCastRow.className = CampaignBuilderModal.#Css.ActionsEnd;
        genCastRow.append(
          this.#createButton(
            state.castGenerated
              ? CampaignBuilderModal.#Text.RegenerateCharacter
              : CampaignBuilderModal.#Text.GenerateCharacter,
            {
              id: CampaignBuilderModal.#Ids.GenerateCastBtn,
              disabled: isBusy,
              busy: state.busyAction === CampaignBuilderModal.#Action.Character,
              busyLabel: CampaignBuilderModal.#Text.Generating,
              onClick: async () => {
                await this.#runAsyncTask(
                  CampaignBuilderModal.#Action.Character,
                  async (version) => {
                    const generated = await this.#callbacks.generateCharacter({
                      scenario: this.#buildScenarioContext(),
                      player: this.#buildPlayerContext(),
                      existingCast: this.#buildCastContext(state.editingCastIndex),
                      concept: state.castConcept.trim(),
                      tier: state.castGenerateTier,
                      modelOverride: this.#getModelOverride(),
                    });
                    if (version !== this.#sessionVersion || this.#state !== state) {
                      return;
                    }
                    const extracted = CampaignBuilderModal.#extractCardFields(generated.card);
                    state.castDraft = {
                      name: typeof generated.name === 'string' ? generated.name : CampaignBuilderModal.#Empty,
                      slug: typeof generated.slug === 'string' ? generated.slug : CampaignBuilderModal.#Empty,
                      aliasesText: Array.isArray(generated.aliases)
                        ? generated.aliases.join(CampaignBuilderModal.#CommaSpace)
                        : CampaignBuilderModal.#Empty,
                      tier: generated.tier === CampaignBuilderModal.#Tier.Recurring
                        ? CampaignBuilderModal.#Tier.Recurring
                        : CampaignBuilderModal.#Tier.Main,
                      present: true,
                      card: extracted.card,
                      speechExamples: extracted.speechExamples,
                      lorebookEntries: Array.isArray(generated.lorebookEntries)
                        ? generated.lorebookEntries.map((entry) => ({
                          kind: entry.kind,
                          about: entry.about ?? null,
                          text: entry.text,
                        }))
                        : [],
                    };
                    state.castSlugManual = state.castDraft.slug.length > 0;
                    state.castGenerated = true;
                  },
                  CampaignBuilderModal.#Ids.CastNameInput,
                );
              },
            },
          ),
        );
        section.append(genCastRow);

        const castIdentityGrid = this.#documentRef.createElement(CampaignBuilderModal.#Tag.Div);
        castIdentityGrid.className = CampaignBuilderModal.#Css.GridTwo;

        const castNameInput = this.#createTextControl({
          id: CampaignBuilderModal.#Ids.CastNameInput,
          value: state.castDraft.name,
          disabled: isBusy,
          required: true,
          placeholder: CampaignBuilderModal.#Text.NamePlaceholder,
          onInput: (nextName) => {
            state.castDraft.name = nextName;
            if (!state.castSlugManual) {
              state.castDraft.slug = CampaignBuilderModal.#normalizeSlug(nextName, CampaignBuilderModal.#Empty);
              castSlugInput.value = state.castDraft.slug;
            }
          },
        });

        const castSlugInput = this.#createTextControl({
          id: CampaignBuilderModal.#Ids.CastSlugInput,
          value: state.castDraft.slug,
          disabled: isBusy,
          required: true,
          placeholder: CampaignBuilderModal.#Text.SlugPlaceholder,
          onInput: (nextSlug) => {
            state.castSlugManual = true;
            state.castDraft.slug = nextSlug;
          },
        });

        castIdentityGrid.append(
          this.#createField(CampaignBuilderModal.#Text.NameLabel, castNameInput, { required: true }),
          this.#createField(CampaignBuilderModal.#Text.SlugLabel, castSlugInput, { required: true }),
        );
        section.append(castIdentityGrid);

        const castMetaGrid = this.#documentRef.createElement(CampaignBuilderModal.#Tag.Div);
        castMetaGrid.className = CampaignBuilderModal.#Css.GridTwo;

        const castAliasesInput = this.#createTextControl({
          id: CampaignBuilderModal.#Ids.CastAliasesInput,
          value: state.castDraft.aliasesText,
          disabled: isBusy,
          placeholder: CampaignBuilderModal.#Text.AliasesPlaceholder,
          onInput: (nextAliases) => {
            state.castDraft.aliasesText = nextAliases;
          },
        });
        const castTierSelect = this.#createSelect({
          id: CampaignBuilderModal.#Ids.CastTierSelect,
          value: state.castDraft.tier,
          options: CampaignBuilderModal.#TierOptions,
          disabled: isBusy,
          onChange: (nextTier) => {
            state.castDraft.tier = nextTier;
          },
        });
        castMetaGrid.append(
          this.#createField(CampaignBuilderModal.#Text.AliasesLabel, castAliasesInput),
          this.#createField(CampaignBuilderModal.#Text.TierLabel, castTierSelect),
        );
        section.append(castMetaGrid);

        section.append(
          this.#createCheckboxRow({
            id: CampaignBuilderModal.#Ids.CastPresentCheckbox,
            label: CampaignBuilderModal.#Text.PresentLabel,
            checked: state.castDraft.present,
            disabled: isBusy,
            onChange: (checked) => {
              state.castDraft.present = checked;
            },
          }),
        );

        const buildCastDraftPayload = () => ({
          name: state.castDraft.name.trim(),
          slug: state.castDraft.slug.trim(),
          aliases: CampaignBuilderModal.#parseAliases(state.castDraft.aliasesText),
          tier: state.castDraft.tier,
          card: CampaignBuilderModal.#buildCardPayload(state.castDraft.card, state.castDraft.speechExamples),
        });

        this.#appendCardFieldInputs(section, {
          fields: CampaignBuilderModal.#CardFieldDefs,
          cardValues: state.castDraft.card,
          idPrefix: CampaignBuilderModal.#Ids.CastCardFieldPrefix,
          disabled: isBusy,
          busyAction: state.busyAction,
          withRegenerate: true,
          onFieldInput: (fieldName, nextValue) => {
            state.castDraft.card[fieldName] = nextValue;
          },
          onRegenerateField: async (fieldName) => {
            await this.#runAsyncTask(
              `${CampaignBuilderModal.#Action.FieldPrefix}${fieldName}`,
              async (version) => {
                const regenerated = await this.#callbacks.regenerateCharacterField({
                  scenario: this.#buildScenarioContext(),
                  player: this.#buildPlayerContext(),
                  characterDraft: buildCastDraftPayload(),
                  fieldName,
                  guidance: CampaignBuilderModal.#Empty,
                  modelOverride: this.#getModelOverride(),
                });
                if (version !== this.#sessionVersion || this.#state !== state) {
                  return;
                }
                state.castDraft.card[fieldName] = typeof regenerated.value === 'string'
                  ? regenerated.value
                  : CampaignBuilderModal.#Empty;
              },
              `${CampaignBuilderModal.#Ids.CastCardFieldPrefix}${fieldName}`,
            );
          },
        });

        const examplesGroup = this.#documentRef.createElement(CampaignBuilderModal.#Tag.Div);
        examplesGroup.className = CampaignBuilderModal.#Css.FieldGroup;
        const examplesHeader = this.#documentRef.createElement(CampaignBuilderModal.#Tag.Div);
        examplesHeader.className = CampaignBuilderModal.#Css.ActionsSplit;
        const examplesLabel = this.#documentRef.createElement(CampaignBuilderModal.#Tag.Span);
        examplesLabel.className = CampaignBuilderModal.#Css.FieldLabel;
        examplesLabel.textContent = CampaignBuilderModal.#Text.SpeechExamplesLabel;
        const regenExampleBtn = this.#createButton(CampaignBuilderModal.#Text.Regen, {
          id: CampaignBuilderModal.#Ids.CastRegenExampleBtn,
          compact: true,
          disabled: isBusy,
          busy: state.busyAction === CampaignBuilderModal.#Action.SpeechExample,
          busyLabel: CampaignBuilderModal.#Text.Regenerating,
          onClick: async () => {
            await this.#runAsyncTask(
              CampaignBuilderModal.#Action.SpeechExample,
              async (version) => {
                const regenerated = await this.#callbacks.regenerateCharacterField({
                  scenario: this.#buildScenarioContext(),
                  player: this.#buildPlayerContext(),
                  characterDraft: buildCastDraftPayload(),
                  fieldName: CampaignBuilderModal.#SpeechExampleField,
                  guidance: CampaignBuilderModal.#Empty,
                  modelOverride: this.#getModelOverride(),
                });
                if (version !== this.#sessionVersion || this.#state !== state) {
                  return;
                }
                const nextExample = typeof regenerated.value === 'string' ? regenerated.value : CampaignBuilderModal.#Empty;
                if (nextExample.length > 0) {
                  if (state.castDraft.speechExamples.length === 0) {
                    state.castDraft.speechExamples.push(nextExample);
                  } else {
                    state.castDraft.speechExamples[0] = nextExample;
                  }
                }
              },
              CampaignBuilderModal.#Ids.CastRegenExampleBtn,
            );
          },
        });
        examplesHeader.append(examplesLabel, regenExampleBtn);
        examplesGroup.append(examplesHeader);

        for (let exIndex = 0; exIndex < state.castDraft.speechExamples.length; exIndex += 1) {
          const exRow = this.#documentRef.createElement(CampaignBuilderModal.#Tag.Div);
          exRow.className = CampaignBuilderModal.#Css.HookRow;
          const exInput = this.#createTextControl({
            id: `${CampaignBuilderModal.#Ids.CastExampleInputPrefix}${exIndex}`,
            value: state.castDraft.speechExamples[exIndex],
            disabled: isBusy,
            placeholder: CampaignBuilderModal.#Text.SpeechExamplePlaceholder,
            onInput: (nextVal) => {
              state.castDraft.speechExamples[exIndex] = nextVal;
            },
          });
          const exRemoveBtn = this.#createButton(CampaignBuilderModal.#Text.Remove, {
            id: `${CampaignBuilderModal.#Ids.CastExampleRemovePrefix}${exIndex}`,
            variant: CampaignBuilderModal.#ButtonVariant.Danger,
            disabled: isBusy,
            onClick: () => {
              state.castDraft.speechExamples.splice(exIndex, 1);
              this.#keepRender();
            },
          });
          exRow.append(exInput, exRemoveBtn);
          examplesGroup.append(exRow);
        }
        examplesGroup.append(
          this.#createButton(CampaignBuilderModal.#Text.AddExample, {
            id: CampaignBuilderModal.#Ids.CastExampleAddBtn,
            compact: true,
            disabled: isBusy,
            onClick: () => {
              state.castDraft.speechExamples.push(CampaignBuilderModal.#Empty);
              this.#keepRender(`${CampaignBuilderModal.#Ids.CastExampleInputPrefix}${state.castDraft.speechExamples.length - 1}`);
            },
          }),
        );
        section.append(examplesGroup);

        const loreGroup = this.#documentRef.createElement(CampaignBuilderModal.#Tag.Div);
        loreGroup.className = CampaignBuilderModal.#Css.FieldGroup;
        const loreHeading = this.#documentRef.createElement(CampaignBuilderModal.#Tag.Span);
        loreHeading.className = CampaignBuilderModal.#Css.FieldLabel;
        loreHeading.textContent = `${CampaignBuilderModal.#Text.LorebookLabel} (${state.castDraft.lorebookEntries.length})`;
        loreGroup.append(loreHeading);

        if (state.castDraft.lorebookEntries.length > 0) {
          const loreList = this.#documentRef.createElement(CampaignBuilderModal.#Tag.Div);
          loreList.id = CampaignBuilderModal.#Ids.CastLoreList;
          loreList.className = CampaignBuilderModal.#Css.CardList;
          for (let loreIndex = 0; loreIndex < state.castDraft.lorebookEntries.length; loreIndex += 1) {
            const loreItem = state.castDraft.lorebookEntries[loreIndex];
            const loreRow = this.#documentRef.createElement(CampaignBuilderModal.#Tag.Div);
            loreRow.className = CampaignBuilderModal.#Css.HookRow;
            const loreCopy = this.#documentRef.createElement(CampaignBuilderModal.#Tag.Span);
            loreCopy.className = CampaignBuilderModal.#Css.Copy;
            const aboutPrefix = loreItem.kind === CampaignBuilderModal.#RelationshipKind && loreItem.about
              ? `[${loreItem.kind}: ${loreItem.about}] `
              : `[${loreItem.kind}] `;
            loreCopy.textContent = `${aboutPrefix}${loreItem.text}`;
            const loreRemoveBtn = this.#createButton(CampaignBuilderModal.#Text.Remove, {
              id: `${CampaignBuilderModal.#Ids.CastLoreRemovePrefix}${loreIndex}`,
              variant: CampaignBuilderModal.#ButtonVariant.Danger,
              disabled: isBusy,
              onClick: () => {
                state.castDraft.lorebookEntries.splice(loreIndex, 1);
                this.#keepRender();
              },
            });
            loreRow.append(loreCopy, loreRemoveBtn);
            loreList.append(loreRow);
          }
          loreGroup.append(loreList);
        }

        const loreFormGrid = this.#documentRef.createElement(CampaignBuilderModal.#Tag.Div);
        loreFormGrid.className = CampaignBuilderModal.#Css.GridTwo;
        const loreKindSelect = this.#createSelect({
          id: CampaignBuilderModal.#Ids.CastLoreKindSelect,
          value: state.castLoreDraft.kind,
          options: CampaignBuilderModal.#LorebookKinds,
          disabled: isBusy,
          onChange: (nextKind) => {
            state.castLoreDraft.kind = nextKind;
            this.#keepRender(CampaignBuilderModal.#Ids.CastLoreKindSelect);
          },
        });
        loreFormGrid.append(this.#createField(CampaignBuilderModal.#Text.LorebookKindLabel, loreKindSelect));

        if (state.castLoreDraft.kind === CampaignBuilderModal.#RelationshipKind) {
          const loreAboutInput = this.#createTextControl({
            id: CampaignBuilderModal.#Ids.CastLoreAboutInput,
            value: state.castLoreDraft.about,
            disabled: isBusy,
            placeholder: CampaignBuilderModal.#Text.LorebookAboutPlaceholder,
            onInput: (nextAbout) => {
              state.castLoreDraft.about = nextAbout;
            },
          });
          loreFormGrid.append(this.#createField(CampaignBuilderModal.#Text.LorebookAboutLabel, loreAboutInput));
        }
        loreGroup.append(loreFormGrid);

        const loreTextRow = this.#documentRef.createElement(CampaignBuilderModal.#Tag.Div);
        loreTextRow.className = CampaignBuilderModal.#Css.HookRow;
        const loreTextInput = this.#createTextControl({
          id: CampaignBuilderModal.#Ids.CastLoreTextInput,
          value: state.castLoreDraft.text,
          disabled: isBusy,
          placeholder: CampaignBuilderModal.#Text.LorebookTextPlaceholder,
          onInput: (nextText) => {
            state.castLoreDraft.text = nextText;
          },
        });
        const loreAddBtn = this.#createButton(CampaignBuilderModal.#Text.AddLorebookEntry, {
          id: CampaignBuilderModal.#Ids.CastLoreAddBtn,
          compact: true,
          disabled: isBusy,
          onClick: () => {
            const cleanText = state.castLoreDraft.text.trim();
            if (cleanText.length === 0) {
              state.errorMessage = CampaignBuilderModal.#Errors.LorebookTextRequired;
              this.#keepRender(CampaignBuilderModal.#Ids.CastLoreTextInput);
              return;
            }
            if (
              Array.from(cleanText).length > CampaignBuilderModal.#Defaults.MaxLorebookTextLength ||
              CampaignBuilderModal.#Patterns.SingleLineForbidden.test(cleanText)
            ) {
              state.errorMessage = CampaignBuilderModal.#Errors.LorebookTextInvalid;
              this.#keepRender(CampaignBuilderModal.#Ids.CastLoreTextInput);
              return;
            }
            let cleanAbout = null;
            if (state.castLoreDraft.kind === CampaignBuilderModal.#RelationshipKind) {
              cleanAbout = state.castLoreDraft.about.trim();
              if (cleanAbout.length === 0) {
                state.errorMessage = CampaignBuilderModal.#Errors.LorebookAboutRequired;
                this.#keepRender(CampaignBuilderModal.#Ids.CastLoreAboutInput);
                return;
              }
              if (
                Array.from(cleanAbout).length > CampaignBuilderModal.#Defaults.MaxLorebookAboutLength ||
                CampaignBuilderModal.#Patterns.SingleLineForbidden.test(cleanAbout)
              ) {
                state.errorMessage = CampaignBuilderModal.#Errors.LorebookAboutInvalid;
                this.#keepRender(CampaignBuilderModal.#Ids.CastLoreAboutInput);
                return;
              }
              if (!CampaignBuilderModal.#Patterns.NameChar.test(cleanAbout)) {
                state.errorMessage = CampaignBuilderModal.#Errors.LorebookAboutNeedsName;
                this.#keepRender(CampaignBuilderModal.#Ids.CastLoreAboutInput);
                return;
              }
              const foldedAbout = cleanAbout.toLowerCase();
              if (
                state.castDraft.lorebookEntries.some(
                  (entry) =>
                    entry.kind === CampaignBuilderModal.#RelationshipKind &&
                    typeof entry.about === 'string' &&
                    entry.about.trim().toLowerCase() === foldedAbout,
                )
              ) {
                state.errorMessage = CampaignBuilderModal.#Errors.LorebookDuplicateRelationship;
                this.#keepRender(CampaignBuilderModal.#Ids.CastLoreAboutInput);
                return;
              }
            } else if (
              state.castLoreDraft.kind === CampaignBuilderModal.#StatusKind &&
              state.castDraft.lorebookEntries.some((entry) => entry.kind === CampaignBuilderModal.#StatusKind)
            ) {
              state.errorMessage = CampaignBuilderModal.#Errors.LorebookDuplicateStatus;
              this.#keepRender(CampaignBuilderModal.#Ids.CastLoreKindSelect);
              return;
            }
            state.castDraft.lorebookEntries.push({
              kind: state.castLoreDraft.kind,
              about: cleanAbout,
              text: cleanText,
            });
            state.castLoreDraft.about = CampaignBuilderModal.#Empty;
            state.castLoreDraft.text = CampaignBuilderModal.#Empty;
            state.errorMessage = CampaignBuilderModal.#Empty;
            this.#keepRender(CampaignBuilderModal.#Ids.CastLoreTextInput);
          },
        });
        loreTextRow.append(loreTextInput, loreAddBtn);
        loreGroup.append(loreTextRow);
        section.append(loreGroup);

        const acceptCastRow = this.#documentRef.createElement(CampaignBuilderModal.#Tag.Div);
        acceptCastRow.className = CampaignBuilderModal.#Css.ActionsEnd;
        if (state.editingCastIndex !== null) {
          acceptCastRow.append(
            this.#createButton(CampaignBuilderModal.#Text.ClearDraft, {
              id: CampaignBuilderModal.#Ids.CastClearBtn,
              disabled: isBusy,
              onClick: () => {
                state.editingCastIndex = null;
                state.castSlugManual = false;
                state.castDraft = CampaignBuilderModal.#emptyCharacterDraft(CampaignBuilderModal.#Tier.Main);
                this.#keepRender();
              },
            }),
          );
        }
        acceptCastRow.append(
          this.#createButton(
            state.editingCastIndex !== null
              ? CampaignBuilderModal.#Text.UpdateCharacter
              : CampaignBuilderModal.#Text.AcceptCharacter,
            {
              id: CampaignBuilderModal.#Ids.CastAcceptBtn,
              variant: CampaignBuilderModal.#ButtonVariant.Secondary,
              disabled: isBusy,
              onClick: () => {
                const takenSlugs = new Set();
                if (state.playerIncluded && state.player.slug.trim().length > 0) {
                  takenSlugs.add(state.player.slug.trim());
                }
                for (let idx = 0; idx < state.cast.length; idx += 1) {
                  if (idx !== state.editingCastIndex) {
                    takenSlugs.add(state.cast[idx].slug.trim());
                  }
                }
                const check = CampaignBuilderModal.#validateCharacterDraft(state.castDraft, takenSlugs);
                if (!check.ok) {
                  state.errorMessage = check.error;
                  this.#keepRender(CampaignBuilderModal.#Ids.CastNameInput);
                  return;
                }
                const savedMember = {
                  name: check.name,
                  slug: check.slug,
                  aliasesText: state.castDraft.aliasesText,
                  tier: state.castDraft.tier,
                  present: Boolean(state.castDraft.present),
                  card: { ...state.castDraft.card },
                  speechExamples: [...state.castDraft.speechExamples],
                  lorebookEntries: state.castDraft.lorebookEntries.map((entry) => ({ ...entry })),
                };
                if (state.editingCastIndex !== null) {
                  state.cast[state.editingCastIndex] = savedMember;
                  state.editingCastIndex = null;
                } else {
                  state.cast.push(savedMember);
                }
                state.castSlugManual = false;
                state.castGenerated = false;
                state.castConcept = CampaignBuilderModal.#Empty;
                state.castDraft = CampaignBuilderModal.#emptyCharacterDraft(state.castGenerateTier);
                state.errorMessage = CampaignBuilderModal.#Empty;
                this.#saveDraft();
                this.#keepRender(CampaignBuilderModal.#Ids.CastConceptInput);
              },
            },
          ),
        );
        section.append(acceptCastRow);
      }

      workspace.append(section);

      const step3RightButtons = [];
      if (isSolo && !state.soloCastExpanded) {
        step3RightButtons.push(
          this.#createButton(CampaignBuilderModal.#Text.SkipAndContinue, {
            id: CampaignBuilderModal.#Ids.CastSkipBtn,
            variant: CampaignBuilderModal.#ButtonVariant.Primary,
            disabled: isBusy,
            onClick: () => {
              state.cast = [];
              this.#goToStep(CampaignBuilderModal.#Step.World, CampaignBuilderModal.#Ids.ForcedRelationInput);
            },
          }),
        );
      } else {
        if (isSolo) {
          step3RightButtons.push(
            this.#createButton(CampaignBuilderModal.#Text.SkipAndContinue, {
              id: CampaignBuilderModal.#Ids.CastSkipBtn,
              disabled: isBusy,
              onClick: () => {
                state.cast = [];
                this.#goToStep(CampaignBuilderModal.#Step.World, CampaignBuilderModal.#Ids.ForcedRelationInput);
              },
            }),
          );
        }
        step3RightButtons.push(
          this.#createButton(CampaignBuilderModal.#Text.Continue, {
            id: CampaignBuilderModal.#Ids.Step3NextBtn,
            variant: CampaignBuilderModal.#ButtonVariant.Primary,
            disabled: isBusy,
            onClick: () => {
              this.#goToStep(CampaignBuilderModal.#Step.World, CampaignBuilderModal.#Ids.ForcedRelationInput);
            },
          }),
        );
      }

      this.#appendStepFooter(workspace, {
        leftButtons: [
          this.#createButton(CampaignBuilderModal.#Text.Back, {
            id: CampaignBuilderModal.#Ids.Step3BackBtn,
            disabled: isBusy,
            onClick: () => this.#goToStep(CampaignBuilderModal.#Step.Player, CampaignBuilderModal.#Ids.PlayerNameHintInput),
          }),
        ],
        rightButtons: step3RightButtons,
      });
    } else if (state.step === CampaignBuilderModal.#Step.World) {
      const encounterSection = this.#documentRef.createElement(CampaignBuilderModal.#Tag.Div);
      encounterSection.className = CampaignBuilderModal.#Css.Section;

      const encHeader = this.#documentRef.createElement(CampaignBuilderModal.#Tag.Div);
      encHeader.className = CampaignBuilderModal.#Css.SectionHeader;
      const encTitle = this.#documentRef.createElement(CampaignBuilderModal.#Tag.HeadingThree);
      encTitle.className = CampaignBuilderModal.#Css.SectionTitle;
      encTitle.textContent = CampaignBuilderModal.#Text.EncounterSectionTitle;
      encHeader.append(
        encTitle,
        this.#createButton(
          state.encounterGenerated
            ? CampaignBuilderModal.#Text.RegenerateFromScenario
            : CampaignBuilderModal.#Text.GenerateFromScenario,
          {
            id: CampaignBuilderModal.#Ids.GenerateEncounterBtn,
            compact: true,
            disabled: isBusy,
            busy: state.busyAction === CampaignBuilderModal.#Action.Encounter,
            busyLabel: CampaignBuilderModal.#Text.Generating,
            onClick: async () => {
              const configCheck = this.#validateAndBuildEncounterConfig();
              await this.#runAsyncTask(
                CampaignBuilderModal.#Action.Encounter,
                async (version) => {
                  const generated = await this.#callbacks.generateEncounterConfig({
                    scenario: this.#buildScenarioContext(),
                    player: this.#buildPlayerContext(),
                    cast: this.#buildCastContext(),
                    regionPrompt: state.encounterRegionPrompt.trim(),
                    currentConfig: configCheck.ok ? configCheck.config : null,
                    modelOverride: this.#getModelOverride(),
                  });
                  if (version !== this.#sessionVersion || this.#state !== state) {
                    return;
                  }
                  const previousTable = state.encounterConfig.encounterTable;
                  const nextDraft = CampaignBuilderModal.#normalizeConfigDraft(generated);
                  if (!CampaignBuilderModal.#parseEncounterTable(generated?.encounterTable).ok) {
                    nextDraft.encounterTable = previousTable;
                  }
                  state.encounterConfig = nextDraft;
                  state.encounterGenerated = true;
                },
                CampaignBuilderModal.#Ids.ForcedRelationInput,
              );
            },
          },
        ),
      );
      encounterSection.append(encHeader);

      const regionPromptInput = this.#createTextControl({
        id: CampaignBuilderModal.#Ids.EncounterRegionPromptInput,
        value: state.encounterRegionPrompt,
        disabled: isBusy,
        placeholder: CampaignBuilderModal.#Text.RegionPromptPlaceholder,
        onInput: (nextValue) => {
          state.encounterRegionPrompt = nextValue;
          this.#saveDraft();
        },
      });
      encounterSection.append(this.#createField(CampaignBuilderModal.#Text.RegionPromptLabel, regionPromptInput));

      const forcedInput = this.#createTextControl({
        id: CampaignBuilderModal.#Ids.ForcedRelationInput,
        value: state.encounterConfig.forcedRelation,
        disabled: isBusy,
        placeholder: CampaignBuilderModal.#Text.ForcedRelationPlaceholder,
        onInput: (nextValue) => {
          state.encounterConfig.forcedRelation = nextValue;
          this.#saveDraft();
        },
      });
      const forcedField = this.#createField(CampaignBuilderModal.#Text.ForcedRelationLabel, forcedInput);

      const presetRow = this.#documentRef.createElement(CampaignBuilderModal.#Tag.Div);
      presetRow.className = CampaignBuilderModal.#Css.PresetRow;
      const trimmedForced = state.encounterConfig.forcedRelation.trim();
      for (let presetIdx = 0; presetIdx < CampaignBuilderModal.#ForcedRelationPresets.length; presetIdx += 1) {
        const presetText = CampaignBuilderModal.#ForcedRelationPresets[presetIdx];
        const presetBtn = this.#documentRef.createElement(CampaignBuilderModal.#Tag.Button);
        presetBtn.id = `${CampaignBuilderModal.#Ids.ForcedPresetPrefix}${presetIdx}`;
        presetBtn.type = CampaignBuilderModal.#InputType.Button;
        presetBtn.className = trimmedForced === presetText
          ? CampaignBuilderModal.#Css.PresetChipActive
          : CampaignBuilderModal.#Css.PresetChip;
        presetBtn.textContent = presetText;
        presetBtn.disabled = isBusy;
        presetBtn.addEventListener(CampaignBuilderModal.#Event.Click, () => {
          state.encounterConfig.forcedRelation = presetText;
          this.#saveDraft();
          this.#keepRender(presetBtn.id);
        });
        presetRow.append(presetBtn);
      }
      const clearForcedBtn = this.#documentRef.createElement(CampaignBuilderModal.#Tag.Button);
      clearForcedBtn.id = CampaignBuilderModal.#Ids.ForcedClearBtn;
      clearForcedBtn.type = CampaignBuilderModal.#InputType.Button;
      clearForcedBtn.className = CampaignBuilderModal.#Css.PresetChip;
      clearForcedBtn.textContent = CampaignBuilderModal.#Text.Clear;
      clearForcedBtn.disabled = isBusy;
      clearForcedBtn.addEventListener(CampaignBuilderModal.#Event.Click, () => {
        state.encounterConfig.forcedRelation = CampaignBuilderModal.#Empty;
        this.#saveDraft();
        this.#keepRender(CampaignBuilderModal.#Ids.ForcedRelationInput);
      });
      presetRow.append(clearForcedBtn);
      forcedField.append(presetRow);
      encounterSection.append(forcedField);

      const groupGrid = this.#documentRef.createElement(CampaignBuilderModal.#Tag.Div);
      groupGrid.className = CampaignBuilderModal.#Css.GridTwo;
      groupGrid.append(
        this.#createField(
          CampaignBuilderModal.#Text.GroupMinLabel,
          this.#createTextControl({
            id: CampaignBuilderModal.#Ids.GroupMinInput,
            value: state.encounterConfig.groupSizeMin,
            disabled: isBusy,
            type: CampaignBuilderModal.#InputType.Number,
            min: String(CampaignBuilderModal.#Defaults.MinGroupSize),
            max: String(CampaignBuilderModal.#Defaults.MaxGroupSize),
            step: String(CampaignBuilderModal.#Defaults.One),
            onInput: (nextVal) => {
              state.encounterConfig.groupSizeMin = nextVal;
              this.#saveDraft();
            },
          }),
        ),
        this.#createField(
          CampaignBuilderModal.#Text.GroupMaxLabel,
          this.#createTextControl({
            id: CampaignBuilderModal.#Ids.GroupMaxInput,
            value: state.encounterConfig.groupSizeMax,
            disabled: isBusy,
            type: CampaignBuilderModal.#InputType.Number,
            min: String(CampaignBuilderModal.#Defaults.MinGroupSize),
            max: String(CampaignBuilderModal.#Defaults.MaxGroupSize),
            step: String(CampaignBuilderModal.#Defaults.One),
            onInput: (nextVal) => {
              state.encounterConfig.groupSizeMax = nextVal;
              this.#saveDraft();
            },
          }),
        ),
      );
      encounterSection.append(groupGrid);

      const tableSection = CollapsibleSection.build({
        documentRef: this.#documentRef,
        id: CampaignBuilderModal.#Ids.TableSection,
        key: CampaignBuilderModal.#Ids.TableSectionKey,
        title: CampaignBuilderModal.#Text.TableSectionTitle,
        openKeys: this.#openKeys,
      });
      const tableHint = this.#documentRef.createElement(CampaignBuilderModal.#Tag.Paragraph);
      tableHint.className = CampaignBuilderModal.#Css.Hint;
      tableHint.textContent = CampaignBuilderModal.#Text.TableHint;
      tableSection.content.append(tableHint);

      for (const busyDef of CampaignBuilderModal.#BusyLevels) {
        const busyGroup = this.#documentRef.createElement(CampaignBuilderModal.#Tag.Div);
        busyGroup.className = CampaignBuilderModal.#Css.WeightedGroup;
        const busyHeading = this.#documentRef.createElement(CampaignBuilderModal.#Tag.Span);
        busyHeading.className = CampaignBuilderModal.#Css.FieldLabel;
        busyHeading.textContent = busyDef.label;
        busyGroup.append(busyHeading);

        const cellGrid = this.#documentRef.createElement(CampaignBuilderModal.#Tag.Div);
        cellGrid.className = CampaignBuilderModal.#Css.GridTwo;
        for (const cellDef of CampaignBuilderModal.#TableCells) {
          cellGrid.append(
            this.#createField(
              cellDef.label,
              this.#createTextControl({
                id: `${CampaignBuilderModal.#Ids.TableCellPrefix}${busyDef.key}${CampaignBuilderModal.#Hyphen}${cellDef.settingKey}${CampaignBuilderModal.#Hyphen}${cellDef.daylightKey}`,
                value: state.encounterConfig.encounterTable[busyDef.key][cellDef.settingKey][cellDef.daylightKey],
                disabled: isBusy,
                type: CampaignBuilderModal.#InputType.Number,
                min: String(CampaignBuilderModal.#Defaults.MinTableOdds),
                max: String(CampaignBuilderModal.#Defaults.MaxTableOdds),
                step: String(CampaignBuilderModal.#Defaults.One),
                onInput: (nextVal) => {
                  state.encounterConfig.encounterTable[busyDef.key][cellDef.settingKey][cellDef.daylightKey] = nextVal;
                  this.#saveDraft();
                },
              }),
            ),
          );
        }
        busyGroup.append(cellGrid);
        tableSection.content.append(busyGroup);
      }

      const tableActions = this.#documentRef.createElement(CampaignBuilderModal.#Tag.Div);
      tableActions.className = CampaignBuilderModal.#Css.ActionsEnd;
      tableActions.append(
        this.#createButton(CampaignBuilderModal.#Text.ResetTableToDefaults, {
          id: CampaignBuilderModal.#Ids.TableResetBtn,
          compact: true,
          disabled: isBusy,
          onClick: () => {
            state.encounterConfig.encounterTable = CampaignBuilderModal.#tableDraftFromSource(null);
            state.errorMessage = CampaignBuilderModal.#Empty;
            this.#saveDraft();
            this.#keepRender(CampaignBuilderModal.#Ids.TableResetBtn);
          },
        }),
      );
      tableSection.content.append(tableActions);
      encounterSection.append(tableSection.details);

      for (const groupDef of CampaignBuilderModal.#WeightedGroups) {
        const groupBox = this.#documentRef.createElement(CampaignBuilderModal.#Tag.Div);
        groupBox.className = CampaignBuilderModal.#Css.WeightedGroup;

        const groupHeader = this.#documentRef.createElement(CampaignBuilderModal.#Tag.Div);
        groupHeader.className = CampaignBuilderModal.#Css.ActionsSplit;
        const groupLabel = this.#documentRef.createElement(CampaignBuilderModal.#Tag.Span);
        groupLabel.className = CampaignBuilderModal.#Css.FieldLabel;
        groupLabel.textContent = groupDef.label;
        groupHeader.append(
          groupLabel,
          this.#createButton(groupDef.addLabel, {
            id: `${CampaignBuilderModal.#Ids.WeightedAddPrefix}${groupDef.key}`,
            compact: true,
            disabled: isBusy,
            onClick: () => {
              state.encounterConfig[groupDef.key].push({
                label: CampaignBuilderModal.#Empty,
                weight: String(CampaignBuilderModal.#Defaults.DefaultWeight),
              });
              this.#saveDraft();
              this.#keepRender(
                `${CampaignBuilderModal.#Ids.WeightedLabelPrefix}${groupDef.key}-${state.encounterConfig[groupDef.key].length - 1}`,
              );
            },
          }),
        );
        groupBox.append(groupHeader);

        const rows = state.encounterConfig[groupDef.key];
        for (let rowIndex = 0; rowIndex < rows.length; rowIndex += 1) {
          const rowItem = rows[rowIndex];
          const rowEl = this.#documentRef.createElement(CampaignBuilderModal.#Tag.Div);
          rowEl.className = CampaignBuilderModal.#Css.WeightedRow;

          const labelInput = this.#createTextControl({
            id: `${CampaignBuilderModal.#Ids.WeightedLabelPrefix}${groupDef.key}-${rowIndex}`,
            value: rowItem.label,
            disabled: isBusy,
            placeholder: CampaignBuilderModal.#Text.RowLabelPlaceholder,
            onInput: (nextLabel) => {
              rowItem.label = nextLabel;
              this.#saveDraft();
            },
          });
          const weightInput = this.#createTextControl({
            id: `${CampaignBuilderModal.#Ids.WeightedWeightPrefix}${groupDef.key}-${rowIndex}`,
            value: rowItem.weight,
            disabled: isBusy,
            type: CampaignBuilderModal.#InputType.Number,
            min: String(CampaignBuilderModal.#Defaults.MinWeight),
            max: String(CampaignBuilderModal.#Defaults.MaxWeight),
            step: String(CampaignBuilderModal.#Defaults.One),
            placeholder: CampaignBuilderModal.#Text.RowWeightPlaceholder,
            onInput: (nextWeight) => {
              rowItem.weight = nextWeight;
              this.#saveDraft();
            },
          });
          weightInput.className = CampaignBuilderModal.#Css.WeightInput;

          const removeBtn = this.#createButton(CampaignBuilderModal.#Text.Remove, {
            id: `${CampaignBuilderModal.#Ids.WeightedRemovePrefix}${groupDef.key}-${rowIndex}`,
            variant: CampaignBuilderModal.#ButtonVariant.Danger,
            disabled: isBusy,
            onClick: () => {
              rows.splice(rowIndex, 1);
              this.#saveDraft();
              this.#keepRender();
            },
          });
          rowEl.append(labelInput, weightInput, removeBtn);
          groupBox.append(rowEl);
        }
        encounterSection.append(groupBox);
      }

      encounterSection.append(
        this.#createField(
          CampaignBuilderModal.#Text.RegionNotesLabel,
          this.#createTextControl({
            id: CampaignBuilderModal.#Ids.RegionNotesInput,
            value: state.encounterConfig.regionNotes,
            disabled: isBusy,
            multiline: true,
            rows: CampaignBuilderModal.#Defaults.CompactRows,
            placeholder: CampaignBuilderModal.#Text.RegionNotesPlaceholder,
            onInput: (nextVal) => {
              state.encounterConfig.regionNotes = nextVal;
              this.#saveDraft();
            },
          }),
        ),
      );
      workspace.append(encounterSection);

      const glossarySection = this.#documentRef.createElement(CampaignBuilderModal.#Tag.Div);
      glossarySection.className = CampaignBuilderModal.#Css.Section;

      const glossaryTitle = this.#documentRef.createElement(CampaignBuilderModal.#Tag.HeadingThree);
      glossaryTitle.className = CampaignBuilderModal.#Css.SectionTitle;
      glossaryTitle.textContent = `${CampaignBuilderModal.#Text.GlossarySectionTitle} (${state.glossary.length})`;
      glossarySection.append(glossaryTitle);

      const genGlossaryGrid = this.#documentRef.createElement(CampaignBuilderModal.#Tag.Div);
      genGlossaryGrid.className = CampaignBuilderModal.#Css.GridTwo;
      genGlossaryGrid.append(
        this.#createField(
          CampaignBuilderModal.#Text.GuidanceLabel,
          this.#createTextControl({
            id: CampaignBuilderModal.#Ids.GlossaryGuidanceInput,
            value: state.glossaryGuidance,
            disabled: isBusy,
            placeholder: CampaignBuilderModal.#Text.GuidancePlaceholder,
            onInput: (nextVal) => {
              state.glossaryGuidance = nextVal;
            },
          }),
        ),
        this.#createField(
          CampaignBuilderModal.#Text.CountLabel,
          this.#createTextControl({
            id: CampaignBuilderModal.#Ids.GlossaryCountInput,
            value: state.glossaryCount,
            disabled: isBusy,
            type: CampaignBuilderModal.#InputType.Number,
            min: String(CampaignBuilderModal.#Defaults.MinGlossary),
            max: String(CampaignBuilderModal.#Defaults.MaxGlossary),
            step: String(CampaignBuilderModal.#Defaults.One),
            onInput: (nextVal) => {
              state.glossaryCount = nextVal;
            },
          }),
        ),
      );
      glossarySection.append(genGlossaryGrid);

      const genGlossaryBtnRow = this.#documentRef.createElement(CampaignBuilderModal.#Tag.Div);
      genGlossaryBtnRow.className = CampaignBuilderModal.#Css.ActionsEnd;
      genGlossaryBtnRow.append(
        this.#createButton(CampaignBuilderModal.#Text.GenerateGlossary, {
          id: CampaignBuilderModal.#Ids.GenerateGlossaryBtn,
          disabled: isBusy,
          busy: state.busyAction === CampaignBuilderModal.#Action.Glossary,
          busyLabel: CampaignBuilderModal.#Text.Generating,
          onClick: async () => {
            const countText = state.glossaryCount.trim();
            const countNum = Number.parseInt(countText, CampaignBuilderModal.#DecimalRadix);
            if (
              !CampaignBuilderModal.#Patterns.Digits.test(countText) ||
              !Number.isSafeInteger(countNum) ||
              countNum < CampaignBuilderModal.#Defaults.MinGlossary ||
              countNum > CampaignBuilderModal.#Defaults.MaxGlossary
            ) {
              state.errorMessage = CampaignBuilderModal.#Errors.GlossaryCountInvalid;
              this.#keepRender(CampaignBuilderModal.#Ids.GlossaryCountInput);
              return;
            }
            await this.#runAsyncTask(
              CampaignBuilderModal.#Action.Glossary,
              async (version) => {
                const generatedList = await this.#callbacks.generateGlossary({
                  scenario: this.#buildScenarioContext(),
                  player: this.#buildPlayerContext(),
                  cast: this.#buildCastContext(),
                  existingEntries: state.glossary.map((entry) => ({ ...entry })),
                  guidance: state.glossaryGuidance.trim(),
                  count: countNum,
                  modelOverride: this.#getModelOverride(),
                });
                if (version !== this.#sessionVersion || this.#state !== state) {
                  return;
                }
                const existingTerms = new Set(state.glossary.map((entry) => entry.term.trim().toLowerCase()));
                for (const item of generatedList) {
                  if (item === null || typeof item !== 'object' || typeof item.term !== 'string') {
                    continue;
                  }
                  const folded = item.term.trim().toLowerCase();
                  if (folded.length === 0 || existingTerms.has(folded)) {
                    continue;
                  }
                  existingTerms.add(folded);
                  state.glossary.push({
                    term: item.term.trim(),
                    category: GlossaryTab.normalizeCategory(item.category),
                    aliases: Array.isArray(item.aliases) ? item.aliases.filter((aliasVal) => typeof aliasVal === 'string') : [],
                    definition: typeof item.definition === 'string' ? item.definition.trim() : CampaignBuilderModal.#Empty,
                    secretNotes: typeof item.secretNotes === 'string' ? item.secretNotes.trim() : CampaignBuilderModal.#Empty,
                    alwaysActive: Boolean(item.alwaysActive),
                  });
                  state.glossaryItemGuidance.push(CampaignBuilderModal.#Empty);
                }
              },
              CampaignBuilderModal.#Ids.GenerateGlossaryBtn,
            );
          },
        }),
      );
      glossarySection.append(genGlossaryBtnRow);

      const addGlossaryCard = this.#documentRef.createElement(CampaignBuilderModal.#Tag.Div);
      addGlossaryCard.className = CampaignBuilderModal.#Css.CastCard;
      const addGlossaryTitle = this.#documentRef.createElement(CampaignBuilderModal.#Tag.Span);
      addGlossaryTitle.className = CampaignBuilderModal.#Css.FieldLabel;
      addGlossaryTitle.textContent = CampaignBuilderModal.#Text.AddGlossaryTitle;
      addGlossaryCard.append(addGlossaryTitle);

      const addTermGrid = this.#documentRef.createElement(CampaignBuilderModal.#Tag.Div);
      addTermGrid.className = CampaignBuilderModal.#Css.GridTwo;
      addTermGrid.append(
        this.#createField(
          CampaignBuilderModal.#Text.TermLabel,
          this.#createTextControl({
            id: CampaignBuilderModal.#Ids.GlossaryAddTermInput,
            value: state.glossaryAddDraft.term,
            disabled: isBusy,
            required: true,
            placeholder: CampaignBuilderModal.#Text.TermPlaceholder,
            onInput: (nextVal) => {
              state.glossaryAddDraft.term = nextVal;
            },
          }),
          { required: true },
        ),
        this.#createField(
          CampaignBuilderModal.#Text.AliasesLabel,
          this.#createTextControl({
            id: CampaignBuilderModal.#Ids.GlossaryAddAliasesInput,
            value: state.glossaryAddDraft.aliasesText,
            disabled: isBusy,
            placeholder: CampaignBuilderModal.#Text.AliasesPlaceholder,
            onInput: (nextVal) => {
              state.glossaryAddDraft.aliasesText = nextVal;
            },
          }),
        ),
      );
      addGlossaryCard.append(
        addTermGrid,
        this.#createField(
          CampaignBuilderModal.#Text.CategoryLabel,
          this.#createSelect({
            id: CampaignBuilderModal.#Ids.GlossaryAddCategorySelect,
            value: state.glossaryAddDraft.category,
            options: GlossaryTab.LoreCategoryOptions,
            disabled: isBusy,
            onChange: (nextCat) => {
              state.glossaryAddDraft.category = nextCat;
            },
          }),
        ),
        this.#createField(
          CampaignBuilderModal.#Text.DefinitionLabel,
          this.#createTextControl({
            id: CampaignBuilderModal.#Ids.GlossaryAddDefinitionInput,
            value: state.glossaryAddDraft.definition,
            disabled: isBusy,
            required: true,
            multiline: true,
            rows: CampaignBuilderModal.#Defaults.CompactRows,
            maxLength: CampaignBuilderModal.#Defaults.MaxGlossaryDefinitionLength,
            placeholder: CampaignBuilderModal.#Text.DefinitionPlaceholder,
            onInput: (nextVal) => {
              state.glossaryAddDraft.definition = nextVal;
            },
          }),
          { required: true },
        ),
        this.#createField(
          CampaignBuilderModal.#Text.SecretNotesLabel,
          this.#createTextControl({
            id: CampaignBuilderModal.#Ids.GlossaryAddSecretInput,
            value: state.glossaryAddDraft.secretNotes,
            disabled: isBusy,
            multiline: true,
            rows: CampaignBuilderModal.#Defaults.CompactRows,
            maxLength: CampaignBuilderModal.#Defaults.MaxGlossarySecretNotesLength,
            placeholder: CampaignBuilderModal.#Text.SecretNotesPlaceholder,
            onInput: (nextVal) => {
              state.glossaryAddDraft.secretNotes = nextVal;
            },
          }),
        ),
      );

      const addAlwaysRow = this.#documentRef.createElement(CampaignBuilderModal.#Tag.Div);
      addAlwaysRow.className = CampaignBuilderModal.#Css.ActionsSplit;
      const addAlwaysLabel = this.#createCheckboxRow({
        id: CampaignBuilderModal.#Ids.GlossaryAddAlwaysCheckbox,
        label: CampaignBuilderModal.#Text.AlwaysIncludeLabel,
        checked: state.glossaryAddDraft.alwaysActive,
        disabled: isBusy,
        onChange: (checked) => {
          state.glossaryAddDraft.alwaysActive = checked;
        },
      });

      addAlwaysRow.append(
        addAlwaysLabel,
        this.#createButton(CampaignBuilderModal.#Text.AddEntry, {
          id: CampaignBuilderModal.#Ids.GlossaryAddBtn,
          compact: true,
          disabled: isBusy,
          onClick: () => {
            const existingTerms = new Set(state.glossary.map((entry) => entry.term.trim().toLowerCase()));
            const check = CampaignBuilderModal.#validateGlossaryEntry(state.glossaryAddDraft, existingTerms);
            if (!check.ok) {
              state.errorMessage = check.error;
              this.#keepRender(CampaignBuilderModal.#Ids.GlossaryAddTermInput);
              return;
            }
            state.glossary.push(check.entry);
            state.glossaryItemGuidance.push(CampaignBuilderModal.#Empty);
            state.glossaryAddDraft = {
              term: CampaignBuilderModal.#Empty,
              category: GlossaryTab.DefaultLoreCategory,
              aliasesText: CampaignBuilderModal.#Empty,
              definition: CampaignBuilderModal.#Empty,
              secretNotes: CampaignBuilderModal.#Empty,
              alwaysActive: false,
            };
            state.errorMessage = CampaignBuilderModal.#Empty;
            this.#saveDraft();
            this.#keepRender(CampaignBuilderModal.#Ids.GlossaryAddTermInput);
          },
        }),
      );
      addGlossaryCard.append(addAlwaysRow);
      glossarySection.append(addGlossaryCard);

      if (state.glossary.length === 0) {
        const emptyGloss = this.#documentRef.createElement(CampaignBuilderModal.#Tag.Paragraph);
        emptyGloss.className = CampaignBuilderModal.#Css.Meta;
        emptyGloss.textContent = CampaignBuilderModal.#Text.EmptyGlossary;
        glossarySection.append(emptyGloss);
      } else {
        const glossList = this.#documentRef.createElement(CampaignBuilderModal.#Tag.Div);
        glossList.id = CampaignBuilderModal.#Ids.GlossaryList;
        glossList.className = CampaignBuilderModal.#Css.CardList;
        for (let glossIndex = 0; glossIndex < state.glossary.length; glossIndex += 1) {
          const entry = state.glossary[glossIndex];
          const cardBox = this.#documentRef.createElement(CampaignBuilderModal.#Tag.Div);
          cardBox.id = `${CampaignBuilderModal.#Ids.GlossaryCardPrefix}${glossIndex}`;
          cardBox.className = CampaignBuilderModal.#Css.CastCard;

          const entryGrid = this.#documentRef.createElement(CampaignBuilderModal.#Tag.Div);
          entryGrid.className = CampaignBuilderModal.#Css.GridTwo;
          entryGrid.append(
            this.#createField(
              CampaignBuilderModal.#Text.TermLabel,
              this.#createTextControl({
                id: `${CampaignBuilderModal.#Ids.GlossaryTermPrefix}${glossIndex}`,
                value: entry.term,
                disabled: isBusy,
                required: true,
                onInput: (nextTerm) => {
                  entry.term = nextTerm;
                  this.#saveDraft();
                },
              }),
              { required: true },
            ),
            this.#createField(
              CampaignBuilderModal.#Text.AliasesLabel,
              this.#createTextControl({
                id: `${CampaignBuilderModal.#Ids.GlossaryAliasesPrefix}${glossIndex}`,
                value: entry.aliases.join(CampaignBuilderModal.#CommaSpace),
                disabled: isBusy,
                onInput: (nextAliases) => {
                  entry.aliases = CampaignBuilderModal.#parseAliases(nextAliases);
                  this.#saveDraft();
                },
              }),
            ),
          );
          cardBox.append(
            entryGrid,
            this.#createField(
              CampaignBuilderModal.#Text.CategoryLabel,
              this.#createSelect({
                id: `${CampaignBuilderModal.#Ids.GlossaryCategoryPrefix}${glossIndex}`,
                value: GlossaryTab.normalizeCategory(entry.category),
                options: GlossaryTab.LoreCategoryOptions,
                disabled: isBusy,
                onChange: (nextCat) => {
                  entry.category = nextCat;
                  this.#saveDraft();
                },
              }),
            ),
            this.#createField(
              CampaignBuilderModal.#Text.DefinitionLabel,
              this.#createTextControl({
                id: `${CampaignBuilderModal.#Ids.GlossaryDefinitionPrefix}${glossIndex}`,
                value: entry.definition,
                disabled: isBusy,
                required: true,
                multiline: true,
                rows: CampaignBuilderModal.#Defaults.CompactRows,
                maxLength: CampaignBuilderModal.#Defaults.MaxGlossaryDefinitionLength,
                onInput: (nextDef) => {
                  entry.definition = nextDef;
                  this.#saveDraft();
                },
              }),
              { required: true },
            ),
            this.#createField(
              CampaignBuilderModal.#Text.SecretNotesLabel,
              this.#createTextControl({
                id: `${CampaignBuilderModal.#Ids.GlossarySecretPrefix}${glossIndex}`,
                value: typeof entry.secretNotes === 'string' ? entry.secretNotes : CampaignBuilderModal.#Empty,
                disabled: isBusy,
                multiline: true,
                rows: CampaignBuilderModal.#Defaults.CompactRows,
                maxLength: CampaignBuilderModal.#Defaults.MaxGlossarySecretNotesLength,
                placeholder: CampaignBuilderModal.#Text.SecretNotesPlaceholder,
                onInput: (nextSecret) => {
                  entry.secretNotes = nextSecret;
                  this.#saveDraft();
                },
              }),
            ),
          );

          cardBox.append(
            this.#createCheckboxRow({
              id: `${CampaignBuilderModal.#Ids.GlossaryAlwaysPrefix}${glossIndex}`,
              label: CampaignBuilderModal.#Text.AlwaysIncludeLabel,
              checked: entry.alwaysActive,
              disabled: isBusy,
              onChange: (checked) => {
                entry.alwaysActive = checked;
                this.#saveDraft();
              },
            }),
          );

          const itemControls = this.#documentRef.createElement(CampaignBuilderModal.#Tag.Div);
          itemControls.className = CampaignBuilderModal.#Css.HookRow;
          const itemGuidance = state.glossaryItemGuidance[glossIndex] ?? CampaignBuilderModal.#Empty;
          const guidanceInput = this.#createTextControl({
            id: `${CampaignBuilderModal.#Ids.GlossaryItemGuidancePrefix}${glossIndex}`,
            value: itemGuidance,
            disabled: isBusy,
            placeholder: CampaignBuilderModal.#Text.EntryGuidancePlaceholder,
            onInput: (nextGuide) => {
              state.glossaryItemGuidance[glossIndex] = nextGuide;
            },
          });

          const entryActionKey = `${CampaignBuilderModal.#Action.GlossaryEntryPrefix}${glossIndex}`;
          const regenBtn = this.#createButton(CampaignBuilderModal.#Text.Regenerate, {
            id: `${CampaignBuilderModal.#Ids.GlossaryRegenPrefix}${glossIndex}`,
            compact: true,
            disabled: isBusy,
            busy: state.busyAction === entryActionKey,
            busyLabel: CampaignBuilderModal.#Text.Regenerating,
            onClick: async () => {
              await this.#runAsyncTask(
                entryActionKey,
                async (version) => {
                  const otherEntries = state.glossary
                    .filter((candidate, idx) => idx !== glossIndex)
                    .map((candidate) => ({ ...candidate }));
                  const customGuidance = (state.glossaryItemGuidance[glossIndex] ?? CampaignBuilderModal.#Empty).trim();
                  const effectiveGuidance = customGuidance.length > 0
                    ? customGuidance
                    : `Replace or refine glossary entry for "${entry.term}": ${entry.definition}`;
                  const regeneratedList = await this.#callbacks.generateGlossary({
                    scenario: this.#buildScenarioContext(),
                    player: this.#buildPlayerContext(),
                    cast: this.#buildCastContext(),
                    existingEntries: otherEntries,
                    guidance: effectiveGuidance,
                    count: CampaignBuilderModal.#Defaults.One,
                    modelOverride: this.#getModelOverride(),
                  });
                  if (version !== this.#sessionVersion || this.#state !== state) {
                    return;
                  }
                  if (Array.isArray(regeneratedList) && regeneratedList.length > 0) {
                    const replacement = regeneratedList[0];
                    state.glossary[glossIndex] = {
                      term: typeof replacement.term === 'string' ? replacement.term.trim() : entry.term,
                      category: replacement.category !== undefined
                        ? GlossaryTab.normalizeCategory(replacement.category)
                        : GlossaryTab.normalizeCategory(entry.category),
                      aliases: Array.isArray(replacement.aliases)
                        ? replacement.aliases.filter((aliasVal) => typeof aliasVal === 'string')
                        : [],
                      definition: typeof replacement.definition === 'string' ? replacement.definition.trim() : entry.definition,
                      secretNotes: typeof replacement.secretNotes === 'string'
                        ? replacement.secretNotes.trim()
                        : (typeof entry.secretNotes === 'string' ? entry.secretNotes : CampaignBuilderModal.#Empty),
                      alwaysActive: Boolean(replacement.alwaysActive),
                    };
                  }
                },
                `${CampaignBuilderModal.#Ids.GlossaryTermPrefix}${glossIndex}`,
              );
            },
          });
          const removeBtn = this.#createButton(CampaignBuilderModal.#Text.Remove, {
            id: `${CampaignBuilderModal.#Ids.GlossaryRemovePrefix}${glossIndex}`,
            variant: CampaignBuilderModal.#ButtonVariant.Danger,
            disabled: isBusy,
            onClick: () => {
              state.glossary.splice(glossIndex, 1);
              state.glossaryItemGuidance.splice(glossIndex, 1);
              this.#saveDraft();
              this.#keepRender();
            },
          });
          itemControls.append(guidanceInput, regenBtn, removeBtn);
          cardBox.append(itemControls);
          glossList.append(cardBox);
        }
        glossarySection.append(glossList);
      }

      workspace.append(glossarySection);

      this.#appendStepFooter(workspace, {
        leftButtons: [
          this.#createButton(CampaignBuilderModal.#Text.Back, {
            id: CampaignBuilderModal.#Ids.Step4BackBtn,
            disabled: isBusy,
            onClick: () => this.#goToStep(CampaignBuilderModal.#Step.Cast),
          }),
        ],
        rightButtons: [
          this.#createButton(CampaignBuilderModal.#Text.AcceptAndNext, {
            id: CampaignBuilderModal.#Ids.Step4NextBtn,
            variant: CampaignBuilderModal.#ButtonVariant.Primary,
            disabled: isBusy,
            onClick: () => {
              const configCheck = this.#validateAndBuildEncounterConfig();
              if (!configCheck.ok) {
                state.errorMessage = configCheck.error;
                this.#keepRender(CampaignBuilderModal.#Ids.ForcedRelationInput);
                return;
              }
              const glossResult = this.#validateAndBuildGlossary();
              if (!glossResult.ok) {
                state.errorMessage = glossResult.error;
                this.#keepRender(`${CampaignBuilderModal.#Ids.GlossaryTermPrefix}${glossResult.invalidIndex}`);
                return;
              }
              state.glossary = glossResult.entries;
              this.#goToStep(CampaignBuilderModal.#Step.Opening, CampaignBuilderModal.#Ids.OpeningLocationInput);
            },
          }),
        ],
      });
    } else if (state.step === CampaignBuilderModal.#Step.Opening) {
      const section = this.#documentRef.createElement(CampaignBuilderModal.#Tag.Div);
      section.className = CampaignBuilderModal.#Css.Section;

      const sectionTitle = this.#documentRef.createElement(CampaignBuilderModal.#Tag.HeadingThree);
      sectionTitle.className = CampaignBuilderModal.#Css.SectionTitle;
      sectionTitle.textContent = CampaignBuilderModal.#Text.OpeningStepTitle;
      section.append(sectionTitle);

      const sceneGrid = this.#documentRef.createElement(CampaignBuilderModal.#Tag.Div);
      sceneGrid.className = CampaignBuilderModal.#Css.GridTwo;
      sceneGrid.append(
        this.#createField(
          CampaignBuilderModal.#Text.LocationLabel,
          this.#createTextControl({
            id: CampaignBuilderModal.#Ids.OpeningLocationInput,
            value: state.opening.location,
            disabled: isBusy,
            placeholder: CampaignBuilderModal.#Text.LocationPlaceholder,
            onInput: (nextVal) => {
              state.opening.location = nextVal;
              this.#saveDraft();
            },
          }),
        ),
        this.#createField(
          CampaignBuilderModal.#Text.DayLabel,
          this.#createTextControl({
            id: CampaignBuilderModal.#Ids.OpeningDayInput,
            value: state.opening.day,
            disabled: isBusy,
            required: true,
            type: CampaignBuilderModal.#InputType.Number,
            min: String(CampaignBuilderModal.#Defaults.One),
            step: String(CampaignBuilderModal.#Defaults.One),
            onInput: (nextVal) => {
              state.opening.day = nextVal;
              this.#saveDraft();
            },
          }),
          { required: true },
        ),
        this.#createField(
          CampaignBuilderModal.#Text.TimeLabel,
          this.#createSelect({
            id: CampaignBuilderModal.#Ids.OpeningTimeLabelInput,
            value: state.opening.timeLabel,
            options: CampaignBuilderModal.#TimeLabelOptions,
            disabled: isBusy,
            onChange: (nextTime) => {
              state.opening.timeLabel = nextTime;
              this.#saveDraft();
            },
          }),
        ),
        this.#createField(
          CampaignBuilderModal.#Text.VisibilityLabel,
          this.#createSelect({
            id: CampaignBuilderModal.#Ids.OpeningSceneTypeSelect,
            value: state.opening.sceneType,
            options: CampaignBuilderModal.#SceneTypeOptions,
            disabled: isBusy,
            onChange: (nextType) => {
              state.opening.sceneType = nextType;
              this.#saveDraft();
            },
          }),
        ),
      );
      section.append(sceneGrid);

      const modeGroup = this.#documentRef.createElement(CampaignBuilderModal.#Tag.Div);
      modeGroup.className = CampaignBuilderModal.#Css.FieldGroup;
      const modeLabel = this.#documentRef.createElement(CampaignBuilderModal.#Tag.Span);
      modeLabel.className = CampaignBuilderModal.#Css.FieldLabel;
      modeLabel.textContent = CampaignBuilderModal.#Text.OpeningModeLabel;
      const modeBar = this.#documentRef.createElement(CampaignBuilderModal.#Tag.Div);
      modeBar.className = CampaignBuilderModal.#Css.ModeBar;

      for (const modeDef of CampaignBuilderModal.#OpeningModeOptions) {
        const modeBtn = this.#documentRef.createElement(CampaignBuilderModal.#Tag.Button);
        modeBtn.id = `${CampaignBuilderModal.#Ids.OpeningModePrefix}${modeDef.value}`;
        modeBtn.type = CampaignBuilderModal.#InputType.Button;
        modeBtn.className = state.opening.mode === modeDef.value
          ? CampaignBuilderModal.#Css.PillBtnActive
          : CampaignBuilderModal.#Css.PillBtn;
        modeBtn.textContent = modeDef.label;
        modeBtn.disabled = isBusy;
        modeBtn.addEventListener(CampaignBuilderModal.#Event.Click, () => {
          state.opening.mode = modeDef.value;
          state.errorMessage = CampaignBuilderModal.#Empty;
          this.#saveDraft();
          this.#keepRender(modeBtn.id);
        });
        modeBar.append(modeBtn);
      }
      modeGroup.append(modeLabel, modeBar);
      section.append(modeGroup);

      const applyGeneratedScene = (generated) => {
        if (typeof generated.location === 'string' && generated.location.trim().length > 0) {
          state.opening.location = generated.location.trim();
        }
        if (Number.isInteger(generated.day) && generated.day >= CampaignBuilderModal.#Defaults.One) {
          state.opening.day = String(generated.day);
        }
        if (typeof generated.timeLabel === 'string' && generated.timeLabel.trim().length > 0) {
          state.opening.timeLabel = generated.timeLabel.trim();
        }
        if (
          generated.sceneType === CampaignBuilderModal.#SceneType.Public ||
          generated.sceneType === CampaignBuilderModal.#SceneType.Private
        ) {
          state.opening.sceneType = generated.sceneType;
        }
        if (isSolo && Array.isArray(generated.openingEncounterNpcs)) {
          state.opening.openingEncounterNpcs = generated.openingEncounterNpcs.map((npc) =>
            CampaignBuilderModal.#normalizeNpcDraft(npc),
          );
        }
      };

      const buildOpeningContext = () => {
        const configCheck = this.#validateAndBuildEncounterConfig();
        return {
          campaignType: state.campaignType,
          scenario: this.#buildScenarioContext({ includeSecretPremise: true, includeProseSettings: true }),
          player: this.#buildPlayerContext(),
          cast: this.#buildCastContext(),
          encounterConfig: configCheck.ok ? configCheck.config : null,
          glossary: state.glossary.map((entry) => ({ ...entry })),
          modelOverride: this.#getModelOverride(),
        };
      };

      if (state.opening.mode === CampaignBuilderModal.#OpeningMode.Automatic) {
        const genOpeningRow = this.#documentRef.createElement(CampaignBuilderModal.#Tag.Div);
        genOpeningRow.className = CampaignBuilderModal.#Css.ActionsEnd;
        genOpeningRow.append(
          this.#createButton(
            state.opening.generated
              ? CampaignBuilderModal.#Text.RegenerateOpening
              : CampaignBuilderModal.#Text.GenerateOpening,
            {
              id: CampaignBuilderModal.#Ids.GenerateOpeningBtn,
              disabled: isBusy,
              busy: state.busyAction === CampaignBuilderModal.#Action.Opening,
              busyLabel: CampaignBuilderModal.#Text.Generating,
              onClick: async () => {
                const proseSampleCheck = CampaignBuilderModal.#validateProseSample(state.scenario.proseSample);
                if (!proseSampleCheck.ok) {
                  state.errorMessage = proseSampleCheck.error;
                  this.#keepRender();
                  return;
                }
                await this.#runAsyncTask(
                  CampaignBuilderModal.#Action.Opening,
                  async (version) => {
                    const generated = await this.#callbacks.generateOpening(buildOpeningContext());
                    if (version !== this.#sessionVersion || this.#state !== state) {
                      return;
                    }
                    applyGeneratedScene(generated);
                    state.opening.automaticMessage = typeof generated.openingMessage === 'string'
                      ? generated.openingMessage
                      : CampaignBuilderModal.#Empty;
                    state.opening.generated = true;
                  },
                  CampaignBuilderModal.#Ids.OpeningMessageTextarea,
                );
              },
            },
          ),
        );
        section.append(
          genOpeningRow,
          this.#createField(
            CampaignBuilderModal.#Text.OpeningMessageLabel,
            this.#createTextControl({
              id: CampaignBuilderModal.#Ids.OpeningMessageTextarea,
              value: state.opening.automaticMessage,
              disabled: isBusy,
              multiline: true,
              rows: CampaignBuilderModal.#Defaults.OpeningRows,
              placeholder: CampaignBuilderModal.#Text.OpeningMessagePlaceholder,
              onInput: (nextVal) => {
                state.opening.automaticMessage = nextVal;
                this.#saveDraft();
              },
            }),
          ),
        );
      } else if (state.opening.mode === CampaignBuilderModal.#OpeningMode.Player) {
        this.#renderOpeningTurnComposer(section, state.opening.playerTurns, isBusy);
      } else {
        section.append(
          this.#createField(
            CampaignBuilderModal.#Text.ScenePromptLabel,
            this.#createTextControl({
              id: CampaignBuilderModal.#Ids.AssistedPromptInput,
              value: state.opening.assistedPrompt,
              disabled: isBusy,
              multiline: true,
              rows: CampaignBuilderModal.#Defaults.CompactRows,
              placeholder: CampaignBuilderModal.#Text.ScenePromptPlaceholder,
              onInput: (nextVal) => {
                state.opening.assistedPrompt = nextVal;
                this.#saveDraft();
              },
            }),
          ),
          this.#createField(
            CampaignBuilderModal.#Text.RoughDraftLabel,
            this.#createTextControl({
              id: CampaignBuilderModal.#Ids.AssistedDraftInput,
              value: state.opening.assistedDraft,
              disabled: isBusy,
              multiline: true,
              rows: CampaignBuilderModal.#Defaults.TextareaRows,
              placeholder: CampaignBuilderModal.#Text.RoughDraftPlaceholder,
              onInput: (nextVal) => {
                state.opening.assistedDraft = nextVal;
                this.#saveDraft();
              },
            }),
          ),
        );

        const assistRow = this.#documentRef.createElement(CampaignBuilderModal.#Tag.Div);
        assistRow.className = CampaignBuilderModal.#Css.ActionsEnd;
        assistRow.append(
          this.#createButton(CampaignBuilderModal.#Text.SuggestWithAi, {
            id: CampaignBuilderModal.#Ids.AssistedGenerateBtn,
            disabled: isBusy,
            busy: state.busyAction === CampaignBuilderModal.#Action.Assisted,
            busyLabel: CampaignBuilderModal.#Text.Generating,
            onClick: async () => {
              const proseSampleCheck = CampaignBuilderModal.#validateProseSample(state.scenario.proseSample);
              if (!proseSampleCheck.ok) {
                state.errorMessage = proseSampleCheck.error;
                this.#keepRender();
                return;
              }
              await this.#runAsyncTask(
                CampaignBuilderModal.#Action.Assisted,
                async (version) => {
                  const generated = await this.#callbacks.generateOpening({
                    ...buildOpeningContext(),
                    scenePrompt: state.opening.assistedPrompt,
                    draftText: state.opening.assistedDraft,
                  });
                  if (version !== this.#sessionVersion || this.#state !== state) {
                    return;
                  }
                  applyGeneratedScene(generated);
                  const suggestedText = typeof generated.openingMessage === 'string'
                    ? generated.openingMessage
                    : CampaignBuilderModal.#Empty;
                  state.opening.assistedTurns = suggestedText.trim().length > 0
                    ? [{ role: CampaignBuilderModal.#TurnRole.Assistant, text: suggestedText }]
                    : [];
                },
                CampaignBuilderModal.#Ids.AssistedGenerateBtn,
              );
            },
          }),
        );
        section.append(assistRow);
        this.#renderOpeningTurnComposer(section, state.opening.assistedTurns, isBusy);
      }

      if (isSolo) {
        const npcSection = this.#documentRef.createElement(CampaignBuilderModal.#Tag.Div);
        npcSection.id = CampaignBuilderModal.#Ids.OpeningNpcsSection;
        npcSection.className = CampaignBuilderModal.#Css.FieldGroup;

        const npcHeader = this.#documentRef.createElement(CampaignBuilderModal.#Tag.Div);
        npcHeader.className = CampaignBuilderModal.#Css.ActionsSplit;
        const npcTitle = this.#documentRef.createElement(CampaignBuilderModal.#Tag.Span);
        npcTitle.className = CampaignBuilderModal.#Css.FieldLabel;
        npcTitle.textContent = `${CampaignBuilderModal.#Text.OpeningNpcsTitle} (${state.opening.openingEncounterNpcs.length})`;
        npcHeader.append(
          npcTitle,
          this.#createButton(CampaignBuilderModal.#Text.AddOpeningNpc, {
            id: CampaignBuilderModal.#Ids.AddOpeningNpcBtn,
            compact: true,
            disabled: isBusy,
            onClick: () => {
              state.opening.openingEncounterNpcs.push(CampaignBuilderModal.#normalizeNpcDraft({}));
              this.#saveDraft();
              this.#keepRender(
                `${CampaignBuilderModal.#Ids.OpeningNpcFieldPrefix}${state.opening.openingEncounterNpcs.length - 1}${CampaignBuilderModal.#Hyphen}${CampaignBuilderModal.#NpcNameFieldKey}`,
              );
            },
          }),
        );
        npcSection.append(npcHeader);

        if (state.opening.openingEncounterNpcs.length === 0) {
          const emptyNpcs = this.#documentRef.createElement(CampaignBuilderModal.#Tag.Paragraph);
          emptyNpcs.className = CampaignBuilderModal.#Css.Meta;
          emptyNpcs.textContent = CampaignBuilderModal.#Text.EmptyOpeningNpcs;
          npcSection.append(emptyNpcs);
        } else {
          const npcList = this.#documentRef.createElement(CampaignBuilderModal.#Tag.Div);
          npcList.className = CampaignBuilderModal.#Css.CardList;
          for (let npcIndex = 0; npcIndex < state.opening.openingEncounterNpcs.length; npcIndex += 1) {
            const npcItem = state.opening.openingEncounterNpcs[npcIndex];
            const npcCard = this.#documentRef.createElement(CampaignBuilderModal.#Tag.Div);
            npcCard.id = `${CampaignBuilderModal.#Ids.OpeningNpcCardPrefix}${npcIndex}`;
            npcCard.className = CampaignBuilderModal.#Css.CastCard;

            const npcCardHeader = this.#documentRef.createElement(CampaignBuilderModal.#Tag.Div);
            npcCardHeader.className = CampaignBuilderModal.#Css.ActionsSplit;
            const npcLabel = this.#documentRef.createElement(CampaignBuilderModal.#Tag.Span);
            npcLabel.className = CampaignBuilderModal.#Css.ItemTitle;
            npcLabel.textContent =
              npcItem.name.trim() || npcItem.handle.trim() || CampaignBuilderModal.#Text.formatNpcFallback(npcIndex);
            npcCardHeader.append(
              npcLabel,
              this.#createButton(CampaignBuilderModal.#Text.Remove, {
                id: `${CampaignBuilderModal.#Ids.OpeningNpcRemovePrefix}${npcIndex}`,
                variant: CampaignBuilderModal.#ButtonVariant.Danger,
                disabled: isBusy,
                onClick: () => {
                  state.opening.openingEncounterNpcs.splice(npcIndex, 1);
                  this.#saveDraft();
                  this.#keepRender();
                },
              }),
            );
            npcCard.append(npcCardHeader);

            const npcGrid = this.#documentRef.createElement(CampaignBuilderModal.#Tag.Div);
            npcGrid.className = CampaignBuilderModal.#Css.GridTwo;
            for (const npcField of CampaignBuilderModal.#NpcFieldDefs) {
              const control = this.#createTextControl({
                id: `${CampaignBuilderModal.#Ids.OpeningNpcFieldPrefix}${npcIndex}${CampaignBuilderModal.#Hyphen}${npcField.key}`,
                value: npcItem[npcField.key],
                disabled: isBusy,
                multiline: npcField.multiline,
                rows: CampaignBuilderModal.#Defaults.CompactRows,
                placeholder: npcField.placeholder,
                onInput: (nextVal) => {
                  npcItem[npcField.key] = nextVal;
                  this.#saveDraft();
                },
              });
              if (npcField.multiline) {
                npcCard.append(npcGrid, this.#createField(npcField.label, control));
              } else {
                npcGrid.append(this.#createField(npcField.label, control));
              }
            }
            npcList.append(npcCard);
          }
          npcSection.append(npcList);
        }
        section.append(npcSection);
      }

      workspace.append(section);

      this.#appendStepFooter(workspace, {
        leftButtons: [
          this.#createButton(CampaignBuilderModal.#Text.Back, {
            id: CampaignBuilderModal.#Ids.Step5BackBtn,
            disabled: isBusy,
            onClick: () => this.#goToStep(CampaignBuilderModal.#Step.World, CampaignBuilderModal.#Ids.ForcedRelationInput),
          }),
          this.#createCancelButton(CampaignBuilderModal.#Ids.CancelBtn, isBusy),
        ],
        rightButtons: [
          this.#createButton(CampaignBuilderModal.#Text.CreateCampaign, {
            id: CampaignBuilderModal.#Ids.CreateCampaignBtn,
            variant: CampaignBuilderModal.#ButtonVariant.Primary,
            disabled: isBusy,
            busy: state.busyAction === CampaignBuilderModal.#Action.Create,
            busyLabel: CampaignBuilderModal.#Text.CreatingCampaign,
            onClick: async () => {
              const trimmedTitle = state.scenario.title.trim();
              if (trimmedTitle.length === 0) {
                state.errorMessage = CampaignBuilderModal.#Errors.TitleRequired;
                this.#keepRender();
                return;
              }
              const proseSampleCheck = CampaignBuilderModal.#validateProseSample(state.scenario.proseSample);
              if (!proseSampleCheck.ok) {
                state.errorMessage = proseSampleCheck.error;
                this.#keepRender();
                return;
              }

              const dayText = state.opening.day.trim();
              const dayNum = Number.parseInt(dayText, CampaignBuilderModal.#DecimalRadix);
              if (
                !CampaignBuilderModal.#Patterns.Digits.test(dayText) ||
                !Number.isSafeInteger(dayNum) ||
                dayNum < CampaignBuilderModal.#Defaults.One
              ) {
                state.errorMessage = CampaignBuilderModal.#Errors.DayInvalid;
                this.#keepRender(CampaignBuilderModal.#Ids.OpeningDayInput);
                return;
              }

              const configCheck = this.#validateAndBuildEncounterConfig();
              if (!configCheck.ok) {
                state.errorMessage = configCheck.error;
                this.#keepRender();
                return;
              }

              const takenSlugs = new Set();
              let playerPayload = null;
              if (state.playerIncluded && state.player.name.trim().length > 0) {
                const playerCheck = CampaignBuilderModal.#validateCharacterDraft(state.player, takenSlugs);
                if (!playerCheck.ok) {
                  state.errorMessage = playerCheck.error;
                  this.#keepRender();
                  return;
                }
                playerPayload = {
                  slug: playerCheck.slug,
                  name: playerCheck.name,
                  aliases: CampaignBuilderModal.#parseAliases(state.player.aliasesText),
                  card: CampaignBuilderModal.#buildCardPayload(state.player.card, state.player.speechExamples),
                };
              }

              const castPayload = [];
              for (const member of state.cast) {
                const castCheck = CampaignBuilderModal.#validateCharacterDraft(member, takenSlugs);
                if (!castCheck.ok) {
                  state.errorMessage = castCheck.error;
                  this.#keepRender();
                  return;
                }
                castPayload.push({
                  slug: castCheck.slug,
                  name: castCheck.name,
                  aliases: CampaignBuilderModal.#parseAliases(member.aliasesText),
                  tier: member.tier,
                  present: Boolean(member.present),
                  card: CampaignBuilderModal.#buildCardPayload(member.card, member.speechExamples),
                  lorebookEntries: CampaignBuilderModal.#mapLorebookEntries(member.lorebookEntries),
                });
              }

              const glossResult = this.#validateAndBuildGlossary();
              if (!glossResult.ok) {
                state.errorMessage = glossResult.error;
                this.#keepRender();
                return;
              }
              const glossaryPayload = glossResult.entries;

              const hooksResult = this.#validateScenarioHooks();
              if (!hooksResult.ok) {
                state.errorMessage = hooksResult.error;
                this.#keepRender();
                return;
              }

              const npcPayloads = [];
              if (isSolo) {
                for (const npcItem of state.opening.openingEncounterNpcs) {
                  const trimmedNpc = CampaignBuilderModal.#normalizeNpcDraft(npcItem);
                  for (const fieldDef of CampaignBuilderModal.#NpcFieldDefs) {
                    trimmedNpc[fieldDef.key] = trimmedNpc[fieldDef.key].trim();
                    if (CampaignBuilderModal.#Patterns.ForbiddenText.test(trimmedNpc[fieldDef.key])) {
                      state.errorMessage = CampaignBuilderModal.#Errors.NpcForbiddenChars;
                      this.#keepRender();
                      return;
                    }
                  }
                  if (
                    trimmedNpc.name.length === 0 &&
                    trimmedNpc.species.length === 0 &&
                    trimmedNpc.appearance.length === 0
                  ) {
                    state.errorMessage = CampaignBuilderModal.#Errors.NpcIdentityRequired;
                    this.#keepRender();
                    return;
                  }
                  npcPayloads.push(trimmedNpc);
                }
              }

              const wizardPayload = {
                campaignType: state.campaignType,
                title: trimmedTitle,
                premise: state.scenario.premise,
                secretPremise: state.scenario.secretPremise,
                styleNotes: state.scenario.styleNotes,
                replyLength: state.scenario.replyLength,
                prosePov: state.scenario.prosePov,
                proseTense: state.scenario.proseTense,
                contentCeiling: state.scenario.contentCeiling,
                refusalPolicy: state.scenario.refusalPolicy,
                proseSample: state.scenario.proseSample,
                encounterConfig: configCheck.config,
                encounterPublicOdds: state.publicOdds,
                encounterPrivateOdds: state.privateOdds,
                scribeInterval: isSolo
                  ? CampaignBuilderModal.#Defaults.SoloScribeInterval
                  : state.ensembleScribeInterval,
                sceneState: {
                  location: state.opening.location.trim(),
                  day: dayNum,
                  timeLabel: state.opening.timeLabel,
                  sceneType: state.opening.sceneType,
                },
                cast: castPayload,
                glossary: glossaryPayload,
                hooks: hooksResult.hooks,
              };
              if (playerPayload !== null) {
                wizardPayload.player = playerPayload;
              }
              if (isSolo && npcPayloads.length > 0) {
                wizardPayload.openingEncounterNpcs = npcPayloads;
              }

              if (state.opening.mode === CampaignBuilderModal.#OpeningMode.Automatic) {
                const trimmedOpening = state.opening.automaticMessage.trim();
                if (trimmedOpening.length > 0) {
                  wizardPayload.openingMessage = trimmedOpening;
                }
              } else {
                const rawTurns = state.opening.mode === CampaignBuilderModal.#OpeningMode.Player
                  ? state.opening.playerTurns
                  : state.opening.assistedTurns;
                const filteredTurns = [];
                for (let turnIndex = 0; turnIndex < rawTurns.length; turnIndex += 1) {
                  const turnItem = rawTurns[turnIndex];
                  if (turnItem.text.trim().length === 0) {
                    continue;
                  }
                  const hasBeatBody = turnItem.text
                    .split(CampaignBuilderModal.#Patterns.LineBreak)
                    .some((rawLine) => {
                      const markerMatch = CampaignBuilderModal.#Patterns.SpeakerMarkerLine.exec(rawLine);
                      const bodyPart = markerMatch !== null ? markerMatch[2] : rawLine;
                      return bodyPart.trim().length > 0;
                    });
                  if (!hasBeatBody) {
                    state.errorMessage = CampaignBuilderModal.#Errors.OpeningTurnEmptyBeat;
                    this.#keepRender(`${CampaignBuilderModal.#Ids.TurnTextPrefix}${turnIndex}`);
                    return;
                  }
                  filteredTurns.push({
                    role: turnItem.role,
                    text: turnItem.text,
                  });
                }
                if (filteredTurns.length > 0) {
                  wizardPayload.openingTurns = filteredTurns;
                }
              }

              await this.#runAsyncTask(
                CampaignBuilderModal.#Action.Create,
                async (version) => {
                  await this.#callbacks.createCampaignFromWizard(wizardPayload);
                  if (version !== this.#sessionVersion || this.#state !== state) {
                    return;
                  }
                  this.#clearDraft();
                  this.close();
                },
                CampaignBuilderModal.#Ids.CreateCampaignBtn,
              );
            },
          }),
        ],
      });
    }

    layout.append(summaryDetails, workspace);
    card.append(layout);
    backdrop.append(card, confirmHost);
    this.#modalRoot.replaceChildren(backdrop);

    if (initialFocus && !isBusy) {
      const initialFocusTarget = state.pendingResumeDraft !== null
        ? this.#modalRoot.querySelector(`#${CampaignBuilderModal.#Ids.ResumeDraftBtn}`)
        : this.#modalRoot.querySelector(`#${CampaignBuilderModal.#Ids.PlotIdeaInput}`);
      if (initialFocusTarget !== null && typeof initialFocusTarget.focus === 'function') {
        initialFocusTarget.focus();
      }
    }
  }
}
