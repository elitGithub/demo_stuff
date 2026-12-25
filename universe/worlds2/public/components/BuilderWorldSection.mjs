import { AlertBanner } from './AlertBanner.mjs';
import { BuilderDraftState } from './BuilderDraftState.mjs';
import { CollapsibleSection } from './CollapsibleSection.mjs';
import { ErrorText } from './ErrorText.mjs';
import { GlossaryTab } from './GlossaryTab.mjs';

export class BuilderWorldSection {
  static Settings = Object.freeze({
    Empty: '',
    Hyphen: '-',
    CommaSpace: ', ',
    DotSep: ' · ',
    SlashSep: ' / ',
    SemicolonSpace: '; ',
    RequiredStar: '*',
    Zero: 0,
    One: 1,
    DecimalRadix: 10,
    PageLimit: 25,
    DefaultSearchDebounceMs: 250,
    CompactRows: 2,
    TextareaRows: 3,
    DefinitionRows: 4,
    MaxTemplateNameLength: 120,
    MaxTemplateDescriptionLength: 1000,
    MaxGlossaryEntries: 80,
    MinAiGlossaryCount: 1,
    MaxAiGlossaryCount: 8,
    DefaultAiGlossaryCount: 4,
    AbortErrorName: 'AbortError',
    TableSectionKey: 'encounter_table',
    GlossaryAiKey: 'glossary_ai',
    EncounterAiKey: 'encounter_ai',
    RulesSectionKey: 'rule_toggles',
    DigitsPattern: /^\d+$/,
    SingleLineForbiddenPattern: /[\p{Cc}\u2028\u2029<>]/u,
    MultilineForbiddenPattern: /[\u0000-\u0009\u000b-\u001f\u007f-\u009f\u2028\u2029<>]/u,
    NewlinePattern: /\r\n?/g,
    NewlineChar: '\n',
    ForcedRelationPresets: Object.freeze([
      'Hostile',
      'Friendly',
      'Friendly + attracted to the player',
      'Wary / guarded',
    ]),
    VariableType: Object.freeze({
      Select: 'select',
      Multiline: 'multiline',
    }),
    CollisionMode: Object.freeze({
      Skip: 'skip',
      Replace: 'replace',
    }),
    CollisionModeOptions: Object.freeze([
      Object.freeze({ value: 'skip', label: 'Skip matching terms' }),
      Object.freeze({ value: 'replace', label: 'Replace matching terms' }),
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
    ValueType: Object.freeze({
      Object: 'object',
      String: 'string',
      Number: 'number',
      Boolean: 'boolean',
      Function: 'function',
      Undefined: 'undefined',
    }),
    BannerLevel: Object.freeze({
      Success: 'success',
      Warning: 'warning',
      Danger: 'danger',
    }),
    Variant: Object.freeze({
      Primary: 'primary',
      Secondary: 'secondary',
      Danger: 'danger',
    }),
    Tag: Object.freeze({
      Div: 'div',
      Section: 'section',
      HeadingThree: 'h3',
      HeadingFour: 'h4',
      Paragraph: 'p',
      Span: 'span',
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
      Search: 'search',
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
      AriaHidden: 'aria-hidden',
      AriaRequired: 'aria-required',
      AriaExpanded: 'aria-expanded',
      AriaInvalid: 'aria-invalid',
      True: 'true',
      False: 'false',
    }),
    Ids: Object.freeze({
      TemplateLoadToggle: 'builder-wt-load-toggle',
      TemplateSaveToggle: 'builder-wt-save-toggle',
      TemplatePickerPanel: 'builder-wt-picker-panel',
      TemplatePickerSearch: 'builder-wt-picker-search',
      TemplatePickerLoadMore: 'builder-wt-picker-load-more',
      TemplatePickPrefix: 'builder-wt-pick-',
      TemplateChangeBtn: 'builder-wt-change-btn',
      TemplateVarPrefix: 'builder-wt-var-',
      TemplateEntryPrefix: 'builder-wt-entry-',
      TemplateCollisionMode: 'builder-wt-collision-mode',
      TemplateIncludeEncounter: 'builder-wt-include-encounter',
      TemplateIncludeRules: 'builder-wt-include-rules',
      TemplateApplyErrors: 'builder-wt-apply-errors',
      TemplateApplyCancelBtn: 'builder-wt-apply-cancel-btn',
      TemplateApplyBtn: 'builder-wt-apply-btn',
      SaveTemplateForm: 'builder-wt-save-form',
      SaveTemplateName: 'builder-wt-save-name',
      SaveTemplateDescription: 'builder-wt-save-description',
      SaveTemplateIncludeEncounter: 'builder-wt-save-include-encounter',
      SaveTemplateIncludeRules: 'builder-wt-save-include-rules',
      SaveTemplateCancelBtn: 'builder-wt-save-cancel-btn',
      SaveTemplateSubmitBtn: 'builder-wt-save-submit-btn',
      GlossaryAiSection: 'builder-glossary-ai-section',
      GlossaryGuidance: 'builder-glossary-guidance',
      GlossaryCount: 'builder-glossary-count',
      GlossaryGenerateBtn: 'builder-glossary-generate-btn',
      GlossaryAddBtn: 'builder-glossary-add-btn',
      GlossaryList: 'builder-glossary-list',
      GlossaryCardPrefix: 'builder-glossary-card-',
      GlossaryTermPrefix: BuilderDraftState.FieldIds.GlossaryTermPrefix,
      GlossaryCategoryPrefix: 'builder-glossary-category-',
      GlossaryAliasesPrefix: BuilderDraftState.FieldIds.GlossaryAliasesPrefix,
      GlossaryAlwaysPrefix: 'builder-glossary-always-',
      GlossaryDefinitionPrefix: BuilderDraftState.FieldIds.GlossaryDefinitionPrefix,
      GlossaryDefCounterPrefix: 'builder-glossary-def-counter-',
      GlossarySecretPrefix: BuilderDraftState.FieldIds.GlossarySecretPrefix,
      GlossarySecretCounterPrefix: 'builder-glossary-secret-counter-',
      GlossaryRemovePrefix: 'builder-glossary-remove-',
      EncounterAiSection: 'builder-encounter-ai-section',
      EncounterRegionPrompt: 'builder-encounter-region-prompt',
      EncounterGenerateBtn: 'builder-encounter-generate-btn',
      ForcedRelation: BuilderDraftState.FieldIds.ForcedRelation,
      ForcedPresetPrefix: 'builder-forced-preset-',
      ForcedClearBtn: 'builder-forced-clear',
      GroupMin: BuilderDraftState.FieldIds.GroupMin,
      GroupMax: BuilderDraftState.FieldIds.GroupMax,
      RegionNotes: BuilderDraftState.FieldIds.RegionNotes,
      WeightedAddPrefix: 'builder-weighted-add-',
      WeightedLabelPrefix: BuilderDraftState.FieldIds.WeightedLabelPrefix,
      WeightedWeightPrefix: BuilderDraftState.FieldIds.WeightedWeightPrefix,
      WeightedRemovePrefix: 'builder-weighted-remove-',
      TableSection: 'builder-table-section',
      TableCellPrefix: BuilderDraftState.FieldIds.TableCellPrefix,
      TableResetBtn: 'builder-table-reset-btn',
      RulesSection: 'builder-rules-section',
      RulesRetryBtn: 'builder-rules-retry-btn',
      RuleTogglePrefix: 'builder-rule-toggle-',
    }),
    Css: Object.freeze({
      Stack: 'builder-section-stack',
      Card: 'builder-section-card',
      SectionHeader: 'section-header',
      SectionTitle: 'section-title',
      SubTitle: 'template-subsection-title',
      HeaderActions: 'header-actions',
      ActionsSplit: 'action-row-split',
      ActionsEnd: 'action-row-end',
      GridTwo: 'form-grid-two',
      FieldGroup: 'field-group',
      FieldLabelRow: 'template-field-label-row',
      FieldLabel: 'field-label',
      FieldControl: 'field-control',
      CharCounter: 'template-char-counter',
      RequiredMarker: 'required-marker',
      CheckboxRow: 'checkbox-row',
      Hint: 'field-hint',
      Meta: 'item-meta',
      ItemTitle: 'item-title',
      CardList: 'card-list',
      ItemCard: 'builder-cast-card',
      PickerPanel: 'builder-picker-panel',
      PickerList: 'builder-picker-list',
      PickerItem: 'builder-picker-item',
      ApplyOptions: 'builder-template-apply-options',
      IssueList: 'template-issue-list',
      PresetRow: 'preset-chip-row',
      PresetChip: 'preset-chip',
      PresetChipActive: 'preset-chip is-active',
      WeightedGroup: 'weighted-group',
      WeightedRow: 'weighted-row',
      WeightedLabel: 'field-control weighted-label-input',
      WeightedWeight: 'field-control weighted-weight-input',
      TableGrid: 'builder-odds-table-grid',
      RuleGroup: 'template-rule-group',
      RuleRow: 'template-rule-row',
      RuleInfo: 'template-rule-info',
      RuleSelect: 'field-control template-rule-select',
      AlertDanger: 'inline-alert is-danger',
      ButtonPrimary: 'btn btn-primary',
      ButtonPrimaryLoading: 'btn btn-primary is-loading',
      ButtonSecondary: 'btn btn-secondary',
      ButtonSecondaryLoading: 'btn btn-secondary is-loading',
      ButtonSecondaryCompact: 'btn btn-secondary btn-compact',
      ButtonSecondaryCompactLoading: 'btn btn-secondary btn-compact is-loading',
      ButtonDangerCompact: 'btn is-danger btn-compact',
    }),
    Text: Object.freeze({
      WorldTemplatesHeading: 'World Templates',
      LoadWorldTemplate: 'Load World Template',
      SaveWorldAsTemplate: 'Save World as Template',
      SearchTemplatesPlaceholder: 'Search world templates...',
      LoadingTemplates: 'Loading world templates...',
      EmptyTemplates: 'No matching world templates found.',
      SelectTemplate: 'Select',
      Loading: 'Loading...',
      LoadMore: 'Load more',
      ChangeTemplate: 'Choose another',
      VariablesSubheading: 'Template Variables',
      EntriesSubheading: 'Entries to Include',
      CollisionModeLabel: 'When a term already exists in draft',
      ApplyEncounterDefaultsLabel: 'Apply template encounter defaults',
      ApplyRuleTogglesLabel: 'Apply template rule toggles',
      SelectEmptyOption: '(Empty)',
      Cancel: 'Cancel',
      ApplyToDraft: 'Apply to Draft',
      Applying: 'Applying...',
      SaveFormHeading: 'Save World as Template',
      TemplateNameLabel: 'Name',
      TemplateNamePlaceholder: 'World template name',
      TemplateDescriptionLabel: 'Description',
      TemplateDescriptionPlaceholder: 'Optional summary of this world setting',
      IncludeEncounterDefaultsLabel: 'Include encounter defaults',
      IncludeRuleTogglesLabel: 'Include rule toggles',
      SaveTemplate: 'Save template',
      Saving: 'Saving...',
      EntriesCountSuffix: ' entries',
      VariablesCountSuffix: ' variables',
      WorldLoreHeading: 'World Lore',
      AddEntry: '+ Add Entry',
      AiGenerateEntriesTitle: 'AI Generate Entries',
      GlossaryGuidanceLabel: 'Guidance (optional)',
      GlossaryGuidancePlaceholder: 'Factions, locations, magic rules, or customs to generate',
      GlossaryCountLabel: 'Count (1-8)',
      GenerateEntries: 'Generate Entries',
      Generating: 'Generating...',
      EmptyGlossary: 'No world lore entries yet. Load a world template, add entries manually, or generate with AI.',
      TermLabel: 'Term',
      TermPlaceholder: 'Lore term',
      CategoryLabel: 'Category',
      AliasesLabel: 'Aliases (comma-separated)',
      AliasesPlaceholder: 'Optional aliases',
      AlwaysActiveLabel: 'Always active in prompts',
      DefinitionLabel: 'Definition',
      DefinitionPlaceholder: 'Canonical lore definition',
      SecretNotesLabel: 'Secret notes (Director & Narrator only)',
      SecretNotesPlaceholder: 'Optional hidden notes for Director & Narrator',
      Remove: 'Remove',
      EncounterHeading: 'Encounter Config',
      AiGenerateEncounterTitle: 'AI Generate Encounter Config',
      RegionPromptLabel: 'Region / world focus (optional)',
      RegionPromptPlaceholder: 'Describe biomes, factions, demographics, or regional atmosphere',
      GenerateEncounter: 'Generate Encounter Config',
      ForcedRelationLabel: 'Forced relation (optional)',
      ForcedRelationPlaceholder: 'Leave blank for weighted stances, or set a forced attitude',
      Clear: 'Clear',
      GroupMinLabel: 'Group size min',
      GroupMaxLabel: 'Group size max',
      RegionNotesLabel: 'Region notes',
      RegionNotesPlaceholder: 'Single-line regional encounter notes',
      WeightedLabelPlaceholder: 'Label',
      WeightedWeightPlaceholder: 'Weight',
      TableSectionTitle: 'Encounter Odds Table (16 cells)',
      TableHint: 'Each cell is 1-in-N odds (0 = never) for Busy level x Indoors/Outdoors x Day/Night.',
      ResetTableToDefaults: 'Reset table to defaults',
      RulesSectionTitle: 'Rule Toggles (optional)',
      RulesLoading: 'Loading rule definitions...',
      RulesEmpty: 'No rule definitions available.',
      RetryLoadRules: 'Retry',
      AppliedTemplatePrefix: 'Applied "',
      AppliedTemplateMid: '": ',
      AddedSuffix: ' added',
      ReplacedSuffix: ' replaced',
      SkippedSuffix: ' skipped',
      CapReachedWarning: 'Some entries were skipped because the 80-entry cap was reached.',
      WarningsPrefix: ' Warnings: ',
      SavedTemplateSuccess: 'Saved world template to Library.',
      GeneratedGlossaryPrefix: 'Added ',
      GeneratedGlossarySuffix: ' generated lore entries.',
      GeneratedEncounterSuccess: 'Updated encounter config from AI.',
    }),
    Errors: Object.freeze({
      Options: 'BuilderWorldSection options must be a plain object.',
      Api: 'BuilderWorldSection api instance is required.',
      TemplateNotFound: 'World template could not be found.',
      TemplateResolveErrors: 'Template resolution failed. Fix variable values before applying.',
      GlossaryCountInvalid: 'Count must be an integer between 1 and 8.',
      SaveNameRequired: 'Template name is required.',
      SaveNameInvalid: 'Template name must be 1 to 120 characters without <, >, or control characters.',
      SaveDescriptionInvalid: 'Description must be at most 1000 characters without <, >, or forbidden control characters.',
      TooManyGlossaryEntries: 'World templates can contain at most 80 lore entries.',
      GlossaryTermRequired: 'Every lore entry must have a non-empty term before saving as a template.',
      GlossaryTermInvalid: 'Lore entry terms must be 1 to 120 characters without <, >, or control characters.',
      GlossaryTermDuplicate: 'Duplicate lore entry term: ',
      GlossaryAliasesTooMany: 'Each lore entry can have at most 20 aliases.',
      GlossaryAliasInvalid: 'Lore entry aliases must be 1 to 120 characters without <, >, or control characters.',
      GlossaryDefRequired: 'Every lore entry must have at least one of definition, deep notes, or secret notes before saving as a template.',
      GlossaryDefInvalid: 'Lore entry definitions must be at most 4000 characters without <, >, or forbidden control characters.',
      GlossaryDeepInvalid: 'Deep / Specialist notes must be at most 4000 characters without <, >, or forbidden control characters.',
      GlossarySecretInvalid: 'Secret notes must be at most 2000 characters without <, >, or forbidden control characters.',
      EncounterPoolTooMany: 'Each encounter pool can have at most 30 rows.',
      EncounterLabelInvalid: 'Encounter pool labels must be 1 to 80 characters without <, >, or control characters.',
      EncounterLabelDuplicate: 'Duplicate encounter pool label: ',
      EncounterWeightInvalid: 'Encounter pool weights must be integers from 1 to 10000.',
      RegionNotesInvalid: 'Region notes must be a single line (<= 1000 chars) without <, >, or control characters.',
    }),
  });

  #documentRef;
  #api;
  #searchDebounceMs;
  #onDraftMutated;
  #onRerender;
  #onAlert;
  #isOpenCheck;

  #destroyed = false;
  #generation = BuilderWorldSection.Settings.Zero;
  #openKeys = new Set();

  #pickerOpen = false;
  #pickerQuery = BuilderWorldSection.Settings.Empty;
  #pickerSearchTimer = null;
  #pickerPage = { items: [], total: BuilderWorldSection.Settings.Zero, nextCursor: null, loaded: false };
  #pickerLoading = false;
  #pickerLoadingMore = false;
  #pickerListSeq = BuilderWorldSection.Settings.Zero;
  #pickerListAbort = null;

  #loadingTemplateId = null;
  #templateGetAbort = null;
  #selectedTemplate = null;
  #templateVarValues = {};
  #templateSelectedEntryIds = new Set();
  #templateCollisionMode = BuilderWorldSection.Settings.CollisionMode.Skip;
  #templateIncludeEncounter = false;
  #templateIncludeRules = false;
  #applyingTemplate = false;
  #templateApplyAbort = null;
  #applyErrors = [];

  #saveFormOpen = false;
  #saveName = BuilderWorldSection.Settings.Empty;
  #saveDescription = BuilderWorldSection.Settings.Empty;
  #saveIncludeEncounter = true;
  #saveIncludeRules = true;
  #savingTemplate = false;
  #saveTemplateAbort = null;

  #glossaryGuidance = BuilderWorldSection.Settings.Empty;
  #glossaryCount = String(BuilderWorldSection.Settings.DefaultAiGlossaryCount);
  #generatingGlossary = false;
  #glossaryAbort = null;

  #generatingEncounter = false;
  #encounterAbort = null;

  #protocolGroups = [];
  #protocolLoaded = false;
  #protocolLoading = false;
  #protocolError = BuilderWorldSection.Settings.Empty;
  #protocolAbort = null;
  #invalidFieldId = null;

  /**
   * @param {{documentRef?: Document | null, api: object, searchDebounceMs?: number, onDraftMutated?: (() => void) | null, onRerender?: ((focusId?: string) => void) | null, onAlert?: ((message: string, level?: string) => void) | null, isOpenCheck?: (() => boolean) | null}} [options]
   * @throws {TypeError}
   */
  constructor(options = {}) {
    const cfg = BuilderWorldSection.Settings;
    if (options === null || typeof options !== cfg.ValueType.Object || Array.isArray(options)) {
      throw new TypeError(cfg.Errors.Options);
    }
    const {
      documentRef = null,
      api,
      searchDebounceMs = cfg.DefaultSearchDebounceMs,
      onDraftMutated = null,
      onRerender = null,
      onAlert = null,
      isOpenCheck = null,
    } = options;
    if (api === null || typeof api !== cfg.ValueType.Object) {
      throw new TypeError(cfg.Errors.Api);
    }
    this.#documentRef = documentRef ?? (typeof document !== cfg.ValueType.Undefined ? document : null);
    this.#api = api;
    this.#searchDebounceMs = typeof searchDebounceMs === cfg.ValueType.Number && searchDebounceMs >= cfg.Zero
      ? searchDebounceMs
      : cfg.DefaultSearchDebounceMs;
    this.#onDraftMutated = typeof onDraftMutated === cfg.ValueType.Function ? onDraftMutated : () => {};
    this.#onRerender = typeof onRerender === cfg.ValueType.Function ? onRerender : () => {};
    this.#onAlert = typeof onAlert === cfg.ValueType.Function ? onAlert : () => {};
    this.#isOpenCheck = typeof isOpenCheck === cfg.ValueType.Function ? isOpenCheck : () => true;
  }

  /**
   * @returns {void}
   */
  expandTableSection() {
    this.#openKeys.add(BuilderWorldSection.Settings.TableSectionKey);
  }

  /**
   * @returns {void}
   */
  resetDraftUiState() {
    const cfg = BuilderWorldSection.Settings;
    this.#generation += cfg.One;
    this.#clearPickerSearchTimer();
    this.#abortAll();
    this.#pickerOpen = false;
    this.#selectedTemplate = null;
    this.#loadingTemplateId = null;
    this.#templateVarValues = {};
    this.#templateSelectedEntryIds = new Set();
    this.#templateCollisionMode = cfg.CollisionMode.Skip;
    this.#templateIncludeEncounter = false;
    this.#templateIncludeRules = false;
    this.#applyingTemplate = false;
    this.#applyErrors = [];
    this.#saveFormOpen = false;
    this.#saveName = cfg.Empty;
    this.#saveDescription = cfg.Empty;
    this.#saveIncludeEncounter = true;
    this.#saveIncludeRules = true;
    this.#savingTemplate = false;
    this.#glossaryGuidance = cfg.Empty;
    this.#glossaryCount = String(cfg.DefaultAiGlossaryCount);
    this.#generatingGlossary = false;
    this.#generatingEncounter = false;
    this.#pickerLoading = false;
    this.#pickerLoadingMore = false;
    this.#protocolLoading = false;
    this.#invalidFieldId = null;
  }

  /**
   * @returns {void}
   */
  close() {
    const cfg = BuilderWorldSection.Settings;
    this.#generation += cfg.One;
    this.#clearPickerSearchTimer();
    this.#abortAll();
    this.#pickerLoading = false;
    this.#pickerLoadingMore = false;
    this.#loadingTemplateId = null;
    this.#applyingTemplate = false;
    this.#savingTemplate = false;
    this.#generatingGlossary = false;
    this.#generatingEncounter = false;
    this.#protocolLoading = false;
    this.#invalidFieldId = null;
  }

  /**
   * @returns {void}
   */
  destroy() {
    this.#destroyed = true;
    this.close();
    this.#openKeys.clear();
  }

  /**
   * @param {HTMLElement} container
   * @param {Record<string, unknown>} draft
   * @param {{disabled?: boolean}} [options]
   * @returns {void}
   */
  render(container, draft, { disabled = false } = {}) {
    if (this.#documentRef === null || container === null) {
      return;
    }
    const cfg = BuilderWorldSection.Settings;
    const limits = BuilderDraftState.Limits;
    const isBusy =
      disabled ||
      this.#applyingTemplate ||
      this.#savingTemplate ||
      this.#generatingGlossary ||
      this.#generatingEncounter ||
      this.#loadingTemplateId !== null;

    if (!this.#protocolLoaded && !this.#protocolLoading && this.#protocolError.length === cfg.Zero) {
      void this.#ensureProtocolDefaultsLoaded();
    }

    const stack = this.#documentRef.createElement(cfg.Tag.Div);
    stack.className = cfg.Css.Stack;

    const templatesCard = this.#documentRef.createElement(cfg.Tag.Section);
    templatesCard.className = cfg.Css.Card;

    const templatesHeader = this.#documentRef.createElement(cfg.Tag.Div);
    templatesHeader.className = cfg.Css.SectionHeader;
    const templatesTitle = this.#documentRef.createElement(cfg.Tag.HeadingThree);
    templatesTitle.className = cfg.Css.SectionTitle;
    templatesTitle.textContent = cfg.Text.WorldTemplatesHeading;

    const templatesActions = this.#documentRef.createElement(cfg.Tag.Div);
    templatesActions.className = cfg.Css.HeaderActions;

    const loadToggleBtn = this.#createButton(cfg.Text.LoadWorldTemplate, {
      id: cfg.Ids.TemplateLoadToggle,
      compact: true,
      disabled: isBusy,
      onClick: () => {
        this.#pickerOpen = !this.#pickerOpen;
        if (this.#pickerOpen) {
          this.#saveFormOpen = false;
          if (!this.#pickerPage.loaded) {
            void this.#loadTemplatesList({ append: false });
          }
        }
        this.#onRerender(cfg.Ids.TemplateLoadToggle);
      },
    });
    loadToggleBtn.setAttribute(cfg.Attr.AriaExpanded, this.#pickerOpen ? cfg.Attr.True : cfg.Attr.False);

    const saveToggleBtn = this.#createButton(cfg.Text.SaveWorldAsTemplate, {
      id: cfg.Ids.TemplateSaveToggle,
      compact: true,
      disabled: isBusy,
      onClick: () => {
        this.#saveFormOpen = !this.#saveFormOpen;
        this.#invalidFieldId = null;
        if (this.#saveFormOpen) {
          this.#pickerOpen = false;
          if (this.#saveName.trim().length === cfg.Zero) {
            this.#saveName = BuilderDraftState.sanitizeTitle(draft.scenario.title);
          }
        }
        this.#onRerender(this.#saveFormOpen ? cfg.Ids.SaveTemplateName : cfg.Ids.TemplateSaveToggle);
      },
    });
    saveToggleBtn.setAttribute(cfg.Attr.AriaExpanded, this.#saveFormOpen ? cfg.Attr.True : cfg.Attr.False);

    templatesActions.append(loadToggleBtn, saveToggleBtn);
    templatesHeader.append(templatesTitle, templatesActions);
    templatesCard.append(templatesHeader);

    if (this.#pickerOpen) {
      const panel = this.#documentRef.createElement(cfg.Tag.Div);
      panel.id = cfg.Ids.TemplatePickerPanel;
      panel.className = cfg.Css.PickerPanel;

      if (this.#selectedTemplate !== null) {
        const tpl = this.#selectedTemplate;
        const topRow = this.#documentRef.createElement(cfg.Tag.Div);
        topRow.className = cfg.Css.ActionsSplit;
        const titleWrap = this.#documentRef.createElement(cfg.Tag.Div);
        const nameEl = this.#documentRef.createElement(cfg.Tag.Span);
        nameEl.className = cfg.Css.ItemTitle;
        nameEl.textContent = tpl.name;
        titleWrap.append(nameEl);
        if (typeof tpl.description === cfg.ValueType.String && tpl.description.trim().length > cfg.Zero) {
          const descEl = this.#documentRef.createElement(cfg.Tag.Paragraph);
          descEl.className = cfg.Css.Meta;
          descEl.textContent = tpl.description;
          titleWrap.append(descEl);
        }
        topRow.append(
          titleWrap,
          this.#createButton(cfg.Text.ChangeTemplate, {
            id: cfg.Ids.TemplateChangeBtn,
            compact: true,
            disabled: isBusy,
            onClick: () => {
              this.#selectedTemplate = null;
              this.#applyErrors = [];
              this.#onRerender(cfg.Ids.TemplatePickerSearch);
            },
          }),
        );
        panel.append(topRow);

        const variables = Array.isArray(tpl.variables) ? tpl.variables : [];
        if (variables.length > cfg.Zero) {
          const varHeading = this.#documentRef.createElement(cfg.Tag.HeadingFour);
          varHeading.className = cfg.Css.SubTitle;
          varHeading.textContent = cfg.Text.VariablesSubheading;
          panel.append(varHeading);

          for (const variable of variables) {
            const varId = `${cfg.Ids.TemplateVarPrefix}${variable.key}`;
            const currentVal = typeof this.#templateVarValues[variable.key] === cfg.ValueType.String
              ? this.#templateVarValues[variable.key]
              : (typeof variable.defaultValue === cfg.ValueType.String ? variable.defaultValue : cfg.Empty);
            let control;
            if (variable.type === cfg.VariableType.Select) {
              const rawOptions = Array.isArray(variable.options) ? variable.options : [];
              const selectOptions = [];
              if (currentVal.length === cfg.Zero || !rawOptions.includes(currentVal)) {
                selectOptions.push({ value: cfg.Empty, label: cfg.Text.SelectEmptyOption });
              }
              for (const optText of rawOptions) {
                selectOptions.push({ value: optText, label: optText });
              }
              control = this.#createSelect({
                id: varId,
                value: currentVal,
                options: selectOptions,
                disabled: isBusy,
                onChange: (nextVal) => {
                  this.#templateVarValues[variable.key] = nextVal;
                },
              });
            } else if (variable.type === cfg.VariableType.Multiline) {
              control = this.#createTextControl({
                id: varId,
                value: currentVal,
                disabled: isBusy,
                multiline: true,
                rows: cfg.TextareaRows,
                onInput: (nextVal) => {
                  this.#templateVarValues[variable.key] = nextVal;
                },
              });
            } else {
              control = this.#createTextControl({
                id: varId,
                value: currentVal,
                disabled: isBusy,
                onInput: (nextVal) => {
                  this.#templateVarValues[variable.key] = nextVal;
                },
              });
            }
            const fieldEl = this.#createField(variable.label || variable.key, control);
            if (typeof variable.helpText === cfg.ValueType.String && variable.helpText.trim().length > cfg.Zero) {
              const helpEl = this.#documentRef.createElement(cfg.Tag.Paragraph);
              helpEl.className = cfg.Css.Hint;
              helpEl.textContent = variable.helpText;
              fieldEl.append(helpEl);
            }
            panel.append(fieldEl);
          }
        }

        const entries = Array.isArray(tpl.entries) ? tpl.entries : [];
        if (entries.length > cfg.Zero) {
          const entriesHeading = this.#documentRef.createElement(cfg.Tag.HeadingFour);
          entriesHeading.className = cfg.Css.SubTitle;
          entriesHeading.textContent = `${cfg.Text.EntriesSubheading} (${entries.length})`;
          panel.append(entriesHeading);

          const entriesBox = this.#documentRef.createElement(cfg.Tag.Div);
          entriesBox.className = cfg.Css.PickerList;
          for (const entry of entries) {
            const entryId = entry.id;
            entriesBox.append(
              this.#createCheckboxRow({
                id: `${cfg.Ids.TemplateEntryPrefix}${entryId}`,
                label: `${entry.term} (${GlossaryTab.normalizeCategory(entry.category)})`,
                checked: this.#templateSelectedEntryIds.has(entryId),
                disabled: isBusy,
                onChange: (checked) => {
                  if (checked) {
                    this.#templateSelectedEntryIds.add(entryId);
                  } else {
                    this.#templateSelectedEntryIds.delete(entryId);
                  }
                },
              }),
            );
          }
          panel.append(entriesBox);
        }

        const applyOptions = this.#documentRef.createElement(cfg.Tag.Div);
        applyOptions.className = cfg.Css.ApplyOptions;
        applyOptions.append(
          this.#createField(
            cfg.Text.CollisionModeLabel,
            this.#createSelect({
              id: cfg.Ids.TemplateCollisionMode,
              value: this.#templateCollisionMode,
              options: cfg.CollisionModeOptions,
              disabled: isBusy,
              onChange: (nextMode) => {
                this.#templateCollisionMode = nextMode;
              },
            }),
          ),
        );

        if (BuilderWorldSection.#hasEncounterDefaults(tpl.defaults?.encounterDefaults)) {
          applyOptions.append(
            this.#createCheckboxRow({
              id: cfg.Ids.TemplateIncludeEncounter,
              label: cfg.Text.ApplyEncounterDefaultsLabel,
              checked: this.#templateIncludeEncounter,
              disabled: isBusy,
              onChange: (checked) => {
                this.#templateIncludeEncounter = checked;
              },
            }),
          );
        }

        if (Array.isArray(tpl.defaults?.ruleToggles) && tpl.defaults.ruleToggles.length > cfg.Zero) {
          applyOptions.append(
            this.#createCheckboxRow({
              id: cfg.Ids.TemplateIncludeRules,
              label: cfg.Text.ApplyRuleTogglesLabel,
              checked: this.#templateIncludeRules,
              disabled: isBusy,
              onChange: (checked) => {
                this.#templateIncludeRules = checked;
              },
            }),
          );
        }
        panel.append(applyOptions);

        if (this.#applyErrors.length > cfg.Zero) {
          const errorBox = this.#documentRef.createElement(cfg.Tag.Div);
          errorBox.id = cfg.Ids.TemplateApplyErrors;
          errorBox.className = cfg.Css.AlertDanger;
          const issueList = this.#documentRef.createElement(cfg.Tag.Ul);
          issueList.className = cfg.Css.IssueList;
          for (const errItem of this.#applyErrors) {
            const li = this.#documentRef.createElement(cfg.Tag.Li);
            li.textContent = typeof errItem?.message === cfg.ValueType.String ? errItem.message : String(errItem);
            issueList.append(li);
          }
          errorBox.append(issueList);
          panel.append(errorBox);
        }

        const actionRow = this.#documentRef.createElement(cfg.Tag.Div);
        actionRow.className = cfg.Css.ActionsEnd;
        actionRow.append(
          this.#createButton(cfg.Text.Cancel, {
            id: cfg.Ids.TemplateApplyCancelBtn,
            disabled: isBusy,
            onClick: () => {
              this.#selectedTemplate = null;
              this.#applyErrors = [];
              this.#pickerOpen = false;
              this.#onRerender(cfg.Ids.TemplateLoadToggle);
            },
          }),
          this.#createButton(cfg.Text.ApplyToDraft, {
            id: cfg.Ids.TemplateApplyBtn,
            variant: cfg.Variant.Primary,
            disabled: isBusy,
            busy: this.#applyingTemplate,
            busyLabel: cfg.Text.Applying,
            onClick: async () => {
              if (this.#selectedTemplate === null || this.#applyingTemplate) {
                return;
              }
              const template = this.#selectedTemplate;
              this.#abortController(this.#templateApplyAbort);
              const controller = new AbortController();
              this.#templateApplyAbort = controller;
              const gen = this.#generation;
              this.#applyingTemplate = true;
              this.#applyErrors = [];
              this.#onRerender(cfg.Ids.TemplateApplyBtn);

              const variableValues = {};
              for (const variable of Array.isArray(template.variables) ? template.variables : []) {
                if (typeof variable?.key === cfg.ValueType.String) {
                  variableValues[variable.key] = typeof this.#templateVarValues[variable.key] === cfg.ValueType.String
                    ? this.#templateVarValues[variable.key]
                    : cfg.Empty;
                }
              }
              const selectedEntryIds = [];
              for (const entry of Array.isArray(template.entries) ? template.entries : []) {
                if (typeof entry?.id === cfg.ValueType.String && this.#templateSelectedEntryIds.has(entry.id)) {
                  selectedEntryIds.push(entry.id);
                }
              }

              try {
                const response = await this.#api.previewWorldTemplate(
                  template.id,
                  { variableValues, selectedEntryIds },
                  { signal: controller.signal },
                );
                if (this.#destroyed || gen !== this.#generation || !this.#isOpenCheck()) {
                  return;
                }
                const resolved = response?.resolved ?? response;
                const resolveErrors = Array.isArray(resolved?.errors) ? resolved.errors : [];
                if (resolveErrors.length > cfg.Zero) {
                  this.#applyErrors = resolveErrors;
                  this.#applyingTemplate = false;
                  this.#onAlert(cfg.Errors.TemplateResolveErrors, cfg.BannerLevel.Danger);
                  this.#onRerender(cfg.Ids.TemplateApplyBtn);
                  return;
                }

                const resolvedEntries = Array.isArray(resolved?.entries) ? resolved.entries : [];
                const existingTermIndex = new Map();
                for (let idx = cfg.Zero; idx < draft.world.glossary.length; idx += cfg.One) {
                  const folded = String(draft.world.glossary[idx].term ?? cfg.Empty).trim().toLowerCase();
                  if (folded.length > cfg.Zero && !existingTermIndex.has(folded)) {
                    existingTermIndex.set(folded, idx);
                  }
                }

                let addedCount = cfg.Zero;
                let replacedCount = cfg.Zero;
                let skippedCount = cfg.Zero;
                let capReached = false;

                for (const resolvedEntry of resolvedEntries) {
                  const normalizedEntry = {
                    term: String(resolvedEntry.term ?? cfg.Empty).trim(),
                    category: GlossaryTab.normalizeCategory(resolvedEntry.category),
                    aliases: BuilderDraftState.parseAliases(resolvedEntry.aliases),
                    definition: String(resolvedEntry.definition ?? cfg.Empty).trim(),
                    deepNotes: String(resolvedEntry.deepNotes ?? cfg.Empty).trim(),
                    knowledgeDomains: GlossaryTab.parseKnowledgeDomains(resolvedEntry.knowledgeDomains).domains,
                    knownBy: [],
                    secretNotes: String(resolvedEntry.secretNotes ?? cfg.Empty).trim(),
                    alwaysActive: Boolean(resolvedEntry.alwaysActive),
                  };
                  const foldedTerm = normalizedEntry.term.toLowerCase();
                  if (existingTermIndex.has(foldedTerm)) {
                    if (this.#templateCollisionMode === cfg.CollisionMode.Replace) {
                      const targetIdx = existingTermIndex.get(foldedTerm);
                      draft.world.glossary[targetIdx] = normalizedEntry;
                      replacedCount += cfg.One;
                    } else {
                      skippedCount += cfg.One;
                    }
                  } else if (draft.world.glossary.length < cfg.MaxGlossaryEntries) {
                    existingTermIndex.set(foldedTerm, draft.world.glossary.length);
                    draft.world.glossary.push(normalizedEntry);
                    addedCount += cfg.One;
                  } else {
                    skippedCount += cfg.One;
                    capReached = true;
                  }
                }

                const resolvedDefaults = resolved?.defaults ?? template.defaults ?? {};
                if (
                  this.#templateIncludeEncounter &&
                  BuilderWorldSection.#hasEncounterDefaults(resolvedDefaults.encounterDefaults)
                ) {
                  const srcEnc = resolvedDefaults.encounterDefaults;
                  const dstEnc = draft.world.encounterConfig;
                  for (const groupDef of BuilderDraftState.WeightedGroups) {
                    const incomingRows = Array.isArray(srcEnc[groupDef.key]) ? srcEnc[groupDef.key] : [];
                    if (incomingRows.length === cfg.Zero) {
                      continue;
                    }
                    const targetRows = dstEnc[groupDef.key];
                    const rowIndexByLabel = new Map();
                    for (let rowIdx = cfg.Zero; rowIdx < targetRows.length; rowIdx += cfg.One) {
                      const foldedLabel = String(targetRows[rowIdx].label ?? cfg.Empty).trim().toLowerCase();
                      if (foldedLabel.length > cfg.Zero && !rowIndexByLabel.has(foldedLabel)) {
                        rowIndexByLabel.set(foldedLabel, rowIdx);
                      }
                    }
                    for (const incomingRow of incomingRows) {
                      const cleanLabel = String(incomingRow.label ?? cfg.Empty).trim();
                      const weightStr = String(incomingRow.weight ?? limits.DefaultWeight);
                      if (cleanLabel.length === cfg.Zero) {
                        continue;
                      }
                      const foldedLabel = cleanLabel.toLowerCase();
                      if (rowIndexByLabel.has(foldedLabel)) {
                        if (this.#templateCollisionMode === cfg.CollisionMode.Replace) {
                          targetRows[rowIndexByLabel.get(foldedLabel)] = { label: cleanLabel, weight: weightStr };
                        }
                      } else if (targetRows.length < limits.MaxWeightedEntries) {
                        rowIndexByLabel.set(foldedLabel, targetRows.length);
                        targetRows.push({ label: cleanLabel, weight: weightStr });
                      }
                    }
                  }
                  if (typeof srcEnc.regionNotes === cfg.ValueType.String && srcEnc.regionNotes.trim().length > cfg.Zero) {
                    if (
                      dstEnc.regionNotes.trim().length === cfg.Zero ||
                      this.#templateCollisionMode === cfg.CollisionMode.Replace
                    ) {
                      dstEnc.regionNotes = srcEnc.regionNotes.trim();
                    }
                  }
                }

                if (this.#templateIncludeRules && Array.isArray(resolvedDefaults.ruleToggles)) {
                  const toggleMap = new Map(draft.ruleToggles.map((toggle) => [toggle.ruleId, toggle.enabled]));
                  for (const incomingToggle of resolvedDefaults.ruleToggles) {
                    if (
                      typeof incomingToggle?.ruleId === cfg.ValueType.String &&
                      incomingToggle.ruleId.trim().length > cfg.Zero &&
                      typeof incomingToggle?.enabled === cfg.ValueType.Boolean
                    ) {
                      toggleMap.set(incomingToggle.ruleId.trim(), incomingToggle.enabled);
                    }
                  }
                  draft.ruleToggles = [...toggleMap.entries()].map(([ruleId, enabled]) => ({ ruleId, enabled }));
                }

                const warningMessages = Array.isArray(resolved?.warnings)
                  ? resolved.warnings
                    .map((warnItem) => (typeof warnItem?.message === cfg.ValueType.String ? warnItem.message : String(warnItem)))
                    .filter((msg) => msg.length > cfg.Zero)
                  : [];
                if (capReached) {
                  warningMessages.push(cfg.Text.CapReachedWarning);
                }

                const summaryBase =
                  `${cfg.Text.AppliedTemplatePrefix}${template.name}${cfg.Text.AppliedTemplateMid}` +
                  `${addedCount}${cfg.Text.AddedSuffix}${cfg.CommaSpace}` +
                  `${replacedCount}${cfg.Text.ReplacedSuffix}${cfg.CommaSpace}` +
                  `${skippedCount}${cfg.Text.SkippedSuffix}.`;
                const fullSummary = warningMessages.length > cfg.Zero
                  ? `${summaryBase}${cfg.Text.WarningsPrefix}${warningMessages.join(cfg.SemicolonSpace)}`
                  : summaryBase;

                this.#applyingTemplate = false;
                this.#selectedTemplate = null;
                this.#pickerOpen = false;
                this.#applyErrors = [];
                this.#onDraftMutated();
                this.#onAlert(
                  fullSummary,
                  warningMessages.length > cfg.Zero ? cfg.BannerLevel.Warning : cfg.BannerLevel.Success,
                );
                this.#onRerender(cfg.Ids.TemplateLoadToggle);
              } catch (applyError) {
                if (this.#destroyed || gen !== this.#generation || !this.#isOpenCheck()) {
                  return;
                }
                this.#applyingTemplate = false;
                if (!(applyError instanceof Error && applyError.name === cfg.AbortErrorName)) {
                  this.#onAlert(ErrorText.of(applyError), cfg.BannerLevel.Danger);
                }
                this.#onRerender(cfg.Ids.TemplateApplyBtn);
              } finally {
                if (this.#templateApplyAbort === controller) {
                  this.#templateApplyAbort = null;
                }
              }
            },
          }),
        );
        panel.append(actionRow);
      } else {
        const searchInput = this.#documentRef.createElement(cfg.Tag.Input);
        searchInput.id = cfg.Ids.TemplatePickerSearch;
        searchInput.type = cfg.InputType.Search;
        searchInput.className = cfg.Css.FieldControl;
        searchInput.placeholder = cfg.Text.SearchTemplatesPlaceholder;
        searchInput.value = this.#pickerQuery;
        searchInput.disabled = isBusy;
        searchInput.addEventListener(cfg.Event.Input, () => {
          this.#pickerQuery = searchInput.value;
          this.#clearPickerSearchTimer();
          this.#pickerSearchTimer = setTimeout(() => {
            this.#pickerSearchTimer = null;
            void this.#loadTemplatesList({ append: false });
          }, this.#searchDebounceMs);
        });
        panel.append(searchInput);

        if (this.#pickerLoading && this.#pickerPage.items.length === cfg.Zero) {
          const loadingP = this.#documentRef.createElement(cfg.Tag.Paragraph);
          loadingP.className = cfg.Css.Meta;
          loadingP.textContent = cfg.Text.LoadingTemplates;
          panel.append(loadingP);
        } else if (this.#pickerPage.items.length === cfg.Zero) {
          const emptyP = this.#documentRef.createElement(cfg.Tag.Paragraph);
          emptyP.className = cfg.Css.Meta;
          emptyP.textContent = cfg.Text.EmptyTemplates;
          panel.append(emptyP);
        } else {
          const listEl = this.#documentRef.createElement(cfg.Tag.Div);
          listEl.className = cfg.Css.PickerList;
          for (const item of this.#pickerPage.items) {
            const row = this.#documentRef.createElement(cfg.Tag.Div);
            row.className = cfg.Css.PickerItem;
            const info = this.#documentRef.createElement(cfg.Tag.Div);
            const titleEl = this.#documentRef.createElement(cfg.Tag.Span);
            titleEl.className = cfg.Css.ItemTitle;
            titleEl.textContent = item.name;
            const metaEl = this.#documentRef.createElement(cfg.Tag.Div);
            metaEl.className = cfg.Css.Meta;
            const entryCount = Number.isInteger(item.entryCount) ? item.entryCount : cfg.Zero;
            const varCount = Number.isInteger(item.variableCount) ? item.variableCount : cfg.Zero;
            metaEl.textContent = `${entryCount}${cfg.Text.EntriesCountSuffix}${cfg.DotSep}${varCount}${cfg.Text.VariablesCountSuffix}`;
            info.append(titleEl, metaEl);

            const selectBtn = this.#createButton(cfg.Text.SelectTemplate, {
              id: `${cfg.Ids.TemplatePickPrefix}${item.id}`,
              compact: true,
              disabled: isBusy,
              busy: this.#loadingTemplateId === item.id,
              busyLabel: cfg.Text.Loading,
              onClick: async () => {
                this.#abortController(this.#templateGetAbort);
                const controller = new AbortController();
                this.#templateGetAbort = controller;
                const gen = this.#generation;
                this.#loadingTemplateId = item.id;
                this.#applyErrors = [];
                this.#onRerender();

                try {
                  const response = await this.#api.getWorldTemplate(item.id, { signal: controller.signal });
                  if (this.#destroyed || gen !== this.#generation || !this.#isOpenCheck()) {
                    return;
                  }
                  const template = response?.template ?? response ?? null;
                  if (template === null || typeof template !== cfg.ValueType.Object) {
                    this.#onAlert(cfg.Errors.TemplateNotFound, cfg.BannerLevel.Danger);
                    return;
                  }
                  this.#selectedTemplate = template;
                  const nextVarValues = {};
                  for (const variable of Array.isArray(template.variables) ? template.variables : []) {
                    if (typeof variable?.key === cfg.ValueType.String) {
                      nextVarValues[variable.key] = typeof variable.defaultValue === cfg.ValueType.String
                        ? variable.defaultValue
                        : cfg.Empty;
                    }
                  }
                  this.#templateVarValues = nextVarValues;
                  this.#templateSelectedEntryIds = new Set();
                  for (const entry of Array.isArray(template.entries) ? template.entries : []) {
                    if (typeof entry?.id === cfg.ValueType.String && entry.defaultIncluded !== false) {
                      this.#templateSelectedEntryIds.add(entry.id);
                    }
                  }
                  this.#templateCollisionMode = cfg.CollisionMode.Skip;
                  this.#templateIncludeEncounter = false;
                  this.#templateIncludeRules = false;
                  this.#applyErrors = [];
                } catch (loadError) {
                  if (this.#destroyed || gen !== this.#generation || !this.#isOpenCheck()) {
                    return;
                  }
                  if (!(loadError instanceof Error && loadError.name === cfg.AbortErrorName)) {
                    this.#onAlert(ErrorText.of(loadError), cfg.BannerLevel.Danger);
                  }
                } finally {
                  if (this.#templateGetAbort === controller) {
                    this.#templateGetAbort = null;
                  }
                  if (!this.#destroyed && gen === this.#generation && this.#isOpenCheck()) {
                    this.#loadingTemplateId = null;
                    this.#onRerender();
                  }
                }
              },
            });
            row.append(info, selectBtn);
            listEl.append(row);
          }
          panel.append(listEl);

          if (this.#pickerPage.nextCursor !== null) {
            const moreRow = this.#documentRef.createElement(cfg.Tag.Div);
            moreRow.className = cfg.Css.ActionsEnd;
            moreRow.append(
              this.#createButton(cfg.Text.LoadMore, {
                id: cfg.Ids.TemplatePickerLoadMore,
                compact: true,
                disabled: isBusy || this.#pickerLoadingMore,
                busy: this.#pickerLoadingMore,
                busyLabel: cfg.Text.Loading,
                onClick: () => {
                  void this.#loadTemplatesList({ append: true });
                },
              }),
            );
            panel.append(moreRow);
          }
        }
      }

      templatesCard.append(panel);
    }

    if (this.#saveFormOpen) {
      const saveForm = this.#documentRef.createElement(cfg.Tag.Div);
      saveForm.id = cfg.Ids.SaveTemplateForm;
      saveForm.className = cfg.Css.PickerPanel;

      const saveHeading = this.#documentRef.createElement(cfg.Tag.HeadingFour);
      saveHeading.className = cfg.Css.SubTitle;
      saveHeading.textContent = cfg.Text.SaveFormHeading;
      saveForm.append(saveHeading);

      saveForm.append(
        this.#createField(
          cfg.Text.TemplateNameLabel,
          this.#createTextControl({
            id: cfg.Ids.SaveTemplateName,
            value: this.#saveName,
            disabled: isBusy,
            required: true,
            maxLength: cfg.MaxTemplateNameLength,
            placeholder: cfg.Text.TemplateNamePlaceholder,
            onInput: (nextVal) => {
              this.#saveName = nextVal;
            },
          }),
          { required: true },
        ),
        this.#createField(
          cfg.Text.TemplateDescriptionLabel,
          this.#createTextControl({
            id: cfg.Ids.SaveTemplateDescription,
            value: this.#saveDescription,
            disabled: isBusy,
            multiline: true,
            rows: cfg.TextareaRows,
            maxLength: cfg.MaxTemplateDescriptionLength,
            placeholder: cfg.Text.TemplateDescriptionPlaceholder,
            onInput: (nextVal) => {
              this.#saveDescription = nextVal;
            },
          }),
        ),
        this.#createCheckboxRow({
          id: cfg.Ids.SaveTemplateIncludeEncounter,
          label: cfg.Text.IncludeEncounterDefaultsLabel,
          checked: this.#saveIncludeEncounter,
          disabled: isBusy,
          onChange: (checked) => {
            this.#saveIncludeEncounter = checked;
          },
        }),
        this.#createCheckboxRow({
          id: cfg.Ids.SaveTemplateIncludeRules,
          label: cfg.Text.IncludeRuleTogglesLabel,
          checked: this.#saveIncludeRules,
          disabled: isBusy,
          onChange: (checked) => {
            this.#saveIncludeRules = checked;
          },
        }),
      );

      const saveActionRow = this.#documentRef.createElement(cfg.Tag.Div);
      saveActionRow.className = cfg.Css.ActionsEnd;
      saveActionRow.append(
        this.#createButton(cfg.Text.Cancel, {
          id: cfg.Ids.SaveTemplateCancelBtn,
          disabled: isBusy,
          onClick: () => {
            this.#saveFormOpen = false;
            this.#invalidFieldId = null;
            this.#onRerender(cfg.Ids.TemplateSaveToggle);
          },
        }),
        this.#createButton(cfg.Text.SaveTemplate, {
          id: cfg.Ids.SaveTemplateSubmitBtn,
          variant: cfg.Variant.Primary,
          disabled: isBusy,
          busy: this.#savingTemplate,
          busyLabel: cfg.Text.Saving,
          onClick: async () => {
            if (this.#savingTemplate) {
              return;
            }
            this.#invalidFieldId = null;
            const rawName = this.#saveName;
            if (cfg.SingleLineForbiddenPattern.test(rawName)) {
              this.#failValidation(cfg.Ids.SaveTemplateName, cfg.Errors.SaveNameInvalid);
              return;
            }
            const cleanName = rawName.trim();
            if (cleanName.length === cfg.Zero) {
              this.#failValidation(cfg.Ids.SaveTemplateName, cfg.Errors.SaveNameRequired);
              return;
            }
            if (Array.from(cleanName).length > cfg.MaxTemplateNameLength) {
              this.#failValidation(cfg.Ids.SaveTemplateName, cfg.Errors.SaveNameInvalid);
              return;
            }

            const normalizedDesc = this.#saveDescription.replace(cfg.NewlinePattern, cfg.NewlineChar);
            if (
              cfg.MultilineForbiddenPattern.test(normalizedDesc) ||
              Array.from(normalizedDesc.trim()).length > cfg.MaxTemplateDescriptionLength
            ) {
              this.#failValidation(cfg.Ids.SaveTemplateDescription, cfg.Errors.SaveDescriptionInvalid);
              return;
            }
            const cleanDesc = normalizedDesc.trim();

            if (draft.world.glossary.length > cfg.MaxGlossaryEntries) {
              this.#onAlert(cfg.Errors.TooManyGlossaryEntries, cfg.BannerLevel.Danger);
              this.#onRerender();
              return;
            }

            const entries = [];
            const seenTerms = new Set();
            for (let idx = cfg.Zero; idx < draft.world.glossary.length; idx += cfg.One) {
              const entry = draft.world.glossary[idx];
              const rawTerm = String(entry.term ?? cfg.Empty);
              if (cfg.SingleLineForbiddenPattern.test(rawTerm)) {
                this.#failValidation(`${cfg.Ids.GlossaryTermPrefix}${idx}`, cfg.Errors.GlossaryTermInvalid);
                return;
              }
              const cleanTerm = rawTerm.trim();
              if (cleanTerm.length === cfg.Zero) {
                this.#failValidation(`${cfg.Ids.GlossaryTermPrefix}${idx}`, cfg.Errors.GlossaryTermRequired);
                return;
              }
              if (Array.from(cleanTerm).length > limits.MaxGlossaryTermLength) {
                this.#failValidation(`${cfg.Ids.GlossaryTermPrefix}${idx}`, cfg.Errors.GlossaryTermInvalid);
                return;
              }
              const foldedTerm = cleanTerm.toLowerCase();
              if (seenTerms.has(foldedTerm)) {
                this.#failValidation(`${cfg.Ids.GlossaryTermPrefix}${idx}`, `${cfg.Errors.GlossaryTermDuplicate}${cleanTerm}`);
                return;
              }
              seenTerms.add(foldedTerm);

              const rawAliases = BuilderDraftState.parseAliases(entry.aliases);
              if (rawAliases.length > limits.MaxGlossaryAliases) {
                this.#failValidation(`${cfg.Ids.GlossaryAliasesPrefix}${idx}`, cfg.Errors.GlossaryAliasesTooMany);
                return;
              }
              const cleanAliases = [];
              const seenAliases = new Set();
              for (const aliasVal of rawAliases) {
                if (
                  cfg.SingleLineForbiddenPattern.test(aliasVal) ||
                  Array.from(aliasVal).length > limits.MaxGlossaryTermLength
                ) {
                  this.#failValidation(`${cfg.Ids.GlossaryAliasesPrefix}${idx}`, cfg.Errors.GlossaryAliasInvalid);
                  return;
                }
                const foldedAlias = aliasVal.toLowerCase();
                if (foldedAlias !== foldedTerm && !seenAliases.has(foldedAlias)) {
                  seenAliases.add(foldedAlias);
                  cleanAliases.push(aliasVal);
                }
              }

              const rawDef = String(entry.definition ?? cfg.Empty).replace(cfg.NewlinePattern, cfg.NewlineChar);
              if (
                !rawDef.isWellFormed() ||
                cfg.MultilineForbiddenPattern.test(rawDef) ||
                Array.from(rawDef.trim()).length > limits.MaxGlossaryDefinitionLength
              ) {
                this.#failValidation(`${cfg.Ids.GlossaryDefinitionPrefix}${idx}`, cfg.Errors.GlossaryDefInvalid);
                return;
              }
              const cleanDef = rawDef.trim();

              const rawDeep = String(entry.deepNotes ?? cfg.Empty).replace(cfg.NewlinePattern, cfg.NewlineChar);
              if (
                !rawDeep.isWellFormed() ||
                cfg.MultilineForbiddenPattern.test(rawDeep) ||
                Array.from(rawDeep.trim()).length > GlossaryTab.Limits.MaxDeepNotesLength
              ) {
                this.#failValidation(`${cfg.Ids.GlossaryDefinitionPrefix}${idx}`, cfg.Errors.GlossaryDeepInvalid);
                return;
              }
              const cleanDeep = rawDeep.trim();

              const rawSecret = String(entry.secretNotes ?? cfg.Empty).replace(cfg.NewlinePattern, cfg.NewlineChar);
              if (
                !rawSecret.isWellFormed() ||
                cfg.MultilineForbiddenPattern.test(rawSecret) ||
                Array.from(rawSecret.trim()).length > limits.MaxGlossarySecretNotesLength
              ) {
                this.#failValidation(`${cfg.Ids.GlossarySecretPrefix}${idx}`, cfg.Errors.GlossarySecretInvalid);
                return;
              }
              const cleanSecret = rawSecret.trim();

              if (
                cleanDef.length === cfg.Zero &&
                cleanDeep.length === cfg.Zero &&
                cleanSecret.length === cfg.Zero
              ) {
                this.#failValidation(`${cfg.Ids.GlossaryDefinitionPrefix}${idx}`, cfg.Errors.GlossaryDefRequired);
                return;
              }

              const domainsCheck = GlossaryTab.parseKnowledgeDomains(
                entry.knowledgeDomains ?? entry.knowledgeDomainsText,
              );
              if (domainsCheck.error !== null) {
                this.#failValidation(`${cfg.Ids.GlossaryDefinitionPrefix}${idx}`, domainsCheck.error);
                return;
              }

              entries.push({
                term: cleanTerm,
                category: GlossaryTab.normalizeCategory(entry.category),
                aliases: cleanAliases,
                definition: cleanDef,
                deepNotes: cleanDeep,
                knowledgeDomains: domainsCheck.domains,
                secretNotes: cleanSecret,
                alwaysActive: Boolean(entry.alwaysActive),
                defaultIncluded: true,
              });
            }

            const defaults = {};
            if (this.#saveIncludeEncounter) {
              const encConfig = draft.world.encounterConfig;
              const encounterDefaults = {};
              for (const groupDef of BuilderDraftState.WeightedGroups) {
                const rows = Array.isArray(encConfig[groupDef.key]) ? encConfig[groupDef.key] : [];
                if (rows.length > limits.MaxWeightedEntries) {
                  this.#failValidation(
                    `${cfg.Ids.WeightedLabelPrefix}${groupDef.key}${cfg.Hyphen}${cfg.Zero}`,
                    cfg.Errors.EncounterPoolTooMany,
                  );
                  return;
                }
                const normalizedRows = [];
                const seenLabels = new Set();
                for (let rowIdx = cfg.Zero; rowIdx < rows.length; rowIdx += cfg.One) {
                  const rawLabel = String(rows[rowIdx].label ?? cfg.Empty);
                  const cleanLabel = rawLabel.trim();
                  if (
                    cleanLabel.length === cfg.Zero ||
                    cfg.SingleLineForbiddenPattern.test(rawLabel) ||
                    Array.from(cleanLabel).length > limits.MaxWeightedLabelLength
                  ) {
                    this.#failValidation(
                      `${cfg.Ids.WeightedLabelPrefix}${groupDef.key}${cfg.Hyphen}${rowIdx}`,
                      cfg.Errors.EncounterLabelInvalid,
                    );
                    return;
                  }
                  const foldedLabel = cleanLabel.toLowerCase();
                  if (seenLabels.has(foldedLabel)) {
                    this.#failValidation(
                      `${cfg.Ids.WeightedLabelPrefix}${groupDef.key}${cfg.Hyphen}${rowIdx}`,
                      `${cfg.Errors.EncounterLabelDuplicate}${cleanLabel}`,
                    );
                    return;
                  }
                  seenLabels.add(foldedLabel);
                  const weightText = String(rows[rowIdx].weight ?? cfg.Empty).trim();
                  const weightNum = Number.parseInt(weightText, cfg.DecimalRadix);
                  if (
                    !cfg.DigitsPattern.test(weightText) ||
                    !Number.isSafeInteger(weightNum) ||
                    weightNum < limits.MinWeight ||
                    weightNum > limits.MaxWeight
                  ) {
                    this.#failValidation(
                      `${cfg.Ids.WeightedWeightPrefix}${groupDef.key}${cfg.Hyphen}${rowIdx}`,
                      cfg.Errors.EncounterWeightInvalid,
                    );
                    return;
                  }
                  normalizedRows.push({ label: cleanLabel, weight: weightNum });
                }
                encounterDefaults[groupDef.key] = normalizedRows;
              }

              const rawRegion = String(encConfig.regionNotes ?? cfg.Empty);
              const cleanRegion = rawRegion.trim();
              if (
                cfg.SingleLineForbiddenPattern.test(rawRegion) ||
                Array.from(cleanRegion).length > limits.MaxRegionNotesLength
              ) {
                this.#failValidation(cfg.Ids.RegionNotes, cfg.Errors.RegionNotesInvalid);
                return;
              }
              encounterDefaults.regionNotes = cleanRegion;
              defaults.encounterDefaults = encounterDefaults;
            }

            if (this.#saveIncludeRules && Array.isArray(draft.ruleToggles) && draft.ruleToggles.length > cfg.Zero) {
              defaults.ruleToggles = draft.ruleToggles.map((toggle) => ({
                ruleId: toggle.ruleId,
                enabled: Boolean(toggle.enabled),
              }));
            }

            this.#abortController(this.#saveTemplateAbort);
            const controller = new AbortController();
            this.#saveTemplateAbort = controller;
            const gen = this.#generation;
            this.#savingTemplate = true;
            this.#onRerender(cfg.Ids.SaveTemplateSubmitBtn);

            try {
              await this.#api.createWorldTemplate(
                {
                  name: cleanName,
                  description: cleanDesc,
                  tags: [],
                  variables: [],
                  entries,
                  defaults,
                },
                { signal: controller.signal },
              );
              if (this.#destroyed || gen !== this.#generation || !this.#isOpenCheck()) {
                return;
              }
              this.#savingTemplate = false;
              this.#saveFormOpen = false;
              this.#saveName = cfg.Empty;
              this.#saveDescription = cfg.Empty;
              this.#pickerPage.loaded = false;
              this.#onAlert(cfg.Text.SavedTemplateSuccess, cfg.BannerLevel.Success);
              this.#onRerender(cfg.Ids.TemplateSaveToggle);
            } catch (saveError) {
              if (this.#destroyed || gen !== this.#generation || !this.#isOpenCheck()) {
                return;
              }
              this.#savingTemplate = false;
              if (!(saveError instanceof Error && saveError.name === cfg.AbortErrorName)) {
                this.#onAlert(ErrorText.of(saveError), cfg.BannerLevel.Danger);
              }
              this.#onRerender(cfg.Ids.SaveTemplateSubmitBtn);
            } finally {
              if (this.#saveTemplateAbort === controller) {
                this.#saveTemplateAbort = null;
              }
            }
          },
        }),
      );
      saveForm.append(saveActionRow);
      templatesCard.append(saveForm);
    }

    stack.append(templatesCard);

    const glossaryCard = this.#documentRef.createElement(cfg.Tag.Section);
    glossaryCard.className = cfg.Css.Card;

    const glossaryHeader = this.#documentRef.createElement(cfg.Tag.Div);
    glossaryHeader.className = cfg.Css.SectionHeader;
    const glossaryTitle = this.#documentRef.createElement(cfg.Tag.HeadingThree);
    glossaryTitle.className = cfg.Css.SectionTitle;
    glossaryTitle.textContent = `${cfg.Text.WorldLoreHeading} (${draft.world.glossary.length})`;
    glossaryHeader.append(
      glossaryTitle,
      this.#createButton(cfg.Text.AddEntry, {
        id: cfg.Ids.GlossaryAddBtn,
        compact: true,
        disabled: isBusy || draft.world.glossary.length >= cfg.MaxGlossaryEntries,
        onClick: () => {
          if (draft.world.glossary.length >= cfg.MaxGlossaryEntries) {
            return;
          }
          draft.world.glossary.push({
            term: cfg.Empty,
            category: GlossaryTab.DefaultLoreCategory,
            aliases: [],
            definition: cfg.Empty,
            deepNotes: cfg.Empty,
            knowledgeDomains: [],
            knownBy: [],
            secretNotes: cfg.Empty,
            alwaysActive: false,
          });
          this.#onDraftMutated();
          this.#onRerender(`${cfg.Ids.GlossaryTermPrefix}${draft.world.glossary.length - cfg.One}`);
        },
      }),
    );
    glossaryCard.append(glossaryHeader);

    const glossaryAi = CollapsibleSection.build({
      documentRef: this.#documentRef,
      id: cfg.Ids.GlossaryAiSection,
      key: cfg.GlossaryAiKey,
      title: cfg.Text.AiGenerateEntriesTitle,
      openKeys: this.#openKeys,
    });
    const glossaryAiGrid = this.#documentRef.createElement(cfg.Tag.Div);
    glossaryAiGrid.className = cfg.Css.GridTwo;
    glossaryAiGrid.append(
      this.#createField(
        cfg.Text.GlossaryGuidanceLabel,
        this.#createTextControl({
          id: cfg.Ids.GlossaryGuidance,
          value: this.#glossaryGuidance,
          disabled: isBusy,
          placeholder: cfg.Text.GlossaryGuidancePlaceholder,
          onInput: (nextVal) => {
            this.#glossaryGuidance = nextVal;
          },
        }),
      ),
      this.#createField(
        cfg.Text.GlossaryCountLabel,
        this.#createTextControl({
          id: cfg.Ids.GlossaryCount,
          value: this.#glossaryCount,
          disabled: isBusy,
          type: cfg.InputType.Number,
          min: String(cfg.MinAiGlossaryCount),
          max: String(cfg.MaxAiGlossaryCount),
          step: String(cfg.One),
          onInput: (nextVal) => {
            this.#glossaryCount = nextVal;
          },
        }),
      ),
    );
    const glossaryAiActions = this.#documentRef.createElement(cfg.Tag.Div);
    glossaryAiActions.className = cfg.Css.ActionsEnd;
    glossaryAiActions.append(
      this.#createButton(cfg.Text.GenerateEntries, {
        id: cfg.Ids.GlossaryGenerateBtn,
        disabled: isBusy,
        busy: this.#generatingGlossary,
        busyLabel: cfg.Text.Generating,
        onClick: async () => {
          if (this.#generatingGlossary) {
            return;
          }
          const countText = this.#glossaryCount.trim();
          const countNum = Number.parseInt(countText, cfg.DecimalRadix);
          if (
            !cfg.DigitsPattern.test(countText) ||
            !Number.isSafeInteger(countNum) ||
            countNum < cfg.MinAiGlossaryCount ||
            countNum > cfg.MaxAiGlossaryCount
          ) {
            this.#failValidation(cfg.Ids.GlossaryCount, cfg.Errors.GlossaryCountInvalid);
            return;
          }
          this.#invalidFieldId = null;

          this.#abortController(this.#glossaryAbort);
          const controller = new AbortController();
          this.#glossaryAbort = controller;
          const gen = this.#generation;
          this.#generatingGlossary = true;
          this.#onRerender(cfg.Ids.GlossaryGenerateBtn);

          try {
            const modelOverride = draft.generatorModelOverride.trim();
            const generatedList = await this.#api.generateGlossary(
              {
                scenario: BuilderDraftState.buildScenarioContext(draft),
                player: BuilderDraftState.buildPlayerContext(draft),
                cast: BuilderDraftState.buildCastContext(draft),
                existingEntries: draft.world.glossary.map((entry) => ({
                  term: entry.term,
                  category: GlossaryTab.normalizeCategory(entry.category),
                  aliases: BuilderDraftState.parseAliases(entry.aliases),
                  definition: entry.definition,
                  deepNotes: typeof entry.deepNotes === cfg.ValueType.String ? entry.deepNotes : cfg.Empty,
                  knowledgeDomains: GlossaryTab.parseKnowledgeDomains(
                    entry.knowledgeDomains ?? entry.knowledgeDomainsText,
                  ).domains,
                  secretNotes: entry.secretNotes,
                  alwaysActive: Boolean(entry.alwaysActive),
                })),
                guidance: this.#glossaryGuidance.trim(),
                count: countNum,
                modelOverride: modelOverride.length > cfg.Zero ? modelOverride : null,
              },
              { signal: controller.signal },
            );
            if (this.#destroyed || gen !== this.#generation || !this.#isOpenCheck()) {
              return;
            }
            const existingTerms = new Set(
              draft.world.glossary.map((entry) => String(entry.term ?? cfg.Empty).trim().toLowerCase()),
            );
            let addedCount = cfg.Zero;
            if (Array.isArray(generatedList)) {
              for (const item of generatedList) {
                if (draft.world.glossary.length >= cfg.MaxGlossaryEntries) {
                  break;
                }
                if (item === null || typeof item !== cfg.ValueType.Object || typeof item.term !== cfg.ValueType.String) {
                  continue;
                }
                const cleanTerm = item.term.trim();
                const folded = cleanTerm.toLowerCase();
                if (folded.length === cfg.Zero || existingTerms.has(folded)) {
                  continue;
                }
                existingTerms.add(folded);
                draft.world.glossary.push({
                  term: cleanTerm,
                  category: GlossaryTab.normalizeCategory(item.category),
                  aliases: BuilderDraftState.parseAliases(item.aliases),
                  definition: typeof item.definition === cfg.ValueType.String ? item.definition.trim() : cfg.Empty,
                  deepNotes: typeof item.deepNotes === cfg.ValueType.String ? item.deepNotes.trim() : cfg.Empty,
                  knowledgeDomains: GlossaryTab.parseKnowledgeDomains(item.knowledgeDomains).domains,
                  knownBy: [],
                  secretNotes: typeof item.secretNotes === cfg.ValueType.String ? item.secretNotes.trim() : cfg.Empty,
                  alwaysActive: Boolean(item.alwaysActive),
                });
                addedCount += cfg.One;
              }
            }
            this.#generatingGlossary = false;
            this.#onDraftMutated();
            this.#onAlert(
              `${cfg.Text.GeneratedGlossaryPrefix}${addedCount}${cfg.Text.GeneratedGlossarySuffix}`,
              cfg.BannerLevel.Success,
            );
            this.#onRerender(cfg.Ids.GlossaryGenerateBtn);
          } catch (genError) {
            if (this.#destroyed || gen !== this.#generation || !this.#isOpenCheck()) {
              return;
            }
            this.#generatingGlossary = false;
            if (!(genError instanceof Error && genError.name === cfg.AbortErrorName)) {
              this.#onAlert(ErrorText.of(genError), cfg.BannerLevel.Danger);
            }
            this.#onRerender(cfg.Ids.GlossaryGenerateBtn);
          } finally {
            if (this.#glossaryAbort === controller) {
              this.#glossaryAbort = null;
            }
          }
        },
      }),
    );
    glossaryAi.content.append(glossaryAiGrid, glossaryAiActions);
    glossaryCard.append(glossaryAi.details);

    if (draft.world.glossary.length === cfg.Zero) {
      const emptyGloss = this.#documentRef.createElement(cfg.Tag.Paragraph);
      emptyGloss.className = cfg.Css.Meta;
      emptyGloss.textContent = cfg.Text.EmptyGlossary;
      glossaryCard.append(emptyGloss);
    } else {
      const glossList = this.#documentRef.createElement(cfg.Tag.Div);
      glossList.id = cfg.Ids.GlossaryList;
      glossList.className = cfg.Css.CardList;
      for (let glossIdx = cfg.Zero; glossIdx < draft.world.glossary.length; glossIdx += cfg.One) {
        const entry = draft.world.glossary[glossIdx];
        const cardBox = this.#documentRef.createElement(cfg.Tag.Div);
        cardBox.id = `${cfg.Ids.GlossaryCardPrefix}${glossIdx}`;
        cardBox.className = cfg.Css.ItemCard;

        const topGrid = this.#documentRef.createElement(cfg.Tag.Div);
        topGrid.className = cfg.Css.GridTwo;
        topGrid.append(
          this.#createField(
            cfg.Text.TermLabel,
            this.#createTextControl({
              id: `${cfg.Ids.GlossaryTermPrefix}${glossIdx}`,
              value: entry.term,
              disabled: isBusy,
              required: true,
              maxLength: limits.MaxGlossaryTermLength,
              placeholder: cfg.Text.TermPlaceholder,
              onInput: (nextTerm) => {
                entry.term = nextTerm;
                this.#onDraftMutated();
              },
            }),
            { required: true },
          ),
          this.#createField(
            cfg.Text.CategoryLabel,
            this.#createSelect({
              id: `${cfg.Ids.GlossaryCategoryPrefix}${glossIdx}`,
              value: GlossaryTab.normalizeCategory(entry.category),
              options: GlossaryTab.LoreCategoryOptions,
              disabled: isBusy,
              onChange: (nextCat) => {
                entry.category = nextCat;
                this.#onDraftMutated();
              },
            }),
          ),
        );

        const aliasesField = this.#createField(
          cfg.Text.AliasesLabel,
          this.#createTextControl({
            id: `${cfg.Ids.GlossaryAliasesPrefix}${glossIdx}`,
            value: Array.isArray(entry.aliases) ? entry.aliases.join(cfg.CommaSpace) : cfg.Empty,
            disabled: isBusy,
            placeholder: cfg.Text.AliasesPlaceholder,
            onInput: (nextAliases) => {
              entry.aliases = BuilderDraftState.parseAliases(nextAliases);
              this.#onDraftMutated();
            },
          }),
        );

        const alwaysRow = this.#createCheckboxRow({
          id: `${cfg.Ids.GlossaryAlwaysPrefix}${glossIdx}`,
          label: cfg.Text.AlwaysActiveLabel,
          checked: Boolean(entry.alwaysActive),
          disabled: isBusy,
          onChange: (checked) => {
            entry.alwaysActive = checked;
            this.#onDraftMutated();
          },
        });

        const defField = this.#createCountedTextarea({
          id: `${cfg.Ids.GlossaryDefinitionPrefix}${glossIdx}`,
          counterId: `${cfg.Ids.GlossaryDefCounterPrefix}${glossIdx}`,
          label: cfg.Text.DefinitionLabel,
          value: entry.definition,
          maxLength: limits.MaxGlossaryDefinitionLength,
          rows: cfg.DefinitionRows,
          placeholder: cfg.Text.DefinitionPlaceholder,
          required: true,
          disabled: isBusy,
          onInput: (nextDef) => {
            entry.definition = nextDef;
            this.#onDraftMutated();
          },
        });

        const secretField = this.#createCountedTextarea({
          id: `${cfg.Ids.GlossarySecretPrefix}${glossIdx}`,
          counterId: `${cfg.Ids.GlossarySecretCounterPrefix}${glossIdx}`,
          label: cfg.Text.SecretNotesLabel,
          value: entry.secretNotes,
          maxLength: limits.MaxGlossarySecretNotesLength,
          rows: cfg.CompactRows,
          placeholder: cfg.Text.SecretNotesPlaceholder,
          required: false,
          disabled: isBusy,
          onInput: (nextSecret) => {
            entry.secretNotes = nextSecret;
            this.#onDraftMutated();
          },
        });

        const entryActions = this.#documentRef.createElement(cfg.Tag.Div);
        entryActions.className = cfg.Css.ActionsEnd;
        entryActions.append(
          this.#createButton(cfg.Text.Remove, {
            id: `${cfg.Ids.GlossaryRemovePrefix}${glossIdx}`,
            variant: cfg.Variant.Danger,
            disabled: isBusy,
            onClick: () => {
              draft.world.glossary.splice(glossIdx, cfg.One);
              this.#onDraftMutated();
              this.#onRerender();
            },
          }),
        );

        cardBox.append(topGrid, aliasesField, alwaysRow, defField, secretField, entryActions);
        glossList.append(cardBox);
      }
      glossaryCard.append(glossList);
    }
    stack.append(glossaryCard);

    const encCard = this.#documentRef.createElement(cfg.Tag.Section);
    encCard.className = cfg.Css.Card;
    const encHeading = this.#documentRef.createElement(cfg.Tag.HeadingThree);
    encHeading.className = cfg.Css.SectionTitle;
    encHeading.textContent = cfg.Text.EncounterHeading;
    encCard.append(encHeading);

    const encAi = CollapsibleSection.build({
      documentRef: this.#documentRef,
      id: cfg.Ids.EncounterAiSection,
      key: cfg.EncounterAiKey,
      title: cfg.Text.AiGenerateEncounterTitle,
      openKeys: this.#openKeys,
    });
    const regionPromptInput = this.#createTextControl({
      id: cfg.Ids.EncounterRegionPrompt,
      value: draft.world.encounterRegionPrompt,
      disabled: isBusy,
      placeholder: cfg.Text.RegionPromptPlaceholder,
      onInput: (nextVal) => {
        draft.world.encounterRegionPrompt = nextVal;
        this.#onDraftMutated();
      },
    });
    const encAiActions = this.#documentRef.createElement(cfg.Tag.Div);
    encAiActions.className = cfg.Css.ActionsEnd;
    encAiActions.append(
      this.#createButton(cfg.Text.GenerateEncounter, {
        id: cfg.Ids.EncounterGenerateBtn,
        disabled: isBusy,
        busy: this.#generatingEncounter,
        busyLabel: cfg.Text.Generating,
        onClick: async () => {
          if (this.#generatingEncounter) {
            return;
          }
          const validation = BuilderDraftState.validateFullDraft(draft);
          const hasEncounterError = validation.errors.some((err) => (
            err.section === BuilderDraftState.Section.World &&
            !err.fieldId.startsWith(cfg.Ids.GlossaryTermPrefix) &&
            !err.fieldId.startsWith(cfg.Ids.GlossaryAliasesPrefix) &&
            !err.fieldId.startsWith(cfg.Ids.GlossaryDefinitionPrefix) &&
            !err.fieldId.startsWith(cfg.Ids.GlossarySecretPrefix)
          ));
          const currentConfig = hasEncounterError ? null : BuilderDraftState.toWizardPayload(draft).encounterConfig;

          this.#abortController(this.#encounterAbort);
          const controller = new AbortController();
          this.#encounterAbort = controller;
          const gen = this.#generation;
          this.#generatingEncounter = true;
          this.#onRerender(cfg.Ids.EncounterGenerateBtn);

          try {
            const modelOverride = draft.generatorModelOverride.trim();
            const generated = await this.#api.generateEncounterConfig(
              {
                scenario: BuilderDraftState.buildScenarioContext(draft),
                player: BuilderDraftState.buildPlayerContext(draft),
                cast: BuilderDraftState.buildCastContext(draft),
                regionPrompt: draft.world.encounterRegionPrompt.trim(),
                currentConfig,
                modelOverride: modelOverride.length > cfg.Zero ? modelOverride : null,
              },
              { signal: controller.signal },
            );
            if (this.#destroyed || gen !== this.#generation || !this.#isOpenCheck()) {
              return;
            }
            const previousTable = draft.world.encounterConfig.encounterTable;
            let hasValidTable =
              generated?.encounterTable !== null &&
              typeof generated?.encounterTable === cfg.ValueType.Object &&
              !Array.isArray(generated?.encounterTable);
            if (hasValidTable) {
              for (const busyDef of BuilderDraftState.BusyLevels) {
                for (const cellDef of BuilderDraftState.TableCells) {
                  const cellVal = generated.encounterTable?.[busyDef.key]?.[cellDef.settingKey]?.[cellDef.daylightKey];
                  if (!Number.isInteger(cellVal) || cellVal < limits.MinTableOdds || cellVal > limits.MaxTableOdds) {
                    hasValidTable = false;
                    break;
                  }
                }
                if (!hasValidTable) {
                  break;
                }
              }
            }
            const nextEncounterConfig = BuilderDraftState.normalizeDraft({
              world: { encounterConfig: generated },
            }).world.encounterConfig;
            if (!hasValidTable) {
              nextEncounterConfig.encounterTable = previousTable;
            }
            draft.world.encounterConfig = nextEncounterConfig;
            this.#generatingEncounter = false;
            this.#onDraftMutated();
            this.#onAlert(cfg.Text.GeneratedEncounterSuccess, cfg.BannerLevel.Success);
            this.#onRerender(cfg.Ids.ForcedRelation);
          } catch (genError) {
            if (this.#destroyed || gen !== this.#generation || !this.#isOpenCheck()) {
              return;
            }
            this.#generatingEncounter = false;
            if (!(genError instanceof Error && genError.name === cfg.AbortErrorName)) {
              this.#onAlert(ErrorText.of(genError), cfg.BannerLevel.Danger);
            }
            this.#onRerender(cfg.Ids.EncounterGenerateBtn);
          } finally {
            if (this.#encounterAbort === controller) {
              this.#encounterAbort = null;
            }
          }
        },
      }),
    );
    encAi.content.append(this.#createField(cfg.Text.RegionPromptLabel, regionPromptInput), encAiActions);
    encCard.append(encAi.details);

    const encConfig = draft.world.encounterConfig;
    const forcedInput = this.#createTextControl({
      id: cfg.Ids.ForcedRelation,
      value: encConfig.forcedRelation,
      disabled: isBusy,
      maxLength: limits.MaxForcedRelationLength,
      placeholder: cfg.Text.ForcedRelationPlaceholder,
      onInput: (nextVal) => {
        encConfig.forcedRelation = nextVal;
        this.#onDraftMutated();
      },
    });
    const forcedField = this.#createField(cfg.Text.ForcedRelationLabel, forcedInput);
    const presetRow = this.#documentRef.createElement(cfg.Tag.Div);
    presetRow.className = cfg.Css.PresetRow;
    const trimmedForced = encConfig.forcedRelation.trim();
    for (let presetIdx = cfg.Zero; presetIdx < cfg.ForcedRelationPresets.length; presetIdx += cfg.One) {
      const presetText = cfg.ForcedRelationPresets[presetIdx];
      const presetBtn = this.#documentRef.createElement(cfg.Tag.Button);
      presetBtn.id = `${cfg.Ids.ForcedPresetPrefix}${presetIdx}`;
      presetBtn.type = cfg.InputType.Button;
      presetBtn.className = trimmedForced === presetText ? cfg.Css.PresetChipActive : cfg.Css.PresetChip;
      presetBtn.textContent = presetText;
      presetBtn.disabled = isBusy;
      presetBtn.addEventListener(cfg.Event.Click, () => {
        encConfig.forcedRelation = presetText;
        this.#onDraftMutated();
        this.#onRerender(presetBtn.id);
      });
      presetRow.append(presetBtn);
    }
    const clearForcedBtn = this.#documentRef.createElement(cfg.Tag.Button);
    clearForcedBtn.id = cfg.Ids.ForcedClearBtn;
    clearForcedBtn.type = cfg.InputType.Button;
    clearForcedBtn.className = cfg.Css.PresetChip;
    clearForcedBtn.textContent = cfg.Text.Clear;
    clearForcedBtn.disabled = isBusy;
    clearForcedBtn.addEventListener(cfg.Event.Click, () => {
      encConfig.forcedRelation = cfg.Empty;
      this.#onDraftMutated();
      this.#onRerender(cfg.Ids.ForcedRelation);
    });
    presetRow.append(clearForcedBtn);
    forcedField.append(presetRow);
    encCard.append(forcedField);

    const groupGrid = this.#documentRef.createElement(cfg.Tag.Div);
    groupGrid.className = cfg.Css.GridTwo;
    groupGrid.append(
      this.#createField(
        cfg.Text.GroupMinLabel,
        this.#createTextControl({
          id: cfg.Ids.GroupMin,
          value: String(encConfig.groupSizeMin),
          disabled: isBusy,
          type: cfg.InputType.Number,
          min: String(limits.MinGroupSize),
          max: String(limits.MaxGroupSize),
          step: String(cfg.One),
          onInput: (nextVal) => {
            encConfig.groupSizeMin = nextVal;
            this.#onDraftMutated();
          },
        }),
      ),
      this.#createField(
        cfg.Text.GroupMaxLabel,
        this.#createTextControl({
          id: cfg.Ids.GroupMax,
          value: String(encConfig.groupSizeMax),
          disabled: isBusy,
          type: cfg.InputType.Number,
          min: String(limits.MinGroupSize),
          max: String(limits.MaxGroupSize),
          step: String(cfg.One),
          onInput: (nextVal) => {
            encConfig.groupSizeMax = nextVal;
            this.#onDraftMutated();
          },
        }),
      ),
    );
    encCard.append(groupGrid);

    encCard.append(
      this.#createField(
        cfg.Text.RegionNotesLabel,
        this.#createTextControl({
          id: cfg.Ids.RegionNotes,
          value: encConfig.regionNotes,
          disabled: isBusy,
          maxLength: limits.MaxRegionNotesLength,
          placeholder: cfg.Text.RegionNotesPlaceholder,
          onInput: (nextVal) => {
            encConfig.regionNotes = nextVal;
            this.#onDraftMutated();
          },
        }),
      ),
    );

    for (const groupDef of BuilderDraftState.WeightedGroups) {
      const groupBox = this.#documentRef.createElement(cfg.Tag.Div);
      groupBox.className = cfg.Css.WeightedGroup;
      const groupHeader = this.#documentRef.createElement(cfg.Tag.Div);
      groupHeader.className = cfg.Css.ActionsSplit;
      const groupLabel = this.#documentRef.createElement(cfg.Tag.Span);
      groupLabel.className = cfg.Css.FieldLabel;
      groupLabel.textContent = groupDef.label;
      const rows = encConfig[groupDef.key];
      groupHeader.append(
        groupLabel,
        this.#createButton(groupDef.addLabel, {
          id: `${cfg.Ids.WeightedAddPrefix}${groupDef.key}`,
          compact: true,
          disabled: isBusy || rows.length >= limits.MaxWeightedEntries,
          onClick: () => {
            if (rows.length >= limits.MaxWeightedEntries) {
              return;
            }
            rows.push({ label: cfg.Empty, weight: String(limits.DefaultWeight) });
            this.#onDraftMutated();
            this.#onRerender(`${cfg.Ids.WeightedLabelPrefix}${groupDef.key}${cfg.Hyphen}${rows.length - cfg.One}`);
          },
        }),
      );
      groupBox.append(groupHeader);

      for (let rowIdx = cfg.Zero; rowIdx < rows.length; rowIdx += cfg.One) {
        const rowItem = rows[rowIdx];
        const rowEl = this.#documentRef.createElement(cfg.Tag.Div);
        rowEl.className = cfg.Css.WeightedRow;

        const labelInput = this.#createTextControl({
          id: `${cfg.Ids.WeightedLabelPrefix}${groupDef.key}${cfg.Hyphen}${rowIdx}`,
          value: rowItem.label,
          disabled: isBusy,
          maxLength: limits.MaxWeightedLabelLength,
          placeholder: cfg.Text.WeightedLabelPlaceholder,
          onInput: (nextLabel) => {
            rowItem.label = nextLabel;
            this.#onDraftMutated();
          },
        });
        labelInput.className = cfg.Css.WeightedLabel;

        const weightInput = this.#createTextControl({
          id: `${cfg.Ids.WeightedWeightPrefix}${groupDef.key}${cfg.Hyphen}${rowIdx}`,
          value: String(rowItem.weight),
          disabled: isBusy,
          type: cfg.InputType.Number,
          min: String(limits.MinWeight),
          max: String(limits.MaxWeight),
          step: String(cfg.One),
          placeholder: cfg.Text.WeightedWeightPlaceholder,
          onInput: (nextWeight) => {
            rowItem.weight = nextWeight;
            this.#onDraftMutated();
          },
        });
        weightInput.className = cfg.Css.WeightedWeight;

        const removeBtn = this.#createButton(cfg.Text.Remove, {
          id: `${cfg.Ids.WeightedRemovePrefix}${groupDef.key}${cfg.Hyphen}${rowIdx}`,
          variant: cfg.Variant.Danger,
          disabled: isBusy,
          onClick: () => {
            rows.splice(rowIdx, cfg.One);
            this.#onDraftMutated();
            this.#onRerender();
          },
        });
        rowEl.append(labelInput, weightInput, removeBtn);
        groupBox.append(rowEl);
      }
      encCard.append(groupBox);
    }

    const tableSection = CollapsibleSection.build({
      documentRef: this.#documentRef,
      id: cfg.Ids.TableSection,
      key: cfg.TableSectionKey,
      title: cfg.Text.TableSectionTitle,
      openKeys: this.#openKeys,
    });
    const tableHint = this.#documentRef.createElement(cfg.Tag.Paragraph);
    tableHint.className = cfg.Css.Hint;
    tableHint.textContent = cfg.Text.TableHint;
    tableSection.content.append(tableHint);

    for (const busyDef of BuilderDraftState.BusyLevels) {
      const busyGroup = this.#documentRef.createElement(cfg.Tag.Div);
      busyGroup.className = cfg.Css.WeightedGroup;
      const busyHeading = this.#documentRef.createElement(cfg.Tag.Span);
      busyHeading.className = cfg.Css.FieldLabel;
      busyHeading.textContent = busyDef.label;
      busyGroup.append(busyHeading);

      const cellGrid = this.#documentRef.createElement(cfg.Tag.Div);
      cellGrid.className = cfg.Css.TableGrid;
      for (const cellDef of BuilderDraftState.TableCells) {
        cellGrid.append(
          this.#createField(
            cellDef.label,
            this.#createTextControl({
              id: `${cfg.Ids.TableCellPrefix}${busyDef.key}${cfg.Hyphen}${cellDef.settingKey}${cfg.Hyphen}${cellDef.daylightKey}`,
              value: String(encConfig.encounterTable[busyDef.key][cellDef.settingKey][cellDef.daylightKey]),
              disabled: isBusy,
              type: cfg.InputType.Number,
              min: String(limits.MinTableOdds),
              max: String(limits.MaxTableOdds),
              step: String(cfg.One),
              onInput: (nextVal) => {
                encConfig.encounterTable[busyDef.key][cellDef.settingKey][cellDef.daylightKey] = nextVal;
                this.#onDraftMutated();
              },
            }),
          ),
        );
      }
      busyGroup.append(cellGrid);
      tableSection.content.append(busyGroup);
    }

    const tableActions = this.#documentRef.createElement(cfg.Tag.Div);
    tableActions.className = cfg.Css.ActionsEnd;
    tableActions.append(
      this.#createButton(cfg.Text.ResetTableToDefaults, {
        id: cfg.Ids.TableResetBtn,
        compact: true,
        disabled: isBusy,
        onClick: () => {
          encConfig.encounterTable = BuilderDraftState.createEncounterTableDraft(null);
          this.#onDraftMutated();
          this.#onRerender(cfg.Ids.TableResetBtn);
        },
      }),
    );
    tableSection.content.append(tableActions);
    encCard.append(tableSection.details);
    stack.append(encCard);

    const rulesSection = CollapsibleSection.build({
      documentRef: this.#documentRef,
      id: cfg.Ids.RulesSection,
      key: cfg.RulesSectionKey,
      title: `${cfg.Text.RulesSectionTitle} (${draft.ruleToggles.length})`,
      openKeys: this.#openKeys,
    });
    const rulesSummaryEl = rulesSection.details.querySelector(
      `#${cfg.Ids.RulesSection}${CollapsibleSection.Settings.SummaryIdSuffix}`,
    );
    if (this.#protocolError.length > cfg.Zero) {
      rulesSection.content.append(
        AlertBanner.build({
          documentRef: this.#documentRef,
          message: this.#protocolError,
          className: cfg.Css.AlertDanger,
          isAlertRole: true,
        }),
        this.#createButton(cfg.Text.RetryLoadRules, {
          id: cfg.Ids.RulesRetryBtn,
          compact: true,
          disabled: isBusy,
          onClick: () => {
            this.#protocolError = cfg.Empty;
            void this.#ensureProtocolDefaultsLoaded();
          },
        }),
      );
    } else if (this.#protocolLoading && !this.#protocolLoaded) {
      const loadingMeta = this.#documentRef.createElement(cfg.Tag.Paragraph);
      loadingMeta.className = cfg.Css.Meta;
      loadingMeta.textContent = cfg.Text.RulesLoading;
      rulesSection.content.append(loadingMeta);
    } else if (this.#protocolGroups.length === cfg.Zero) {
      const emptyMeta = this.#documentRef.createElement(cfg.Tag.Paragraph);
      emptyMeta.className = cfg.Css.Meta;
      emptyMeta.textContent = cfg.Text.RulesEmpty;
      rulesSection.content.append(emptyMeta);
    } else {
      const toggleMap = new Map(draft.ruleToggles.map((toggle) => [toggle.ruleId, toggle.enabled]));
      for (const group of this.#protocolGroups) {
        const groupBox = this.#documentRef.createElement(cfg.Tag.Div);
        groupBox.className = cfg.Css.RuleGroup;
        const groupTitle = this.#documentRef.createElement(cfg.Tag.HeadingFour);
        groupTitle.className = cfg.Css.SubTitle;
        groupTitle.textContent = group.label;
        groupBox.append(groupTitle);

        const rulesList = Array.isArray(group.rules) ? group.rules : [];
        for (const rule of rulesList) {
          const ruleRow = this.#documentRef.createElement(cfg.Tag.Div);
          ruleRow.className = cfg.Css.RuleRow;
          const ruleInfo = this.#documentRef.createElement(cfg.Tag.Div);
          ruleInfo.className = cfg.Css.RuleInfo;
          const selectId = `${cfg.Ids.RuleTogglePrefix}${rule.ruleId}`;
          const ruleLabel = this.#documentRef.createElement(cfg.Tag.Label);
          ruleLabel.className = cfg.Css.FieldLabel;
          ruleLabel.setAttribute(cfg.Attr.For, selectId);
          ruleLabel.textContent = rule.label || rule.ruleId;
          ruleInfo.append(ruleLabel);
          if (typeof rule.summary === cfg.ValueType.String && rule.summary.length > cfg.Zero) {
            const ruleSummary = this.#documentRef.createElement(cfg.Tag.Div);
            ruleSummary.className = cfg.Css.Meta;
            ruleSummary.textContent = rule.summary;
            ruleInfo.append(ruleSummary);
          }

          let currentState = cfg.RuleToggleState.Inherit;
          if (toggleMap.has(rule.ruleId)) {
            currentState = toggleMap.get(rule.ruleId) === true
              ? cfg.RuleToggleState.ForceOn
              : cfg.RuleToggleState.ForceOff;
          }
          const ruleSelect = this.#createSelect({
            id: selectId,
            value: currentState,
            options: cfg.RuleToggleOptions,
            disabled: isBusy,
            onChange: (nextState) => {
              const filtered = draft.ruleToggles.filter((toggle) => toggle.ruleId !== rule.ruleId);
              if (nextState === cfg.RuleToggleState.ForceOn) {
                filtered.push({ ruleId: rule.ruleId, enabled: true });
              } else if (nextState === cfg.RuleToggleState.ForceOff) {
                filtered.push({ ruleId: rule.ruleId, enabled: false });
              }
              draft.ruleToggles = filtered;
              if (rulesSummaryEl !== null) {
                rulesSummaryEl.textContent = `${cfg.Text.RulesSectionTitle} (${draft.ruleToggles.length})`;
              }
              this.#onDraftMutated();
            },
          });
          ruleSelect.className = cfg.Css.RuleSelect;
          ruleRow.append(ruleInfo, ruleSelect);
          groupBox.append(ruleRow);
        }
        rulesSection.content.append(groupBox);
      }
    }
    stack.append(rulesSection.details);

    container.replaceChildren(stack);
  }

  /**
   * @param {{append?: boolean}} [options]
   * @returns {Promise<void>}
   */
  async #loadTemplatesList({ append = false } = {}) {
    const cfg = BuilderWorldSection.Settings;
    const afterCursor = append ? this.#pickerPage.nextCursor : null;
    if (append && afterCursor === null) {
      return;
    }
    this.#abortController(this.#pickerListAbort);
    const controller = new AbortController();
    this.#pickerListAbort = controller;
    const gen = this.#generation;
    const seq = ++this.#pickerListSeq;

    if (append) {
      this.#pickerLoadingMore = true;
    } else {
      this.#pickerLoading = true;
    }
    this.#onRerender();

    try {
      const trimmedQuery = this.#pickerQuery.trim();
      const response = await this.#api.listWorldTemplates({
        limit: cfg.PageLimit,
        after: afterCursor,
        q: trimmedQuery.length > cfg.Zero ? trimmedQuery : null,
        signal: controller.signal,
      });
      if (this.#destroyed || gen !== this.#generation || seq !== this.#pickerListSeq || !this.#isOpenCheck()) {
        return;
      }
      const incoming = Array.isArray(response?.items) ? response.items : [];
      const items = append ? [...this.#pickerPage.items, ...incoming] : [...incoming];
      const total = Number.isInteger(response?.total) ? response.total : items.length;
      const nextCursor = response?.nextCursor ?? null;
      this.#pickerPage = { items, total, nextCursor, loaded: true };
    } catch (listError) {
      if (this.#destroyed || gen !== this.#generation || seq !== this.#pickerListSeq || !this.#isOpenCheck()) {
        return;
      }
      if (!(listError instanceof Error && listError.name === cfg.AbortErrorName)) {
        this.#onAlert(ErrorText.of(listError), cfg.BannerLevel.Danger);
      }
    } finally {
      if (this.#pickerListAbort === controller) {
        this.#pickerListAbort = null;
      }
      if (!this.#destroyed && gen === this.#generation && seq === this.#pickerListSeq && this.#isOpenCheck()) {
        this.#pickerLoading = false;
        this.#pickerLoadingMore = false;
        this.#onRerender();
      }
    }
  }

  /**
   * @returns {Promise<void>}
   */
  async #ensureProtocolDefaultsLoaded() {
    const cfg = BuilderWorldSection.Settings;
    if (
      this.#protocolLoaded ||
      this.#protocolLoading ||
      typeof this.#api.getProtocolDefaults !== cfg.ValueType.Function
    ) {
      return;
    }
    this.#abortController(this.#protocolAbort);
    const controller = new AbortController();
    this.#protocolAbort = controller;
    const gen = this.#generation;
    this.#protocolLoading = true;
    this.#protocolError = cfg.Empty;

    try {
      const response = await this.#api.getProtocolDefaults({ signal: controller.signal });
      if (this.#destroyed || this.#protocolAbort !== controller || gen !== this.#generation || !this.#isOpenCheck()) {
        return;
      }
      this.#protocolGroups = Array.isArray(response?.groups) ? response.groups : [];
      this.#protocolLoaded = true;
    } catch (loadError) {
      if (this.#destroyed || this.#protocolAbort !== controller || gen !== this.#generation || !this.#isOpenCheck()) {
        return;
      }
      if (loadError instanceof Error && loadError.name === cfg.AbortErrorName) {
        return;
      }
      this.#protocolError = ErrorText.of(loadError);
    } finally {
      if (this.#protocolAbort === controller) {
        this.#protocolAbort = null;
        this.#protocolLoading = false;
      }
      if (!this.#destroyed && gen === this.#generation && this.#isOpenCheck()) {
        this.#onRerender();
      }
    }
  }

  /**
   * @param {string} fieldId
   * @param {string} message
   * @returns {void}
   */
  #failValidation(fieldId, message) {
    const cfg = BuilderWorldSection.Settings;
    this.#invalidFieldId = fieldId;
    this.#onAlert(message, cfg.BannerLevel.Danger);
    this.#onRerender(fieldId);
  }

  /**
   * @param {unknown} encounterDefaults
   * @returns {boolean}
   */
  static #hasEncounterDefaults(encounterDefaults) {
    const cfg = BuilderWorldSection.Settings;
    if (encounterDefaults === null || typeof encounterDefaults !== cfg.ValueType.Object || Array.isArray(encounterDefaults)) {
      return false;
    }
    for (const groupDef of BuilderDraftState.WeightedGroups) {
      if (Array.isArray(encounterDefaults[groupDef.key]) && encounterDefaults[groupDef.key].length > cfg.Zero) {
        return true;
      }
    }
    return typeof encounterDefaults.regionNotes === cfg.ValueType.String &&
      encounterDefaults.regionNotes.trim().length > cfg.Zero;
  }

  /**
   * @returns {void}
   */
  #clearPickerSearchTimer() {
    if (this.#pickerSearchTimer !== null) {
      clearTimeout(this.#pickerSearchTimer);
      this.#pickerSearchTimer = null;
    }
  }

  /**
   * @returns {void}
   */
  #abortAll() {
    this.#abortController(this.#pickerListAbort);
    this.#pickerListAbort = null;
    this.#abortController(this.#templateGetAbort);
    this.#templateGetAbort = null;
    this.#abortController(this.#templateApplyAbort);
    this.#templateApplyAbort = null;
    this.#abortController(this.#saveTemplateAbort);
    this.#saveTemplateAbort = null;
    this.#abortController(this.#glossaryAbort);
    this.#glossaryAbort = null;
    this.#abortController(this.#encounterAbort);
    this.#encounterAbort = null;
    this.#abortController(this.#protocolAbort);
    this.#protocolAbort = null;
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
   * @param {string} labelText
   * @param {HTMLElement} controlElement
   * @param {{required?: boolean}} [options]
   * @returns {HTMLElement}
   */
  #createField(labelText, controlElement, { required = false } = {}) {
    const cfg = BuilderWorldSection.Settings;
    const group = this.#documentRef.createElement(cfg.Tag.Div);
    group.className = cfg.Css.FieldGroup;
    const label = this.#documentRef.createElement(cfg.Tag.Label);
    label.className = cfg.Css.FieldLabel;
    if (typeof controlElement.id === cfg.ValueType.String && controlElement.id.length > cfg.Zero) {
      label.setAttribute(cfg.Attr.For, controlElement.id);
    }
    label.textContent = labelText;
    if (required) {
      const marker = this.#documentRef.createElement(cfg.Tag.Span);
      marker.className = cfg.Css.RequiredMarker;
      marker.setAttribute(cfg.Attr.AriaHidden, cfg.Attr.True);
      marker.textContent = cfg.RequiredStar;
      label.append(marker);
    }
    group.append(label, controlElement);
    return group;
  }

  /**
   * @param {{id: string, counterId: string, label: string, value: string, maxLength: number, rows: number, placeholder: string, required: boolean, disabled: boolean, onInput: (value: string) => void}} options
   * @returns {HTMLElement}
   */
  #createCountedTextarea({
    id,
    counterId,
    label,
    value,
    maxLength,
    rows,
    placeholder,
    required,
    disabled,
    onInput,
  }) {
    const cfg = BuilderWorldSection.Settings;
    const group = this.#documentRef.createElement(cfg.Tag.Div);
    group.className = cfg.Css.FieldGroup;
    const labelRow = this.#documentRef.createElement(cfg.Tag.Div);
    labelRow.className = cfg.Css.FieldLabelRow;
    const labelEl = this.#documentRef.createElement(cfg.Tag.Label);
    labelEl.className = cfg.Css.FieldLabel;
    labelEl.setAttribute(cfg.Attr.For, id);
    labelEl.textContent = label;
    if (required) {
      const marker = this.#documentRef.createElement(cfg.Tag.Span);
      marker.className = cfg.Css.RequiredMarker;
      marker.setAttribute(cfg.Attr.AriaHidden, cfg.Attr.True);
      marker.textContent = cfg.RequiredStar;
      labelEl.append(marker);
    }
    const counter = this.#documentRef.createElement(cfg.Tag.Span);
    counter.id = counterId;
    counter.className = cfg.Css.CharCounter;
    counter.textContent = `${Array.from(value).length}${cfg.SlashSep}${maxLength}`;
    labelRow.append(labelEl, counter);

    const textarea = this.#createTextControl({
      id,
      value,
      disabled,
      required,
      multiline: true,
      rows,
      maxLength,
      placeholder,
      onInput: (nextVal) => {
        counter.textContent = `${Array.from(nextVal).length}${cfg.SlashSep}${maxLength}`;
        onInput(nextVal);
      },
    });
    group.append(labelRow, textarea);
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
    placeholder = BuilderWorldSection.Settings.Empty,
    required = false,
    type = BuilderWorldSection.Settings.InputType.Text,
    min = BuilderWorldSection.Settings.Empty,
    max = BuilderWorldSection.Settings.Empty,
    step = BuilderWorldSection.Settings.Empty,
    rows = BuilderWorldSection.Settings.CompactRows,
    maxLength = null,
    multiline = false,
    onInput,
  }) {
    const cfg = BuilderWorldSection.Settings;
    const control = this.#documentRef.createElement(multiline ? cfg.Tag.Textarea : cfg.Tag.Input);
    control.id = id;
    control.className = cfg.Css.FieldControl;
    control.value = value;
    control.disabled = disabled;
    if (placeholder.length > cfg.Zero) {
      control.placeholder = placeholder;
    }
    if (required) {
      control.setAttribute(cfg.Attr.AriaRequired, cfg.Attr.True);
    }
    if (this.#invalidFieldId === id) {
      control.setAttribute(cfg.Attr.AriaInvalid, cfg.Attr.True);
    }
    if (typeof maxLength === cfg.ValueType.Number) {
      control.maxLength = maxLength;
    }
    if (multiline) {
      control.rows = rows;
    } else {
      control.type = type;
      if (min.length > cfg.Zero) {
        control.min = min;
      }
      if (max.length > cfg.Zero) {
        control.max = max;
      }
      if (step.length > cfg.Zero) {
        control.step = step;
      }
    }
    control.addEventListener(cfg.Event.Input, () => {
      if (this.#invalidFieldId === id) {
        this.#invalidFieldId = null;
        control.removeAttribute(cfg.Attr.AriaInvalid);
      }
      onInput(control.value);
    });
    return control;
  }

  /**
   * @param {{id: string, value: string, options: ReadonlyArray<{value: string, label: string}>, disabled: boolean, onChange: (value: string) => void}} options
   * @returns {HTMLSelectElement}
   */
  #createSelect({ id, value, options, disabled, onChange }) {
    const cfg = BuilderWorldSection.Settings;
    const select = this.#documentRef.createElement(cfg.Tag.Select);
    select.id = id;
    select.className = cfg.Css.FieldControl;
    select.disabled = disabled;
    for (const optionDef of options) {
      const opt = this.#documentRef.createElement(cfg.Tag.Option);
      opt.value = optionDef.value;
      opt.textContent = optionDef.label;
      select.append(opt);
    }
    select.value = value;
    select.addEventListener(cfg.Event.Change, () => {
      onChange(select.value);
    });
    return select;
  }

  /**
   * @param {{id: string, label: string, checked: boolean, disabled: boolean, onChange: (checked: boolean) => void}} options
   * @returns {HTMLLabelElement}
   */
  #createCheckboxRow({ id, label, checked, disabled, onChange }) {
    const cfg = BuilderWorldSection.Settings;
    const row = this.#documentRef.createElement(cfg.Tag.Label);
    row.className = cfg.Css.CheckboxRow;
    const input = this.#documentRef.createElement(cfg.Tag.Input);
    input.id = id;
    input.type = cfg.InputType.Checkbox;
    input.checked = checked;
    input.disabled = disabled;
    input.addEventListener(cfg.Event.Change, () => {
      onChange(Boolean(input.checked));
    });
    const textSpan = this.#documentRef.createElement(cfg.Tag.Span);
    textSpan.textContent = label;
    row.append(input, textSpan);
    return row;
  }

  /**
   * @param {string} label
   * @param {{id?: string, variant?: string, compact?: boolean, disabled?: boolean, busy?: boolean, busyLabel?: string, onClick?: (() => void) | null}} [options]
   * @returns {HTMLButtonElement}
   */
  #createButton(
    label,
    {
      id = BuilderWorldSection.Settings.Empty,
      variant = BuilderWorldSection.Settings.Variant.Secondary,
      compact = false,
      disabled = false,
      busy = false,
      busyLabel = label,
      onClick = null,
    } = {},
  ) {
    const cfg = BuilderWorldSection.Settings;
    const btn = this.#documentRef.createElement(cfg.Tag.Button);
    btn.type = cfg.InputType.Button;
    if (id.length > cfg.Zero) {
      btn.id = id;
    }
    if (variant === cfg.Variant.Primary) {
      btn.className = busy ? cfg.Css.ButtonPrimaryLoading : cfg.Css.ButtonPrimary;
    } else if (variant === cfg.Variant.Danger) {
      btn.className = cfg.Css.ButtonDangerCompact;
    } else if (compact) {
      btn.className = busy ? cfg.Css.ButtonSecondaryCompactLoading : cfg.Css.ButtonSecondaryCompact;
    } else {
      btn.className = busy ? cfg.Css.ButtonSecondaryLoading : cfg.Css.ButtonSecondary;
    }
    btn.textContent = busy ? busyLabel : label;
    btn.disabled = disabled || busy;
    if (typeof onClick === cfg.ValueType.Function) {
      btn.addEventListener(cfg.Event.Click, onClick);
    }
    return btn;
  }
}
