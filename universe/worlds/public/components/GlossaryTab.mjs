import { AlertBanner } from './AlertBanner.mjs';
import { ErrorText } from './ErrorText.mjs';
import { WorldDefaultChoices } from './WorldDefaultChoices.mjs';

export class GlossaryTab {
  static LoreCategoryOptions = Object.freeze([
    Object.freeze({ value: 'faction', label: 'Faction' }),
    Object.freeze({ value: 'location', label: 'Location' }),
    Object.freeze({ value: 'lore', label: 'Lore' }),
    Object.freeze({ value: 'rule', label: 'Rule' }),
    Object.freeze({ value: 'item', label: 'Item' }),
    Object.freeze({ value: 'other', label: 'Other' }),
  ]);

  static ViewMode = Object.freeze({
    All: 'all',
    Lore: 'lore',
    Hooks: 'hooks',
  });

  static #ViewModeSet = new Set(Object.values(GlossaryTab.ViewMode));
  static DefaultLoreCategory = 'lore';

  static HookStatus = Object.freeze({
    Unused: 'unused',
    Active: 'active',
    Resolved: 'resolved',
  });

  static HookStatusOptions = Object.freeze([
    Object.freeze({ value: GlossaryTab.HookStatus.Unused, label: 'Unused' }),
    Object.freeze({ value: GlossaryTab.HookStatus.Active, label: 'Active' }),
    Object.freeze({ value: GlossaryTab.HookStatus.Resolved, label: 'Resolved' }),
  ]);

  static Limits = Object.freeze({
    MaxDefinitionLength: 4000,
    MaxDeepNotesLength: 4000,
    MaxSecretNotesLength: 2000,
    MaxKnowledgeDomains: 20,
    MaxKnowledgeDomainLength: 60,
    MaxKnownBy: 50,
    MaxHookTextLength: 600,
    MaxHookConsequenceLength: 600,
  });

  static MultilineForbiddenPattern = /[\u0000-\u0009\u000b-\u001f\u007f-\u009f\u2028\u2029<>]/u;

