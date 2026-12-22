import { AlertBanner } from './AlertBanner.mjs';
import { BuilderDraftState } from './BuilderDraftState.mjs';
import { CollapsibleSection } from './CollapsibleSection.mjs';
import { ErrorText } from './ErrorText.mjs';
import { FocusKeeper } from './FocusKeeper.mjs';
import { RelationshipsSection } from './RelationshipsSection.mjs';

export class CharacterTemplateEditor {
  static Settings = Object.freeze({
    Empty: '',
    Space: ' ',
    Zero: 0,
    One: 1,
    Two: 2,
    MaxLabelLength: 120,
    MaxNameLength: 60,
    MaxAliases: 20,
    MaxAliasLength: 60,
    MaxInitialsLength: 4,
    MaxLorebookEntries: 40,
    MaxLorebookAboutLength: 60,
    MaxLorebookTextLength: 500,
    WorldOptionsLimit: 50,
    TextareaRows: 3,
    SpeechExamplesRows: 4,
    AiContextRows: 2,
    CommaSeparator: ',',
    JoinSeparator: ', ',
    ColonSpace: ': ',
    NewlineChar: '\n',
    NewlineSplitPattern: /\r?\n/,
    WhitespacePattern: /\s+/g,
    NfcForm: 'NFC',
    PlainApostrophe: "'",
    FirstCapture: '$1',
    NarratorMarksPattern: /[“”"*`#]/g,
    HonorificSuffixPattern: /[-‐‑‒–—−－](?:san|kun|chan|sama)(?![\p{L}\p{N}])/gu,
    ApostrophesPattern: /[’‘´ʼ]/g,
    FullStopsPattern: /\./g,
    WrappingQuotesPattern: /^'\s*(.*?)\s*'$/,
    LeadingThePattern: /^the /,
    SingleLineForbiddenPattern: /[\p{Cc}\u2028\u2029<>]/u,
    VisibleCharPattern: /[\p{L}\p{N}\p{P}\p{S}]/u,
    AboutNameCharPattern: /[\p{L}\p{N}]/u,
    AbortErrorName: 'AbortError',
    LorebookSectionKey: 'initial_lorebook',
    RelationshipsSectionKey: 'preset_relationships',
    LegacyRelationshipKind: 'relationship',
    ScrollSelector: '.character-template-editor',
    DefaultAvatarToken: 'slate',
    DefaultInitials: 'CH',
    FallbackInitials: '?',
    SpeechExampleField: 'speechExample',
    ReservedNarrator: 'narrator',
    ValueType: Object.freeze({
      String: 'string',
      Object: 'object',
      Function: 'function',
      Undefined: 'undefined',
    }),
    Role: Object.freeze({
      Player: 'player',
      Cast: 'cast',
    }),
    RoleOptions: Object.freeze([
      Object.freeze({ value: 'player', label: 'Player Persona' }),
      Object.freeze({ value: 'cast', label: 'Cast Card' }),
    ]),
    Tier: Object.freeze({
      Main: 'main',
      Recurring: 'recurring',
    }),
    TierOptions: Object.freeze([
      Object.freeze({ value: 'main', label: 'Main' }),
      Object.freeze({ value: 'recurring', label: 'Recurring' }),
    ]),
    AvatarTokens: Object.freeze([
      Object.freeze({ value: 'sage', label: 'Sage' }),
      Object.freeze({ value: 'rose', label: 'Rose' }),
      Object.freeze({ value: 'amber', label: 'Amber' }),
      Object.freeze({ value: 'slate', label: 'Slate' }),
      Object.freeze({ value: 'plum', label: 'Plum' }),
      Object.freeze({ value: 'teal', label: 'Teal' }),
      Object.freeze({ value: 'indigo', label: 'Indigo' }),
      Object.freeze({ value: 'coral', label: 'Coral' }),
    ]),
    ValidAvatarTokens: new Set(['sage', 'rose', 'amber', 'slate', 'plum', 'teal', 'indigo', 'coral']),
    LorebookKind: Object.freeze({
      Status: 'status',
      Knowledge: 'knowledge',
    }),
    LorebookKindOptions: Object.freeze([
      Object.freeze({ value: 'status', label: 'Status' }),
      Object.freeze({ value: 'knowledge', label: 'Knowledge' }),
      Object.freeze({ value: 'want', label: 'Want' }),
      Object.freeze({ value: 'belief', label: 'Belief' }),
      Object.freeze({ value: 'like', label: 'Like' }),
      Object.freeze({ value: 'dislike', label: 'Dislike' }),
      Object.freeze({ value: 'sexual_preference', label: 'Sexual preference' }),
      Object.freeze({ value: 'trait', label: 'Trait' }),
      Object.freeze({ value: 'habit', label: 'Habit' }),
      Object.freeze({ value: 'ability', label: 'Ability' }),
      Object.freeze({ value: 'other', label: 'Other' }),
    ]),
    ValidLorebookKinds: new Set([
      'status',
      'knowledge',
      'want',
      'belief',
      'like',
      'dislike',
      'sexual_preference',
      'trait',
      'habit',
      'ability',
      'other',
    ]),
    CardGroups: Object.freeze([
      Object.freeze({
        key: 'appearance',
        title: 'Appearance',
        hasSpeechExamples: false,
        fields: Object.freeze([
          Object.freeze({ name: 'age', label: 'Age', single: true }),
          Object.freeze({ name: 'hair', label: 'Hair', single: true }),
          Object.freeze({ name: 'eyes', label: 'Eyes', single: true }),
          Object.freeze({ name: 'height', label: 'Height', single: true }),
          Object.freeze({ name: 'body', label: 'Body', single: false }),
          Object.freeze({ name: 'face', label: 'Face', single: false }),
          Object.freeze({ name: 'features', label: 'Distinguishing features', single: false }),
        ]),
      }),
      Object.freeze({
        key: 'personality',
        title: 'Personality & Preferences',
        hasSpeechExamples: false,
        fields: Object.freeze([
          Object.freeze({ name: 'personalitySummary', label: 'Personality summary', single: false }),
          Object.freeze({ name: 'traits', label: 'Traits', single: false }),
          Object.freeze({ name: 'habits', label: 'Habits', single: false }),
          Object.freeze({ name: 'behavior', label: 'Behavior', single: false }),
          Object.freeze({ name: 'likes', label: 'Likes', single: false }),
          Object.freeze({ name: 'dislikes', label: 'Dislikes', single: false }),
        ]),
      }),
      Object.freeze({
        key: 'sexuality',
        title: 'Sexuality & Boundaries',
        hasSpeechExamples: false,
        fields: Object.freeze([
          Object.freeze({ name: 'sexualityOrientation', label: 'Orientation', single: false }),
          Object.freeze({ name: 'sexualityKinks', label: 'Kinks', single: false }),
          Object.freeze({ name: 'sexualityLikes', label: 'Sexual likes', single: false }),
          Object.freeze({ name: 'sexualityDislikes', label: 'Sexual dislikes', single: false }),
        ]),
      }),
      Object.freeze({
        key: 'voice',
        title: 'Voice & Speech Examples',
        hasSpeechExamples: true,
        fields: Object.freeze([
          Object.freeze({ name: 'speakingStyle', label: 'Speaking style', single: false }),
          Object.freeze({ name: 'speakingQuirks', label: 'Speech quirks', single: false }),
        ]),
      }),
      Object.freeze({
        key: 'scenario',
        title: 'Scenario & Notes',
        hasSpeechExamples: false,
        fields: Object.freeze([
          Object.freeze({ name: 'scenario', label: 'Scenario', single: false }),
          Object.freeze({ name: 'characterNote', label: 'Character note', single: false }),
        ]),
      }),
    ]),
    BannerLevel: Object.freeze({
      Info: 'info',
      Success: 'success',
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
      Paragraph: 'p',
      Span: 'span',
      Img: 'img',
      Label: 'label',
      Input: 'input',
      Textarea: 'textarea',
      Select: 'select',
      Option: 'option',
      Button: 'button',
    }),
    InputType: Object.freeze({
      Text: 'text',
      Button: 'button',
    }),
    Event: Object.freeze({
      Click: 'click',
      Input: 'input',
      Change: 'change',
      Error: 'error',
    }),
    Attr: Object.freeze({
      For: 'for',
      AriaHidden: 'aria-hidden',
      AriaRequired: 'aria-required',
      AriaInvalid: 'aria-invalid',
      True: 'true',
    }),
    Ids: Object.freeze({
      Root: 'character-template-editor',
      BackBtn: 'ct-editor-back-btn',
      DuplicateBtn: 'ct-editor-duplicate-btn',
      DeleteBtn: 'ct-editor-delete-btn',
      CancelBtn: 'ct-editor-cancel-btn',
      SaveBtn: 'ct-editor-save-btn',
      EditPortraitBtn: 'ct-edit-portrait-btn',
      RoleSelect: 'ct-role-select',
      LabelInput: 'ct-label-input',
      NameInput: 'ct-name-input',
      AliasesInput: 'ct-aliases-input',
      TierSelect: 'ct-tier-select',
      AvatarTokenSelect: 'ct-avatar-token-select',
      InitialsInput: 'ct-initials-input',
      AiToggleBtn: 'ct-ai-toggle-btn',
      AiWorldSelect: 'ct-ai-world-select',
      AiContextInput: 'ct-ai-context-input',
      AiConceptInput: 'ct-ai-concept-input',
      AiCancelBtn: 'ct-ai-cancel-btn',
      AiGenerateBtn: 'ct-ai-generate-btn',
      CardFieldPrefix: 'ct-card-',
      RegenBtnPrefix: 'ct-regen-',
      SpeechExamplesInput: 'ct-card-speechExamples',
      LorebookSection: 'ct-lorebook-section',
      AddLorebookBtn: 'ct-add-lorebook-btn',
      LorebookKindPrefix: 'ct-lore-kind-',
      LorebookAboutPrefix: 'ct-lore-about-',
      LorebookTextPrefix: 'ct-lore-text-',
      LorebookRemovePrefix: 'ct-lore-remove-',
      RelationshipsSection: 'ct-relationships-section',
      RelationshipsBody: 'ct-rel-body',
      RelationshipsPrefix: 'ct-rel',
    }),
    Css: Object.freeze({
      Editor: 'template-editor character-template-editor',
      Header: 'template-editor-header',
      HeaderLeft: 'template-editor-header-left',
      HeaderActions: 'template-editor-header-actions',
      Heading: 'template-editor-title',
      Card: 'template-editor-card',
      CardHeader: 'section-header',
      CardTitle: 'section-title',
      PortraitBar: 'ct-portrait-bar',
      PortraitFrame: 'sheet-portrait-frame',
      PortraitImg: 'char-avatar-preview-img',
      PortraitBadgePrefix: 'char-avatar-preview-badge avatar-',
      PortraitMeta: 'ct-portrait-meta',
      GridTwo: 'form-grid-two',
      FieldsGrid: 'ct-fields-grid',
      FieldGroup: 'field-group',
      FieldLabel: 'field-label',
      FieldHeader: 'ct-field-header',
      FieldControl: 'field-control',
      RequiredMarker: 'required-marker',
      AiBar: 'generator-panel ct-ai-bar',
      LorebookList: 'card-list',
      LorebookRow: 'item-card ct-lorebook-row',
      LorebookHead: 'item-card-row',
      ActionsEnd: 'action-row-end',
      ItemMeta: 'item-meta',
      AlertInfo: 'inline-alert',
      AlertSuccess: 'inline-alert is-success',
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
      NewPlayerTitle: 'New Player Persona',
      NewCastTitle: 'New Cast Card',
      EditTitlePrefix: 'Edit: ',
      Duplicate: 'Duplicate',
      Duplicating: 'Duplicating...',
      Delete: 'Delete',
      Cancel: 'Cancel',
      Save: 'Save',
      Saving: 'Saving...',
      IdentityHeading: 'Identity & Portrait',
      EditPortrait: 'Edit Portrait',
      UnsavedPortraitHint: 'Save this template once to upload or generate a portrait.',
      PortraitAltSuffix: ' portrait',
      RoleLabel: 'Role',
      LibraryLabel: 'Library Label',
      LibraryLabelPlaceholder: 'e.g. Harbor Spymaster or Wandering Knight',
      NameLabel: 'In-World Name',
      NamePlaceholder: 'Character name (max 60 chars)',
      AliasesLabel: 'Aliases (comma-separated)',
      AliasesPlaceholder: 'Optional nicknames or titles',
      TierLabel: 'Tier',
      AvatarTokenLabel: 'Avatar Token',
      InitialsLabel: 'Initials',
      InitialsPlaceholder: 'Auto',
      AiToggleShow: 'AI Generation Help',
      AiToggleHide: 'Hide AI Help',
      AiWorldSelectLabel: 'Quick-fill from World Template',
      AiWorldSelectEmpty: 'None (enter setting context below)',
      AiContextLabel: 'Setting / World Context (optional)',
      AiContextPlaceholder: 'Describe the world setting, era, or tone',
      AiConceptLabel: 'Concept / Prompt',
      AiConceptPlaceholder: 'Role, archetype, flaws, or dramatic hook',
      AiGenerateBtn: 'Generate Card',
      AiGenerating: 'Generating...',
      AiRegenBtn: 'AI Regen',
      AiRegenerating: 'Regenerating...',
      SpeechExamplesLabel: 'Speech Examples (one per line)',
      SpeechExamplesPlaceholder: 'Sample lines of dialogue, one per line',
      LorebookTitle: 'Initial Lorebook Entries',
      RelationshipsTitle: 'Preset Relationships',
      AddLorebookEntry: '+ Add Entry',
      NoLorebookEntries: 'No initial lorebook entries yet.',
      LorebookKindLabel: 'Kind',
      LorebookTopicLabel: 'Topic or person (optional)',
      LorebookTopicPlaceholder: 'Optional person, faction, or topic',
      LorebookTextLabel: 'Entry Text',
      LorebookTextPlaceholder: 'Single-line canonical fact (max 500 chars)',
      Remove: 'Remove',
      RequiredStar: '*',
      CountOpen: ' (',
      CountClose: ')',
      FallbackScenarioTitle: 'Standalone Character',
      FallbackScenarioPremise: 'General roleplay setting.',
      SavedSuccess: 'Character template saved.',
      DuplicatedSuccess: 'Character template duplicated.',
      AiGeneratedSuccess: 'Generated character card fields.',
      AiRegenSuccessPrefix: 'Regenerated ',
      AiRegenSuccessSuffix: '.',
      DeleteTitle: 'Delete character template?',
      DeleteMessagePrefix: 'Permanently delete "',
      DeleteMessageSuffix: '"? Campaign characters created from this template will remain untouched.',
      DeleteConfirmLabel: 'Delete Template',
      DeleteBusyLabel: 'Deleting...',
      DiscardTitle: 'Discard unsaved changes?',
      DiscardMessage: 'You have unsaved changes in this character template. Discard them?',
      DiscardConfirmLabel: 'Discard Changes',
      DiscardBusyLabel: 'Discarding...',
      DuplicateDiscardTitle: 'Discard unsaved changes and duplicate?',
      DuplicateDiscardMessage: 'Duplicating will create a copy of the last saved version and discard your unsaved edits. Continue?',
      DuplicateDiscardConfirm: 'Discard & Duplicate',
    }),
    Errors: Object.freeze({
      Options: 'CharacterTemplateEditor options must be a plain object.',
      Container: 'CharacterTemplateEditor container element is required.',
      Api: 'CharacterTemplateEditor api instance is required.',
      ConfirmModal: 'CharacterTemplateEditor confirmModal instance is required.',
      LabelRequired: 'Library label is required.',
      LabelTooLong: 'Library label must be at most 120 characters.',
      LabelForbidden: 'Library label must not contain <, >, or control characters.',
      NameRequired: 'In-world name is required.',
      NameTooLong: 'In-world name must be at most 60 characters.',
      NameForbidden: 'In-world name must not contain <, >, or control characters.',
      NameReserved: 'In-world name "Narrator" is reserved.',
      TooManyAliases: 'Aliases must contain at most 20 items.',
      AliasTooLong: 'Each alias must be at most 60 characters.',
      AliasForbidden: 'Aliases must not contain <, >, or control characters.',
      InitialsTooLong: 'Initials must be at most 4 characters.',
      InitialsForbidden: 'Initials must not contain <, >, or control characters.',
      TooManyLorebook: 'Templates can have at most 40 initial lorebook entries.',
      LorebookAboutTooLong: 'Lorebook About name must be at most 60 characters.',
      LorebookAboutForbidden: 'Lorebook About name must be a single line without <, >, or control characters.',
      LorebookAboutVisible: 'Lorebook About name must contain visible characters.',
      LorebookAboutNeedsName: 'Lorebook About must hold a name.',
      LorebookTextRequired: 'Every lorebook entry must have text.',
      LorebookTextTooLong: 'Lorebook entry text must be at most 500 characters.',
      LorebookTextForbidden: 'Lorebook entry text must be a single line without <, >, or control characters.',
      LorebookTextVisible: 'Lorebook entry text must contain visible characters.',
    }),
  });

  static #TextFieldNames = Object.freeze(
    CharacterTemplateEditor.Settings.CardGroups.flatMap((group) => group.fields.map((field) => field.name)),
  );

