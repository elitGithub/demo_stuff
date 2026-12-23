import { AlertBanner } from './AlertBanner.mjs';
import { CollapsibleSection } from './CollapsibleSection.mjs';
import { ErrorText } from './ErrorText.mjs';
import { FocusKeeper } from './FocusKeeper.mjs';
import { GlossaryTab } from './GlossaryTab.mjs';
import { LorebookSection } from './LorebookSection.mjs';
import { ModalLayer } from './ModalLayer.mjs';
import { ModelCatalogView } from './ModelCatalogView.mjs';
import { RelationshipsSection } from './RelationshipsSection.mjs';

export class CharacterModal {
  static #AvatarTokens = Object.freeze([
    { value: 'sage', label: 'Sage' },
    { value: 'rose', label: 'Rose' },
    { value: 'amber', label: 'Amber' },
    { value: 'slate', label: 'Slate' },
    { value: 'plum', label: 'Plum' },
    { value: 'teal', label: 'Teal' },
    { value: 'indigo', label: 'Indigo' },
    { value: 'coral', label: 'Coral' },
  ]);

  static #Mode = Object.freeze({
    View: 'view',
    Edit: 'edit',
  });

  static #Presence = Object.freeze({
    Present: 'present',
    Remote: 'remote',
    Absent: 'absent',
  });

  static #PresenceLabels = Object.freeze({
    present: 'Present',
    remote: 'Remote',
    absent: 'Absent',
  });

  static #PresenceModes = Object.freeze([
    Object.freeze({ value: CharacterModal.#Presence.Present, label: 'Present' }),
    Object.freeze({ value: CharacterModal.#Presence.Remote, label: 'Remote' }),
    Object.freeze({ value: CharacterModal.#Presence.Absent, label: 'Absent' }),
  ]);

  static #LorebookKind = Object.freeze({
    Knowledge: 'knowledge',
  });

  static #LorebookKindLabels = Object.freeze({
    direction: 'Direction',
    status: 'Status',
    knowledge: 'Knowledge',
    want: 'Want',
    belief: 'Belief',
    like: 'Like',
    dislike: 'Dislike',
    sexual_preference: 'Sexual preference',
    trait: 'Trait',
    habit: 'Habit',
    ability: 'Ability',
    other: 'Other',
  });

  static #BasicsSectionKey = 'basics';
  static #AppearanceSectionKey = 'appearance';
  static #KnowsAboutSectionKey = 'knows-about';
  static #LorebookSectionKey = 'lorebook';
  static #RelationshipsSectionKey = 'relationships';
  static #RelationshipsIdPrefix = 'char-rel';
  static #HintPrefix = 'In the book now: ';
  static #ExampleAddButtonId = 'char-example-add';
  static #ExampleInputIdPrefix = 'char-example-';
  static #ExampleRemoveIdPrefix = 'char-example-remove-';
  static #CardFieldIdPrefix = 'char-card-';
  static #CardHintIdPrefix = 'char-card-hint-';
  static #SectionIdPrefix = 'char-section-';

  static #CardSections = Object.freeze([
    Object.freeze({
      key: CharacterModal.#AppearanceSectionKey,
      title: 'Appearance',
      hasExamples: false,
      fields: Object.freeze([
        Object.freeze({ name: 'age', label: 'Age', single: true, book: 'age' }),
        Object.freeze({ name: 'hair', label: 'Hair', single: true, book: 'hair' }),
        Object.freeze({ name: 'eyes', label: 'Eyes', single: true, book: 'eyes' }),
        Object.freeze({ name: 'height', label: 'Height', single: true, book: null }),
        Object.freeze({ name: 'body', label: 'Body', single: false, book: 'build' }),
        Object.freeze({ name: 'face', label: 'Face', single: false, book: 'face' }),
        Object.freeze({ name: 'features', label: 'Distinguishing features', single: false, book: 'features' }),
        Object.freeze({ name: 'hiddenFeatures', label: 'Hidden features', single: false, book: 'hiddenFeatures' }),
      ]),
    }),
    Object.freeze({
      key: 'personality',
      title: 'Personality',
      hasExamples: false,
      fields: Object.freeze([
        Object.freeze({ name: 'personalitySummary', label: 'Personality summary', single: false, book: null }),
        Object.freeze({ name: 'traits', label: 'Traits', single: false, book: null }),
        Object.freeze({ name: 'habits', label: 'Habits', single: false, book: null }),
        Object.freeze({ name: 'behavior', label: 'Behavior', single: false, book: null }),
        Object.freeze({ name: 'likes', label: 'Likes', single: false, book: null }),
        Object.freeze({ name: 'dislikes', label: 'Dislikes', single: false, book: null }),
      ]),
    }),
    Object.freeze({
      key: 'intimacy',
      title: 'Intimacy',
      hasExamples: false,
      fields: Object.freeze([
        Object.freeze({ name: 'sexualityOrientation', label: 'Orientation', single: false, book: null }),
        Object.freeze({ name: 'sexualityKinks', label: 'Kinks', single: false, book: null }),
        Object.freeze({ name: 'sexualityLikes', label: 'Sexual likes', single: false, book: null }),
        Object.freeze({ name: 'sexualityDislikes', label: 'Sexual dislikes', single: false, book: null }),
      ]),
    }),
    Object.freeze({
      key: 'voice',
      title: 'Voice',
      hasExamples: true,
      fields: Object.freeze([
        Object.freeze({ name: 'speakingStyle', label: 'Speaking style', single: false, book: null }),
        Object.freeze({ name: 'speakingQuirks', label: 'Speech quirks', single: false, book: null }),
      ]),
    }),
    Object.freeze({
      key: 'role',
      title: 'Role and portrayal',
      hasExamples: false,
      fields: Object.freeze([
        Object.freeze({ name: 'scenario', label: 'Scenario', single: false, book: null }),
        Object.freeze({ name: 'characterNote', label: 'Character note', single: false, book: null }),
      ]),
    }),
  ]);

  static #ViewFieldGroups = Object.freeze({
    Appearance: Object.freeze([
      Object.freeze({ key: 'age', label: 'Age' }),
      Object.freeze({ key: 'height', label: 'Height' }),
      Object.freeze({ key: 'body', label: 'Body' }),
      Object.freeze({ key: 'hair', label: 'Hair' }),
      Object.freeze({ key: 'eyes', label: 'Eyes' }),
      Object.freeze({ key: 'face', label: 'Face' }),
      Object.freeze({ key: 'features', label: 'Distinguishing features' }),
      Object.freeze({ key: 'hiddenFeatures', label: 'Hidden features' }),
    ]),
    Personality: Object.freeze([
      Object.freeze({ key: 'personalitySummary', label: 'Personality summary' }),
      Object.freeze({ key: 'traits', label: 'Traits' }),
      Object.freeze({ key: 'habits', label: 'Habits' }),
      Object.freeze({ key: 'behavior', label: 'Behavior' }),
      Object.freeze({ key: 'likes', label: 'Likes' }),
      Object.freeze({ key: 'dislikes', label: 'Dislikes' }),
    ]),
    Voice: Object.freeze([
      Object.freeze({ key: 'speakingStyle', label: 'Speaking style' }),
      Object.freeze({ key: 'speakingQuirks', label: 'Speech quirks' }),
    ]),
    Context: Object.freeze([
      Object.freeze({ key: 'scenario', label: 'Scenario' }),
      Object.freeze({ key: 'characterNote', label: 'Character note' }),
    ]),
    Intimate: Object.freeze([
      Object.freeze({ key: 'sexualityOrientation', label: 'Orientation' }),
      Object.freeze({ key: 'sexualityLikes', label: 'Sexual likes' }),
      Object.freeze({ key: 'sexualityDislikes', label: 'Sexual dislikes' }),
      Object.freeze({ key: 'sexualityKinks', label: 'Kinks' }),
    ]),
  });

  static #TextFieldNames = Object.freeze(
    CharacterModal.#CardSections.flatMap((section) => section.fields.map((field) => field.name)),
  );

  static #Ids = Object.freeze({
    Title: 'character-modal-title',
    RefreshModels: 'char-refresh-models',
    Close: 'char-modal-close',
    Cancel: 'char-modal-cancel',
    Save: 'char-modal-save',
    ViewEdit: 'char-view-edit-btn',
    ChangeAvatar: 'char-change-avatar-btn',
    SaveLibraryToggle: 'char-save-library-toggle',
    SaveLibraryForm: 'char-save-library-form',
    SaveLibraryLabel: 'char-save-library-label',
    SaveLibraryCancel: 'char-save-library-cancel',
    SaveLibrarySubmit: 'char-save-library-submit',
    OpenLibraryBtn: 'char-open-library-btn',
    PresencePrefix: 'char-presence-',
    ViewIntimateSection: 'char-view-intimate-section',
    ViewIntimateKey: 'view-intimate',
    NameInput: 'char-name-input',
    SlugInput: 'char-slug-input',
    AliasesInput: 'char-aliases-input',
    KnowledgeDomainsInput: 'char-knowledge-domains-input',
    TierSelect: 'char-tier-select',
    InitialsInput: 'char-initials-input',
    PlayerCheckbox: 'char-player-checkbox',
    ModelInput: 'char-model-input',
    ModelFilter: 'char-model-filter',
    ModelPicker: 'char-model-picker',
    AvatarTokenPrefix: 'char-avatar-',
    HiddenKnownByPrefix: 'char-hidden-known-by-',
    KnownGlossaryPrefix: 'char-known-glossary-',
    KnownHiddenFeaturePrefix: 'char-known-hidden-feature-',
  });

  static #Css = Object.freeze({
    Backdrop: 'modal-backdrop',
    Card: 'modal-card character-modal-card',
    Header: 'modal-header sheet-modal-header',
    HeaderMain: 'sheet-header-main',
    PortraitFrame: 'sheet-portrait-frame',
    PreviewImgClass: 'char-avatar-preview-img',
    BadgePrefix: 'char-avatar-preview-badge avatar-',
    Identity: 'sheet-identity',
    Title: 'modal-title',
    Badges: 'pill-group',
    Meta: 'item-meta',
    Body: 'modal-body sheet-modal-body',
    ScrollSelector: '.modal-card',
    ActionBar: 'sheet-action-bar',
    ActionButtons: 'sheet-action-buttons',
    PresenceBar: 'pill-group sheet-presence-bar',
    PillBtn: 'pill-btn',
    ViewGrid: 'character-view-grid',
    ViewGridSingle: 'character-view-grid is-single-col',
    EditGrid: 'character-edit-grid',
    Column: 'character-col',
    Section: 'sheet-section',
    SectionTitle: 'section-title',
    FieldGrid: 'sheet-field-list',
    FieldRow: 'sheet-field-row',
    FieldLabel: 'sheet-field-label',
    FieldValue: 'sheet-field-value',
    SpeechList: 'sheet-speech-list',
    SpeechItem: 'sheet-speech-item',
    LorebookList: 'card-list',
    LorebookCard: 'item-card',
    LorebookHead: 'item-card-row',
    LorebookText: 'item-copy',
    TagPill: 'tag-pill',
    TagWarning: 'is-warning',
    TagSuccess: 'is-success',
    TagDanger: 'is-danger',
    AlertDanger: 'inline-alert is-danger',
    AlertWarning: 'inline-alert is-warning',
    AlertSuccess: 'inline-alert is-success',
    SaveLibraryForm: 'lorebook-form char-save-library-form',
    SaveLibrarySuccessRow: 'save-template-success-row',
    ActionRowEnd: 'action-row-end',
    Button: 'btn',
    Primary: 'btn-primary',
    Secondary: 'btn-secondary',
    Ghost: 'btn-ghost',
    Compact: 'btn-compact',
    Active: 'is-active',
    Loading: 'is-loading',
    FieldGroup: 'field-group',
    ControlLabel: 'field-label',
    Control: 'field-control',
    RequiredMarker: 'required-marker',
    GridTwo: 'form-grid-two',
    CheckboxRow: 'checkbox-row',
    CheckboxGrid: 'template-checkbox-grid',
    KnowsAboutHint: 'knows-about-hint',
    KnowsAboutHintHidden: 'knows-about-hint is-hidden',
    ModelSlotGroup: 'model-slot-group',
    ActionRowSplit: 'action-row-split',
    ModelPickerSelect: 'field-control model-picker-select',
    TokenPicker: 'token-picker',
    TokenOption: 'token-option',
    TokenOptionActive: 'token-option is-active',
    AvatarSwatchPrefix: 'avatar-swatch avatar-',
    ExampleRow: 'example-row',
    FieldHint: 'field-hint',
    FieldHintHidden: 'field-hint is-hidden',
    Footer: 'modal-footer',
    FooterActions: 'modal-footer-actions',
    AvatarPlayerToken: 'player',
    AvatarSlateToken: 'slate',
  });

  static #Copy = Object.freeze({
    Empty: '',
    Space: ' ',
    Underscore: '_',
    EditTitle: 'Edit Character',
    AddTitle: 'Add Character',
    DefaultName: 'Character',
    DefaultInitials: 'CH',
    PortraitAltSuffix: ' portrait',
    AtPrefix: '@',
    PlayerBadge: 'Player',
    MainBadge: 'Main',
    RecurringBadge: 'Recurring',
    ArchivedBadge: 'Archived',
    AliasesPrefix: 'Aliases: ',
    AliasesSeparator: ', ',
    KnowledgeDomainsPrefix: 'Knowledge domains: ',
    KnowledgeDomainsLabel: 'Knowledge domains',
    KnowledgeDomainsPlaceholder: 'Comma-separated domains (e.g. arcane, nobility, military)',
    HiddenFeaturesKnownByLabel: 'Hidden features known by',
    RemovedKnowerSuffix: ' (removed)',
    ArchivedKnowerSuffix: ' (archived)',
    KnowsAboutTitle: 'Knows about',
    KnownGlossaryLabel: 'Glossary deep knowledge',
    KnownHiddenFeaturesLabel: "Other characters' hidden features",
    ViaDomainHint: '(via domain)',
    Close: 'Close',
    Edit: 'Edit',
    ChangeAvatar: 'Change avatar',
    SaveToLibrary: 'Save to Library',
    SaveLibraryLabel: 'Label',
    SaveLibraryPlaceholder: 'Character template label (max 120 chars)',
    SaveLibrarySuccessPrefix: 'Saved "',
    SaveLibrarySuccessSuffix: '" to Library.',
    OpenLibrary: 'Open Library',
    SaveLibraryLabelParenOpen: ' (',
    SaveLibraryLabelParenClose: ')',
    ErrorLibraryLabelRequired: 'Label is required.',
    ErrorLibraryLabelTooLong: 'Label must be at most 120 characters.',
    ErrorLibraryLabelForbidden: 'Label must not contain <, >, or control characters.',
    PlayerRoleValue: 'player',
    PlayerLibraryTab: 'player_personas',
    CastLibraryTab: 'cast_cards',
    UnsavedAvatarHint: 'Save character first to add or generate an avatar.',
    Cancel: 'Cancel',
    Save: 'Save',
    Saving: 'Saving...',
    DiscardTitle: 'Discard unsaved changes?',
    DiscardMessage: 'You have unsaved changes in this character form. Discard them?',
    DiscardConfirm: 'Discard',
    DiscardBusy: 'Discarding...',
    DiscardSubformTitle: 'Discard open draft?',
    DiscardSubformMessage: 'An inline Lorebook or Relationship form has unsaved edits. Save the character and discard those edits?',
    DiscardSubformConfirm: 'Save & discard',
    AppearanceTitle: 'Appearance',
    VoiceTitle: 'Voice & Speech',
    SpeechExamplesTitle: 'Speech examples',
    PersonalityTitle: 'Personality & Behavior',
    ContextTitle: 'Context & Notes',
    IntimateTitle: 'Intimate Preferences',
    LorebookTitle: 'Character Lorebook',
    LorebookLoading: 'Loading lorebook...',
    LorebookEmpty: 'No current lorebook entries yet.',
    KnowledgePrefix: 'Knows about ',
    BasicsTitle: 'Basics',
    NameLabel: 'Name (max 60)',
    NamePlaceholder: 'Character name',
    SlugLabel: 'Slug',
    SlugPlaceholder: 'lowercase_slug',
    SlugPattern: '^[a-z0-9][a-z0-9_-]{0,47}$',
    AliasesLabel: 'Aliases',
    AliasesPlaceholder: 'Comma-separated aliases (optional)',
    TierLabel: 'Tier',
    MainTier: 'Main',
    RecurringTier: 'Recurring',
    InitialsLabel: 'Avatar initials',
    InitialsPlaceholder: 'Auto',
    PlayerLabel: 'Player character (POV protagonist)',
    ModelOverrideLabel: 'Model override',
    ModelOverridePlaceholder: 'Optional OpenRouter model override',
    ModelFilterPlaceholder: 'Filter models...',
    ModelQuickPickLabel: 'Model override quick pick',
    TierDefaultPlaceholder: 'Use tier default (no override)',
    AvatarTokenLabel: 'Avatar color token',
    SpeechExampleAriaPrefix: 'Speech example ',
    RemoveLabel: 'Remove',
    AddExampleLabel: 'Add example',
    RequiredStar: '*',
    CurrentEntryState: 'current',
    ErrorNameRequired: 'Name is required.',
    ErrorNameTooLong: 'Name must be 60 characters or fewer.',
    ErrorNameReserved: 'Name "Narrator" is reserved.',
    ErrorSlugInvalid: 'Slug must start with a-z or 0-9 and contain only a-z, 0-9, _, or - (max 48 chars).',
    ErrorSlugReserved: 'Slug "narrator" is reserved.',
    ReservedNarrator: 'narrator',
  });

  static #Tier = Object.freeze({
    Main: 'main',
    Recurring: 'recurring',
  });

  static #Variant = Object.freeze({
    Primary: 'primary',
    Secondary: 'secondary',
    Ghost: 'ghost',
  });

  static #Tag = Object.freeze({
    Div: 'div',
    Form: 'form',
    HeadingTwo: 'h2',
    HeadingThree: 'h3',
    Span: 'span',
    Paragraph: 'p',
    Button: 'button',
    Input: 'input',
    Textarea: 'textarea',
    Select: 'select',
    Option: 'option',
    Label: 'label',
    Img: 'img',
    Ul: 'ul',
    Li: 'li',
    Section: 'section',
  });

  static #Attr = Object.freeze({
    Role: 'role',
    Dialog: 'dialog',
    RadioGroup: 'radiogroup',
    Radio: 'radio',
    AriaModal: 'aria-modal',
    AriaLabelledBy: 'aria-labelledby',
    AriaLabel: 'aria-label',
    AriaRequired: 'aria-required',
    AriaInvalid: 'aria-invalid',
    AriaChecked: 'aria-checked',
    AriaHidden: 'aria-hidden',
    For: 'for',
    True: 'true',
    False: 'false',
    TextType: 'text',
    SearchType: 'search',
    CheckboxType: 'checkbox',
    ButtonType: 'button',
    SubmitType: 'submit',
  });

  static #Event = Object.freeze({
    Click: 'click',
    Input: 'input',
    Change: 'change',
    Submit: 'submit',
    Keydown: 'keydown',
    Error: 'error',
    Escape: 'Escape',
  });

  static #Type = Object.freeze({
    Object: 'object',
    Function: 'function',
    String: 'string',
    Undefined: 'undefined',
  });

  static #Numbers = Object.freeze({
    Zero: 0,
    One: 1,
    Two: 2,
    Three: 3,
    Four: 4,
    MaxNameLength: 60,
    MaxLibraryLabelLength: 120,
    MaxSlugLength: 48,
    ViewLoreLimit: 50,
  });

  static #Pattern = Object.freeze({
    Slug: /^[a-z0-9][a-z0-9_-]{0,47}$/,
    SlugReplace: /[^a-z0-9_-]+/g,
    SlugTrimEdges: /^[_-]+|[_-]+$/g,
    Whitespace: /\s+/,
    CollapseWhitespace: /\s+/g,
    SingleLineForbidden: /[\p{Cc}\u2028\u2029<>]/u,
    SingleLineForbiddenGlobal: /[\p{Cc}\u2028\u2029<>]+/gu,
    Comma: ',',
  });

  static #Error = Object.freeze({
    Options: 'CharacterModal options must be a plain object.',
    ModalRoot: 'modalRoot element is required.',
    OnSave: 'onSave callback is required.',
    Api: 'api client is required.',
    AvatarUrlBuilder: 'avatarUrlBuilder must be a function or null.',
    OnChangeAvatar: 'onChangeAvatar must be a function or null.',
    OnSetPresence: 'onSetPresence must be a function or null.',
    OnSaveToLibrary: 'onSaveToLibrary must be a function or null.',
    OnOpenLibrary: 'onOpenLibrary must be a function or null.',
    OnConfirmAction: 'onConfirmAction must be a function or null.',
    IsConfirmOpen: 'isConfirmOpen must be a function or null.',
  });

  static #ValidAvatarTokens = new Set(CharacterModal.#AvatarTokens.map((entry) => entry.value));

  #modalRoot;
  #documentRef;
  #onSave;
  #api;
  #onEntriesChanged;
  #onRelationshipsChanged;
  #onConfirmDelete;
  #onConfirmAction;
  #isConfirmOpen;
  #avatarUrlBuilder;
  #onChangeAvatar;
  #onSetPresence;
  #onSaveToLibrary;
  #onOpenLibrary;
  #lorebook = null;
  #relationships = null;
  #state = null;
  #keyHandler = null;
  #backdropElement = null;
  #firstWarningElement = null;
  #viewLoreSeq = 0;
  #saveLibrarySeq = 0;

  /**
   * @param {{modalRoot: HTMLElement, documentRef?: Document | null, onSave: (payload: Record<string, unknown>, existingCharacter: object | null) => Promise<object | void>, api: object, onEntriesChanged?: (() => void) | null, onRelationshipsChanged?: (() => void) | null, onConfirmDelete?: ((config: {title: string, message: string, confirmLabel: string, onConfirm: () => Promise<void> | void}) => void) | null, onConfirmAction?: ((config: {title: string, message: string, confirmLabel: string, busyLabel: string, onConfirm: () => Promise<void> | void}) => void) | null, isConfirmOpen?: (() => boolean) | null, avatarUrlBuilder?: ((characterId: string, updatedAt: string | null) => string) | null, onChangeAvatar?: ((character: object, triggerElement: HTMLElement) => void) | null, onSetPresence?: ((characterId: string, mode: string) => Promise<void>) | null, onSaveToLibrary?: ((character: object, payload: {label: string}) => Promise<object | null>) | null, onOpenLibrary?: ((options: {tab: string, characterTemplateId: string | null}) => void) | null}} [options]
   * @throws {TypeError}
   */
  constructor(options = {}) {
    if (options === null || typeof options !== CharacterModal.#Type.Object || Array.isArray(options)) {
      throw new TypeError(CharacterModal.#Error.Options);
    }
    const {
      modalRoot,
      documentRef = null,
      onSave,
      api,
      onEntriesChanged = null,
      onRelationshipsChanged = null,
      onConfirmDelete = null,
      onConfirmAction = null,
      isConfirmOpen = null,
      avatarUrlBuilder = null,
      onChangeAvatar = null,
      onSetPresence = null,
      onSaveToLibrary = null,
      onOpenLibrary = null,
    } = options;
    if (modalRoot === null || typeof modalRoot !== CharacterModal.#Type.Object) {
      throw new TypeError(CharacterModal.#Error.ModalRoot);
    }
    if (typeof onSave !== CharacterModal.#Type.Function) {
      throw new TypeError(CharacterModal.#Error.OnSave);
    }
    if (api === null || typeof api !== CharacterModal.#Type.Object) {
      throw new TypeError(CharacterModal.#Error.Api);
    }
    if (avatarUrlBuilder !== null && typeof avatarUrlBuilder !== CharacterModal.#Type.Function) {
      throw new TypeError(CharacterModal.#Error.AvatarUrlBuilder);
    }
    if (onChangeAvatar !== null && typeof onChangeAvatar !== CharacterModal.#Type.Function) {
      throw new TypeError(CharacterModal.#Error.OnChangeAvatar);
    }
    if (onSetPresence !== null && typeof onSetPresence !== CharacterModal.#Type.Function) {
      throw new TypeError(CharacterModal.#Error.OnSetPresence);
    }
    if (onSaveToLibrary !== null && typeof onSaveToLibrary !== CharacterModal.#Type.Function) {
      throw new TypeError(CharacterModal.#Error.OnSaveToLibrary);
    }
    if (onOpenLibrary !== null && typeof onOpenLibrary !== CharacterModal.#Type.Function) {
      throw new TypeError(CharacterModal.#Error.OnOpenLibrary);
    }
    if (onConfirmAction !== null && typeof onConfirmAction !== CharacterModal.#Type.Function) {
      throw new TypeError(CharacterModal.#Error.OnConfirmAction);
    }
    if (isConfirmOpen !== null && typeof isConfirmOpen !== CharacterModal.#Type.Function) {
      throw new TypeError(CharacterModal.#Error.IsConfirmOpen);
    }
    this.#modalRoot = modalRoot;
    this.#documentRef = documentRef ?? (typeof document !== CharacterModal.#Type.Undefined ? document : null);
    this.#onSave = onSave;
    this.#api = api;
    this.#onEntriesChanged = onEntriesChanged;
    this.#onRelationshipsChanged = typeof onRelationshipsChanged === CharacterModal.#Type.Function
      ? onRelationshipsChanged
      : null;
    this.#onConfirmDelete = typeof onConfirmDelete === CharacterModal.#Type.Function ? onConfirmDelete : null;
    this.#onConfirmAction = onConfirmAction;
    this.#isConfirmOpen = isConfirmOpen ?? (() => false);
    this.#avatarUrlBuilder = avatarUrlBuilder;
    this.#onChangeAvatar = onChangeAvatar;
    this.#onSetPresence = onSetPresence;
    this.#onSaveToLibrary = onSaveToLibrary;
    this.#onOpenLibrary = onOpenLibrary;
  }

  /**
   * @param {string} name
   * @returns {string}
   */
  static fieldLabel(name) {
    return CharacterModal.#CardSections
      .flatMap((section) => section.fields)
      .find((field) => field.name === name).label;
  }

  /**
   * @returns {boolean}
   */
  isOpen() {
    return this.#state !== null;
  }

  /**
   * @returns {boolean}
   * @throws {TypeError}
   */
  hasUnsavedMainChanges() {
    return (
      this.#state !== null &&
      this.#state.mode === CharacterModal.#Mode.Edit &&
      CharacterModal.#serializeValues(this.#state.values) !== this.#state.initialValuesSnapshot
    );
  }

  /**
   * @returns {boolean}
   */
  hasUnsavedSubformChanges() {
    return (
      (this.#lorebook !== null && this.#lorebook.hasUnsavedChanges()) ||
      (this.#relationships !== null && this.#relationships.hasUnsavedChanges())
    );
  }

  /**
   * @returns {boolean}
   * @throws {TypeError}
   */
  hasUnsavedChanges() {
    return this.hasUnsavedMainChanges() || this.hasUnsavedSubformChanges();
  }

  /**
   * @returns {string | null}
   */
  getOpenCharacterId() {
    return this.#state?.character?.id ?? null;
  }

  /**
   * @param {{character?: object | null, campaignId?: string | null, campaignTitle?: string, castCharacters?: ReadonlyArray<object>, glossaryEntries?: ReadonlyArray<object>, mode?: string, presence?: string, showPresence?: boolean, triggerElement?: HTMLElement | null, bookHints?: Record<string, string> | null, modelCatalog?: object | null, modelCatalogLoading?: boolean, modelCatalogError?: string | null, onRefreshModels?: (() => Promise<void>) | null}} [options]
   * @returns {void}
   */
  open({
    character = null,
    campaignId = null,
    campaignTitle = CharacterModal.#Copy.Empty,
    castCharacters = [],
    glossaryEntries = [],
    mode = CharacterModal.#Mode.Edit,
    presence = CharacterModal.#Presence.Absent,
    showPresence = false,
    triggerElement = null,
    bookHints = null,
    modelCatalog = null,
    modelCatalogLoading = false,
    modelCatalogError = null,
    onRefreshModels = null,
  } = {}) {
    this.close({ restoreFocus: false });
    const hasCharacter = character !== null && typeof character === CharacterModal.#Type.Object;
    const normalizedMode = hasCharacter && mode === CharacterModal.#Mode.View
      ? CharacterModal.#Mode.View
      : CharacterModal.#Mode.Edit;
    const normalizedCharacter = hasCharacter
      ? {
          ...character,
          bookHints: bookHints !== null && typeof bookHints === CharacterModal.#Type.Object
            ? bookHints
            : (character.bookHints ?? {}),
        }
      : null;

    const triggerId = typeof triggerElement?.id === CharacterModal.#Type.String &&
      triggerElement.id.trim().length > CharacterModal.#Numbers.Zero
      ? triggerElement.id.trim()
      : null;

    const initialValues = CharacterModal.#buildValues(normalizedCharacter, bookHints);
    this.#state = {
      character: normalizedCharacter,
      campaignId,
      campaignTitle: typeof campaignTitle === CharacterModal.#Type.String
        ? campaignTitle.trim()
        : CharacterModal.#Copy.Empty,
      castCharacters: Array.isArray(castCharacters) ? [...castCharacters] : [],
      glossaryEntries: Array.isArray(glossaryEntries) ? [...glossaryEntries] : [],
      mode: normalizedMode,
      openedInView: normalizedMode === CharacterModal.#Mode.View && normalizedCharacter !== null,
      presence: CharacterModal.#normalizePresence(presence),
      showPresence: Boolean(showPresence),
      triggerElement,
      triggerId,
      modelCatalog,
      onRefreshModels,
      catalogLoading: Boolean(modelCatalogLoading),
      catalogError: typeof modelCatalogError === CharacterModal.#Type.String
        ? modelCatalogError
        : CharacterModal.#Copy.Empty,
      dismissedCatalogWarning: CharacterModal.#Copy.Empty,
      refreshFocusPending: false,
      modelFilter: CharacterModal.#Copy.Empty,
      slugManuallyEdited: hasCharacter,
      openViewSections: new Set(),
      openEditSections: new Set([CharacterModal.#BasicsSectionKey]),
      values: initialValues,
      initialValuesSnapshot: CharacterModal.#serializeValues(initialValues),
      busy: false,
      presenceBusy: false,
      presenceError: CharacterModal.#Copy.Empty,
      saveLibraryOpen: false,
      saveLibraryLabel: CharacterModal.#Copy.Empty,
      saveLibraryBusy: false,
      saveLibraryError: CharacterModal.#Copy.Empty,
      saveLibraryInvalid: false,
      savedLibraryNotice: null,
      errorMessage: CharacterModal.#Copy.Empty,
      warnings: [],
      viewLoreLoading: false,
      viewLoreEntries: [],
      viewLoreError: CharacterModal.#Copy.Empty,
    };

    if (normalizedMode === CharacterModal.#Mode.Edit) {
      this.#lorebook = this.#createLorebook(this.#state.character, { isOpen: false });
      this.#relationships = this.#createRelationships(this.#state.character, { isOpen: false });
    } else {
      this.#lorebook = null;
      this.#relationships = this.#createRelationships(this.#state.character, { isOpen: false });
      this.#loadViewLorebook();
    }

    if (this.#documentRef !== null && typeof this.#documentRef.addEventListener === CharacterModal.#Type.Function) {
      this.#keyHandler = (event) => {
        if (event.key === CharacterModal.#Event.Escape) {
          if (this.#isConfirmOpen()) {
            return;
          }
          if (this.#state !== null && !this.#isBusy()) {
            event.preventDefault();
            this.#requestDismiss({ returnToView: false });
          }
        }
      };
      this.#documentRef.addEventListener(CharacterModal.#Event.Keydown, this.#keyHandler);
    }

    this.#render({ focusInitial: true });
  }

  /**
   * @param {object} character
   * @param {{presence?: string, castCharacters?: ReadonlyArray<object>, glossaryEntries?: ReadonlyArray<object>}} [options]
   * @returns {void}
   */
  updateCharacter(character, { presence, castCharacters, glossaryEntries } = {}) {
    if (
      this.#state === null ||
      character === null ||
      typeof character !== CharacterModal.#Type.Object ||
      character.id !== this.#state.character?.id
    ) {
      return;
    }
    this.#state.character = CharacterModal.#mergeCharacter(this.#state.character, character);
    if (typeof presence === CharacterModal.#Type.String) {
      this.#state.presence = CharacterModal.#normalizePresence(presence);
    }
    if (Array.isArray(castCharacters)) {
      this.#state.castCharacters = [...castCharacters];
    }
    if (Array.isArray(glossaryEntries)) {
      this.#state.glossaryEntries = [...glossaryEntries];
    }
    this.#keepRender();
  }

  /**
   * @param {ReadonlyArray<object>} glossaryEntries
   * @returns {void}
   */
  setGlossaryEntries(glossaryEntries) {
    if (this.#state === null || !Array.isArray(glossaryEntries)) {
      return;
    }
    this.#state.glossaryEntries = [...glossaryEntries];
    this.#keepRender();
  }

  /**
   * @param {object | null} modelCatalog
   * @returns {void}
   */
  setModelCatalog(modelCatalog) {
    if (this.#state === null) {
      return;
    }
    this.#state.modelCatalog = modelCatalog;
    this.#state.catalogLoading = false;
    this.#state.catalogError = CharacterModal.#Copy.Empty;
    this.#state.dismissedCatalogWarning = CharacterModal.#Copy.Empty;
    this.#renderCatalogUpdate();
  }

  /**
   * @param {boolean} isLoading
   * @returns {void}
   */
  setModelCatalogLoading(isLoading) {
    if (this.#state === null) {
      return;
    }
    this.#state.catalogLoading = Boolean(isLoading);
    if (this.#state.catalogLoading) {
      this.#state.catalogError = CharacterModal.#Copy.Empty;
    }
    this.#renderCatalogUpdate();
  }

  /**
   * @param {unknown} errorMessage
   * @returns {void}
   */
  setModelCatalogError(errorMessage) {
    if (this.#state === null) {
      return;
    }
    this.#state.catalogLoading = false;
    this.#state.catalogError = typeof errorMessage === CharacterModal.#Type.String
      ? errorMessage
      : String(errorMessage ?? CharacterModal.#Copy.Empty);
    this.#renderCatalogUpdate();
  }

  /**
   * @param {{restoreFocus?: boolean}} [options]
   * @returns {void}
   */
  close({ restoreFocus = true } = {}) {
    const previousTrigger = this.#state?.triggerElement ?? null;
    const previousTriggerId = this.#state?.triggerId ?? null;
    this.#viewLoreSeq += CharacterModal.#Numbers.One;
    this.#saveLibrarySeq += CharacterModal.#Numbers.One;
    if (
      this.#keyHandler !== null &&
      this.#documentRef !== null &&
      typeof this.#documentRef.removeEventListener === CharacterModal.#Type.Function
    ) {
      this.#documentRef.removeEventListener(CharacterModal.#Event.Keydown, this.#keyHandler);
    }
    this.#keyHandler = null;
    this.#state = null;
    this.#lorebook = null;
    this.#relationships = null;
    this.#firstWarningElement = null;
    ModalLayer.unmount(this.#modalRoot, this.#backdropElement);
    this.#backdropElement = null;
    if (restoreFocus) {
      if (
        previousTrigger !== null &&
        previousTrigger.isConnected !== false &&
        typeof previousTrigger.focus === CharacterModal.#Type.Function
      ) {
        previousTrigger.focus();
      } else if (previousTriggerId !== null && this.#documentRef !== null) {
        const liveTrigger = typeof this.#documentRef.getElementById === CharacterModal.#Type.Function
          ? this.#documentRef.getElementById(previousTriggerId)
          : (typeof this.#documentRef.querySelector === CharacterModal.#Type.Function
            ? this.#documentRef.querySelector(`#${previousTriggerId}`)
            : null);
        if (
          liveTrigger !== null &&
          liveTrigger.isConnected !== false &&
          typeof liveTrigger.focus === CharacterModal.#Type.Function
        ) {
          liveTrigger.focus();
        }
      }
    }
  }

  /**
   * @param {object | null} existingCharacter
   * @param {object} incomingCharacter
   * @returns {object}
   */
  static #mergeCharacter(existingCharacter, incomingCharacter) {
    const baseCharacter = existingCharacter !== null && typeof existingCharacter === CharacterModal.#Type.Object
      ? existingCharacter
      : {};
    const preservedHints = baseCharacter.bookHints;
    const merged = {
      ...baseCharacter,
      ...incomingCharacter,
    };
    if (incomingCharacter.bookHints === undefined && preservedHints !== undefined) {
      merged.bookHints = preservedHints;
    }
    return merged;
  }

  /**
   * @param {unknown} rawPresence
   * @returns {string}
   */
  static #normalizePresence(rawPresence) {
    if (rawPresence === CharacterModal.#Presence.Present) {
      return CharacterModal.#Presence.Present;
    }
    if (rawPresence === CharacterModal.#Presence.Remote) {
      return CharacterModal.#Presence.Remote;
    }
    return CharacterModal.#Presence.Absent;
  }

  /**
   * @returns {boolean}
   */
  #isBusy() {
    return this.#state !== null && (this.#state.busy || this.#state.presenceBusy || this.#state.saveLibraryBusy);
  }

  /**
   * @param {{returnToView?: boolean}} [options]
   * @returns {void}
   * @throws {TypeError}
   */
  #requestDismiss({ returnToView = false } = {}) {
    if (this.#state === null || this.#isBusy()) {
      return;
    }
    const performDismiss = () => {
      if (this.#state === null) {
        return;
      }
      if (returnToView && this.#state.openedInView && this.#state.character !== null) {
        this.#returnToView(null);
      } else {
        this.close();
      }
    };
    if (!this.hasUnsavedChanges() || this.#onConfirmAction === null) {
      performDismiss();
      return;
    }
    this.#onConfirmAction({
      title: CharacterModal.#Copy.DiscardTitle,
      message: CharacterModal.#Copy.DiscardMessage,
      confirmLabel: CharacterModal.#Copy.DiscardConfirm,
      busyLabel: CharacterModal.#Copy.DiscardBusy,
      onConfirm: performDismiss,
    });
  }

  /**
   * @param {{name: string, slug: string, aliasesText: string, knowledgeDomainsText: string, knownGlossaryIds: ReadonlyArray<string>, knownHiddenFeatureCharacterIds: ReadonlyArray<string>, tier: string, isPlayer: boolean, modelOverride: string, card: Record<string, string>, speechExamples: ReadonlyArray<string>, hiddenFeaturesKnownBy: ReadonlyArray<string>, avatarToken: string, avatarInitials: string}} values
   * @returns {string}
   * @throws {TypeError}
   */
  static #serializeValues(values) {
    const sortedCardEntries = Object.keys(values.card)
      .sort()
      .map((fieldName) => [fieldName, values.card[fieldName]]);
    return JSON.stringify({
      name: values.name,
      slug: values.slug,
      aliasesText: values.aliasesText,
      knowledgeDomainsText: values.knowledgeDomainsText,
      knownGlossaryIds: [...values.knownGlossaryIds].sort(),
      knownHiddenFeatureCharacterIds: [...values.knownHiddenFeatureCharacterIds].sort(),
      tier: values.tier,
      isPlayer: values.isPlayer,
      modelOverride: values.modelOverride,
      card: Object.fromEntries(sortedCardEntries),
      speechExamples: [...values.speechExamples],
      hiddenFeaturesKnownBy: [...values.hiddenFeaturesKnownBy].sort(),
      avatarToken: values.avatarToken,
      avatarInitials: values.avatarInitials,
    });
  }

  /**
   * @param {object} state
   * @returns {void}
   */
  #resetSaveLibraryState(state) {
    this.#saveLibrarySeq += CharacterModal.#Numbers.One;
    state.saveLibraryOpen = false;
    state.saveLibraryLabel = CharacterModal.#Copy.Empty;
    state.saveLibraryBusy = false;
    state.saveLibraryError = CharacterModal.#Copy.Empty;
    state.saveLibraryInvalid = false;
  }

  /**
   * @returns {void}
   */
  #renderCatalogUpdate() {
    if (this.#state.mode !== CharacterModal.#Mode.Edit) {
      return;
    }
    const refreshReturn = FocusKeeper.takeRefreshReturn({
      isLoading: this.#state.catalogLoading,
      isPending: this.#state.refreshFocusPending,
      refreshButtonId: CharacterModal.#Ids.RefreshModels,
    });
    this.#state.refreshFocusPending = refreshReturn.isPending;
    this.#keepRender(refreshReturn.returnFocusId);
  }

  /**
   * @param {{id?: string, name?: string, slug?: string, aliases?: Array<string>, knowledgeDomains?: Array<string>, knownGlossaryIds?: Array<string>, knownHiddenFeatureCharacterIds?: Array<string>, tier?: string, isPlayer?: boolean, modelOverride?: string | null, card?: Record<string, string | Array<string>>, bookHints?: Record<string, string>, avatarToken?: string, avatarInitials?: string} | null} character
   * @param {Record<string, string> | null} [bookHintsOverride]
   * @returns {{name: string, slug: string, aliasesText: string, knowledgeDomainsText: string, tier: string, isPlayer: boolean, modelOverride: string, card: Record<string, string>, speechExamples: Array<string>, hiddenFeaturesKnownBy: Array<string>, knownGlossaryIds: Array<string>, knownHiddenFeatureCharacterIds: Array<string>, bookHints: Record<string, string>, avatarToken: string, avatarInitials: string}}
   */
  static #buildValues(character, bookHintsOverride = null) {
    const isExisting = character !== null;
    const currentId = isExisting && typeof character.id === CharacterModal.#Type.String ? character.id : null;
    const cardSource = isExisting && character.card !== null && typeof character.card === CharacterModal.#Type.Object
      ? character.card
      : {};
    const hintsSource = bookHintsOverride !== null && typeof bookHintsOverride === CharacterModal.#Type.Object
      ? bookHintsOverride
      : (isExisting && character.bookHints !== null && typeof character.bookHints === CharacterModal.#Type.Object
        ? character.bookHints
        : {});
    return {
      name: isExisting ? String(character.name ?? CharacterModal.#Copy.Empty) : CharacterModal.#Copy.Empty,
      slug: isExisting ? String(character.slug ?? CharacterModal.#Copy.Empty) : CharacterModal.#Copy.Empty,
      aliasesText: isExisting && Array.isArray(character.aliases)
        ? character.aliases.join(CharacterModal.#Copy.AliasesSeparator)
        : CharacterModal.#Copy.Empty,
      knowledgeDomainsText: isExisting && Array.isArray(character.knowledgeDomains)
        ? character.knowledgeDomains.join(CharacterModal.#Copy.AliasesSeparator)
        : CharacterModal.#Copy.Empty,
      tier: isExisting && character.tier === CharacterModal.#Tier.Recurring
        ? CharacterModal.#Tier.Recurring
        : CharacterModal.#Tier.Main,
      isPlayer: isExisting ? Boolean(character.isPlayer) : false,
      modelOverride: isExisting && typeof character.modelOverride === CharacterModal.#Type.String
        ? character.modelOverride
        : CharacterModal.#Copy.Empty,
      card: Object.fromEntries(
        CharacterModal.#TextFieldNames.map((fieldName) => [
          fieldName,
          isExisting && typeof cardSource[fieldName] === CharacterModal.#Type.String
            ? cardSource[fieldName]
            : CharacterModal.#Copy.Empty,
        ]),
      ),
      speechExamples: isExisting && Array.isArray(cardSource.speechExamples)
        ? [...cardSource.speechExamples]
        : [],
      hiddenFeaturesKnownBy: isExisting && Array.isArray(cardSource.hiddenFeaturesKnownBy)
        ? cardSource.hiddenFeaturesKnownBy.filter(
            (knowerId) =>
              typeof knowerId === CharacterModal.#Type.String &&
              knowerId.trim().length > CharacterModal.#Numbers.Zero,
          )
        : [],
      knownGlossaryIds: isExisting && Array.isArray(character.knownGlossaryIds)
        ? [...new Set(
            character.knownGlossaryIds
              .filter((entryId) => typeof entryId === CharacterModal.#Type.String)
              .map((entryId) => entryId.trim())
              .filter((entryId) => entryId.length > CharacterModal.#Numbers.Zero),
          )]
        : [],
      knownHiddenFeatureCharacterIds: isExisting && Array.isArray(character.knownHiddenFeatureCharacterIds)
        ? [...new Set(
            character.knownHiddenFeatureCharacterIds
              .filter((subjectId) => typeof subjectId === CharacterModal.#Type.String)
              .map((subjectId) => subjectId.trim())
              .filter(
                (subjectId) =>
                  subjectId.length > CharacterModal.#Numbers.Zero &&
                  subjectId !== currentId,
              ),
          )]
        : [],
      bookHints: hintsSource,
      avatarToken: isExisting && typeof character.avatarToken === CharacterModal.#Type.String
        ? character.avatarToken
        : CharacterModal.#Css.AvatarSlateToken,
      avatarInitials: isExisting && typeof character.avatarInitials === CharacterModal.#Type.String
        ? character.avatarInitials
        : CharacterModal.#Copy.Empty,
    };
  }

  /**
   * @returns {void}
   */
  #loadViewLorebook() {
    if (this.#state === null || this.#state.character === null) {
      return;
    }
    const state = this.#state;
    const character = state.character;
    if (
      character.isPlayer === true ||
      typeof this.#api?.listCardEntries !== CharacterModal.#Type.Function ||
      typeof state.campaignId !== CharacterModal.#Type.String ||
      typeof character.id !== CharacterModal.#Type.String
    ) {
      state.viewLoreLoading = false;
      state.viewLoreEntries = [];
      state.viewLoreError = CharacterModal.#Copy.Empty;
      return;
    }

    this.#viewLoreSeq += CharacterModal.#Numbers.One;
    this.#saveLibrarySeq += CharacterModal.#Numbers.One;
    const loreSeq = this.#viewLoreSeq;
    state.viewLoreLoading = true;
    state.viewLoreEntries = [];
    state.viewLoreError = CharacterModal.#Copy.Empty;

    void (async () => {
      try {
        const response = await this.#api.listCardEntries(state.campaignId, character.id, {
          state: CharacterModal.#Copy.CurrentEntryState,
          limit: CharacterModal.#Numbers.ViewLoreLimit,
        });
        if (
          loreSeq !== this.#viewLoreSeq ||
          this.#state !== state ||
          state.mode !== CharacterModal.#Mode.View ||
          state.character?.id !== character.id
        ) {
          return;
        }
        state.viewLoreEntries = Array.isArray(response)
          ? response
          : (Array.isArray(response?.items) ? response.items : []);
        state.viewLoreLoading = false;
        this.#keepRender();
      } catch (loadError) {
        if (
          loreSeq !== this.#viewLoreSeq ||
          this.#state !== state ||
          state.mode !== CharacterModal.#Mode.View ||
          state.character?.id !== character.id
        ) {
          return;
        }
        state.viewLoreLoading = false;
        state.viewLoreError = ErrorText.of(loadError);
        this.#keepRender();
      }
    })();
  }

  /**
   * @param {object | null} [nextCharacter]
   * @returns {void}
   */
  #returnToView(nextCharacter = null) {
    if (this.#state === null) {
      return;
    }
    const state = this.#state;
    if (nextCharacter !== null && typeof nextCharacter === CharacterModal.#Type.Object) {
      state.character = CharacterModal.#mergeCharacter(state.character, nextCharacter);
    }
    state.values = CharacterModal.#buildValues(state.character);
    state.initialValuesSnapshot = CharacterModal.#serializeValues(state.values);
    state.slugManuallyEdited = true;
    state.busy = false;
    state.errorMessage = CharacterModal.#Copy.Empty;
    state.warnings = [];
    state.presenceError = CharacterModal.#Copy.Empty;
    this.#lorebook = null;
    this.#relationships = this.#createRelationships(state.character, { isOpen: false });
    state.mode = CharacterModal.#Mode.View;
    this.#loadViewLorebook();
    this.#render({ focusInitial: true });
  }

  /**
   * @param {{focusInitial?: boolean}} [options]
   * @returns {void}
   */
  #render({ focusInitial = false } = {}) {
    if (this.#state === null || this.#documentRef === null) {
      return;
    }

    const state = this.#state;
    const character = state.character;
    const isExisting = character !== null;
    const isViewMode = state.mode === CharacterModal.#Mode.View && isExisting;

    if (isViewMode) {
      const intimateEl = this.#modalRoot.querySelector(`#${CharacterModal.#Ids.ViewIntimateSection}`);
      if (intimateEl !== null) {
        if (intimateEl.open) {
          state.openViewSections.add(CharacterModal.#Ids.ViewIntimateKey);
        } else {
          state.openViewSections.delete(CharacterModal.#Ids.ViewIntimateKey);
        }
      }
    } else {
      for (const sectionKey of [
        CharacterModal.#BasicsSectionKey,
        ...CharacterModal.#CardSections.map((section) => section.key),
        CharacterModal.#KnowsAboutSectionKey,
      ]) {
        const shownSection = this.#modalRoot.querySelector(`#${CharacterModal.#SectionIdPrefix}${sectionKey}`);
        if (shownSection !== null) {
          if (shownSection.open) {
            state.openEditSections.add(sectionKey);
          } else {
            state.openEditSections.delete(sectionKey);
          }
        }
      }
    }

    const backdrop = this.#documentRef.createElement(CharacterModal.#Tag.Div);
    backdrop.className = CharacterModal.#Css.Backdrop;
    ModalLayer.bindBackdropDismiss(backdrop, {
      shouldDismiss: () => !this.#isBusy() && !this.hasUnsavedChanges() && !this.#isConfirmOpen(),
      onDismiss: () => {
        this.close();
      },
    });

    const card = this.#documentRef.createElement(
      isViewMode ? CharacterModal.#Tag.Div : CharacterModal.#Tag.Form,
    );
    card.className = CharacterModal.#Css.Card;
    card.setAttribute(CharacterModal.#Attr.Role, CharacterModal.#Attr.Dialog);
    card.setAttribute(CharacterModal.#Attr.AriaModal, CharacterModal.#Attr.True);
    card.setAttribute(CharacterModal.#Attr.AriaLabelledBy, CharacterModal.#Ids.Title);
    if (!isViewMode) {
      card.noValidate = true;
    }

    const header = this.#documentRef.createElement(CharacterModal.#Tag.Div);
    header.className = CharacterModal.#Css.Header;

    const headerMain = this.#documentRef.createElement(CharacterModal.#Tag.Div);
    headerMain.className = CharacterModal.#Css.HeaderMain;

    const rawName = isViewMode
      ? (typeof character.name === CharacterModal.#Type.String ? character.name : CharacterModal.#Copy.Empty)
      : state.values.name;
    const trimmedName = rawName.trim();
    const displayName = trimmedName.length > CharacterModal.#Numbers.Zero
      ? trimmedName
      : CharacterModal.#Copy.DefaultName;

    const rawToken = isViewMode ? character.avatarToken : state.values.avatarToken;
    const isPlayerPortrait = isViewMode ? character.isPlayer === true : state.values.isPlayer === true;
    const tokenClass = CharacterModal.#ValidAvatarTokens.has(rawToken)
      ? rawToken
      : (isPlayerPortrait ? CharacterModal.#Css.AvatarPlayerToken : CharacterModal.#Css.AvatarSlateToken);

    const rawInitials = isViewMode ? character.avatarInitials : state.values.avatarInitials;
    let initialsText = typeof rawInitials === CharacterModal.#Type.String && rawInitials.trim().length > CharacterModal.#Numbers.Zero
      ? rawInitials.trim()
      : CharacterModal.#Copy.Empty;
    if (initialsText.length === CharacterModal.#Numbers.Zero) {
      const words = displayName.split(CharacterModal.#Pattern.Whitespace);
      initialsText = words.length >= CharacterModal.#Numbers.Two
        ? `${words[CharacterModal.#Numbers.Zero][CharacterModal.#Numbers.Zero]}${words[CharacterModal.#Numbers.One][CharacterModal.#Numbers.Zero]}`.toUpperCase()
        : words[CharacterModal.#Numbers.Zero].slice(CharacterModal.#Numbers.Zero, CharacterModal.#Numbers.Two).toUpperCase() || CharacterModal.#Copy.DefaultInitials;
    }

    const portraitFrame = this.#documentRef.createElement(CharacterModal.#Tag.Div);
    portraitFrame.className = CharacterModal.#Css.PortraitFrame;
    const fallbackBadge = this.#documentRef.createElement(CharacterModal.#Tag.Span);
    fallbackBadge.className = `${CharacterModal.#Css.BadgePrefix}${tokenClass}`;
    fallbackBadge.setAttribute(CharacterModal.#Attr.AriaHidden, CharacterModal.#Attr.True);
    fallbackBadge.textContent = initialsText;

    const avatarUrl = isExisting && character.hasAvatar === true && this.#avatarUrlBuilder !== null
      ? this.#avatarUrlBuilder(character.id, character.avatarUpdatedAt ?? null)
      : CharacterModal.#Copy.Empty;
    if (typeof avatarUrl === CharacterModal.#Type.String && avatarUrl.length > CharacterModal.#Numbers.Zero) {
      const previewImg = this.#documentRef.createElement(CharacterModal.#Tag.Img);
      previewImg.className = CharacterModal.#Css.PreviewImgClass;
      previewImg.src = avatarUrl;
      previewImg.alt = `${displayName}${CharacterModal.#Copy.PortraitAltSuffix}`;
      previewImg.addEventListener(CharacterModal.#Event.Error, () => {
        portraitFrame.replaceChildren(fallbackBadge);
      });
      portraitFrame.append(previewImg);
    } else {
      portraitFrame.append(fallbackBadge);
    }

    const identity = this.#documentRef.createElement(CharacterModal.#Tag.Div);
    identity.className = CharacterModal.#Css.Identity;

    const titleHeading = this.#documentRef.createElement(CharacterModal.#Tag.HeadingTwo);
    titleHeading.id = CharacterModal.#Ids.Title;
    titleHeading.className = CharacterModal.#Css.Title;
    titleHeading.textContent = isViewMode
      ? displayName
      : (isExisting ? CharacterModal.#Copy.EditTitle : CharacterModal.#Copy.AddTitle);
    identity.append(titleHeading);

    if (isExisting) {
      const badges = this.#documentRef.createElement(CharacterModal.#Tag.Div);
      badges.className = CharacterModal.#Css.Badges;
      if (typeof character.slug === CharacterModal.#Type.String && character.slug.length > CharacterModal.#Numbers.Zero) {
        badges.append(this.#buildPill(`${CharacterModal.#Copy.AtPrefix}${character.slug}`));
      }
      if (character.isPlayer === true) {
        badges.append(this.#buildPill(CharacterModal.#Copy.PlayerBadge, CharacterModal.#Css.TagWarning));
      }
      badges.append(
        this.#buildPill(
          character.tier === CharacterModal.#Tier.Recurring
            ? CharacterModal.#Copy.RecurringBadge
            : CharacterModal.#Copy.MainBadge,
        ),
      );
      if (state.showPresence && character.archived !== true) {
        const presenceClass = state.presence === CharacterModal.#Presence.Present
          ? CharacterModal.#Css.TagSuccess
          : (state.presence === CharacterModal.#Presence.Remote
            ? CharacterModal.#Css.TagWarning
            : CharacterModal.#Copy.Empty);
        badges.append(this.#buildPill(CharacterModal.#PresenceLabels[state.presence], presenceClass));
      }
      if (character.archived === true) {
        badges.append(this.#buildPill(CharacterModal.#Copy.ArchivedBadge, CharacterModal.#Css.TagDanger));
      }
      identity.append(badges);

      if (Array.isArray(character.aliases) && character.aliases.length > CharacterModal.#Numbers.Zero) {
        const aliasesMeta = this.#documentRef.createElement(CharacterModal.#Tag.Div);
        aliasesMeta.className = CharacterModal.#Css.Meta;
        aliasesMeta.textContent = `${CharacterModal.#Copy.AliasesPrefix}${character.aliases.join(CharacterModal.#Copy.AliasesSeparator)}`;
        identity.append(aliasesMeta);
      }
      if (
        Array.isArray(character.knowledgeDomains) &&
        character.knowledgeDomains.length > CharacterModal.#Numbers.Zero
      ) {
        const domainsMeta = this.#documentRef.createElement(CharacterModal.#Tag.Div);
        domainsMeta.className = CharacterModal.#Css.Meta;
        domainsMeta.textContent = `${CharacterModal.#Copy.KnowledgeDomainsPrefix}${character.knowledgeDomains.join(CharacterModal.#Copy.AliasesSeparator)}`;
        identity.append(domainsMeta);
      }
    }

    headerMain.append(portraitFrame, identity);

    const closeButton = this.#buildButton(CharacterModal.#Copy.Close, {
      id: CharacterModal.#Ids.Close,
      variant: CharacterModal.#Variant.Ghost,
      compact: true,
      disabled: this.#isBusy(),
      onClick: () => {
        this.#requestDismiss({ returnToView: false });
      },
    });
    header.append(headerMain, closeButton);

    const body = this.#documentRef.createElement(CharacterModal.#Tag.Div);
    body.className = CharacterModal.#Css.Body;

    const actionBar = this.#documentRef.createElement(CharacterModal.#Tag.Div);
    actionBar.className = CharacterModal.#Css.ActionBar;
    const actionButtons = this.#documentRef.createElement(CharacterModal.#Tag.Div);
    actionButtons.className = CharacterModal.#Css.ActionButtons;

    if (isViewMode) {
      const viewEditButton = this.#buildButton(CharacterModal.#Copy.Edit, {
        id: CharacterModal.#Ids.ViewEdit,
        variant: CharacterModal.#Variant.Primary,
        compact: true,
        disabled: this.#isBusy(),
        onClick: () => {
          if (this.#isBusy()) {
            return;
          }
          this.#resetSaveLibraryState(state);
          state.savedLibraryNotice = null;
          state.mode = CharacterModal.#Mode.Edit;
          state.openEditSections.add(CharacterModal.#BasicsSectionKey);
          state.values = CharacterModal.#buildValues(state.character);
          state.initialValuesSnapshot = CharacterModal.#serializeValues(state.values);
          state.slugManuallyEdited = true;
          state.errorMessage = CharacterModal.#Copy.Empty;
          state.warnings = [];
          state.presenceError = CharacterModal.#Copy.Empty;
          this.#lorebook = this.#createLorebook(state.character, { isOpen: false });
          this.#relationships = this.#createRelationships(state.character, { isOpen: false });
          this.#render({ focusInitial: true });
        },
      });
      const changeAvatarButton = this.#buildButton(CharacterModal.#Copy.ChangeAvatar, {
        id: CharacterModal.#Ids.ChangeAvatar,
        variant: CharacterModal.#Variant.Secondary,
        compact: true,
        disabled: this.#isBusy() || this.#onChangeAvatar === null,
        onClick: () => {
          if (!this.#isBusy() && this.#onChangeAvatar !== null) {
            this.#onChangeAvatar(state.character, changeAvatarButton);
          }
        },
      });
      actionButtons.append(viewEditButton, changeAvatarButton);
      if (this.#onSaveToLibrary !== null && !state.saveLibraryOpen) {
        const saveLibraryToggle = this.#buildButton(CharacterModal.#Copy.SaveToLibrary, {
          id: CharacterModal.#Ids.SaveLibraryToggle,
          variant: CharacterModal.#Variant.Secondary,
          compact: true,
          disabled: this.#isBusy(),
          onClick: () => {
            if (this.#isBusy()) {
              return;
            }
            const cleanName = displayName
              .replace(CharacterModal.#Pattern.SingleLineForbiddenGlobal, CharacterModal.#Copy.Space)
              .replace(CharacterModal.#Pattern.CollapseWhitespace, CharacterModal.#Copy.Space)
              .trim();
            const cleanTitle = state.campaignTitle
              .replace(CharacterModal.#Pattern.SingleLineForbiddenGlobal, CharacterModal.#Copy.Space)
              .replace(CharacterModal.#Pattern.CollapseWhitespace, CharacterModal.#Copy.Space)
              .trim();
            const rawDefault = cleanTitle.length > CharacterModal.#Numbers.Zero
              ? `${cleanName}${CharacterModal.#Copy.SaveLibraryLabelParenOpen}${cleanTitle}${CharacterModal.#Copy.SaveLibraryLabelParenClose}`
              : cleanName;
            state.saveLibraryOpen = true;
            state.saveLibraryLabel = Array.from(rawDefault)
              .slice(CharacterModal.#Numbers.Zero, CharacterModal.#Numbers.MaxLibraryLabelLength)
              .join(CharacterModal.#Copy.Empty)
              .trim();
            state.saveLibraryError = CharacterModal.#Copy.Empty;
            state.saveLibraryInvalid = false;
            state.savedLibraryNotice = null;
            this.#keepRender(CharacterModal.#Ids.SaveLibraryLabel, { takeFocus: true });
          },
        });
        actionButtons.append(saveLibraryToggle);
      }
      actionBar.append(actionButtons);

      if (state.showPresence && character.archived !== true && this.#onSetPresence !== null) {
        const presenceBar = this.#documentRef.createElement(CharacterModal.#Tag.Div);
        presenceBar.className = CharacterModal.#Css.PresenceBar;
        for (const modeOption of CharacterModal.#PresenceModes) {
          const isActive = state.presence === modeOption.value;
          const pillBtn = this.#documentRef.createElement(CharacterModal.#Tag.Button);
          pillBtn.id = `${CharacterModal.#Ids.PresencePrefix}${modeOption.value}`;
          pillBtn.type = CharacterModal.#Attr.ButtonType;
          const classes = [CharacterModal.#Css.PillBtn];
          if (isActive) {
            classes.push(CharacterModal.#Css.Active);
          }
          if (state.presenceBusy) {
            classes.push(CharacterModal.#Css.Loading);
          }
          pillBtn.className = classes.join(CharacterModal.#Copy.Space);
          pillBtn.disabled = this.#isBusy();
          pillBtn.textContent = modeOption.label;
          pillBtn.addEventListener(CharacterModal.#Event.Click, async () => {
            if (this.#isBusy() || state.presence === modeOption.value || this.#onSetPresence === null) {
              return;
            }
            state.presenceBusy = true;
            state.presenceError = CharacterModal.#Copy.Empty;
            this.#keepRender(pillBtn.id, { takeFocus: true });
            try {
              await this.#onSetPresence(character.id, modeOption.value);
              if (this.#state === state) {
                state.presence = modeOption.value;
              }
            } catch (presenceError) {
              if (this.#state === state) {
                state.presenceError = ErrorText.of(presenceError);
              }
            } finally {
              if (this.#state === state) {
                state.presenceBusy = false;
                this.#keepRender(pillBtn.id, { takeFocus: true });
              }
            }
          });
          presenceBar.append(pillBtn);
        }
        actionBar.append(presenceBar);
      }
    } else if (isExisting) {
      const changeAvatarButton = this.#buildButton(CharacterModal.#Copy.ChangeAvatar, {
        id: CharacterModal.#Ids.ChangeAvatar,
        variant: CharacterModal.#Variant.Secondary,
        compact: true,
        disabled: this.#isBusy() || this.#onChangeAvatar === null,
        onClick: () => {
          if (!this.#isBusy() && this.#onChangeAvatar !== null) {
            this.#onChangeAvatar(state.character, changeAvatarButton);
          }
        },
      });
      actionButtons.append(changeAvatarButton);
      actionBar.append(actionButtons);
    } else {
      const changeAvatarButton = this.#buildButton(CharacterModal.#Copy.ChangeAvatar, {
        id: CharacterModal.#Ids.ChangeAvatar,
        variant: CharacterModal.#Variant.Secondary,
        compact: true,
        disabled: true,
      });
      const helperHint = this.#documentRef.createElement(CharacterModal.#Tag.Paragraph);
      helperHint.className = CharacterModal.#Css.Meta;
      helperHint.textContent = CharacterModal.#Copy.UnsavedAvatarHint;
      actionButtons.append(changeAvatarButton, helperHint);
      actionBar.append(actionButtons);
    }

    body.append(actionBar);

    if (isViewMode) {
      if (state.savedLibraryNotice !== null) {
        const noticeRow = this.#documentRef.createElement(CharacterModal.#Tag.Div);
        noticeRow.className = CharacterModal.#Css.SaveLibrarySuccessRow;
        noticeRow.append(
          this.#buildAlert(
            `${CharacterModal.#Copy.SaveLibrarySuccessPrefix}${state.savedLibraryNotice.label}${CharacterModal.#Copy.SaveLibrarySuccessSuffix}`,
            CharacterModal.#Css.AlertSuccess,
            {
              onDismiss: () => {
                state.savedLibraryNotice = null;
                this.#keepRender();
              },
            },
          ),
        );
        if (this.#onOpenLibrary !== null) {
          const noticeTab = state.savedLibraryNotice.tab;
          const noticeTemplateId = state.savedLibraryNotice.templateId;
          noticeRow.append(
            this.#buildButton(CharacterModal.#Copy.OpenLibrary, {
              id: CharacterModal.#Ids.OpenLibraryBtn,
              variant: CharacterModal.#Variant.Secondary,
              compact: true,
              disabled: this.#isBusy(),
              onClick: () => {
                if (this.#isBusy()) {
                  return;
                }
                this.close({ restoreFocus: false });
                this.#onOpenLibrary({
                  tab: noticeTab,
                  characterTemplateId: noticeTemplateId,
                });
              },
            }),
          );
        }
        body.append(noticeRow);
      }

      if (this.#onSaveToLibrary !== null && state.saveLibraryOpen) {
        const saveLibraryForm = this.#documentRef.createElement(CharacterModal.#Tag.Form);
        saveLibraryForm.id = CharacterModal.#Ids.SaveLibraryForm;
        saveLibraryForm.className = CharacterModal.#Css.SaveLibraryForm;
        saveLibraryForm.noValidate = true;

        const labelInput = this.#documentRef.createElement(CharacterModal.#Tag.Input);
        labelInput.id = CharacterModal.#Ids.SaveLibraryLabel;
        labelInput.type = CharacterModal.#Attr.TextType;
        labelInput.className = CharacterModal.#Css.Control;
        labelInput.maxLength = CharacterModal.#Numbers.MaxLibraryLabelLength;
        labelInput.required = true;
        labelInput.setAttribute(CharacterModal.#Attr.AriaRequired, CharacterModal.#Attr.True);
        if (state.saveLibraryInvalid) {
          labelInput.setAttribute(CharacterModal.#Attr.AriaInvalid, CharacterModal.#Attr.True);
        }
        labelInput.placeholder = CharacterModal.#Copy.SaveLibraryPlaceholder;
        labelInput.value = state.saveLibraryLabel;
        labelInput.disabled = state.saveLibraryBusy;
        labelInput.addEventListener(CharacterModal.#Event.Input, () => {
          state.saveLibraryLabel = labelInput.value;
          state.saveLibraryInvalid = false;
          labelInput.removeAttribute(CharacterModal.#Attr.AriaInvalid);
        });
        saveLibraryForm.append(
          this.#createField(CharacterModal.#Copy.SaveLibraryLabel, labelInput, { required: true }),
        );

        if (state.saveLibraryError.length > CharacterModal.#Numbers.Zero) {
          saveLibraryForm.append(
            this.#buildAlert(state.saveLibraryError, CharacterModal.#Css.AlertDanger, {
              isAlertRole: true,
              onDismiss: () => {
                state.saveLibraryError = CharacterModal.#Copy.Empty;
                this.#keepRender();
              },
            }),
          );
        }

        const saveLibraryActions = this.#documentRef.createElement(CharacterModal.#Tag.Div);
        saveLibraryActions.className = CharacterModal.#Css.ActionRowEnd;
        saveLibraryActions.append(
          this.#buildButton(CharacterModal.#Copy.Cancel, {
            id: CharacterModal.#Ids.SaveLibraryCancel,
            variant: CharacterModal.#Variant.Secondary,
            compact: true,
            disabled: state.saveLibraryBusy,
            onClick: () => {
              if (state.saveLibraryBusy) {
                return;
              }
              this.#resetSaveLibraryState(state);
              this.#keepRender(CharacterModal.#Ids.SaveLibraryToggle, { takeFocus: true });
            },
          }),
          this.#buildButton(CharacterModal.#Copy.Save, {
            id: CharacterModal.#Ids.SaveLibrarySubmit,
            variant: CharacterModal.#Variant.Primary,
            compact: true,
            type: CharacterModal.#Attr.SubmitType,
            busy: state.saveLibraryBusy,
            busyLabel: CharacterModal.#Copy.Saving,
          }),
        );
        saveLibraryForm.append(saveLibraryActions);

        saveLibraryForm.addEventListener(CharacterModal.#Event.Submit, async (event) => {
          event.preventDefault();
          if (state.saveLibraryBusy || this.#onSaveToLibrary === null) {
            return;
          }
          const rawLabel = typeof state.saveLibraryLabel === CharacterModal.#Type.String
            ? state.saveLibraryLabel
            : CharacterModal.#Copy.Empty;
          const trimmedLabel = rawLabel.trim();
          let validationError = null;
          if (!rawLabel.isWellFormed() || CharacterModal.#Pattern.SingleLineForbidden.test(rawLabel)) {
            validationError = CharacterModal.#Copy.ErrorLibraryLabelForbidden;
          } else if (trimmedLabel.length === CharacterModal.#Numbers.Zero) {
            validationError = CharacterModal.#Copy.ErrorLibraryLabelRequired;
          } else if (Array.from(trimmedLabel).length > CharacterModal.#Numbers.MaxLibraryLabelLength) {
            validationError = CharacterModal.#Copy.ErrorLibraryLabelTooLong;
          }
          if (validationError !== null) {
            state.saveLibraryInvalid = true;
            state.saveLibraryError = validationError;
            this.#keepRender(CharacterModal.#Ids.SaveLibraryLabel, { takeFocus: true });
            return;
          }

          this.#saveLibrarySeq += CharacterModal.#Numbers.One;
          const saveSeq = this.#saveLibrarySeq;
          state.saveLibraryBusy = true;
          state.saveLibraryInvalid = false;
          state.saveLibraryError = CharacterModal.#Copy.Empty;
          this.#keepRender(CharacterModal.#Ids.SaveLibrarySubmit);
          try {
            const response = await this.#onSaveToLibrary(state.character, { label: trimmedLabel });
            if (
              this.#state !== state ||
              saveSeq !== this.#saveLibrarySeq ||
              state.mode !== CharacterModal.#Mode.View
            ) {
              return;
            }
            const savedTemplate = response?.characterTemplate ?? response ?? null;
            const resolvedRole = typeof savedTemplate?.role === CharacterModal.#Type.String
              ? savedTemplate.role
              : (state.character.isPlayer === true ? CharacterModal.#Copy.PlayerRoleValue : CharacterModal.#Copy.Empty);
            const targetTab = resolvedRole === CharacterModal.#Copy.PlayerRoleValue
              ? CharacterModal.#Copy.PlayerLibraryTab
              : CharacterModal.#Copy.CastLibraryTab;
            state.saveLibraryBusy = false;
            state.saveLibraryOpen = false;
            state.saveLibraryLabel = CharacterModal.#Copy.Empty;
            state.savedLibraryNotice = {
              label: typeof savedTemplate?.label === CharacterModal.#Type.String && savedTemplate.label.length > CharacterModal.#Numbers.Zero
                ? savedTemplate.label
                : trimmedLabel,
              templateId: typeof savedTemplate?.id === CharacterModal.#Type.String ? savedTemplate.id : null,
              tab: targetTab,
            };
            this.#keepRender(CharacterModal.#Ids.SaveLibraryToggle, { takeFocus: true });
          } catch (saveLibraryErr) {
            if (
              this.#state !== state ||
              saveSeq !== this.#saveLibrarySeq ||
              state.mode !== CharacterModal.#Mode.View
            ) {
              return;
            }
            state.saveLibraryBusy = false;
            state.saveLibraryError = ErrorText.of(saveLibraryErr);
            this.#keepRender(CharacterModal.#Ids.SaveLibraryLabel, { takeFocus: true });
          }
        });

        body.append(saveLibraryForm);
      }

      if (state.presenceError.length > CharacterModal.#Numbers.Zero) {
        body.append(
          this.#buildAlert(state.presenceError, CharacterModal.#Css.AlertDanger, {
            isAlertRole: true,
            onDismiss: () => {
              state.presenceError = CharacterModal.#Copy.Empty;
              this.#keepRender();
            },
          }),
        );
      }

      const cardFields = character.card !== null && typeof character.card === CharacterModal.#Type.Object
        ? character.card
        : {};
      const viewLeftCol = this.#documentRef.createElement(CharacterModal.#Tag.Div);
      viewLeftCol.className = CharacterModal.#Css.Column;
      const viewRightCol = this.#documentRef.createElement(CharacterModal.#Tag.Div);
      viewRightCol.className = CharacterModal.#Css.Column;

      const castNameById = new Map(
        state.castCharacters
          .filter(
            (member) =>
              member !== null &&
              typeof member === CharacterModal.#Type.Object &&
              typeof member.id === CharacterModal.#Type.String &&
              typeof member.name === CharacterModal.#Type.String,
          )
          .map((member) => [member.id, member.name]),
      );

      const appearanceList = this.#renderFieldRows(cardFields, CharacterModal.#ViewFieldGroups.Appearance);
      if (appearanceList !== null) {
        if (
          typeof cardFields.hiddenFeatures === CharacterModal.#Type.String &&
          cardFields.hiddenFeatures.trim().length > CharacterModal.#Numbers.Zero &&
          Array.isArray(cardFields.hiddenFeaturesKnownBy) &&
          cardFields.hiddenFeaturesKnownBy.length > CharacterModal.#Numbers.Zero
        ) {
          const knowerNames = cardFields.hiddenFeaturesKnownBy
            .filter(
              (knowerId) =>
                typeof knowerId === CharacterModal.#Type.String &&
                knowerId.trim().length > CharacterModal.#Numbers.Zero,
            )
            .map((knowerId) => castNameById.get(knowerId) ?? knowerId);
          if (knowerNames.length > CharacterModal.#Numbers.Zero) {
            appearanceList.append(
              this.#buildViewFieldRow(
                CharacterModal.#Copy.HiddenFeaturesKnownByLabel,
                knowerNames.join(CharacterModal.#Copy.AliasesSeparator),
              ),
            );
          }
        }
        const appearanceSection = this.#buildSection(CharacterModal.#Copy.AppearanceTitle);
        appearanceSection.append(appearanceList);
        viewLeftCol.append(appearanceSection);
      }

      const voiceList = this.#renderFieldRows(cardFields, CharacterModal.#ViewFieldGroups.Voice);
      const speechExamples = Array.isArray(cardFields.speechExamples)
        ? cardFields.speechExamples.filter((example) => {
            return typeof example === CharacterModal.#Type.String &&
              example.trim().length > CharacterModal.#Numbers.Zero;
          })
        : [];
      if (voiceList !== null || speechExamples.length > CharacterModal.#Numbers.Zero) {
        const voiceSection = this.#buildSection(CharacterModal.#Copy.VoiceTitle);
        if (voiceList !== null) {
          voiceSection.append(voiceList);
        }
        if (speechExamples.length > CharacterModal.#Numbers.Zero) {
          const examplesLabel = this.#documentRef.createElement(CharacterModal.#Tag.Div);
          examplesLabel.className = CharacterModal.#Css.FieldLabel;
          examplesLabel.textContent = CharacterModal.#Copy.SpeechExamplesTitle;
          const speechList = this.#documentRef.createElement(CharacterModal.#Tag.Ul);
          speechList.className = CharacterModal.#Css.SpeechList;
          for (const exampleText of speechExamples) {
            const itemEl = this.#documentRef.createElement(CharacterModal.#Tag.Li);
            itemEl.className = CharacterModal.#Css.SpeechItem;
            itemEl.textContent = exampleText;
            speechList.append(itemEl);
          }
          voiceSection.append(examplesLabel, speechList);
        }
        viewLeftCol.append(voiceSection);
      }

      const personalityList = this.#renderFieldRows(cardFields, CharacterModal.#ViewFieldGroups.Personality);
      if (personalityList !== null) {
        const personalitySection = this.#buildSection(CharacterModal.#Copy.PersonalityTitle);
        personalitySection.append(personalityList);
        viewRightCol.append(personalitySection);
      }

      const contextList = this.#renderFieldRows(cardFields, CharacterModal.#ViewFieldGroups.Context);
      if (contextList !== null) {
        const contextSection = this.#buildSection(CharacterModal.#Copy.ContextTitle);
        contextSection.append(contextList);
        viewRightCol.append(contextSection);
      }

      const intimateList = this.#renderFieldRows(cardFields, CharacterModal.#ViewFieldGroups.Intimate);
      if (intimateList !== null) {
        const intimateCollapsible = CollapsibleSection.build({
          documentRef: this.#documentRef,
          id: CharacterModal.#Ids.ViewIntimateSection,
          key: CharacterModal.#Ids.ViewIntimateKey,
          title: CharacterModal.#Copy.IntimateTitle,
          openKeys: state.openViewSections,
        });
        intimateCollapsible.content.append(intimateList);
        viewRightCol.append(intimateCollapsible.details);
      }

      const glossaryTermById = new Map(
        state.glossaryEntries
          .filter(
            (entry) =>
              entry !== null &&
              typeof entry === CharacterModal.#Type.Object &&
              typeof entry.id === CharacterModal.#Type.String &&
              typeof entry.term === CharacterModal.#Type.String,
          )
          .map((entry) => [entry.id, entry.term]),
      );
      const knownGlossaryTerms = Array.isArray(character.knownGlossaryIds)
        ? character.knownGlossaryIds
            .filter(
              (entryId) =>
                typeof entryId === CharacterModal.#Type.String &&
                entryId.trim().length > CharacterModal.#Numbers.Zero,
            )
            .map((entryId) => glossaryTermById.get(entryId) ?? entryId)
        : [];
      const knownHiddenNames = Array.isArray(character.knownHiddenFeatureCharacterIds)
        ? character.knownHiddenFeatureCharacterIds
            .filter(
              (subjectId) =>
                typeof subjectId === CharacterModal.#Type.String &&
                subjectId.trim().length > CharacterModal.#Numbers.Zero &&
                subjectId !== character.id,
            )
            .map((subjectId) => castNameById.get(subjectId) ?? subjectId)
        : [];
      if (
        knownGlossaryTerms.length > CharacterModal.#Numbers.Zero ||
        knownHiddenNames.length > CharacterModal.#Numbers.Zero
      ) {
        const knowsAboutList = this.#documentRef.createElement(CharacterModal.#Tag.Div);
        knowsAboutList.className = CharacterModal.#Css.FieldGrid;
        if (knownGlossaryTerms.length > CharacterModal.#Numbers.Zero) {
          knowsAboutList.append(
            this.#buildViewFieldRow(
              CharacterModal.#Copy.KnownGlossaryLabel,
              knownGlossaryTerms.join(CharacterModal.#Copy.AliasesSeparator),
            ),
          );
        }
        if (knownHiddenNames.length > CharacterModal.#Numbers.Zero) {
          knowsAboutList.append(
            this.#buildViewFieldRow(
              CharacterModal.#Copy.KnownHiddenFeaturesLabel,
              knownHiddenNames.join(CharacterModal.#Copy.AliasesSeparator),
            ),
          );
        }
        const knowsAboutSection = this.#buildSection(CharacterModal.#Copy.KnowsAboutTitle);
        knowsAboutSection.append(knowsAboutList);
        viewRightCol.append(knowsAboutSection);
      }

      if (character.isPlayer !== true) {
        const lorebookSection = this.#buildSection(CharacterModal.#Copy.LorebookTitle);
        if (state.viewLoreLoading) {
          const loadingMeta = this.#documentRef.createElement(CharacterModal.#Tag.Div);
          loadingMeta.className = CharacterModal.#Css.Meta;
          loadingMeta.textContent = CharacterModal.#Copy.LorebookLoading;
          lorebookSection.append(loadingMeta);
        } else if (state.viewLoreError.length > CharacterModal.#Numbers.Zero) {
          lorebookSection.append(
            this.#buildAlert(state.viewLoreError, CharacterModal.#Css.AlertDanger, {
              isAlertRole: true,
              onDismiss: () => {
                state.viewLoreError = CharacterModal.#Copy.Empty;
                this.#keepRender();
              },
            }),
          );
        } else if (state.viewLoreEntries.length === CharacterModal.#Numbers.Zero) {
          const emptyMeta = this.#documentRef.createElement(CharacterModal.#Tag.Div);
          emptyMeta.className = CharacterModal.#Css.Meta;
          emptyMeta.textContent = CharacterModal.#Copy.LorebookEmpty;
          lorebookSection.append(emptyMeta);
        } else {
          const entriesList = this.#documentRef.createElement(CharacterModal.#Tag.Div);
          entriesList.className = CharacterModal.#Css.LorebookList;
          for (const entry of state.viewLoreEntries) {
            const entryCard = this.#documentRef.createElement(CharacterModal.#Tag.Div);
            entryCard.className = CharacterModal.#Css.LorebookCard;

            const entryHead = this.#documentRef.createElement(CharacterModal.#Tag.Div);
            entryHead.className = CharacterModal.#Css.LorebookHead;
            const rawKind = typeof entry?.kind === CharacterModal.#Type.String
              ? entry.kind
              : CharacterModal.#Copy.Empty;
            const trimmedAbout = typeof entry?.aboutName === CharacterModal.#Type.String
              ? entry.aboutName.trim()
              : CharacterModal.#Copy.Empty;
            let kindLabel;
            if (rawKind === CharacterModal.#LorebookKind.Knowledge && trimmedAbout.length > CharacterModal.#Numbers.Zero) {
              kindLabel = `${CharacterModal.#Copy.KnowledgePrefix}${trimmedAbout}`;
            } else {
              kindLabel = CharacterModal.#LorebookKindLabels[rawKind] ?? rawKind;
            }
            entryHead.append(this.#buildPill(kindLabel));

            const entryText = this.#documentRef.createElement(CharacterModal.#Tag.Paragraph);
            entryText.className = CharacterModal.#Css.LorebookText;
            entryText.textContent = typeof entry?.text === CharacterModal.#Type.String
              ? entry.text
              : CharacterModal.#Copy.Empty;

            entryCard.append(entryHead, entryText);
            entriesList.append(entryCard);
          }
          lorebookSection.append(entriesList);
        }
        viewRightCol.append(lorebookSection);
      }

      if (this.#relationships !== null) {
        viewRightCol.append(this.#relationships.build());
      }

      const viewGrid = this.#documentRef.createElement(CharacterModal.#Tag.Div);
      if (viewLeftCol.children.length > CharacterModal.#Numbers.Zero) {
        viewGrid.className = CharacterModal.#Css.ViewGrid;
        viewGrid.append(viewLeftCol, viewRightCol);
      } else {
        viewGrid.className = CharacterModal.#Css.ViewGridSingle;
        viewGrid.append(viewRightCol);
      }
      body.append(viewGrid);

      card.append(header, body);
      backdrop.append(card);
      this.#backdropElement = ModalLayer.mount(this.#modalRoot, this.#backdropElement, backdrop);
      if (focusInitial && !this.#isBusy() && typeof closeButton.focus === CharacterModal.#Type.Function) {
        closeButton.focus();
      }
      return;
    }

    const editGrid = this.#documentRef.createElement(CharacterModal.#Tag.Div);
    editGrid.className = CharacterModal.#Css.EditGrid;
    const editLeftCol = this.#documentRef.createElement(CharacterModal.#Tag.Div);
    editLeftCol.className = CharacterModal.#Css.Column;
    const editRightCol = this.#documentRef.createElement(CharacterModal.#Tag.Div);
    editRightCol.className = CharacterModal.#Css.Column;

    const basics = CollapsibleSection.build({
      documentRef: this.#documentRef,
      id: `${CharacterModal.#SectionIdPrefix}${CharacterModal.#BasicsSectionKey}`,
      key: CharacterModal.#BasicsSectionKey,
      title: CharacterModal.#Copy.BasicsTitle,
      openKeys: state.openEditSections,
    });
    editLeftCol.append(basics.details);

    const identityRow = this.#documentRef.createElement(CharacterModal.#Tag.Div);
    identityRow.className = CharacterModal.#Css.GridTwo;

    const nameInput = this.#documentRef.createElement(CharacterModal.#Tag.Input);
    nameInput.id = CharacterModal.#Ids.NameInput;
    nameInput.type = CharacterModal.#Attr.TextType;
    nameInput.maxLength = CharacterModal.#Numbers.MaxNameLength;
    nameInput.required = true;
    nameInput.setAttribute(CharacterModal.#Attr.AriaRequired, CharacterModal.#Attr.True);
    nameInput.className = CharacterModal.#Css.Control;
    nameInput.value = state.values.name;
    nameInput.disabled = state.busy;
    nameInput.placeholder = CharacterModal.#Copy.NamePlaceholder;

    const slugInput = this.#documentRef.createElement(CharacterModal.#Tag.Input);
    slugInput.id = CharacterModal.#Ids.SlugInput;
    slugInput.type = CharacterModal.#Attr.TextType;
    slugInput.maxLength = CharacterModal.#Numbers.MaxSlugLength;
    slugInput.required = true;
    slugInput.setAttribute(CharacterModal.#Attr.AriaRequired, CharacterModal.#Attr.True);
    slugInput.pattern = CharacterModal.#Copy.SlugPattern;
    slugInput.className = CharacterModal.#Css.Control;
    slugInput.value = state.values.slug;
    slugInput.disabled = state.busy;
    slugInput.placeholder = CharacterModal.#Copy.SlugPlaceholder;

    nameInput.addEventListener(CharacterModal.#Event.Input, () => {
      state.values.name = nameInput.value;
      if (!state.slugManuallyEdited) {
        const autoSlug = nameInput.value
          .toLowerCase()
          .replace(CharacterModal.#Pattern.SlugReplace, CharacterModal.#Copy.Underscore)
          .replace(CharacterModal.#Pattern.SlugTrimEdges, CharacterModal.#Copy.Empty)
          .slice(CharacterModal.#Numbers.Zero, CharacterModal.#Numbers.MaxSlugLength);
        state.values.slug = autoSlug;
        slugInput.value = autoSlug;
      }
    });

    slugInput.addEventListener(CharacterModal.#Event.Input, () => {
      state.slugManuallyEdited = true;
      state.values.slug = slugInput.value;
    });

    identityRow.append(
      this.#createField(CharacterModal.#Copy.NameLabel, nameInput, { required: true }),
      this.#createField(CharacterModal.#Copy.SlugLabel, slugInput, { required: true }),
    );
    basics.content.append(identityRow);

    const aliasesInput = this.#documentRef.createElement(CharacterModal.#Tag.Input);
    aliasesInput.id = CharacterModal.#Ids.AliasesInput;
    aliasesInput.type = CharacterModal.#Attr.TextType;
    aliasesInput.className = CharacterModal.#Css.Control;
    aliasesInput.value = state.values.aliasesText;
    aliasesInput.disabled = state.busy;
    aliasesInput.placeholder = CharacterModal.#Copy.AliasesPlaceholder;
    aliasesInput.addEventListener(CharacterModal.#Event.Input, () => {
      state.values.aliasesText = aliasesInput.value;
    });
    basics.content.append(this.#createField(CharacterModal.#Copy.AliasesLabel, aliasesInput));

    const domainHintTrackers = [];
    const knowledgeDomainsInput = this.#documentRef.createElement(CharacterModal.#Tag.Input);
    knowledgeDomainsInput.id = CharacterModal.#Ids.KnowledgeDomainsInput;
    knowledgeDomainsInput.type = CharacterModal.#Attr.TextType;
    knowledgeDomainsInput.className = CharacterModal.#Css.Control;
    knowledgeDomainsInput.value = state.values.knowledgeDomainsText;
    knowledgeDomainsInput.disabled = state.busy;
    knowledgeDomainsInput.placeholder = CharacterModal.#Copy.KnowledgeDomainsPlaceholder;
    knowledgeDomainsInput.addEventListener(CharacterModal.#Event.Input, () => {
      state.values.knowledgeDomainsText = knowledgeDomainsInput.value;
      const liveDomains = new Set(GlossaryTab.parseKnowledgeDomains(state.values.knowledgeDomainsText).domains);
      for (const tracker of domainHintTrackers) {
        const matched = tracker.domains.some((domain) => liveDomains.has(domain));
        tracker.hintEl.className = matched
          ? CharacterModal.#Css.KnowsAboutHint
          : CharacterModal.#Css.KnowsAboutHintHidden;
      }
    });
    basics.content.append(this.#createField(CharacterModal.#Copy.KnowledgeDomainsLabel, knowledgeDomainsInput));

    const tierRow = this.#documentRef.createElement(CharacterModal.#Tag.Div);
    tierRow.className = CharacterModal.#Css.GridTwo;

    const tierSelect = this.#documentRef.createElement(CharacterModal.#Tag.Select);
    tierSelect.id = CharacterModal.#Ids.TierSelect;
    tierSelect.className = CharacterModal.#Css.Control;
    tierSelect.disabled = state.busy;

    const mainOption = this.#documentRef.createElement(CharacterModal.#Tag.Option);
    mainOption.value = CharacterModal.#Tier.Main;
    mainOption.textContent = CharacterModal.#Copy.MainTier;
    const recurringOption = this.#documentRef.createElement(CharacterModal.#Tag.Option);
    recurringOption.value = CharacterModal.#Tier.Recurring;
    recurringOption.textContent = CharacterModal.#Copy.RecurringTier;
    tierSelect.append(mainOption, recurringOption);
    tierSelect.value = state.values.tier;
    tierSelect.addEventListener(CharacterModal.#Event.Change, () => {
      state.values.tier = tierSelect.value;
    });

    const initialsInput = this.#documentRef.createElement(CharacterModal.#Tag.Input);
    initialsInput.id = CharacterModal.#Ids.InitialsInput;
    initialsInput.type = CharacterModal.#Attr.TextType;
    initialsInput.maxLength = CharacterModal.#Numbers.Four;
    initialsInput.className = CharacterModal.#Css.Control;
    initialsInput.value = state.values.avatarInitials;
    initialsInput.disabled = state.busy;
    initialsInput.placeholder = CharacterModal.#Copy.InitialsPlaceholder;
    initialsInput.addEventListener(CharacterModal.#Event.Input, () => {
      state.values.avatarInitials = initialsInput.value;
    });

    tierRow.append(
      this.#createField(CharacterModal.#Copy.TierLabel, tierSelect),
      this.#createField(CharacterModal.#Copy.InitialsLabel, initialsInput),
    );
    basics.content.append(tierRow);

    const playerLabel = this.#documentRef.createElement(CharacterModal.#Tag.Label);
    playerLabel.className = CharacterModal.#Css.CheckboxRow;
    const playerCheckbox = this.#documentRef.createElement(CharacterModal.#Tag.Input);
    playerCheckbox.id = CharacterModal.#Ids.PlayerCheckbox;
    playerCheckbox.type = CharacterModal.#Attr.CheckboxType;
    playerCheckbox.checked = state.values.isPlayer;
    playerCheckbox.disabled = state.busy;
    playerCheckbox.addEventListener(CharacterModal.#Event.Change, () => {
      state.values.isPlayer = playerCheckbox.checked;
    });
    const playerText = this.#documentRef.createElement(CharacterModal.#Tag.Span);
    playerText.textContent = CharacterModal.#Copy.PlayerLabel;
    playerLabel.append(playerCheckbox, playerText);
    basics.content.append(playerLabel);

    const modelGroup = this.#documentRef.createElement(CharacterModal.#Tag.Div);
    modelGroup.className = CharacterModal.#Css.ModelSlotGroup;

    const modelInput = this.#documentRef.createElement(CharacterModal.#Tag.Input);
    modelInput.id = CharacterModal.#Ids.ModelInput;
    modelInput.type = CharacterModal.#Attr.TextType;
    modelInput.className = CharacterModal.#Css.Control;
    modelInput.value = state.values.modelOverride;
    modelInput.disabled = state.busy;
    modelInput.placeholder = CharacterModal.#Copy.ModelOverridePlaceholder;
    modelGroup.append(this.#createField(CharacterModal.#Copy.ModelOverrideLabel, modelInput));

    if (state.modelCatalog !== null || typeof state.onRefreshModels === CharacterModal.#Type.Function) {
      const pickerToolbar = this.#documentRef.createElement(CharacterModal.#Tag.Div);
      pickerToolbar.className = CharacterModal.#Css.ActionRowSplit;

      const filterInput = this.#documentRef.createElement(CharacterModal.#Tag.Input);
      filterInput.id = CharacterModal.#Ids.ModelFilter;
      filterInput.type = CharacterModal.#Attr.SearchType;
      filterInput.className = CharacterModal.#Css.Control;
      filterInput.placeholder = CharacterModal.#Copy.ModelFilterPlaceholder;
      filterInput.value = state.modelFilter;
      filterInput.disabled = state.busy;

      const modelSelect = this.#documentRef.createElement(CharacterModal.#Tag.Select);
      modelSelect.id = CharacterModal.#Ids.ModelPicker;
      modelSelect.className = CharacterModal.#Css.ModelPickerSelect;
      modelSelect.setAttribute(CharacterModal.#Attr.AriaLabel, CharacterModal.#Copy.ModelQuickPickLabel);
      modelSelect.disabled = state.busy;
      this.#populateOverrideSelect(modelSelect, state.values.modelOverride, state.modelFilter);

      if (typeof state.onRefreshModels === CharacterModal.#Type.Function) {
        const refreshBtn = this.#buildButton(
          state.catalogLoading ? ModelCatalogView.RefreshBusyLabel : ModelCatalogView.RefreshLabel,
          {
            id: CharacterModal.#Ids.RefreshModels,
            variant: CharacterModal.#Variant.Secondary,
            compact: true,
            busy: state.catalogLoading,
            disabled: state.busy,
            onClick: () => {
              state.refreshFocusPending = true;
              return state.onRefreshModels();
            },
          },
        );
        pickerToolbar.append(filterInput, refreshBtn);
      } else {
        pickerToolbar.append(filterInput);
      }

      filterInput.addEventListener(CharacterModal.#Event.Input, () => {
        state.modelFilter = filterInput.value;
        this.#populateOverrideSelect(modelSelect, state.values.modelOverride, state.modelFilter);
      });

      modelInput.addEventListener(CharacterModal.#Event.Input, () => {
        state.values.modelOverride = modelInput.value;
        this.#populateOverrideSelect(modelSelect, state.values.modelOverride, state.modelFilter);
      });

      modelSelect.addEventListener(CharacterModal.#Event.Change, () => {
        state.values.modelOverride = modelSelect.value;
        modelInput.value = modelSelect.value;
      });

      modelGroup.append(pickerToolbar, modelSelect);

      const catalogStatusText = ModelCatalogView.statusText(state.modelCatalog, state.catalogLoading);
      if (catalogStatusText.length > CharacterModal.#Numbers.Zero) {
        const catalogStatus = this.#documentRef.createElement(CharacterModal.#Tag.Div);
        catalogStatus.className = CharacterModal.#Css.Meta;
        catalogStatus.textContent = catalogStatusText;
        modelGroup.append(catalogStatus);
      }
      if (state.catalogError.length > CharacterModal.#Numbers.Zero) {
        modelGroup.append(
          this.#buildAlert(state.catalogError, CharacterModal.#Css.AlertDanger, {
            isAlertRole: true,
            onDismiss: () => {
              state.catalogError = CharacterModal.#Copy.Empty;
              this.#keepRender();
            },
          }),
        );
      }
      if (
        typeof state.modelCatalog?.warning === CharacterModal.#Type.String &&
        state.modelCatalog.warning.length > CharacterModal.#Numbers.Zero &&
        state.modelCatalog.warning !== state.dismissedCatalogWarning
      ) {
        modelGroup.append(
          this.#buildAlert(state.modelCatalog.warning, CharacterModal.#Css.AlertWarning, {
            onDismiss: () => {
              state.dismissedCatalogWarning = state.modelCatalog.warning;
              this.#keepRender();
            },
          }),
        );
      }
    } else {
      modelInput.addEventListener(CharacterModal.#Event.Input, () => {
        state.values.modelOverride = modelInput.value;
      });
    }

    basics.content.append(modelGroup);

    const tokenGroup = this.#documentRef.createElement(CharacterModal.#Tag.Div);
    tokenGroup.className = CharacterModal.#Css.FieldGroup;
    const tokenLabel = this.#documentRef.createElement(CharacterModal.#Tag.Span);
    tokenLabel.className = CharacterModal.#Css.ControlLabel;
    tokenLabel.textContent = CharacterModal.#Copy.AvatarTokenLabel;
    const tokenPicker = this.#documentRef.createElement(CharacterModal.#Tag.Div);
    tokenPicker.className = CharacterModal.#Css.TokenPicker;
    tokenPicker.setAttribute(CharacterModal.#Attr.Role, CharacterModal.#Attr.RadioGroup);
    tokenPicker.setAttribute(CharacterModal.#Attr.AriaLabel, CharacterModal.#Copy.AvatarTokenLabel);

    for (const tokenEntry of CharacterModal.#AvatarTokens) {
      const isSelected = state.values.avatarToken === tokenEntry.value;
      const optionButton = this.#documentRef.createElement(CharacterModal.#Tag.Button);
      optionButton.id = `${CharacterModal.#Ids.AvatarTokenPrefix}${tokenEntry.value}`;
      optionButton.type = CharacterModal.#Attr.ButtonType;
      optionButton.className = isSelected ? CharacterModal.#Css.TokenOptionActive : CharacterModal.#Css.TokenOption;
      optionButton.setAttribute(CharacterModal.#Attr.Role, CharacterModal.#Attr.Radio);
      optionButton.setAttribute(
        CharacterModal.#Attr.AriaChecked,
        isSelected ? CharacterModal.#Attr.True : CharacterModal.#Attr.False,
      );
      optionButton.disabled = state.busy;
      optionButton.addEventListener(CharacterModal.#Event.Click, () => {
        if (!state.busy) {
          state.values.avatarToken = tokenEntry.value;
          this.#keepRender(optionButton.id, { takeFocus: true });
        }
      });

      const swatch = this.#documentRef.createElement(CharacterModal.#Tag.Span);
      swatch.className = `${CharacterModal.#Css.AvatarSwatchPrefix}${tokenEntry.value}`;
      swatch.setAttribute(CharacterModal.#Attr.AriaHidden, CharacterModal.#Attr.True);

      const labelSpan = this.#documentRef.createElement(CharacterModal.#Tag.Span);
      labelSpan.textContent = tokenEntry.label;

      optionButton.append(swatch, labelSpan);
      tokenPicker.append(optionButton);
    }
    tokenGroup.append(tokenLabel, tokenPicker);
    basics.content.append(tokenGroup);

    for (const section of CharacterModal.#CardSections) {
      const cardSection = CollapsibleSection.build({
        documentRef: this.#documentRef,
        id: `${CharacterModal.#SectionIdPrefix}${section.key}`,
        key: section.key,
        title: section.title,
        openKeys: state.openEditSections,
      });
      for (const field of section.fields) {
        const control = this.#documentRef.createElement(
          field.single ? CharacterModal.#Tag.Input : CharacterModal.#Tag.Textarea,
        );
        control.id = `${CharacterModal.#CardFieldIdPrefix}${field.name}`;
        control.className = CharacterModal.#Css.Control;
        control.value = state.values.card[field.name];
        control.disabled = state.busy;
        if (field.single) {
          control.type = CharacterModal.#Attr.TextType;
        } else {
          control.rows = CharacterModal.#Numbers.Three;
        }
        control.addEventListener(CharacterModal.#Event.Input, () => {
          state.values.card[field.name] = control.value;
        });
        const group = this.#createField(field.label, control);
        if (field.book !== null) {
          const bookText = state.values.bookHints[field.book];
          const hint = this.#documentRef.createElement(CharacterModal.#Tag.Paragraph);
          hint.id = `${CharacterModal.#CardHintIdPrefix}${field.book}`;
          hint.className = bookText === undefined ? CharacterModal.#Css.FieldHintHidden : CharacterModal.#Css.FieldHint;
          hint.textContent = bookText === undefined
            ? CharacterModal.#Copy.Empty
            : `${CharacterModal.#HintPrefix}${bookText}`;
          group.append(hint);
        }
        cardSection.content.append(group);
      }
      if (section.key === CharacterModal.#AppearanceSectionKey) {
        const currentCharacterId = state.character?.id ?? null;
        const castKnowers = state.castCharacters.filter(
          (member) =>
            member !== null &&
            typeof member === CharacterModal.#Type.Object &&
            member.archived !== true &&
            typeof member.id === CharacterModal.#Type.String &&
            member.id.length > CharacterModal.#Numbers.Zero &&
            member.id !== currentCharacterId,
        );
        const activeKnowerIds = new Set(castKnowers.map((member) => member.id));
        const staleKnowers = state.values.hiddenFeaturesKnownBy
          .filter((knowerId) => !activeKnowerIds.has(knowerId))
          .map((staleId) => ({
            id: staleId,
            label: `${staleId}${CharacterModal.#Copy.RemovedKnowerSuffix}`,
          }));
        const knowerChoices = [
          ...castKnowers.map((member) => ({
            id: member.id,
            label: typeof member.name === CharacterModal.#Type.String && member.name.trim().length > CharacterModal.#Numbers.Zero
              ? member.name
              : member.id,
          })),
          ...staleKnowers,
        ];
        if (knowerChoices.length > CharacterModal.#Numbers.Zero) {
          cardSection.content.append(
            this.#buildCheckboxGroupField({
              labelText: CharacterModal.#Copy.HiddenFeaturesKnownByLabel,
              idPrefix: CharacterModal.#Ids.HiddenKnownByPrefix,
              choices: knowerChoices,
              selectedIds: state.values.hiddenFeaturesKnownBy,
              disabled: state.busy,
              onToggle: (choiceId, checked) => {
                if (checked) {
                  if (!state.values.hiddenFeaturesKnownBy.includes(choiceId)) {
                    state.values.hiddenFeaturesKnownBy = [...state.values.hiddenFeaturesKnownBy, choiceId];
                  }
                } else {
                  state.values.hiddenFeaturesKnownBy = state.values.hiddenFeaturesKnownBy.filter(
                    (existingId) => existingId !== choiceId,
                  );
                }
              },
            }),
          );
        }
      }
      if (section.hasExamples) {
        const examplesGroup = this.#documentRef.createElement(CharacterModal.#Tag.Div);
        examplesGroup.className = CharacterModal.#Css.FieldGroup;
        const examplesLabel = this.#documentRef.createElement(CharacterModal.#Tag.Span);
        examplesLabel.className = CharacterModal.#Css.ControlLabel;
        examplesLabel.textContent = CharacterModal.#Copy.SpeechExamplesTitle;
        examplesGroup.append(examplesLabel);
        for (const [index, example] of state.values.speechExamples.entries()) {
          const exampleRow = this.#documentRef.createElement(CharacterModal.#Tag.Div);
          exampleRow.className = CharacterModal.#Css.ExampleRow;
          const exampleInput = this.#documentRef.createElement(CharacterModal.#Tag.Input);
          exampleInput.id = `${CharacterModal.#ExampleInputIdPrefix}${index}`;
          exampleInput.type = CharacterModal.#Attr.TextType;
          exampleInput.className = CharacterModal.#Css.Control;
          exampleInput.value = example;
          exampleInput.disabled = state.busy;
          exampleInput.setAttribute(
            CharacterModal.#Attr.AriaLabel,
            `${CharacterModal.#Copy.SpeechExampleAriaPrefix}${index + CharacterModal.#Numbers.One}`,
          );
          exampleInput.addEventListener(CharacterModal.#Event.Input, () => {
            state.values.speechExamples[index] = exampleInput.value;
          });
          const removeButton = this.#buildButton(CharacterModal.#Copy.RemoveLabel, {
            id: `${CharacterModal.#ExampleRemoveIdPrefix}${index}`,
            variant: CharacterModal.#Variant.Secondary,
            compact: true,
            disabled: state.busy,
            onClick: () => {
              state.values.speechExamples.splice(index, CharacterModal.#Numbers.One);
              const nextFocusId = index > CharacterModal.#Numbers.Zero
                ? `${CharacterModal.#ExampleRemoveIdPrefix}${index - CharacterModal.#Numbers.One}`
                : CharacterModal.#ExampleAddButtonId;
              this.#keepRender(nextFocusId, { takeFocus: true });
            },
          });
          exampleRow.append(exampleInput, removeButton);
          examplesGroup.append(exampleRow);
        }
        const addExampleButton = this.#buildButton(CharacterModal.#Copy.AddExampleLabel, {
          id: CharacterModal.#ExampleAddButtonId,
          variant: CharacterModal.#Variant.Secondary,
          compact: true,
          disabled: state.busy,
          onClick: () => {
            state.values.speechExamples.push(CharacterModal.#Copy.Empty);
            const newExampleId = `${CharacterModal.#ExampleInputIdPrefix}${state.values.speechExamples.length - CharacterModal.#Numbers.One}`;
            this.#keepRender(newExampleId, { takeFocus: true });
          },
        });
        examplesGroup.append(addExampleButton);
        cardSection.content.append(examplesGroup);
      }
      if (section.key === CharacterModal.#AppearanceSectionKey) {
        editLeftCol.append(cardSection.details);
      } else {
        editRightCol.append(cardSection.details);
      }
    }

    const editCharacterId = state.character?.id ?? null;
    const currentParsedDomains = new Set(
      GlossaryTab.parseKnowledgeDomains(state.values.knowledgeDomainsText).domains,
    );
    const validGlossaryEntries = state.glossaryEntries.filter(
      (entry) =>
        entry !== null &&
        typeof entry === CharacterModal.#Type.Object &&
        typeof entry.id === CharacterModal.#Type.String &&
        entry.id.length > CharacterModal.#Numbers.Zero,
    );
    const glossaryById = new Map(validGlossaryEntries.map((entry) => [entry.id, entry]));
    const deepGlossaryEntries = validGlossaryEntries.filter(
      (entry) =>
        typeof entry.deepNotes === CharacterModal.#Type.String &&
        entry.deepNotes.trim().length > CharacterModal.#Numbers.Zero,
    );
    const deepGlossaryIds = new Set(deepGlossaryEntries.map((entry) => entry.id));
    const glossaryChoices = [
      ...deepGlossaryEntries.map((entry) => {
        const entryDomains = GlossaryTab.parseKnowledgeDomains(entry.knowledgeDomains).domains;
        const hintEl = this.#documentRef.createElement(CharacterModal.#Tag.Span);
        hintEl.className = entryDomains.some((domain) => currentParsedDomains.has(domain))
          ? CharacterModal.#Css.KnowsAboutHint
          : CharacterModal.#Css.KnowsAboutHintHidden;
        hintEl.textContent = CharacterModal.#Copy.ViaDomainHint;
        domainHintTrackers.push({ domains: entryDomains, hintEl });
        return {
          id: entry.id,
          label: typeof entry.term === CharacterModal.#Type.String && entry.term.trim().length > CharacterModal.#Numbers.Zero
            ? entry.term
            : entry.id,
          badgeText: GlossaryTab.categoryLabel(entry.category),
          hintEl,
        };
      }),
      ...state.values.knownGlossaryIds
        .filter((entryId) => !deepGlossaryIds.has(entryId))
        .map((extraId) => {
          const matchedEntry = glossaryById.get(extraId) ?? null;
          if (matchedEntry !== null) {
            return {
              id: extraId,
              label: typeof matchedEntry.term === CharacterModal.#Type.String &&
                matchedEntry.term.trim().length > CharacterModal.#Numbers.Zero
                ? matchedEntry.term
                : extraId,
              badgeText: GlossaryTab.categoryLabel(matchedEntry.category),
              hintEl: null,
            };
          }
          return {
            id: extraId,
            label: `${extraId}${CharacterModal.#Copy.RemovedKnowerSuffix}`,
            badgeText: null,
            hintEl: null,
          };
        }),
    ];

    const validCastMembers = state.castCharacters.filter(
      (member) =>
        member !== null &&
        typeof member === CharacterModal.#Type.Object &&
        typeof member.id === CharacterModal.#Type.String &&
        member.id.length > CharacterModal.#Numbers.Zero,
    );
    const castById = new Map(validCastMembers.map((member) => [member.id, member]));
    const hiddenFeatureSubjects = validCastMembers.filter(
      (member) =>
        member.archived !== true &&
        member.id !== editCharacterId &&
        typeof member.card?.hiddenFeatures === CharacterModal.#Type.String &&
        member.card.hiddenFeatures.trim().length > CharacterModal.#Numbers.Zero,
    );
    const hiddenFeatureSubjectIds = new Set(hiddenFeatureSubjects.map((member) => member.id));
    const hiddenFeatureChoices = [
      ...hiddenFeatureSubjects.map((member) => ({
        id: member.id,
        label: typeof member.name === CharacterModal.#Type.String && member.name.trim().length > CharacterModal.#Numbers.Zero
          ? member.name
          : member.id,
      })),
      ...state.values.knownHiddenFeatureCharacterIds
        .filter((subjectId) => subjectId !== editCharacterId && !hiddenFeatureSubjectIds.has(subjectId))
        .map((extraId) => {
          const matchedMember = castById.get(extraId) ?? null;
          if (matchedMember !== null) {
            const memberLabel = typeof matchedMember.name === CharacterModal.#Type.String &&
              matchedMember.name.trim().length > CharacterModal.#Numbers.Zero
              ? matchedMember.name
              : extraId;
            return {
              id: extraId,
              label: matchedMember.archived === true
                ? `${memberLabel}${CharacterModal.#Copy.ArchivedKnowerSuffix}`
                : memberLabel,
            };
          }
          return {
            id: extraId,
            label: `${extraId}${CharacterModal.#Copy.RemovedKnowerSuffix}`,
          };
        }),
    ];

    if (
      glossaryChoices.length > CharacterModal.#Numbers.Zero ||
      hiddenFeatureChoices.length > CharacterModal.#Numbers.Zero
    ) {
      const knowsAboutCollapsible = CollapsibleSection.build({
        documentRef: this.#documentRef,
        id: `${CharacterModal.#SectionIdPrefix}${CharacterModal.#KnowsAboutSectionKey}`,
        key: CharacterModal.#KnowsAboutSectionKey,
        title: CharacterModal.#Copy.KnowsAboutTitle,
        openKeys: state.openEditSections,
      });
      if (glossaryChoices.length > CharacterModal.#Numbers.Zero) {
        knowsAboutCollapsible.content.append(
          this.#buildCheckboxGroupField({
            labelText: CharacterModal.#Copy.KnownGlossaryLabel,
            idPrefix: CharacterModal.#Ids.KnownGlossaryPrefix,
            choices: glossaryChoices,
            selectedIds: state.values.knownGlossaryIds,
            disabled: state.busy,
            onToggle: (choiceId, checked) => {
              if (checked) {
                if (!state.values.knownGlossaryIds.includes(choiceId)) {
                  state.values.knownGlossaryIds = [...state.values.knownGlossaryIds, choiceId];
                }
              } else {
                state.values.knownGlossaryIds = state.values.knownGlossaryIds.filter(
                  (existingId) => existingId !== choiceId,
                );
              }
            },
          }),
        );
      }
      if (hiddenFeatureChoices.length > CharacterModal.#Numbers.Zero) {
        knowsAboutCollapsible.content.append(
          this.#buildCheckboxGroupField({
            labelText: CharacterModal.#Copy.KnownHiddenFeaturesLabel,
            idPrefix: CharacterModal.#Ids.KnownHiddenFeaturePrefix,
            choices: hiddenFeatureChoices,
            selectedIds: state.values.knownHiddenFeatureCharacterIds,
            disabled: state.busy,
            onToggle: (choiceId, checked) => {
              if (checked) {
                if (!state.values.knownHiddenFeatureCharacterIds.includes(choiceId)) {
                  state.values.knownHiddenFeatureCharacterIds = [
                    ...state.values.knownHiddenFeatureCharacterIds,
                    choiceId,
                  ];
                }
              } else {
                state.values.knownHiddenFeatureCharacterIds = state.values.knownHiddenFeatureCharacterIds.filter(
                  (existingId) => existingId !== choiceId,
                );
              }
            },
          }),
        );
      }
      editRightCol.append(knowsAboutCollapsible.details);
    }

    if (this.#lorebook !== null) {
      editRightCol.append(this.#lorebook.build());
    }
    if (this.#relationships !== null) {
      editRightCol.append(this.#relationships.build());
    }

    editGrid.append(editLeftCol, editRightCol);
    body.append(editGrid);

    if (state.errorMessage.length > CharacterModal.#Numbers.Zero) {
      body.append(
        this.#buildAlert(state.errorMessage, CharacterModal.#Css.AlertDanger, {
          isAlertRole: true,
          onDismiss: () => {
            state.errorMessage = CharacterModal.#Copy.Empty;
            this.#keepRender();
          },
        }),
      );
    }
    this.#firstWarningElement = null;
    for (let warningIndex = CharacterModal.#Numbers.Zero; warningIndex < state.warnings.length; warningIndex += CharacterModal.#Numbers.One) {
      const saveWarning = state.warnings[warningIndex];
      const warningBox = this.#buildAlert(saveWarning, CharacterModal.#Css.AlertWarning, {
        onDismiss: () => {
          state.warnings = state.warnings.filter(
            (entry, candidateIndex) => candidateIndex !== warningIndex,
          );
          this.#keepRender();
        },
      });
      body.append(warningBox);
      if (this.#firstWarningElement === null) {
        this.#firstWarningElement = warningBox;
      }
    }

    const footer = this.#documentRef.createElement(CharacterModal.#Tag.Div);
    footer.className = CharacterModal.#Css.Footer;

    const actions = this.#documentRef.createElement(CharacterModal.#Tag.Div);
    actions.className = CharacterModal.#Css.FooterActions;

    const cancelButton = this.#buildButton(CharacterModal.#Copy.Cancel, {
      id: CharacterModal.#Ids.Cancel,
      variant: CharacterModal.#Variant.Secondary,
      disabled: state.busy,
      onClick: () => {
        this.#requestDismiss({ returnToView: true });
      },
    });

    const saveButton = this.#buildButton(CharacterModal.#Copy.Save, {
      id: CharacterModal.#Ids.Save,
      variant: CharacterModal.#Variant.Primary,
      type: CharacterModal.#Attr.SubmitType,
      busy: state.busy,
      busyLabel: CharacterModal.#Copy.Saving,
    });

    actions.append(cancelButton, saveButton);
    footer.append(actions);

    card.addEventListener(CharacterModal.#Event.Submit, async (event) => {
      event.preventDefault();
      if (state.busy) {
        return;
      }

      const trimmedSubmitName = state.values.name.trim();
      const normalizedSlug = state.values.slug.trim().toLowerCase();
      if (trimmedSubmitName.length === CharacterModal.#Numbers.Zero) {
        state.errorMessage = CharacterModal.#Copy.ErrorNameRequired;
        this.#keepRender();
        return;
      }
      if (trimmedSubmitName.length > CharacterModal.#Numbers.MaxNameLength) {
        state.errorMessage = CharacterModal.#Copy.ErrorNameTooLong;
        this.#keepRender();
        return;
      }
      if (trimmedSubmitName.toLowerCase() === CharacterModal.#Copy.ReservedNarrator) {
        state.errorMessage = CharacterModal.#Copy.ErrorNameReserved;
        this.#keepRender();
        return;
      }
      if (!CharacterModal.#Pattern.Slug.test(normalizedSlug)) {
        state.errorMessage = CharacterModal.#Copy.ErrorSlugInvalid;
        this.#keepRender();
        return;
      }
      if (normalizedSlug === CharacterModal.#Copy.ReservedNarrator) {
        state.errorMessage = CharacterModal.#Copy.ErrorSlugReserved;
        this.#keepRender();
        return;
      }

      const aliases = state.values.aliasesText
        .split(CharacterModal.#Pattern.Comma)
        .map((entry) => entry.trim())
        .filter((entry) => entry.length > CharacterModal.#Numbers.Zero);
      const domainsCheck = GlossaryTab.parseKnowledgeDomains(state.values.knowledgeDomainsText);
      if (domainsCheck.error !== null) {
        state.errorMessage = domainsCheck.error;
        this.#keepRender();
        return;
      }
      const trimmedOverride = state.values.modelOverride.trim();
      const trimmedInitials = state.values.avatarInitials.trim();

      const submitCharacterId = state.character?.id ?? null;
      const payload = {
        name: trimmedSubmitName,
        slug: normalizedSlug,
        aliases,
        knowledgeDomains: domainsCheck.domains,
        knownGlossaryIds: [...state.values.knownGlossaryIds],
        knownHiddenFeatureCharacterIds: state.values.knownHiddenFeatureCharacterIds.filter(
          (subjectId) => subjectId !== submitCharacterId,
        ),
        tier: state.values.tier,
        isPlayer: state.values.isPlayer,
        modelOverride: trimmedOverride.length > CharacterModal.#Numbers.Zero ? trimmedOverride : null,
        card: {
          ...Object.fromEntries(
            CharacterModal.#TextFieldNames.map((fieldName) => [fieldName, state.values.card[fieldName].trim()]),
          ),
          speechExamples: state.values.speechExamples
            .map((example) => example.trim())
            .filter((example) => example.length > CharacterModal.#Numbers.Zero),
          hiddenFeaturesKnownBy: [...state.values.hiddenFeaturesKnownBy],
        },
        avatarToken: state.values.avatarToken,
      };
      if (trimmedInitials.length > CharacterModal.#Numbers.Zero) {
        payload.avatarInitials = trimmedInitials.slice(CharacterModal.#Numbers.Zero, CharacterModal.#Numbers.Four);
      }

      if (this.hasUnsavedSubformChanges() && this.#onConfirmAction !== null) {
        this.#onConfirmAction({
          title: CharacterModal.#Copy.DiscardSubformTitle,
          message: CharacterModal.#Copy.DiscardSubformMessage,
          confirmLabel: CharacterModal.#Copy.DiscardSubformConfirm,
          busyLabel: CharacterModal.#Copy.Saving,
          onConfirm: async () => {
            if (this.#state !== state) {
              return;
            }
            await this.#submitCharacterSave(state, payload, { discardSubforms: true });
          },
        });
        return;
      }
      await this.#submitCharacterSave(state, payload);
    });

    card.append(header, body, footer);
    backdrop.append(card);
    this.#backdropElement = ModalLayer.mount(this.#modalRoot, this.#backdropElement, backdrop);

    if (focusInitial && !state.busy && typeof nameInput.focus === CharacterModal.#Type.Function) {
      nameInput.focus();
    }
  }

  /**
   * @param {object} state
   * @param {Record<string, unknown>} payload
   * @param {{discardSubforms?: boolean}} [options]
   * @returns {Promise<void>}
   * @throws {TypeError}
   */
  async #submitCharacterSave(state, payload, { discardSubforms = false } = {}) {
    if (state.busy) {
      return;
    }
    state.busy = true;
    state.errorMessage = CharacterModal.#Copy.Empty;
    state.warnings = [];
    this.#keepRender();
    try {
      const savedCharacter = await this.#onSave(payload, state.character);
      if (this.#state !== state) {
        return;
      }
      if (discardSubforms) {
        if (this.#lorebook !== null) {
          this.#lorebook.discardDraft();
        }
        if (this.#relationships !== null) {
          this.#relationships.discardDraft();
        }
      }
      const saveWarnings = Array.isArray(savedCharacter?.warnings) ? savedCharacter.warnings : [];
      if (saveWarnings.length === CharacterModal.#Numbers.Zero) {
        if (state.openedInView && savedCharacter !== null && typeof savedCharacter === CharacterModal.#Type.Object) {
          this.#returnToView(savedCharacter);
        } else {
          this.close();
        }
        return;
      }
      const lorebookElement = this.#modalRoot.querySelector(
        `#${CharacterModal.#SectionIdPrefix}${CharacterModal.#LorebookSectionKey}`,
      );
      const wasLorebookOpen = lorebookElement !== null && lorebookElement.open === true;
      const keepsLorebook = this.#lorebook !== null &&
        state.character !== null &&
        state.character.id === savedCharacter.id &&
        savedCharacter.isPlayer !== true;
      const mergedSaved = CharacterModal.#mergeCharacter(state.character, savedCharacter);
      state.character = mergedSaved;
      state.values = CharacterModal.#buildValues(mergedSaved);
      state.initialValuesSnapshot = CharacterModal.#serializeValues(state.values);
      state.slugManuallyEdited = true;
      state.warnings = saveWarnings;
      state.busy = false;
      if (!keepsLorebook) {
        this.#lorebook = this.#createLorebook(mergedSaved, { isOpen: wasLorebookOpen });
      }
      const relElement = this.#modalRoot.querySelector(
        `#${CharacterModal.#SectionIdPrefix}${CharacterModal.#RelationshipsSectionKey}`,
      );
      const wasRelOpen = relElement !== null && relElement.open === true;
      const keepsRel = this.#relationships !== null &&
        state.character !== null &&
        state.character.id === savedCharacter.id &&
        savedCharacter.isPlayer !== true;
      if (!keepsRel) {
        this.#relationships = this.#createRelationships(mergedSaved, { isOpen: wasRelOpen });
      }
      this.#render({ focusInitial: false });
      FocusKeeper.reveal(this.#firstWarningElement);
      if (wasLorebookOpen && this.#lorebook !== null) {
        this.#lorebook.load();
      }
      if (wasRelOpen && this.#relationships !== null) {
        void this.#relationships.load();
      }
    } catch (saveError) {
      if (this.#state === state) {
        state.busy = false;
        state.errorMessage = ErrorText.of(saveError);
        this.#keepRender();
      }
    }
  }

  /**
   * @param {string} [returnFocusId]
   * @param {{takeFocus?: boolean}} [options]
   * @returns {void}
   */
  #keepRender(returnFocusId = CharacterModal.#Copy.Empty, { takeFocus = false } = {}) {
    if (this.#state === null || this.#documentRef === null) {
      return;
    }
    FocusKeeper.keep({
      documentRef: this.#documentRef,
      containerElement: this.#modalRoot,
      scrollSelector: CharacterModal.#Css.ScrollSelector,
      renderFn: () => {
        this.#render({ focusInitial: false });
      },
      returnFocusId,
    });
    if (
      returnFocusId.length > CharacterModal.#Numbers.Zero &&
      this.#documentRef !== null &&
      (takeFocus || this.#documentRef.activeElement === this.#documentRef.body)
    ) {
      const target = this.#modalRoot.querySelector(`#${returnFocusId}`);
      if (target !== null) {
        target.focus();
      }
    }
  }

  /**
   * @param {{id: string, isPlayer?: boolean} | null} character
   * @param {{isOpen: boolean}} options
   * @returns {LorebookSection | null}
   */
  #createLorebook(character, { isOpen }) {
    if (character !== null && character.isPlayer === true) {
      return null;
    }
    const section = new LorebookSection({
      documentRef: this.#documentRef,
      api: this.#api,
      campaignId: this.#state.campaignId,
      character,
      sectionId: `${CharacterModal.#SectionIdPrefix}${CharacterModal.#LorebookSectionKey}`,
      isOpen,
      requestRender: (returnFocusId, options) => {
        if (this.#lorebook === section) {
          this.#keepRender(returnFocusId, options);
        }
      },
      onChanged: () => {
        if (typeof this.#onEntriesChanged === CharacterModal.#Type.Function) {
          this.#onEntriesChanged();
        }
      },
      isCurrent: () => this.#lorebook === section,
    });
    return section;
  }

  /**
   * @param {{id: string, name?: string, isPlayer?: boolean} | null} character
   * @param {{isOpen: boolean}} options
   * @returns {RelationshipsSection | null}
   */
  #createRelationships(character, { isOpen }) {
    if (character !== null && character.isPlayer === true) {
      return null;
    }
    const campaignId = this.#state?.campaignId ?? null;
    if (
      character !== null &&
      (
        typeof campaignId !== CharacterModal.#Type.String ||
        campaignId.length === CharacterModal.#Numbers.Zero ||
        typeof this.#api.listRelationships !== CharacterModal.#Type.Function
      )
    ) {
      return null;
    }
    const section = new RelationshipsSection({
      documentRef: this.#documentRef,
      mode: RelationshipsSection.AdapterMode.Live,
      sectionId: `${CharacterModal.#SectionIdPrefix}${CharacterModal.#RelationshipsSectionKey}`,
      idPrefix: CharacterModal.#RelationshipsIdPrefix,
      collapsible: true,
      isOpen,
      characterId: character === null ? null : character.id,
      characterName: character?.name ?? CharacterModal.#Copy.Empty,
      onLoadRelationships: character === null
        ? null
        : async (params) => await this.#api.listRelationships(campaignId, params),
      onSaveRelationship: typeof this.#api.upsertRelationship === CharacterModal.#Type.Function
        ? async (payload) => await this.#api.upsertRelationship(campaignId, payload)
        : null,
      onUpdateRelationship: typeof this.#api.updateRelationship === CharacterModal.#Type.Function
        ? async (relId, patch) => await this.#api.updateRelationship(campaignId, relId, patch)
        : null,
      onDeleteRelationship: typeof this.#api.deleteRelationship === CharacterModal.#Type.Function
        ? async (relId) => await this.#api.deleteRelationship(campaignId, relId)
        : null,
      onCreateFacet: typeof this.#api.createRelationshipFacet === CharacterModal.#Type.Function
        ? async (relId, payload) => await this.#api.createRelationshipFacet(campaignId, relId, payload)
        : null,
      onUpdateFacet: typeof this.#api.updateRelationshipFacet === CharacterModal.#Type.Function
        ? async (relId, facetId, patch) => await this.#api.updateRelationshipFacet(campaignId, relId, facetId, patch)
        : null,
      onDeleteFacet: typeof this.#api.deleteRelationshipFacet === CharacterModal.#Type.Function
        ? async (relId, facetId) => await this.#api.deleteRelationshipFacet(campaignId, relId, facetId)
        : null,
      onCreateMilestone: typeof this.#api.createRelationshipMilestone === CharacterModal.#Type.Function
        ? async (relId, payload) => await this.#api.createRelationshipMilestone(campaignId, relId, payload)
        : null,
      onUpdateMilestone: typeof this.#api.updateRelationshipMilestone === CharacterModal.#Type.Function
        ? async (relId, milestoneId, patch) => await this.#api.updateRelationshipMilestone(campaignId, relId, milestoneId, patch)
        : null,
      onDeleteMilestone: typeof this.#api.deleteRelationshipMilestone === CharacterModal.#Type.Function
        ? async (relId, milestoneId) => await this.#api.deleteRelationshipMilestone(campaignId, relId, milestoneId)
        : null,
      onConfirmDelete: this.#onConfirmDelete,
      requestRender: (returnFocusId) => {
        if (this.#relationships === section) {
          this.#keepRender(returnFocusId);
        }
      },
      onChanged: () => {
        if (this.#onRelationshipsChanged !== null) {
          this.#onRelationshipsChanged();
        }
      },
      isCurrent: () => this.#relationships === section,
    });
    return section;
  }

  /**
   * @param {string} titleText
   * @returns {HTMLElement}
   */
  #buildSection(titleText) {
    const sectionEl = this.#documentRef.createElement(CharacterModal.#Tag.Section);
    sectionEl.className = CharacterModal.#Css.Section;
    const heading = this.#documentRef.createElement(CharacterModal.#Tag.HeadingThree);
    heading.className = CharacterModal.#Css.SectionTitle;
    heading.textContent = titleText;
    sectionEl.append(heading);
    return sectionEl;
  }

  /**
   * @param {object} cardFields
   * @param {ReadonlyArray<{key: string, label: string}>} fieldSpecs
   * @returns {HTMLElement | null}
   */
  #renderFieldRows(cardFields, fieldSpecs) {
    const rows = [];
    for (const spec of fieldSpecs) {
      const rawValue = cardFields[spec.key];
      if (typeof rawValue !== CharacterModal.#Type.String) {
        continue;
      }
      const trimmed = rawValue.trim();
      if (trimmed.length === CharacterModal.#Numbers.Zero) {
        continue;
      }
      rows.push(this.#buildViewFieldRow(spec.label, trimmed));
    }
    if (rows.length === CharacterModal.#Numbers.Zero) {
      return null;
    }
    const listEl = this.#documentRef.createElement(CharacterModal.#Tag.Div);
    listEl.className = CharacterModal.#Css.FieldGrid;
    listEl.append(...rows);
    return listEl;
  }

  /**
   * @param {string} labelText
   * @param {string} valueText
   * @returns {HTMLElement}
   */
  #buildViewFieldRow(labelText, valueText) {
    const row = this.#documentRef.createElement(CharacterModal.#Tag.Div);
    row.className = CharacterModal.#Css.FieldRow;
    const labelEl = this.#documentRef.createElement(CharacterModal.#Tag.Span);
    labelEl.className = CharacterModal.#Css.FieldLabel;
    labelEl.textContent = labelText;
    const valueEl = this.#documentRef.createElement(CharacterModal.#Tag.Paragraph);
    valueEl.className = CharacterModal.#Css.FieldValue;
    valueEl.textContent = valueText;
    row.append(labelEl, valueEl);
    return row;
  }

  /**
   * @param {{labelText: string, idPrefix: string, choices: ReadonlyArray<{id: string, label: string, badgeText?: string | null, hintEl?: HTMLElement | null}>, selectedIds: ReadonlyArray<string>, disabled: boolean, onToggle: (choiceId: string, checked: boolean) => void}} config
   * @returns {HTMLElement}
   */
  #buildCheckboxGroupField({ labelText, idPrefix, choices, selectedIds, disabled, onToggle }) {
    const group = this.#documentRef.createElement(CharacterModal.#Tag.Div);
    group.className = CharacterModal.#Css.FieldGroup;
    const groupLabel = this.#documentRef.createElement(CharacterModal.#Tag.Span);
    groupLabel.className = CharacterModal.#Css.ControlLabel;
    groupLabel.textContent = labelText;
    const grid = this.#documentRef.createElement(CharacterModal.#Tag.Div);
    grid.className = CharacterModal.#Css.CheckboxGrid;
    const selectedSet = new Set(selectedIds);
    for (const choice of choices) {
      const row = this.#documentRef.createElement(CharacterModal.#Tag.Label);
      row.className = CharacterModal.#Css.CheckboxRow;
      const checkbox = this.#documentRef.createElement(CharacterModal.#Tag.Input);
      checkbox.id = `${idPrefix}${choice.id}`;
      checkbox.type = CharacterModal.#Attr.CheckboxType;
      checkbox.checked = selectedSet.has(choice.id);
      checkbox.disabled = disabled;
      checkbox.addEventListener(CharacterModal.#Event.Change, () => {
        onToggle(choice.id, checkbox.checked);
      });
      const nameSpan = this.#documentRef.createElement(CharacterModal.#Tag.Span);
      nameSpan.textContent = choice.label;
      row.append(checkbox, nameSpan);
      if (typeof choice.badgeText === CharacterModal.#Type.String && choice.badgeText.length > CharacterModal.#Numbers.Zero) {
        row.append(this.#buildPill(choice.badgeText));
      }
      if (choice.hintEl !== undefined && choice.hintEl !== null) {
        row.append(choice.hintEl);
      }
      grid.append(row);
    }
    group.append(groupLabel, grid);
    return group;
  }

  /**
   * @param {string} text
   * @param {string} [extraClass]
   * @returns {HTMLElement}
   */
  #buildPill(text, extraClass = CharacterModal.#Copy.Empty) {
    const pill = this.#documentRef.createElement(CharacterModal.#Tag.Span);
    pill.className = extraClass.length > CharacterModal.#Numbers.Zero
      ? `${CharacterModal.#Css.TagPill} ${extraClass}`
      : CharacterModal.#Css.TagPill;
    pill.textContent = text;
    return pill;
  }

  /**
   * @param {string} message
   * @param {string} className
   * @param {{isAlertRole?: boolean, onDismiss?: (() => void) | null}} [options]
   * @returns {HTMLElement}
   */
  #buildAlert(message, className, { isAlertRole = false, onDismiss = null } = {}) {
    return AlertBanner.build({
      documentRef: this.#documentRef,
      message,
      className,
      isAlertRole,
      onDismiss,
    });
  }

  /**
   * @param {string} label
   * @param {{id?: string, variant?: string, type?: string, compact?: boolean, busy?: boolean, busyLabel?: string, disabled?: boolean, onClick?: (() => void | Promise<void>) | null}} [options]
   * @returns {HTMLButtonElement}
   */
  #buildButton(
    label,
    {
      id = CharacterModal.#Copy.Empty,
      variant = CharacterModal.#Variant.Secondary,
      type = CharacterModal.#Attr.ButtonType,
      compact = false,
      busy = false,
      busyLabel = CharacterModal.#Copy.Empty,
      disabled = false,
      onClick = null,
    } = {},
  ) {
    const button = this.#documentRef.createElement(CharacterModal.#Tag.Button);
    if (id.length > CharacterModal.#Numbers.Zero) {
      button.id = id;
    }
    button.type = type;
    const classes = [CharacterModal.#Css.Button];
    if (variant === CharacterModal.#Variant.Primary) {
      classes.push(CharacterModal.#Css.Primary);
    } else if (variant === CharacterModal.#Variant.Ghost) {
      classes.push(CharacterModal.#Css.Ghost);
    } else {
      classes.push(CharacterModal.#Css.Secondary);
    }
    if (compact) {
      classes.push(CharacterModal.#Css.Compact);
    }
    if (busy) {
      classes.push(CharacterModal.#Css.Loading);
    }
    button.className = classes.join(CharacterModal.#Copy.Space);
    button.disabled = busy || disabled;
    button.textContent = busy && busyLabel.length > CharacterModal.#Numbers.Zero ? busyLabel : label;
    if (typeof onClick === CharacterModal.#Type.Function) {
      button.addEventListener(CharacterModal.#Event.Click, onClick);
    }
    return button;
  }

  /**
   * @param {string} labelText
   * @param {HTMLElement} controlElement
   * @param {{required?: boolean}} [options]
   * @returns {HTMLElement}
   */
  #createField(labelText, controlElement, { required = false } = {}) {
    const group = this.#documentRef.createElement(CharacterModal.#Tag.Div);
    group.className = CharacterModal.#Css.FieldGroup;

    const label = this.#documentRef.createElement(CharacterModal.#Tag.Label);
    label.className = CharacterModal.#Css.ControlLabel;
    if (typeof controlElement.id === CharacterModal.#Type.String && controlElement.id.length > CharacterModal.#Numbers.Zero) {
      label.setAttribute(CharacterModal.#Attr.For, controlElement.id);
    }
    label.textContent = labelText;

    if (required) {
      const marker = this.#documentRef.createElement(CharacterModal.#Tag.Span);
      marker.className = CharacterModal.#Css.RequiredMarker;
      marker.setAttribute(CharacterModal.#Attr.AriaHidden, CharacterModal.#Attr.True);
      marker.textContent = CharacterModal.#Copy.RequiredStar;
      label.append(marker);
    }

    group.append(label, controlElement);
    return group;
  }

  /**
   * @param {HTMLSelectElement} selectElement
   * @param {string} currentValue
   * @param {string} filterQuery
   * @returns {void}
   */
  #populateOverrideSelect(selectElement, currentValue, filterQuery) {
    ModelCatalogView.populateSelect({
      documentRef: this.#documentRef,
      selectElement,
      catalog: this.#state.modelCatalog,
      currentValue,
      filterQuery,
      emptyOptionText: CharacterModal.#Copy.TierDefaultPlaceholder,
      hiddenOptionText: ModelCatalogView.SelectPlaceholder,
    });
  }
}
