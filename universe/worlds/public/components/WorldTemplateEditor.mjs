import { AlertBanner } from './AlertBanner.mjs';
import { CollapsibleSection } from './CollapsibleSection.mjs';
import { ErrorText } from './ErrorText.mjs';
import { FocusKeeper } from './FocusKeeper.mjs';
import { GlossaryTab } from './GlossaryTab.mjs';

export class WorldTemplateEditor {
  static Settings = Object.freeze({
    Empty: '',
    Space: ' ',
    Zero: 0,
    One: 1,
    DecimalRadix: 10,
    MaxNameLength: 120,
    MaxDescriptionLength: 1000,
    MaxTags: 12,
    MaxTagLength: 40,
    MaxVariables: 30,
    MaxVariableLabelLength: 80,
    MaxVariableDefaultLength: 400,
    MaxVariableOptions: 20,
    MinSelectOptions: 2,
    MaxVariableOptionLength: 120,
    MaxVariableHelpLength: 200,
    MaxEntries: 80,
    MaxEntryTermLength: 120,
    MaxEntryAliases: 20,
    MaxEntryDefinitionLength: 4000,
    MaxEntrySecretNotesLength: 2000,
    MaxWeightedEntries: 30,
    MaxEncounterLabelLength: 80,
    MinWeight: 1,
    MaxWeight: 10000,
    DefaultWeight: 10,
    MaxRegionNotesLength: 1000,
    MinAiEntryCount: 1,
    MaxAiEntryCount: 8,
    DefaultAiEntryCount: 4,
    DescriptionRows: 3,
    DefinitionRows: 4,
    SecretNotesRows: 2,
    GuidanceRows: 2,
    VarOptionsRows: 3,
    VariableMultilineRows: 3,
    CommaSeparator: ',',
    JoinSeparator: ', ',
    NewlinePattern: /\r\n?/g,
    OptionsSplitPattern: /\r?\n/,
    NewlineChar: '\n',
    DigitsPattern: /^\d+$/,
    VariableKeyPattern: /^[a-z][a-z0-9_]{0,39}$/,
    SingleLineForbiddenPattern: /[\p{Cc}\u2028\u2029<>]/u,
    MultilineForbiddenPattern: /[\u0000-\u0009\u000b-\u001f\u007f-\u009f\u2028\u2029<>]/u,
    AbortErrorName: 'AbortError',
    DefaultsSectionKey: 'world_defaults',
    ScrollSelector: '.template-editor',
    PlaceholderPrefix: '[[',
    PlaceholderSuffix: ']]',
    PlaceholderEmpty: '[[key]]',
    SlashSeparator: ' / ',
    ValueType: Object.freeze({
      String: 'string',
      Object: 'object',
      Function: 'function',
      Undefined: 'undefined',
    }),
    VariableType: Object.freeze({
      Text: 'text',
      Select: 'select',
      Multiline: 'multiline',
    }),
    VariableTypeOptions: Object.freeze([
      Object.freeze({ value: 'text', label: 'Text' }),
      Object.freeze({ value: 'select', label: 'Select' }),
      Object.freeze({ value: 'multiline', label: 'Multiline' }),
    ]),
    RuleToggleState: Object.freeze({
      Inherit: 'inherit',
      ForceOn: 'on',
      ForceOff: 'off',
    }),
    RuleToggleOptions: Object.freeze([
      Object.freeze({ value: 'inherit', label: 'Inherit' }),
      Object.freeze({ value: 'on', label: 'Force On' }),
      Object.freeze({ value: 'off', label: 'Force Off' }),
    ]),
    EncounterPools: Object.freeze([
      Object.freeze({ key: 'species', label: 'Species' }),
      Object.freeze({ key: 'genders', label: 'Genders' }),
      Object.freeze({ key: 'ageBrackets', label: 'Age Brackets' }),
      Object.freeze({ key: 'stances', label: 'Stances' }),
    ]),
    BannerLevel: Object.freeze({
      Info: 'info',
      Success: 'success',
      Warning: 'warning',
      Danger: 'danger',
    }),
    Variant: Object.freeze({
      Primary: 'primary',
      Secondary: 'secondary',
      Ghost: 'ghost',
      Danger: 'danger',
    }),
    Tag: Object.freeze({
      Div: 'div',
      Section: 'section',
      Header: 'header',
      HeadingTwo: 'h2',
      HeadingThree: 'h3',
      HeadingFour: 'h4',
      Paragraph: 'p',
      Span: 'span',
      Code: 'code',
      Label: 'label',
      Input: 'input',
      Textarea: 'textarea',
      Select: 'select',
      Option: 'option',
      Button: 'button',
      Ul: 'ul',
      Li: 'li',
    }),
    InputType: Object.freeze({
      Text: 'text',
      Number: 'number',
      Checkbox: 'checkbox',
      Button: 'button',
    }),
    Event: Object.freeze({
      Click: 'click',
      Input: 'input',
      Change: 'change',
    }),
    Attr: Object.freeze({
      For: 'for',
      AriaLabel: 'aria-label',
      AriaHidden: 'aria-hidden',
      AriaPressed: 'aria-pressed',
      AriaRequired: 'aria-required',
      AriaInvalid: 'aria-invalid',
      True: 'true',
      False: 'false',
    }),
    Ids: Object.freeze({
      Root: 'world-template-editor',
      BackBtn: 'wt-editor-back-btn',
      PreviewToggleBtn: 'wt-editor-preview-toggle',
      DuplicateBtn: 'wt-editor-duplicate-btn',
      DeleteBtn: 'wt-editor-delete-btn',
      CancelBtn: 'wt-editor-cancel-btn',
      SaveBtn: 'wt-editor-save-btn',
      NameInput: 'wt-name-input',
      DescriptionInput: 'wt-description-input',
      TagsInput: 'wt-tags-input',
      AddVarBtn: 'wt-add-var-btn',
      VarKeyPrefix: 'wt-var-key-',
      VarLabelPrefix: 'wt-var-label-',
      VarTypePrefix: 'wt-var-type-',
      VarOptionsPrefix: 'wt-var-options-',
      VarDefaultPrefix: 'wt-var-default-',
      VarHelpPrefix: 'wt-var-help-',
      VarRemovePrefix: 'wt-var-remove-',
      AiEntriesToggleBtn: 'wt-ai-entries-toggle',
      AiEntriesGuidance: 'wt-ai-entries-guidance',
      AiEntriesCount: 'wt-ai-entries-count',
      AiEntriesCancelBtn: 'wt-ai-entries-cancel',
      AiEntriesSubmitBtn: 'wt-ai-entries-submit',
      AddEntryBtn: 'wt-add-entry-btn',
      EntryTermPrefix: 'wt-entry-term-',
      EntryCategoryPrefix: 'wt-entry-category-',
      EntryAliasesPrefix: 'wt-entry-aliases-',
      EntryAlwaysPrefix: 'wt-entry-always-',
      EntryDefaultPrefix: 'wt-entry-default-',
      EntryDefPrefix: 'wt-entry-def-',
      EntrySecretPrefix: 'wt-entry-secret-',
      EntryRemovePrefix: 'wt-entry-remove-',
      DefaultsSection: 'wt-defaults-section',
      AiEncounterToggleBtn: 'wt-ai-encounter-toggle',
      AiEncounterPrompt: 'wt-ai-encounter-prompt',
      AiEncounterCancelBtn: 'wt-ai-encounter-cancel',
      AiEncounterSubmitBtn: 'wt-ai-encounter-submit',
      PoolAddPrefix: 'wt-pool-add-',
      PoolLabelPrefix: 'wt-pool-label-',
      PoolWeightPrefix: 'wt-pool-weight-',
      PoolRemovePrefix: 'wt-pool-remove-',
      RegionNotesInput: 'wt-encounter-region-notes',
      RuleTogglePrefix: 'wt-rule-',
      PreviewPanel: 'wt-preview-panel',
      PreviewVarPrefix: 'wt-preview-var-',
      PreviewEntryCheckPrefix: 'wt-preview-entry-',
      PreviewRunBtn: 'wt-preview-run-btn',
      PreviewSaveRunBtn: 'wt-preview-save-run-btn',
      RetryRulesBtn: 'wt-retry-rules-btn',
    }),
    Css: Object.freeze({
      Editor: 'template-editor',
      Header: 'template-editor-header',
      HeaderLeft: 'template-editor-header-left',
      HeaderActions: 'template-editor-header-actions',
      Heading: 'template-editor-title',
      Card: 'template-editor-card',
      CardHeader: 'section-header',
      CardTitle: 'section-title',
      SubTitle: 'template-subsection-title',
      HeaderGroup: 'header-actions',
      GridTwo: 'form-grid-two',
      FieldGroup: 'field-group',
      FieldLabel: 'field-label',
      FieldLabelRow: 'template-field-label-row',
      FieldControl: 'field-control',
      CharCounter: 'template-char-counter',
      RequiredMarker: 'required-marker',
      CheckboxRow: 'checkbox-row',
      CheckboxGrid: 'template-checkbox-grid',
      VarList: 'template-var-list',
      VarRow: 'template-var-row',
      VarHeader: 'template-var-header',
      TokenPill: 'template-token-pill',
      EntryList: 'card-list',
      EntryCard: 'item-card template-entry-card',
      CardRow: 'item-card-row',
      ItemTitle: 'item-title',
      ItemCopy: 'item-copy',
      ItemMeta: 'item-meta',
      AiPanel: 'generator-panel template-ai-panel',
      PreviewPanel: 'template-preview-panel',
      PreviewControls: 'template-preview-controls',
      PreviewList: 'card-list',
      PreviewEntryCard: 'item-card',
      WeightedPool: 'template-weighted-pool',
      WeightedRow: 'weighted-row',
      WeightedLabel: 'field-control weighted-label-input',
      WeightedWeight: 'field-control weighted-weight-input',
      RuleGroup: 'template-rule-group',
      RuleRow: 'template-rule-row',
      RuleInfo: 'template-rule-info',
      RuleSelect: 'field-control template-rule-select',
      IssueList: 'template-issue-list',
      ActionsEnd: 'action-row-end',
      PillDefault: 'tag-pill',
      AlertInfo: 'inline-alert',
      AlertSuccess: 'inline-alert is-success',
      AlertWarning: 'inline-alert is-warning',
      AlertDanger: 'inline-alert is-danger',
      Button: 'btn',
      Primary: 'btn-primary',
      Secondary: 'btn-secondary',
      Ghost: 'btn-ghost',
      Danger: 'is-danger',
      Compact: 'btn-compact',
      Loading: 'is-loading',
    }),
    Text: Object.freeze({
      Back: '<- Back',
      NewTitle: 'New World Template',
      EditTitlePrefix: 'Edit: ',
      StarterBadge: 'Starter',
      PreviewResolved: 'Preview resolved',
      HidePreview: 'Hide preview',
      Duplicate: 'Duplicate',
      Duplicating: 'Duplicating...',
      Delete: 'Delete',
      Cancel: 'Cancel',
      Save: 'Save',
      Saving: 'Saving...',
      IdentityHeading: 'Identity',
      NameLabel: 'Name',
      NamePlaceholder: 'Template name (e.g. Grounded Medieval Fantasy)',
      DescriptionLabel: 'Description',
      DescriptionPlaceholder: 'Overview of the setting, tone, and intended use',
      TagsLabel: 'Tags (comma-separated)',
      TagsPlaceholder: 'fantasy, guild, magic',
      VariablesHeading: 'Variables',
      AddVariable: '+ Add Variable',
      NoVariables: 'No variables declared. Add variables to use [[key]] placeholders in lore entries.',
      VarKeyLabel: 'Key',
      VarKeyPlaceholder: 'kingdom_name',
      VarLabelLabel: 'Label',
      VarLabelPlaceholder: 'Kingdom Name',
      VarTypeLabel: 'Type',
      VarOptionsLabel: 'Options (one per line)',
      VarOptionsPlaceholder: 'High Magic\nLow Magic\nRare Magic',
      VarDefaultLabel: 'Default Value',
      VarDefaultPlaceholder: 'Optional default value',
      VarHelpLabel: 'Help Text',
      VarHelpPlaceholder: 'Optional hint for campaign setup',
      Remove: 'Remove',
      EntriesHeading: 'World Lore Entries',
      AiGenerateEntries: 'AI Generate Entries',
      AddEntry: '+ Add Entry',
      NoEntries: 'No lore entries yet. Add entries manually or generate drafts with AI.',
      AiEntriesGuidanceLabel: 'Guidance (optional)',
      AiEntriesGuidancePlaceholder: 'Factions, locations, magic rules, or cultural institutions to generate',
      AiEntriesCountLabel: 'Count (1-8)',
      Generate: 'Generate',
      Generating: 'Generating...',
      TermLabel: 'Term',
      TermPlaceholder: 'Lore term (may include [[variable_key]])',
      CategoryLabel: 'Category',
      AliasesLabel: 'Aliases (comma-separated)',
      AliasesPlaceholder: 'Optional aliases',
      AlwaysActiveLabel: 'Always active in prompts',
      DefaultIncludedLabel: 'Included by default',
      DefinitionLabel: 'Definition',
      DefinitionPlaceholder: 'Canonical lore definition (supports [[variable_key]])',
      SecretNotesLabel: 'Secret Notes (Director & Narrator only)',
      SecretNotesPlaceholder: 'Optional hidden GM/Narrator notes',
      DefaultsSectionTitle: 'Optional World Defaults',
      EncounterDefaultsHeading: 'Encounter Defaults',
      AiGenerateEncounters: 'AI Generate',
      AiEncounterPromptLabel: 'Region / World Focus (optional)',
      AiEncounterPromptPlaceholder: 'Describe the biomes, social tiers, or local demographics',
      AddItem: '+ Add',
      WeightedLabelPlaceholder: 'Label (e.g. Human)',
      WeightedWeightPlaceholder: 'Weight',
      WeightedLabelAria: 'Encounter option label',
      WeightedWeightAria: 'Encounter option weight',
      RegionNotesLabel: 'Region Notes',
      RegionNotesPlaceholder: 'Optional region atmosphere or encounter notes',
      RuleTogglesHeading: 'Rule Toggles',
      RulesLoading: 'Loading rule definitions...',
      RulesEmpty: 'No rule definitions available.',
      PreviewHeading: 'Resolved Preview',
      PreviewSaveFirst: 'Save your changes first to preview server-resolved entries.',
      PreviewSaveAndRun: 'Save & Preview',
      RetryLoadRules: 'Retry',
      PreviewVariablesSubheading: 'Variable Values',
      PreviewEntriesSubheading: 'Included Entries',
      PreviewRunBtn: 'Refresh Preview',
      PreviewRunning: 'Previewing...',
      PreviewLoading: 'Resolving template preview...',
      PreviewEmpty: 'No entries selected for resolution.',
      PreviewWarningsHeading: 'Unresolved Placeholder Warnings',
      PreviewErrorsHeading: 'Resolution Errors',
      PreviewAliasesPrefix: 'Aliases: ',
      PreviewSecretPrefix: 'Secret: ',
      RequiredStar: '*',
      FallbackScenarioTitle: 'Untitled World',
      SavedSuccess: 'World template saved.',
      DuplicatedSuccess: 'World template duplicated.',
      AiEntriesSuccessPrefix: 'Added ',
      AiEntriesSuccessSuffix: ' generated lore entries.',
      AiEncounterSuccess: 'Imported generated encounter defaults.',
      DeleteTitle: 'Delete world template?',
      DeleteMessagePrefix: 'Permanently delete "',
      DeleteMessageSuffix: '"? Existing campaigns will not be affected.',
      DeleteConfirmLabel: 'Delete Template',
      DeleteBusyLabel: 'Deleting...',
      DiscardTitle: 'Discard unsaved changes?',
      DiscardMessage: 'You have unsaved changes in this world template. Discard them?',
      DiscardConfirmLabel: 'Discard Changes',
      DiscardBusyLabel: 'Discarding...',
      DuplicateDiscardTitle: 'Discard unsaved changes and duplicate?',
      DuplicateDiscardMessage: 'Duplicating will create a copy of the last saved version and discard your unsaved edits. Continue?',
      DuplicateDiscardConfirm: 'Discard & Duplicate',
      CountOpen: ' (',
      CountClose: ')',
      StepOne: '1',
      SelectEmptyOption: '(Empty)',
      ColonSpace: ': ',
    }),
    Errors: Object.freeze({
      Options: 'WorldTemplateEditor options must be a plain object.',
      Container: 'WorldTemplateEditor container element is required.',
      Api: 'WorldTemplateEditor api instance is required.',
      ConfirmModal: 'WorldTemplateEditor confirmModal instance is required.',
      NameRequired: 'Template name is required.',
      NameTooLong: 'Template name must be at most 120 characters.',
      NameForbidden: 'Template name must not contain <, >, or control characters.',
      DescriptionTooLong: 'Description must be at most 1000 characters.',
      DescriptionForbidden: 'Description must not contain <, >, or unsupported control characters.',
      TooManyTags: 'Tags must contain at most 12 items.',
      TagTooLong: 'Each tag must be at most 40 characters.',
      TagForbidden: 'Tags must not contain <, >, or control characters.',
      TooManyVariables: 'Templates can have at most 30 variables.',
      VarKeyInvalid: 'Variable keys must start with a lowercase letter and use only lowercase letters, digits, or underscores.',
      VarKeyDuplicate: 'Duplicate variable key: ',
      VarLabelRequired: 'Every variable must have a label.',
      VarLabelTooLong: 'Variable label must be at most 80 characters.',
      VarLabelForbidden: 'Variable label must not contain <, >, or control characters.',
      VarOptionsMin: 'Select variables require at least 2 unique options.',
      VarOptionsMax: 'Select variables can have at most 20 options.',
      VarOptionInvalid: 'Select options must be 1 to 120 characters without <, >, or control characters.',
      VarDefaultTooLong: 'Variable default value must be at most 400 characters.',
      VarDefaultForbidden: 'Variable default value contains forbidden characters.',
      VarDefaultNotInOptions: 'Select variable default value must be empty or match one of its options.',
      VarHelpTooLong: 'Variable help text must be at most 200 characters.',
      VarHelpForbidden: 'Variable help text must not contain <, >, or control characters.',
      TooManyEntries: 'Templates can have at most 80 world lore entries.',
      EntryTermRequired: 'Every lore entry must have a term.',
      EntryTermTooLong: 'Lore entry term must be at most 120 characters.',
      EntryTermForbidden: 'Lore entry term must not contain <, >, or control characters.',
      EntryTermDuplicate: 'Duplicate lore entry term: ',
      EntryAliasesTooMany: 'Each lore entry can have at most 20 aliases.',
      EntryAliasInvalid: 'Lore entry aliases must be 1 to 120 characters without <, >, or control characters.',
      EntryDefinitionRequired: 'Every lore entry must have a definition.',
      EntryDefinitionTooLong: 'Lore entry definition must be at most 4000 characters.',
      EntryDefinitionForbidden: 'Lore entry definition must not contain <, >, or unsupported control characters.',
      EntrySecretTooLong: 'Lore entry secret notes must be at most 2000 characters.',
      EntrySecretForbidden: 'Lore entry secret notes must not contain <, >, or unsupported control characters.',
      AiCountInvalid: 'Count must be an integer between 1 and 8.',
      EncounterPoolMax: 'Each encounter pool can have at most 30 items.',
      EncounterLabelInvalid: 'Encounter option labels must be 1 to 80 characters without <, >, or control characters.',
      EncounterWeightInvalid: 'Encounter option weights must be integers between 1 and 10000.',
      RegionNotesTooLong: 'Region notes must be at most 1000 characters.',
      RegionNotesForbidden: 'Region notes must be a single line without <, >, or control characters.',
    }),
  });