  #container;
  #documentRef;
  #api;
  #confirmModal;
  #avatarEditorModal;
  #getCatalog;
  #getSettings;
  #successAutoDismissMs;
  #onBack;
  #onSaved;
  #onDeleted;
  #onDuplicated;
  #onAvatarChanged;

  #templateId = null;
  #role = CharacterTemplateEditor.Settings.Role.Cast;
  #label = CharacterTemplateEditor.Settings.Empty;
  #name = CharacterTemplateEditor.Settings.Empty;
  #aliasesText = CharacterTemplateEditor.Settings.Empty;
  #tier = CharacterTemplateEditor.Settings.Tier.Main;
  #avatarToken = CharacterTemplateEditor.Settings.DefaultAvatarToken;
  #avatarInitials = CharacterTemplateEditor.Settings.Empty;
  #hasAvatar = false;
  #avatarUpdatedAt = null;
  #avatarPrompt = CharacterTemplateEditor.Settings.Empty;
  #card = CharacterTemplateEditor.#emptyCard();
  #speechExamplesText = CharacterTemplateEditor.Settings.Empty;
  #lorebookEntries = [];
  #presetRelationships = [];
  #relationshipsSection = null;
  #initialSnapshot = CharacterTemplateEditor.Settings.Empty;

  #openSections = new Set();
  #invalidFields = new Set();
  #saving = false;
  #duplicating = false;
  #banner = null;
  #bannerAutoDismissCancel = null;

  #aiOpen = false;
  #aiWorldTemplateId = CharacterTemplateEditor.Settings.Empty;
  #aiSettingContext = CharacterTemplateEditor.Settings.Empty;
  #aiConcept = CharacterTemplateEditor.Settings.Empty;
  #aiGenerating = false;
  #aiError = CharacterTemplateEditor.Settings.Empty;
  #aiAbort = null;

  #worldTemplateOptions = [];
  #worldTemplatesAbort = null;

  #regenBusyField = null;
  #regenAbort = null;

  #isOpen = false;
  #openGeneration = CharacterTemplateEditor.Settings.Zero;
  #destroyed = false;

  /**
   * @param {{container: HTMLElement, documentRef?: Document | null, api: object, confirmModal: object, avatarEditorModal?: object | null, getCatalog?: (() => object | null) | null, getSettings?: (() => object | null) | null, successAutoDismissMs?: number, onBack?: (() => void) | null, onSaved?: ((template: object) => void | Promise<void>) | null, onDeleted?: ((templateId: string) => void | Promise<void>) | null, onDuplicated?: ((template: object) => void | Promise<void>) | null, onAvatarChanged?: ((template: object) => void | Promise<void>) | null}} [options]
   * @throws {TypeError}
   */
  constructor(options = {}) {
    const settings = CharacterTemplateEditor.Settings;
    if (options === null || typeof options !== settings.ValueType.Object || Array.isArray(options)) {
      throw new TypeError(settings.Errors.Options);
    }
    const {
      container,
      documentRef = null,
      api,
      confirmModal,
      avatarEditorModal = null,
      getCatalog = null,
      getSettings = null,
      successAutoDismissMs = AlertBanner.DefaultSuccessAutoDismissMs,
      onBack = null,
      onSaved = null,
      onDeleted = null,
      onDuplicated = null,
      onAvatarChanged = null,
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
    this.#avatarEditorModal = avatarEditorModal !== null && typeof avatarEditorModal === settings.ValueType.Object
      ? avatarEditorModal
      : null;
    this.#getCatalog = typeof getCatalog === settings.ValueType.Function ? getCatalog : null;
    this.#getSettings = typeof getSettings === settings.ValueType.Function ? getSettings : null;
    this.#successAutoDismissMs = successAutoDismissMs;
    this.#onBack = typeof onBack === settings.ValueType.Function ? onBack : null;
    this.#onSaved = typeof onSaved === settings.ValueType.Function ? onSaved : null;
    this.#onDeleted = typeof onDeleted === settings.ValueType.Function ? onDeleted : null;
    this.#onDuplicated = typeof onDuplicated === settings.ValueType.Function ? onDuplicated : null;
    this.#onAvatarChanged = typeof onAvatarChanged === settings.ValueType.Function ? onAvatarChanged : null;
  }

  /**
   * @returns {Record<string, string>}
   */
  static #emptyCard() {
    return Object.fromEntries(
      CharacterTemplateEditor.#TextFieldNames.map((fieldName) => [fieldName, CharacterTemplateEditor.Settings.Empty]),
    );
  }