  static #Empty = '';
  static #Space = ' ';
  static #CommaSeparator = ',';
  static #JoinSeparator = ', ';
  static #NewlinePattern = /\r\n?/g;
  static #NewlineChar = '\n';
  static #DecimalRadix = 10;
  static #MaxQueryLength = 100;
  static #MaxTermLength = 120;
  static #MaxAliases = 20;
  static #DefinitionRows = 3;
  static #SecretNotesRows = 2;
  static #GuidanceRows = 2;
  static #HookRows = 2;
  static #MinGenerateCount = 1;
  static #MaxGenerateCount = 15;
  static #DefaultGenerateCount = 5;
  static #DigitsPattern = /^\d+$/;
  static #EmptyPage = Object.freeze({
    items: Object.freeze([]),
    total: 0,
    nextCursor: null,
  });

  static #ControlCharPattern = /\p{Cc}/u;
  static #ForbiddenPattern = /[\p{Cc}\u2028\u2029<>]/u;

  static #CategoryAllOption = Object.freeze({ value: '', label: 'All categories' });
  static #CategoryLabelByValue = Object.freeze({
    faction: 'Faction',
    location: 'Location',
    lore: 'Lore',
    rule: 'Rule',
    item: 'Item',
    other: 'Other',
  });
  static #HookStatusLabelByValue = Object.freeze({
    unused: 'Unused',
    active: 'Active',
    resolved: 'Resolved',
  });

  static #Ids = Object.freeze({
    SearchInput: 'glossary-search-input',
    CategoryFilter: 'glossary-category-filter',
    AddToggle: 'glossary-add-toggle',
    GenerateToggle: 'glossary-generate-toggle',
    GenerateForm: 'glossary-generate-form',
    GenerateGuidance: 'glossary-generate-guidance',
    GenerateCount: 'glossary-generate-count',
    GenerateModel: 'glossary-generate-model',
    GenerateCancel: 'glossary-generate-cancel',
    GenerateSubmit: 'glossary-generate-submit',
    PreviewList: 'glossary-preview-list',
    PreviewCardPrefix: 'glossary-preview-card-',
    PreviewCategoryPrefix: 'glossary-preview-category-',
    PreviewSecretPrefix: 'glossary-preview-secret-',
    PreviewAddPrefix: 'glossary-preview-add-',
    PreviewDiscardPrefix: 'glossary-preview-discard-',
    PreviewClear: 'glossary-preview-clear',
    PreviewAddAll: 'glossary-preview-add-all',
    AddForm: 'glossary-add-form',
    AddTerm: 'glossary-add-term',
    AddCategory: 'glossary-add-category',
    AddAliases: 'glossary-add-aliases',
    AddDefinition: 'glossary-add-definition',
    AddDeepNotes: 'glossary-add-deep-notes',
    AddKnowledgeDomains: 'glossary-add-knowledge-domains',
    AddKnownByPrefix: 'glossary-add-known-by-',
    AddSecretNotes: 'glossary-add-secret-notes',
    AddAlways: 'glossary-add-always',
    AddHeading: 'glossary-add-heading',
    EditHeadingPrefix: 'glossary-edit-heading-',
    ResetVariantPrefix: 'glossary-reset-variant-',
    ResetDefaultPrefix: 'glossary-reset-default-',
    EditFormPrefix: 'glossary-edit-form-',
    EditTermPrefix: 'glossary-edit-term-',
    EditCategoryPrefix: 'glossary-edit-category-',
    EditAliasesPrefix: 'glossary-edit-aliases-',
    EditDefinitionPrefix: 'glossary-edit-definition-',
    EditDeepNotesPrefix: 'glossary-edit-deep-notes-',
    EditKnowledgeDomainsPrefix: 'glossary-edit-knowledge-domains-',
    EditKnownByPrefix: 'glossary-edit-known-by-',
    EditSecretNotesPrefix: 'glossary-edit-secret-notes-',
    EditAlwaysPrefix: 'glossary-edit-always-',
    CardPrefix: 'glossary-card-',
    EditButtonPrefix: 'glossary-edit-',
    DeleteButtonPrefix: 'glossary-delete-',
    LoadMore: 'glossary-load-more',
    HookPrefix: 'glossary-hook-',
    SaveTemplateToggle: 'glossary-save-template-toggle',
    SaveTemplateForm: 'glossary-save-template-form',
    SaveTemplateName: 'glossary-save-template-name',
    SaveTemplateDescription: 'glossary-save-template-description',
    SaveTemplateEncounters: 'glossary-save-template-encounters',
    SaveTemplateRules: 'glossary-save-template-rules',
    SaveTemplateCancel: 'glossary-save-template-cancel',
    SaveTemplateSubmit: 'glossary-save-template-submit',
    OpenLibraryBtn: 'glossary-open-library-btn',
  });

  static #HookSuffix = Object.freeze({
    AddToggle: 'add-toggle',
    AddForm: 'add-form',
    AddText: 'add-text',
    AddCancel: 'add-cancel',
    AddSave: 'add-save',
    List: 'list',
    CardPrefix: 'card-',
    EditFormPrefix: 'edit-form-',
    EditTextPrefix: 'edit-text-',
    EditStatusPrefix: 'edit-status-',
    EditConsequencePrefix: 'edit-consequence-',
    EditCancelPrefix: 'edit-cancel-',
    EditSavePrefix: 'edit-save-',
    EditButtonPrefix: 'edit-',
    ResetButtonPrefix: 'reset-',
    DeleteButtonPrefix: 'delete-',
  });

  static #Css = Object.freeze({
    Section: 'inspector-section',
    Header: 'section-header',
    HeaderActions: 'header-actions',
    Title: 'section-title',
    SplitRow: 'action-row-split',
    GridTwo: 'form-grid-two',
    FieldGroup: 'field-group',
    FieldLabel: 'field-label',
    FieldControl: 'field-control',
    InlineSelect: 'field-control scene-participant-select',
    RequiredMarker: 'required-marker',
    CheckboxRow: 'checkbox-row',
    CheckboxGrid: 'template-checkbox-grid',
    FormBox: 'lorebook-form',
    GeneratorPanel: 'generator-panel',
    PreviewList: 'generator-preview-list',
    PreviewCard: 'generator-preview-card',
    InlineEditor: 'inline-editor',
    List: 'card-list',
    Card: 'item-card',
    CardRow: 'item-card-row',
    CardTitle: 'item-title',
    Copy: 'item-copy',
    Meta: 'item-meta',
    Actions: 'action-row-end',
    Pager: 'pager-footer',
    AlertInfo: 'inline-alert',
    AlertSuccess: 'inline-alert is-success',
    AlertDanger: 'inline-alert is-danger',
    SaveTemplateForm: 'lorebook-form save-template-form',
    SaveTemplateSuccessRow: 'save-template-success-row',
    PillDefault: 'tag-pill',
    PillWarning: 'tag-pill is-warning',
    PillSuccess: 'tag-pill is-success',
    Button: 'btn',
    Primary: 'btn-primary',
    Secondary: 'btn-secondary',
    Ghost: 'btn-ghost',
    Danger: 'is-danger',
    Compact: 'btn-compact',
    Loading: 'is-loading',
  });

  static #Variant = Object.freeze({
    Primary: 'primary',
    Secondary: 'secondary',
    Ghost: 'ghost',
    Danger: 'danger',
  });

  static #Callback = Object.freeze({
    Load: 'onLoadGlossary',
    Create: 'onCreateGlossaryEntry',
    Update: 'onUpdateGlossaryEntry',
    RequestDelete: 'onRequestDeleteGlossaryEntry',
    Generate: 'onGenerateEntries',
    CreateHook: 'onCreateHook',
    UpdateHook: 'onUpdateHook',
    RequestDeleteHook: 'onRequestDeleteHook',
    SaveAsTemplate: 'onSaveAsWorldTemplate',
    OpenLibrary: 'onOpenLibrary',
    LoadWorldDefaults: 'onLoadWorldDefaults',
    RequestReset: 'onRequestResetWorldDefault',
  });

  static #Text = Object.freeze({
    Title: 'World Lore',
    AddEntry: 'Add Entry',
    GenerateEntries: 'Generate Entries',
    GuidanceLabel: 'Guidance (optional)',
    GuidancePlaceholder: 'Topics, factions, magic rules, or locations to cover',
    CountLabel: 'Count',
    ModelOverrideLabel: 'Model override (optional)',
    ModelOverridePlaceholder: 'Default: Director model',
    Generate: 'Generate',
    Generating: 'Generating...',
    PreviewHeading: 'Generated World Lore Preview',
    Add: 'Add',
    Adding: 'Adding...',
    Discard: 'Discard',
    AddAll: 'Add All',
    ClearPreview: 'Clear Preview',
    SearchPlaceholder: 'Search term, alias, content, deep, or secret notes...',
    CategoryFilterLabel: 'Filter world lore by category',
    Search: 'Search',
    Clear: 'Clear',
    Loading: 'Loading...',
    LoadingList: 'Loading world lore...',
    EmptyAll: 'No world lore entries yet.',
    HooksFlashbackPaused: 'Story hook edits are paused during a flashback and resume when it ends.',
    EmptyFiltered: 'No world lore entries match your filter.',
    TermLabel: 'Term',
    TermPlaceholder: 'Canon term (e.g. Second Age)',
    CategoryLabel: 'Category',
    AliasesLabel: 'Aliases (comma-separated)',
    AliasesPlaceholder: 'Optional comma-separated aliases',
    DefinitionLabel: 'Content',
    DefinitionPlaceholder: 'Common world knowledge (optional if Deep or Secret notes are filled)',
    DeepNotesLabel: 'Deep / Specialist notes (optional)',
    DeepNotesPlaceholder: 'Specialist lore unlocked by matching knowledge domains or specific cast knowers',
    DeepDisplayPrefix: 'Deep / Specialist: ',
    KnowledgeDomainsLabel: 'Knowledge domains (comma-separated)',
    KnowledgeDomainsPlaceholder: 'Optional domains (e.g. arcane, nobility, military)',
    KnowledgeDomainsDisplayPrefix: 'Knowledge domains: ',
    KnownByLabel: 'Specific cast knowers (optional)',
    KnownByDisplayPrefix: 'Known by: ',
    RemovedKnowerSuffix: ' (removed)',
    SecretNotesLabel: 'Secret Notes (optional — Director & Narrator only)',
    SecretNotesPlaceholder: 'Optional GM/Narrator-only hidden facts (never shown to characters)',
    SecretDisplayPrefix: 'Secret (Director & Narrator only): ',
    AlwaysLabel: 'Always include in prompts',
    AlwaysBadge: 'Always',
    OnMentionBadge: 'On mention',
    Cancel: 'Cancel',
    Save: 'Save',
    Saving: 'Saving...',
    Edit: 'Edit',
    Delete: 'Delete',
    LoadMore: 'Load more',
    AliasesPrefix: 'Aliases: ',
    HooksTitle: 'Story Hooks',
    AddHook: 'Add Hook',
    HookTextLabel: 'Hook text',
    HookTextPlaceholder: 'Story hook prompt or complication (max 600 chars)',
    HookStatusLabel: 'Status',
    HookConsequenceLabel: 'Consequence (optional)',
    HookConsequencePlaceholder: 'Optional resolution or off-screen consequence note',
    HookConsequencePrefix: 'Consequence: ',
    HookResetUnused: 'Reset to Unused',
    HooksLoading: 'Loading story hooks...',
    HooksEmpty: 'No story hooks yet.',
    RequiredStar: '*',
    SaveAsTemplate: 'Save as template',
    SaveTemplateNameLabel: 'Name',
    SaveTemplateNamePlaceholder: 'World template name',
    SaveTemplateDescriptionLabel: 'Description',
    SaveTemplateDescriptionPlaceholder: 'Optional summary of this world template',
    SaveTemplateEncountersLabel: 'Include encounter defaults',
    SaveTemplateRulesLabel: 'Include rule toggles',
    SaveTemplateSubmit: 'Save template',
    SaveTemplateSuccessPrefix: 'Saved "',
    SaveTemplateSuccessSuffix: '" to Library.',
    OpenLibrary: 'Open Library',
    HeadingLabel: 'Stands for world default heading',
    NoHeading: 'None',
    ResetToDefault: 'Reset to default',
    ResetVariantLabel: 'Default version',
  });

  static #Errors = Object.freeze({
    Options: 'GlossaryTab options must be a plain object.',
    DocumentRef: 'documentRef must be an object or null.',
    Callbacks: 'callbacks must be an object.',
    RequestRender: 'requestRender must be a function.',
    GenerateCountInvalid: `Count must be an integer between ${GlossaryTab.#MinGenerateCount} and ${GlossaryTab.#MaxGenerateCount}.`,
    QueryTooLong: `Search text must be ${GlossaryTab.#MaxQueryLength} characters or fewer.`,
    QueryControlChar: 'Search text must not contain control characters.',
    TermRequired: 'Term is required.',
    TermTooLong: `Term must be at most ${GlossaryTab.#MaxTermLength} characters.`,
    TermForbidden: 'Term must not contain <, >, or control characters.',
    AliasTooLong: `Each alias must be at most ${GlossaryTab.#MaxTermLength} characters.`,
    AliasForbidden: 'Aliases must not contain <, >, or control characters.',
    TooManyAliases: `Aliases must contain at most ${GlossaryTab.#MaxAliases} items.`,
    ContentRequired: 'At least one of Content, Deep / Specialist notes, or Secret notes is required.',
    DefinitionTooLong: `Content must be at most ${GlossaryTab.Limits.MaxDefinitionLength} characters.`,
    DefinitionForbidden: 'Content must not contain <, >, or unsupported control characters.',
    DeepNotesTooLong: `Deep / Specialist notes must be at most ${GlossaryTab.Limits.MaxDeepNotesLength} characters.`,
    DeepNotesForbidden: 'Deep / Specialist notes must not contain <, >, or unsupported control characters.',
    KnowledgeDomainsForbidden: 'Knowledge domains must be well-formed text without <, >, or control characters.',
    KnowledgeDomainTooLong: `Each knowledge domain must be at most ${GlossaryTab.Limits.MaxKnowledgeDomainLength} characters.`,
    TooManyKnowledgeDomains: `Knowledge domains must contain at most ${GlossaryTab.Limits.MaxKnowledgeDomains} items.`,
    KnownByInvalid: 'Specific cast knowers must be well-formed non-empty strings without <, >, or control characters.',
    TooManyKnownBy: `Specific cast knowers must contain at most ${GlossaryTab.Limits.MaxKnownBy} items.`,
    SecretNotesTooLong: `Secret notes must be at most ${GlossaryTab.Limits.MaxSecretNotesLength} characters.`,
    SecretNotesForbidden: 'Secret notes must not contain <, >, or unsupported control characters.',
    HookTextRequired: 'Hook text is required.',
    HookTextTooLong: `Hook text must be at most ${GlossaryTab.Limits.MaxHookTextLength} characters.`,
    HookTextForbidden: 'Hook text must not contain <, >, or unsupported control characters.',
    HookConsequenceTooLong: `Consequence must be at most ${GlossaryTab.Limits.MaxHookConsequenceLength} characters.`,
    HookConsequenceForbidden: 'Consequence must not contain <, >, or unsupported control characters.',
    InvalidViewMode: 'GlossaryTab viewMode must be all, lore, or hooks.',
    TemplateNameRequired: 'Template name is required.',
    TemplateNameTooLong: 'Template name must be at most 120 characters.',
    TemplateNameForbidden: 'Template name must not contain <, >, or control characters.',
    TemplateDescriptionTooLong: 'Template description must be at most 1000 characters.',
    TemplateDescriptionForbidden: 'Template description must not contain <, >, or unsupported control characters.',
  });

  static #SaveTemplateLimits = Object.freeze({
    MaxNameLength: 120,
    MaxDescriptionLength: 1000,
    DescriptionRows: 2,
    WorldTemplatesTab: 'world_templates',
    Zero: 0,
    FunctionType: 'function',
    StringType: 'string',
    ObjectType: 'object',
  });

  static #Attribute = Object.freeze({
    AriaRequired: 'aria-required',
    AriaInvalid: 'aria-invalid',
    AriaLabel: 'aria-label',
    AriaHidden: 'aria-hidden',
    For: 'for',
    True: 'true',
  });

  static #Tag = Object.freeze({
    Section: 'section',
    Div: 'div',
    HeadingThree: 'h3',
    Span: 'span',
    Paragraph: 'p',
    Form: 'form',
    Input: 'input',
    Textarea: 'textarea',
    Select: 'select',
    Option: 'option',
    Label: 'label',
    Button: 'button',
  });

  static #InputType = Object.freeze({
    Search: 'search',
    Number: 'number',
    Text: 'text',
    Checkbox: 'checkbox',
    Button: 'button',
    Submit: 'submit',
  });

  static #Event = Object.freeze({
    Input: 'input',
    Change: 'change',
    Submit: 'submit',
    Click: 'click',
  });

  static #Format = Object.freeze({
    /**
     * @param {string} titleText
     * @param {number} totalCount
     * @returns {string}
     */
    countedTitle: (titleText, totalCount) => `${titleText} (${totalCount})`,
    /**
     * @param {number} shownCount
     * @param {number} totalCount
     * @returns {string}
     */
    showing: (shownCount, totalCount) => `Showing ${shownCount} of ${totalCount}`,
  });

  #documentRef;
  #callbacks;
  #requestRender;
  #campaignId = null;
  #campaignTitle = GlossaryTab.#Empty;
  #inFlashback = false;
  #campaignVersion = 0;
  #query = GlossaryTab.#Empty;
  #queryDraft = GlossaryTab.#Empty;
  #categoryFilter = GlossaryTab.#Empty;
  #page = GlossaryTab.#EmptyPage;
  #loaded = false;
  #loading = false;
  #loadingMore = false;
  #error = GlossaryTab.#Empty;
  #addOpen = false;
  #addDraft = GlossaryTab.#emptyDraft();
  #addSaving = false;
  #addError = GlossaryTab.#Empty;
  #editingId = null;
  #editDraft = GlossaryTab.#emptyDraft();
  #editSaving = false;
  #editError = GlossaryTab.#Empty;
  #generateOpen = false;
  #generateDraft = GlossaryTab.#emptyGenerateDraft();
  #generating = false;
  #generateError = GlossaryTab.#Empty;
  #generatePreview = [];
  #previewBusyIndex = null;
  #previewAddingAll = false;
  #saveTemplateOpen = false;
  #saveTemplateDraft = GlossaryTab.#emptySaveTemplateDraft();
  #saveTemplateSaving = false;
  #saveTemplateError = GlossaryTab.#Empty;
  #saveTemplateInvalidName = false;
  #saveTemplateInvalidDescription = false;
  #savedTemplateNotice = null;
  #hooksState = GlossaryTab.createEmptyHooksState();
  #viewMode = GlossaryTab.ViewMode.All;
  #characters = [];
  #worldDefault = null;
  #worldDefaultExplicit = false;
  #worldDefaultSets = null;
  #worldDefaultSetsRequested = false;
  #worldDefaultSetsError = GlossaryTab.#Empty;

  /**
   * @param {unknown} rawValue
   * @returns {{domains: Array<string>, error: string | null}}
   */
  static parseKnowledgeDomains(rawValue) {
    if (rawValue === undefined || rawValue === null) {
      return { domains: [], error: null };
    }
    let rawParts = [];
    if (Array.isArray(rawValue)) {
      for (const item of rawValue) {
        if (typeof item !== GlossaryTab.#SaveTemplateLimits.StringType) {
          return { domains: [], error: GlossaryTab.#Errors.KnowledgeDomainsForbidden };
        }
        rawParts.push(item);
      }
    } else if (typeof rawValue === GlossaryTab.#SaveTemplateLimits.StringType) {
      if (!rawValue.isWellFormed() || GlossaryTab.#ForbiddenPattern.test(rawValue)) {
        return { domains: [], error: GlossaryTab.#Errors.KnowledgeDomainsForbidden };
      }
      rawParts = rawValue.split(GlossaryTab.#CommaSeparator);
    } else {
      return { domains: [], error: GlossaryTab.#Errors.KnowledgeDomainsForbidden };
    }
    const seenDomains = new Set();
    const domains = [];
    for (const part of rawParts) {
      if (!part.isWellFormed() || GlossaryTab.#ForbiddenPattern.test(part)) {
        return { domains: [], error: GlossaryTab.#Errors.KnowledgeDomainsForbidden };
      }
      const cleaned = part.trim().toLowerCase();
      if (cleaned.length === GlossaryTab.#SaveTemplateLimits.Zero) {
        continue;
      }
      if (Array.from(cleaned).length > GlossaryTab.Limits.MaxKnowledgeDomainLength) {
        return { domains: [], error: GlossaryTab.#Errors.KnowledgeDomainTooLong };
      }
      if (!seenDomains.has(cleaned)) {
        seenDomains.add(cleaned);
        domains.push(cleaned);
      }
    }
    if (domains.length > GlossaryTab.Limits.MaxKnowledgeDomains) {
      return { domains: [], error: GlossaryTab.#Errors.TooManyKnowledgeDomains };
    }
    return { domains, error: null };
  }

  /**
   * @param {unknown} rawValue
   * @returns {{knownBy: Array<string>, error: string | null}}
   */
  static validateKnownBy(rawValue) {
    if (rawValue === undefined || rawValue === null) {
      return { knownBy: [], error: null };
    }
    if (!Array.isArray(rawValue)) {
      return { knownBy: [], error: GlossaryTab.#Errors.KnownByInvalid };
    }
    const seenIds = new Set();
    const knownBy = [];
    for (const rawId of rawValue) {
      if (typeof rawId !== GlossaryTab.#SaveTemplateLimits.StringType) {
        return { knownBy: [], error: GlossaryTab.#Errors.KnownByInvalid };
      }
      if (!rawId.isWellFormed() || GlossaryTab.#ForbiddenPattern.test(rawId)) {
        return { knownBy: [], error: GlossaryTab.#Errors.KnownByInvalid };
      }
      const trimmedId = rawId.trim();
      if (trimmedId.length === GlossaryTab.#SaveTemplateLimits.Zero) {
        return { knownBy: [], error: GlossaryTab.#Errors.KnownByInvalid };
      }
      if (!seenIds.has(trimmedId)) {
        seenIds.add(trimmedId);
        knownBy.push(trimmedId);
      }
    }
    if (knownBy.length > GlossaryTab.Limits.MaxKnownBy) {
      return { knownBy: [], error: GlossaryTab.#Errors.TooManyKnownBy };
    }
    return { knownBy, error: null };
  }

  /**
   * @param {unknown} value
   * @returns {string}
   */
  static normalizeCategory(value) {
    return typeof value === 'string' && Object.hasOwn(GlossaryTab.#CategoryLabelByValue, value)
      ? value
      : GlossaryTab.DefaultLoreCategory;
  }

  /**
   * @param {unknown} value
   * @returns {string}
   */
  static categoryLabel(value) {
    return GlossaryTab.#CategoryLabelByValue[GlossaryTab.normalizeCategory(value)];
  }

  /**
   * @param {unknown} rawValue
   * @param {{required: boolean, maxLength: number, requiredError: string, tooLongError: string, forbiddenError: string}} rules
   * @returns {{value: string | null, error: string | null}}
   */
  static validateMultilineText(rawValue, { required, maxLength, requiredError, tooLongError, forbiddenError }) {
    const normalized = typeof rawValue === 'string'
      ? rawValue.replace(GlossaryTab.#NewlinePattern, GlossaryTab.#NewlineChar)
      : GlossaryTab.#Empty;
    if (
      (typeof normalized.isWellFormed === 'function' && !normalized.isWellFormed()) ||
      GlossaryTab.MultilineForbiddenPattern.test(normalized)
    ) {
      return { value: null, error: forbiddenError };
    }
    const trimmed = normalized.trim();
    if (required && trimmed.length === 0) {
      return { value: null, error: requiredError };
    }
    if (Array.from(trimmed).length > maxLength) {
      return { value: null, error: tooLongError };
    }
    return { value: trimmed, error: null };
  }

  /**
   * @param {unknown} rawText
   * @returns {{value: string | null, error: string | null}}
   */
  static validateHookText(rawText) {
    return GlossaryTab.validateMultilineText(rawText, {
      required: true,
      maxLength: GlossaryTab.Limits.MaxHookTextLength,
      requiredError: GlossaryTab.#Errors.HookTextRequired,
      tooLongError: GlossaryTab.#Errors.HookTextTooLong,
      forbiddenError: GlossaryTab.#Errors.HookTextForbidden,
    });
  }

  /**
   * @param {unknown} rawConsequence
   * @returns {{value: string | null, error: string | null}}
   */
  static validateHookConsequence(rawConsequence) {
    return GlossaryTab.validateMultilineText(rawConsequence, {
      required: false,
      maxLength: GlossaryTab.Limits.MaxHookConsequenceLength,
      requiredError: GlossaryTab.#Empty,
      tooLongError: GlossaryTab.#Errors.HookConsequenceTooLong,
      forbiddenError: GlossaryTab.#Errors.HookConsequenceForbidden,
    });
  }

  /**
   * @param {{loading?: boolean}} [options]
   * @returns {object}
   */
  static createEmptyHooksState({ loading = false } = {}) {
    return {
      items: [],
      loaded: false,
      loading,
      error: GlossaryTab.#Empty,
      addOpen: false,
      addText: GlossaryTab.#Empty,
      addSaving: false,
      addError: GlossaryTab.#Empty,
      editingId: null,
      editDraft: {
        text: GlossaryTab.#Empty,
        status: GlossaryTab.HookStatus.Unused,
        consequence: GlossaryTab.#Empty,
      },
      editSaving: false,
      editError: GlossaryTab.#Empty,
      busyHookId: null,
    };
  }

  /**
   * @returns {{guidance: string, count: string, modelOverride: string}}
   */
  static #emptyGenerateDraft() {
    return {
      guidance: GlossaryTab.#Empty,
      count: String(GlossaryTab.#DefaultGenerateCount),
      modelOverride: GlossaryTab.#Empty,
    };
  }

  /**
   * @param {string} [defaultName]
   * @returns {{name: string, description: string, includeEncounters: boolean, includeRules: boolean}}
   */
  static #emptySaveTemplateDraft(defaultName = GlossaryTab.#Empty) {
    return {
      name: defaultName,
      description: GlossaryTab.#Empty,
      includeEncounters: false,
      includeRules: false,
    };
  }

  /**
   * @returns {{term: string, category: string, aliasesText: string, definition: string, deepNotes: string, knowledgeDomainsText: string, knownBy: Array<string>, secretNotes: string, alwaysActive: boolean, worldDefaultHeading: string, resetVariantKey: string}}
   */
  static #emptyDraft() {
    return {
      term: GlossaryTab.#Empty,
      category: GlossaryTab.DefaultLoreCategory,
      aliasesText: GlossaryTab.#Empty,
      definition: GlossaryTab.#Empty,
      deepNotes: GlossaryTab.#Empty,
      knowledgeDomainsText: GlossaryTab.#Empty,
      knownBy: [],
      secretNotes: GlossaryTab.#Empty,
      alwaysActive: false,
      worldDefaultHeading: GlossaryTab.#Empty,
      resetVariantKey: GlossaryTab.#Empty,
    };
  }

  /**
   * @param {Document} documentRef
   * @param {{id?: string, className?: string, options: ReadonlyArray<{value: string, label: string}>, value: string, disabled?: boolean, ariaLabel?: string, onChange: (nextValue: string) => void | Promise<void>}} config
   * @returns {HTMLSelectElement}
   */
  static #buildSelect(
    documentRef,
    {
      id = GlossaryTab.#Empty,
      className = GlossaryTab.#Css.FieldControl,
      options,
      value,
      disabled = false,
      ariaLabel = GlossaryTab.#Empty,
      onChange,
    },
  ) {
    const select = documentRef.createElement(GlossaryTab.#Tag.Select);
    if (id.length > 0) {
      select.id = id;
    }
    select.className = className;
    select.disabled = disabled;
    if (ariaLabel.length > 0) {
      select.setAttribute(GlossaryTab.#Attribute.AriaLabel, ariaLabel);
    }
    for (const optionDef of options) {
      const optionEl = documentRef.createElement(GlossaryTab.#Tag.Option);
      optionEl.value = optionDef.value;
      optionEl.textContent = optionDef.label;
      select.append(optionEl);
    }
    select.value = value;
    select.addEventListener(GlossaryTab.#Event.Change, () => {
      void onChange(select.value);
    });
    return select;
  }

  /**
   * @param {Document} documentRef
   * @param {string} labelText
   * @param {HTMLElement} controlElement
   * @param {{required?: boolean}} [options]
   * @returns {HTMLElement}
   */
  static #buildFieldElement(documentRef, labelText, controlElement, { required = false } = {}) {
    const group = documentRef.createElement(GlossaryTab.#Tag.Div);
    group.className = GlossaryTab.#Css.FieldGroup;
    const label = documentRef.createElement(GlossaryTab.#Tag.Label);
    label.className = GlossaryTab.#Css.FieldLabel;
    if (typeof controlElement.id === 'string' && controlElement.id.length > 0) {
      label.setAttribute(GlossaryTab.#Attribute.For, controlElement.id);
    }
    label.textContent = labelText;
    if (required) {
      const marker = documentRef.createElement(GlossaryTab.#Tag.Span);
      marker.className = GlossaryTab.#Css.RequiredMarker;
      marker.setAttribute(GlossaryTab.#Attribute.AriaHidden, GlossaryTab.#Attribute.True);
      marker.textContent = GlossaryTab.#Text.RequiredStar;
      label.append(marker);
    }
    group.append(label, controlElement);
    return group;
  }

  /**
   * @param {Document} documentRef
   * @param {string} text
   * @param {string} className
   * @param {boolean} isAlertRole
   * @param {(() => void) | null} [onDismiss]
   * @returns {HTMLElement}
   */
  static #buildAlertElement(documentRef, text, className, isAlertRole, onDismiss = null) {
    return AlertBanner.build({
      documentRef,
      message: text,
      className,
      isAlertRole,
      onDismiss,
    });
  }

  /**
   * @param {Document} documentRef
   * @param {string} label
   * @param {{id?: string, variant?: string, compact?: boolean, type?: 'button' | 'submit', busy?: boolean, busyLabel?: string, disabled?: boolean, onClick?: (() => void | Promise<void>) | null}} [options]
   * @returns {HTMLButtonElement}
   */
  static #buildButtonElement(
    documentRef,
    label,
    {
      id = GlossaryTab.#Empty,
      variant = GlossaryTab.#Variant.Secondary,
      compact = false,
      type = GlossaryTab.#InputType.Button,
      busy = false,
      busyLabel = GlossaryTab.#Text.Loading,
      disabled = false,
      onClick = null,
    } = {},
  ) {
    const button = documentRef.createElement(GlossaryTab.#Tag.Button);
    if (id.length > 0) {
      button.id = id;
    }
    button.type = type;
    const classes = [GlossaryTab.#Css.Button];
    if (variant === GlossaryTab.#Variant.Danger) {
      classes.push(GlossaryTab.#Css.Danger);
    } else if (variant === GlossaryTab.#Variant.Primary) {
      classes.push(GlossaryTab.#Css.Primary);
    } else if (variant === GlossaryTab.#Variant.Ghost) {
      classes.push(GlossaryTab.#Css.Ghost);
    } else {
      classes.push(GlossaryTab.#Css.Secondary);
    }
    if (compact) {
      classes.push(GlossaryTab.#Css.Compact);
    }
    if (busy) {
      classes.push(GlossaryTab.#Css.Loading);
    }
    button.className = classes.join(GlossaryTab.#Space);
    button.disabled = busy || disabled;
    button.textContent = busy ? busyLabel : label;
    if (typeof onClick === 'function') {
      button.addEventListener(GlossaryTab.#Event.Click, onClick);
    }
    return button;
  }

  /**
   * @param {{documentRef: Document, idPrefix: string, sectionClass?: string, state: object, isStale: () => boolean, requestRender: (focusId?: string) => void, onCreate?: ((payload: {text: string}) => Promise<object | Array<object> | null | void>) | null, onUpdate?: ((hookId: string, patch: Record<string, unknown>) => Promise<object | Array<object> | null | void>) | null, onDelete?: ((hook: object) => Promise<void>) | null, onRequestDelete?: ((hook: object) => void) | null, readOnly?: boolean, readOnlyNote?: string}} options
   * @returns {HTMLElement}
   */
  static buildStoryHooksSection({
    documentRef,
    idPrefix,
    sectionClass = GlossaryTab.#Css.Section,
    state,
    isStale,
    requestRender,
    onCreate = null,
    onUpdate = null,
    onDelete = null,
    onRequestDelete = null,
    readOnly = false,
    readOnlyNote = GlossaryTab.#Empty,
  }) {
    const hooksList = Array.isArray(state.items) ? state.items : [];
    const canCreate = typeof onCreate === 'function';
    const canUpdate = typeof onUpdate === 'function';
    const canDelete = typeof onDelete === 'function' || typeof onRequestDelete === 'function';
    const anyMutationBusy = state.addSaving || state.editSaving || state.busyHookId !== null || readOnly;
    const container = documentRef.createElement(GlossaryTab.#Tag.Div);
    container.className = sectionClass;

    const header = documentRef.createElement(GlossaryTab.#Tag.Div);
    header.className = GlossaryTab.#Css.Header;
    const title = documentRef.createElement(GlossaryTab.#Tag.HeadingThree);
    title.className = GlossaryTab.#Css.Title;
    title.textContent = GlossaryTab.#Format.countedTitle(GlossaryTab.#Text.HooksTitle, hooksList.length);
    header.append(title);

    if (canCreate && !state.addOpen) {
      header.append(
        GlossaryTab.#buildButtonElement(documentRef, GlossaryTab.#Text.AddHook, {
          id: `${idPrefix}${GlossaryTab.#HookSuffix.AddToggle}`,
          variant: GlossaryTab.#Variant.Primary,
          compact: true,
          disabled: anyMutationBusy,
          onClick: () => {
            if (readOnly) {
              return;
            }
            state.addOpen = true;
            state.addText = GlossaryTab.#Empty;
            state.addError = GlossaryTab.#Empty;
            state.editingId = null;
            requestRender(`${idPrefix}${GlossaryTab.#HookSuffix.AddText}`);
          },
        }),
      );
    }
    container.append(header);

    if (readOnly && typeof readOnlyNote === GlossaryTab.#SaveTemplateLimits.StringType && readOnlyNote.length > GlossaryTab.#SaveTemplateLimits.Zero) {
      const pausedMeta = documentRef.createElement(GlossaryTab.#Tag.Div);
      pausedMeta.className = GlossaryTab.#Css.Meta;
      pausedMeta.textContent = readOnlyNote;
      container.append(pausedMeta);
    }

    if (state.addOpen) {
      const addBox = documentRef.createElement(GlossaryTab.#Tag.Div);
      addBox.id = `${idPrefix}${GlossaryTab.#HookSuffix.AddForm}`;
      addBox.className = GlossaryTab.#Css.FormBox;

      const addArea = documentRef.createElement(GlossaryTab.#Tag.Textarea);
      addArea.id = `${idPrefix}${GlossaryTab.#HookSuffix.AddText}`;
      addArea.className = GlossaryTab.#Css.FieldControl;
      addArea.rows = GlossaryTab.#HookRows;
      addArea.maxLength = GlossaryTab.Limits.MaxHookTextLength;
      addArea.required = true;
      addArea.setAttribute(GlossaryTab.#Attribute.AriaRequired, GlossaryTab.#Attribute.True);
      addArea.placeholder = GlossaryTab.#Text.HookTextPlaceholder;
      addArea.value = state.addText;
      addArea.disabled = state.addSaving;
      addArea.addEventListener(GlossaryTab.#Event.Input, () => {
        state.addText = addArea.value;
      });
      addBox.append(
        GlossaryTab.#buildFieldElement(documentRef, GlossaryTab.#Text.HookTextLabel, addArea, { required: true }),
      );

      if (state.addError.length > 0) {
        addBox.append(
          GlossaryTab.#buildAlertElement(documentRef, state.addError, GlossaryTab.#Css.AlertDanger, true, () => {
            state.addError = GlossaryTab.#Empty;
            requestRender();
          }),
        );
      }

      const addActions = documentRef.createElement(GlossaryTab.#Tag.Div);
      addActions.className = GlossaryTab.#Css.Actions;
      addActions.append(
        GlossaryTab.#buildButtonElement(documentRef, GlossaryTab.#Text.Cancel, {
          id: `${idPrefix}${GlossaryTab.#HookSuffix.AddCancel}`,
          variant: GlossaryTab.#Variant.Secondary,
          compact: true,
          disabled: state.addSaving,
          onClick: () => {
            state.addOpen = false;
            state.addText = GlossaryTab.#Empty;
            state.addError = GlossaryTab.#Empty;
            requestRender(`${idPrefix}${GlossaryTab.#HookSuffix.AddToggle}`);
          },
        }),
        GlossaryTab.#buildButtonElement(documentRef, GlossaryTab.#Text.Save, {
          id: `${idPrefix}${GlossaryTab.#HookSuffix.AddSave}`,
          variant: GlossaryTab.#Variant.Primary,
          compact: true,
          busy: state.addSaving,
          busyLabel: GlossaryTab.#Text.Saving,
          onClick: async () => {
            if (state.addSaving || !canCreate) {
              return;
            }
            const validated = GlossaryTab.validateHookText(state.addText);
            if (validated.error !== null) {
              state.addError = validated.error;
              requestRender(`${idPrefix}${GlossaryTab.#HookSuffix.AddText}`);
              return;
            }
            state.addSaving = true;
            state.addError = GlossaryTab.#Empty;
            state.error = GlossaryTab.#Empty;
            requestRender(`${idPrefix}${GlossaryTab.#HookSuffix.AddSave}`);
            let returnFocusId = GlossaryTab.#Empty;
            try {
              const result = await onCreate({ text: validated.value });
              if (isStale()) {
                return;
              }
              if (Array.isArray(result)) {
                state.items = [...result];
              } else if (
                result !== null &&
                typeof result === 'object' &&
                typeof result.id === 'string' &&
                !state.items.some((item) => item.id === result.id)
              ) {
                state.items = [...state.items, result];
              }
              state.loaded = true;
              state.addOpen = false;
              state.addText = GlossaryTab.#Empty;
              returnFocusId = `${idPrefix}${GlossaryTab.#HookSuffix.AddToggle}`;
            } catch (saveError) {
              if (isStale()) {
                return;
              }
              state.addError = ErrorText.of(saveError);
              returnFocusId = `${idPrefix}${GlossaryTab.#HookSuffix.AddText}`;
            } finally {
              if (!isStale()) {
                state.addSaving = false;
                requestRender(returnFocusId);
              }
            }
          },
        }),
      );
      addBox.append(addActions);
      container.append(addBox);
    }

    if (state.error.length > 0) {
      container.append(
        GlossaryTab.#buildAlertElement(documentRef, state.error, GlossaryTab.#Css.AlertDanger, true, () => {
          state.error = GlossaryTab.#Empty;
          requestRender();
        }),
      );
    }

    if (!state.loaded && state.loading) {
      const loadingMeta = documentRef.createElement(GlossaryTab.#Tag.Div);
      loadingMeta.className = GlossaryTab.#Css.Meta;
      loadingMeta.textContent = GlossaryTab.#Text.HooksLoading;
      container.append(loadingMeta);
      return container;
    }

    if (hooksList.length === 0) {
      container.append(
        GlossaryTab.#buildAlertElement(documentRef, GlossaryTab.#Text.HooksEmpty, GlossaryTab.#Css.AlertInfo, false),
      );
      return container;
    }

    const listEl = documentRef.createElement(GlossaryTab.#Tag.Div);
    listEl.id = `${idPrefix}${GlossaryTab.#HookSuffix.List}`;
    listEl.className = GlossaryTab.#Css.List;

    for (const hook of hooksList) {
      const card = documentRef.createElement(GlossaryTab.#Tag.Div);
      card.id = `${idPrefix}${GlossaryTab.#HookSuffix.CardPrefix}${hook.id}`;
      card.className = GlossaryTab.#Css.Card;

      if (state.editingId === hook.id) {
        const editBox = documentRef.createElement(GlossaryTab.#Tag.Div);
        editBox.id = `${idPrefix}${GlossaryTab.#HookSuffix.EditFormPrefix}${hook.id}`;
        editBox.className = GlossaryTab.#Css.InlineEditor;

        const textArea = documentRef.createElement(GlossaryTab.#Tag.Textarea);
        textArea.id = `${idPrefix}${GlossaryTab.#HookSuffix.EditTextPrefix}${hook.id}`;
        textArea.className = GlossaryTab.#Css.FieldControl;
        textArea.rows = GlossaryTab.#HookRows;
        textArea.maxLength = GlossaryTab.Limits.MaxHookTextLength;
        textArea.required = true;
        textArea.setAttribute(GlossaryTab.#Attribute.AriaRequired, GlossaryTab.#Attribute.True);
        textArea.placeholder = GlossaryTab.#Text.HookTextPlaceholder;
        textArea.value = state.editDraft.text;
        textArea.disabled = state.editSaving;
        textArea.addEventListener(GlossaryTab.#Event.Input, () => {
          state.editDraft.text = textArea.value;
        });
        editBox.append(
          GlossaryTab.#buildFieldElement(documentRef, GlossaryTab.#Text.HookTextLabel, textArea, { required: true }),
        );

        const statusSelect = GlossaryTab.#buildSelect(documentRef, {
          id: `${idPrefix}${GlossaryTab.#HookSuffix.EditStatusPrefix}${hook.id}`,
          options: GlossaryTab.HookStatusOptions,
          value: Object.hasOwn(GlossaryTab.#HookStatusLabelByValue, state.editDraft.status)
            ? state.editDraft.status
            : GlossaryTab.HookStatus.Unused,
          disabled: state.editSaving,
          onChange: (nextStatus) => {
            state.editDraft.status = nextStatus;
          },
        });
        editBox.append(
          GlossaryTab.#buildFieldElement(documentRef, GlossaryTab.#Text.HookStatusLabel, statusSelect),
        );

        const consequenceArea = documentRef.createElement(GlossaryTab.#Tag.Textarea);
        consequenceArea.id = `${idPrefix}${GlossaryTab.#HookSuffix.EditConsequencePrefix}${hook.id}`;
        consequenceArea.className = GlossaryTab.#Css.FieldControl;
        consequenceArea.rows = GlossaryTab.#HookRows;
        consequenceArea.maxLength = GlossaryTab.Limits.MaxHookConsequenceLength;
        consequenceArea.placeholder = GlossaryTab.#Text.HookConsequencePlaceholder;
        consequenceArea.value = state.editDraft.consequence;
        consequenceArea.disabled = state.editSaving;
        consequenceArea.addEventListener(GlossaryTab.#Event.Input, () => {
          state.editDraft.consequence = consequenceArea.value;
        });
        editBox.append(
          GlossaryTab.#buildFieldElement(documentRef, GlossaryTab.#Text.HookConsequenceLabel, consequenceArea),
        );

        if (state.editError.length > 0) {
          editBox.append(
            GlossaryTab.#buildAlertElement(documentRef, state.editError, GlossaryTab.#Css.AlertDanger, true, () => {
              state.editError = GlossaryTab.#Empty;
              requestRender();
            }),
          );
        }

        const editActions = documentRef.createElement(GlossaryTab.#Tag.Div);
        editActions.className = GlossaryTab.#Css.Actions;
        editActions.append(
          GlossaryTab.#buildButtonElement(documentRef, GlossaryTab.#Text.Cancel, {
            id: `${idPrefix}${GlossaryTab.#HookSuffix.EditCancelPrefix}${hook.id}`,
            variant: GlossaryTab.#Variant.Secondary,
            compact: true,
            disabled: state.editSaving,
            onClick: () => {
              const previousId = state.editingId;
              state.editingId = null;
              state.editDraft = {
                text: GlossaryTab.#Empty,
                status: GlossaryTab.HookStatus.Unused,
                consequence: GlossaryTab.#Empty,
              };
              state.editError = GlossaryTab.#Empty;
              requestRender(
                previousId === null
                  ? GlossaryTab.#Empty
                  : `${idPrefix}${GlossaryTab.#HookSuffix.EditButtonPrefix}${previousId}`,
              );
            },
          }),
          GlossaryTab.#buildButtonElement(documentRef, GlossaryTab.#Text.Save, {
            id: `${idPrefix}${GlossaryTab.#HookSuffix.EditSavePrefix}${hook.id}`,
            variant: GlossaryTab.#Variant.Primary,
            compact: true,
            busy: state.editSaving,
            busyLabel: GlossaryTab.#Text.Saving,
            onClick: async () => {
              if (state.editSaving || !canUpdate) {
                return;
              }
              const textCheck = GlossaryTab.validateHookText(state.editDraft.text);
              if (textCheck.error !== null) {
                state.editError = textCheck.error;
                requestRender(`${idPrefix}${GlossaryTab.#HookSuffix.EditTextPrefix}${hook.id}`);
                return;
              }
              const consequenceCheck = GlossaryTab.validateHookConsequence(state.editDraft.consequence);
              if (consequenceCheck.error !== null) {
                state.editError = consequenceCheck.error;
                requestRender(`${idPrefix}${GlossaryTab.#HookSuffix.EditConsequencePrefix}${hook.id}`);
                return;
              }
              state.editSaving = true;
              state.editError = GlossaryTab.#Empty;
              state.error = GlossaryTab.#Empty;
              requestRender(`${idPrefix}${GlossaryTab.#HookSuffix.EditSavePrefix}${hook.id}`);
              let returnFocusId = GlossaryTab.#Empty;
              try {
                const result = await onUpdate(hook.id, {
                  text: textCheck.value,
                  status: state.editDraft.status,
                  consequence: consequenceCheck.value,
                });
                if (isStale()) {
                  return;
                }
                if (Array.isArray(result)) {
                  state.items = [...result];
                } else if (result !== null && typeof result === 'object' && typeof result.id === 'string') {
                  state.items = state.items.map((item) => (item.id === result.id ? result : item));
                }
                state.editingId = null;
                state.editDraft = {
                  text: GlossaryTab.#Empty,
                  status: GlossaryTab.HookStatus.Unused,
                  consequence: GlossaryTab.#Empty,
                };
                returnFocusId = `${idPrefix}${GlossaryTab.#HookSuffix.EditButtonPrefix}${hook.id}`;
              } catch (saveError) {
                if (isStale()) {
                  return;
                }
                state.editError = ErrorText.of(saveError);
                returnFocusId = `${idPrefix}${GlossaryTab.#HookSuffix.EditTextPrefix}${hook.id}`;
              } finally {
                if (!isStale()) {
                  state.editSaving = false;
                  requestRender(returnFocusId);
                }
              }
            },
          }),
        );
        editBox.append(editActions);
        card.append(editBox);
      } else {
        const headRow = documentRef.createElement(GlossaryTab.#Tag.Div);
        headRow.className = GlossaryTab.#Css.CardRow;

        const codeBadge = documentRef.createElement(GlossaryTab.#Tag.Span);
        codeBadge.className = GlossaryTab.#Css.PillDefault;
        codeBadge.textContent = typeof hook.code === 'string' ? hook.code : GlossaryTab.#Empty;

        const statusKey = Object.hasOwn(GlossaryTab.#HookStatusLabelByValue, hook.status)
          ? hook.status
          : GlossaryTab.HookStatus.Unused;
        const statusBadge = documentRef.createElement(GlossaryTab.#Tag.Span);
        if (statusKey === GlossaryTab.HookStatus.Active) {
          statusBadge.className = GlossaryTab.#Css.PillWarning;
        } else if (statusKey === GlossaryTab.HookStatus.Resolved) {
          statusBadge.className = GlossaryTab.#Css.PillSuccess;
        } else {
          statusBadge.className = GlossaryTab.#Css.PillDefault;
        }
        statusBadge.textContent = GlossaryTab.#HookStatusLabelByValue[statusKey];
        headRow.append(codeBadge, statusBadge);
        card.append(headRow);

        const copyEl = documentRef.createElement(GlossaryTab.#Tag.Paragraph);
        copyEl.className = GlossaryTab.#Css.Copy;
        copyEl.textContent = typeof hook.text === 'string' ? hook.text : GlossaryTab.#Empty;
        card.append(copyEl);

        const consequenceText = typeof hook.consequence === 'string'
          ? hook.consequence.trim()
          : GlossaryTab.#Empty;
        if (consequenceText.length > 0) {
          const consequenceEl = documentRef.createElement(GlossaryTab.#Tag.Paragraph);
          consequenceEl.className = GlossaryTab.#Css.Copy;
          consequenceEl.textContent = `${GlossaryTab.#Text.HookConsequencePrefix}${consequenceText}`;
          card.append(consequenceEl);
        }

        const actions = documentRef.createElement(GlossaryTab.#Tag.Div);
        actions.className = GlossaryTab.#Css.Actions;
        const rowBusy = state.busyHookId === hook.id;
        if (canUpdate) {
          actions.append(
            GlossaryTab.#buildButtonElement(documentRef, GlossaryTab.#Text.Edit, {
              id: `${idPrefix}${GlossaryTab.#HookSuffix.EditButtonPrefix}${hook.id}`,
              variant: GlossaryTab.#Variant.Secondary,
              compact: true,
              disabled: anyMutationBusy,
              onClick: () => {
                state.editingId = hook.id;
                state.editDraft = {
                  text: typeof hook.text === 'string' ? hook.text : GlossaryTab.#Empty,
                  status: statusKey,
                  consequence: typeof hook.consequence === 'string' ? hook.consequence : GlossaryTab.#Empty,
                };
                state.editError = GlossaryTab.#Empty;
                state.addOpen = false;
                requestRender(`${idPrefix}${GlossaryTab.#HookSuffix.EditTextPrefix}${hook.id}`);
              },
            }),
          );
          if (statusKey === GlossaryTab.HookStatus.Active || statusKey === GlossaryTab.HookStatus.Resolved) {
            actions.append(
              GlossaryTab.#buildButtonElement(documentRef, GlossaryTab.#Text.HookResetUnused, {
                id: `${idPrefix}${GlossaryTab.#HookSuffix.ResetButtonPrefix}${hook.id}`,
                variant: GlossaryTab.#Variant.Secondary,
                compact: true,
                busy: rowBusy,
                busyLabel: GlossaryTab.#Text.Saving,
                disabled: anyMutationBusy && !rowBusy,
                onClick: async () => {
                  if (state.busyHookId !== null) {
                    return;
                  }
                  state.busyHookId = hook.id;
                  state.error = GlossaryTab.#Empty;
                  requestRender(`${idPrefix}${GlossaryTab.#HookSuffix.ResetButtonPrefix}${hook.id}`);
                  try {
                    const result = await onUpdate(hook.id, { status: GlossaryTab.HookStatus.Unused });
                    if (isStale()) {
                      return;
                    }
                    if (Array.isArray(result)) {
                      state.items = [...result];
                    } else if (result !== null && typeof result === 'object' && typeof result.id === 'string') {
                      state.items = state.items.map((item) => (item.id === result.id ? result : item));
                    }
                  } catch (resetError) {
                    if (isStale()) {
                      return;
                    }
                    state.error = ErrorText.of(resetError);
                  } finally {
                    if (!isStale()) {
                      state.busyHookId = null;
                      requestRender();
                    }
                  }
                },
              }),
            );
          }
        }
        if (canDelete) {
          actions.append(
            GlossaryTab.#buildButtonElement(documentRef, GlossaryTab.#Text.Delete, {
              id: `${idPrefix}${GlossaryTab.#HookSuffix.DeleteButtonPrefix}${hook.id}`,
              variant: GlossaryTab.#Variant.Danger,
              compact: true,
              disabled: anyMutationBusy,
              onClick: async () => {
                if (typeof onRequestDelete === 'function') {
                  onRequestDelete(hook);
                  return;
                }
                if (state.busyHookId !== null) {
                  return;
                }
                state.busyHookId = hook.id;
                state.error = GlossaryTab.#Empty;
                requestRender();
                try {
                  await onDelete(hook);
                  if (isStale()) {
                    return;
                  }
                  state.items = state.items.filter((item) => item.id !== hook.id);
                } catch (deleteError) {
                  if (isStale()) {
                    return;
                  }
                  state.error = ErrorText.of(deleteError);
                } finally {
                  if (!isStale()) {
                    state.busyHookId = null;
                    requestRender();
                  }
                }
              },
            }),
          );
        }
        if (actions.children.length > 0) {
          card.append(actions);
        }
      }

      listEl.append(card);
    }

    container.append(listEl);
    return container;
  }

  /**
   * @param {{documentRef: Document | null, callbacks: Record<string, Function>, requestRender: (focusId?: string) => void}} options
   * @throws {TypeError}
   */
  constructor(options = {}) {
    if (options === null || typeof options !== 'object' || Array.isArray(options)) {
      throw new TypeError(GlossaryTab.#Errors.Options);
    }
    const { documentRef, callbacks, requestRender } = options;
    if (documentRef !== null && typeof documentRef !== 'object') {
      throw new TypeError(GlossaryTab.#Errors.DocumentRef);
    }
    if (callbacks === null || typeof callbacks !== 'object') {
      throw new TypeError(GlossaryTab.#Errors.Callbacks);
    }
    if (typeof requestRender !== 'function') {
      throw new TypeError(GlossaryTab.#Errors.RequestRender);
    }
    this.#documentRef = documentRef;
    this.#callbacks = callbacks;
    this.#requestRender = requestRender;
  }

  /**
   * @param {string | null} campaignId
   * @param {{campaignTitle?: string, inFlashback?: boolean, worldDefault?: string | null, worldDefaultExplicit?: boolean}} [options]
   * @returns {void}
   */
  setCampaign(
    campaignId,
    { campaignTitle = GlossaryTab.#Empty, inFlashback = false, worldDefault = null, worldDefaultExplicit = false } = {},
  ) {
    const nextTitle = typeof campaignTitle === GlossaryTab.#SaveTemplateLimits.StringType
      ? campaignTitle.trim()
      : GlossaryTab.#Empty;
    const nextWorldDefaultExplicit = worldDefaultExplicit === true;
    const worldDefaultChanged =
      this.#worldDefault !== worldDefault ||
      this.#worldDefaultExplicit !== nextWorldDefaultExplicit;
    this.#inFlashback = inFlashback === true;
    this.#worldDefault = worldDefault;
    this.#worldDefaultExplicit = nextWorldDefaultExplicit;
    if (this.#inFlashback) {
      this.#hooksState.addOpen = false;
      this.#hooksState.editingId = null;
    }
    if (campaignId === this.#campaignId) {
      this.#campaignTitle = nextTitle;
      if (worldDefaultChanged) {
        this.#requestRender();
      }
      return;
    }
    this.#campaignVersion += 1;
    this.#campaignId = campaignId;
    this.#campaignTitle = nextTitle;
    this.#query = GlossaryTab.#Empty;
    this.#queryDraft = GlossaryTab.#Empty;
    this.#categoryFilter = GlossaryTab.#Empty;
    this.#page = GlossaryTab.#EmptyPage;
    this.#loaded = false;
    this.#loading = false;
    this.#loadingMore = false;
    this.#error = GlossaryTab.#Empty;
    this.#addOpen = false;
    this.#addDraft = GlossaryTab.#emptyDraft();
    this.#addSaving = false;
    this.#addError = GlossaryTab.#Empty;
    this.#editingId = null;
    this.#editDraft = GlossaryTab.#emptyDraft();
    this.#editSaving = false;
    this.#editError = GlossaryTab.#Empty;
    this.#generateOpen = false;
    this.#generateDraft = GlossaryTab.#emptyGenerateDraft();
    this.#generating = false;
    this.#generateError = GlossaryTab.#Empty;
    this.#generatePreview = [];
    this.#previewBusyIndex = null;
    this.#previewAddingAll = false;
    this.#saveTemplateOpen = false;
    this.#saveTemplateDraft = GlossaryTab.#emptySaveTemplateDraft();
    this.#saveTemplateSaving = false;
    this.#saveTemplateError = GlossaryTab.#Empty;
    this.#saveTemplateInvalidName = false;
    this.#saveTemplateInvalidDescription = false;
    this.#savedTemplateNotice = null;
    this.#hooksState = GlossaryTab.createEmptyHooksState();
    this.#characters = [];
    this.#requestRender();
  }

  /**
   * @param {ReadonlyArray<object>} characters
   * @returns {void}
   */
  setCharacters(characters) {
    if (!Array.isArray(characters)) {
      this.#characters = [];
      return;
    }
    this.#characters = characters
      .filter((member) => (
        member !== null &&
        typeof member === GlossaryTab.#SaveTemplateLimits.ObjectType &&
        typeof member.id === GlossaryTab.#SaveTemplateLimits.StringType &&
        member.id.trim().length > GlossaryTab.#SaveTemplateLimits.Zero &&
        member.archived !== true
      ))
      .map((member) => ({
        id: member.id,
        name: typeof member.name === GlossaryTab.#SaveTemplateLimits.StringType
          ? member.name
          : member.id,
        isPlayer: Boolean(member.isPlayer),
      }));
  }

  /**
   * @param {{items: Array<object>, total: number, nextCursor: string | null}} page
   * @param {{append?: boolean, query?: string, category?: string | null}} [options]
   * @returns {void}
   */
  setPage(page, { append = false, query = this.#query, category = this.#categoryFilter } = {}) {
    const incomingItems = Array.isArray(page.items) ? page.items : [];
    const items = append ? [...this.#page.items, ...incomingItems] : [...incomingItems];
    const total = Number.isInteger(page.total) ? page.total : items.length;
    const nextCursor = page.nextCursor;
    this.#query = query;
    this.#categoryFilter = typeof category === 'string' ? category : GlossaryTab.#Empty;
    this.#page = { items, total, nextCursor };
    this.#loaded = true;
    this.#loading = false;
    this.#loadingMore = false;
    this.#error = GlossaryTab.#Empty;
    if (this.#editingId !== null && !items.some((entry) => entry.id === this.#editingId)) {
      this.#editingId = null;
      this.#editSaving = false;
      this.#editError = GlossaryTab.#Empty;
    }
    this.#requestRender();
  }

  /**
   * @param {boolean} isLoading
   * @returns {void}
   */
  setLoading(isLoading) {
    this.#loading = Boolean(isLoading);
    if (this.#loading) {
      this.#error = GlossaryTab.#Empty;
    }
    this.#requestRender();
  }

  /**
   * @param {string} message
   * @returns {void}
   */
  setError(message) {
    this.#loading = false;
    this.#loadingMore = false;
    this.#error = typeof message === 'string' ? message : String(message ?? GlossaryTab.#Empty);
    this.#requestRender();
  }

  /**
   * @param {string} entryId
   * @returns {void}
   */
  closeEditForm(entryId) {
    if (this.#editingId !== entryId) {
      return;
    }
    this.#editingId = null;
    this.#editDraft = GlossaryTab.#emptyDraft();
    this.#editError = GlossaryTab.#Empty;
    this.#requestRender(`${GlossaryTab.#Ids.EditButtonPrefix}${entryId}`);
  }

  /**
   * @returns {string}
   */
  getQuery() {
    return this.#query;
  }

  /**
   * @returns {string | null}
   */
  getCategory() {
    return this.#categoryFilter.length > 0 ? this.#categoryFilter : null;
  }

  /**
   * @param {Array<object>} hooks
   * @returns {void}
   */
  setHooks(hooks) {
    this.#hooksState.items = Array.isArray(hooks) ? [...hooks] : [];
    this.#hooksState.loaded = true;
    this.#hooksState.loading = false;
    this.#hooksState.error = GlossaryTab.#Empty;
    if (
      this.#hooksState.editingId !== null &&
      !this.#hooksState.items.some((hook) => hook.id === this.#hooksState.editingId)
    ) {
      this.#hooksState.editingId = null;
      this.#hooksState.editSaving = false;
      this.#hooksState.editError = GlossaryTab.#Empty;
    }
    this.#requestRender();
  }

  /**
   * @param {boolean} isLoading
   * @returns {void}
   */
  setHooksLoading(isLoading) {
    this.#hooksState.loading = Boolean(isLoading);
    if (this.#hooksState.loading) {
      this.#hooksState.error = GlossaryTab.#Empty;
    }
    this.#requestRender();
  }

  /**
   * @param {string} message
   * @returns {void}
   */
  setHooksError(message) {
    this.#hooksState.loading = false;
    this.#hooksState.error = typeof message === 'string' ? message : String(message ?? GlossaryTab.#Empty);
    this.#requestRender();
  }

  /**
   * @param {Array<object>} hooks
   * @returns {void}
   */
  applyLiveHooks(hooks) {
    if (!Array.isArray(hooks)) {
      return;
    }
    this.setHooks(hooks);
  }

  /**
   * @param {string} mode
   * @param {{render?: boolean}} [options]
   * @returns {void}
   * @throws {TypeError}
   */
  setViewMode(mode, { render = true } = {}) {
    if (!GlossaryTab.#ViewModeSet.has(mode)) {
      throw new TypeError(GlossaryTab.#Errors.InvalidViewMode);
    }
    if (this.#viewMode === mode) {
      return;
    }
    this.#viewMode = mode;
    if (render) {
      this.#requestRender();
    }
  }

  /**
   * @returns {HTMLElement}
   */
  build() {
    if (this.#viewMode === GlossaryTab.ViewMode.Hooks) {
      return this.#buildHooksSectionElement();
    }

    if (
      !this.#worldDefaultSetsRequested
      && typeof this.#callbacks[GlossaryTab.#Callback.LoadWorldDefaults] === GlossaryTab.#SaveTemplateLimits.FunctionType
      && (this.#addOpen || this.#editingId !== null || this.#page.items.some((entry) => Boolean(entry.worldDefaultHeading)))
    ) {
      this.#worldDefaultSetsRequested = true;
      this.#callbacks[GlossaryTab.#Callback.LoadWorldDefaults]()
        .then(({ sets }) => {
          this.#worldDefaultSets = sets;
          this.#requestRender();
        })
        .catch((loadError) => {
          this.#worldDefaultSetsError = ErrorText.of(loadError);
          this.#requestRender();
        });
    }

    const section = this.#documentRef.createElement(GlossaryTab.#Tag.Section);
    section.className = GlossaryTab.#Css.Section;

    const header = this.#documentRef.createElement(GlossaryTab.#Tag.Div);
    header.className = GlossaryTab.#Css.Header;
    const title = this.#documentRef.createElement(GlossaryTab.#Tag.HeadingThree);
    title.className = GlossaryTab.#Css.Title;
    title.textContent = this.#loaded
      ? GlossaryTab.#Format.countedTitle(GlossaryTab.#Text.Title, this.#page.total)
      : GlossaryTab.#Text.Title;
    header.append(title);

    const headerActions = this.#documentRef.createElement(GlossaryTab.#Tag.Div);
    headerActions.className = GlossaryTab.#Css.HeaderActions;
    const canSaveAsTemplate = typeof this.#callbacks[GlossaryTab.#Callback.SaveAsTemplate] === GlossaryTab.#SaveTemplateLimits.FunctionType;
    if (canSaveAsTemplate && !this.#saveTemplateOpen) {
      headerActions.append(
        this.#buildButton(GlossaryTab.#Text.SaveAsTemplate, {
          id: GlossaryTab.#Ids.SaveTemplateToggle,
          variant: GlossaryTab.#Variant.Secondary,
          compact: true,
          disabled: this.#saveTemplateSaving,
          onClick: () => {
            this.#saveTemplateOpen = true;
            this.#saveTemplateDraft = GlossaryTab.#emptySaveTemplateDraft(this.#campaignTitle);
            this.#saveTemplateError = GlossaryTab.#Empty;
            this.#saveTemplateInvalidName = false;
            this.#saveTemplateInvalidDescription = false;
            this.#savedTemplateNotice = null;
            this.#addOpen = false;
            this.#generateOpen = false;
            this.#editingId = null;
            this.#requestRender(GlossaryTab.#Ids.SaveTemplateName);
          },
        }),
      );
    }
    const canGenerate = typeof this.#callbacks[GlossaryTab.#Callback.Generate] === 'function';
    if (canGenerate && !this.#generateOpen) {
      headerActions.append(
        this.#buildButton(GlossaryTab.#Text.GenerateEntries, {
          id: GlossaryTab.#Ids.GenerateToggle,
          variant: GlossaryTab.#Variant.Secondary,
          compact: true,
          disabled: this.#generating || this.#previewAddingAll,
          onClick: () => {
            this.#generateOpen = true;
            this.#generateError = GlossaryTab.#Empty;
            this.#addOpen = false;
            this.#saveTemplateOpen = false;
            this.#editingId = null;
            this.#requestRender(GlossaryTab.#Ids.GenerateGuidance);
          },
        }),
      );
    }
    if (!this.#addOpen) {
      headerActions.append(
        this.#buildButton(GlossaryTab.#Text.AddEntry, {
          id: GlossaryTab.#Ids.AddToggle,
          variant: GlossaryTab.#Variant.Primary,
          compact: true,
          onClick: () => {
            this.#addOpen = true;
            this.#addDraft = GlossaryTab.#emptyDraft();
            this.#addError = GlossaryTab.#Empty;
            this.#editingId = null;
            this.#generateOpen = false;
            this.#saveTemplateOpen = false;
            this.#forgetWorldDefaultSetsFailure();
            this.#requestRender(GlossaryTab.#Ids.AddTerm);
          },
        }),
      );
    }
    if (headerActions.children.length > 0) {
      header.append(headerActions);
    }
    section.append(header);

    if (this.#savedTemplateNotice !== null) {
      const noticeRow = this.#documentRef.createElement(GlossaryTab.#Tag.Div);
      noticeRow.className = GlossaryTab.#Css.SaveTemplateSuccessRow;
      noticeRow.append(
        this.#buildAlert(
          `${GlossaryTab.#Text.SaveTemplateSuccessPrefix}${this.#savedTemplateNotice.name}${GlossaryTab.#Text.SaveTemplateSuccessSuffix}`,
          GlossaryTab.#Css.AlertSuccess,
          false,
          () => {
            this.#savedTemplateNotice = null;
            this.#requestRender();
          },
        ),
      );
      if (typeof this.#callbacks[GlossaryTab.#Callback.OpenLibrary] === GlossaryTab.#SaveTemplateLimits.FunctionType) {
        const savedTemplateId = this.#savedTemplateNotice.templateId;
        noticeRow.append(
          this.#buildButton(GlossaryTab.#Text.OpenLibrary, {
            id: GlossaryTab.#Ids.OpenLibraryBtn,
            variant: GlossaryTab.#Variant.Secondary,
            compact: true,
            onClick: () => {
              this.#callbacks[GlossaryTab.#Callback.OpenLibrary]({
                tab: GlossaryTab.#SaveTemplateLimits.WorldTemplatesTab,
                templateId: savedTemplateId,
              });
            },
          }),
        );
      }
      section.append(noticeRow);
    }

    if (canSaveAsTemplate && this.#saveTemplateOpen) {
      const saveForm = this.#documentRef.createElement(GlossaryTab.#Tag.Form);
      saveForm.id = GlossaryTab.#Ids.SaveTemplateForm;
      saveForm.className = GlossaryTab.#Css.SaveTemplateForm;
      saveForm.noValidate = true;

      const nameInput = this.#documentRef.createElement(GlossaryTab.#Tag.Input);
      nameInput.id = GlossaryTab.#Ids.SaveTemplateName;
      nameInput.type = GlossaryTab.#InputType.Text;
      nameInput.className = GlossaryTab.#Css.FieldControl;
      nameInput.required = true;
      nameInput.setAttribute(GlossaryTab.#Attribute.AriaRequired, GlossaryTab.#Attribute.True);
      if (this.#saveTemplateInvalidName) {
        nameInput.setAttribute(GlossaryTab.#Attribute.AriaInvalid, GlossaryTab.#Attribute.True);
      }
      nameInput.maxLength = GlossaryTab.#SaveTemplateLimits.MaxNameLength;
      nameInput.placeholder = GlossaryTab.#Text.SaveTemplateNamePlaceholder;
      nameInput.value = this.#saveTemplateDraft.name;
      nameInput.disabled = this.#saveTemplateSaving;
      nameInput.addEventListener(GlossaryTab.#Event.Input, () => {
        this.#saveTemplateDraft.name = nameInput.value;
        this.#saveTemplateInvalidName = false;
        nameInput.removeAttribute(GlossaryTab.#Attribute.AriaInvalid);
      });
      saveForm.append(this.#buildField(GlossaryTab.#Text.SaveTemplateNameLabel, nameInput, { required: true }));

      const descArea = this.#documentRef.createElement(GlossaryTab.#Tag.Textarea);
      descArea.id = GlossaryTab.#Ids.SaveTemplateDescription;
      descArea.className = GlossaryTab.#Css.FieldControl;
      descArea.rows = GlossaryTab.#SaveTemplateLimits.DescriptionRows;
      descArea.maxLength = GlossaryTab.#SaveTemplateLimits.MaxDescriptionLength;
      if (this.#saveTemplateInvalidDescription) {
        descArea.setAttribute(GlossaryTab.#Attribute.AriaInvalid, GlossaryTab.#Attribute.True);
      }
      descArea.placeholder = GlossaryTab.#Text.SaveTemplateDescriptionPlaceholder;
      descArea.value = this.#saveTemplateDraft.description;
      descArea.disabled = this.#saveTemplateSaving;
      descArea.addEventListener(GlossaryTab.#Event.Input, () => {
        this.#saveTemplateDraft.description = descArea.value;
        this.#saveTemplateInvalidDescription = false;
        descArea.removeAttribute(GlossaryTab.#Attribute.AriaInvalid);
      });
      saveForm.append(this.#buildField(GlossaryTab.#Text.SaveTemplateDescriptionLabel, descArea));

      const encRow = this.#documentRef.createElement(GlossaryTab.#Tag.Label);
      encRow.className = GlossaryTab.#Css.CheckboxRow;
      const encCheck = this.#documentRef.createElement(GlossaryTab.#Tag.Input);
      encCheck.id = GlossaryTab.#Ids.SaveTemplateEncounters;
      encCheck.type = GlossaryTab.#InputType.Checkbox;
      encCheck.checked = this.#saveTemplateDraft.includeEncounters;
      encCheck.disabled = this.#saveTemplateSaving;
      encCheck.addEventListener(GlossaryTab.#Event.Change, () => {
        this.#saveTemplateDraft.includeEncounters = encCheck.checked;
      });
      const encSpan = this.#documentRef.createElement(GlossaryTab.#Tag.Span);
      encSpan.textContent = GlossaryTab.#Text.SaveTemplateEncountersLabel;
      encRow.append(encCheck, encSpan);
      saveForm.append(encRow);

      const rulesRow = this.#documentRef.createElement(GlossaryTab.#Tag.Label);
      rulesRow.className = GlossaryTab.#Css.CheckboxRow;
      const rulesCheck = this.#documentRef.createElement(GlossaryTab.#Tag.Input);
      rulesCheck.id = GlossaryTab.#Ids.SaveTemplateRules;
      rulesCheck.type = GlossaryTab.#InputType.Checkbox;
      rulesCheck.checked = this.#saveTemplateDraft.includeRules;
      rulesCheck.disabled = this.#saveTemplateSaving;
      rulesCheck.addEventListener(GlossaryTab.#Event.Change, () => {
        this.#saveTemplateDraft.includeRules = rulesCheck.checked;
      });
      const rulesSpan = this.#documentRef.createElement(GlossaryTab.#Tag.Span);
      rulesSpan.textContent = GlossaryTab.#Text.SaveTemplateRulesLabel;
      rulesRow.append(rulesCheck, rulesSpan);
      saveForm.append(rulesRow);

      if (this.#saveTemplateError.length > GlossaryTab.#SaveTemplateLimits.Zero) {
        saveForm.append(
          this.#buildAlert(this.#saveTemplateError, GlossaryTab.#Css.AlertDanger, true, () => {
            this.#saveTemplateError = GlossaryTab.#Empty;
            this.#requestRender();
          }),
        );
      }

      const saveActions = this.#documentRef.createElement(GlossaryTab.#Tag.Div);
      saveActions.className = GlossaryTab.#Css.Actions;
      saveActions.append(
        this.#buildButton(GlossaryTab.#Text.Cancel, {
          id: GlossaryTab.#Ids.SaveTemplateCancel,
          variant: GlossaryTab.#Variant.Secondary,
          compact: true,
          disabled: this.#saveTemplateSaving,
          onClick: () => {
            this.#saveTemplateOpen = false;
            this.#saveTemplateDraft = GlossaryTab.#emptySaveTemplateDraft();
            this.#saveTemplateError = GlossaryTab.#Empty;
            this.#saveTemplateInvalidName = false;
            this.#saveTemplateInvalidDescription = false;
            this.#requestRender(GlossaryTab.#Ids.SaveTemplateToggle);
          },
        }),
        this.#buildButton(GlossaryTab.#Text.SaveTemplateSubmit, {
          id: GlossaryTab.#Ids.SaveTemplateSubmit,
          variant: GlossaryTab.#Variant.Primary,
          compact: true,
          type: GlossaryTab.#InputType.Submit,
          busy: this.#saveTemplateSaving,
          busyLabel: GlossaryTab.#Text.Saving,
        }),
      );
      saveForm.append(saveActions);

      saveForm.addEventListener(GlossaryTab.#Event.Submit, async (event) => {
        event.preventDefault();
        if (this.#saveTemplateSaving) {
          return;
        }
        const rawName = this.#saveTemplateDraft.name;
        if (GlossaryTab.#ForbiddenPattern.test(rawName)) {
          this.#saveTemplateError = GlossaryTab.#Errors.TemplateNameForbidden;
          this.#saveTemplateInvalidName = true;
          this.#requestRender(GlossaryTab.#Ids.SaveTemplateName);
          return;
        }
        const trimmedName = rawName.trim();
        if (trimmedName.length === GlossaryTab.#SaveTemplateLimits.Zero) {
          this.#saveTemplateError = GlossaryTab.#Errors.TemplateNameRequired;
          this.#saveTemplateInvalidName = true;
          this.#requestRender(GlossaryTab.#Ids.SaveTemplateName);
          return;
        }
        if (Array.from(trimmedName).length > GlossaryTab.#SaveTemplateLimits.MaxNameLength) {
          this.#saveTemplateError = GlossaryTab.#Errors.TemplateNameTooLong;
          this.#saveTemplateInvalidName = true;
          this.#requestRender(GlossaryTab.#Ids.SaveTemplateName);
          return;
        }
        const descCheck = GlossaryTab.validateMultilineText(this.#saveTemplateDraft.description, {
          required: false,
          maxLength: GlossaryTab.#SaveTemplateLimits.MaxDescriptionLength,
          requiredError: GlossaryTab.#Empty,
          tooLongError: GlossaryTab.#Errors.TemplateDescriptionTooLong,
          forbiddenError: GlossaryTab.#Errors.TemplateDescriptionForbidden,
        });
        if (descCheck.error !== null) {
          this.#saveTemplateError = descCheck.error;
          this.#saveTemplateInvalidDescription = true;
          this.#requestRender(GlossaryTab.#Ids.SaveTemplateDescription);
          return;
        }

        const version = this.#campaignVersion;
        this.#saveTemplateSaving = true;
        this.#saveTemplateError = GlossaryTab.#Empty;
        this.#saveTemplateInvalidName = false;
        this.#saveTemplateInvalidDescription = false;
        this.#requestRender(GlossaryTab.#Ids.SaveTemplateSubmit);
        let returnFocusId = GlossaryTab.#Empty;
        try {
          const saved = await this.#callbacks[GlossaryTab.#Callback.SaveAsTemplate]({
            name: trimmedName,
            description: descCheck.value,
            includeEncounters: Boolean(this.#saveTemplateDraft.includeEncounters),
            includeRules: Boolean(this.#saveTemplateDraft.includeRules),
          });
          if (version !== this.#campaignVersion) {
            return;
          }
          const savedObj = saved !== null && typeof saved === GlossaryTab.#SaveTemplateLimits.ObjectType
            ? saved
            : null;
          const templateId = typeof savedObj?.id === GlossaryTab.#SaveTemplateLimits.StringType
            ? savedObj.id
            : GlossaryTab.#Empty;
          const templateName = typeof savedObj?.name === GlossaryTab.#SaveTemplateLimits.StringType
            ? savedObj.name
            : trimmedName;
          this.#saveTemplateOpen = false;
          this.#saveTemplateDraft = GlossaryTab.#emptySaveTemplateDraft();
          this.#savedTemplateNotice = { templateId, name: templateName };
          returnFocusId = GlossaryTab.#Ids.OpenLibraryBtn;
        } catch (saveError) {
          if (version !== this.#campaignVersion) {
            return;
          }
          this.#saveTemplateError = ErrorText.of(saveError);
          returnFocusId = GlossaryTab.#Ids.SaveTemplateName;
        } finally {
          if (version === this.#campaignVersion) {
            this.#saveTemplateSaving = false;
            this.#requestRender(returnFocusId);
          }
        }
      });

      section.append(saveForm);
    }

    const searchForm = this.#documentRef.createElement(GlossaryTab.#Tag.Form);
    searchForm.className = GlossaryTab.#Css.SplitRow;
    const searchInput = this.#documentRef.createElement(GlossaryTab.#Tag.Input);
    searchInput.id = GlossaryTab.#Ids.SearchInput;
    searchInput.type = GlossaryTab.#InputType.Search;
    searchInput.className = GlossaryTab.#Css.FieldControl;
    searchInput.maxLength = GlossaryTab.#MaxQueryLength;
    searchInput.placeholder = GlossaryTab.#Text.SearchPlaceholder;
    searchInput.setAttribute(GlossaryTab.#Attribute.AriaLabel, GlossaryTab.#Text.SearchPlaceholder);
    searchInput.value = this.#queryDraft;
    searchInput.disabled = this.#loading;
    searchInput.addEventListener(GlossaryTab.#Event.Input, () => {
      this.#queryDraft = searchInput.value;
    });

    const categoryFilterSelect = GlossaryTab.#buildSelect(this.#documentRef, {
      id: GlossaryTab.#Ids.CategoryFilter,
      options: [GlossaryTab.#CategoryAllOption, ...GlossaryTab.LoreCategoryOptions],
      value: this.#categoryFilter,
      disabled: this.#loading,
      ariaLabel: GlossaryTab.#Text.CategoryFilterLabel,
      onChange: async (nextCategory) => {
        if (this.#loading) {
          return;
        }
        this.#categoryFilter = nextCategory;
        await this.#runSearch(this.#query, nextCategory);
      },
    });

    searchForm.append(
      searchInput,
      categoryFilterSelect,
      this.#buildButton(GlossaryTab.#Text.Search, {
        variant: GlossaryTab.#Variant.Secondary,
        compact: true,
        type: GlossaryTab.#InputType.Submit,
        busy: this.#loading,
        busyLabel: GlossaryTab.#Text.Loading,
      }),
    );

    if (this.#query.length > 0) {
      searchForm.append(
        this.#buildButton(GlossaryTab.#Text.Clear, {
          variant: GlossaryTab.#Variant.Ghost,
          compact: true,
          disabled: this.#loading,
          onClick: async () => {
            if (this.#loading) {
              return;
            }
            this.#queryDraft = GlossaryTab.#Empty;
            await this.#runSearch(GlossaryTab.#Empty, this.#categoryFilter);
          },
        }),
      );
    }

    searchForm.addEventListener(GlossaryTab.#Event.Submit, async (event) => {
      event.preventDefault();
      if (this.#loading) {
        return;
      }
      if (this.#queryDraft.length > GlossaryTab.#MaxQueryLength) {
        this.#error = GlossaryTab.#Errors.QueryTooLong;
        this.#requestRender(GlossaryTab.#Ids.SearchInput);
        return;
      }
      if (GlossaryTab.#ControlCharPattern.test(this.#queryDraft)) {
        this.#error = GlossaryTab.#Errors.QueryControlChar;
        this.#requestRender(GlossaryTab.#Ids.SearchInput);
        return;
      }
      await this.#runSearch(this.#queryDraft.trim(), this.#categoryFilter);
    });
    section.append(searchForm);

    if (this.#worldDefaultSetsError.length > GlossaryTab.#SaveTemplateLimits.Zero) {
      section.append(this.#buildAlert(this.#worldDefaultSetsError, GlossaryTab.#Css.AlertDanger, true));
    }

    if (this.#error.length > 0) {
      section.append(
        this.#buildAlert(this.#error, GlossaryTab.#Css.AlertDanger, true, () => {
          this.#error = GlossaryTab.#Empty;
          this.#requestRender();
        }),
      );
    }

    if (canGenerate && (this.#generateOpen || this.#generatePreview.length > 0)) {
      const panel = this.#documentRef.createElement(GlossaryTab.#Tag.Div);
      panel.className = GlossaryTab.#Css.GeneratorPanel;
      const isBusy = this.#generating || this.#previewAddingAll || this.#previewBusyIndex !== null;

      if (this.#generateOpen) {
        const form = this.#documentRef.createElement(GlossaryTab.#Tag.Form);
        form.id = GlossaryTab.#Ids.GenerateForm;
        form.className = GlossaryTab.#Css.FormBox;
        form.noValidate = true;

        const guidanceArea = this.#documentRef.createElement(GlossaryTab.#Tag.Textarea);
        guidanceArea.id = GlossaryTab.#Ids.GenerateGuidance;
        guidanceArea.className = GlossaryTab.#Css.FieldControl;
        guidanceArea.rows = GlossaryTab.#GuidanceRows;
        guidanceArea.placeholder = GlossaryTab.#Text.GuidancePlaceholder;
        guidanceArea.value = this.#generateDraft.guidance;
        guidanceArea.disabled = isBusy;
        guidanceArea.addEventListener(GlossaryTab.#Event.Input, () => {
          this.#generateDraft.guidance = guidanceArea.value;
        });
        form.append(this.#buildField(GlossaryTab.#Text.GuidanceLabel, guidanceArea));

        const optionsGrid = this.#documentRef.createElement(GlossaryTab.#Tag.Div);
        optionsGrid.className = GlossaryTab.#Css.GridTwo;

        const countInput = this.#documentRef.createElement(GlossaryTab.#Tag.Input);
        countInput.id = GlossaryTab.#Ids.GenerateCount;
        countInput.type = GlossaryTab.#InputType.Number;
        countInput.min = String(GlossaryTab.#MinGenerateCount);
        countInput.max = String(GlossaryTab.#MaxGenerateCount);
        countInput.step = '1';
        countInput.className = GlossaryTab.#Css.FieldControl;
        countInput.value = this.#generateDraft.count;
        countInput.disabled = isBusy;
        countInput.addEventListener(GlossaryTab.#Event.Input, () => {
          this.#generateDraft.count = countInput.value;
        });
        optionsGrid.append(this.#buildField(GlossaryTab.#Text.CountLabel, countInput));

        const modelInput = this.#documentRef.createElement(GlossaryTab.#Tag.Input);
        modelInput.id = GlossaryTab.#Ids.GenerateModel;
        modelInput.type = GlossaryTab.#InputType.Text;
        modelInput.className = GlossaryTab.#Css.FieldControl;
        modelInput.placeholder = GlossaryTab.#Text.ModelOverridePlaceholder;
        modelInput.value = this.#generateDraft.modelOverride;
        modelInput.disabled = isBusy;
        modelInput.addEventListener(GlossaryTab.#Event.Input, () => {
          this.#generateDraft.modelOverride = modelInput.value;
        });
        optionsGrid.append(this.#buildField(GlossaryTab.#Text.ModelOverrideLabel, modelInput));
        form.append(optionsGrid);

        if (this.#generateError.length > 0) {
          form.append(
            this.#buildAlert(this.#generateError, GlossaryTab.#Css.AlertDanger, true, () => {
              this.#generateError = GlossaryTab.#Empty;
              this.#requestRender();
            }),
          );
        }

        const actions = this.#documentRef.createElement(GlossaryTab.#Tag.Div);
        actions.className = GlossaryTab.#Css.Actions;
        actions.append(
          this.#buildButton(GlossaryTab.#Text.Cancel, {
            id: GlossaryTab.#Ids.GenerateCancel,
            variant: GlossaryTab.#Variant.Secondary,
            compact: true,
            disabled: isBusy,
            onClick: () => {
              this.#generateOpen = false;
              this.#generateError = GlossaryTab.#Empty;
              this.#requestRender(GlossaryTab.#Ids.GenerateToggle);
            },
          }),
          this.#buildButton(GlossaryTab.#Text.Generate, {
            id: GlossaryTab.#Ids.GenerateSubmit,
            variant: GlossaryTab.#Variant.Primary,
            compact: true,
            type: GlossaryTab.#InputType.Submit,
            busy: this.#generating,
            busyLabel: GlossaryTab.#Text.Generating,
            disabled: isBusy && !this.#generating,
          }),
        );
        form.append(actions);

        form.addEventListener(GlossaryTab.#Event.Submit, async (event) => {
          event.preventDefault();
          if (isBusy) {
            return;
          }
          const trimmedCount = this.#generateDraft.count.trim();
          const parsedCount = Number.parseInt(trimmedCount, GlossaryTab.#DecimalRadix);
          if (
            !GlossaryTab.#DigitsPattern.test(trimmedCount) ||
            !Number.isSafeInteger(parsedCount) ||
            parsedCount < GlossaryTab.#MinGenerateCount ||
            parsedCount > GlossaryTab.#MaxGenerateCount
          ) {
            this.#generateError = GlossaryTab.#Errors.GenerateCountInvalid;
            this.#requestRender(GlossaryTab.#Ids.GenerateCount);
            return;
          }

          const version = this.#campaignVersion;
          this.#generating = true;
          this.#generateError = GlossaryTab.#Empty;
          this.#requestRender(GlossaryTab.#Ids.GenerateSubmit);
          try {
            const trimmedModel = this.#generateDraft.modelOverride.trim();
            const generated = await this.#callbacks[GlossaryTab.#Callback.Generate]({
              guidance: this.#generateDraft.guidance.trim(),
              count: parsedCount,
              modelOverride: trimmedModel.length > 0 ? trimmedModel : null,
            });
            if (version !== this.#campaignVersion) {
              return;
            }
            this.#generatePreview = Array.isArray(generated)
              ? generated.map((item) => ({
                  ...item,
                  category: GlossaryTab.normalizeCategory(item?.category),
                  secretNotes: typeof item?.secretNotes === 'string' ? item.secretNotes : GlossaryTab.#Empty,
                }))
              : [];
          } catch (genError) {
            if (version !== this.#campaignVersion) {
              return;
            }
            this.#generateError = ErrorText.of(genError);
          } finally {
            if (version === this.#campaignVersion) {
              this.#generating = false;
              this.#requestRender();
            }
          }
        });

        panel.append(form);
      }

      if (this.#generatePreview.length > 0) {
        if (!this.#generateOpen && this.#generateError.length > 0) {
          panel.append(
            this.#buildAlert(this.#generateError, GlossaryTab.#Css.AlertDanger, true, () => {
              this.#generateError = GlossaryTab.#Empty;
              this.#requestRender();
            }),
          );
        }
        const previewHeader = this.#documentRef.createElement(GlossaryTab.#Tag.Div);
        previewHeader.className = GlossaryTab.#Css.Header;
        const previewTitle = this.#documentRef.createElement(GlossaryTab.#Tag.Span);
        previewTitle.className = GlossaryTab.#Css.FieldLabel;
        previewTitle.textContent = GlossaryTab.#Format.countedTitle(
          GlossaryTab.#Text.PreviewHeading,
          this.#generatePreview.length,
        );
        previewHeader.append(previewTitle);
        panel.append(previewHeader);

        const previewList = this.#documentRef.createElement(GlossaryTab.#Tag.Div);
        previewList.id = GlossaryTab.#Ids.PreviewList;
        previewList.className = GlossaryTab.#Css.PreviewList;

        for (let previewIndex = 0; previewIndex < this.#generatePreview.length; previewIndex += 1) {
          const entry = this.#generatePreview[previewIndex];
          const card = this.#documentRef.createElement(GlossaryTab.#Tag.Div);
          card.id = `${GlossaryTab.#Ids.PreviewCardPrefix}${previewIndex}`;
          card.className = GlossaryTab.#Css.PreviewCard;
          this.#populateEntryCardContent(card, entry);

          const categorySelect = GlossaryTab.#buildSelect(this.#documentRef, {
            id: `${GlossaryTab.#Ids.PreviewCategoryPrefix}${previewIndex}`,
            options: GlossaryTab.LoreCategoryOptions,
            value: GlossaryTab.normalizeCategory(entry.category),
            disabled: isBusy,
            onChange: (nextCategory) => {
              entry.category = nextCategory;
              this.#requestRender(`${GlossaryTab.#Ids.PreviewCategoryPrefix}${previewIndex}`);
            },
          });
          card.append(this.#buildField(GlossaryTab.#Text.CategoryLabel, categorySelect));

          const secretArea = this.#documentRef.createElement(GlossaryTab.#Tag.Textarea);
          secretArea.id = `${GlossaryTab.#Ids.PreviewSecretPrefix}${previewIndex}`;
          secretArea.className = GlossaryTab.#Css.FieldControl;
          secretArea.rows = GlossaryTab.#SecretNotesRows;
          secretArea.maxLength = GlossaryTab.Limits.MaxSecretNotesLength;
          secretArea.placeholder = GlossaryTab.#Text.SecretNotesPlaceholder;
          secretArea.value = typeof entry.secretNotes === 'string' ? entry.secretNotes : GlossaryTab.#Empty;
          secretArea.disabled = isBusy;
          secretArea.addEventListener(GlossaryTab.#Event.Input, () => {
            entry.secretNotes = secretArea.value;
          });
          card.append(this.#buildField(GlossaryTab.#Text.SecretNotesLabel, secretArea));

          const rowBusy = this.#previewBusyIndex === previewIndex;
          const cardActions = this.#documentRef.createElement(GlossaryTab.#Tag.Div);
          cardActions.className = GlossaryTab.#Css.Actions;
          cardActions.append(
            this.#buildButton(GlossaryTab.#Text.Discard, {
              id: `${GlossaryTab.#Ids.PreviewDiscardPrefix}${previewIndex}`,
              variant: GlossaryTab.#Variant.Ghost,
              compact: true,
              disabled: isBusy,
              onClick: () => {
                this.#generatePreview.splice(previewIndex, 1);
                this.#generateError = GlossaryTab.#Empty;
                this.#requestRender();
              },
            }),
            this.#buildButton(GlossaryTab.#Text.Add, {
              id: `${GlossaryTab.#Ids.PreviewAddPrefix}${previewIndex}`,
              variant: GlossaryTab.#Variant.Primary,
              compact: true,
              busy: rowBusy,
              busyLabel: GlossaryTab.#Text.Adding,
              disabled: isBusy && !rowBusy,
              onClick: async () => {
                if (isBusy) {
                  return;
                }
                const validated = this.#buildEntryPayload(entry);
                if (validated.error !== null) {
                  this.#generateError = validated.error;
                  this.#requestRender(`${GlossaryTab.#Ids.PreviewSecretPrefix}${previewIndex}`);
                  return;
                }
                const version = this.#campaignVersion;
                this.#previewBusyIndex = previewIndex;
                this.#generateError = GlossaryTab.#Empty;
                this.#requestRender();
                try {
                  await this.#callbacks[GlossaryTab.#Callback.Create](validated.payload);
                  if (version !== this.#campaignVersion) {
                    return;
                  }
                  this.#generatePreview.splice(previewIndex, 1);
                } catch (addError) {
                  if (version !== this.#campaignVersion) {
                    return;
                  }
                  this.#generateError = ErrorText.of(addError);
                } finally {
                  if (version === this.#campaignVersion) {
                    this.#previewBusyIndex = null;
                    this.#requestRender();
                  }
                }
              },
            }),
          );
          card.append(cardActions);
          previewList.append(card);
        }

        panel.append(previewList);

        const bulkActions = this.#documentRef.createElement(GlossaryTab.#Tag.Div);
        bulkActions.className = GlossaryTab.#Css.Actions;
        bulkActions.append(
          this.#buildButton(GlossaryTab.#Text.ClearPreview, {
            id: GlossaryTab.#Ids.PreviewClear,
            variant: GlossaryTab.#Variant.Secondary,
            compact: true,
            disabled: isBusy,
            onClick: () => {
              this.#generatePreview = [];
              this.#generateError = GlossaryTab.#Empty;
              this.#requestRender();
            },
          }),
          this.#buildButton(GlossaryTab.#Text.AddAll, {
            id: GlossaryTab.#Ids.PreviewAddAll,
            variant: GlossaryTab.#Variant.Primary,
            compact: true,
            busy: this.#previewAddingAll,
            busyLabel: GlossaryTab.#Text.Adding,
            disabled: isBusy && !this.#previewAddingAll,
            onClick: async () => {
              if (isBusy) {
                return;
              }
              const version = this.#campaignVersion;
              this.#previewAddingAll = true;
              this.#generateError = GlossaryTab.#Empty;
              this.#requestRender();
              try {
                while (this.#generatePreview.length > 0) {
                  const nextEntry = this.#generatePreview[0];
                  const validated = this.#buildEntryPayload(nextEntry);
                  if (validated.error !== null) {
                    this.#generateError = validated.error;
                    break;
                  }
                  await this.#callbacks[GlossaryTab.#Callback.Create](validated.payload);
                  if (version !== this.#campaignVersion) {
                    return;
                  }
                  this.#generatePreview.shift();
                }
                if (this.#generatePreview.length === 0) {
                  this.#generateOpen = false;
                }
              } catch (addAllError) {
                if (version !== this.#campaignVersion) {
                  return;
                }
                this.#generateError = ErrorText.of(addAllError);
              } finally {
                if (version === this.#campaignVersion) {
                  this.#previewAddingAll = false;
                  this.#requestRender();
                }
              }
            },
          }),
        );
        panel.append(bulkActions);
      }

      section.append(panel);
    }

    if (this.#addOpen) {
      section.append(
        this.#buildEntryForm({
          formId: GlossaryTab.#Ids.AddForm,
          formClass: GlossaryTab.#Css.FormBox,
          termId: GlossaryTab.#Ids.AddTerm,
          categoryId: GlossaryTab.#Ids.AddCategory,
          aliasesId: GlossaryTab.#Ids.AddAliases,
          definitionId: GlossaryTab.#Ids.AddDefinition,
          deepNotesId: GlossaryTab.#Ids.AddDeepNotes,
          knowledgeDomainsId: GlossaryTab.#Ids.AddKnowledgeDomains,
          knownByIdPrefix: GlossaryTab.#Ids.AddKnownByPrefix,
          secretNotesId: GlossaryTab.#Ids.AddSecretNotes,
          alwaysId: GlossaryTab.#Ids.AddAlways,
          headingId: GlossaryTab.#Ids.AddHeading,
          draft: this.#addDraft,
          busy: this.#addSaving,
          error: this.#addError,
          onDismissError: () => {
            this.#addError = GlossaryTab.#Empty;
            this.#requestRender();
          },
          onCancel: () => {
            this.#addOpen = false;
            this.#addDraft = GlossaryTab.#emptyDraft();
            this.#addError = GlossaryTab.#Empty;
            this.#requestRender(GlossaryTab.#Ids.AddToggle);
          },
          onSubmit: async () => {
            if (this.#addSaving) {
              return;
            }
            const validated = this.#validateDraft(this.#addDraft);
            if (validated.error !== null) {
              this.#addError = validated.error;
              this.#requestRender(GlossaryTab.#Ids.AddTerm);
              return;
            }
            const version = this.#campaignVersion;
            this.#addSaving = true;
            this.#addError = GlossaryTab.#Empty;
            this.#requestRender(GlossaryTab.#Ids.AddTerm);
            let returnFocusId = GlossaryTab.#Empty;
            try {
              await this.#callbacks[GlossaryTab.#Callback.Create](validated.payload);
              if (version !== this.#campaignVersion) {
                return;
              }
              this.#addOpen = false;
              this.#addDraft = GlossaryTab.#emptyDraft();
              returnFocusId = GlossaryTab.#Ids.AddToggle;
            } catch (saveError) {
              if (version !== this.#campaignVersion) {
                return;
              }
              this.#addError = ErrorText.of(saveError);
              returnFocusId = GlossaryTab.#Ids.AddTerm;
            } finally {
              if (version === this.#campaignVersion) {
                this.#addSaving = false;
                this.#requestRender(returnFocusId);
              }
            }
          },
        }),
      );
    }

    if (!this.#loaded && this.#loading) {
      section.append(this.#buildMeta(GlossaryTab.#Text.LoadingList));
    } else {
      if (this.#page.items.length === 0) {
        const emptyMessage = this.#query.length > 0 || this.#categoryFilter.length > 0
          ? GlossaryTab.#Text.EmptyFiltered
          : GlossaryTab.#Text.EmptyAll;
        section.append(this.#buildAlert(emptyMessage, GlossaryTab.#Css.AlertInfo, false));
      } else {
        const list = this.#documentRef.createElement(GlossaryTab.#Tag.Div);
        list.className = GlossaryTab.#Css.List;

        for (const entry of this.#page.items) {
          const card = this.#documentRef.createElement(GlossaryTab.#Tag.Div);
          card.id = `${GlossaryTab.#Ids.CardPrefix}${entry.id}`;
          card.className = GlossaryTab.#Css.Card;

          if (this.#editingId === entry.id) {
            card.append(
              this.#buildEntryForm({
                formId: `${GlossaryTab.#Ids.EditFormPrefix}${entry.id}`,
                formClass: GlossaryTab.#Css.InlineEditor,
                termId: `${GlossaryTab.#Ids.EditTermPrefix}${entry.id}`,
                categoryId: `${GlossaryTab.#Ids.EditCategoryPrefix}${entry.id}`,
                aliasesId: `${GlossaryTab.#Ids.EditAliasesPrefix}${entry.id}`,
                definitionId: `${GlossaryTab.#Ids.EditDefinitionPrefix}${entry.id}`,
                deepNotesId: `${GlossaryTab.#Ids.EditDeepNotesPrefix}${entry.id}`,
                knowledgeDomainsId: `${GlossaryTab.#Ids.EditKnowledgeDomainsPrefix}${entry.id}`,
                knownByIdPrefix: `${GlossaryTab.#Ids.EditKnownByPrefix}${entry.id}-`,
                secretNotesId: `${GlossaryTab.#Ids.EditSecretNotesPrefix}${entry.id}`,
                alwaysId: `${GlossaryTab.#Ids.EditAlwaysPrefix}${entry.id}`,
                headingId: `${GlossaryTab.#Ids.EditHeadingPrefix}${entry.id}`,
                resetEntry: entry,
                draft: this.#editDraft,
                busy: this.#editSaving,
                error: this.#editError,
                onDismissError: () => {
                  this.#editError = GlossaryTab.#Empty;
                  this.#requestRender();
                },
                onCancel: () => {
                  this.closeEditForm(entry.id);
                },
                onSubmit: async () => {
                  if (this.#editSaving) {
                    return;
                  }
                  const validated = this.#validateDraft(this.#editDraft);
                  if (validated.error !== null) {
                    this.#editError = validated.error;
                    this.#requestRender(`${GlossaryTab.#Ids.EditTermPrefix}${entry.id}`);
                    return;
                  }
                  const version = this.#campaignVersion;
                  this.#editSaving = true;
                  this.#editError = GlossaryTab.#Empty;
                  this.#requestRender(`${GlossaryTab.#Ids.EditTermPrefix}${entry.id}`);
                  let returnFocusId = GlossaryTab.#Empty;
                  try {
                    await this.#callbacks[GlossaryTab.#Callback.Update](entry.id, validated.payload);
                    if (version !== this.#campaignVersion) {
                      return;
                    }
                    this.#editingId = null;
                    this.#editDraft = GlossaryTab.#emptyDraft();
                    returnFocusId = `${GlossaryTab.#Ids.EditButtonPrefix}${entry.id}`;
                  } catch (saveError) {
                    if (version !== this.#campaignVersion) {
                      return;
                    }
                    this.#editError = ErrorText.of(saveError);
                    returnFocusId = `${GlossaryTab.#Ids.EditTermPrefix}${entry.id}`;
                  } finally {
                    if (version === this.#campaignVersion) {
                      this.#editSaving = false;
                      this.#requestRender(returnFocusId);
                    }
                  }
                },
              }),
            );
          } else {
            this.#populateEntryCardContent(card, entry);

            const actions = this.#documentRef.createElement(GlossaryTab.#Tag.Div);
            actions.className = GlossaryTab.#Css.Actions;
            actions.append(
              this.#buildButton(GlossaryTab.#Text.Edit, {
                id: `${GlossaryTab.#Ids.EditButtonPrefix}${entry.id}`,
                variant: GlossaryTab.#Variant.Secondary,
                compact: true,
                disabled: this.#editSaving,
                onClick: () => {
                  this.#editingId = entry.id;
                  this.#editDraft = {
                    term: entry.term,
                    category: GlossaryTab.normalizeCategory(entry.category),
                    aliasesText: Array.isArray(entry.aliases) ? entry.aliases.join(GlossaryTab.#JoinSeparator) : GlossaryTab.#Empty,
                    definition: typeof entry.definition === GlossaryTab.#SaveTemplateLimits.StringType ? entry.definition : GlossaryTab.#Empty,
                    deepNotes: typeof entry.deepNotes === GlossaryTab.#SaveTemplateLimits.StringType ? entry.deepNotes : GlossaryTab.#Empty,
                    knowledgeDomainsText: Array.isArray(entry.knowledgeDomains)
                      ? entry.knowledgeDomains.join(GlossaryTab.#JoinSeparator)
                      : GlossaryTab.#Empty,
                    knownBy: Array.isArray(entry.knownBy)
                      ? entry.knownBy.filter((knowerId) => typeof knowerId === GlossaryTab.#SaveTemplateLimits.StringType && knowerId.trim().length > GlossaryTab.#SaveTemplateLimits.Zero)
                      : [],
                    secretNotes: typeof entry.secretNotes === GlossaryTab.#SaveTemplateLimits.StringType ? entry.secretNotes : GlossaryTab.#Empty,
                    alwaysActive: Boolean(entry.alwaysActive),
                    worldDefaultHeading: typeof entry.worldDefaultHeading === GlossaryTab.#SaveTemplateLimits.StringType
                      ? entry.worldDefaultHeading
                      : GlossaryTab.#Empty,
                    resetVariantKey: GlossaryTab.#Empty,
                  };
                  this.#editError = GlossaryTab.#Empty;
                  this.#addOpen = false;
                  this.#forgetWorldDefaultSetsFailure();
                  this.#requestRender(`${GlossaryTab.#Ids.EditTermPrefix}${entry.id}`);
                },
              }),
              this.#buildButton(GlossaryTab.#Text.Delete, {
                id: `${GlossaryTab.#Ids.DeleteButtonPrefix}${entry.id}`,
                variant: GlossaryTab.#Variant.Danger,
                compact: true,
                disabled: this.#editSaving,
                onClick: () => {
                  this.#callbacks[GlossaryTab.#Callback.RequestDelete](entry);
                },
              }),
            );
            card.append(actions);
          }

          list.append(card);
        }
        section.append(list);
      }

      if (this.#loaded) {
        const pager = this.#documentRef.createElement(GlossaryTab.#Tag.Div);
        pager.className = GlossaryTab.#Css.Pager;
        pager.append(this.#buildMeta(GlossaryTab.#Format.showing(this.#page.items.length, this.#page.total)));
        if (this.#page.nextCursor !== null) {
          pager.append(
            this.#buildButton(GlossaryTab.#Text.LoadMore, {
              id: GlossaryTab.#Ids.LoadMore,
              variant: GlossaryTab.#Variant.Secondary,
              compact: true,
              busy: this.#loadingMore,
              busyLabel: GlossaryTab.#Text.Loading,
              onClick: async () => {
                if (this.#loadingMore || this.#page.nextCursor === null) {
                  return;
                }
                const version = this.#campaignVersion;
                this.#loadingMore = true;
                this.#error = GlossaryTab.#Empty;
                this.#requestRender(GlossaryTab.#Ids.LoadMore);
                try {
                  await this.#callbacks[GlossaryTab.#Callback.Load]({
                    query: this.#query,
                    category: this.getCategory(),
                    after: this.#page.nextCursor,
                    append: true,
                  });
                  if (version !== this.#campaignVersion) {
                    return;
                  }
                } catch (loadError) {
                  if (version !== this.#campaignVersion) {
                    return;
                  }
                  this.#error = ErrorText.of(loadError);
                } finally {
                  if (version === this.#campaignVersion) {
                    this.#loadingMore = false;
                    this.#requestRender();
                  }
                }
              },
            }),
          );
        }
        section.append(pager);
      }
    }

    if (this.#viewMode === GlossaryTab.ViewMode.All) {
      section.append(this.#buildHooksSectionElement());
    }

    return section;
  }

  /**
   * @returns {void}
   */
  #forgetWorldDefaultSetsFailure() {
    if (this.#worldDefaultSetsError !== GlossaryTab.#Empty) {
      this.#worldDefaultSetsRequested = false;
      this.#worldDefaultSetsError = GlossaryTab.#Empty;
    }
  }

  /**
   * @returns {HTMLElement}
   */
  #buildHooksSectionElement() {
    const buildVersion = this.#campaignVersion;
    return GlossaryTab.buildStoryHooksSection({
      documentRef: this.#documentRef,
      idPrefix: GlossaryTab.#Ids.HookPrefix,
      state: this.#hooksState,
      isStale: () => buildVersion !== this.#campaignVersion,
      requestRender: (focusId) => this.#requestRender(focusId),
      onCreate: typeof this.#callbacks[GlossaryTab.#Callback.CreateHook] === 'function'
        ? (payload) => this.#callbacks[GlossaryTab.#Callback.CreateHook](payload)
        : null,
      onUpdate: typeof this.#callbacks[GlossaryTab.#Callback.UpdateHook] === 'function'
        ? (hookId, patch) => this.#callbacks[GlossaryTab.#Callback.UpdateHook](hookId, patch)
        : null,
      onRequestDelete: typeof this.#callbacks[GlossaryTab.#Callback.RequestDeleteHook] === 'function'
        ? (hook) => this.#callbacks[GlossaryTab.#Callback.RequestDeleteHook](hook)
        : null,
      readOnly: this.#inFlashback,
      readOnlyNote: GlossaryTab.#Text.HooksFlashbackPaused,
    });
  }

  /**
   * @param {string} nextQuery
   * @param {string} nextCategory
   * @returns {Promise<void>}
   */
  async #runSearch(nextQuery, nextCategory) {
    const version = this.#campaignVersion;
    this.#loading = true;
    this.#error = GlossaryTab.#Empty;
    this.#requestRender(GlossaryTab.#Ids.SearchInput);
    try {
      await this.#callbacks[GlossaryTab.#Callback.Load]({
        query: nextQuery,
        category: nextCategory.length > 0 ? nextCategory : null,
        after: null,
        append: false,
      });
      if (version !== this.#campaignVersion) {
        return;
      }
    } catch (searchError) {
      if (version !== this.#campaignVersion) {
        return;
      }
      this.#error = ErrorText.of(searchError);
    } finally {
      if (version === this.#campaignVersion) {
        this.#loading = false;
        this.#requestRender(GlossaryTab.#Ids.SearchInput);
      }
    }
  }

  /**
   * @param {{term: string, category?: string, aliases?: ReadonlyArray<string>, definition?: string, deepNotes?: string, knowledgeDomains?: ReadonlyArray<string>, knownBy?: ReadonlyArray<string>, secretNotes?: string, alwaysActive?: boolean, worldDefaultHeading?: string | null}} entry
   * @returns {{payload: {term: string, category: string, aliases: Array<string>, definition: string, deepNotes: string, knowledgeDomains: Array<string>, knownBy: Array<string>, secretNotes: string, alwaysActive: boolean, worldDefaultHeading: string | null} | null, error: string | null}}
   */
  #buildEntryPayload(entry) {
    const defCheck = GlossaryTab.validateMultilineText(entry.definition, {
      required: false,
      maxLength: GlossaryTab.Limits.MaxDefinitionLength,
      requiredError: GlossaryTab.#Empty,
      tooLongError: GlossaryTab.#Errors.DefinitionTooLong,
      forbiddenError: GlossaryTab.#Errors.DefinitionForbidden,
    });
    if (defCheck.error !== null) {
      return { payload: null, error: defCheck.error };
    }
    const deepCheck = GlossaryTab.validateMultilineText(entry.deepNotes, {
      required: false,
      maxLength: GlossaryTab.Limits.MaxDeepNotesLength,
      requiredError: GlossaryTab.#Empty,
      tooLongError: GlossaryTab.#Errors.DeepNotesTooLong,
      forbiddenError: GlossaryTab.#Errors.DeepNotesForbidden,
    });
    if (deepCheck.error !== null) {
      return { payload: null, error: deepCheck.error };
    }
    const secretCheck = GlossaryTab.validateMultilineText(entry.secretNotes, {
      required: false,
      maxLength: GlossaryTab.Limits.MaxSecretNotesLength,
      requiredError: GlossaryTab.#Empty,
      tooLongError: GlossaryTab.#Errors.SecretNotesTooLong,
      forbiddenError: GlossaryTab.#Errors.SecretNotesForbidden,
    });
    if (secretCheck.error !== null) {
      return { payload: null, error: secretCheck.error };
    }
    if (
      defCheck.value.length === GlossaryTab.#SaveTemplateLimits.Zero &&
      deepCheck.value.length === GlossaryTab.#SaveTemplateLimits.Zero &&
      secretCheck.value.length === GlossaryTab.#SaveTemplateLimits.Zero
    ) {
      return { payload: null, error: GlossaryTab.#Errors.ContentRequired };
    }
    const domainsCheck = GlossaryTab.parseKnowledgeDomains(entry.knowledgeDomains);
    if (domainsCheck.error !== null) {
      return { payload: null, error: domainsCheck.error };
    }
    const knownByCheck = GlossaryTab.validateKnownBy(entry.knownBy);
    if (knownByCheck.error !== null) {
      return { payload: null, error: knownByCheck.error };
    }
    return {
      payload: {
        term: entry.term,
        category: GlossaryTab.normalizeCategory(entry.category),
        aliases: Array.isArray(entry.aliases) ? entry.aliases : [],
        definition: defCheck.value,
        deepNotes: deepCheck.value,
        knowledgeDomains: domainsCheck.domains,
        knownBy: knownByCheck.knownBy,
        secretNotes: secretCheck.value,
        alwaysActive: Boolean(entry.alwaysActive),
        worldDefaultHeading: entry.worldDefaultHeading || null,
      },
      error: null,
    };
  }

  /**
   * @param {HTMLElement} card
   * @param {{term: string, category?: string, aliases?: ReadonlyArray<string>, definition?: string, deepNotes?: string, knowledgeDomains?: ReadonlyArray<string>, knownBy?: ReadonlyArray<string>, secretNotes?: string, alwaysActive?: boolean, worldDefaultHeading?: string | null}} entry
   * @returns {void}
   */
  #populateEntryCardContent(card, entry) {
    const headRow = this.#documentRef.createElement(GlossaryTab.#Tag.Div);
    headRow.className = GlossaryTab.#Css.CardRow;
    const termEl = this.#documentRef.createElement(GlossaryTab.#Tag.Span);
    termEl.className = GlossaryTab.#Css.CardTitle;
    termEl.textContent = entry.term;

    const categoryBadge = this.#documentRef.createElement(GlossaryTab.#Tag.Span);
    categoryBadge.className = GlossaryTab.#Css.PillDefault;
    categoryBadge.textContent = GlossaryTab.categoryLabel(entry.category);

    const badge = this.#documentRef.createElement(GlossaryTab.#Tag.Span);
    badge.className = entry.alwaysActive ? GlossaryTab.#Css.PillSuccess : GlossaryTab.#Css.PillDefault;
    badge.textContent = entry.alwaysActive
      ? GlossaryTab.#Text.AlwaysBadge
      : GlossaryTab.#Text.OnMentionBadge;
    headRow.append(termEl, categoryBadge, badge);
    const headingLabel = WorldDefaultChoices.headingLabel(this.#worldDefaultSets, entry.worldDefaultHeading);
    if (headingLabel !== null) {
      const headingPill = this.#documentRef.createElement(GlossaryTab.#Tag.Span);
      headingPill.className = GlossaryTab.#Css.PillDefault;
      headingPill.textContent = headingLabel;
      headRow.append(headingPill);
    }
    card.append(headRow);

    if (Array.isArray(entry.aliases) && entry.aliases.length > 0) {
      card.append(this.#buildMeta(`${GlossaryTab.#Text.AliasesPrefix}${entry.aliases.join(GlossaryTab.#JoinSeparator)}`));
    }

    if (Array.isArray(entry.knowledgeDomains) && entry.knowledgeDomains.length > GlossaryTab.#SaveTemplateLimits.Zero) {
      card.append(
        this.#buildMeta(
          `${GlossaryTab.#Text.KnowledgeDomainsDisplayPrefix}${entry.knowledgeDomains.join(GlossaryTab.#JoinSeparator)}`,
        ),
      );
    }

    if (Array.isArray(entry.knownBy) && entry.knownBy.length > GlossaryTab.#SaveTemplateLimits.Zero) {
      const nameById = new Map(this.#characters.map((member) => [member.id, member.name]));
      const knowerLabels = entry.knownBy.map((knowerId) => nameById.get(knowerId) ?? knowerId);
      card.append(
        this.#buildMeta(`${GlossaryTab.#Text.KnownByDisplayPrefix}${knowerLabels.join(GlossaryTab.#JoinSeparator)}`),
      );
    }

    const defText = typeof entry.definition === GlossaryTab.#SaveTemplateLimits.StringType
      ? entry.definition.trim()
      : GlossaryTab.#Empty;
    if (defText.length > GlossaryTab.#SaveTemplateLimits.Zero) {
      const defEl = this.#documentRef.createElement(GlossaryTab.#Tag.Paragraph);
      defEl.className = GlossaryTab.#Css.Copy;
      defEl.textContent = defText;
      card.append(defEl);
    }

    const deepText = typeof entry.deepNotes === GlossaryTab.#SaveTemplateLimits.StringType
      ? entry.deepNotes.trim()
      : GlossaryTab.#Empty;
    if (deepText.length > GlossaryTab.#SaveTemplateLimits.Zero) {
      const deepEl = this.#documentRef.createElement(GlossaryTab.#Tag.Paragraph);
      deepEl.className = GlossaryTab.#Css.Copy;
      deepEl.textContent = `${GlossaryTab.#Text.DeepDisplayPrefix}${deepText}`;
      card.append(deepEl);
    }

    const secretText = typeof entry.secretNotes === GlossaryTab.#SaveTemplateLimits.StringType
      ? entry.secretNotes.trim()
      : GlossaryTab.#Empty;
    if (secretText.length > GlossaryTab.#SaveTemplateLimits.Zero) {
      const secretEl = this.#documentRef.createElement(GlossaryTab.#Tag.Paragraph);
      secretEl.className = GlossaryTab.#Css.Copy;
      secretEl.textContent = `${GlossaryTab.#Text.SecretDisplayPrefix}${secretText}`;
      card.append(secretEl);
    }
  }

  /**
   * @param {{formId: string, formClass: string, termId: string, categoryId: string, aliasesId: string, definitionId: string, deepNotesId: string, knowledgeDomainsId: string, knownByIdPrefix: string, secretNotesId: string, alwaysId: string, headingId: string, resetEntry?: {id: string, worldDefaultHeading?: string | null} | null, draft: {term: string, category: string, aliasesText: string, definition: string, deepNotes: string, knowledgeDomainsText: string, knownBy: Array<string>, secretNotes: string, alwaysActive: boolean, worldDefaultHeading: string, resetVariantKey: string}, busy: boolean, error: string, onDismissError?: (() => void) | null, onCancel: () => void, onSubmit: () => Promise<void>}} options
   * @returns {HTMLFormElement}
   */
  #buildEntryForm({
    formId,
    formClass,
    termId,
    categoryId,
    aliasesId,
    definitionId,
    deepNotesId,
    knowledgeDomainsId,
    knownByIdPrefix,
    secretNotesId,
    alwaysId,
    headingId,
    resetEntry = null,
    draft,
    busy,
    error,
    onDismissError = null,
    onCancel,
    onSubmit,
  }) {
    const form = this.#documentRef.createElement(GlossaryTab.#Tag.Form);
    form.id = formId;
    form.className = formClass;
    form.noValidate = true;

    const termInput = this.#documentRef.createElement(GlossaryTab.#Tag.Input);
    termInput.id = termId;
    termInput.type = GlossaryTab.#InputType.Text;
    termInput.className = GlossaryTab.#Css.FieldControl;
    termInput.required = true;
    termInput.setAttribute(GlossaryTab.#Attribute.AriaRequired, GlossaryTab.#Attribute.True);
    termInput.maxLength = GlossaryTab.#MaxTermLength;
    termInput.placeholder = GlossaryTab.#Text.TermPlaceholder;
    termInput.value = draft.term;
    termInput.disabled = busy;
    termInput.addEventListener(GlossaryTab.#Event.Input, () => {
      draft.term = termInput.value;
    });
    form.append(this.#buildField(GlossaryTab.#Text.TermLabel, termInput, { required: true }));

    const categorySelect = GlossaryTab.#buildSelect(this.#documentRef, {
      id: categoryId,
      options: GlossaryTab.LoreCategoryOptions,
      value: GlossaryTab.normalizeCategory(draft.category),
      disabled: busy,
      onChange: (nextCategory) => {
        draft.category = nextCategory;
      },
    });
    form.append(this.#buildField(GlossaryTab.#Text.CategoryLabel, categorySelect));

    if (this.#worldDefaultSets !== null) {
      const headingChoices = WorldDefaultChoices.headingOptions(this.#worldDefaultSets);
      const headingOptions = [{ value: GlossaryTab.#Empty, label: GlossaryTab.#Text.NoHeading }, ...headingChoices];
      if (!headingOptions.some((option) => option.value === draft.worldDefaultHeading)) {
        headingOptions.push({ value: draft.worldDefaultHeading, label: draft.worldDefaultHeading });
      }
      const headingSelect = GlossaryTab.#buildSelect(this.#documentRef, {
        id: headingId,
        options: headingOptions,
        value: draft.worldDefaultHeading,
        disabled: busy,
        onChange: (nextHeading) => {
          draft.worldDefaultHeading = nextHeading;
        },
      });
      form.append(this.#buildField(GlossaryTab.#Text.HeadingLabel, headingSelect));
    }

    const aliasesInput = this.#documentRef.createElement(GlossaryTab.#Tag.Input);
    aliasesInput.id = aliasesId;
    aliasesInput.type = GlossaryTab.#InputType.Text;
    aliasesInput.className = GlossaryTab.#Css.FieldControl;
    aliasesInput.placeholder = GlossaryTab.#Text.AliasesPlaceholder;
    aliasesInput.value = draft.aliasesText;
    aliasesInput.disabled = busy;
    aliasesInput.addEventListener(GlossaryTab.#Event.Input, () => {
      draft.aliasesText = aliasesInput.value;
    });
    form.append(this.#buildField(GlossaryTab.#Text.AliasesLabel, aliasesInput));

    const definitionArea = this.#documentRef.createElement(GlossaryTab.#Tag.Textarea);
    definitionArea.id = definitionId;
    definitionArea.className = GlossaryTab.#Css.FieldControl;
    definitionArea.rows = GlossaryTab.#DefinitionRows;
    definitionArea.maxLength = GlossaryTab.Limits.MaxDefinitionLength;
    definitionArea.placeholder = GlossaryTab.#Text.DefinitionPlaceholder;
    definitionArea.value = draft.definition;
    definitionArea.disabled = busy;
    definitionArea.addEventListener(GlossaryTab.#Event.Input, () => {
      draft.definition = definitionArea.value;
    });
    form.append(this.#buildField(GlossaryTab.#Text.DefinitionLabel, definitionArea));

    const deepNotesArea = this.#documentRef.createElement(GlossaryTab.#Tag.Textarea);
    deepNotesArea.id = deepNotesId;
    deepNotesArea.className = GlossaryTab.#Css.FieldControl;
    deepNotesArea.rows = GlossaryTab.#SecretNotesRows;
    deepNotesArea.maxLength = GlossaryTab.Limits.MaxDeepNotesLength;
    deepNotesArea.placeholder = GlossaryTab.#Text.DeepNotesPlaceholder;
    deepNotesArea.value = draft.deepNotes;
    deepNotesArea.disabled = busy;
    deepNotesArea.addEventListener(GlossaryTab.#Event.Input, () => {
      draft.deepNotes = deepNotesArea.value;
    });
    form.append(this.#buildField(GlossaryTab.#Text.DeepNotesLabel, deepNotesArea));

    const domainsInput = this.#documentRef.createElement(GlossaryTab.#Tag.Input);
    domainsInput.id = knowledgeDomainsId;
    domainsInput.type = GlossaryTab.#InputType.Text;
    domainsInput.className = GlossaryTab.#Css.FieldControl;
    domainsInput.placeholder = GlossaryTab.#Text.KnowledgeDomainsPlaceholder;
    domainsInput.value = draft.knowledgeDomainsText;
    domainsInput.disabled = busy;
    domainsInput.addEventListener(GlossaryTab.#Event.Input, () => {
      draft.knowledgeDomainsText = domainsInput.value;
    });
    form.append(this.#buildField(GlossaryTab.#Text.KnowledgeDomainsLabel, domainsInput));

    const castKnowers = this.#characters.filter((member) => !member.isPlayer);
    const activeKnowerIds = new Set(castKnowers.map((member) => member.id));
    const staleKnowers = (Array.isArray(draft.knownBy) ? draft.knownBy : [])
      .filter((knowerId) => (
        typeof knowerId === GlossaryTab.#SaveTemplateLimits.StringType &&
        knowerId.trim().length > GlossaryTab.#SaveTemplateLimits.Zero &&
        !activeKnowerIds.has(knowerId)
      ))
      .map((staleId) => ({
        id: staleId,
        label: `${staleId}${GlossaryTab.#Text.RemovedKnowerSuffix}`,
      }));
    const knowerChoices = [
      ...castKnowers.map((member) => ({ id: member.id, label: member.name })),
      ...staleKnowers,
    ];
    if (knowerChoices.length > GlossaryTab.#SaveTemplateLimits.Zero) {
      const knownByGroup = this.#documentRef.createElement(GlossaryTab.#Tag.Div);
      knownByGroup.className = GlossaryTab.#Css.FieldGroup;
      const knownByLabel = this.#documentRef.createElement(GlossaryTab.#Tag.Span);
      knownByLabel.className = GlossaryTab.#Css.FieldLabel;
      knownByLabel.textContent = GlossaryTab.#Text.KnownByLabel;
      const knownByGrid = this.#documentRef.createElement(GlossaryTab.#Tag.Div);
      knownByGrid.className = GlossaryTab.#Css.CheckboxGrid;
      const selectedSet = new Set(Array.isArray(draft.knownBy) ? draft.knownBy : []);
      for (const knowerChoice of knowerChoices) {
        const knowerRow = this.#documentRef.createElement(GlossaryTab.#Tag.Label);
        knowerRow.className = GlossaryTab.#Css.CheckboxRow;
        const knowerCheck = this.#documentRef.createElement(GlossaryTab.#Tag.Input);
        knowerCheck.id = `${knownByIdPrefix}${knowerChoice.id}`;
        knowerCheck.type = GlossaryTab.#InputType.Checkbox;
        knowerCheck.checked = selectedSet.has(knowerChoice.id);
        knowerCheck.disabled = busy;
        knowerCheck.addEventListener(GlossaryTab.#Event.Change, () => {
          const currentKnown = Array.isArray(draft.knownBy) ? draft.knownBy : [];
          if (knowerCheck.checked) {
            if (!currentKnown.includes(knowerChoice.id)) {
              draft.knownBy = [...currentKnown, knowerChoice.id];
            }
          } else {
            draft.knownBy = currentKnown.filter((existingId) => existingId !== knowerChoice.id);
          }
        });
        const knowerName = this.#documentRef.createElement(GlossaryTab.#Tag.Span);
        knowerName.textContent = knowerChoice.label;
        knowerRow.append(knowerCheck, knowerName);
        knownByGrid.append(knowerRow);
      }
      knownByGroup.append(knownByLabel, knownByGrid);
      form.append(knownByGroup);
    }

    const secretArea = this.#documentRef.createElement(GlossaryTab.#Tag.Textarea);
    secretArea.id = secretNotesId;
    secretArea.className = GlossaryTab.#Css.FieldControl;
    secretArea.rows = GlossaryTab.#SecretNotesRows;
    secretArea.maxLength = GlossaryTab.Limits.MaxSecretNotesLength;
    secretArea.placeholder = GlossaryTab.#Text.SecretNotesPlaceholder;
    secretArea.value = draft.secretNotes;
    secretArea.disabled = busy;
    secretArea.addEventListener(GlossaryTab.#Event.Input, () => {
      draft.secretNotes = secretArea.value;
    });
    form.append(this.#buildField(GlossaryTab.#Text.SecretNotesLabel, secretArea));

    const alwaysRow = this.#documentRef.createElement(GlossaryTab.#Tag.Label);
    alwaysRow.className = GlossaryTab.#Css.CheckboxRow;
    const alwaysCheck = this.#documentRef.createElement(GlossaryTab.#Tag.Input);
    alwaysCheck.id = alwaysId;
    alwaysCheck.type = GlossaryTab.#InputType.Checkbox;
    alwaysCheck.checked = draft.alwaysActive;
    alwaysCheck.disabled = busy;
    alwaysCheck.addEventListener(GlossaryTab.#Event.Change, () => {
      draft.alwaysActive = alwaysCheck.checked;
    });
    const alwaysLabel = this.#documentRef.createElement(GlossaryTab.#Tag.Span);
    alwaysLabel.textContent = GlossaryTab.#Text.AlwaysLabel;
    alwaysRow.append(alwaysCheck, alwaysLabel);
    form.append(alwaysRow);

    if (error.length > 0) {
      form.append(this.#buildAlert(error, GlossaryTab.#Css.AlertDanger, true, onDismissError));
    }

    const actions = this.#documentRef.createElement(GlossaryTab.#Tag.Div);
    actions.className = GlossaryTab.#Css.Actions;
    const resetHeading = resetEntry === null
      ? null
      : WorldDefaultChoices.setHeading(
        this.#worldDefaultSets,
        this.#worldDefault,
        resetEntry.worldDefaultHeading,
        this.#worldDefaultExplicit,
      );
    if (resetHeading !== null) {
      const variants = WorldDefaultChoices.variantOptions(resetHeading);
      let variantKey = null;
      if (variants.length > GlossaryTab.#SaveTemplateLimits.Zero) {
        variantKey = draft.resetVariantKey || variants[GlossaryTab.#SaveTemplateLimits.Zero].value;
        actions.append(
          GlossaryTab.#buildSelect(this.#documentRef, {
            id: `${GlossaryTab.#Ids.ResetVariantPrefix}${resetEntry.id}`,
            className: GlossaryTab.#Css.InlineSelect,
            options: variants,
            value: variantKey,
            disabled: busy,
            ariaLabel: GlossaryTab.#Text.ResetVariantLabel,
            onChange: (nextVariantKey) => {
              draft.resetVariantKey = nextVariantKey;
              variantKey = nextVariantKey;
            },
          }),
        );
      }
      actions.append(
        this.#buildButton(GlossaryTab.#Text.ResetToDefault, {
          id: `${GlossaryTab.#Ids.ResetDefaultPrefix}${resetEntry.id}`,
          variant: GlossaryTab.#Variant.Secondary,
          compact: true,
          disabled: busy,
          onClick: () => {
            this.#callbacks[GlossaryTab.#Callback.RequestReset](resetEntry, variantKey);
          },
        }),
      );
    }
    actions.append(
      this.#buildButton(GlossaryTab.#Text.Cancel, {
        variant: GlossaryTab.#Variant.Secondary,
        compact: true,
        disabled: busy,
        onClick: onCancel,
      }),
      this.#buildButton(GlossaryTab.#Text.Save, {
        variant: GlossaryTab.#Variant.Primary,
        compact: true,
        type: GlossaryTab.#InputType.Submit,
        busy,
        busyLabel: GlossaryTab.#Text.Saving,
      }),
    );
    form.append(actions);

    form.addEventListener(GlossaryTab.#Event.Submit, async (event) => {
      event.preventDefault();
      await onSubmit();
    });
    return form;
  }

  /**
   * @param {{term: string, category: string, aliasesText: string, definition: string, deepNotes: string, knowledgeDomainsText: string, knownBy: Array<string>, secretNotes: string, alwaysActive: boolean, worldDefaultHeading: string}} draft
   * @returns {{payload: {term: string, category: string, aliases: Array<string>, definition: string, deepNotes: string, knowledgeDomains: Array<string>, knownBy: Array<string>, secretNotes: string, alwaysActive: boolean, worldDefaultHeading: string | null} | null, error: string | null}}
   */
  #validateDraft(draft) {
    if (GlossaryTab.#ForbiddenPattern.test(draft.term)) {
      return { payload: null, error: GlossaryTab.#Errors.TermForbidden };
    }
    const term = draft.term.trim();
    if (term.length === 0) {
      return { payload: null, error: GlossaryTab.#Errors.TermRequired };
    }
    if (Array.from(term).length > GlossaryTab.#MaxTermLength) {
      return { payload: null, error: GlossaryTab.#Errors.TermTooLong };
    }

    if (GlossaryTab.#ForbiddenPattern.test(draft.aliasesText)) {
      return { payload: null, error: GlossaryTab.#Errors.AliasForbidden };
    }
    const aliases = draft.aliasesText
      .split(GlossaryTab.#CommaSeparator)
      .map((item) => item.trim())
      .filter((item) => item.length > 0);
    if (aliases.length > GlossaryTab.#MaxAliases) {
      return { payload: null, error: GlossaryTab.#Errors.TooManyAliases };
    }
    for (const aliasItem of aliases) {
      if (Array.from(aliasItem).length > GlossaryTab.#MaxTermLength) {
        return { payload: null, error: GlossaryTab.#Errors.AliasTooLong };
      }
    }

    const defCheck = GlossaryTab.validateMultilineText(draft.definition, {
      required: false,
      maxLength: GlossaryTab.Limits.MaxDefinitionLength,
      requiredError: GlossaryTab.#Empty,
      tooLongError: GlossaryTab.#Errors.DefinitionTooLong,
      forbiddenError: GlossaryTab.#Errors.DefinitionForbidden,
    });
    if (defCheck.error !== null) {
      return { payload: null, error: defCheck.error };
    }

    const deepCheck = GlossaryTab.validateMultilineText(draft.deepNotes, {
      required: false,
      maxLength: GlossaryTab.Limits.MaxDeepNotesLength,
      requiredError: GlossaryTab.#Empty,
      tooLongError: GlossaryTab.#Errors.DeepNotesTooLong,
      forbiddenError: GlossaryTab.#Errors.DeepNotesForbidden,
    });
    if (deepCheck.error !== null) {
      return { payload: null, error: deepCheck.error };
    }

    const secretCheck = GlossaryTab.validateMultilineText(draft.secretNotes, {
      required: false,
      maxLength: GlossaryTab.Limits.MaxSecretNotesLength,
      requiredError: GlossaryTab.#Empty,
      tooLongError: GlossaryTab.#Errors.SecretNotesTooLong,
      forbiddenError: GlossaryTab.#Errors.SecretNotesForbidden,
    });
    if (secretCheck.error !== null) {
      return { payload: null, error: secretCheck.error };
    }

    if (
      defCheck.value.length === GlossaryTab.#SaveTemplateLimits.Zero &&
      deepCheck.value.length === GlossaryTab.#SaveTemplateLimits.Zero &&
      secretCheck.value.length === GlossaryTab.#SaveTemplateLimits.Zero
    ) {
      return { payload: null, error: GlossaryTab.#Errors.ContentRequired };
    }

    const domainsCheck = GlossaryTab.parseKnowledgeDomains(draft.knowledgeDomainsText);
    if (domainsCheck.error !== null) {
      return { payload: null, error: domainsCheck.error };
    }

    const knownByCheck = GlossaryTab.validateKnownBy(draft.knownBy);
    if (knownByCheck.error !== null) {
      return { payload: null, error: knownByCheck.error };
    }

    return {
      payload: {
        term,
        category: GlossaryTab.normalizeCategory(draft.category),
        aliases,
        definition: defCheck.value,
        deepNotes: deepCheck.value,
        knowledgeDomains: domainsCheck.domains,
        knownBy: knownByCheck.knownBy,
        secretNotes: secretCheck.value,
        alwaysActive: Boolean(draft.alwaysActive),
        worldDefaultHeading: draft.worldDefaultHeading || null,
      },
      error: null,
    };
  }

  /**
   * @param {string} labelText
   * @param {HTMLElement} controlElement
   * @param {{required?: boolean}} [options]
   * @returns {HTMLElement}
   */
  #buildField(labelText, controlElement, { required = false } = {}) {
    return GlossaryTab.#buildFieldElement(this.#documentRef, labelText, controlElement, { required });
  }

  /**
   * @param {string} text
   * @returns {HTMLElement}
   */
  #buildMeta(text) {
    const meta = this.#documentRef.createElement(GlossaryTab.#Tag.Div);
    meta.className = GlossaryTab.#Css.Meta;
    meta.textContent = text;
    return meta;
  }

  /**
   * @param {string} text
   * @param {string} className
   * @param {boolean} isAlertRole
   * @param {(() => void) | null} [onDismiss]
   * @returns {HTMLElement}
   */
  #buildAlert(text, className, isAlertRole, onDismiss = null) {
    return GlossaryTab.#buildAlertElement(this.#documentRef, text, className, isAlertRole, onDismiss);
  }

  /**
   * @param {string} label
   * @param {{id?: string, variant?: string, compact?: boolean, type?: 'button' | 'submit', busy?: boolean, busyLabel?: string, disabled?: boolean, onClick?: (() => void | Promise<void>) | null}} [options]
   * @returns {HTMLButtonElement}
   */
  #buildButton(label, options = {}) {
    return GlossaryTab.#buildButtonElement(this.#documentRef, label, options);
  }
}