  #container;
  #documentRef;
  #api;
  #confirmModal;
  #successAutoDismissMs;
  #onBack;
  #onSaved;
  #onDeleted;
  #onDuplicated;

  #templateId = null;
  #builtinKey = null;
  #name = WorldTemplateEditor.Settings.Empty;
  #description = WorldTemplateEditor.Settings.Empty;
  #tagsText = WorldTemplateEditor.Settings.Empty;
  #variables = [];
  #entries = [];
  #encounterDefaults = WorldTemplateEditor.#emptyEncounterDefaults();
  #ruleToggles = new Map();
  #initialSnapshot = WorldTemplateEditor.Settings.Empty;

  #openSections = new Set();
  #invalidFields = new Set();
  #saving = false;
  #duplicating = false;
  #banner = null;
  #bannerAutoDismissCancel = null;

  #aiEntriesOpen = false;
  #aiEntriesGuidance = WorldTemplateEditor.Settings.Empty;
  #aiEntriesCount = String(WorldTemplateEditor.Settings.DefaultAiEntryCount);
  #aiEntriesBusy = false;
  #aiEntriesError = WorldTemplateEditor.Settings.Empty;
  #aiEntriesAbort = null;

  #aiEncounterOpen = false;
  #aiEncounterPrompt = WorldTemplateEditor.Settings.Empty;
  #aiEncounterBusy = false;
  #aiEncounterError = WorldTemplateEditor.Settings.Empty;
  #aiEncounterAbort = null;

  #protocolGroups = [];
  #protocolLoaded = false;
  #protocolLoading = false;
  #protocolError = WorldTemplateEditor.Settings.Empty;
  #protocolAbort = null;

  #previewOpen = false;
  #previewVariableValues = {};
  #previewSelectedEntryIds = new Set();
  #previewLoading = false;
  #previewError = WorldTemplateEditor.Settings.Empty;
  #previewResult = null;
  #previewAbort = null;
  #previewSeq = WorldTemplateEditor.Settings.Zero;
  #isOpen = false;
  #openGeneration = WorldTemplateEditor.Settings.Zero;
  #destroyed = false;

  /**
   * @param {{container: HTMLElement, documentRef?: Document | null, api: object, confirmModal: object, successAutoDismissMs?: number, onBack?: (() => void) | null, onSaved?: ((template: object) => void | Promise<void>) | null, onDeleted?: ((templateId: string) => void | Promise<void>) | null, onDuplicated?: ((template: object) => void | Promise<void>) | null}} [options]
   * @throws {TypeError}
   */
  constructor(options = {}) {
    const settings = WorldTemplateEditor.Settings;
    if (options === null || typeof options !== settings.ValueType.Object || Array.isArray(options)) {
      throw new TypeError(settings.Errors.Options);
    }
    const {
      container,
      documentRef = null,
      api,
      confirmModal,
      successAutoDismissMs = AlertBanner.DefaultSuccessAutoDismissMs,
      onBack = null,
      onSaved = null,
      onDeleted = null,
      onDuplicated = null,
    } = options;
    if (container === null || typeof container !== settings.ValueType.Object) {
      throw new TypeError(settings.Errors.Container);
    }
    if (api === null || typeof api !== settings.ValueType.Object) {
      throw new TypeError(settings.Errors.Api);
    }
    if (confirmModal === null || typeof confirmModal !== settings.ValueType.Object) {
      throw new TypeError(settings.Errors.ConfirmModal);
    }
    this.#container = container;
    this.#documentRef = documentRef ?? (typeof document !== settings.ValueType.Undefined ? document : null);
    this.#api = api;
    this.#confirmModal = confirmModal;
    this.#successAutoDismissMs = successAutoDismissMs;
    this.#onBack = typeof onBack === settings.ValueType.Function ? onBack : null;
    this.#onSaved = typeof onSaved === settings.ValueType.Function ? onSaved : null;
    this.#onDeleted = typeof onDeleted === settings.ValueType.Function ? onDeleted : null;
    this.#onDuplicated = typeof onDuplicated === settings.ValueType.Function ? onDuplicated : null;
  }