  /**
   * @param {string} name
   * @returns {string}
   */
  static #deriveInitials(name) {
    const settings = CharacterTemplateEditor.Settings;
    const trimmed = name.trim();
    const parts = trimmed.split(settings.WhitespacePattern).filter((part) => part.length > settings.Zero);
    if (parts.length >= settings.Two) {
      const firstChar = Array.from(parts[settings.Zero])[settings.Zero] ?? settings.Empty;
      const secondChar = Array.from(parts[settings.One])[settings.Zero] ?? settings.Empty;
      return `${firstChar}${secondChar}`.toUpperCase() || settings.FallbackInitials;
    }
    const singlePart = parts[settings.Zero] ?? settings.Empty;
    const derived = Array.from(singlePart)
      .slice(settings.Zero, settings.Two)
      .join(settings.Empty)
      .toUpperCase();
    return derived.length > settings.Zero ? derived : settings.FallbackInitials;
  }

  /**
   * @param {object | null} [template]
   * @param {{defaultRole?: string}} [options]
   * @returns {void}
   */
  open(template = null, { defaultRole = CharacterTemplateEditor.Settings.Role.Cast } = {}) {
    const settings = CharacterTemplateEditor.Settings;
    this.#openGeneration += settings.One;
    this.#isOpen = true;
    this.#abortAll();
    this.#clearBanner();
    this.#invalidFields.clear();
    this.#saving = false;
    this.#duplicating = false;
    this.#aiOpen = false;
    this.#aiWorldTemplateId = settings.Empty;
    this.#aiSettingContext = settings.Empty;
    this.#aiConcept = settings.Empty;
    this.#aiGenerating = false;
    this.#aiError = settings.Empty;
    this.#regenBusyField = null;
    this.#openSections.clear();
    this.#hydrateFromTemplate(template, defaultRole);
    void this.#loadWorldTemplateOptions();
    this.#render();
  }

  /**
   * @returns {void}
   */
  close() {
    this.#openGeneration += CharacterTemplateEditor.Settings.One;
    this.#isOpen = false;
    this.#saving = false;
    this.#duplicating = false;
    this.#aiGenerating = false;
    this.#regenBusyField = null;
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
    const settings = CharacterTemplateEditor.Settings;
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
   * @param {string} [defaultRole]
   * @returns {void}
   */
  #hydrateFromTemplate(template, defaultRole = CharacterTemplateEditor.Settings.Role.Cast) {
    const settings = CharacterTemplateEditor.Settings;
    const isExisting = template !== null && typeof template === settings.ValueType.Object;
    this.#templateId = isExisting && typeof template.id === settings.ValueType.String ? template.id : null;
    const normalizedDefaultRole = defaultRole === settings.Role.Player ? settings.Role.Player : settings.Role.Cast;
    const incomingRole = isExisting && template.role === settings.Role.Player
      ? settings.Role.Player
      : (isExisting && template.role === settings.Role.Cast ? settings.Role.Cast : normalizedDefaultRole);
    this.#role = incomingRole;
    this.#label = isExisting && typeof template.label === settings.ValueType.String ? template.label : settings.Empty;
    this.#name = isExisting && typeof template.name === settings.ValueType.String ? template.name : settings.Empty;
    this.#aliasesText = isExisting && Array.isArray(template.aliases)
      ? template.aliases.join(settings.JoinSeparator)
      : settings.Empty;
    this.#tier = incomingRole === settings.Role.Player
      ? settings.Tier.Main
      : (isExisting && template.tier === settings.Tier.Recurring ? settings.Tier.Recurring : settings.Tier.Main);
    this.#avatarToken = isExisting &&
      typeof template.avatarToken === settings.ValueType.String &&
      settings.ValidAvatarTokens.has(template.avatarToken)
      ? template.avatarToken
      : settings.DefaultAvatarToken;
    this.#avatarInitials = isExisting && typeof template.avatarInitials === settings.ValueType.String
      ? template.avatarInitials
      : settings.Empty;
    this.#hasAvatar = isExisting && template.hasAvatar === true;
    this.#avatarUpdatedAt = isExisting && typeof template.avatarUpdatedAt === settings.ValueType.String
      ? template.avatarUpdatedAt
      : null;
    this.#avatarPrompt = isExisting && typeof template.avatarPrompt === settings.ValueType.String
      ? template.avatarPrompt
      : settings.Empty;

    const rawCard = isExisting && template.card !== null && typeof template.card === settings.ValueType.Object
      ? template.card
      : {};
    const nextCard = CharacterTemplateEditor.#emptyCard();
    for (const fieldName of CharacterTemplateEditor.#TextFieldNames) {
      nextCard[fieldName] = typeof rawCard[fieldName] === settings.ValueType.String
        ? rawCard[fieldName]
        : settings.Empty;
    }
    this.#card = nextCard;
    this.#speechExamplesText = Array.isArray(rawCard.speechExamples)
      ? rawCard.speechExamples
          .filter((item) => typeof item === settings.ValueType.String)
          .join(settings.NewlineChar)
      : settings.Empty;

    const convertedPresets = [];
    const hydratedLorebook = [];
    if (isExisting && Array.isArray(template.lorebookEntries)) {
      for (const entry of template.lorebookEntries) {
        if (entry?.kind === settings.LegacyRelationshipKind) {
          const aboutText = typeof entry?.about === settings.ValueType.String ? entry.about.trim() : settings.Empty;
          const bondText = typeof entry?.text === settings.ValueType.String ? entry.text.trim() : settings.Empty;
          if (aboutText.length > settings.Zero && bondText.length > settings.Zero) {
            convertedPresets.push({
              toLabel: aboutText,
              bond: bondText,
              temperature: settings.Empty,
              visibility: RelationshipsSection.Visibility.Hidden,
              pinned: true,
              facets: [],
              milestones: [],
            });
          }
          continue;
        }
        const entryKind = typeof entry?.kind === settings.ValueType.String &&
          settings.ValidLorebookKinds.has(entry.kind)
          ? entry.kind
          : settings.LorebookKind.Status;
        hydratedLorebook.push({
          kind: entryKind,
          about: entryKind === settings.LorebookKind.Knowledge && typeof entry?.about === settings.ValueType.String
            ? entry.about
            : settings.Empty,
          text: typeof entry?.text === settings.ValueType.String ? entry.text : settings.Empty,
        });
      }
    }
    this.#lorebookEntries = hydratedLorebook;
    const basePresets = isExisting
      ? BuilderDraftState.normalizePresetRelationships(template.presetRelationships)
      : [];
    this.#presetRelationships = convertedPresets.length > settings.Zero
      ? [...basePresets, ...convertedPresets]
      : basePresets;
    this.#relationshipsSection = null;

    this.#initialSnapshot = this.#serializeState();
  }

  /**
   * @returns {string}
   */
  #serializeState() {
    return JSON.stringify({
      role: this.#role,
      label: this.#label,
      name: this.#name,
      aliasesText: this.#aliasesText,
      tier: this.#role === CharacterTemplateEditor.Settings.Role.Player
        ? CharacterTemplateEditor.Settings.Tier.Main
        : this.#tier,
      avatarToken: this.#avatarToken,
      avatarInitials: this.#avatarInitials,
      card: this.#card,
      speechExamplesText: this.#speechExamplesText,
      lorebookEntries: this.#lorebookEntries,
      presetRelationships: this.#role === CharacterTemplateEditor.Settings.Role.Cast
        ? this.#presetRelationships
        : [],
    });
  }

  /**
   * @returns {void}
   */
  #abortAll() {
    this.#abortController(this.#aiAbort);
    this.#aiAbort = null;
    this.#abortController(this.#regenAbort);
    this.#regenAbort = null;
    this.#abortController(this.#worldTemplatesAbort);
    this.#worldTemplatesAbort = null;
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
  #setBanner(message, level = CharacterTemplateEditor.Settings.BannerLevel.Info) {
    const settings = CharacterTemplateEditor.Settings;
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
  async #loadWorldTemplateOptions() {
    const settings = CharacterTemplateEditor.Settings;
    if (typeof this.#api.listWorldTemplates !== settings.ValueType.Function) {
      return;
    }
    this.#abortController(this.#worldTemplatesAbort);
    const controller = new AbortController();
    this.#worldTemplatesAbort = controller;
    const openGen = this.#openGeneration;
    try {
      const response = await this.#api.listWorldTemplates({
        limit: settings.WorldOptionsLimit,
        signal: controller.signal,
      });
      if (this.#destroyed || !this.#isOpen || openGen !== this.#openGeneration || this.#worldTemplatesAbort !== controller) {
        return;
      }
      const items = Array.isArray(response?.items) ? response.items : [];
      this.#worldTemplateOptions = items
        .filter((item) => item !== null && typeof item === settings.ValueType.Object && typeof item.id === settings.ValueType.String)
        .map((item) => ({
          id: item.id,
          name: typeof item.name === settings.ValueType.String ? item.name : settings.Empty,
          description: typeof item.description === settings.ValueType.String ? item.description : settings.Empty,
        }));
      if (this.#aiOpen) {
        this.#render();
      }
    } catch (loadError) {
      if (loadError instanceof Error && loadError.name === settings.AbortErrorName) {
        return;
      }
    } finally {
      if (this.#worldTemplatesAbort === controller) {
        this.#worldTemplatesAbort = null;
      }
    }
  }

  /**
   * @returns {{title: string, premise: string}}
   */
  #buildScenarioContext() {
    const settings = CharacterTemplateEditor.Settings;
    const selectedWorld = this.#worldTemplateOptions.find((entry) => entry.id === this.#aiWorldTemplateId) ?? null;
    const title = selectedWorld !== null && selectedWorld.name.trim().length > settings.Zero
      ? selectedWorld.name.trim()
      : settings.Text.FallbackScenarioTitle;
    const trimmedContext = this.#aiSettingContext.trim();
    const premise = trimmedContext.length > settings.Zero
      ? trimmedContext
      : settings.Text.FallbackScenarioPremise;
    return { title, premise };
  }

  /**
   * @param {string} rawValue
   * @param {{required?: boolean, maxLength: number, requiredError?: string, tooLongError: string, forbiddenError: string, requireVisible?: boolean, visibleError?: string}} rules
   * @returns {{value: string, error: string | null}}
   */
  #validateSingleLine(rawValue, rules) {
    const settings = CharacterTemplateEditor.Settings;
    const value = typeof rawValue === settings.ValueType.String ? rawValue : settings.Empty;
    if (!value.isWellFormed() || settings.SingleLineForbiddenPattern.test(value)) {
      return { value: settings.Empty, error: rules.forbiddenError };
    }
    const trimmed = value.trim();
    const codePointLength = Array.from(trimmed).length;
    if (codePointLength === settings.Zero) {
      if (rules.required) {
        return { value: settings.Empty, error: rules.requiredError };
      }
      return { value: settings.Empty, error: null };
    }
    if (codePointLength > rules.maxLength) {
      return { value: settings.Empty, error: rules.tooLongError };
    }
    if (rules.requireVisible && !settings.VisibleCharPattern.test(trimmed)) {
      return { value: settings.Empty, error: rules.visibleError };
    }
    return { value: trimmed, error: null };
  }

  /**
   * @param {string} fieldId
   * @param {HTMLElement} controlEl
   * @returns {void}
   */
  #clearInvalidField(fieldId, controlEl) {
    if (this.#invalidFields.delete(fieldId)) {
      controlEl.removeAttribute(CharacterTemplateEditor.Settings.Attr.AriaInvalid);
    }
  }

  /**
   * @returns {Promise<void>}
   */
  async #performDuplicate() {
    const settings = CharacterTemplateEditor.Settings;
    if (this.#templateId === null || this.#saving || this.#duplicating) {
      return;
    }
    const openGen = this.#openGeneration;
    this.#duplicating = true;
    this.#clearBanner();
    this.#render(settings.Ids.DuplicateBtn);
    try {
      const response = await this.#api.duplicateCharacterTemplate(this.#templateId, {});
      if (this.#destroyed || !this.#isOpen || openGen !== this.#openGeneration) {
        return;
      }
      const duplicated = response?.characterTemplate ?? response;
      this.#hydrateFromTemplate(duplicated, this.#role);
      this.#setBanner(settings.Text.DuplicatedSuccess, settings.BannerLevel.Success);
      if (this.#onDuplicated !== null) {
        await this.#onDuplicated(duplicated);
      }
    } catch (dupError) {
      if (this.#destroyed || !this.#isOpen || openGen !== this.#openGeneration) {
        return;
      }
      this.#setBanner(ErrorText.of(dupError), settings.BannerLevel.Danger);
    } finally {
      if (!this.#destroyed && this.#isOpen && openGen === this.#openGeneration) {
        this.#duplicating = false;
        this.#render(settings.Ids.DuplicateBtn);
      }
    }
  }

  /**
   * @param {string} fieldName
   * @param {string} fieldLabel
   * @param {string} buttonId
   * @returns {Promise<void>}
   */
  async #regenerateField(fieldName, fieldLabel, buttonId) {
    const settings = CharacterTemplateEditor.Settings;
    if (this.#saving || this.#duplicating || this.#aiGenerating || this.#regenBusyField !== null) {
      return;
    }
    this.#abortController(this.#regenAbort);
    const controller = new AbortController();
    this.#regenAbort = controller;
    const openGen = this.#openGeneration;
    this.#regenBusyField = fieldName;
    this.#clearBanner();
    this.#render(buttonId);
    try {
      const cardDraft = {};
      for (const key of CharacterTemplateEditor.#TextFieldNames) {
        cardDraft[key] = this.#card[key].trim();
      }
      const payload = {
        scenario: this.#buildScenarioContext(),
        characterDraft: {
          name: this.#name.trim(),
          card: cardDraft,
        },
        fieldName,
        guidance: this.#aiConcept.trim(),
      };
      const result = await this.#api.regenerateCharacterField(payload, { signal: controller.signal });
      if (this.#destroyed || !this.#isOpen || openGen !== this.#openGeneration || this.#regenAbort !== controller) {
        return;
      }
      const regeneratedValue = typeof result?.value === settings.ValueType.String
        ? result.value.trim()
        : settings.Empty;
      if (regeneratedValue.length > settings.Zero) {
        if (fieldName === settings.SpeechExampleField) {
          const existingLines = this.#speechExamplesText.trim();
          this.#speechExamplesText = existingLines.length > settings.Zero
            ? `${existingLines}${settings.NewlineChar}${regeneratedValue}`
            : regeneratedValue;
        } else {
          this.#card[fieldName] = regeneratedValue;
        }
        this.#setBanner(
          `${settings.Text.AiRegenSuccessPrefix}${fieldLabel}${settings.Text.AiRegenSuccessSuffix}`,
          settings.BannerLevel.Success,
        );
      }
    } catch (regenError) {
      if (this.#destroyed || !this.#isOpen || openGen !== this.#openGeneration || this.#regenAbort !== controller) {
        return;
      }
      if (regenError instanceof Error && regenError.name === settings.AbortErrorName) {
        return;
      }
      this.#setBanner(ErrorText.of(regenError), settings.BannerLevel.Danger);
    } finally {
      if (this.#regenAbort === controller) {
        this.#regenAbort = null;
      }
      if (!this.#destroyed && this.#isOpen && openGen === this.#openGeneration) {
        this.#regenBusyField = null;
        this.#render(buttonId);
      }
    }
  }

  /**
   * @param {string} [returnFocusId]
   * @returns {void}
   */
  #render(returnFocusId = CharacterTemplateEditor.Settings.Empty) {
    const settings = CharacterTemplateEditor.Settings;
    if (this.#documentRef === null || this.#destroyed || !this.#isOpen) {
      return;
    }

    const lorebookSectionEl = this.#container.querySelector(`#${settings.Ids.LorebookSection}`);
    if (lorebookSectionEl !== null) {
      if (lorebookSectionEl.open) {
        this.#openSections.add(settings.LorebookSectionKey);
      } else {
        this.#openSections.delete(settings.LorebookSectionKey);
      }
    }

    FocusKeeper.keep({
      documentRef: this.#documentRef,
      containerElement: this.#container,
      scrollSelector: settings.ScrollSelector,
      returnFocusId,
      renderFn: () => {
        const doc = this.#documentRef;
        const isExisting = this.#templateId !== null;
        const isPlayer = this.#role === settings.Role.Player;
        const isBusy = this.#saving || this.#duplicating || this.#aiGenerating || this.#regenBusyField !== null;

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
            disabled: this.#saving || this.#duplicating,
            onClick: () => {
              this.requestClose(() => {
                if (this.#onBack !== null) {
                  this.#onBack();
                }
              });
            },
          }),
        );

        const heading = doc.createElement(settings.Tag.HeadingTwo);
        heading.className = settings.Css.Heading;
        const trimmedLabel = this.#label.trim();
        heading.textContent = isExisting && trimmedLabel.length > settings.Zero
          ? `${settings.Text.EditTitlePrefix}${trimmedLabel}`
          : (isPlayer ? settings.Text.NewPlayerTitle : settings.Text.NewCastTitle);
        headerLeft.append(heading);

        const headerActions = doc.createElement(settings.Tag.Div);
        headerActions.className = settings.Css.HeaderActions;

        if (isExisting) {
          headerActions.append(
            this.#buildButton(settings.Text.Duplicate, {
              id: settings.Ids.DuplicateBtn,
              variant: settings.Variant.Secondary,
              compact: true,
              busy: this.#duplicating,
              busyLabel: settings.Text.Duplicating,
              disabled: isBusy && !this.#duplicating,
              onClick: () => {
                if (isBusy) {
                  return;
                }
                if (this.hasUnsavedChanges()) {
                  this.#confirmModal.open({
                    title: settings.Text.DuplicateDiscardTitle,
                    message: settings.Text.DuplicateDiscardMessage,
                    confirmLabel: settings.Text.DuplicateDiscardConfirm,
                    busyLabel: settings.Text.Duplicating,
                    onConfirm: async () => {
                      await this.#performDuplicate();
                    },
                  });
                  return;
                }
                void this.#performDuplicate();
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
                const openGen = this.#openGeneration;
                const displayLabel = this.#label.trim() || this.#name.trim();
                this.#confirmModal.open({
                  title: settings.Text.DeleteTitle,
                  message: `${settings.Text.DeleteMessagePrefix}${displayLabel}${settings.Text.DeleteMessageSuffix}`,
                  confirmLabel: settings.Text.DeleteConfirmLabel,
                  busyLabel: settings.Text.DeleteBusyLabel,
                  onConfirm: async () => {
                    await this.#api.deleteCharacterTemplate(targetId);
                    if (this.#destroyed || !this.#isOpen || openGen !== this.#openGeneration) {
                      return;
                    }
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
            disabled: this.#saving || this.#duplicating,
            onClick: () => {
              this.requestClose(() => {
                if (this.#onBack !== null) {
                  this.#onBack();
                }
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
            onClick: async () => {
              if (isBusy) {
                return;
              }
              this.#invalidFields.clear();
              let firstError = null;
              let firstInvalidId = settings.Empty;

              const recordInvalid = (fieldId, message) => {
                this.#invalidFields.add(fieldId);
                if (firstError === null) {
                  firstError = message;
                  firstInvalidId = fieldId;
                }
              };

              const labelCheck = this.#validateSingleLine(this.#label, {
                required: true,
                maxLength: settings.MaxLabelLength,
                requiredError: settings.Errors.LabelRequired,
                tooLongError: settings.Errors.LabelTooLong,
                forbiddenError: settings.Errors.LabelForbidden,
              });
              if (labelCheck.error !== null) {
                recordInvalid(settings.Ids.LabelInput, labelCheck.error);
              }

              const nameCheck = this.#validateSingleLine(this.#name, {
                required: true,
                maxLength: settings.MaxNameLength,
                requiredError: settings.Errors.NameRequired,
                tooLongError: settings.Errors.NameTooLong,
                forbiddenError: settings.Errors.NameForbidden,
              });
              if (nameCheck.error !== null) {
                recordInvalid(settings.Ids.NameInput, nameCheck.error);
              } else {
                const foldedName = nameCheck.value
                  .normalize(settings.NfcForm)
                  .replace(settings.NarratorMarksPattern, settings.Empty)
                  .toLowerCase()
                  .replace(settings.HonorificSuffixPattern, settings.Empty)
                  .replace(settings.ApostrophesPattern, settings.PlainApostrophe)
                  .replace(settings.FullStopsPattern, settings.Space)
                  .replace(settings.WhitespacePattern, settings.Space)
                  .trim()
                  .replace(settings.WrappingQuotesPattern, settings.FirstCapture)
                  .replace(settings.LeadingThePattern, settings.Empty);
                if (foldedName === settings.ReservedNarrator) {
                  recordInvalid(settings.Ids.NameInput, settings.Errors.NameReserved);
                }
              }

              const rawAliasParts = this.#aliasesText
                .split(settings.CommaSeparator)
                .map((part) => part.trim())
                .filter((part) => part.length > settings.Zero);
              const aliases = [];
              if (rawAliasParts.length > settings.MaxAliases) {
                recordInvalid(settings.Ids.AliasesInput, settings.Errors.TooManyAliases);
              } else {
                const seenAliases = new Set();
                for (const aliasPart of rawAliasParts) {
                  const aliasCheck = this.#validateSingleLine(aliasPart, {
                    required: true,
                    maxLength: settings.MaxAliasLength,
                    requiredError: settings.Errors.AliasForbidden,
                    tooLongError: settings.Errors.AliasTooLong,
                    forbiddenError: settings.Errors.AliasForbidden,
                  });
                  if (aliasCheck.error !== null) {
                    recordInvalid(settings.Ids.AliasesInput, aliasCheck.error);
                    break;
                  }
                  const foldedAlias = aliasCheck.value.toLowerCase();
                  if (!seenAliases.has(foldedAlias)) {
                    seenAliases.add(foldedAlias);
                    aliases.push(aliasCheck.value);
                  }
                }
              }

              const initialsCheck = this.#validateSingleLine(this.#avatarInitials, {
                required: false,
                maxLength: settings.MaxInitialsLength,
                tooLongError: settings.Errors.InitialsTooLong,
                forbiddenError: settings.Errors.InitialsForbidden,
              });
              if (initialsCheck.error !== null) {
                recordInvalid(settings.Ids.InitialsInput, initialsCheck.error);
              }

              const validatedLorebook = [];
              let hasInvalidLorebook = false;
              if (this.#lorebookEntries.length > settings.MaxLorebookEntries) {
                hasInvalidLorebook = true;
                recordInvalid(settings.Ids.AddLorebookBtn, settings.Errors.TooManyLorebook);
              } else {
                for (let index = settings.Zero; index < this.#lorebookEntries.length; index += settings.One) {
                  const entry = this.#lorebookEntries[index];
                  const kind = settings.ValidLorebookKinds.has(entry.kind)
                    ? entry.kind
                    : settings.LorebookKind.Status;
                  const isKnowledge = kind === settings.LorebookKind.Knowledge;
                  let aboutValue = null;
                  let aboutValid = true;
                  if (isKnowledge) {
                    const aboutCheck = this.#validateSingleLine(entry.about, {
                      required: false,
                      maxLength: settings.MaxLorebookAboutLength,
                      tooLongError: settings.Errors.LorebookAboutTooLong,
                      forbiddenError: settings.Errors.LorebookAboutForbidden,
                      requireVisible: true,
                      visibleError: settings.Errors.LorebookAboutVisible,
                    });
                    if (aboutCheck.error !== null) {
                      aboutValid = false;
                      hasInvalidLorebook = true;
                      recordInvalid(`${settings.Ids.LorebookAboutPrefix}${index}`, aboutCheck.error);
                    } else if (aboutCheck.value.length > settings.Zero) {
                      if (!settings.AboutNameCharPattern.test(aboutCheck.value)) {
                        aboutValid = false;
                        hasInvalidLorebook = true;
                        recordInvalid(`${settings.Ids.LorebookAboutPrefix}${index}`, settings.Errors.LorebookAboutNeedsName);
                      } else {
                        aboutValue = aboutCheck.value;
                      }
                    }
                  }
                  const textCheck = this.#validateSingleLine(entry.text, {
                    required: true,
                    maxLength: settings.MaxLorebookTextLength,
                    requiredError: settings.Errors.LorebookTextRequired,
                    tooLongError: settings.Errors.LorebookTextTooLong,
                    forbiddenError: settings.Errors.LorebookTextForbidden,
                    requireVisible: true,
                    visibleError: settings.Errors.LorebookTextVisible,
                  });
                  if (textCheck.error !== null) {
                    hasInvalidLorebook = true;
                    recordInvalid(`${settings.Ids.LorebookTextPrefix}${index}`, textCheck.error);
                  }
                  if (textCheck.error === null && aboutValid) {
                    validatedLorebook.push({
                      kind,
                      about: aboutValue,
                      text: textCheck.value,
                    });
                  }
                }
              }

              if (firstError !== null) {
                if (hasInvalidLorebook) {
                  this.#openSections.add(settings.LorebookSectionKey);
                }
                this.#setBanner(firstError, settings.BannerLevel.Danger);
                this.#render(firstInvalidId);
                return;
              }

              const cardPayload = {};
              for (const fieldName of CharacterTemplateEditor.#TextFieldNames) {
                cardPayload[fieldName] = this.#card[fieldName].trim();
              }
              cardPayload.speechExamples = this.#speechExamplesText
                .split(settings.NewlineSplitPattern)
                .map((line) => line.trim())
                .filter((line) => line.length > settings.Zero);

              const payload = {
                role: this.#role,
                label: labelCheck.value,
                name: nameCheck.value,
                aliases,
                tier: this.#role === settings.Role.Player ? settings.Tier.Main : this.#tier,
                card: cardPayload,
                lorebookEntries: validatedLorebook,
                avatarToken: settings.ValidAvatarTokens.has(this.#avatarToken)
                  ? this.#avatarToken
                  : settings.DefaultAvatarToken,
              };
              if (this.#role === settings.Role.Cast) {
                payload.presetRelationships = BuilderDraftState.mapPresetRelationships(this.#presetRelationships);
              }
              if (initialsCheck.value.length > settings.Zero) {
                payload.avatarInitials = initialsCheck.value;
              } else if (this.#templateId !== null) {
                payload.avatarInitials = CharacterTemplateEditor.#deriveInitials(nameCheck.value);
              }

              const openGen = this.#openGeneration;
              this.#saving = true;
              this.#clearBanner();
              this.#render(settings.Ids.SaveBtn);
              try {
                const response = this.#templateId === null
                  ? await this.#api.createCharacterTemplate(payload)
                  : await this.#api.updateCharacterTemplate(this.#templateId, payload);
                if (this.#destroyed || !this.#isOpen || openGen !== this.#openGeneration) {
                  return;
                }
                const savedTemplate = response?.characterTemplate ?? response;
                this.#hydrateFromTemplate(savedTemplate, this.#role);
                this.#setBanner(settings.Text.SavedSuccess, settings.BannerLevel.Success);
                if (this.#onSaved !== null) {
                  await this.#onSaved(savedTemplate);
                }
              } catch (saveError) {
                if (this.#destroyed || !this.#isOpen || openGen !== this.#openGeneration) {
                  return;
                }
                this.#setBanner(ErrorText.of(saveError), settings.BannerLevel.Danger);
              } finally {
                if (!this.#destroyed && this.#isOpen && openGen === this.#openGeneration) {
                  this.#saving = false;
                  this.#render(settings.Ids.SaveBtn);
                }
              }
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

        const identityCard = doc.createElement(settings.Tag.Section);
        identityCard.className = settings.Css.Card;
        const identityHeader = doc.createElement(settings.Tag.Div);
        identityHeader.className = settings.Css.CardHeader;
        const identityHeading = doc.createElement(settings.Tag.HeadingThree);
        identityHeading.className = settings.Css.CardTitle;
        identityHeading.textContent = settings.Text.IdentityHeading;
        identityHeader.append(identityHeading);

        identityHeader.append(
          this.#buildButton(this.#aiOpen ? settings.Text.AiToggleHide : settings.Text.AiToggleShow, {
            id: settings.Ids.AiToggleBtn,
            variant: settings.Variant.Secondary,
            compact: true,
            disabled: this.#saving || this.#duplicating,
            onClick: () => {
              this.#aiOpen = !this.#aiOpen;
              this.#aiError = settings.Empty;
              if (this.#aiOpen && this.#worldTemplateOptions.length === settings.Zero) {
                void this.#loadWorldTemplateOptions();
              }
              this.#render(settings.Ids.AiToggleBtn);
            },
          }),
        );
        identityCard.append(identityHeader);

        const portraitBar = doc.createElement(settings.Tag.Div);
        portraitBar.className = settings.Css.PortraitBar;

        const portraitFrame = doc.createElement(settings.Tag.Div);
        portraitFrame.className = settings.Css.PortraitFrame;
        const tokenClass = settings.ValidAvatarTokens.has(this.#avatarToken)
          ? this.#avatarToken
          : settings.DefaultAvatarToken;
        const displayName = this.#name.trim() || this.#label.trim() || settings.DefaultInitials;
        let initialsText = this.#avatarInitials.trim();
        if (initialsText.length === settings.Zero) {
          const sourceLabel = this.#name.trim() || this.#label.trim();
          initialsText = sourceLabel.length > settings.Zero
            ? CharacterTemplateEditor.#deriveInitials(sourceLabel)
            : settings.DefaultInitials;
        }
        const fallbackBadge = doc.createElement(settings.Tag.Span);
        fallbackBadge.className = `${settings.Css.PortraitBadgePrefix}${tokenClass}`;
        fallbackBadge.setAttribute(settings.Attr.AriaHidden, settings.Attr.True);
        fallbackBadge.textContent = initialsText;

        if (
          isExisting &&
          this.#hasAvatar &&
          typeof this.#api.characterTemplateAvatarUrl === settings.ValueType.Function
        ) {
          const previewImg = doc.createElement(settings.Tag.Img);
          previewImg.className = settings.Css.PortraitImg;
          previewImg.src = this.#api.characterTemplateAvatarUrl(this.#templateId, this.#avatarUpdatedAt);
          previewImg.alt = `${displayName}${settings.Text.PortraitAltSuffix}`;
          previewImg.addEventListener(settings.Event.Error, () => {
            portraitFrame.replaceChildren(fallbackBadge);
          });
          portraitFrame.append(previewImg);
        } else {
          portraitFrame.append(fallbackBadge);
        }

        const portraitMeta = doc.createElement(settings.Tag.Div);
        portraitMeta.className = settings.Css.PortraitMeta;
        const editPortraitBtn = this.#buildButton(settings.Text.EditPortrait, {
          id: settings.Ids.EditPortraitBtn,
          variant: settings.Variant.Secondary,
          compact: true,
          disabled: !isExisting || this.#avatarEditorModal === null || isBusy,
          onClick: () => {
            if (!isExisting || this.#avatarEditorModal === null || isBusy) {
              return;
            }
            const targetId = this.#templateId;
            const openGen = this.#openGeneration;
            const entitySnapshot = {
              id: targetId,
              name: this.#name.trim() || this.#label.trim(),
              hasAvatar: this.#hasAvatar,
              avatarUpdatedAt: this.#avatarUpdatedAt,
              avatarPrompt: this.#avatarPrompt,
              card: { ...this.#card },
            };
            const avatarAdapter = {
              putAvatar: (payload, opts = {}) => this.#api.putCharacterTemplateAvatar(targetId, payload, opts),
              deleteAvatar: (opts = {}) => this.#api.deleteCharacterTemplateAvatar(targetId, opts),
              generateAvatar: (payload, opts = {}) => this.#api.generateCharacterTemplateAvatar(targetId, payload, opts),
              avatarUrl: (entity) => this.#api.characterTemplateAvatarUrl(
                entity?.id ?? targetId,
                entity?.avatarUpdatedAt ?? null,
              ),
            };
            this.#avatarEditorModal.open({
              campaign: null,
              character: entitySnapshot,
              avatarAdapter,
              catalog: this.#getCatalog !== null ? this.#getCatalog() : null,
              settings: this.#getSettings !== null ? this.#getSettings() : null,
              triggerElement: editPortraitBtn,
              onAfterClose: (latestEntity) => {
                if (
                  this.#destroyed ||
                  !this.#isOpen ||
                  openGen !== this.#openGeneration ||
                  this.#templateId !== targetId ||
                  latestEntity === null ||
                  typeof latestEntity !== settings.ValueType.Object
                ) {
                  return;
                }
                const nextHasAvatar = latestEntity.hasAvatar === true;
                const nextUpdatedAt = typeof latestEntity.avatarUpdatedAt === settings.ValueType.String
                  ? latestEntity.avatarUpdatedAt
                  : null;
                const nextPrompt = typeof latestEntity.avatarPrompt === settings.ValueType.String
                  ? latestEntity.avatarPrompt
                  : settings.Empty;
                const avatarDidChange =
                  nextHasAvatar !== this.#hasAvatar ||
                  nextUpdatedAt !== this.#avatarUpdatedAt ||
                  nextPrompt !== this.#avatarPrompt;
                this.#hasAvatar = nextHasAvatar;
                this.#avatarUpdatedAt = nextUpdatedAt;
                this.#avatarPrompt = nextPrompt;
                this.#render(settings.Ids.EditPortraitBtn);
                if (avatarDidChange && this.#onAvatarChanged !== null) {
                  void this.#onAvatarChanged(latestEntity);
                }
              },
            });
          },
        });
        portraitMeta.append(editPortraitBtn);
        if (!isExisting) {
          const portraitHint = doc.createElement(settings.Tag.Paragraph);
          portraitHint.className = settings.Css.ItemMeta;
          portraitHint.textContent = settings.Text.UnsavedPortraitHint;
          portraitMeta.append(portraitHint);
        }
        portraitBar.append(portraitFrame, portraitMeta);
        identityCard.append(portraitBar);

        const roleRow = doc.createElement(settings.Tag.Div);
        roleRow.className = settings.Css.GridTwo;

        const roleSelect = doc.createElement(settings.Tag.Select);
        roleSelect.id = settings.Ids.RoleSelect;
        roleSelect.className = settings.Css.FieldControl;
        roleSelect.disabled = isBusy;
        for (const roleOption of settings.RoleOptions) {
          const opt = doc.createElement(settings.Tag.Option);
          opt.value = roleOption.value;
          opt.textContent = roleOption.label;
          roleSelect.append(opt);
        }
        roleSelect.value = this.#role;
        roleSelect.addEventListener(settings.Event.Change, () => {
          this.#role = roleSelect.value === settings.Role.Player ? settings.Role.Player : settings.Role.Cast;
          if (this.#role === settings.Role.Player) {
            this.#tier = settings.Tier.Main;
          }
          this.#render(settings.Ids.RoleSelect);
        });
        roleRow.append(this.#buildField(settings.Text.RoleLabel, roleSelect));

        const labelInput = doc.createElement(settings.Tag.Input);
        labelInput.id = settings.Ids.LabelInput;
        labelInput.type = settings.InputType.Text;
        labelInput.className = settings.Css.FieldControl;
        labelInput.maxLength = settings.MaxLabelLength;
        labelInput.required = true;
        labelInput.setAttribute(settings.Attr.AriaRequired, settings.Attr.True);
        if (this.#invalidFields.has(settings.Ids.LabelInput)) {
          labelInput.setAttribute(settings.Attr.AriaInvalid, settings.Attr.True);
        }
        labelInput.placeholder = settings.Text.LibraryLabelPlaceholder;
        labelInput.value = this.#label;
        labelInput.disabled = isBusy;
        labelInput.addEventListener(settings.Event.Input, () => {
          this.#label = labelInput.value;
          this.#clearInvalidField(settings.Ids.LabelInput, labelInput);
        });
        roleRow.append(this.#buildField(settings.Text.LibraryLabel, labelInput, { required: true }));
        identityCard.append(roleRow);

        const nameRow = doc.createElement(settings.Tag.Div);
        nameRow.className = settings.Css.GridTwo;

        const nameInput = doc.createElement(settings.Tag.Input);
        nameInput.id = settings.Ids.NameInput;
        nameInput.type = settings.InputType.Text;
        nameInput.className = settings.Css.FieldControl;
        nameInput.maxLength = settings.MaxNameLength;
        nameInput.required = true;
        nameInput.setAttribute(settings.Attr.AriaRequired, settings.Attr.True);
        if (this.#invalidFields.has(settings.Ids.NameInput)) {
          nameInput.setAttribute(settings.Attr.AriaInvalid, settings.Attr.True);
        }
        nameInput.placeholder = settings.Text.NamePlaceholder;
        nameInput.value = this.#name;
        nameInput.disabled = isBusy;
        nameInput.addEventListener(settings.Event.Input, () => {
          this.#name = nameInput.value;
          this.#clearInvalidField(settings.Ids.NameInput, nameInput);
        });
        nameRow.append(this.#buildField(settings.Text.NameLabel, nameInput, { required: true }));

        const aliasesInput = doc.createElement(settings.Tag.Input);
        aliasesInput.id = settings.Ids.AliasesInput;
        aliasesInput.type = settings.InputType.Text;
        aliasesInput.className = settings.Css.FieldControl;
        if (this.#invalidFields.has(settings.Ids.AliasesInput)) {
          aliasesInput.setAttribute(settings.Attr.AriaInvalid, settings.Attr.True);
        }
        aliasesInput.placeholder = settings.Text.AliasesPlaceholder;
        aliasesInput.value = this.#aliasesText;
        aliasesInput.disabled = isBusy;
        aliasesInput.addEventListener(settings.Event.Input, () => {
          this.#aliasesText = aliasesInput.value;
          this.#clearInvalidField(settings.Ids.AliasesInput, aliasesInput);
        });
        nameRow.append(this.#buildField(settings.Text.AliasesLabel, aliasesInput));
        identityCard.append(nameRow);

        const appearanceMetaRow = doc.createElement(settings.Tag.Div);
        appearanceMetaRow.className = settings.Css.GridTwo;

        if (!isPlayer) {
          const tierSelect = doc.createElement(settings.Tag.Select);
          tierSelect.id = settings.Ids.TierSelect;
          tierSelect.className = settings.Css.FieldControl;
          tierSelect.disabled = isBusy;
          for (const tierOpt of settings.TierOptions) {
            const opt = doc.createElement(settings.Tag.Option);
            opt.value = tierOpt.value;
            opt.textContent = tierOpt.label;
            tierSelect.append(opt);
          }
          tierSelect.value = this.#tier;
          tierSelect.addEventListener(settings.Event.Change, () => {
            this.#tier = tierSelect.value === settings.Tier.Recurring
              ? settings.Tier.Recurring
              : settings.Tier.Main;
          });
          appearanceMetaRow.append(this.#buildField(settings.Text.TierLabel, tierSelect));
        }

        const tokenSelect = doc.createElement(settings.Tag.Select);
        tokenSelect.id = settings.Ids.AvatarTokenSelect;
        tokenSelect.className = settings.Css.FieldControl;
        tokenSelect.disabled = isBusy;
        for (const tokenOpt of settings.AvatarTokens) {
          const opt = doc.createElement(settings.Tag.Option);
          opt.value = tokenOpt.value;
          opt.textContent = tokenOpt.label;
          tokenSelect.append(opt);
        }
        tokenSelect.value = this.#avatarToken;
        tokenSelect.addEventListener(settings.Event.Change, () => {
          this.#avatarToken = settings.ValidAvatarTokens.has(tokenSelect.value)
            ? tokenSelect.value
            : settings.DefaultAvatarToken;
          this.#render(settings.Ids.AvatarTokenSelect);
        });
        appearanceMetaRow.append(this.#buildField(settings.Text.AvatarTokenLabel, tokenSelect));

        const initialsInput = doc.createElement(settings.Tag.Input);
        initialsInput.id = settings.Ids.InitialsInput;
        initialsInput.type = settings.InputType.Text;
        initialsInput.className = settings.Css.FieldControl;
        initialsInput.maxLength = settings.MaxInitialsLength;
        if (this.#invalidFields.has(settings.Ids.InitialsInput)) {
          initialsInput.setAttribute(settings.Attr.AriaInvalid, settings.Attr.True);
        }
        initialsInput.placeholder = settings.Text.InitialsPlaceholder;
        initialsInput.value = this.#avatarInitials;
        initialsInput.disabled = isBusy;
        initialsInput.addEventListener(settings.Event.Input, () => {
          this.#avatarInitials = initialsInput.value;
          this.#clearInvalidField(settings.Ids.InitialsInput, initialsInput);
        });
        appearanceMetaRow.append(this.#buildField(settings.Text.InitialsLabel, initialsInput));

        identityCard.append(appearanceMetaRow);
        root.append(identityCard);

        if (this.#aiOpen) {
          const aiBar = doc.createElement(settings.Tag.Section);
          aiBar.className = settings.Css.AiBar;

          const worldSelect = doc.createElement(settings.Tag.Select);
          worldSelect.id = settings.Ids.AiWorldSelect;
          worldSelect.className = settings.Css.FieldControl;
          worldSelect.disabled = this.#aiGenerating || this.#saving;
          const emptyWorldOpt = doc.createElement(settings.Tag.Option);
          emptyWorldOpt.value = settings.Empty;
          emptyWorldOpt.textContent = settings.Text.AiWorldSelectEmpty;
          worldSelect.append(emptyWorldOpt);
          for (const worldOpt of this.#worldTemplateOptions) {
            const opt = doc.createElement(settings.Tag.Option);
            opt.value = worldOpt.id;
            opt.textContent = worldOpt.name;
            worldSelect.append(opt);
          }
          worldSelect.value = this.#aiWorldTemplateId;

          const contextArea = doc.createElement(settings.Tag.Textarea);
          contextArea.id = settings.Ids.AiContextInput;
          contextArea.className = settings.Css.FieldControl;
          contextArea.rows = settings.AiContextRows;
          contextArea.placeholder = settings.Text.AiContextPlaceholder;
          contextArea.value = this.#aiSettingContext;
          contextArea.disabled = this.#aiGenerating || this.#saving;
          contextArea.addEventListener(settings.Event.Input, () => {
            this.#aiSettingContext = contextArea.value;
          });

          worldSelect.addEventListener(settings.Event.Change, () => {
            this.#aiWorldTemplateId = worldSelect.value;
            const chosen = this.#worldTemplateOptions.find((entry) => entry.id === worldSelect.value) ?? null;
            if (chosen !== null) {
              const trimmedDesc = chosen.description.trim();
              this.#aiSettingContext = trimmedDesc.length > settings.Zero
                ? `${chosen.name}${settings.ColonSpace}${trimmedDesc}`
                : chosen.name;
              contextArea.value = this.#aiSettingContext;
            }
          });

          const conceptInput = doc.createElement(settings.Tag.Input);
          conceptInput.id = settings.Ids.AiConceptInput;
          conceptInput.type = settings.InputType.Text;
          conceptInput.className = settings.Css.FieldControl;
          conceptInput.placeholder = settings.Text.AiConceptPlaceholder;
          conceptInput.value = this.#aiConcept;
          conceptInput.disabled = this.#aiGenerating || this.#saving;
          conceptInput.addEventListener(settings.Event.Input, () => {
            this.#aiConcept = conceptInput.value;
          });

          aiBar.append(
            this.#buildField(settings.Text.AiWorldSelectLabel, worldSelect),
            this.#buildField(settings.Text.AiContextLabel, contextArea),
            this.#buildField(settings.Text.AiConceptLabel, conceptInput),
          );

          if (this.#aiError.length > settings.Zero) {
            aiBar.append(
              AlertBanner.build({
                documentRef: doc,
                message: this.#aiError,
                className: settings.Css.AlertDanger,
                isAlertRole: true,
                onDismiss: () => {
                  this.#aiError = settings.Empty;
                  this.#render();
                },
              }),
            );
          }

          const aiActions = doc.createElement(settings.Tag.Div);
          aiActions.className = settings.Css.ActionsEnd;
          aiActions.append(
            this.#buildButton(settings.Text.Cancel, {
              id: settings.Ids.AiCancelBtn,
              variant: settings.Variant.Secondary,
              compact: true,
              onClick: () => {
                this.#abortController(this.#aiAbort);
                this.#aiAbort = null;
                this.#aiGenerating = false;
                this.#aiOpen = false;
                this.#aiError = settings.Empty;
                this.#render(settings.Ids.AiToggleBtn);
              },
            }),
            this.#buildButton(settings.Text.AiGenerateBtn, {
              id: settings.Ids.AiGenerateBtn,
              variant: settings.Variant.Primary,
              compact: true,
              busy: this.#aiGenerating,
              busyLabel: settings.Text.AiGenerating,
              disabled: isBusy && !this.#aiGenerating,
              onClick: async () => {
                if (isBusy) {
                  return;
                }
                this.#abortController(this.#aiAbort);
                const controller = new AbortController();
                this.#aiAbort = controller;
                const openGen = this.#openGeneration;
                this.#aiGenerating = true;
                this.#aiError = settings.Empty;
                this.#render(settings.Ids.AiGenerateBtn);
                try {
                  const scenario = this.#buildScenarioContext();
                  const generated = this.#role === settings.Role.Player
                    ? await this.#api.generatePlayer(
                        {
                          scenario,
                          nameHint: this.#name.trim(),
                          concept: this.#aiConcept.trim(),
                        },
                        { signal: controller.signal },
                      )
                    : await this.#api.generateCharacter(
                        {
                          scenario,
                          concept: this.#aiConcept.trim(),
                          tier: this.#tier,
                        },
                        { signal: controller.signal },
                      );
                  if (
                    this.#destroyed ||
                    !this.#isOpen ||
                    openGen !== this.#openGeneration ||
                    this.#aiAbort !== controller
                  ) {
                    return;
                  }
                  if (generated !== null && typeof generated === settings.ValueType.Object) {
                    if (typeof generated.name === settings.ValueType.String && generated.name.trim().length > settings.Zero) {
                      this.#name = generated.name.trim();
                      if (this.#label.trim().length === settings.Zero) {
                        this.#label = generated.name.trim();
                      }
                    }
                    if (Array.isArray(generated.aliases)) {
                      this.#aliasesText = generated.aliases
                        .filter((alias) => typeof alias === settings.ValueType.String && alias.trim().length > settings.Zero)
                        .join(settings.JoinSeparator);
                    }
                    if (generated.card !== null && typeof generated.card === settings.ValueType.Object) {
                      for (const fieldName of CharacterTemplateEditor.#TextFieldNames) {
                        if (typeof generated.card[fieldName] === settings.ValueType.String) {
                          this.#card[fieldName] = generated.card[fieldName];
                        }
                      }
                      if (Array.isArray(generated.card.speechExamples)) {
                        this.#speechExamplesText = generated.card.speechExamples
                          .filter((line) => typeof line === settings.ValueType.String && line.trim().length > settings.Zero)
                          .join(settings.NewlineChar);
                      }
                    }
                    if (this.#role === settings.Role.Cast && Array.isArray(generated.lorebookEntries)) {
                      const importedEntries = generated.lorebookEntries
                        .filter((entry) => entry !== null && typeof entry === settings.ValueType.Object)
                        .map((entry) => {
                          const entryKind = typeof entry.kind === settings.ValueType.String &&
                            settings.ValidLorebookKinds.has(entry.kind)
                            ? entry.kind
                            : settings.LorebookKind.Status;
                          return {
                            kind: entryKind,
                            about: entryKind === settings.LorebookKind.Knowledge &&
                              typeof entry.about === settings.ValueType.String
                              ? entry.about
                              : settings.Empty,
                            text: typeof entry.text === settings.ValueType.String ? entry.text : settings.Empty,
                          };
                        })
                        .filter((entry) => entry.text.trim().length > settings.Zero);
                      if (importedEntries.length > settings.Zero) {
                        this.#lorebookEntries = importedEntries.slice(settings.Zero, settings.MaxLorebookEntries);
                        this.#openSections.add(settings.LorebookSectionKey);
                      }
                    }
                    if (this.#role === settings.Role.Cast && Array.isArray(generated.presetRelationships)) {
                      const importedPresets = BuilderDraftState.normalizePresetRelationships(
                        generated.presetRelationships,
                      );
                      if (importedPresets.length > settings.Zero) {
                        this.#presetRelationships = importedPresets;
                        this.#openSections.add(settings.RelationshipsSectionKey);
                      }
                    }
                  }
                  this.#setBanner(settings.Text.AiGeneratedSuccess, settings.BannerLevel.Success);
                } catch (genError) {
                  if (
                    this.#destroyed ||
                    !this.#isOpen ||
                    openGen !== this.#openGeneration ||
                    this.#aiAbort !== controller
                  ) {
                    return;
                  }
                  if (genError instanceof Error && genError.name === settings.AbortErrorName) {
                    return;
                  }
                  this.#aiError = ErrorText.of(genError);
                } finally {
                  if (this.#aiAbort === controller) {
                    this.#aiAbort = null;
                  }
                  if (!this.#destroyed && this.#isOpen && openGen === this.#openGeneration) {
                    this.#aiGenerating = false;
                    this.#render(settings.Ids.AiGenerateBtn);
                  }
                }
              },
            }),
          );
          aiBar.append(aiActions);
          root.append(aiBar);
        }

        const fieldsGrid = doc.createElement(settings.Tag.Div);
        fieldsGrid.className = settings.Css.FieldsGrid;

        for (const groupDef of settings.CardGroups) {
          const groupCard = doc.createElement(settings.Tag.Section);
          groupCard.className = settings.Css.Card;
          const groupHeading = doc.createElement(settings.Tag.HeadingThree);
          groupHeading.className = settings.Css.CardTitle;
          groupHeading.textContent = groupDef.title;
          groupCard.append(groupHeading);

          for (const fieldDef of groupDef.fields) {
            const fieldId = `${settings.Ids.CardFieldPrefix}${fieldDef.name}`;
            const regenBtnId = `${settings.Ids.RegenBtnPrefix}${fieldDef.name}`;
            const control = doc.createElement(fieldDef.single ? settings.Tag.Input : settings.Tag.Textarea);
            control.id = fieldId;
            control.className = settings.Css.FieldControl;
            if (fieldDef.single) {
              control.type = settings.InputType.Text;
            } else {
              control.rows = settings.TextareaRows;
            }
            control.value = this.#card[fieldDef.name];
            control.disabled = isBusy;
            control.addEventListener(settings.Event.Input, () => {
              this.#card[fieldDef.name] = control.value;
            });

            const regenBtn = this.#buildButton(settings.Text.AiRegenBtn, {
              id: regenBtnId,
              variant: settings.Variant.Ghost,
              compact: true,
              busy: this.#regenBusyField === fieldDef.name,
              busyLabel: settings.Text.AiRegenerating,
              disabled: isBusy && this.#regenBusyField !== fieldDef.name,
              onClick: () => {
                void this.#regenerateField(fieldDef.name, fieldDef.label, regenBtnId);
              },
            });

            groupCard.append(this.#buildField(fieldDef.label, control, { actionButton: regenBtn }));
          }

          if (groupDef.hasSpeechExamples) {
            const speechArea = doc.createElement(settings.Tag.Textarea);
            speechArea.id = settings.Ids.SpeechExamplesInput;
            speechArea.className = settings.Css.FieldControl;
            speechArea.rows = settings.SpeechExamplesRows;
            speechArea.placeholder = settings.Text.SpeechExamplesPlaceholder;
            speechArea.value = this.#speechExamplesText;
            speechArea.disabled = isBusy;
            speechArea.addEventListener(settings.Event.Input, () => {
              this.#speechExamplesText = speechArea.value;
            });

            const speechRegenId = `${settings.Ids.RegenBtnPrefix}${settings.SpeechExampleField}`;
            const speechRegenBtn = this.#buildButton(settings.Text.AiRegenBtn, {
              id: speechRegenId,
              variant: settings.Variant.Ghost,
              compact: true,
              busy: this.#regenBusyField === settings.SpeechExampleField,
              busyLabel: settings.Text.AiRegenerating,
              disabled: isBusy && this.#regenBusyField !== settings.SpeechExampleField,
              onClick: () => {
                void this.#regenerateField(
                  settings.SpeechExampleField,
                  settings.Text.SpeechExamplesLabel,
                  speechRegenId,
                );
              },
            });

            groupCard.append(
              this.#buildField(settings.Text.SpeechExamplesLabel, speechArea, { actionButton: speechRegenBtn }),
            );
          }

          fieldsGrid.append(groupCard);
        }
        root.append(fieldsGrid);

        const lorebookTitle = this.#lorebookEntries.length > settings.Zero
          ? `${settings.Text.LorebookTitle}${settings.Text.CountOpen}${this.#lorebookEntries.length}${settings.Text.CountClose}`
          : settings.Text.LorebookTitle;
        const lorebookCollapsible = CollapsibleSection.build({
          documentRef: doc,
          id: settings.Ids.LorebookSection,
          key: settings.LorebookSectionKey,
          title: lorebookTitle,
          openKeys: this.#openSections,
        });

        const loreToolbar = doc.createElement(settings.Tag.Div);
        loreToolbar.className = settings.Css.ActionsEnd;
        loreToolbar.append(
          this.#buildButton(settings.Text.AddLorebookEntry, {
            id: settings.Ids.AddLorebookBtn,
            variant: settings.Variant.Secondary,
            compact: true,
            disabled: isBusy || this.#lorebookEntries.length >= settings.MaxLorebookEntries,
            onClick: () => {
              this.#lorebookEntries.push({
                kind: settings.LorebookKind.Status,
                about: settings.Empty,
                text: settings.Empty,
              });
              this.#openSections.add(settings.LorebookSectionKey);
              this.#render(`${settings.Ids.LorebookTextPrefix}${this.#lorebookEntries.length - settings.One}`);
            },
          }),
        );
        lorebookCollapsible.content.append(loreToolbar);

        if (this.#lorebookEntries.length === settings.Zero) {
          const emptyLore = doc.createElement(settings.Tag.Paragraph);
          emptyLore.className = settings.Css.ItemMeta;
          emptyLore.textContent = settings.Text.NoLorebookEntries;
          lorebookCollapsible.content.append(emptyLore);
        } else {
          const loreList = doc.createElement(settings.Tag.Div);
          loreList.className = settings.Css.LorebookList;

          for (let index = settings.Zero; index < this.#lorebookEntries.length; index += settings.One) {
            const entry = this.#lorebookEntries[index];
            const row = doc.createElement(settings.Tag.Div);
            row.className = settings.Css.LorebookRow;

            const rowHead = doc.createElement(settings.Tag.Div);
            rowHead.className = settings.Css.LorebookHead;

            const kindSelect = doc.createElement(settings.Tag.Select);
            kindSelect.id = `${settings.Ids.LorebookKindPrefix}${index}`;
            kindSelect.className = settings.Css.FieldControl;
            kindSelect.disabled = isBusy;
            for (const kindOpt of settings.LorebookKindOptions) {
              const opt = doc.createElement(settings.Tag.Option);
              opt.value = kindOpt.value;
              opt.textContent = kindOpt.label;
              kindSelect.append(opt);
            }
            kindSelect.value = entry.kind;
            kindSelect.addEventListener(settings.Event.Change, () => {
              entry.kind = kindSelect.value;
              if (entry.kind !== settings.LorebookKind.Knowledge) {
                entry.about = settings.Empty;
              }
              this.#render(kindSelect.id);
            });

            const removeBtn = this.#buildButton(settings.Text.Remove, {
              id: `${settings.Ids.LorebookRemovePrefix}${index}`,
              variant: settings.Variant.Ghost,
              compact: true,
              disabled: isBusy,
              onClick: () => {
                this.#lorebookEntries.splice(index, settings.One);
                this.#render(settings.Ids.AddLorebookBtn);
              },
            });

            rowHead.append(this.#buildField(settings.Text.LorebookKindLabel, kindSelect), removeBtn);
            row.append(rowHead);

            if (entry.kind === settings.LorebookKind.Knowledge) {
              const aboutId = `${settings.Ids.LorebookAboutPrefix}${index}`;
              const aboutInput = doc.createElement(settings.Tag.Input);
              aboutInput.id = aboutId;
              aboutInput.type = settings.InputType.Text;
              aboutInput.className = settings.Css.FieldControl;
              aboutInput.maxLength = settings.MaxLorebookAboutLength;
              if (this.#invalidFields.has(aboutId)) {
                aboutInput.setAttribute(settings.Attr.AriaInvalid, settings.Attr.True);
              }
              aboutInput.placeholder = settings.Text.LorebookTopicPlaceholder;
              aboutInput.value = entry.about;
              aboutInput.disabled = isBusy;
              aboutInput.addEventListener(settings.Event.Input, () => {
                entry.about = aboutInput.value;
                this.#clearInvalidField(aboutId, aboutInput);
              });
              row.append(
                this.#buildField(settings.Text.LorebookTopicLabel, aboutInput, { required: false }),
              );
            }

            const textId = `${settings.Ids.LorebookTextPrefix}${index}`;
            const textInput = doc.createElement(settings.Tag.Input);
            textInput.id = textId;
            textInput.type = settings.InputType.Text;
            textInput.className = settings.Css.FieldControl;
            textInput.maxLength = settings.MaxLorebookTextLength;
            textInput.required = true;
            textInput.setAttribute(settings.Attr.AriaRequired, settings.Attr.True);
            if (this.#invalidFields.has(textId)) {
              textInput.setAttribute(settings.Attr.AriaInvalid, settings.Attr.True);
            }
            textInput.placeholder = settings.Text.LorebookTextPlaceholder;
            textInput.value = entry.text;
            textInput.disabled = isBusy;
            textInput.addEventListener(settings.Event.Input, () => {
              entry.text = textInput.value;
              this.#clearInvalidField(textId, textInput);
            });
            row.append(this.#buildField(settings.Text.LorebookTextLabel, textInput, { required: true }));

            loreList.append(row);
          }

          lorebookCollapsible.content.append(loreList);
        }

        const lorebookCard = doc.createElement(settings.Tag.Section);
        lorebookCard.className = settings.Css.Card;
        lorebookCard.append(lorebookCollapsible.details);
        root.append(lorebookCard);

        if (this.#role === settings.Role.Cast) {
          const relTitle = `${settings.Text.RelationshipsTitle}${settings.Text.CountOpen}${this.#presetRelationships.length}${settings.Text.CountClose}`;
          const relCollapsible = CollapsibleSection.build({
            documentRef: doc,
            id: settings.Ids.RelationshipsSection,
            key: settings.RelationshipsSectionKey,
            title: relTitle,
            openKeys: this.#openSections,
          });
          if (this.#relationshipsSection === null) {
            this.#relationshipsSection = new RelationshipsSection({
              documentRef: doc,
              mode: RelationshipsSection.AdapterMode.Draft,
              sectionId: settings.Ids.RelationshipsBody,
              idPrefix: settings.Ids.RelationshipsPrefix,
              collapsible: false,
              disabled: isBusy,
              presetRelationships: this.#presetRelationships,
              onChange: (nextPresets) => {
                this.#presetRelationships = BuilderDraftState.normalizePresetRelationships(nextPresets);
                this.#openSections.add(settings.RelationshipsSectionKey);
                this.#render();
              },
              onConfirmDelete: ({ title, message, confirmLabel, onConfirm }) => {
                this.#confirmModal.open({
                  title,
                  message,
                  confirmLabel,
                  busyLabel: settings.Text.DeleteBusyLabel,
                  onConfirm,
                });
              },
              requestRender: (focusId) => {
                this.#render(focusId);
              },
            });
          } else {
            this.#relationshipsSection.setPresetRelationships(this.#presetRelationships);
            this.#relationshipsSection.setDisabled(isBusy);
          }
          relCollapsible.content.append(this.#relationshipsSection.build());
          const relCard = doc.createElement(settings.Tag.Section);
          relCard.className = settings.Css.Card;
          relCard.append(relCollapsible.details);
          root.append(relCard);
        }

        this.#container.replaceChildren(root);
      },
    });
  }

  /**
   * @param {string} labelText
   * @param {HTMLElement} controlEl
   * @param {{required?: boolean, actionButton?: HTMLButtonElement | null}} [options]
   * @returns {HTMLElement}
   */
  #buildField(labelText, controlEl, { required = false, actionButton = null } = {}) {
    const settings = CharacterTemplateEditor.Settings;
    const doc = this.#documentRef;
    const group = doc.createElement(settings.Tag.Div);
    group.className = settings.Css.FieldGroup;

    const label = doc.createElement(settings.Tag.Label);
    label.className = settings.Css.FieldLabel;
    if (typeof controlEl.id === settings.ValueType.String && controlEl.id.length > settings.Zero) {
      label.setAttribute(settings.Attr.For, controlEl.id);
    }
    label.textContent = labelText;
    if (required) {
      const marker = doc.createElement(settings.Tag.Span);
      marker.className = settings.Css.RequiredMarker;
      marker.setAttribute(settings.Attr.AriaHidden, settings.Attr.True);
      marker.textContent = settings.Text.RequiredStar;
      label.append(marker);
    }

    if (actionButton !== null) {
      const headerRow = doc.createElement(settings.Tag.Div);
      headerRow.className = settings.Css.FieldHeader;
      headerRow.append(label, actionButton);
      group.append(headerRow, controlEl);
      return group;
    }

    group.append(label, controlEl);
    return group;
  }

  /**
   * @param {string} label
   * @param {{id?: string, variant?: string, compact?: boolean, busy?: boolean, busyLabel?: string, disabled?: boolean, onClick?: (() => void | Promise<void>) | null}} [options]
   * @returns {HTMLButtonElement}
   */
  #buildButton(
    label,
    {
      id = CharacterTemplateEditor.Settings.Empty,
      variant = CharacterTemplateEditor.Settings.Variant.Secondary,
      compact = false,
      busy = false,
      busyLabel = CharacterTemplateEditor.Settings.Text.Saving,
      disabled = false,
      onClick = null,
    } = {},
  ) {
    const settings = CharacterTemplateEditor.Settings;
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