  /**
   * @returns {{species: Array<{label: string, weight: string}>, genders: Array<{label: string, weight: string}>, ageBrackets: Array<{label: string, weight: string}>, stances: Array<{label: string, weight: string}>, regionNotes: string}}
   */
  static #emptyEncounterDefaults() {
    return {
      species: [],
      genders: [],
      ageBrackets: [],
      stances: [],
      regionNotes: WorldTemplateEditor.Settings.Empty,
    };
  }

  /**
   * @param {object | null} [template]
   * @returns {void}
   */
  open(template = null) {
    const settings = WorldTemplateEditor.Settings;
    this.#openGeneration += settings.One;
    this.#isOpen = true;
    this.#abortAll();
    this.#clearBanner();
    this.#invalidFields.clear();
    this.#saving = false;
    this.#duplicating = false;
    this.#aiEntriesOpen = false;
    this.#aiEntriesGuidance = settings.Empty;
    this.#aiEntriesCount = String(settings.DefaultAiEntryCount);
    this.#aiEntriesBusy = false;
    this.#aiEntriesError = settings.Empty;
    this.#aiEncounterOpen = false;
    this.#aiEncounterPrompt = settings.Empty;
    this.#aiEncounterBusy = false;
    this.#aiEncounterError = settings.Empty;
    this.#previewOpen = false;
    this.#previewLoading = false;
    this.#previewError = settings.Empty;
    this.#previewResult = null;
    this.#hydrateFromTemplate(template);
    void this.#ensureProtocolDefaultsLoaded();
    this.#render();
  }

  /**
   * @returns {void}
   */
  close() {
    this.#openGeneration += WorldTemplateEditor.Settings.One;
    this.#isOpen = false;
    this.#saving = false;
    this.#duplicating = false;
    this.#aiEntriesBusy = false;
    this.#aiEncounterBusy = false;
    this.#previewLoading = false;
    this.#abortAll();
    this.#clearBanner();
  }

  /**
   * @returns {boolean}
   */
  hasUnsavedChanges() {
    return this.#isOpen && this.#serializeState() !== this.#initialSnapshot;
  }

  /**
   * @param {() => void} onConfirmedClose
   * @returns {void}
   */
  requestClose(onConfirmedClose) {
    const settings = WorldTemplateEditor.Settings;
    if (typeof onConfirmedClose !== settings.ValueType.Function) {
      return;
    }
    if (!this.hasUnsavedChanges()) {
      this.close();
      onConfirmedClose();
      return;
    }
    this.#confirmModal.open({
      title: settings.Text.DiscardTitle,
      message: settings.Text.DiscardMessage,
      confirmLabel: settings.Text.DiscardConfirmLabel,
      busyLabel: settings.Text.DiscardBusyLabel,
      onConfirm: () => {
        this.close();
        onConfirmedClose();
      },
    });
  }

  /**
   * @returns {void}
   */
  destroy() {
    this.#destroyed = true;
    this.close();
  }

  /**
   * @param {object | null} template
   * @returns {void}
   */
  #hydrateFromTemplate(template) {
    const settings = WorldTemplateEditor.Settings;
    const isExisting = template !== null && typeof template === settings.ValueType.Object;
    this.#templateId = isExisting && typeof template.id === settings.ValueType.String ? template.id : null;
    this.#builtinKey = isExisting && typeof template.builtinKey === settings.ValueType.String
      ? template.builtinKey
      : null;
    this.#name = isExisting && typeof template.name === settings.ValueType.String ? template.name : settings.Empty;
    this.#description = isExisting && typeof template.description === settings.ValueType.String
      ? template.description
      : settings.Empty;
    this.#tagsText = isExisting && Array.isArray(template.tags)
      ? template.tags.join(settings.JoinSeparator)
      : settings.Empty;
    this.#variables = isExisting && Array.isArray(template.variables)
      ? template.variables.map((variable) => ({
          key: typeof variable?.key === settings.ValueType.String ? variable.key : settings.Empty,
          label: typeof variable?.label === settings.ValueType.String ? variable.label : settings.Empty,
          type: typeof variable?.type === settings.ValueType.String
            ? variable.type
            : settings.VariableType.Text,
          defaultValue: typeof variable?.defaultValue === settings.ValueType.String
            ? variable.defaultValue
            : settings.Empty,
          optionsText: Array.isArray(variable?.options) ? variable.options.join(settings.NewlineChar) : settings.Empty,
          helpText: typeof variable?.helpText === settings.ValueType.String ? variable.helpText : settings.Empty,
        }))
      : [];
    this.#entries = isExisting && Array.isArray(template.entries)
      ? template.entries.map((entry) => ({
          id: typeof entry?.id === settings.ValueType.String ? entry.id : null,
          term: typeof entry?.term === settings.ValueType.String ? entry.term : settings.Empty,
          category: GlossaryTab.normalizeCategory(entry?.category),
          aliasesText: Array.isArray(entry?.aliases) ? entry.aliases.join(settings.JoinSeparator) : settings.Empty,
          definition: typeof entry?.definition === settings.ValueType.String ? entry.definition : settings.Empty,
          secretNotes: typeof entry?.secretNotes === settings.ValueType.String ? entry.secretNotes : settings.Empty,
          alwaysActive: Boolean(entry?.alwaysActive),
          defaultIncluded: entry?.defaultIncluded !== false,
        }))
      : [];

    const rawDefaults = isExisting && template.defaults !== null && typeof template.defaults === settings.ValueType.Object
      ? template.defaults
      : {};
    const rawEncounter = rawDefaults.encounterDefaults !== null &&
      typeof rawDefaults.encounterDefaults === settings.ValueType.Object
      ? rawDefaults.encounterDefaults
      : {};
    this.#encounterDefaults = WorldTemplateEditor.#emptyEncounterDefaults();
    for (const poolDef of settings.EncounterPools) {
      if (Array.isArray(rawEncounter[poolDef.key])) {
        this.#encounterDefaults[poolDef.key] = rawEncounter[poolDef.key].map((item) => ({
          label: typeof item?.label === settings.ValueType.String ? item.label : settings.Empty,
          weight: String(item?.weight ?? settings.DefaultWeight),
        }));
      }
    }
    this.#encounterDefaults.regionNotes = typeof rawEncounter.regionNotes === settings.ValueType.String
      ? rawEncounter.regionNotes
      : settings.Empty;

    this.#ruleToggles = new Map();
    if (Array.isArray(rawDefaults.ruleToggles)) {
      for (const toggle of rawDefaults.ruleToggles) {
        if (typeof toggle?.ruleId === settings.ValueType.String && toggle.ruleId.trim().length > settings.Zero) {
          this.#ruleToggles.set(
            toggle.ruleId.trim(),
            toggle.enabled === true ? settings.RuleToggleState.ForceOn : settings.RuleToggleState.ForceOff,
          );
        }
      }
    }

    this.#abortController(this.#previewAbort);
    this.#previewAbort = null;
    this.#previewLoading = false;
    this.#previewResult = null;
    this.#previewError = settings.Empty;
    this.#resetPreviewInputs();
    this.#initialSnapshot = this.#serializeState();
  }

  /**
   * @returns {void}
   */
  #resetPreviewInputs() {
    const settings = WorldTemplateEditor.Settings;
    const nextValues = {};
    for (const variable of this.#variables) {
      const trimmedKey = variable.key.trim();
      if (trimmedKey.length > settings.Zero) {
        nextValues[trimmedKey] = variable.defaultValue;
      }
    }
    this.#previewVariableValues = nextValues;
    this.#previewSelectedEntryIds = new Set();
    for (const entry of this.#entries) {
      if (entry.id !== null && entry.defaultIncluded) {
        this.#previewSelectedEntryIds.add(entry.id);
      }
    }
  }

  /**
   * @returns {string}
   */
  #serializeState() {
    const sortedRules = [...this.#ruleToggles.entries()]
      .filter((pair) => pair[WorldTemplateEditor.Settings.One] !== WorldTemplateEditor.Settings.RuleToggleState.Inherit)
      .sort((firstPair, secondPair) => firstPair[WorldTemplateEditor.Settings.Zero].localeCompare(
        secondPair[WorldTemplateEditor.Settings.Zero],
      ));
    return JSON.stringify({
      name: this.#name,
      description: this.#description,
      tagsText: this.#tagsText,
      variables: this.#variables,
      entries: this.#entries,
      encounterDefaults: this.#encounterDefaults,
      ruleToggles: sortedRules,
    });
  }

  /**
   * @returns {void}
   */
  #abortAll() {
    this.#abortController(this.#aiEntriesAbort);
    this.#aiEntriesAbort = null;
    this.#abortController(this.#aiEncounterAbort);
    this.#aiEncounterAbort = null;
    this.#abortController(this.#protocolAbort);
    this.#protocolAbort = null;
    this.#abortController(this.#previewAbort);
    this.#previewAbort = null;
  }

  /**
   * @param {AbortController | null} controller
   * @returns {void}
   */
  #abortController(controller) {
    if (controller !== null && !controller.signal.aborted) {
      controller.abort();
    }
  }

  /**
   * @returns {void}
   */
  #clearBanner() {
    if (this.#bannerAutoDismissCancel !== null) {
      this.#bannerAutoDismissCancel();
      this.#bannerAutoDismissCancel = null;
    }
    this.#banner = null;
  }

  /**
   * @param {string} message
   * @param {string} [level]
   * @returns {void}
   */
  #setBanner(message, level = WorldTemplateEditor.Settings.BannerLevel.Info) {
    const settings = WorldTemplateEditor.Settings;
    this.#clearBanner();
    this.#banner = { message, level };
    if (level === settings.BannerLevel.Success) {
      this.#bannerAutoDismissCancel = AlertBanner.scheduleAutoDismiss(() => {
        if (this.#destroyed || !this.#isOpen) {
          return;
        }
        this.#banner = null;
        this.#bannerAutoDismissCancel = null;
        this.#render();
      }, this.#successAutoDismissMs);
    }
  }

  /**
   * @returns {Promise<void>}
   */
  async #ensureProtocolDefaultsLoaded() {
    const settings = WorldTemplateEditor.Settings;
    if (this.#protocolLoaded || this.#protocolLoading || typeof this.#api.getProtocolDefaults !== settings.ValueType.Function) {
      return;
    }
    this.#protocolLoading = true;
    this.#protocolError = settings.Empty;
    const controller = new AbortController();
    this.#protocolAbort = controller;
    const generation = this.#openGeneration;
    try {
      const response = await this.#api.getProtocolDefaults({ signal: controller.signal });
      if (this.#destroyed || this.#protocolAbort !== controller) {
        return;
      }
      this.#protocolGroups = Array.isArray(response?.groups) ? response.groups : [];
      this.#protocolLoaded = true;
    } catch (loadError) {
      if (this.#destroyed || this.#protocolAbort !== controller) {
        return;
      }
      if (loadError instanceof Error && loadError.name === settings.AbortErrorName) {
        return;
      }
      this.#protocolError = ErrorText.of(loadError);
    } finally {
      if (this.#protocolAbort === controller) {
        this.#protocolAbort = null;
      }
      this.#protocolLoading = false;
      if (!this.#destroyed && this.#isOpen && generation === this.#openGeneration) {
        this.#render();
      }
    }
  }

  /**
   * @returns {Promise<void>}
   */
  async #handleSave() {
    const settings = WorldTemplateEditor.Settings;
    const errors = settings.Errors;
    if (this.#saving || this.#duplicating) {
      return;
    }

    this.#invalidFields.clear();
    let firstInvalidId = null;

    /**
     * @param {string} fieldId
     * @param {string} message
     * @returns {{payload: null, error: string, firstInvalidId: string}}
     */
    const failField = (fieldId, message) => {
      this.#invalidFields.add(fieldId);
      if (firstInvalidId === null) {
        firstInvalidId = fieldId;
      }
      return { payload: null, error: message, firstInvalidId };
    };

    /**
     * @returns {{payload: Record<string, unknown> | null, error: string | null, firstInvalidId: string | null}}
     */
    const validateDraft = () => {
      if (settings.SingleLineForbiddenPattern.test(this.#name)) {
        return failField(settings.Ids.NameInput, errors.NameForbidden);
      }
      const trimmedName = this.#name.trim();
      if (trimmedName.length === settings.Zero) {
        return failField(settings.Ids.NameInput, errors.NameRequired);
      }
      if (Array.from(trimmedName).length > settings.MaxNameLength) {
        return failField(settings.Ids.NameInput, errors.NameTooLong);
      }

      const normalizedDesc = this.#description.replace(settings.NewlinePattern, settings.NewlineChar);
      if (settings.MultilineForbiddenPattern.test(normalizedDesc)) {
        return failField(settings.Ids.DescriptionInput, errors.DescriptionForbidden);
      }
      const trimmedDesc = normalizedDesc.trim();
      if (Array.from(trimmedDesc).length > settings.MaxDescriptionLength) {
        return failField(settings.Ids.DescriptionInput, errors.DescriptionTooLong);
      }

      if (settings.SingleLineForbiddenPattern.test(this.#tagsText)) {
        return failField(settings.Ids.TagsInput, errors.TagForbidden);
      }
      const tags = [];
      const seenTags = new Set();
      for (const rawTag of this.#tagsText.split(settings.CommaSeparator)) {
        const cleanTag = rawTag.trim();
        if (cleanTag.length === settings.Zero) {
          continue;
        }
        if (Array.from(cleanTag).length > settings.MaxTagLength) {
          return failField(settings.Ids.TagsInput, errors.TagTooLong);
        }
        const foldedTag = cleanTag.toLowerCase();
        if (!seenTags.has(foldedTag)) {
          seenTags.add(foldedTag);
          tags.push(cleanTag);
        }
      }
      if (tags.length > settings.MaxTags) {
        return failField(settings.Ids.TagsInput, errors.TooManyTags);
      }

      if (this.#variables.length > settings.MaxVariables) {
        return failField(settings.Ids.AddVarBtn, errors.TooManyVariables);
      }
      const normalizedVariables = [];
      const seenVarKeys = new Set();
      for (let varIndex = settings.Zero; varIndex < this.#variables.length; varIndex += settings.One) {
        const variable = this.#variables[varIndex];
        const keyId = `${settings.Ids.VarKeyPrefix}${varIndex}`;
        const labelId = `${settings.Ids.VarLabelPrefix}${varIndex}`;
        const optionsId = `${settings.Ids.VarOptionsPrefix}${varIndex}`;
        const defaultId = `${settings.Ids.VarDefaultPrefix}${varIndex}`;
        const helpId = `${settings.Ids.VarHelpPrefix}${varIndex}`;
        const cleanKey = variable.key.trim();
        if (!settings.VariableKeyPattern.test(cleanKey)) {
          return failField(keyId, errors.VarKeyInvalid);
        }
        if (seenVarKeys.has(cleanKey)) {
          return failField(keyId, `${errors.VarKeyDuplicate}${cleanKey}`);
        }
        seenVarKeys.add(cleanKey);

        if (settings.SingleLineForbiddenPattern.test(variable.label)) {
          return failField(labelId, errors.VarLabelForbidden);
        }
        const cleanLabel = variable.label.trim();
        if (cleanLabel.length === settings.Zero) {
          return failField(labelId, errors.VarLabelRequired);
        }
        if (Array.from(cleanLabel).length > settings.MaxVariableLabelLength) {
          return failField(labelId, errors.VarLabelTooLong);
        }

        const varType = variable.type;
        const normalizedOptions = [];
        if (varType === settings.VariableType.Select) {
          const seenOptions = new Set();
          for (const rawOption of variable.optionsText.split(settings.OptionsSplitPattern)) {
            if (settings.SingleLineForbiddenPattern.test(rawOption)) {
              return failField(optionsId, errors.VarOptionInvalid);
            }
            const cleanOption = rawOption.trim();
            if (cleanOption.length === settings.Zero) {
              continue;
            }
            if (Array.from(cleanOption).length > settings.MaxVariableOptionLength) {
              return failField(optionsId, errors.VarOptionInvalid);
            }
            if (!seenOptions.has(cleanOption)) {
              seenOptions.add(cleanOption);
              normalizedOptions.push(cleanOption);
            }
          }
          if (normalizedOptions.length < settings.MinSelectOptions) {
            return failField(optionsId, errors.VarOptionsMin);
          }
          if (normalizedOptions.length > settings.MaxVariableOptions) {
            return failField(optionsId, errors.VarOptionsMax);
          }
        }

        const rawDefault = varType === settings.VariableType.Multiline
          ? variable.defaultValue.replace(settings.NewlinePattern, settings.NewlineChar)
          : variable.defaultValue;
        const defaultPattern = varType === settings.VariableType.Multiline
          ? settings.MultilineForbiddenPattern
          : settings.SingleLineForbiddenPattern;
        if (defaultPattern.test(rawDefault)) {
          return failField(defaultId, errors.VarDefaultForbidden);
        }
        const cleanDefault = rawDefault.trim();
        if (Array.from(cleanDefault).length > settings.MaxVariableDefaultLength) {
          return failField(defaultId, errors.VarDefaultTooLong);
        }
        if (
          varType === settings.VariableType.Select &&
          cleanDefault.length > settings.Zero &&
          !normalizedOptions.includes(cleanDefault)
        ) {
          return failField(defaultId, errors.VarDefaultNotInOptions);
        }

        if (settings.SingleLineForbiddenPattern.test(variable.helpText)) {
          return failField(helpId, errors.VarHelpForbidden);
        }
        const cleanHelp = variable.helpText.trim();
        if (Array.from(cleanHelp).length > settings.MaxVariableHelpLength) {
          return failField(helpId, errors.VarHelpTooLong);
        }

        normalizedVariables.push({
          key: cleanKey,
          label: cleanLabel,
          type: varType,
          defaultValue: cleanDefault,
          options: normalizedOptions,
          helpText: cleanHelp,
        });
      }

      if (this.#entries.length > settings.MaxEntries) {
        return failField(settings.Ids.AddEntryBtn, errors.TooManyEntries);
      }
      const normalizedEntries = [];
      const seenTerms = new Set();
      for (let entryIndex = settings.Zero; entryIndex < this.#entries.length; entryIndex += settings.One) {
        const entry = this.#entries[entryIndex];
        const termId = `${settings.Ids.EntryTermPrefix}${entryIndex}`;
        const aliasesId = `${settings.Ids.EntryAliasesPrefix}${entryIndex}`;
        const defId = `${settings.Ids.EntryDefPrefix}${entryIndex}`;
        const secretId = `${settings.Ids.EntrySecretPrefix}${entryIndex}`;

        if (settings.SingleLineForbiddenPattern.test(entry.term)) {
          return failField(termId, errors.EntryTermForbidden);
        }
        const cleanTerm = entry.term.trim();
        if (cleanTerm.length === settings.Zero) {
          return failField(termId, errors.EntryTermRequired);
        }
        if (Array.from(cleanTerm).length > settings.MaxEntryTermLength) {
          return failField(termId, errors.EntryTermTooLong);
        }
        const foldedTerm = cleanTerm.toLowerCase();
        if (seenTerms.has(foldedTerm)) {
          return failField(termId, `${errors.EntryTermDuplicate}${cleanTerm}`);
        }
        seenTerms.add(foldedTerm);

        if (settings.SingleLineForbiddenPattern.test(entry.aliasesText)) {
          return failField(aliasesId, errors.EntryAliasInvalid);
        }
        const aliases = [];
        const seenAliases = new Set();
        for (const rawAlias of entry.aliasesText.split(settings.CommaSeparator)) {
          const cleanAlias = rawAlias.trim();
          if (cleanAlias.length === settings.Zero) {
            continue;
          }
          if (Array.from(cleanAlias).length > settings.MaxEntryTermLength) {
            return failField(aliasesId, errors.EntryAliasInvalid);
          }
          const foldedAlias = cleanAlias.toLowerCase();
          if (foldedAlias !== foldedTerm && !seenAliases.has(foldedAlias)) {
            seenAliases.add(foldedAlias);
            aliases.push(cleanAlias);
          }
        }
        if (aliases.length > settings.MaxEntryAliases) {
          return failField(aliasesId, errors.EntryAliasesTooMany);
        }

        const normalizedDef = entry.definition.replace(settings.NewlinePattern, settings.NewlineChar);
        if (settings.MultilineForbiddenPattern.test(normalizedDef)) {
          return failField(defId, errors.EntryDefinitionForbidden);
        }
        const cleanDef = normalizedDef.trim();
        if (cleanDef.length === settings.Zero) {
          return failField(defId, errors.EntryDefinitionRequired);
        }
        if (Array.from(cleanDef).length > settings.MaxEntryDefinitionLength) {
          return failField(defId, errors.EntryDefinitionTooLong);
        }

        const normalizedSecret = entry.secretNotes.replace(settings.NewlinePattern, settings.NewlineChar);
        if (settings.MultilineForbiddenPattern.test(normalizedSecret)) {
          return failField(secretId, errors.EntrySecretForbidden);
        }
        const cleanSecret = normalizedSecret.trim();
        if (Array.from(cleanSecret).length > settings.MaxEntrySecretNotesLength) {
          return failField(secretId, errors.EntrySecretTooLong);
        }

        const entryPayload = {
          term: cleanTerm,
          category: GlossaryTab.normalizeCategory(entry.category),
          aliases,
          definition: cleanDef,
          secretNotes: cleanSecret,
          alwaysActive: Boolean(entry.alwaysActive),
          defaultIncluded: Boolean(entry.defaultIncluded),
        };
        if (typeof entry.id === settings.ValueType.String && entry.id.trim().length > settings.Zero) {
          entryPayload.id = entry.id.trim();
        }
        normalizedEntries.push(entryPayload);
      }

      const encounterPayload = {};
      let hasEncounterContent = false;
      for (const poolDef of settings.EncounterPools) {
        const poolRows = this.#encounterDefaults[poolDef.key];
        if (poolRows.length > settings.MaxWeightedEntries) {
          this.#openSections.add(settings.DefaultsSectionKey);
          return failField(`${settings.Ids.PoolAddPrefix}${poolDef.key}`, errors.EncounterPoolMax);
        }
        const cleanedPool = [];
        for (let rowIndex = settings.Zero; rowIndex < poolRows.length; rowIndex += settings.One) {
          const row = poolRows[rowIndex];
          const rowLabelId = `${settings.Ids.PoolLabelPrefix}${poolDef.key}-${rowIndex}`;
          const rowWeightId = `${settings.Ids.PoolWeightPrefix}${poolDef.key}-${rowIndex}`;
          if (settings.SingleLineForbiddenPattern.test(row.label)) {
            this.#openSections.add(settings.DefaultsSectionKey);
            return failField(rowLabelId, errors.EncounterLabelInvalid);
          }
          const cleanLabel = row.label.trim();
          if (
            cleanLabel.length === settings.Zero ||
            Array.from(cleanLabel).length > settings.MaxEncounterLabelLength
          ) {
            this.#openSections.add(settings.DefaultsSectionKey);
            return failField(rowLabelId, errors.EncounterLabelInvalid);
          }
          const weightStr = String(row.weight).trim();
          const parsedWeight = Number.parseInt(weightStr, settings.DecimalRadix);
          if (
            !settings.DigitsPattern.test(weightStr) ||
            !Number.isSafeInteger(parsedWeight) ||
            parsedWeight < settings.MinWeight ||
            parsedWeight > settings.MaxWeight
          ) {
            this.#openSections.add(settings.DefaultsSectionKey);
            return failField(rowWeightId, errors.EncounterWeightInvalid);
          }
          cleanedPool.push({ label: cleanLabel, weight: parsedWeight });
        }
        if (cleanedPool.length > settings.Zero) {
          encounterPayload[poolDef.key] = cleanedPool;
          hasEncounterContent = true;
        }
      }

      const rawRegion = this.#encounterDefaults.regionNotes;
      if (settings.SingleLineForbiddenPattern.test(rawRegion)) {
        this.#openSections.add(settings.DefaultsSectionKey);
        return failField(settings.Ids.RegionNotesInput, errors.RegionNotesForbidden);
      }
      const cleanRegion = rawRegion.trim();
      if (Array.from(cleanRegion).length > settings.MaxRegionNotesLength) {
        this.#openSections.add(settings.DefaultsSectionKey);
        return failField(settings.Ids.RegionNotesInput, errors.RegionNotesTooLong);
      }
      if (cleanRegion.length > settings.Zero) {
        encounterPayload.regionNotes = cleanRegion;
        hasEncounterContent = true;
      }

      const ruleTogglesPayload = [];
      for (const [ruleId, state] of this.#ruleToggles.entries()) {
        if (state === settings.RuleToggleState.ForceOn) {
          ruleTogglesPayload.push({ ruleId, enabled: true });
        } else if (state === settings.RuleToggleState.ForceOff) {
          ruleTogglesPayload.push({ ruleId, enabled: false });
        }
      }

      const defaultsPayload = {};
      if (hasEncounterContent) {
        defaultsPayload.encounterDefaults = encounterPayload;
      }
      if (ruleTogglesPayload.length > settings.Zero) {
        defaultsPayload.ruleToggles = ruleTogglesPayload;
      }

      return {
        payload: {
          name: trimmedName,
          description: trimmedDesc,
          tags,
          variables: normalizedVariables,
          entries: normalizedEntries,
          defaults: defaultsPayload,
        },
        error: null,
        firstInvalidId: null,
      };
    };

    const validation = validateDraft();
    if (validation.error !== null) {
      this.#setBanner(validation.error, settings.BannerLevel.Danger);
      this.#render(validation.firstInvalidId ?? settings.Empty);
      return;
    }
    const generation = this.#openGeneration;
    this.#saving = true;
    this.#clearBanner();
    this.#render(settings.Ids.SaveBtn);
    try {
      const response = this.#templateId === null
        ? await this.#api.createWorldTemplate(validation.payload)
        : await this.#api.updateWorldTemplate(this.#templateId, validation.payload);
      if (this.#destroyed || !this.#isOpen || generation !== this.#openGeneration) {
        return;
      }
      const savedTemplate = response?.template ?? response;
      this.#hydrateFromTemplate(savedTemplate);
      this.#setBanner(settings.Text.SavedSuccess, settings.BannerLevel.Success);
      if (this.#onSaved !== null) {
        await this.#onSaved(savedTemplate);
      }
      if (this.#destroyed || !this.#isOpen || generation !== this.#openGeneration) {
        return;
      }
      if (this.#previewOpen && this.#templateId !== null) {
        void this.#runPreview();
      }
    } catch (saveError) {
      if (this.#destroyed || !this.#isOpen || generation !== this.#openGeneration) {
        return;
      }
      this.#setBanner(ErrorText.of(saveError), settings.BannerLevel.Danger);
    } finally {
      if (!this.#destroyed && this.#isOpen && generation === this.#openGeneration) {
        this.#saving = false;
        this.#render();
      }
    }
  }

  /**
   * @returns {Promise<void>}
   */
  async #runPreview() {
    const settings = WorldTemplateEditor.Settings;
    if (this.#templateId === null || this.hasUnsavedChanges()) {
      this.#previewResult = null;
      this.#previewError = settings.Empty;
      this.#render();
      return;
    }
    this.#abortController(this.#previewAbort);
    const controller = new AbortController();
    this.#previewAbort = controller;
    const seq = ++this.#previewSeq;
    const generation = this.#openGeneration;
    this.#previewLoading = true;
    this.#previewError = settings.Empty;
    this.#render(settings.Ids.PreviewRunBtn);

    const variableValues = {};
    for (const variable of this.#variables) {
      const key = variable.key.trim();
      if (key.length > settings.Zero) {
        variableValues[key] = Object.hasOwn(this.#previewVariableValues, key)
          ? this.#previewVariableValues[key]
          : variable.defaultValue;
      }
    }
    const selectedEntryIds = [];
    for (const entry of this.#entries) {
      if (entry.id !== null && this.#previewSelectedEntryIds.has(entry.id)) {
        selectedEntryIds.push(entry.id);
      }
    }

    try {
      const response = await this.#api.previewWorldTemplate(
        this.#templateId,
        { variableValues, selectedEntryIds },
        { signal: controller.signal },
      );
      if (this.#destroyed || !this.#isOpen || generation !== this.#openGeneration || seq !== this.#previewSeq) {
        return;
      }
      this.#previewResult = response?.resolved ?? response;
    } catch (previewError) {
      if (this.#destroyed || !this.#isOpen || generation !== this.#openGeneration || seq !== this.#previewSeq) {
        return;
      }
      if (previewError instanceof Error && previewError.name === settings.AbortErrorName) {
        return;
      }
      this.#previewError = ErrorText.of(previewError);
      this.#previewResult = null;
    } finally {
      if (this.#previewAbort === controller) {
        this.#previewAbort = null;
      }
      if (!this.#destroyed && this.#isOpen && generation === this.#openGeneration && seq === this.#previewSeq) {
        this.#previewLoading = false;
        this.#render();
      }
    }
  }

  /**
   * @param {string} [returnFocusId]
   * @returns {void}
   */
  #render(returnFocusId = WorldTemplateEditor.Settings.Empty) {
    if (this.#documentRef === null || this.#destroyed || !this.#isOpen) {
      return;
    }
    FocusKeeper.keep({
      documentRef: this.#documentRef,
      containerElement: this.#container,
      scrollSelector: WorldTemplateEditor.Settings.ScrollSelector,
      returnFocusId,
      renderFn: () => {
        const settings = WorldTemplateEditor.Settings;
        const doc = this.#documentRef;
        const isBusy = this.#saving || this.#duplicating;
        const isSaved = this.#templateId !== null;
        const isDirty = this.hasUnsavedChanges();

    const root = doc.createElement(settings.Tag.Div);
    root.id = settings.Ids.Root;
    root.className = settings.Css.Editor;

    const header = doc.createElement(settings.Tag.Header);
    header.className = settings.Css.Header;

    const headerLeft = doc.createElement(settings.Tag.Div);
    headerLeft.className = settings.Css.HeaderLeft;
    headerLeft.append(
      this.#buildButton(settings.Text.Back, {
        id: settings.Ids.BackBtn,
        variant: settings.Variant.Ghost,
        compact: true,
        disabled: isBusy,
        onClick: () => {
          this.requestClose(() => {
            this.#onBack?.();
          });
        },
      }),
    );

    const heading = doc.createElement(settings.Tag.HeadingTwo);
    heading.className = settings.Css.Heading;
    heading.textContent = isSaved
      ? `${settings.Text.EditTitlePrefix}${this.#name.trim() || settings.Text.FallbackScenarioTitle}`
      : settings.Text.NewTitle;
    headerLeft.append(heading);

    if (this.#builtinKey !== null) {
      const starterPill = doc.createElement(settings.Tag.Span);
      starterPill.className = settings.Css.PillDefault;
      starterPill.textContent = settings.Text.StarterBadge;
      headerLeft.append(starterPill);
    }

    const headerActions = doc.createElement(settings.Tag.Div);
    headerActions.className = settings.Css.HeaderActions;

    const previewToggleBtn = this.#buildButton(
      this.#previewOpen ? settings.Text.HidePreview : settings.Text.PreviewResolved,
      {
        id: settings.Ids.PreviewToggleBtn,
        variant: settings.Variant.Secondary,
        compact: true,
        disabled: isBusy,
        onClick: () => {
          this.#previewOpen = !this.#previewOpen;
          if (this.#previewOpen) {
            this.#resetPreviewInputs();
            if (this.#templateId !== null && !this.hasUnsavedChanges()) {
              void this.#runPreview();
              return;
            }
          } else {
            this.#abortController(this.#previewAbort);
            this.#previewAbort = null;
          }
          this.#render(settings.Ids.PreviewToggleBtn);
        },
      },
    );
    previewToggleBtn.setAttribute(
      settings.Attr.AriaPressed,
      this.#previewOpen ? settings.Attr.True : settings.Attr.False,
    );
    headerActions.append(previewToggleBtn);

    if (isSaved) {
      headerActions.append(
        this.#buildButton(settings.Text.Duplicate, {
          id: settings.Ids.DuplicateBtn,
          variant: settings.Variant.Secondary,
          compact: true,
          busy: this.#duplicating,
          busyLabel: settings.Text.Duplicating,
          disabled: isBusy && !this.#duplicating,
          onClick: () => {
            if (isBusy || this.#templateId === null) {
              return;
            }
            /**
             * @returns {Promise<void>}
             */
            const executeDuplicate = async () => {
              const targetId = this.#templateId;
              const generation = this.#openGeneration;
              if (targetId === null || this.#duplicating) {
                return;
              }
              this.#duplicating = true;
              this.#clearBanner();
              this.#render(settings.Ids.DuplicateBtn);
              try {
                const response = await this.#api.duplicateWorldTemplate(targetId, {});
                if (this.#destroyed || !this.#isOpen || generation !== this.#openGeneration) {
                  return;
                }
                const duplicated = response?.template ?? response;
                this.#hydrateFromTemplate(duplicated);
                this.#setBanner(settings.Text.DuplicatedSuccess, settings.BannerLevel.Success);
                if (this.#onDuplicated !== null) {
                  await this.#onDuplicated(duplicated);
                }
              } catch (dupError) {
                if (this.#destroyed || !this.#isOpen || generation !== this.#openGeneration) {
                  return;
                }
                this.#setBanner(ErrorText.of(dupError), settings.BannerLevel.Danger);
              } finally {
                if (!this.#destroyed && this.#isOpen && generation === this.#openGeneration) {
                  this.#duplicating = false;
                  this.#render();
                }
              }
            };
            if (this.hasUnsavedChanges()) {
              this.#confirmModal.open({
                title: settings.Text.DuplicateDiscardTitle,
                message: settings.Text.DuplicateDiscardMessage,
                confirmLabel: settings.Text.DuplicateDiscardConfirm,
                busyLabel: settings.Text.Duplicating,
                onConfirm: executeDuplicate,
              });
              return;
            }
            void executeDuplicate();
          },
        }),
        this.#buildButton(settings.Text.Delete, {
          id: settings.Ids.DeleteBtn,
          variant: settings.Variant.Danger,
          compact: true,
          disabled: isBusy,
          onClick: () => {
            if (isBusy || this.#templateId === null) {
              return;
            }
            const targetId = this.#templateId;
            const targetName = this.#name.trim() || settings.Text.FallbackScenarioTitle;
            this.#confirmModal.open({
              title: settings.Text.DeleteTitle,
              message: `${settings.Text.DeleteMessagePrefix}${targetName}${settings.Text.DeleteMessageSuffix}`,
              confirmLabel: settings.Text.DeleteConfirmLabel,
              busyLabel: settings.Text.DeleteBusyLabel,
              onConfirm: async () => {
                await this.#api.deleteWorldTemplate(targetId);
                this.close();
                if (this.#onDeleted !== null) {
                  await this.#onDeleted(targetId);
                }
              },
            });
          },
        }),
      );
    }

    headerActions.append(
      this.#buildButton(settings.Text.Cancel, {
        id: settings.Ids.CancelBtn,
        variant: settings.Variant.Secondary,
        compact: true,
        disabled: isBusy,
        onClick: () => {
          this.requestClose(() => {
            this.#onBack?.();
          });
        },
      }),
      this.#buildButton(settings.Text.Save, {
        id: settings.Ids.SaveBtn,
        variant: settings.Variant.Primary,
        compact: true,
        busy: this.#saving,
        busyLabel: settings.Text.Saving,
        disabled: isBusy && !this.#saving,
        onClick: () => {
          void this.#handleSave();
        },
      }),
    );

    header.append(headerLeft, headerActions);
    root.append(header);

    if (this.#banner !== null) {
      const levelClass = this.#banner.level === settings.BannerLevel.Danger
        ? settings.Css.AlertDanger
        : this.#banner.level === settings.BannerLevel.Success
          ? settings.Css.AlertSuccess
          : this.#banner.level === settings.BannerLevel.Warning
            ? settings.Css.AlertWarning
            : settings.Css.AlertInfo;
      root.append(
        AlertBanner.build({
          documentRef: doc,
          message: this.#banner.message,
          className: levelClass,
          isAlertRole: this.#banner.level === settings.BannerLevel.Danger,
          onDismiss: () => {
            this.#clearBanner();
            this.#render();
          },
        }),
      );
    }

    if (this.#previewOpen) {
      const previewPanel = doc.createElement(settings.Tag.Section);
      previewPanel.id = settings.Ids.PreviewPanel;
      previewPanel.className = settings.Css.PreviewPanel;

      const previewHeader = doc.createElement(settings.Tag.Div);
      previewHeader.className = settings.Css.CardHeader;
      const previewHeading = doc.createElement(settings.Tag.HeadingThree);
      previewHeading.className = settings.Css.CardTitle;
      previewHeading.textContent = settings.Text.PreviewHeading;
      previewHeader.append(previewHeading);

      if (isSaved && !isDirty) {
        previewHeader.append(
          this.#buildButton(settings.Text.PreviewRunBtn, {
            id: settings.Ids.PreviewRunBtn,
            variant: settings.Variant.Primary,
            compact: true,
            busy: this.#previewLoading,
            busyLabel: settings.Text.PreviewRunning,
            onClick: () => {
              void this.#runPreview();
            },
          }),
        );
      }
      previewPanel.append(previewHeader);

      if (!isSaved || isDirty) {
        previewPanel.append(
          AlertBanner.build({
            documentRef: doc,
            message: settings.Text.PreviewSaveFirst,
            className: settings.Css.AlertWarning,
          }),
          this.#buildButton(settings.Text.PreviewSaveAndRun, {
            id: settings.Ids.PreviewSaveRunBtn,
            variant: settings.Variant.Primary,
            compact: true,
            busy: this.#saving,
            busyLabel: settings.Text.Saving,
            onClick: () => {
              void this.#handleSave();
            },
          }),
        );
      } else {
        const previewControls = doc.createElement(settings.Tag.Div);
        previewControls.className = settings.Css.PreviewControls;

        if (this.#variables.length > settings.Zero) {
          const varSub = doc.createElement(settings.Tag.HeadingFour);
          varSub.className = settings.Css.SubTitle;
          varSub.textContent = settings.Text.PreviewVariablesSubheading;
          previewControls.append(varSub);

          const varGrid = doc.createElement(settings.Tag.Div);
          varGrid.className = settings.Css.GridTwo;
          for (const variable of this.#variables) {
            const key = variable.key.trim();
            if (key.length === settings.Zero) {
              continue;
            }
            const currentVal = Object.hasOwn(this.#previewVariableValues, key)
              ? this.#previewVariableValues[key]
              : variable.defaultValue;
            const controlId = `${settings.Ids.PreviewVarPrefix}${key}`;
            let control;
            if (variable.type === settings.VariableType.Select) {
              const optionItems = [
                { value: settings.Empty, label: settings.Text.SelectEmptyOption },
                ...variable.optionsText
                  .split(settings.OptionsSplitPattern)
                  .map((item) => item.trim())
                  .filter((item) => item.length > settings.Zero)
                  .map((item) => ({ value: item, label: item })),
              ];
              control = this.#buildSelect({
                id: controlId,
                options: optionItems,
                value: currentVal,
                disabled: this.#previewLoading,
                onChange: (nextValue) => {
                  this.#previewVariableValues[key] = nextValue;
                },
              });
            } else if (variable.type === settings.VariableType.Multiline) {
              control = doc.createElement(settings.Tag.Textarea);
              control.id = controlId;
              control.className = settings.Css.FieldControl;
              control.rows = settings.VariableMultilineRows;
              control.value = currentVal;
              control.disabled = this.#previewLoading;
              control.addEventListener(settings.Event.Input, () => {
                this.#previewVariableValues[key] = control.value;
              });
            } else {
              control = doc.createElement(settings.Tag.Input);
              control.id = controlId;
              control.type = settings.InputType.Text;
              control.className = settings.Css.FieldControl;
              control.value = currentVal;
              control.disabled = this.#previewLoading;
              control.addEventListener(settings.Event.Input, () => {
                this.#previewVariableValues[key] = control.value;
              });
            }
            varGrid.append(this.#buildField(variable.label || key, control));
          }
          previewControls.append(varGrid);
        }

        if (this.#entries.length > settings.Zero) {
          const entriesSub = doc.createElement(settings.Tag.HeadingFour);
          entriesSub.className = settings.Css.SubTitle;
          entriesSub.textContent = settings.Text.PreviewEntriesSubheading;
          previewControls.append(entriesSub);

          const checkGrid = doc.createElement(settings.Tag.Div);
          checkGrid.className = settings.Css.CheckboxGrid;
          for (const entry of this.#entries) {
            if (entry.id === null) {
              continue;
            }
            const entryId = entry.id;
            const checkRow = doc.createElement(settings.Tag.Label);
            checkRow.className = settings.Css.CheckboxRow;
            const checkbox = doc.createElement(settings.Tag.Input);
            checkbox.id = `${settings.Ids.PreviewEntryCheckPrefix}${entryId}`;
            checkbox.type = settings.InputType.Checkbox;
            checkbox.checked = this.#previewSelectedEntryIds.has(entryId);
            checkbox.disabled = this.#previewLoading;
            checkbox.addEventListener(settings.Event.Change, () => {
              if (checkbox.checked) {
                this.#previewSelectedEntryIds.add(entryId);
              } else {
                this.#previewSelectedEntryIds.delete(entryId);
              }
            });
            const labelSpan = doc.createElement(settings.Tag.Span);
            labelSpan.textContent = entry.term;
            checkRow.append(checkbox, labelSpan);
            checkGrid.append(checkRow);
          }
          previewControls.append(checkGrid);
        }

        previewPanel.append(previewControls);

        if (this.#previewError.length > settings.Zero) {
          previewPanel.append(
            AlertBanner.build({
              documentRef: doc,
              message: this.#previewError,
              className: settings.Css.AlertDanger,
              isAlertRole: true,
              onDismiss: () => {
                this.#previewError = settings.Empty;
                this.#render();
              },
            }),
          );
        }

        if (this.#previewLoading) {
          const loadingNote = doc.createElement(settings.Tag.Div);
          loadingNote.className = settings.Css.ItemMeta;
          loadingNote.textContent = settings.Text.PreviewLoading;
          previewPanel.append(loadingNote);
        } else if (this.#previewResult !== null) {
          const resolvedErrors = Array.isArray(this.#previewResult.errors) ? this.#previewResult.errors : [];
          if (resolvedErrors.length > settings.Zero) {
            const errBox = doc.createElement(settings.Tag.Div);
            errBox.className = settings.Css.AlertDanger;
            const errTitle = doc.createElement(settings.Tag.HeadingFour);
            errTitle.className = settings.Css.SubTitle;
            errTitle.textContent = settings.Text.PreviewErrorsHeading;
            const errList = doc.createElement(settings.Tag.Ul);
            errList.className = settings.Css.IssueList;
            for (const issue of resolvedErrors) {
              const li = doc.createElement(settings.Tag.Li);
              li.textContent = `${issue.field}${settings.Text.ColonSpace}${issue.message}`;
              errList.append(li);
            }
            errBox.append(errTitle, errList);
            previewPanel.append(errBox);
          }

          const resolvedWarnings = Array.isArray(this.#previewResult.warnings) ? this.#previewResult.warnings : [];
          if (resolvedWarnings.length > settings.Zero) {
            const warnBox = doc.createElement(settings.Tag.Div);
            warnBox.className = settings.Css.AlertWarning;
            const warnTitle = doc.createElement(settings.Tag.HeadingFour);
            warnTitle.className = settings.Css.SubTitle;
            warnTitle.textContent = settings.Text.PreviewWarningsHeading;
            const warnList = doc.createElement(settings.Tag.Ul);
            warnList.className = settings.Css.IssueList;
            for (const warning of resolvedWarnings) {
              const li = doc.createElement(settings.Tag.Li);
              li.textContent = `${warning.field}${settings.Text.ColonSpace}${warning.message}`;
              warnList.append(li);
            }
            warnBox.append(warnTitle, warnList);
            previewPanel.append(warnBox);
          }

          const resolvedEntries = Array.isArray(this.#previewResult.entries) ? this.#previewResult.entries : [];
          if (resolvedEntries.length === settings.Zero) {
            previewPanel.append(
              AlertBanner.build({
                documentRef: doc,
                message: settings.Text.PreviewEmpty,
                className: settings.Css.AlertInfo,
              }),
            );
          } else {
            const listEl = doc.createElement(settings.Tag.Div);
            listEl.className = settings.Css.PreviewList;
            for (const resolvedEntry of resolvedEntries) {
              const card = doc.createElement(settings.Tag.Div);
              card.className = settings.Css.PreviewEntryCard;

              const row = doc.createElement(settings.Tag.Div);
              row.className = settings.Css.CardRow;
              const termSpan = doc.createElement(settings.Tag.Span);
              termSpan.className = settings.Css.ItemTitle;
              termSpan.textContent = resolvedEntry.term;
              const catBadge = doc.createElement(settings.Tag.Span);
              catBadge.className = settings.Css.PillDefault;
              catBadge.textContent = GlossaryTab.categoryLabel(resolvedEntry.category);
              row.append(termSpan, catBadge);
              card.append(row);

              if (Array.isArray(resolvedEntry.aliases) && resolvedEntry.aliases.length > settings.Zero) {
                const aliasMeta = doc.createElement(settings.Tag.Div);
                aliasMeta.className = settings.Css.ItemMeta;
                aliasMeta.textContent = `${settings.Text.PreviewAliasesPrefix}${resolvedEntry.aliases.join(settings.JoinSeparator)}`;
                card.append(aliasMeta);
              }

              const defP = doc.createElement(settings.Tag.Paragraph);
              defP.className = settings.Css.ItemCopy;
              defP.textContent = resolvedEntry.definition;
              card.append(defP);

              if (typeof resolvedEntry.secretNotes === settings.ValueType.String && resolvedEntry.secretNotes.length > settings.Zero) {
                const secretP = doc.createElement(settings.Tag.Paragraph);
                secretP.className = settings.Css.ItemMeta;
                secretP.textContent = `${settings.Text.PreviewSecretPrefix}${resolvedEntry.secretNotes}`;
                card.append(secretP);
              }
              listEl.append(card);
            }
            previewPanel.append(listEl);
          }
        }
      }
      root.append(previewPanel);
    }

    const identityCard = doc.createElement(settings.Tag.Section);
    identityCard.className = settings.Css.Card;
    const identityTitle = doc.createElement(settings.Tag.HeadingThree);
    identityTitle.className = settings.Css.CardTitle;
    identityTitle.textContent = settings.Text.IdentityHeading;
    identityCard.append(identityTitle);

    const nameInput = doc.createElement(settings.Tag.Input);
    nameInput.id = settings.Ids.NameInput;
    nameInput.type = settings.InputType.Text;
    nameInput.className = settings.Css.FieldControl;
    nameInput.required = true;
    nameInput.setAttribute(settings.Attr.AriaRequired, settings.Attr.True);
    if (this.#invalidFields.has(settings.Ids.NameInput)) {
      nameInput.setAttribute(settings.Attr.AriaInvalid, settings.Attr.True);
    }
    nameInput.maxLength = settings.MaxNameLength;
    nameInput.placeholder = settings.Text.NamePlaceholder;
    nameInput.value = this.#name;
    nameInput.disabled = isBusy;
    nameInput.addEventListener(settings.Event.Input, () => {
      this.#name = nameInput.value;
      this.#invalidFields.delete(settings.Ids.NameInput);
      nameInput.removeAttribute(settings.Attr.AriaInvalid);
    });
    identityCard.append(this.#buildField(settings.Text.NameLabel, nameInput, { required: true }));

    const descArea = doc.createElement(settings.Tag.Textarea);
    descArea.id = settings.Ids.DescriptionInput;
    descArea.className = settings.Css.FieldControl;
    descArea.rows = settings.DescriptionRows;
    descArea.maxLength = settings.MaxDescriptionLength;
    if (this.#invalidFields.has(settings.Ids.DescriptionInput)) {
      descArea.setAttribute(settings.Attr.AriaInvalid, settings.Attr.True);
    }
    descArea.placeholder = settings.Text.DescriptionPlaceholder;
    descArea.value = this.#description;
    descArea.disabled = isBusy;
    descArea.addEventListener(settings.Event.Input, () => {
      this.#description = descArea.value;
      this.#invalidFields.delete(settings.Ids.DescriptionInput);
      descArea.removeAttribute(settings.Attr.AriaInvalid);
    });
    identityCard.append(this.#buildField(settings.Text.DescriptionLabel, descArea));

    const tagsInput = doc.createElement(settings.Tag.Input);
    tagsInput.id = settings.Ids.TagsInput;
    tagsInput.type = settings.InputType.Text;
    tagsInput.className = settings.Css.FieldControl;
    if (this.#invalidFields.has(settings.Ids.TagsInput)) {
      tagsInput.setAttribute(settings.Attr.AriaInvalid, settings.Attr.True);
    }
    tagsInput.placeholder = settings.Text.TagsPlaceholder;
    tagsInput.value = this.#tagsText;
    tagsInput.disabled = isBusy;
    tagsInput.addEventListener(settings.Event.Input, () => {
      this.#tagsText = tagsInput.value;
      this.#invalidFields.delete(settings.Ids.TagsInput);
      tagsInput.removeAttribute(settings.Attr.AriaInvalid);
    });
    identityCard.append(this.#buildField(settings.Text.TagsLabel, tagsInput));
    root.append(identityCard);

    const varsCard = doc.createElement(settings.Tag.Section);
    varsCard.className = settings.Css.Card;
    const varsHeader = doc.createElement(settings.Tag.Div);
    varsHeader.className = settings.Css.CardHeader;
    const varsTitle = doc.createElement(settings.Tag.HeadingThree);
    varsTitle.className = settings.Css.CardTitle;
    varsTitle.textContent = `${settings.Text.VariablesHeading}${settings.Text.CountOpen}${this.#variables.length}${settings.Text.CountClose}`;
    varsHeader.append(
      varsTitle,
      this.#buildButton(settings.Text.AddVariable, {
        id: settings.Ids.AddVarBtn,
        variant: settings.Variant.Secondary,
        compact: true,
        disabled: isBusy || this.#variables.length >= settings.MaxVariables,
        onClick: () => {
          this.#variables.push({
            key: settings.Empty,
            label: settings.Empty,
            type: settings.VariableType.Text,
            defaultValue: settings.Empty,
            optionsText: settings.Empty,
            helpText: settings.Empty,
          });
          this.#render(`${settings.Ids.VarKeyPrefix}${this.#variables.length - settings.One}`);
        },
      }),
    );
    varsCard.append(varsHeader);

    if (this.#variables.length === settings.Zero) {
      const emptyVars = doc.createElement(settings.Tag.Div);
      emptyVars.className = settings.Css.ItemMeta;
      emptyVars.textContent = settings.Text.NoVariables;
      varsCard.append(emptyVars);
    } else {
      const varList = doc.createElement(settings.Tag.Div);
      varList.className = settings.Css.VarList;
      for (let varIndex = settings.Zero; varIndex < this.#variables.length; varIndex += settings.One) {
        const variable = this.#variables[varIndex];
        const row = doc.createElement(settings.Tag.Div);
        row.className = settings.Css.VarRow;

        const rowHeader = doc.createElement(settings.Tag.Div);
        rowHeader.className = settings.Css.VarHeader;
        const tokenPill = doc.createElement(settings.Tag.Code);
        tokenPill.className = settings.Css.TokenPill;
        tokenPill.textContent = variable.key.trim().length > settings.Zero
          ? `${settings.PlaceholderPrefix}${variable.key.trim()}${settings.PlaceholderSuffix}`
          : settings.PlaceholderEmpty;
        rowHeader.append(
          tokenPill,
          this.#buildButton(settings.Text.Remove, {
            id: `${settings.Ids.VarRemovePrefix}${varIndex}`,
            variant: settings.Variant.Ghost,
            compact: true,
            disabled: isBusy,
            onClick: () => {
              this.#variables.splice(varIndex, settings.One);
              this.#render();
            },
          }),
        );
        row.append(rowHeader);

        const rowGrid = doc.createElement(settings.Tag.Div);
        rowGrid.className = settings.Css.GridTwo;

        const keyId = `${settings.Ids.VarKeyPrefix}${varIndex}`;
        const keyInput = doc.createElement(settings.Tag.Input);
        keyInput.id = keyId;
        keyInput.type = settings.InputType.Text;
        keyInput.className = settings.Css.FieldControl;
        keyInput.required = true;
        keyInput.setAttribute(settings.Attr.AriaRequired, settings.Attr.True);
        if (this.#invalidFields.has(keyId)) {
          keyInput.setAttribute(settings.Attr.AriaInvalid, settings.Attr.True);
        }
        keyInput.placeholder = settings.Text.VarKeyPlaceholder;
        keyInput.value = variable.key;
        keyInput.disabled = isBusy;
        keyInput.addEventListener(settings.Event.Input, () => {
          variable.key = keyInput.value;
          const clean = keyInput.value.trim();
          tokenPill.textContent = clean.length > settings.Zero
            ? `${settings.PlaceholderPrefix}${clean}${settings.PlaceholderSuffix}`
            : settings.PlaceholderEmpty;
          this.#invalidFields.delete(keyId);
          keyInput.removeAttribute(settings.Attr.AriaInvalid);
        });
        rowGrid.append(this.#buildField(settings.Text.VarKeyLabel, keyInput, { required: true }));

        const labelId = `${settings.Ids.VarLabelPrefix}${varIndex}`;
        const labelInput = doc.createElement(settings.Tag.Input);
        labelInput.id = labelId;
        labelInput.type = settings.InputType.Text;
        labelInput.className = settings.Css.FieldControl;
        labelInput.required = true;
        labelInput.setAttribute(settings.Attr.AriaRequired, settings.Attr.True);
        if (this.#invalidFields.has(labelId)) {
          labelInput.setAttribute(settings.Attr.AriaInvalid, settings.Attr.True);
        }
        labelInput.maxLength = settings.MaxVariableLabelLength;
        labelInput.placeholder = settings.Text.VarLabelPlaceholder;
        labelInput.value = variable.label;
        labelInput.disabled = isBusy;
        labelInput.addEventListener(settings.Event.Input, () => {
          variable.label = labelInput.value;
          this.#invalidFields.delete(labelId);
          labelInput.removeAttribute(settings.Attr.AriaInvalid);
        });
        rowGrid.append(this.#buildField(settings.Text.VarLabelLabel, labelInput, { required: true }));

        const typeSelect = this.#buildSelect({
          id: `${settings.Ids.VarTypePrefix}${varIndex}`,
          options: settings.VariableTypeOptions,
          value: variable.type,
          disabled: isBusy,
          onChange: (nextType) => {
            variable.type = nextType;
            this.#render(`${settings.Ids.VarTypePrefix}${varIndex}`);
          },
        });
        rowGrid.append(this.#buildField(settings.Text.VarTypeLabel, typeSelect));

        const defaultId = `${settings.Ids.VarDefaultPrefix}${varIndex}`;
        let defaultControl;
        if (variable.type === settings.VariableType.Multiline) {
          defaultControl = doc.createElement(settings.Tag.Textarea);
          defaultControl.rows = settings.VariableMultilineRows;
        } else {
          defaultControl = doc.createElement(settings.Tag.Input);
          defaultControl.type = settings.InputType.Text;
        }
        defaultControl.id = defaultId;
        defaultControl.className = settings.Css.FieldControl;
        defaultControl.maxLength = settings.MaxVariableDefaultLength;
        if (this.#invalidFields.has(defaultId)) {
          defaultControl.setAttribute(settings.Attr.AriaInvalid, settings.Attr.True);
        }
        defaultControl.placeholder = settings.Text.VarDefaultPlaceholder;
        defaultControl.value = variable.defaultValue;
        defaultControl.disabled = isBusy;
        defaultControl.addEventListener(settings.Event.Input, () => {
          variable.defaultValue = defaultControl.value;
          this.#invalidFields.delete(defaultId);
          defaultControl.removeAttribute(settings.Attr.AriaInvalid);
        });
        rowGrid.append(this.#buildField(settings.Text.VarDefaultLabel, defaultControl));

        if (variable.type === settings.VariableType.Select) {
          const optionsId = `${settings.Ids.VarOptionsPrefix}${varIndex}`;
          const optionsInput = doc.createElement(settings.Tag.Textarea);
          optionsInput.id = optionsId;
          optionsInput.rows = settings.VarOptionsRows;
          optionsInput.className = settings.Css.FieldControl;
          optionsInput.required = true;
          optionsInput.setAttribute(settings.Attr.AriaRequired, settings.Attr.True);
          if (this.#invalidFields.has(optionsId)) {
            optionsInput.setAttribute(settings.Attr.AriaInvalid, settings.Attr.True);
          }
          optionsInput.placeholder = settings.Text.VarOptionsPlaceholder;
          optionsInput.value = variable.optionsText;
          optionsInput.disabled = isBusy;
          optionsInput.addEventListener(settings.Event.Input, () => {
            variable.optionsText = optionsInput.value;
            this.#invalidFields.delete(optionsId);
            optionsInput.removeAttribute(settings.Attr.AriaInvalid);
          });
          rowGrid.append(this.#buildField(settings.Text.VarOptionsLabel, optionsInput, { required: true }));
        }

        const helpId = `${settings.Ids.VarHelpPrefix}${varIndex}`;
        const helpInput = doc.createElement(settings.Tag.Input);
        helpInput.id = helpId;
        helpInput.type = settings.InputType.Text;
        helpInput.className = settings.Css.FieldControl;
        helpInput.maxLength = settings.MaxVariableHelpLength;
        if (this.#invalidFields.has(helpId)) {
          helpInput.setAttribute(settings.Attr.AriaInvalid, settings.Attr.True);
        }
        helpInput.placeholder = settings.Text.VarHelpPlaceholder;
        helpInput.value = variable.helpText;
        helpInput.disabled = isBusy;
        helpInput.addEventListener(settings.Event.Input, () => {
          variable.helpText = helpInput.value;
          this.#invalidFields.delete(helpId);
          helpInput.removeAttribute(settings.Attr.AriaInvalid);
        });
        rowGrid.append(this.#buildField(settings.Text.VarHelpLabel, helpInput));

        row.append(rowGrid);
        varList.append(row);
      }
      varsCard.append(varList);
    }
    root.append(varsCard);

    const entriesCard = doc.createElement(settings.Tag.Section);
    entriesCard.className = settings.Css.Card;
    const entriesHeader = doc.createElement(settings.Tag.Div);
    entriesHeader.className = settings.Css.CardHeader;
    const entriesTitle = doc.createElement(settings.Tag.HeadingThree);
    entriesTitle.className = settings.Css.CardTitle;
    entriesTitle.textContent = `${settings.Text.EntriesHeading}${settings.Text.CountOpen}${this.#entries.length}${settings.Text.CountClose}`;
    const entriesHeaderActions = doc.createElement(settings.Tag.Div);
    entriesHeaderActions.className = settings.Css.HeaderGroup;
    entriesHeaderActions.append(
      this.#buildButton(settings.Text.AiGenerateEntries, {
        id: settings.Ids.AiEntriesToggleBtn,
        variant: settings.Variant.Secondary,
        compact: true,
        disabled: isBusy || this.#aiEntriesBusy,
        onClick: () => {
          this.#aiEntriesOpen = !this.#aiEntriesOpen;
          this.#aiEntriesError = settings.Empty;
          this.#render(this.#aiEntriesOpen ? settings.Ids.AiEntriesGuidance : settings.Ids.AiEntriesToggleBtn);
        },
      }),
      this.#buildButton(settings.Text.AddEntry, {
        id: settings.Ids.AddEntryBtn,
        variant: settings.Variant.Secondary,
        compact: true,
        disabled: isBusy || this.#entries.length >= settings.MaxEntries,
        onClick: () => {
          this.#entries.push({
            id: null,
            term: settings.Empty,
            category: GlossaryTab.DefaultLoreCategory,
            aliasesText: settings.Empty,
            definition: settings.Empty,
            secretNotes: settings.Empty,
            alwaysActive: false,
            defaultIncluded: true,
          });
          this.#render(`${settings.Ids.EntryTermPrefix}${this.#entries.length - settings.One}`);
        },
      }),
    );
    entriesHeader.append(entriesTitle, entriesHeaderActions);
    entriesCard.append(entriesHeader);

    if (this.#aiEntriesOpen) {
      const aiPanel = doc.createElement(settings.Tag.Div);
      aiPanel.className = settings.Css.AiPanel;

      const guidanceArea = doc.createElement(settings.Tag.Textarea);
      guidanceArea.id = settings.Ids.AiEntriesGuidance;
      guidanceArea.className = settings.Css.FieldControl;
      guidanceArea.rows = settings.GuidanceRows;
      guidanceArea.placeholder = settings.Text.AiEntriesGuidancePlaceholder;
      guidanceArea.value = this.#aiEntriesGuidance;
      guidanceArea.disabled = this.#aiEntriesBusy;
      guidanceArea.addEventListener(settings.Event.Input, () => {
        this.#aiEntriesGuidance = guidanceArea.value;
      });
      aiPanel.append(this.#buildField(settings.Text.AiEntriesGuidanceLabel, guidanceArea));

      const countInput = doc.createElement(settings.Tag.Input);
      countInput.id = settings.Ids.AiEntriesCount;
      countInput.type = settings.InputType.Number;
      countInput.className = settings.Css.FieldControl;
      countInput.min = String(settings.MinAiEntryCount);
      countInput.max = String(settings.MaxAiEntryCount);
      countInput.step = settings.Text.StepOne;
      countInput.value = this.#aiEntriesCount;
      countInput.disabled = this.#aiEntriesBusy;
      countInput.addEventListener(settings.Event.Input, () => {
        this.#aiEntriesCount = countInput.value;
      });
      aiPanel.append(this.#buildField(settings.Text.AiEntriesCountLabel, countInput));

      if (this.#aiEntriesError.length > settings.Zero) {
        aiPanel.append(
          AlertBanner.build({
            documentRef: doc,
            message: this.#aiEntriesError,
            className: settings.Css.AlertDanger,
            isAlertRole: true,
            onDismiss: () => {
              this.#aiEntriesError = settings.Empty;
              this.#render();
            },
          }),
        );
      }

      const aiActions = doc.createElement(settings.Tag.Div);
      aiActions.className = settings.Css.ActionsEnd;
      aiActions.append(
        this.#buildButton(settings.Text.Cancel, {
          id: settings.Ids.AiEntriesCancelBtn,
          variant: settings.Variant.Secondary,
          compact: true,
          onClick: () => {
            this.#abortController(this.#aiEntriesAbort);
            this.#aiEntriesAbort = null;
            this.#aiEntriesBusy = false;
            this.#aiEntriesOpen = false;
            this.#aiEntriesError = settings.Empty;
            this.#render(settings.Ids.AiEntriesToggleBtn);
          },
        }),
        this.#buildButton(settings.Text.Generate, {
          id: settings.Ids.AiEntriesSubmitBtn,
          variant: settings.Variant.Primary,
          compact: true,
          busy: this.#aiEntriesBusy,
          busyLabel: settings.Text.Generating,
          onClick: async () => {
            if (this.#aiEntriesBusy) {
              return;
            }
            const trimmedCount = this.#aiEntriesCount.trim();
            const parsedCount = Number.parseInt(trimmedCount, settings.DecimalRadix);
            if (
              !settings.DigitsPattern.test(trimmedCount) ||
              !Number.isSafeInteger(parsedCount) ||
              parsedCount < settings.MinAiEntryCount ||
              parsedCount > settings.MaxAiEntryCount
            ) {
              this.#aiEntriesError = settings.Errors.AiCountInvalid;
              this.#render(settings.Ids.AiEntriesCount);
              return;
            }
            this.#abortController(this.#aiEntriesAbort);
            const controller = new AbortController();
            const generation = this.#openGeneration;
            this.#aiEntriesAbort = controller;
            this.#aiEntriesBusy = true;
            this.#aiEntriesError = settings.Empty;
            this.#render(settings.Ids.AiEntriesSubmitBtn);
            try {
              const scenarioTitle = this.#name.trim() || settings.Text.FallbackScenarioTitle;
              const scenarioPremise = this.#description.trim() || scenarioTitle;
              const generated = await this.#api.generateGlossary(
                {
                  scenario: { title: scenarioTitle, premise: scenarioPremise },
                  existingEntries: this.#entries
                    .filter((entry) => entry.term.trim().length > settings.Zero)
                    .map((entry) => ({
                      term: entry.term.trim(),
                      category: entry.category,
                      definition: entry.definition.trim(),
                    })),
                  guidance: this.#aiEntriesGuidance.trim(),
                  count: parsedCount,
                },
                { signal: controller.signal },
              );
              if (this.#destroyed || !this.#isOpen || generation !== this.#openGeneration || this.#aiEntriesAbort !== controller) {
                return;
              }
              const items = Array.isArray(generated) ? generated : [];
              const remainingSlots = Math.max(settings.Zero, settings.MaxEntries - this.#entries.length);
              const addedItems = items.slice(settings.Zero, remainingSlots);
              for (const item of addedItems) {
                this.#entries.push({
                  id: null,
                  term: typeof item?.term === settings.ValueType.String ? item.term : settings.Empty,
                  category: GlossaryTab.normalizeCategory(item?.category),
                  aliasesText: Array.isArray(item?.aliases) ? item.aliases.join(settings.JoinSeparator) : settings.Empty,
                  definition: typeof item?.definition === settings.ValueType.String ? item.definition : settings.Empty,
                  secretNotes: typeof item?.secretNotes === settings.ValueType.String ? item.secretNotes : settings.Empty,
                  alwaysActive: Boolean(item?.alwaysActive),
                  defaultIncluded: true,
                });
              }
              this.#aiEntriesOpen = false;
              this.#setBanner(
                `${settings.Text.AiEntriesSuccessPrefix}${addedItems.length}${settings.Text.AiEntriesSuccessSuffix}`,
                settings.BannerLevel.Success,
              );
            } catch (genError) {
              if (this.#destroyed || !this.#isOpen || generation !== this.#openGeneration || this.#aiEntriesAbort !== controller) {
                return;
              }
              if (genError instanceof Error && genError.name === settings.AbortErrorName) {
                return;
              }
              this.#aiEntriesError = ErrorText.of(genError);
            } finally {
              if (this.#aiEntriesAbort === controller) {
                this.#aiEntriesAbort = null;
              }
              if (!this.#destroyed && this.#isOpen && generation === this.#openGeneration) {
                this.#aiEntriesBusy = false;
                this.#render();
              }
            }
          },
        }),
      );
      aiPanel.append(aiActions);
      entriesCard.append(aiPanel);
    }

    if (this.#entries.length === settings.Zero) {
      const emptyEntries = doc.createElement(settings.Tag.Div);
      emptyEntries.className = settings.Css.ItemMeta;
      emptyEntries.textContent = settings.Text.NoEntries;
      entriesCard.append(emptyEntries);
    } else {
      const entryList = doc.createElement(settings.Tag.Div);
      entryList.className = settings.Css.EntryList;
      for (let entryIndex = settings.Zero; entryIndex < this.#entries.length; entryIndex += settings.One) {
        const entry = this.#entries[entryIndex];
        const card = doc.createElement(settings.Tag.Div);
        card.className = settings.Css.EntryCard;

        const topGrid = doc.createElement(settings.Tag.Div);
        topGrid.className = settings.Css.GridTwo;

        const termId = `${settings.Ids.EntryTermPrefix}${entryIndex}`;
        const termInput = doc.createElement(settings.Tag.Input);
        termInput.id = termId;
        termInput.type = settings.InputType.Text;
        termInput.className = settings.Css.FieldControl;
        termInput.required = true;
        termInput.setAttribute(settings.Attr.AriaRequired, settings.Attr.True);
        if (this.#invalidFields.has(termId)) {
          termInput.setAttribute(settings.Attr.AriaInvalid, settings.Attr.True);
        }
        termInput.maxLength = settings.MaxEntryTermLength;
        termInput.placeholder = settings.Text.TermPlaceholder;
        termInput.value = entry.term;
        termInput.disabled = isBusy;
        termInput.addEventListener(settings.Event.Input, () => {
          entry.term = termInput.value;
          this.#invalidFields.delete(termId);
          termInput.removeAttribute(settings.Attr.AriaInvalid);
        });
        topGrid.append(this.#buildField(settings.Text.TermLabel, termInput, { required: true }));

        const categorySelect = this.#buildSelect({
          id: `${settings.Ids.EntryCategoryPrefix}${entryIndex}`,
          options: GlossaryTab.LoreCategoryOptions,
          value: GlossaryTab.normalizeCategory(entry.category),
          disabled: isBusy,
          onChange: (nextCategory) => {
            entry.category = nextCategory;
          },
        });
        topGrid.append(this.#buildField(settings.Text.CategoryLabel, categorySelect));
        card.append(topGrid);

        const aliasesId = `${settings.Ids.EntryAliasesPrefix}${entryIndex}`;
        const aliasesInput = doc.createElement(settings.Tag.Input);
        aliasesInput.id = aliasesId;
        aliasesInput.type = settings.InputType.Text;
        aliasesInput.className = settings.Css.FieldControl;
        if (this.#invalidFields.has(aliasesId)) {
          aliasesInput.setAttribute(settings.Attr.AriaInvalid, settings.Attr.True);
        }
        aliasesInput.placeholder = settings.Text.AliasesPlaceholder;
        aliasesInput.value = entry.aliasesText;
        aliasesInput.disabled = isBusy;
        aliasesInput.addEventListener(settings.Event.Input, () => {
          entry.aliasesText = aliasesInput.value;
          this.#invalidFields.delete(aliasesId);
          aliasesInput.removeAttribute(settings.Attr.AriaInvalid);
        });
        card.append(this.#buildField(settings.Text.AliasesLabel, aliasesInput));

        const checkGrid = doc.createElement(settings.Tag.Div);
        checkGrid.className = settings.Css.CheckboxGrid;

        const alwaysRow = doc.createElement(settings.Tag.Label);
        alwaysRow.className = settings.Css.CheckboxRow;
        const alwaysCheck = doc.createElement(settings.Tag.Input);
        alwaysCheck.id = `${settings.Ids.EntryAlwaysPrefix}${entryIndex}`;
        alwaysCheck.type = settings.InputType.Checkbox;
        alwaysCheck.checked = entry.alwaysActive;
        alwaysCheck.disabled = isBusy;
        alwaysCheck.addEventListener(settings.Event.Change, () => {
          entry.alwaysActive = alwaysCheck.checked;
        });
        const alwaysText = doc.createElement(settings.Tag.Span);
        alwaysText.textContent = settings.Text.AlwaysActiveLabel;
        alwaysRow.append(alwaysCheck, alwaysText);

        const defaultIncRow = doc.createElement(settings.Tag.Label);
        defaultIncRow.className = settings.Css.CheckboxRow;
        const defaultIncCheck = doc.createElement(settings.Tag.Input);
        defaultIncCheck.id = `${settings.Ids.EntryDefaultPrefix}${entryIndex}`;
        defaultIncCheck.type = settings.InputType.Checkbox;
        defaultIncCheck.checked = entry.defaultIncluded;
        defaultIncCheck.disabled = isBusy;
        defaultIncCheck.addEventListener(settings.Event.Change, () => {
          entry.defaultIncluded = defaultIncCheck.checked;
        });
        const defaultIncText = doc.createElement(settings.Tag.Span);
        defaultIncText.textContent = settings.Text.DefaultIncludedLabel;
        defaultIncRow.append(defaultIncCheck, defaultIncText);

        checkGrid.append(alwaysRow, defaultIncRow);
        card.append(checkGrid);

        const defId = `${settings.Ids.EntryDefPrefix}${entryIndex}`;
        const defCounter = doc.createElement(settings.Tag.Span);
        defCounter.className = settings.Css.CharCounter;
        defCounter.textContent = `${Array.from(entry.definition).length}${settings.SlashSeparator}${settings.MaxEntryDefinitionLength}`;
        const defArea = doc.createElement(settings.Tag.Textarea);
        defArea.id = defId;
        defArea.className = settings.Css.FieldControl;
        defArea.rows = settings.DefinitionRows;
        defArea.required = true;
        defArea.setAttribute(settings.Attr.AriaRequired, settings.Attr.True);
        if (this.#invalidFields.has(defId)) {
          defArea.setAttribute(settings.Attr.AriaInvalid, settings.Attr.True);
        }
        defArea.maxLength = settings.MaxEntryDefinitionLength;
        defArea.placeholder = settings.Text.DefinitionPlaceholder;
        defArea.value = entry.definition;
        defArea.disabled = isBusy;
        defArea.addEventListener(settings.Event.Input, () => {
          entry.definition = defArea.value;
          defCounter.textContent = `${Array.from(defArea.value).length}${settings.SlashSeparator}${settings.MaxEntryDefinitionLength}`;
          this.#invalidFields.delete(defId);
          defArea.removeAttribute(settings.Attr.AriaInvalid);
        });
        card.append(this.#buildField(settings.Text.DefinitionLabel, defArea, { required: true, counterElement: defCounter }));

        const secretId = `${settings.Ids.EntrySecretPrefix}${entryIndex}`;
        const secretCounter = doc.createElement(settings.Tag.Span);
        secretCounter.className = settings.Css.CharCounter;
        secretCounter.textContent = `${Array.from(entry.secretNotes).length}${settings.SlashSeparator}${settings.MaxEntrySecretNotesLength}`;
        const secretArea = doc.createElement(settings.Tag.Textarea);
        secretArea.id = secretId;
        secretArea.className = settings.Css.FieldControl;
        secretArea.rows = settings.SecretNotesRows;
        if (this.#invalidFields.has(secretId)) {
          secretArea.setAttribute(settings.Attr.AriaInvalid, settings.Attr.True);
        }
        secretArea.maxLength = settings.MaxEntrySecretNotesLength;
        secretArea.placeholder = settings.Text.SecretNotesPlaceholder;
        secretArea.value = entry.secretNotes;
        secretArea.disabled = isBusy;
        secretArea.addEventListener(settings.Event.Input, () => {
          entry.secretNotes = secretArea.value;
          secretCounter.textContent = `${Array.from(secretArea.value).length}${settings.SlashSeparator}${settings.MaxEntrySecretNotesLength}`;
          this.#invalidFields.delete(secretId);
          secretArea.removeAttribute(settings.Attr.AriaInvalid);
        });
        card.append(this.#buildField(settings.Text.SecretNotesLabel, secretArea, { counterElement: secretCounter }));

        const entryActions = doc.createElement(settings.Tag.Div);
        entryActions.className = settings.Css.ActionsEnd;
        entryActions.append(
          this.#buildButton(settings.Text.Remove, {
            id: `${settings.Ids.EntryRemovePrefix}${entryIndex}`,
            variant: settings.Variant.Danger,
            compact: true,
            disabled: isBusy,
            onClick: () => {
              this.#entries.splice(entryIndex, settings.One);
              this.#render();
            },
          }),
        );
        card.append(entryActions);
        entryList.append(card);
      }
      entriesCard.append(entryList);
    }
    root.append(entriesCard);

    const defaultsSection = CollapsibleSection.build({
      documentRef: doc,
      id: settings.Ids.DefaultsSection,
      key: settings.DefaultsSectionKey,
      title: settings.Text.DefaultsSectionTitle,
      openKeys: this.#openSections,
    });
    const defaultsBody = defaultsSection.content;

    const encHeader = doc.createElement(settings.Tag.Div);
    encHeader.className = settings.Css.CardHeader;
    const encHeading = doc.createElement(settings.Tag.HeadingThree);
    encHeading.className = settings.Css.CardTitle;
    encHeading.textContent = settings.Text.EncounterDefaultsHeading;
    encHeader.append(
      encHeading,
      this.#buildButton(settings.Text.AiGenerateEncounters, {
        id: settings.Ids.AiEncounterToggleBtn,
        variant: settings.Variant.Secondary,
        compact: true,
        disabled: isBusy || this.#aiEncounterBusy,
        onClick: () => {
          this.#aiEncounterOpen = !this.#aiEncounterOpen;
          this.#aiEncounterError = settings.Empty;
          this.#openSections.add(settings.DefaultsSectionKey);
          this.#render(this.#aiEncounterOpen ? settings.Ids.AiEncounterPrompt : settings.Ids.AiEncounterToggleBtn);
        },
      }),
    );
    defaultsBody.append(encHeader);

    if (this.#aiEncounterOpen) {
      const aiEncPanel = doc.createElement(settings.Tag.Div);
      aiEncPanel.className = settings.Css.AiPanel;

      const promptArea = doc.createElement(settings.Tag.Textarea);
      promptArea.id = settings.Ids.AiEncounterPrompt;
      promptArea.className = settings.Css.FieldControl;
      promptArea.rows = settings.GuidanceRows;
      promptArea.placeholder = settings.Text.AiEncounterPromptPlaceholder;
      promptArea.value = this.#aiEncounterPrompt;
      promptArea.disabled = this.#aiEncounterBusy;
      promptArea.addEventListener(settings.Event.Input, () => {
        this.#aiEncounterPrompt = promptArea.value;
      });
      aiEncPanel.append(this.#buildField(settings.Text.AiEncounterPromptLabel, promptArea));

      if (this.#aiEncounterError.length > settings.Zero) {
        aiEncPanel.append(
          AlertBanner.build({
            documentRef: doc,
            message: this.#aiEncounterError,
            className: settings.Css.AlertDanger,
            isAlertRole: true,
            onDismiss: () => {
              this.#aiEncounterError = settings.Empty;
              this.#render();
            },
          }),
        );
      }

      const aiEncActions = doc.createElement(settings.Tag.Div);
      aiEncActions.className = settings.Css.ActionsEnd;
      aiEncActions.append(
        this.#buildButton(settings.Text.Cancel, {
          id: settings.Ids.AiEncounterCancelBtn,
          variant: settings.Variant.Secondary,
          compact: true,
          onClick: () => {
            this.#abortController(this.#aiEncounterAbort);
            this.#aiEncounterAbort = null;
            this.#aiEncounterBusy = false;
            this.#aiEncounterOpen = false;
            this.#aiEncounterError = settings.Empty;
            this.#render(settings.Ids.AiEncounterToggleBtn);
          },
        }),
        this.#buildButton(settings.Text.Generate, {
          id: settings.Ids.AiEncounterSubmitBtn,
          variant: settings.Variant.Primary,
          compact: true,
          busy: this.#aiEncounterBusy,
          busyLabel: settings.Text.Generating,
          onClick: async () => {
            if (this.#aiEncounterBusy) {
              return;
            }
            this.#abortController(this.#aiEncounterAbort);
            const controller = new AbortController();
            const generation = this.#openGeneration;
            this.#aiEncounterAbort = controller;
            this.#aiEncounterBusy = true;
            this.#aiEncounterError = settings.Empty;
            this.#render(settings.Ids.AiEncounterSubmitBtn);
            try {
              const scenarioTitle = this.#name.trim() || settings.Text.FallbackScenarioTitle;
              const scenarioPremise = this.#description.trim() || scenarioTitle;
              const generated = await this.#api.generateEncounterConfig(
                {
                  scenario: { title: scenarioTitle, premise: scenarioPremise },
                  regionPrompt: this.#aiEncounterPrompt.trim(),
                },
                { signal: controller.signal },
              );
              if (this.#destroyed || !this.#isOpen || generation !== this.#openGeneration || this.#aiEncounterAbort !== controller) {
                return;
              }
              if (generated !== null && typeof generated === settings.ValueType.Object) {
                for (const poolDef of settings.EncounterPools) {
                  if (Array.isArray(generated[poolDef.key])) {
                    this.#encounterDefaults[poolDef.key] = generated[poolDef.key]
                      .slice(settings.Zero, settings.MaxWeightedEntries)
                      .map((item) => ({
                        label: typeof item?.label === settings.ValueType.String ? item.label : settings.Empty,
                        weight: String(item?.weight ?? settings.DefaultWeight),
                      }));
                  }
                }
                if (typeof generated.regionNotes === settings.ValueType.String) {
                  this.#encounterDefaults.regionNotes = generated.regionNotes;
                }
              }
              this.#aiEncounterOpen = false;
              this.#setBanner(settings.Text.AiEncounterSuccess, settings.BannerLevel.Success);
            } catch (genError) {
              if (this.#destroyed || !this.#isOpen || generation !== this.#openGeneration || this.#aiEncounterAbort !== controller) {
                return;
              }
              if (genError instanceof Error && genError.name === settings.AbortErrorName) {
                return;
              }
              this.#aiEncounterError = ErrorText.of(genError);
            } finally {
              if (this.#aiEncounterAbort === controller) {
                this.#aiEncounterAbort = null;
              }
              if (!this.#destroyed && this.#isOpen && generation === this.#openGeneration) {
                this.#aiEncounterBusy = false;
                this.#render();
              }
            }
          },
        }),
      );
      aiEncPanel.append(aiEncActions);
      defaultsBody.append(aiEncPanel);
    }

    const poolsGrid = doc.createElement(settings.Tag.Div);
    poolsGrid.className = settings.Css.GridTwo;
    for (const poolDef of settings.EncounterPools) {
      const poolBox = doc.createElement(settings.Tag.Div);
      poolBox.className = settings.Css.WeightedPool;

      const poolHeader = doc.createElement(settings.Tag.Div);
      poolHeader.className = settings.Css.CardHeader;
      const poolTitle = doc.createElement(settings.Tag.HeadingFour);
      poolTitle.className = settings.Css.SubTitle;
      poolTitle.textContent = poolDef.label;
      poolHeader.append(
        poolTitle,
        this.#buildButton(settings.Text.AddItem, {
          id: `${settings.Ids.PoolAddPrefix}${poolDef.key}`,
          variant: settings.Variant.Ghost,
          compact: true,
          disabled: isBusy || this.#encounterDefaults[poolDef.key].length >= settings.MaxWeightedEntries,
          onClick: () => {
            this.#encounterDefaults[poolDef.key].push({
              label: settings.Empty,
              weight: String(settings.DefaultWeight),
            });
            const newIdx = this.#encounterDefaults[poolDef.key].length - settings.One;
            this.#render(`${settings.Ids.PoolLabelPrefix}${poolDef.key}-${newIdx}`);
          },
        }),
      );
      poolBox.append(poolHeader);

      const poolRows = this.#encounterDefaults[poolDef.key];
      for (let rowIndex = settings.Zero; rowIndex < poolRows.length; rowIndex += settings.One) {
        const rowItem = poolRows[rowIndex];
        const rowEl = doc.createElement(settings.Tag.Div);
        rowEl.className = settings.Css.WeightedRow;

        const labelId = `${settings.Ids.PoolLabelPrefix}${poolDef.key}-${rowIndex}`;
        const labelInput = doc.createElement(settings.Tag.Input);
        labelInput.id = labelId;
        labelInput.type = settings.InputType.Text;
        labelInput.className = settings.Css.WeightedLabel;
        labelInput.maxLength = settings.MaxEncounterLabelLength;
        labelInput.placeholder = settings.Text.WeightedLabelPlaceholder;
        labelInput.setAttribute(settings.Attr.AriaLabel, `${poolDef.label}${settings.Space}${settings.Text.WeightedLabelAria}`);
        if (this.#invalidFields.has(labelId)) {
          labelInput.setAttribute(settings.Attr.AriaInvalid, settings.Attr.True);
        }
        labelInput.value = rowItem.label;
        labelInput.disabled = isBusy;
        labelInput.addEventListener(settings.Event.Input, () => {
          rowItem.label = labelInput.value;
          this.#invalidFields.delete(labelId);
          labelInput.removeAttribute(settings.Attr.AriaInvalid);
        });

        const weightId = `${settings.Ids.PoolWeightPrefix}${poolDef.key}-${rowIndex}`;
        const weightInput = doc.createElement(settings.Tag.Input);
        weightInput.id = weightId;
        weightInput.type = settings.InputType.Number;
        weightInput.className = settings.Css.WeightedWeight;
        weightInput.min = String(settings.MinWeight);
        weightInput.max = String(settings.MaxWeight);
        weightInput.step = settings.Text.StepOne;
        weightInput.placeholder = settings.Text.WeightedWeightPlaceholder;
        weightInput.setAttribute(settings.Attr.AriaLabel, `${poolDef.label}${settings.Space}${settings.Text.WeightedWeightAria}`);
        if (this.#invalidFields.has(weightId)) {
          weightInput.setAttribute(settings.Attr.AriaInvalid, settings.Attr.True);
        }
        weightInput.value = rowItem.weight;
        weightInput.disabled = isBusy;
        weightInput.addEventListener(settings.Event.Input, () => {
          rowItem.weight = weightInput.value;
          this.#invalidFields.delete(weightId);
          weightInput.removeAttribute(settings.Attr.AriaInvalid);
        });

        rowEl.append(
          labelInput,
          weightInput,
          this.#buildButton(settings.Text.Remove, {
            id: `${settings.Ids.PoolRemovePrefix}${poolDef.key}-${rowIndex}`,
            variant: settings.Variant.Ghost,
            compact: true,
            disabled: isBusy,
            onClick: () => {
              poolRows.splice(rowIndex, settings.One);
              this.#render();
            },
          }),
        );
        poolBox.append(rowEl);
      }

      poolsGrid.append(poolBox);
    }
    defaultsBody.append(poolsGrid);

    const regionInput = doc.createElement(settings.Tag.Input);
    regionInput.id = settings.Ids.RegionNotesInput;
    regionInput.type = settings.InputType.Text;
    regionInput.className = settings.Css.FieldControl;
    regionInput.maxLength = settings.MaxRegionNotesLength;
    if (this.#invalidFields.has(settings.Ids.RegionNotesInput)) {
      regionInput.setAttribute(settings.Attr.AriaInvalid, settings.Attr.True);
    }
    regionInput.placeholder = settings.Text.RegionNotesPlaceholder;
    regionInput.value = this.#encounterDefaults.regionNotes;
    regionInput.disabled = isBusy;
    regionInput.addEventListener(settings.Event.Input, () => {
      this.#encounterDefaults.regionNotes = regionInput.value;
      this.#invalidFields.delete(settings.Ids.RegionNotesInput);
      regionInput.removeAttribute(settings.Attr.AriaInvalid);
    });
    defaultsBody.append(this.#buildField(settings.Text.RegionNotesLabel, regionInput));

    const rulesHeading = doc.createElement(settings.Tag.HeadingThree);
    rulesHeading.className = settings.Css.CardTitle;
    rulesHeading.textContent = settings.Text.RuleTogglesHeading;
    defaultsBody.append(rulesHeading);

    if (this.#protocolError.length > settings.Zero) {
      defaultsBody.append(
        AlertBanner.build({
          documentRef: doc,
          message: this.#protocolError,
          className: settings.Css.AlertDanger,
          isAlertRole: true,
        }),
        this.#buildButton(settings.Text.RetryLoadRules, {
          id: settings.Ids.RetryRulesBtn,
          variant: settings.Variant.Secondary,
          compact: true,
          onClick: () => {
            void this.#ensureProtocolDefaultsLoaded();
          },
        }),
      );
    } else if (this.#protocolLoading && !this.#protocolLoaded) {
      const loadingMeta = doc.createElement(settings.Tag.Div);
      loadingMeta.className = settings.Css.ItemMeta;
      loadingMeta.textContent = settings.Text.RulesLoading;
      defaultsBody.append(loadingMeta);
    } else if (this.#protocolGroups.length === settings.Zero) {
      const emptyMeta = doc.createElement(settings.Tag.Div);
      emptyMeta.className = settings.Css.ItemMeta;
      emptyMeta.textContent = settings.Text.RulesEmpty;
      defaultsBody.append(emptyMeta);
    } else {
      for (const group of this.#protocolGroups) {
        const groupBox = doc.createElement(settings.Tag.Div);
        groupBox.className = settings.Css.RuleGroup;
        const groupTitle = doc.createElement(settings.Tag.HeadingFour);
        groupTitle.className = settings.Css.SubTitle;
        groupTitle.textContent = group.label;
        groupBox.append(groupTitle);

        const rulesList = Array.isArray(group.rules) ? group.rules : [];
        for (const rule of rulesList) {
          const ruleRow = doc.createElement(settings.Tag.Div);
          ruleRow.className = settings.Css.RuleRow;

          const ruleInfo = doc.createElement(settings.Tag.Div);
          ruleInfo.className = settings.Css.RuleInfo;
          const ruleLabel = doc.createElement(settings.Tag.Label);
          ruleLabel.className = settings.Css.FieldLabel;
          ruleLabel.setAttribute(settings.Attr.For, `${settings.Ids.RuleTogglePrefix}${rule.ruleId}`);
          ruleLabel.textContent = rule.label || rule.ruleId;
          ruleInfo.append(ruleLabel);
          if (typeof rule.summary === settings.ValueType.String && rule.summary.length > settings.Zero) {
            const ruleMeta = doc.createElement(settings.Tag.Div);
            ruleMeta.className = settings.Css.ItemMeta;
            ruleMeta.textContent = rule.summary;
            ruleInfo.append(ruleMeta);
          }

          const currentRuleState = this.#ruleToggles.get(rule.ruleId) ?? settings.RuleToggleState.Inherit;
          const ruleSelect = this.#buildSelect({
            id: `${settings.Ids.RuleTogglePrefix}${rule.ruleId}`,
            className: settings.Css.RuleSelect,
            options: settings.RuleToggleOptions,
            value: currentRuleState,
            disabled: isBusy,
            onChange: (nextState) => {
              if (nextState === settings.RuleToggleState.Inherit) {
                this.#ruleToggles.delete(rule.ruleId);
              } else {
                this.#ruleToggles.set(rule.ruleId, nextState);
              }
            },
          });

          ruleRow.append(ruleInfo, ruleSelect);
          groupBox.append(ruleRow);
        }
        defaultsBody.append(groupBox);
      }
    }

    root.append(defaultsSection.details);
    this.#container.replaceChildren(root);
      },
    });
  }

  /**
   * @param {string} labelText
   * @param {HTMLElement} controlElement
   * @param {{required?: boolean, counterElement?: HTMLElement | null}} [options]
   * @returns {HTMLElement}
   */
  #buildField(labelText, controlElement, { required = false, counterElement = null } = {}) {
    const settings = WorldTemplateEditor.Settings;
    const doc = this.#documentRef;
    const group = doc.createElement(settings.Tag.Div);
    group.className = settings.Css.FieldGroup;

    const label = doc.createElement(settings.Tag.Label);
    label.className = settings.Css.FieldLabel;
    if (typeof controlElement.id === settings.ValueType.String && controlElement.id.length > settings.Zero) {
      label.setAttribute(settings.Attr.For, controlElement.id);
    }
    label.textContent = labelText;
    if (required) {
      const marker = doc.createElement(settings.Tag.Span);
      marker.className = settings.Css.RequiredMarker;
      marker.setAttribute(settings.Attr.AriaHidden, settings.Attr.True);
      marker.textContent = settings.Text.RequiredStar;
      label.append(marker);
    }

    if (counterElement !== null) {
      const labelRow = doc.createElement(settings.Tag.Div);
      labelRow.className = settings.Css.FieldLabelRow;
      labelRow.append(label, counterElement);
      group.append(labelRow, controlElement);
    } else {
      group.append(label, controlElement);
    }
    return group;
  }

  /**
   * @param {{id?: string, className?: string, options: ReadonlyArray<{value: string, label: string}>, value: string, disabled?: boolean, onChange: (nextValue: string) => void}} config
   * @returns {HTMLSelectElement}
   */
  #buildSelect({
    id = WorldTemplateEditor.Settings.Empty,
    className = WorldTemplateEditor.Settings.Css.FieldControl,
    options,
    value,
    disabled = false,
    onChange,
  }) {
    const settings = WorldTemplateEditor.Settings;
    const doc = this.#documentRef;
    const select = doc.createElement(settings.Tag.Select);
    if (id.length > settings.Zero) {
      select.id = id;
    }
    select.className = className;
    select.disabled = disabled;
    for (const optionDef of options) {
      const optionEl = doc.createElement(settings.Tag.Option);
      optionEl.value = optionDef.value;
      optionEl.textContent = optionDef.label;
      select.append(optionEl);
    }
    select.value = value;
    select.addEventListener(settings.Event.Change, () => {
      onChange(select.value);
    });
    return select;
  }

  /**
   * @param {string} label
   * @param {{id?: string, variant?: string, compact?: boolean, busy?: boolean, busyLabel?: string, disabled?: boolean, onClick?: (() => void | Promise<void>) | null}} [options]
   * @returns {HTMLButtonElement}
   */
  #buildButton(
    label,
    {
      id = WorldTemplateEditor.Settings.Empty,
      variant = WorldTemplateEditor.Settings.Variant.Secondary,
      compact = false,
      busy = false,
      busyLabel = WorldTemplateEditor.Settings.Text.Saving,
      disabled = false,
      onClick = null,
    } = {},
  ) {
    const settings = WorldTemplateEditor.Settings;
    const button = this.#documentRef.createElement(settings.Tag.Button);
    if (id.length > settings.Zero) {
      button.id = id;
    }
    button.type = settings.InputType.Button;
    const classes = [settings.Css.Button];
    if (variant === settings.Variant.Danger) {
      classes.push(settings.Css.Danger);
    } else if (variant === settings.Variant.Primary) {
      classes.push(settings.Css.Primary);
    } else if (variant === settings.Variant.Ghost) {
      classes.push(settings.Css.Ghost);
    } else {
      classes.push(settings.Css.Secondary);
    }
    if (compact) {
      classes.push(settings.Css.Compact);
    }
    if (busy) {
      classes.push(settings.Css.Loading);
    }
    button.className = classes.join(settings.Space);
    button.disabled = busy || disabled;
    button.textContent = busy ? busyLabel : label;
    if (typeof onClick === settings.ValueType.Function) {
      button.addEventListener(settings.Event.Click, onClick);
    }
    return button;
  }
}
