import { AlertBanner } from './AlertBanner.mjs';
import { BuilderDraftState } from './BuilderDraftState.mjs';
import { CharacterCardSchema } from './CharacterCardSchema.mjs';
import { ErrorText } from './ErrorText.mjs';
import { FocusKeeper } from './FocusKeeper.mjs';
import { GlossaryTab } from './GlossaryTab.mjs';
import { LorebookSection } from './LorebookSection.mjs';
import { ModelCatalogView } from './ModelCatalogView.mjs';
import { RelationshipsSection } from './RelationshipsSection.mjs';

export class CharacterEditorView {
  static Mode = Object.freeze({
    Play: 'play',
    Builder: 'builder',
    Library: 'library',
  });

  static Section = Object.freeze({
    Basics: 'basics',
    Lorebook: 'lorebook',
    Relationships: 'relationships',
    Appearance: 'appearance',
    Personality: 'personality',
    Role: 'role',
    Intimacy: 'intimacy',
  });

  static #SectionOrder = Object.freeze([
    CharacterEditorView.Section.Basics,
    CharacterEditorView.Section.Lorebook,
    CharacterEditorView.Section.Relationships,
    CharacterEditorView.Section.Appearance,
    CharacterEditorView.Section.Personality,
    CharacterEditorView.Section.Role,
    CharacterEditorView.Section.Intimacy,
  ]);

  static #SectionLabels = Object.freeze({
    [CharacterEditorView.Section.Basics]: 'Basics & Avatar',
    [CharacterEditorView.Section.Lorebook]: 'Lorebook',
    [CharacterEditorView.Section.Relationships]: 'Relationships',
    [CharacterEditorView.Section.Appearance]: 'Appearance',
    [CharacterEditorView.Section.Personality]: 'Personality & Voice',
    [CharacterEditorView.Section.Role]: 'Role & Knowledge',
    [CharacterEditorView.Section.Intimacy]: 'Intimacy',
  });

  static #AllowedConstructorKeys = Object.freeze(new Set([
    'container',
    'documentRef',
    'api',
    'confirmModal',
    'avatarEditorModal',
    'avatarUrlBuilder',
    'getCatalog',
    'getSettings',
    'successAutoDismissMs',
    'onCancel',
    'onSaved',
    'onDeleted',
    'onDuplicated',
    'onAvatarChanged',
    'onSetPresence',
    'onOpenLibrary',
    'onEntriesChanged',
  ]));

  static #AllowedPlayOpenKeys = Object.freeze(new Set([
    'sourceMode',
    'initialSection',
    'campaign',
    'character',
    'castCharacters',
    'glossaryEntries',
    'presence',
    'showPresence',
    'bookHints',
    'modelCatalog',
    'modelCatalogLoading',
    'modelCatalogError',
    'onRefreshModels',
    'onRelationshipsChanged',
  ]));

  static #AllowedBuilderOpenKeys = Object.freeze(new Set([
    'sourceMode',
    'initialSection',
    'draftTarget',
    'characterDraft',
    'existingCast',
    'playerContext',
    'takenNames',
    'takenSlugs',
    'worldContext',
    'campaignTitle',
    'modelOverride',
  ]));

  static #AllowedLibraryOpenKeys = Object.freeze(new Set([
    'sourceMode',
    'initialSection',
    'template',
    'defaultRole',
  ]));

  static #AllowedLiveUpdateKeys = Object.freeze(new Set([
    'presence',
    'castCharacters',
    'glossaryEntries',
  ]));

  static #BannerLevel = Object.freeze({
    Info: 'info',
    Success: 'success',
    Danger: 'danger',
  });

  static #Variant = Object.freeze({
    Primary: 'primary',
    Secondary: 'secondary',
    Ghost: 'ghost',
    Danger: 'danger',
  });

  static #Ids = Object.freeze({
    Title: 'character-editor-title',
    DirtyPill: 'character-editor-dirty-pill',
    BackBtn: 'character-editor-back-btn',
    SectionHost: 'character-editor-section-host',
    SectionBtnPrefix: 'char-editor-section-btn-',
    DuplicateBtn: 'char-editor-duplicate-btn',
    DeleteBtn: 'char-editor-delete-btn',
    CancelBtn: 'char-editor-cancel-btn',
    SaveBtn: 'char-editor-save-btn',
    ChangeAvatarBtn: 'char-editor-change-avatar-btn',
    LabelInput: 'char-editor-label-input',
    NameInput: 'char-editor-name-input',
    SlugInput: 'char-editor-slug-input',
    AliasesInput: 'char-editor-aliases-input',
    TierSelect: 'char-editor-tier-select',
    InitialsInput: 'char-editor-initials-input',
    PlayerCheckbox: 'char-editor-player-checkbox',
    PresentCheckbox: 'char-editor-present-checkbox',
    AvatarTokenPrefix: 'char-editor-avatar-',
    ModelInput: 'char-editor-model-input',
    ModelFilter: 'char-editor-model-filter',
    ModelPicker: 'char-editor-model-picker',
    RefreshModels: 'char-editor-refresh-models',
    AiToggleBtn: 'char-editor-ai-toggle-btn',
    AiWorldSelect: 'char-editor-ai-world-select',
    AiContextInput: 'char-editor-ai-context-input',
    AiConceptInput: 'char-editor-ai-concept-input',
    AiCancelBtn: 'char-editor-ai-cancel-btn',
    AiGenerateBtn: 'char-editor-ai-generate-btn',
    SaveLibraryToggle: 'char-save-library-toggle',
    SaveLibraryForm: 'char-save-library-form',
    SaveLibraryLabel: 'char-save-library-label',
    SaveLibraryCancel: 'char-save-library-cancel',
    SaveLibrarySubmit: 'char-save-library-submit',
    OpenLibraryBtn: 'char-open-library-btn',
    PresencePrefix: 'char-presence-',
    LorebookSection: 'char-section-lorebook',
    RelationshipsSection: 'char-section-relationships',
    RelationshipsPrefix: 'char-rel',
    AddLorebookBtn: 'char-editor-add-lorebook-btn',
    LorebookKindPrefix: 'char-editor-lore-kind-',
    LorebookAboutPrefix: 'char-editor-lore-about-',
    LorebookTextPrefix: 'char-editor-lore-text-',
    LorebookRemovePrefix: 'char-editor-lore-remove-',
    CardFieldPrefix: 'char-card-',
    CardHintPrefix: 'char-card-hint-',
    RegenBtnPrefix: 'char-regen-',
    HiddenKnownByPrefix: 'char-hidden-known-by-',
    ExampleInputPrefix: 'char-example-',
    ExampleRemovePrefix: 'char-example-remove-',
    ExampleAddBtn: 'char-example-add',
    KnowledgeDomainsInput: 'char-knowledge-domains-input',
    KnownGlossaryPrefix: 'char-known-glossary-',
    KnownHiddenFeaturePrefix: 'char-known-hidden-feature-',
  });

  static #Css = Object.freeze({
    Shell: 'character-editor-shell',
    Topbar: 'character-editor-topbar',
    TopbarLeft: 'character-editor-topbar-left',
    TopbarRight: 'character-editor-topbar-right',
    Title: 'character-editor-title',
    DirtyPill: 'status-pill is-warning',
    DirtyPillHidden: 'status-pill is-warning is-hidden',
    Body: 'character-editor-body',
    Rail: 'character-editor-rail',
    RailButton: 'character-editor-rail-btn',
    RailButtonActive: 'character-editor-rail-btn is-active',
    RailCount: 'character-editor-rail-count',
    Main: 'character-editor-main',
    SectionCard: 'character-editor-section-card',
    Footer: 'character-editor-footer',
    FooterDanger: 'character-editor-footer-danger',
    FooterPrimary: 'character-editor-footer-primary',
    PortraitBar: 'character-editor-portrait-bar',
    PortraitFrame: 'character-editor-portrait-frame',
    PortraitImg: 'char-avatar-preview-img',
    PortraitBadgePrefix: 'char-avatar-preview-badge avatar-',
    PortraitMeta: 'character-editor-portrait-meta',
    PresenceBar: 'pill-group sheet-presence-bar',
    PillBtn: 'pill-btn',
    Active: 'is-active',
    Loading: 'is-loading',
    Invalid: 'is-invalid',
    GridTwo: 'form-grid-two',
    FieldGroup: 'field-group',
    FieldLabel: 'field-label',
    FieldHeader: 'ct-field-header',
    FieldControl: 'field-control',
    RequiredMarker: 'required-marker',
    FieldHint: 'field-hint',
    FieldHintHidden: 'field-hint is-hidden',
    CheckboxRow: 'checkbox-row',
    CheckboxGrid: 'template-checkbox-grid',
    KnowsAboutHint: 'knows-about-hint',
    KnowsAboutHintHidden: 'knows-about-hint is-hidden',
    ModelSlotGroup: 'model-slot-group',
    ActionRowSplit: 'action-row-split',
    ActionRowEnd: 'action-row-end',
    ModelPickerSelect: 'field-control model-picker-select',
    TokenPicker: 'token-picker',
    TokenOption: 'token-option',
    TokenOptionActive: 'token-option is-active',
    AvatarSwatchPrefix: 'avatar-swatch avatar-',
    ExampleRow: 'example-row',
    AiBar: 'generator-panel ct-ai-bar',
    SaveLibraryForm: 'lorebook-form char-save-library-form',
    SaveLibrarySuccessRow: 'save-template-success-row',
    LorebookList: 'card-list',
    LorebookRow: 'item-card ct-lorebook-row',
    LorebookHead: 'item-card-row',
    SectionHeader: 'section-header',
    SectionTitle: 'section-title',
    ItemMeta: 'item-meta',
    TagPill: 'tag-pill',
    TagSuccess: 'is-success',
    TagWarning: 'is-warning',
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
    AvatarPlayerToken: 'player',
    AvatarSlateToken: 'slate',
    ScrollSelector: '.character-editor-shell',
  });

  static #Copy = Object.freeze({
    Empty: '',
    Space: ' ',
    Underscore: '_',
    Comma: ',',
    CommaSpace: ', ',
    ColonSpace: ': ',
    RequiredStar: '*',
    UnsavedChanges: 'Unsaved changes',
    RailAriaLabel: 'Character editor sections',
    BackToPlay: 'Back to Play',
    BackToBuilder: 'Back to Builder',
    BackToLibrary: 'Back to Library',
    EditCharacterTitle: 'Edit Character',
    AddCharacterTitle: 'Add Character',
    EditPlayerBuilderTitle: 'Edit Player Character',
    EditCastBuilderTitle: 'Edit Cast Member',
    AddCastBuilderTitle: 'Add Cast Member',
    NewPlayerTemplateTitle: 'New Player Persona',
    NewCastTemplateTitle: 'New Cast Card',
    EditTemplateTitlePrefix: 'Edit: ',
    PlayerPersonaBadge: 'Player Persona',
    CastCardBadge: 'Cast Card',
    PlayerBadge: 'Player',
    MainBadge: 'Main',
    RecurringBadge: 'Recurring',
    ArchivedBadge: 'Archived',
    PortraitAltSuffix: ' portrait',
    ChangeAvatar: 'Change avatar',
    UnsavedAvatarHint: 'Save character first to add or generate an avatar.',
    UnsavedTemplateAvatarHint: 'Save this template once to upload or generate a portrait.',
    BuilderTemplateAvatarNotice: 'Using linked Library template portrait. Portrait can be changed in Library or after launching.',
    BuilderNoAvatarNotice: 'Portrait can be added after launching the campaign or via a Library template.',
    LibraryLabel: 'Label',
    LibraryLabelPlaceholder: 'e.g. Harbor Spymaster or Wandering Knight',
    NameLabel: 'Name',
    NamePlaceholder: 'Character name (max 60 chars)',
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
    AvatarTokenLabel: 'Avatar color token',
    PlayerCheckboxLabel: 'Player character (POV protagonist)',
    PresentAtOpeningLabel: 'Present at opening',
    ModelOverrideLabel: 'Model override',
    ModelOverridePlaceholder: 'Optional OpenRouter model override',
    ModelFilterPlaceholder: 'Filter models...',
    ModelQuickPickLabel: 'Model override quick pick',
    TierDefaultPlaceholder: 'Use tier default (no override)',
    AiToggleShow: 'AI Generate Card',
    AiToggleHide: 'Hide AI Help',
    AiWorldSelectLabel: 'Quick-fill from World Template',
    AiWorldSelectEmpty: 'None (enter setting context below)',
    AiContextLabel: 'Setting / World Context (optional)',
    AiContextPlaceholder: 'Describe the world setting, era, or tone',
    AiConceptLabel: 'Concept / Prompt',
    AiConceptPlaceholder: 'Role, archetype, flaws, or dramatic hook',
    AiGenerateBtn: 'Generate Card',
    AiGenerating: 'Generating...',
    AiGeneratedSuccess: 'Generated character card fields.',
    AiRegenBtn: 'Regenerate',
    AiRegenerating: 'Regenerating...',
    AiRegenSuccessPrefix: 'Regenerated ',
    AiRegenSuccessSuffix: '.',
    FallbackScenarioTitle: 'Standalone Character',
    FallbackScenarioPremise: 'General roleplay setting.',
    SaveToLibrary: 'Save to Library',
    SaveLibraryLabel: 'Label',
    SaveLibraryPlaceholder: 'Character template label (max 120 chars)',
    SaveLibrarySuccessPrefix: 'Saved "',
    SaveLibrarySuccessSuffix: '" to Library.',
    OpenLibrary: 'Open Library',
    ParenOpen: ' (',
    ParenClose: ')',
    PlayerLibraryTab: 'player_personas',
    CastLibraryTab: 'cast_cards',
    AddLorebookEntry: '+ Add Entry',
    NoLorebookEntries: 'No initial lorebook entries yet.',
    LorebookKindLabel: 'Kind',
    LorebookTopicLabel: 'Topic or person (optional)',
    LorebookTopicPlaceholder: 'Optional person, faction, or topic',
    LorebookTextLabel: 'Entry Text',
    LorebookTextPlaceholder: 'Single-line canonical fact (max 500 chars)',
    Remove: 'Remove',
    HintPrefix: 'In the book now: ',
    HiddenFeaturesKnownByLabel: 'Hidden features known by',
    RemovedKnowerSuffix: ' (removed)',
    ArchivedKnowerSuffix: ' (archived)',
    VoiceHeading: 'Voice & Speech',
    SpeechExamplesTitle: 'Speech examples',
    SpeechExampleAriaPrefix: 'Speech example ',
    AddExampleLabel: 'Add example',
    KnowledgeDomainsLabel: 'Knowledge domains',
    KnowledgeDomainsPlaceholder: 'Comma-separated domains (e.g. arcane, nobility, military)',
    KnowsAboutHeading: 'Knows about',
    KnownGlossaryLabel: 'Glossary deep knowledge',
    KnownHiddenFeaturesLabel: "Other characters' hidden features",
    ViaDomainHint: '(via domain)',
    Duplicate: 'Duplicate',
    Duplicating: 'Duplicating...',
    Delete: 'Delete',
    Cancel: 'Cancel',
    Save: 'Save',
    Create: 'Create',
    Saving: 'Saving...',
    SavedCharacterSuccess: 'Character created. You can now add lorebook entries, relationships, or a portrait.',
    SavedTemplateSuccess: 'Character template saved.',
    DuplicatedTemplateSuccess: 'Character template duplicated.',
    DiscardTitle: 'Discard unsaved changes?',
    DiscardMessage: 'You have unsaved changes in this character editor. Leave without saving?',
    DiscardConfirm: 'Discard',
    DiscardBusy: 'Discarding...',
    DiscardSubformTitle: 'Discard open draft?',
    DiscardSubformMessage: 'An inline Lorebook or Relationship form has unsaved edits. Save the character and discard those edits?',
    DiscardSubformConfirm: 'Save & discard',
    DuplicateDiscardTitle: 'Discard unsaved changes and duplicate?',
    DuplicateDiscardMessage: 'Duplicating will create a copy of the last saved version and discard your unsaved edits. Continue?',
    DuplicateDiscardConfirm: 'Discard & Duplicate',
    DeleteTemplateTitle: 'Delete character template?',
    DeleteTemplateMessagePrefix: 'Permanently delete "',
    DeleteTemplateMessageSuffix: '"? Campaign characters created from this template will remain untouched.',
    DeleteTemplateConfirm: 'Delete Template',
    DeleteTemplateBusy: 'Deleting...',
    SpeechExampleField: 'speechExample',
    StatusKind: 'status',
    KnowledgeKind: 'knowledge',
    LegacyRelationshipKind: 'relationship',
    ReservedNarrator: 'narrator',
    AbortErrorName: 'AbortError',
    NfcForm: 'NFC',
    PlainApostrophe: "'",
    FirstCapture: '$1',
    KindPlayer: 'player',
    KindCast: 'cast',
    VoiceSectionKey: 'voice',
  });

  static #Tag = Object.freeze({
    Div: 'div',
    Section: 'section',
    Header: 'header',
    Nav: 'nav',
    Footer: 'footer',
    Form: 'form',
    HeadingTwo: 'h2',
    HeadingThree: 'h3',
    HeadingFour: 'h4',
    Paragraph: 'p',
    Span: 'span',
    Img: 'img',
    Label: 'label',
    Input: 'input',
    Textarea: 'textarea',
    Select: 'select',
    Option: 'option',
    Button: 'button',
  });

  static #Attr = Object.freeze({
    For: 'for',
    Role: 'role',
    RadioGroup: 'radiogroup',
    Radio: 'radio',
    StatusRole: 'status',
    AriaLabel: 'aria-label',
    AriaHidden: 'aria-hidden',
    AriaRequired: 'aria-required',
    AriaInvalid: 'aria-invalid',
    AriaChecked: 'aria-checked',
    AriaCurrent: 'aria-current',
    CurrentPage: 'page',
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
    Error: 'error',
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
    Three: 3,
    AiContextRows: 2,
    WorldOptionsLimit: 50,
  });

  static #Pattern = Object.freeze({
    Slug: /^[a-z0-9][a-z0-9_-]{0,47}$/,
    SlugReplace: /[^a-z0-9_-]+/g,
    SlugTrimEdges: /^[_-]+|[_-]+$/g,
    SingleLineForbiddenGlobal: /[\p{Cc}\p{Zl}\p{Zp}<>]+/gu,
    Whitespace: /\s+/g,
    NarratorMarks: /[“”"*`#]/g,
    HonorificSuffix: /[-‐‑‒–—−－](?:san|kun|chan|sama)(?![\p{L}\p{N}])/gu,
    Apostrophes: /[’‘´ʼ]/g,
    FullStops: /\./g,
    WrappingQuotes: /^'\s*(.*?)\s*'$/,
    LeadingThe: /^the /,
  });

  static #Errors = Object.freeze({
    Options: 'CharacterEditorView options must be a plain object.',
    UnknownOptionPrefix: 'Unknown CharacterEditorView option: ',
    OpenOptions: 'CharacterEditorView.open options must be a plain object.',
    UnknownOpenOptionPrefix: 'Unknown CharacterEditorView.open option: ',
    InvalidSourceModePrefix: 'Invalid CharacterEditorView sourceMode: ',
    UpdateOptions: 'CharacterEditorView.updateLiveCharacter options must be a plain object.',
    UnknownUpdateOptionPrefix: 'Unknown CharacterEditorView.updateLiveCharacter option: ',
    Container: 'CharacterEditorView container element is required.',
    Api: 'CharacterEditorView api client is required.',
    ConfirmModal: 'CharacterEditorView confirmModal is required.',
    CallbackTypePrefix: 'CharacterEditorView callback must be a function or null: ',
    CampaignRequired: 'Play mode requires a campaign object.',
    DraftTargetRequired: 'Builder mode requires a draftTarget object.',
    LabelRequired: 'Label is required.',
    LabelTooLong: `Label must be at most ${CharacterCardSchema.Limits.MaxLabelLength} characters.`,
    LabelForbidden: 'Label must not contain <, >, or control characters.',
    NameRequired: 'Name is required.',
    NameTooLong: `Name must be ${CharacterCardSchema.Limits.MaxNameLength} characters or fewer.`,
    NameForbidden: 'Name must not contain <, >, or control characters.',
    NameReserved: 'Name "Narrator" is reserved.',
    NameDuplicate: 'Character names must be unique across player and cast.',
    SlugInvalid: 'Slug must start with a-z or 0-9 and contain only a-z, 0-9, _, or - (max 48 chars).',
    SlugReserved: 'Slug "narrator" is reserved.',
    SlugDuplicate: 'Character slug must be unique across player and cast.',
    TooManyAliases: `At most ${CharacterCardSchema.Limits.MaxAliases} aliases are allowed.`,
    AliasTooLong: `Each alias must be at most ${CharacterCardSchema.Limits.MaxAliasLength} characters.`,
    AliasForbidden: 'Aliases must not contain <, >, or control characters.',
    InitialsTooLong: `Initials must be at most ${CharacterCardSchema.Limits.MaxInitialsLength} characters.`,
    InitialsForbidden: 'Initials must not contain <, >, or control characters.',
    TooManyLorebook: `At most ${CharacterCardSchema.Limits.MaxLorebookEntries} lorebook entries are allowed.`,
    LorebookDuplicateStatus: 'Only one status lorebook entry is allowed per character.',
    LorebookAboutTooLong: `Lorebook topic must be at most ${CharacterCardSchema.Limits.MaxLorebookAboutLength} characters.`,
    LorebookAboutForbidden: 'Lorebook topic must be a single line without <, >, or control characters.',
    LorebookAboutVisible: 'Lorebook topic must contain visible characters.',
    LorebookAboutNeedsName: 'Lorebook topic must contain at least one letter or number.',
    LorebookTextRequired: 'Every lorebook entry must have text.',
    LorebookTextTooLong: `Lorebook entry text must be at most ${CharacterCardSchema.Limits.MaxLorebookTextLength} characters.`,
    LorebookTextForbidden: 'Lorebook entry text must be a single line without <, >, or control characters.',
    LorebookTextVisible: 'Lorebook entry text must contain visible characters.',
  });

  #container;
  #documentRef;
  #api;
  #confirmModal;
  #avatarEditorModal;
  #avatarUrlBuilder;
  #getCatalog;
  #getSettings;
  #successAutoDismissMs;
  #onCancel;
  #onSaved;
  #onDeleted;
  #onDuplicated;
  #onAvatarChanged;
  #onSetPresence;
  #onOpenLibrary;
  #onEntriesChanged;

  #state = null;
  #lorebook = null;
  #relationships = null;
  #dirtyPillElement = null;
  #firstWarningElement = null;
  #openGeneration = CharacterEditorView.#Numbers.Zero;
  #destroyed = false;

  #saveAbort = null;
  #aiAbort = null;
  #regenAbort = null;
  #worldTemplatesAbort = null;
  #saveLibraryAbort = null;
  #duplicateAbort = null;
  #deleteAbort = null;
  #bannerAutoDismissCancel = null;

  /**
   * @param {{container: HTMLElement, documentRef?: Document | null, api: object, confirmModal: object, avatarEditorModal?: object | null, avatarUrlBuilder?: ((characterId: string, updatedAt: string | null) => string) | null, getCatalog?: (() => object | null) | null, getSettings?: (() => object | null) | null, successAutoDismissMs?: number, onCancel?: ((sourceMode: string) => void) | null, onSaved?: ((savedEntity: object, meta: object) => void | Promise<void>) | null, onDeleted?: ((templateId: string) => void | Promise<void>) | null, onDuplicated?: ((template: object) => void | Promise<void>) | null, onAvatarChanged?: ((updatedEntity: object) => void | Promise<void>) | null, onSetPresence?: ((characterId: string, mode: string) => Promise<void>) | null, onOpenLibrary?: ((options: {tab: string, characterTemplateId: string | null}) => void) | null, onEntriesChanged?: (() => void) | null}} [options]
   * @throws {TypeError}
   */
  constructor(options = {}) {
    CharacterEditorView.#assertPlainOptions(
      options,
      CharacterEditorView.#AllowedConstructorKeys,
      CharacterEditorView.#Errors.Options,
      CharacterEditorView.#Errors.UnknownOptionPrefix,
    );
    const {
      container,
      documentRef = null,
      api,
      confirmModal,
      avatarEditorModal = null,
      avatarUrlBuilder = null,
      getCatalog = null,
      getSettings = null,
      successAutoDismissMs = AlertBanner.DefaultSuccessAutoDismissMs,
      onCancel = null,
      onSaved = null,
      onDeleted = null,
      onDuplicated = null,
      onAvatarChanged = null,
      onSetPresence = null,
      onOpenLibrary = null,
      onEntriesChanged = null,
    } = options;
    if (container === null || typeof container !== CharacterEditorView.#Type.Object) {
      throw new TypeError(CharacterEditorView.#Errors.Container);
    }
    if (api === null || typeof api !== CharacterEditorView.#Type.Object) {
      throw new TypeError(CharacterEditorView.#Errors.Api);
    }
    if (confirmModal === null || typeof confirmModal !== CharacterEditorView.#Type.Object) {
      throw new TypeError(CharacterEditorView.#Errors.ConfirmModal);
    }
    const optionalCallbacks = [
      ['avatarUrlBuilder', avatarUrlBuilder],
      ['getCatalog', getCatalog],
      ['getSettings', getSettings],
      ['onCancel', onCancel],
      ['onSaved', onSaved],
      ['onDeleted', onDeleted],
      ['onDuplicated', onDuplicated],
      ['onAvatarChanged', onAvatarChanged],
      ['onSetPresence', onSetPresence],
      ['onOpenLibrary', onOpenLibrary],
      ['onEntriesChanged', onEntriesChanged],
    ];
    for (const [callbackName, callbackValue] of optionalCallbacks) {
      if (callbackValue !== null && typeof callbackValue !== CharacterEditorView.#Type.Function) {
        throw new TypeError(`${CharacterEditorView.#Errors.CallbackTypePrefix}${callbackName}`);
      }
    }
    this.#container = container;
    this.#documentRef = documentRef ?? (typeof document !== CharacterEditorView.#Type.Undefined ? document : null);
    this.#api = api;
    this.#confirmModal = confirmModal;
    this.#avatarEditorModal = avatarEditorModal !== null && typeof avatarEditorModal === CharacterEditorView.#Type.Object
      ? avatarEditorModal
      : null;
    this.#avatarUrlBuilder = avatarUrlBuilder;
    this.#getCatalog = getCatalog;
    this.#getSettings = getSettings;
    this.#successAutoDismissMs = successAutoDismissMs;
    this.#onCancel = onCancel;
    this.#onSaved = onSaved;
    this.#onDeleted = onDeleted;
    this.#onDuplicated = onDuplicated;
    this.#onAvatarChanged = onAvatarChanged;
    this.#onSetPresence = onSetPresence;
    this.#onOpenLibrary = onOpenLibrary;
    this.#onEntriesChanged = onEntriesChanged;
  }

  /**
   * @param {unknown} options
   * @param {ReadonlySet<string>} allowedKeys
   * @param {string} invalidMessage
   * @param {string} unknownPrefix
   * @returns {void}
   * @throws {TypeError}
   */
  static #assertPlainOptions(options, allowedKeys, invalidMessage, unknownPrefix) {
    if (options === null || typeof options !== CharacterEditorView.#Type.Object || Array.isArray(options)) {
      throw new TypeError(invalidMessage);
    }
    for (const optionKey of Reflect.ownKeys(options)) {
      if (!allowedKeys.has(optionKey)) {
        throw new TypeError(`${unknownPrefix}${String(optionKey)}`);
      }
    }
  }

  /**
   * @param {string} rawPresence
   * @returns {string}
   */
  static #normalizePresence(rawPresence) {
    if (rawPresence === CharacterCardSchema.Presence.Present) {
      return CharacterCardSchema.Presence.Present;
    }
    if (rawPresence === CharacterCardSchema.Presence.Remote) {
      return CharacterCardSchema.Presence.Remote;
    }
    return CharacterCardSchema.Presence.Absent;
  }

  /**
   * @param {string} name
   * @returns {string}
   */
  static #autoSlugify(name) {
    return name
      .toLowerCase()
      .replace(CharacterEditorView.#Pattern.SlugReplace, CharacterEditorView.#Copy.Underscore)
      .replace(CharacterEditorView.#Pattern.SlugTrimEdges, CharacterEditorView.#Copy.Empty)
      .slice(CharacterEditorView.#Numbers.Zero, CharacterCardSchema.Limits.MaxSlugLength);
  }

  /**
   * @param {string} rawText
   * @returns {string}
   */
  static #sanitizeLibraryText(rawText) {
    return rawText
      .replace(CharacterEditorView.#Pattern.SingleLineForbiddenGlobal, CharacterEditorView.#Copy.Space)
      .replace(CharacterEditorView.#Pattern.Whitespace, CharacterEditorView.#Copy.Space)
      .trim();
  }

  /**
   * @param {object} values
   * @returns {string}
   */
  static #serializeValues(values) {
    return JSON.stringify({
      ...values,
      avatarToken: CharacterEditorView.#Copy.Empty,
    });
  }

  /**
   * @param {object | null} character
   * @param {Record<string, string> | null} [bookHints]
   * @returns {object}
   */
  static #buildPlayValues(character, bookHints = null) {
    const empty = CharacterCardSchema.emptyCard({ includeHidden: true });
    const rawCard = character !== null && character.card !== null && typeof character.card === CharacterEditorView.#Type.Object
      ? character.card
      : {};
    const card = {};
    for (const fieldName of CharacterCardSchema.TextFieldNames) {
      card[fieldName] = typeof rawCard[fieldName] === CharacterEditorView.#Type.String
        ? rawCard[fieldName]
        : empty[fieldName];
    }
    const rawHints = bookHints !== null && typeof bookHints === CharacterEditorView.#Type.Object
      ? bookHints
      : (character?.bookHints !== null && typeof character?.bookHints === CharacterEditorView.#Type.Object
        ? character.bookHints
        : {});
    const resolvedToken = typeof character?.avatarToken === CharacterEditorView.#Type.String &&
      CharacterCardSchema.ValidAvatarTokenSet.has(character.avatarToken)
      ? character.avatarToken
      : CharacterEditorView.#Css.AvatarSlateToken;
    return {
      label: CharacterEditorView.#Copy.Empty,
      name: typeof character?.name === CharacterEditorView.#Type.String ? character.name : CharacterEditorView.#Copy.Empty,
      slug: typeof character?.slug === CharacterEditorView.#Type.String ? character.slug : CharacterEditorView.#Copy.Empty,
      aliasesText: Array.isArray(character?.aliases)
        ? character.aliases.join(CharacterEditorView.#Copy.CommaSpace)
        : CharacterEditorView.#Copy.Empty,
      knowledgeDomainsText: Array.isArray(character?.knowledgeDomains)
        ? character.knowledgeDomains.join(CharacterEditorView.#Copy.CommaSpace)
        : CharacterEditorView.#Copy.Empty,
      tier: character?.tier === CharacterCardSchema.Tier.Recurring
        ? CharacterCardSchema.Tier.Recurring
        : CharacterCardSchema.Tier.Main,
      isPlayer: character?.isPlayer === true,
      presentAtOpening: true,
      modelOverride: typeof character?.modelOverride === CharacterEditorView.#Type.String
        ? character.modelOverride
        : CharacterEditorView.#Copy.Empty,
      avatarToken: resolvedToken,
      avatarInitials: typeof character?.avatarInitials === CharacterEditorView.#Type.String
        ? character.avatarInitials
        : CharacterEditorView.#Copy.Empty,
      card,
      speechExamples: Array.isArray(rawCard.speechExamples)
        ? rawCard.speechExamples.filter((line) => typeof line === CharacterEditorView.#Type.String)
        : [],
      hiddenFeaturesKnownBy: Array.isArray(rawCard.hiddenFeaturesKnownBy)
        ? rawCard.hiddenFeaturesKnownBy.filter((entry) => typeof entry === CharacterEditorView.#Type.String)
        : [],
      knownGlossaryIds: Array.isArray(character?.knownGlossaryIds)
        ? character.knownGlossaryIds.filter((entry) => typeof entry === CharacterEditorView.#Type.String)
        : [],
      knownHiddenFeatureCharacterIds: Array.isArray(character?.knownHiddenFeatureCharacterIds)
        ? character.knownHiddenFeatureCharacterIds.filter((entry) => typeof entry === CharacterEditorView.#Type.String)
        : [],
      bookHints: { ...rawHints },
      lorebookEntries: [],
      presetRelationships: [],
    };
  }

  /**
   * @param {ReadonlyArray<object> | null | undefined} rawEntries
   * @param {ReadonlyArray<object> | null | undefined} rawPresets
   * @returns {{lorebookEntries: Array<{kind: string, about: string, text: string}>, presetRelationships: Array<object>}}
   */
  static #hydrateDraftLoreAndRelations(rawEntries, rawPresets) {
    const convertedPresets = [];
    const lorebookEntries = [];
    if (Array.isArray(rawEntries)) {
      for (const entry of rawEntries) {
        if (entry === null || typeof entry !== CharacterEditorView.#Type.Object || Array.isArray(entry)) {
          continue;
        }
        if (entry.kind === CharacterEditorView.#Copy.LegacyRelationshipKind) {
          const aboutText = typeof entry.about === CharacterEditorView.#Type.String
            ? entry.about.trim()
            : CharacterEditorView.#Copy.Empty;
          const bondText = typeof entry.text === CharacterEditorView.#Type.String
            ? entry.text.trim()
            : CharacterEditorView.#Copy.Empty;
          if (
            aboutText.length > CharacterEditorView.#Numbers.Zero &&
            bondText.length > CharacterEditorView.#Numbers.Zero
          ) {
            convertedPresets.push({
              toLabel: aboutText,
              bond: bondText,
              temperature: CharacterEditorView.#Copy.Empty,
              visibility: RelationshipsSection.Visibility.Hidden,
              pinned: true,
              facets: [],
              milestones: [],
            });
          }
          continue;
        }
        const kind = typeof entry.kind === CharacterEditorView.#Type.String &&
          CharacterCardSchema.ValidLorebookKindSet.has(entry.kind)
          ? entry.kind
          : CharacterEditorView.#Copy.StatusKind;
        lorebookEntries.push({
          kind,
          about: kind === CharacterEditorView.#Copy.KnowledgeKind &&
            typeof entry.about === CharacterEditorView.#Type.String
            ? entry.about
            : CharacterEditorView.#Copy.Empty,
          text: typeof entry.text === CharacterEditorView.#Type.String
            ? entry.text
            : CharacterEditorView.#Copy.Empty,
        });
      }
    }
    const basePresets = BuilderDraftState.normalizePresetRelationships(rawPresets);
    return {
      lorebookEntries,
      presetRelationships: BuilderDraftState.mergePresetRelationships(basePresets, convertedPresets),
    };
  }

  /**
   * @param {object | null} template
   * @param {string} defaultRole
   * @returns {{role: string, values: object}}
   */
  static #buildLibraryValues(template, defaultRole) {
    const isExisting = template !== null && typeof template === CharacterEditorView.#Type.Object;
    const normalizedDefault = defaultRole === CharacterCardSchema.Role.Player
      ? CharacterCardSchema.Role.Player
      : CharacterCardSchema.Role.Cast;
    const role = isExisting && template.role === CharacterCardSchema.Role.Player
      ? CharacterCardSchema.Role.Player
      : (isExisting && template.role === CharacterCardSchema.Role.Cast
        ? CharacterCardSchema.Role.Cast
        : normalizedDefault);
    const isPlayer = role === CharacterCardSchema.Role.Player;
    const empty = CharacterCardSchema.emptyCard({ includeHidden: false });
    const rawCard = isExisting && template.card !== null && typeof template.card === CharacterEditorView.#Type.Object
      ? template.card
      : {};
    const card = {};
    for (const fieldName of CharacterCardSchema.TemplateTextFieldNames) {
      card[fieldName] = typeof rawCard[fieldName] === CharacterEditorView.#Type.String
        ? rawCard[fieldName]
        : empty[fieldName];
    }
    const hydrated = isPlayer
      ? { lorebookEntries: [], presetRelationships: [] }
      : CharacterEditorView.#hydrateDraftLoreAndRelations(
          isExisting ? template.lorebookEntries : [],
          isExisting ? template.presetRelationships : [],
        );
    const resolvedToken = isExisting &&
      typeof template.avatarToken === CharacterEditorView.#Type.String &&
      CharacterCardSchema.ValidAvatarTokenSet.has(template.avatarToken)
      ? template.avatarToken
      : CharacterEditorView.#Css.AvatarSlateToken;
    return {
      role,
      values: {
        label: isExisting && typeof template.label === CharacterEditorView.#Type.String
          ? template.label
          : CharacterEditorView.#Copy.Empty,
        name: isExisting && typeof template.name === CharacterEditorView.#Type.String
          ? template.name
          : CharacterEditorView.#Copy.Empty,
        slug: CharacterEditorView.#Copy.Empty,
        aliasesText: isExisting && Array.isArray(template.aliases)
          ? template.aliases.join(CharacterEditorView.#Copy.CommaSpace)
          : CharacterEditorView.#Copy.Empty,
        knowledgeDomainsText: isExisting && Array.isArray(template.knowledgeDomains)
          ? template.knowledgeDomains.join(CharacterEditorView.#Copy.CommaSpace)
          : CharacterEditorView.#Copy.Empty,
        tier: isPlayer
          ? CharacterCardSchema.Tier.Main
          : (isExisting && template.tier === CharacterCardSchema.Tier.Recurring
            ? CharacterCardSchema.Tier.Recurring
            : CharacterCardSchema.Tier.Main),
        isPlayer,
        presentAtOpening: true,
        modelOverride: CharacterEditorView.#Copy.Empty,
        avatarToken: resolvedToken,
        avatarInitials: isExisting && typeof template.avatarInitials === CharacterEditorView.#Type.String
          ? template.avatarInitials
          : CharacterEditorView.#Copy.Empty,
        card,
        speechExamples: Array.isArray(rawCard.speechExamples)
          ? rawCard.speechExamples.filter((line) => typeof line === CharacterEditorView.#Type.String)
          : [],
        hiddenFeaturesKnownBy: [],
        knownGlossaryIds: [],
        knownHiddenFeatureCharacterIds: [],
        bookHints: {},
        lorebookEntries: hydrated.lorebookEntries,
        presetRelationships: hydrated.presetRelationships,
      },
    };
  }

  /**
   * @param {unknown} rawList
   * @returns {Set<string>}
   */
  static #normalizeLowerSet(rawList) {
    if (!Array.isArray(rawList)) {
      return new Set();
    }
    return new Set(
      rawList
        .filter((entry) => typeof entry === CharacterEditorView.#Type.String)
        .map((entry) => entry.trim().toLowerCase())
        .filter((entry) => entry.length > CharacterEditorView.#Numbers.Zero),
    );
  }

  /**
   * @param {{sourceMode: string, initialSection?: string, campaign?: object, character?: object | null, castCharacters?: ReadonlyArray<object>, glossaryEntries?: ReadonlyArray<object>, presence?: string, showPresence?: boolean, bookHints?: Record<string, string> | null, modelCatalog?: object | null, modelCatalogLoading?: boolean, modelCatalogError?: string | null, onRefreshModels?: (() => Promise<void>) | null, onRelationshipsChanged?: (() => void) | null, draftTarget?: {kind: string, index: number | null, isNew: boolean}, characterDraft?: object | null, existingCast?: ReadonlyArray<object>, playerContext?: object | null, takenNames?: ReadonlyArray<string>, takenSlugs?: ReadonlyArray<string>, worldContext?: object | null, campaignTitle?: string, modelOverride?: string | null, template?: object | null, defaultRole?: string}} [options]
   * @returns {void}
   * @throws {TypeError}
   */
  open(options = {}) {
    if (options === null || typeof options !== CharacterEditorView.#Type.Object || Array.isArray(options)) {
      throw new TypeError(CharacterEditorView.#Errors.OpenOptions);
    }
    const { sourceMode } = options;
    let allowedKeys;
    if (sourceMode === CharacterEditorView.Mode.Play) {
      allowedKeys = CharacterEditorView.#AllowedPlayOpenKeys;
    } else if (sourceMode === CharacterEditorView.Mode.Builder) {
      allowedKeys = CharacterEditorView.#AllowedBuilderOpenKeys;
    } else if (sourceMode === CharacterEditorView.Mode.Library) {
      allowedKeys = CharacterEditorView.#AllowedLibraryOpenKeys;
    } else {
      throw new TypeError(`${CharacterEditorView.#Errors.InvalidSourceModePrefix}${String(sourceMode)}`);
    }
    CharacterEditorView.#assertPlainOptions(
      options,
      allowedKeys,
      CharacterEditorView.#Errors.OpenOptions,
      CharacterEditorView.#Errors.UnknownOpenOptionPrefix,
    );

    this.#openGeneration += CharacterEditorView.#Numbers.One;
    this.#abortAll();
    this.#clearBannerTimer();
    this.#lorebook = null;
    this.#relationships = null;

    if (sourceMode === CharacterEditorView.Mode.Play) {
      const {
        campaign,
        character = null,
        castCharacters = [],
        glossaryEntries = [],
        presence = CharacterCardSchema.Presence.Absent,
        showPresence = false,
        bookHints = null,
        modelCatalog = null,
        modelCatalogLoading = false,
        modelCatalogError = null,
        onRefreshModels = null,
        onRelationshipsChanged = null,
        initialSection = CharacterEditorView.Section.Basics,
      } = options;
      if (campaign === null || typeof campaign !== CharacterEditorView.#Type.Object || Array.isArray(campaign)) {
        throw new TypeError(CharacterEditorView.#Errors.CampaignRequired);
      }
      const hasCharacter = character !== null && typeof character === CharacterEditorView.#Type.Object;
      const normalizedCharacter = hasCharacter
        ? {
            ...character,
            bookHints: bookHints !== null && typeof bookHints === CharacterEditorView.#Type.Object
              ? bookHints
              : (character.bookHints ?? {}),
          }
        : null;
      const values = CharacterEditorView.#buildPlayValues(normalizedCharacter, bookHints);
      this.#state = {
        sourceMode,
        campaign,
        campaignId: campaign.id,
        campaignTitle: typeof campaign.title === CharacterEditorView.#Type.String
          ? campaign.title.trim()
          : CharacterEditorView.#Copy.Empty,
        character: normalizedCharacter,
        templateId: null,
        libraryRole: values.isPlayer ? CharacterCardSchema.Role.Player : CharacterCardSchema.Role.Cast,
        draftTarget: null,
        sourceTemplateId: null,
        castCharacters: Array.isArray(castCharacters) ? [...castCharacters] : [],
        glossaryEntries: Array.isArray(glossaryEntries) ? [...glossaryEntries] : [],
        existingCast: [],
        playerContext: null,
        takenNames: new Set(),
        takenSlugs: new Set(),
        worldContext: null,
        builderModelOverride: CharacterEditorView.#Copy.Empty,
        presence: CharacterEditorView.#normalizePresence(presence),
        showPresence: Boolean(showPresence),
        presenceBusy: false,
        presenceError: CharacterEditorView.#Copy.Empty,
        modelCatalog,
        modelCatalogLoading: Boolean(modelCatalogLoading),
        modelCatalogError: typeof modelCatalogError === CharacterEditorView.#Type.String
          ? modelCatalogError
          : CharacterEditorView.#Copy.Empty,
        dismissedCatalogWarning: CharacterEditorView.#Copy.Empty,
        refreshFocusPending: false,
        modelFilter: CharacterEditorView.#Copy.Empty,
        onRefreshModels: typeof onRefreshModels === CharacterEditorView.#Type.Function ? onRefreshModels : null,
        onRelationshipsChanged: typeof onRelationshipsChanged === CharacterEditorView.#Type.Function
          ? onRelationshipsChanged
          : null,
        avatarMeta: {
          hasAvatar: normalizedCharacter?.hasAvatar === true,
          avatarUpdatedAt: typeof normalizedCharacter?.avatarUpdatedAt === CharacterEditorView.#Type.String
            ? normalizedCharacter.avatarUpdatedAt
            : null,
          avatarPrompt: typeof normalizedCharacter?.avatarPrompt === CharacterEditorView.#Type.String
            ? normalizedCharacter.avatarPrompt
            : CharacterEditorView.#Copy.Empty,
        },
        baselineAvatarToken: values.avatarToken,
        slugManuallyEdited: hasCharacter,
        values,
        initialSnapshot: CharacterEditorView.#serializeValues(values),
        activeSection: CharacterEditorView.Section.Basics,
        invalidFields: new Set(),
        busy: false,
        duplicating: false,
        banner: null,
        warnings: [],
        saveLibraryOpen: false,
        saveLibraryLabel: CharacterEditorView.#Copy.Empty,
        saveLibraryBusy: false,
        saveLibraryError: CharacterEditorView.#Copy.Empty,
        saveLibraryInvalid: false,
        savedLibraryNotice: null,
        aiOpen: false,
        aiWorldTemplateId: CharacterEditorView.#Copy.Empty,
        aiSettingContext: CharacterEditorView.#Copy.Empty,
        aiConcept: CharacterEditorView.#Copy.Empty,
        aiGenerating: false,
        aiError: CharacterEditorView.#Copy.Empty,
        worldTemplateOptions: [],
        regenBusyField: null,
        liveRelationshipsTotal: null,
      };
      this.#lorebook = this.#createLorebook(normalizedCharacter);
      this.#relationships = this.#createRelationships(normalizedCharacter);
      this.#selectInitialSection(initialSection);
      this.#render({ initialFocus: true });
      return;
    }

    if (sourceMode === CharacterEditorView.Mode.Builder) {
      const {
        draftTarget,
        characterDraft = null,
        existingCast = [],
        playerContext = null,
        takenNames = [],
        takenSlugs = [],
        worldContext = null,
        campaignTitle = CharacterEditorView.#Copy.Empty,
        modelOverride = null,
        initialSection = CharacterEditorView.Section.Basics,
      } = options;
      if (draftTarget === null || typeof draftTarget !== CharacterEditorView.#Type.Object || Array.isArray(draftTarget)) {
        throw new TypeError(CharacterEditorView.#Errors.DraftTargetRequired);
      }
      const isPlayer = draftTarget.kind === CharacterEditorView.#Copy.KindPlayer;
      const emptyCard = CharacterCardSchema.emptyCard({ includeHidden: false });
      const draftSource = characterDraft !== null && typeof characterDraft === CharacterEditorView.#Type.Object
        ? characterDraft
        : {};
      const rawDraftCard = draftSource.card !== null && typeof draftSource.card === CharacterEditorView.#Type.Object
        ? draftSource.card
        : {};
      const draftCard = {};
      for (const fieldName of CharacterCardSchema.TemplateTextFieldNames) {
        draftCard[fieldName] = typeof rawDraftCard[fieldName] === CharacterEditorView.#Type.String
          ? rawDraftCard[fieldName]
          : emptyCard[fieldName];
      }
      const hydrated = isPlayer
        ? { lorebookEntries: [], presetRelationships: [] }
        : CharacterEditorView.#hydrateDraftLoreAndRelations(
            draftSource.lorebookEntries,
            draftSource.presetRelationships,
          );
      const resolvedToken = typeof draftSource.avatarToken === CharacterEditorView.#Type.String &&
        CharacterCardSchema.ValidAvatarTokenSet.has(draftSource.avatarToken)
        ? draftSource.avatarToken
        : CharacterEditorView.#Css.AvatarSlateToken;
      const rawAliases = typeof draftSource.aliasesText === CharacterEditorView.#Type.String
        ? draftSource.aliasesText
        : (Array.isArray(draftSource.aliases)
          ? draftSource.aliases.join(CharacterEditorView.#Copy.CommaSpace)
          : CharacterEditorView.#Copy.Empty);
      const rawDomains = typeof draftSource.knowledgeDomainsText === CharacterEditorView.#Type.String
        ? draftSource.knowledgeDomainsText
        : (Array.isArray(draftSource.knowledgeDomains)
          ? draftSource.knowledgeDomains.join(CharacterEditorView.#Copy.CommaSpace)
          : CharacterEditorView.#Copy.Empty);
      const values = {
        label: CharacterEditorView.#Copy.Empty,
        name: typeof draftSource.name === CharacterEditorView.#Type.String ? draftSource.name : CharacterEditorView.#Copy.Empty,
        slug: typeof draftSource.slug === CharacterEditorView.#Type.String ? draftSource.slug : CharacterEditorView.#Copy.Empty,
        aliasesText: rawAliases,
        knowledgeDomainsText: rawDomains,
        tier: isPlayer
          ? CharacterCardSchema.Tier.Main
          : (draftSource.tier === CharacterCardSchema.Tier.Recurring
            ? CharacterCardSchema.Tier.Recurring
            : CharacterCardSchema.Tier.Main),
        isPlayer,
        presentAtOpening: draftSource.present !== false && draftSource.presentAtOpening !== false,
        modelOverride: CharacterEditorView.#Copy.Empty,
        avatarToken: resolvedToken,
        avatarInitials: typeof draftSource.avatarInitials === CharacterEditorView.#Type.String
          ? draftSource.avatarInitials
          : CharacterEditorView.#Copy.Empty,
        card: draftCard,
        speechExamples: Array.isArray(draftSource.speechExamples)
          ? draftSource.speechExamples.filter((line) => typeof line === CharacterEditorView.#Type.String)
          : (Array.isArray(rawDraftCard.speechExamples)
            ? rawDraftCard.speechExamples.filter((line) => typeof line === CharacterEditorView.#Type.String)
            : []),
        hiddenFeaturesKnownBy: [],
        knownGlossaryIds: [],
        knownHiddenFeatureCharacterIds: [],
        bookHints: {},
        lorebookEntries: hydrated.lorebookEntries,
        presetRelationships: hydrated.presetRelationships,
      };
      const hasExistingSlug = values.slug.trim().length > CharacterEditorView.#Numbers.Zero;
      this.#state = {
        sourceMode,
        campaign: null,
        campaignId: null,
        campaignTitle: typeof campaignTitle === CharacterEditorView.#Type.String
          ? campaignTitle.trim()
          : CharacterEditorView.#Copy.Empty,
        character: null,
        templateId: null,
        libraryRole: isPlayer ? CharacterCardSchema.Role.Player : CharacterCardSchema.Role.Cast,
        draftTarget: {
          kind: isPlayer ? CharacterEditorView.#Copy.KindPlayer : CharacterEditorView.#Copy.KindCast,
          index: Number.isInteger(draftTarget.index) ? draftTarget.index : null,
          isNew: draftTarget.isNew === true,
        },
        sourceTemplateId: typeof characterDraft?.sourceTemplateId === CharacterEditorView.#Type.String
          ? characterDraft.sourceTemplateId
          : null,
        castCharacters: [],
        glossaryEntries: [],
        existingCast: Array.isArray(existingCast) ? [...existingCast] : [],
        playerContext: playerContext !== null && typeof playerContext === CharacterEditorView.#Type.Object && !Array.isArray(playerContext)
          ? playerContext
          : null,
        takenNames: CharacterEditorView.#normalizeLowerSet(takenNames),
        takenSlugs: CharacterEditorView.#normalizeLowerSet(takenSlugs),
        worldContext: worldContext !== null && typeof worldContext === CharacterEditorView.#Type.Object
          ? worldContext
          : null,
        builderModelOverride: typeof modelOverride === CharacterEditorView.#Type.String
          ? modelOverride.trim()
          : CharacterEditorView.#Copy.Empty,
        presence: CharacterCardSchema.Presence.Absent,
        showPresence: false,
        presenceBusy: false,
        presenceError: CharacterEditorView.#Copy.Empty,
        modelCatalog: null,
        modelCatalogLoading: false,
        modelCatalogError: CharacterEditorView.#Copy.Empty,
        dismissedCatalogWarning: CharacterEditorView.#Copy.Empty,
        refreshFocusPending: false,
        modelFilter: CharacterEditorView.#Copy.Empty,
        onRefreshModels: null,
        onRelationshipsChanged: null,
        avatarMeta: {
          hasAvatar: characterDraft?.hasAvatar === true,
          avatarUpdatedAt: typeof characterDraft?.avatarUpdatedAt === CharacterEditorView.#Type.String
            ? characterDraft.avatarUpdatedAt
            : null,
          avatarPrompt: CharacterEditorView.#Copy.Empty,
        },
        baselineAvatarToken: values.avatarToken,
        slugManuallyEdited: !draftTarget.isNew && hasExistingSlug,
        values,
        initialSnapshot: CharacterEditorView.#serializeValues(values),
        activeSection: CharacterEditorView.Section.Basics,
        invalidFields: new Set(),
        busy: false,
        duplicating: false,
        banner: null,
        warnings: [],
        saveLibraryOpen: false,
        saveLibraryLabel: CharacterEditorView.#Copy.Empty,
        saveLibraryBusy: false,
        saveLibraryError: CharacterEditorView.#Copy.Empty,
        saveLibraryInvalid: false,
        savedLibraryNotice: null,
        aiOpen: false,
        aiWorldTemplateId: CharacterEditorView.#Copy.Empty,
        aiSettingContext: CharacterEditorView.#Copy.Empty,
        aiConcept: CharacterEditorView.#Copy.Empty,
        aiGenerating: false,
        aiError: CharacterEditorView.#Copy.Empty,
        worldTemplateOptions: [],
        regenBusyField: null,
        liveRelationshipsTotal: null,
      };
      if (!isPlayer) {
        this.#relationships = this.#createDraftRelationships();
      }
      this.#selectInitialSection(initialSection);
      this.#render({ initialFocus: true });
      return;
    }

    const {
      template = null,
      defaultRole = CharacterCardSchema.Role.Cast,
      initialSection = CharacterEditorView.Section.Basics,
    } = options;
    const isExistingTemplate = template !== null && typeof template === CharacterEditorView.#Type.Object;
    const builtLibrary = CharacterEditorView.#buildLibraryValues(template, defaultRole);
    const isPlayerTemplate = builtLibrary.role === CharacterCardSchema.Role.Player;
    this.#state = {
      sourceMode,
      campaign: null,
      campaignId: null,
      campaignTitle: CharacterEditorView.#Copy.Empty,
      character: null,
      templateId: isExistingTemplate && typeof template.id === CharacterEditorView.#Type.String ? template.id : null,
      libraryRole: builtLibrary.role,
      draftTarget: null,
      sourceTemplateId: null,
      castCharacters: [],
      glossaryEntries: [],
      existingCast: [],
      playerContext: null,
      takenNames: new Set(),
      takenSlugs: new Set(),
      worldContext: null,
      builderModelOverride: CharacterEditorView.#Copy.Empty,
      presence: CharacterCardSchema.Presence.Absent,
      showPresence: false,
      presenceBusy: false,
      presenceError: CharacterEditorView.#Copy.Empty,
      modelCatalog: null,
      modelCatalogLoading: false,
      modelCatalogError: CharacterEditorView.#Copy.Empty,
      dismissedCatalogWarning: CharacterEditorView.#Copy.Empty,
      modelFilter: CharacterEditorView.#Copy.Empty,
      onRefreshModels: null,
      onRelationshipsChanged: null,
      avatarMeta: {
        hasAvatar: isExistingTemplate && template.hasAvatar === true,
        avatarUpdatedAt: isExistingTemplate && typeof template.avatarUpdatedAt === CharacterEditorView.#Type.String
          ? template.avatarUpdatedAt
          : null,
        avatarPrompt: isExistingTemplate && typeof template.avatarPrompt === CharacterEditorView.#Type.String
          ? template.avatarPrompt
          : CharacterEditorView.#Copy.Empty,
      },
      baselineAvatarToken: builtLibrary.values.avatarToken,
      slugManuallyEdited: false,
      values: builtLibrary.values,
      initialSnapshot: CharacterEditorView.#serializeValues(builtLibrary.values),
      activeSection: CharacterEditorView.Section.Basics,
      invalidFields: new Set(),
      busy: false,
      duplicating: false,
      banner: null,
      warnings: [],
      saveLibraryOpen: false,
      saveLibraryLabel: CharacterEditorView.#Copy.Empty,
      saveLibraryBusy: false,
      saveLibraryError: CharacterEditorView.#Copy.Empty,
      saveLibraryInvalid: false,
      savedLibraryNotice: null,
      aiOpen: false,
      aiWorldTemplateId: CharacterEditorView.#Copy.Empty,
      aiSettingContext: CharacterEditorView.#Copy.Empty,
      aiConcept: CharacterEditorView.#Copy.Empty,
      aiGenerating: false,
      aiError: CharacterEditorView.#Copy.Empty,
      worldTemplateOptions: [],
      regenBusyField: null,
      liveRelationshipsTotal: null,
    };
    if (!isPlayerTemplate) {
      this.#relationships = this.#createDraftRelationships();
    }
    this.#selectInitialSection(initialSection);
    void this.#loadWorldTemplateOptions();
    this.#render({ initialFocus: true });
  }

  /**
   * @returns {void}
   */
  close() {
    this.#openGeneration += CharacterEditorView.#Numbers.One;
    this.#abortAll();
    this.#clearBannerTimer();
    this.#state = null;
    this.#lorebook = null;
    this.#relationships = null;
    this.#dirtyPillElement = null;
    this.#firstWarningElement = null;
    this.#container.replaceChildren();
  }

  /**
   * @returns {boolean}
   */
  isOpen() {
    return this.#state !== null;
  }

  /**
   * @returns {string | null}
   */
  getSourceMode() {
    return this.#state?.sourceMode ?? null;
  }

  /**
   * @returns {string | null}
   */
  getOpenCharacterId() {
    return this.#state?.character?.id ?? null;
  }

  /**
   * @returns {string | null}
   */
  getOpenTemplateId() {
    return this.#state?.templateId ?? null;
  }

  /**
   * @returns {string}
   */
  getDisplayName() {
    const state = this.#state;
    if (state === null) {
      return CharacterEditorView.#Copy.Empty;
    }
    if (state.sourceMode === CharacterEditorView.Mode.Library) {
      return state.values.label.trim() || state.values.name.trim();
    }
    return state.values.name.trim();
  }

  /**
   * @returns {boolean}
   */
  hasUnsavedChanges() {
    const state = this.#state;
    if (state === null) {
      return false;
    }
    if (
      state.values.avatarToken !== state.baselineAvatarToken ||
      CharacterEditorView.#serializeValues(state.values) !== state.initialSnapshot
    ) {
      return true;
    }
    if (!state.values.isPlayer) {
      return this.#hasDirtySubforms();
    }
    return false;
  }

  /**
   * @param {() => void | Promise<void>} onProceed
   * @returns {void}
   */
  requestDiscardIfDirty(onProceed) {
    if (typeof onProceed !== CharacterEditorView.#Type.Function) {
      return;
    }
    const state = this.#state;
    if (state !== null && (state.busy || state.duplicating || this.#confirmModal.isOpen())) {
      return;
    }
    if (state === null || !this.hasUnsavedChanges()) {
      void onProceed();
      return;
    }
    const capturedGen = this.#openGeneration;
    this.#confirmModal.open({
      title: CharacterEditorView.#Copy.DiscardTitle,
      message: CharacterEditorView.#Copy.DiscardMessage,
      confirmLabel: CharacterEditorView.#Copy.DiscardConfirm,
      busyLabel: CharacterEditorView.#Copy.DiscardBusy,
      onConfirm: async () => {
        if (this.#openGeneration !== capturedGen) {
          return;
        }
        await onProceed();
      },
    });
  }

  /**
   * @param {object} character
   * @param {{presence?: string, castCharacters?: ReadonlyArray<object>, glossaryEntries?: ReadonlyArray<object>}} [options]
   * @returns {void}
   * @throws {TypeError}
   */
  updateLiveCharacter(character, options = {}) {
    CharacterEditorView.#assertPlainOptions(
      options,
      CharacterEditorView.#AllowedLiveUpdateKeys,
      CharacterEditorView.#Errors.UpdateOptions,
      CharacterEditorView.#Errors.UnknownUpdateOptionPrefix,
    );
    const state = this.#state;
    if (
      state === null ||
      state.sourceMode !== CharacterEditorView.Mode.Play ||
      character === null ||
      typeof character !== CharacterEditorView.#Type.Object
    ) {
      return;
    }
    const isSameCharacter = state.character !== null && character.id === state.character.id;
    let didUpdate = false;
    if (Array.isArray(options.castCharacters)) {
      state.castCharacters = [...options.castCharacters];
      didUpdate = true;
    }
    if (Array.isArray(options.glossaryEntries)) {
      state.glossaryEntries = [...options.glossaryEntries];
      didUpdate = true;
    }
    if (isSameCharacter) {
      const wasDirty = this.hasUnsavedChanges();
      state.character = {
        ...state.character,
        ...character,
        card: {
          ...(state.character.card !== null && typeof state.character.card === CharacterEditorView.#Type.Object
            ? state.character.card
            : {}),
          ...(character.card !== null && typeof character.card === CharacterEditorView.#Type.Object
            ? character.card
            : {}),
        },
      };
      if (typeof options.presence === CharacterEditorView.#Type.String) {
        state.presence = CharacterEditorView.#normalizePresence(options.presence);
      }
      state.avatarMeta.hasAvatar = state.character.hasAvatar === true;
      state.avatarMeta.avatarUpdatedAt = typeof state.character.avatarUpdatedAt === CharacterEditorView.#Type.String
        ? state.character.avatarUpdatedAt
        : null;
      if (typeof state.character.avatarPrompt === CharacterEditorView.#Type.String) {
        state.avatarMeta.avatarPrompt = state.character.avatarPrompt;
      }
      if (!wasDirty) {
        state.values = CharacterEditorView.#buildPlayValues(state.character, state.character.bookHints ?? null);
        state.baselineAvatarToken = state.values.avatarToken;
        state.initialSnapshot = CharacterEditorView.#serializeValues(state.values);
      }
      didUpdate = true;
    }
    if (didUpdate) {
      this.#renderKeepingFocus();
    }
  }

  /**
   * @param {ReadonlyArray<object>} glossaryEntries
   * @returns {void}
   */
  setGlossaryEntries(glossaryEntries) {
    const state = this.#state;
    if (state === null || state.sourceMode !== CharacterEditorView.Mode.Play || !Array.isArray(glossaryEntries)) {
      return;
    }
    state.glossaryEntries = [...glossaryEntries];
    if (state.activeSection === CharacterEditorView.Section.Role) {
      this.#renderKeepingFocus();
    }
  }

  /**
   * @param {object | null} modelCatalog
   * @returns {void}
   */
  setModelCatalog(modelCatalog) {
    const state = this.#state;
    if (state === null || state.sourceMode !== CharacterEditorView.Mode.Play) {
      return;
    }
    const returnFocusId = state.refreshFocusPending
      ? CharacterEditorView.#Ids.RefreshModels
      : CharacterEditorView.#Copy.Empty;
    state.refreshFocusPending = false;
    state.modelCatalog = modelCatalog;
    state.modelCatalogLoading = false;
    state.modelCatalogError = CharacterEditorView.#Copy.Empty;
    if (state.activeSection === CharacterEditorView.Section.Basics) {
      this.#renderKeepingFocus(returnFocusId);
    }
  }

  /**
   * @param {boolean} isLoading
   * @returns {void}
   */
  setModelCatalogLoading(isLoading) {
    const state = this.#state;
    if (state === null || state.sourceMode !== CharacterEditorView.Mode.Play) {
      return;
    }
    state.modelCatalogLoading = Boolean(isLoading);
    if (state.modelCatalogLoading) {
      state.modelCatalogError = CharacterEditorView.#Copy.Empty;
    }
    if (state.activeSection === CharacterEditorView.Section.Basics) {
      this.#renderKeepingFocus();
    }
  }

  /**
   * @param {string} message
   * @returns {void}
   */
  setModelCatalogError(message) {
    const state = this.#state;
    if (state === null || state.sourceMode !== CharacterEditorView.Mode.Play) {
      return;
    }
    const returnFocusId = state.refreshFocusPending
      ? CharacterEditorView.#Ids.RefreshModels
      : CharacterEditorView.#Copy.Empty;
    state.refreshFocusPending = false;
    state.modelCatalogLoading = false;
    state.modelCatalogError = typeof message === CharacterEditorView.#Type.String
      ? message
      : CharacterEditorView.#Copy.Empty;
    if (state.activeSection === CharacterEditorView.Section.Basics) {
      this.#renderKeepingFocus(returnFocusId);
    }
  }

  /**
   * @param {object} updatedEntity
   * @returns {void}
   */
  syncAvatarUpdate(updatedEntity) {
    const state = this.#state;
    if (
      state === null ||
      updatedEntity === null ||
      typeof updatedEntity !== CharacterEditorView.#Type.Object
    ) {
      return;
    }
    if (state.sourceMode === CharacterEditorView.Mode.Play) {
      if (state.character === null || updatedEntity.id !== state.character.id) {
        return;
      }
    } else if (state.sourceMode === CharacterEditorView.Mode.Library) {
      if (state.templateId === null || updatedEntity.id !== state.templateId) {
        return;
      }
    } else {
      return;
    }
    const nextHasAvatar = updatedEntity.hasAvatar === true;
    const nextUpdatedAt = typeof updatedEntity.avatarUpdatedAt === CharacterEditorView.#Type.String
      ? updatedEntity.avatarUpdatedAt
      : null;
    const nextPrompt = typeof updatedEntity.avatarPrompt === CharacterEditorView.#Type.String
      ? updatedEntity.avatarPrompt
      : (updatedEntity.avatarPrompt === null
        ? CharacterEditorView.#Copy.Empty
        : state.avatarMeta.avatarPrompt);
    state.avatarMeta = {
      hasAvatar: nextHasAvatar,
      avatarUpdatedAt: nextUpdatedAt,
      avatarPrompt: nextPrompt,
    };
    if (
      typeof updatedEntity.avatarToken === CharacterEditorView.#Type.String &&
      CharacterCardSchema.ValidAvatarTokenSet.has(updatedEntity.avatarToken)
    ) {
      if (state.values.avatarToken === state.baselineAvatarToken) {
        state.values.avatarToken = updatedEntity.avatarToken;
      }
      state.baselineAvatarToken = updatedEntity.avatarToken;
    }
    if (state.sourceMode === CharacterEditorView.Mode.Play && state.character !== null) {
      state.character = {
        ...state.character,
        hasAvatar: nextHasAvatar,
        avatarUpdatedAt: nextUpdatedAt,
        avatarPrompt: nextPrompt,
      };
    }
    if (state.activeSection === CharacterEditorView.Section.Basics) {
      this.#renderKeepingFocus(CharacterEditorView.#Ids.ChangeAvatarBtn, { takeFocus: true });
    }
  }

  /**
   * @returns {void}
   */
  destroy() {
    this.#destroyed = true;
    this.close();
  }

  /**
   * @returns {boolean}
   */
  #hasDirtySubforms() {
    return (
      (this.#lorebook !== null && this.#lorebook.hasUnsavedChanges()) ||
      (this.#relationships !== null && this.#relationships.hasUnsavedChanges())
    );
  }

  /**
   * @param {AbortController | null} controller
   * @returns {void}
   */
  #abortController(controller) {
    if (controller !== null) {
      controller.abort();
    }
  }

  /**
   * @returns {void}
   */
  #abortAll() {
    this.#abortController(this.#saveAbort);
    this.#saveAbort = null;
    this.#abortController(this.#aiAbort);
    this.#aiAbort = null;
    this.#abortController(this.#regenAbort);
    this.#regenAbort = null;
    this.#abortController(this.#worldTemplatesAbort);
    this.#worldTemplatesAbort = null;
    this.#abortController(this.#saveLibraryAbort);
    this.#saveLibraryAbort = null;
    this.#abortController(this.#duplicateAbort);
    this.#duplicateAbort = null;
    this.#abortController(this.#deleteAbort);
    this.#deleteAbort = null;
  }

  /**
   * @returns {void}
   */
  #clearBannerTimer() {
    if (this.#bannerAutoDismissCancel !== null) {
      this.#bannerAutoDismissCancel();
      this.#bannerAutoDismissCancel = null;
    }
  }

  /**
   * @param {string} message
   * @param {string} [level]
   * @returns {void}
   */
  #setBanner(message, level = CharacterEditorView.#BannerLevel.Info) {
    this.#clearBannerTimer();
    if (this.#state === null) {
      return;
    }
    this.#state.banner = { message, level };
    if (level === CharacterEditorView.#BannerLevel.Success) {
      const openGen = this.#openGeneration;
      this.#bannerAutoDismissCancel = AlertBanner.scheduleAutoDismiss(() => {
        this.#bannerAutoDismissCancel = null;
        if (!this.#destroyed && this.#state !== null && openGen === this.#openGeneration) {
          this.#state.banner = null;
          this.#renderKeepingFocus();
        }
      }, this.#successAutoDismissMs);
    }
  }

  /**
   * @returns {void}
   */
  #clearBanner() {
    this.#clearBannerTimer();
    if (this.#state !== null) {
      this.#state.banner = null;
    }
  }

  /**
   * @returns {void}
   */
  #syncDirtyIndicator() {
    if (this.#dirtyPillElement === null) {
      return;
    }
    this.#dirtyPillElement.className = this.hasUnsavedChanges()
      ? CharacterEditorView.#Css.DirtyPill
      : CharacterEditorView.#Css.DirtyPillHidden;
  }

  /**
   * @param {object} state
   * @returns {boolean}
   */
  #isBusy(state) {
    return (
      state.busy ||
      state.duplicating ||
      state.presenceBusy ||
      state.saveLibraryBusy ||
      state.aiGenerating ||
      state.regenBusyField !== null
    );
  }

  /**
   * @param {object} state
   * @returns {Array<string>}
   */
  #visibleSections(state) {
    const isPlayer = state.values.isPlayer === true;
    const isBuilderPlayer = state.sourceMode === CharacterEditorView.Mode.Builder && isPlayer;
    return CharacterEditorView.#SectionOrder.filter((sectionKey) => {
      if (isPlayer && (
        sectionKey === CharacterEditorView.Section.Lorebook ||
        sectionKey === CharacterEditorView.Section.Relationships
      )) {
        return false;
      }
      if (isBuilderPlayer && sectionKey === CharacterEditorView.Section.Intimacy) {
        return false;
      }
      return true;
    });
  }

  /**
   * @param {string} requestedSection
   * @returns {void}
   */
  #selectInitialSection(requestedSection) {
    const state = this.#state;
    if (state === null) {
      return;
    }
    const visible = this.#visibleSections(state);
    state.activeSection = visible.includes(requestedSection)
      ? requestedSection
      : CharacterEditorView.Section.Basics;
    this.#triggerPlaySubformLoadIfNeeded(state.activeSection);
  }

  /**
   * @param {string} sectionKey
   * @returns {void}
   */
  #triggerPlaySubformLoadIfNeeded(sectionKey) {
    const state = this.#state;
    if (state === null || state.sourceMode !== CharacterEditorView.Mode.Play || state.values.isPlayer) {
      return;
    }
    if (sectionKey === CharacterEditorView.Section.Lorebook && this.#lorebook !== null) {
      void this.#lorebook.load();
    } else if (sectionKey === CharacterEditorView.Section.Relationships && this.#relationships !== null) {
      void this.#relationships.load();
    }
  }

  /**
   * @param {object | null} character
   * @returns {LorebookSection}
   */
  #createLorebook(character) {
    const state = this.#state;
    const section = new LorebookSection({
      documentRef: this.#documentRef,
      api: this.#api,
      campaignId: state.campaignId,
      character,
      sectionId: CharacterEditorView.#Ids.LorebookSection,
      collapsible: false,
      isOpen: true,
      requestRender: (returnFocusId, options) => {
        if (this.#lorebook === section && this.#state === state) {
          this.#renderKeepingFocus(returnFocusId, options);
        }
      },
      onChanged: () => {
        if (this.#onEntriesChanged !== null) {
          this.#onEntriesChanged();
        }
        if (this.#state === state) {
          this.#syncDirtyIndicator();
        }
      },
      isCurrent: () => this.#lorebook === section && this.#state === state,
    });
    return section;
  }

  /**
   * @param {object | null} character
   * @returns {RelationshipsSection | null}
   */
  #createRelationships(character) {
    const state = this.#state;
    if (
      character !== null &&
      (
        typeof state.campaignId !== CharacterEditorView.#Type.String ||
        state.campaignId.length === CharacterEditorView.#Numbers.Zero ||
        typeof this.#api.listRelationships !== CharacterEditorView.#Type.Function
      )
    ) {
      return null;
    }
    const campaignId = state.campaignId;
    const section = new RelationshipsSection({
      documentRef: this.#documentRef,
      mode: RelationshipsSection.AdapterMode.Live,
      sectionId: CharacterEditorView.#Ids.RelationshipsSection,
      idPrefix: CharacterEditorView.#Ids.RelationshipsPrefix,
      collapsible: false,
      isOpen: true,
      characterId: character === null ? null : character.id,
      characterName: character?.name ?? CharacterEditorView.#Copy.Empty,
      onLoadRelationships: character === null
        ? null
        : async (params) => {
            const page = await this.#api.listRelationships(campaignId, params);
            if (this.#state === state) {
              if (Number.isInteger(page?.relationshipsTotal)) {
                state.liveRelationshipsTotal = page.relationshipsTotal;
              } else if (Array.isArray(page?.relationships)) {
                state.liveRelationshipsTotal = page.relationships.length;
              }
            }
            return page;
          },
      onSaveRelationship: typeof this.#api.upsertRelationship === CharacterEditorView.#Type.Function
        ? async (payload) => await this.#api.upsertRelationship(campaignId, payload)
        : null,
      onUpdateRelationship: typeof this.#api.updateRelationship === CharacterEditorView.#Type.Function
        ? async (relId, patch) => await this.#api.updateRelationship(campaignId, relId, patch)
        : null,
      onDeleteRelationship: typeof this.#api.deleteRelationship === CharacterEditorView.#Type.Function
        ? async (relId) => await this.#api.deleteRelationship(campaignId, relId)
        : null,
      onCreateFacet: typeof this.#api.createRelationshipFacet === CharacterEditorView.#Type.Function
        ? async (relId, payload) => await this.#api.createRelationshipFacet(campaignId, relId, payload)
        : null,
      onUpdateFacet: typeof this.#api.updateRelationshipFacet === CharacterEditorView.#Type.Function
        ? async (relId, facetId, patch) => await this.#api.updateRelationshipFacet(campaignId, relId, facetId, patch)
        : null,
      onDeleteFacet: typeof this.#api.deleteRelationshipFacet === CharacterEditorView.#Type.Function
        ? async (relId, facetId) => await this.#api.deleteRelationshipFacet(campaignId, relId, facetId)
        : null,
      onCreateMilestone: typeof this.#api.createRelationshipMilestone === CharacterEditorView.#Type.Function
        ? async (relId, payload) => await this.#api.createRelationshipMilestone(campaignId, relId, payload)
        : null,
      onUpdateMilestone: typeof this.#api.updateRelationshipMilestone === CharacterEditorView.#Type.Function
        ? async (relId, milestoneId, patch) => await this.#api.updateRelationshipMilestone(campaignId, relId, milestoneId, patch)
        : null,
      onDeleteMilestone: typeof this.#api.deleteRelationshipMilestone === CharacterEditorView.#Type.Function
        ? async (relId, milestoneId) => await this.#api.deleteRelationshipMilestone(campaignId, relId, milestoneId)
        : null,
      onConfirmDelete: ({ title, message, confirmLabel, onConfirm }) => {
        this.#confirmModal.open({
          title,
          message,
          confirmLabel,
          busyLabel: CharacterEditorView.#Copy.DeleteTemplateBusy,
          onConfirm,
        });
      },
      requestRender: (returnFocusId) => {
        if (this.#relationships === section && this.#state === state) {
          this.#renderKeepingFocus(returnFocusId);
        }
      },
      onChanged: () => {
        if (state.onRelationshipsChanged !== null) {
          state.onRelationshipsChanged();
        }
        if (this.#state === state) {
          this.#syncDirtyIndicator();
        }
      },
      isCurrent: () => this.#relationships === section && this.#state === state,
    });
    return section;
  }

  /**
   * @returns {RelationshipsSection}
   */
  #createDraftRelationships() {
    const state = this.#state;
    const section = new RelationshipsSection({
      documentRef: this.#documentRef,
      mode: RelationshipsSection.AdapterMode.Draft,
      sectionId: CharacterEditorView.#Ids.RelationshipsSection,
      idPrefix: CharacterEditorView.#Ids.RelationshipsPrefix,
      collapsible: false,
      isOpen: true,
      disabled: this.#isBusy(state),
      characterName: state.values.name.trim(),
      presetRelationships: state.values.presetRelationships,
      onChange: (nextList) => {
        if (this.#state !== state) {
          return;
        }
        state.values.presetRelationships = nextList;
        this.#syncDirtyIndicator();
        this.#renderKeepingFocus();
      },
      onConfirmDelete: ({ title, message, confirmLabel, onConfirm }) => {
        this.#confirmModal.open({
          title,
          message,
          confirmLabel,
          busyLabel: CharacterEditorView.#Copy.DeleteTemplateBusy,
          onConfirm,
        });
      },
      requestRender: (returnFocusId) => {
        if (this.#relationships === section && this.#state === state) {
          this.#renderKeepingFocus(returnFocusId);
        }
      },
      isCurrent: () => this.#relationships === section && this.#state === state,
    });
    return section;
  }

  /**
   * @returns {Promise<void>}
   */
  async #loadWorldTemplateOptions() {
    const state = this.#state;
    if (
      state === null ||
      state.sourceMode !== CharacterEditorView.Mode.Library ||
      typeof this.#api.listWorldTemplates !== CharacterEditorView.#Type.Function
    ) {
      return;
    }
    this.#abortController(this.#worldTemplatesAbort);
    const controller = new AbortController();
    this.#worldTemplatesAbort = controller;
    const openGen = this.#openGeneration;
    try {
      const page = await this.#api.listWorldTemplates({
        limit: CharacterEditorView.#Numbers.WorldOptionsLimit,
        signal: controller.signal,
      });
      if (
        this.#destroyed ||
        this.#state !== state ||
        openGen !== this.#openGeneration ||
        this.#worldTemplatesAbort !== controller
      ) {
        return;
      }
      const rawItems = Array.isArray(page?.items) ? page.items : [];
      state.worldTemplateOptions = rawItems
        .filter((item) => item !== null && typeof item === CharacterEditorView.#Type.Object && typeof item.id === CharacterEditorView.#Type.String)
        .map((item) => ({
          id: item.id,
          name: typeof item.name === CharacterEditorView.#Type.String
            ? item.name
            : (typeof item.title === CharacterEditorView.#Type.String ? item.title : CharacterEditorView.#Copy.Empty),
          description: typeof item.description === CharacterEditorView.#Type.String
            ? item.description
            : (typeof item.premise === CharacterEditorView.#Type.String ? item.premise : CharacterEditorView.#Copy.Empty),
          styleNotes: typeof item.styleNotes === CharacterEditorView.#Type.String
            ? item.styleNotes
            : CharacterEditorView.#Copy.Empty,
        }));
      if (state.aiOpen && state.activeSection === CharacterEditorView.Section.Basics) {
        this.#renderKeepingFocus();
      }
    } catch {
      if (this.#worldTemplatesAbort === controller) {
        this.#worldTemplatesAbort = null;
      }
    } finally {
      if (this.#worldTemplatesAbort === controller) {
        this.#worldTemplatesAbort = null;
      }
    }
  }

  /**
   * @param {object} state
   * @returns {object}
   */
  #buildScenarioContext(state) {
    if (state.sourceMode === CharacterEditorView.Mode.Builder && state.worldContext !== null) {
      return state.worldContext;
    }
    const matchedWorld = state.aiWorldTemplateId.length > CharacterEditorView.#Numbers.Zero
      ? state.worldTemplateOptions.find((entry) => entry.id === state.aiWorldTemplateId) ?? null
      : null;
    const contextText = state.aiSettingContext.trim();
    const worldTitle = matchedWorld !== null && matchedWorld.name.trim().length > CharacterEditorView.#Numbers.Zero
      ? matchedWorld.name.trim()
      : CharacterEditorView.#Copy.FallbackScenarioTitle;
    const worldDesc = matchedWorld !== null && matchedWorld.description.trim().length > CharacterEditorView.#Numbers.Zero
      ? matchedWorld.description.trim()
      : CharacterEditorView.#Copy.FallbackScenarioPremise;
    return {
      title: worldTitle,
      premise: contextText.length > CharacterEditorView.#Numbers.Zero ? contextText : worldDesc,
      styleNotes: matchedWorld?.styleNotes ?? CharacterEditorView.#Copy.Empty,
    };
  }

  /**
   * @param {string} fieldName
   * @param {string} fieldLabel
   * @param {string} buttonId
   * @returns {Promise<void>}
   */
  async #regenerateField(fieldName, fieldLabel, buttonId) {
    const state = this.#state;
    if (state === null || this.#isBusy(state) || typeof this.#api.regenerateCharacterField !== CharacterEditorView.#Type.Function) {
      return;
    }
    this.#abortController(this.#regenAbort);
    const controller = new AbortController();
    this.#regenAbort = controller;
    const openGen = this.#openGeneration;
    state.regenBusyField = fieldName;
    this.#clearBanner();
    this.#renderKeepingFocus(buttonId);
    try {
      const cardDraft = {};
      for (const key of CharacterCardSchema.TemplateTextFieldNames) {
        cardDraft[key] = state.values.card[key].trim();
      }
      const payload = {
        scenario: this.#buildScenarioContext(state),
        characterDraft: {
          name: state.values.name.trim(),
          card: cardDraft,
        },
        fieldName,
        guidance: state.aiConcept.trim(),
      };
      if (state.sourceMode === CharacterEditorView.Mode.Builder) {
        if (!state.values.isPlayer) {
          payload.player = state.playerContext;
        }
        if (state.builderModelOverride.length > CharacterEditorView.#Numbers.Zero) {
          payload.modelOverride = state.builderModelOverride;
        }
      }
      const result = await this.#api.regenerateCharacterField(payload, { signal: controller.signal });
      if (
        this.#destroyed ||
        this.#state !== state ||
        openGen !== this.#openGeneration ||
        this.#regenAbort !== controller
      ) {
        return;
      }
      const nextValue = typeof result?.value === CharacterEditorView.#Type.String
        ? result.value.trim()
        : CharacterEditorView.#Copy.Empty;
      if (nextValue.length > CharacterEditorView.#Numbers.Zero) {
        if (fieldName === CharacterEditorView.#Copy.SpeechExampleField) {
          state.values.speechExamples.push(nextValue);
        } else {
          state.values.card[fieldName] = nextValue;
        }
        this.#setBanner(
          `${CharacterEditorView.#Copy.AiRegenSuccessPrefix}${fieldLabel}${CharacterEditorView.#Copy.AiRegenSuccessSuffix}`,
          CharacterEditorView.#BannerLevel.Success,
        );
      }
    } catch (regenError) {
      if (
        this.#destroyed ||
        this.#state !== state ||
        openGen !== this.#openGeneration ||
        this.#regenAbort !== controller
      ) {
        return;
      }
      if (regenError instanceof Error && regenError.name === CharacterEditorView.#Copy.AbortErrorName) {
        return;
      }
      this.#setBanner(ErrorText.of(regenError), CharacterEditorView.#BannerLevel.Danger);
    } finally {
      if (this.#regenAbort === controller) {
        this.#regenAbort = null;
      }
      if (!this.#destroyed && this.#state === state && openGen === this.#openGeneration) {
        state.regenBusyField = null;
        this.#renderKeepingFocus(buttonId);
      }
    }
  }

  /**
   * @param {string} rawValue
   * @param {{required?: boolean, maxLength: number, requiredError?: string, tooLongError: string, forbiddenError: string, requireVisible?: boolean, visibleError?: string}} config
   * @returns {{value: string, error: string | null}}
   */
  #validateSingleLine(
    rawValue,
    {
      required = false,
      maxLength,
      requiredError = CharacterEditorView.#Copy.Empty,
      tooLongError,
      forbiddenError,
      requireVisible = false,
      visibleError = CharacterEditorView.#Copy.Empty,
    },
  ) {
    const raw = typeof rawValue === CharacterEditorView.#Type.String ? rawValue : CharacterEditorView.#Copy.Empty;
    const trimmed = raw.trim();
    if (!raw.isWellFormed() || CharacterCardSchema.LorebookSingleLinePattern.test(raw)) {
      return { value: trimmed, error: forbiddenError };
    }
    if (trimmed.length === CharacterEditorView.#Numbers.Zero) {
      return { value: trimmed, error: required ? requiredError : null };
    }
    if (Array.from(trimmed).length > maxLength) {
      return { value: trimmed, error: tooLongError };
    }
    if (requireVisible && !CharacterCardSchema.VisibleCharPattern.test(trimmed)) {
      return { value: trimmed, error: visibleError };
    }
    return { value: trimmed, error: null };
  }

  /**
   * @param {string} fieldId
   * @param {HTMLElement} controlElement
   * @returns {void}
   */
  #clearInvalidField(fieldId, controlElement) {
    if (this.#state !== null && this.#state.invalidFields.has(fieldId)) {
      this.#state.invalidFields.delete(fieldId);
      controlElement.removeAttribute(CharacterEditorView.#Attr.AriaInvalid);
      controlElement.classList.remove(CharacterEditorView.#Css.Invalid);
    }
  }

  /**
   * @param {object} state
   * @param {Record<string, unknown>} payload
   * @param {{discardSubforms?: boolean}} [options]
   * @returns {Promise<void>}
   */
  async #executePlaySave(state, payload, { discardSubforms = false } = {}) {
    this.#abortController(this.#saveAbort);
    const controller = new AbortController();
    this.#saveAbort = controller;
    const openGen = this.#openGeneration;
    const isNew = state.character === null;
    const hadHiddenDirtySubforms = state.values.isPlayer && this.#hasDirtySubforms();
    const discardedSubforms = discardSubforms || hadHiddenDirtySubforms;

    state.busy = true;
    state.warnings = [];
    this.#clearBanner();
    this.#renderKeepingFocus(CharacterEditorView.#Ids.SaveBtn);

    try {
      const savedCharacter = isNew
        ? await this.#api.createCharacter(state.campaignId, payload, { signal: controller.signal })
        : await this.#api.updateCharacter(state.campaignId, state.character.id, payload, { signal: controller.signal });
      if (
        this.#destroyed ||
        this.#state !== state ||
        openGen !== this.#openGeneration ||
        this.#saveAbort !== controller
      ) {
        return;
      }
      if (discardedSubforms) {
        this.#lorebook?.discardDraft();
        this.#relationships?.discardDraft();
      }
      const warnings = Array.isArray(savedCharacter?.warnings) ? savedCharacter.warnings : [];
      const stayOpen = isNew || warnings.length > CharacterEditorView.#Numbers.Zero;

      if (stayOpen) {
        const mergedSaved = {
          ...(state.character ?? {}),
          ...savedCharacter,
          card: {
            ...(state.character?.card ?? {}),
            ...(savedCharacter?.card ?? {}),
          },
        };
        const keepsLorebook = !isNew &&
          this.#lorebook !== null &&
          mergedSaved.isPlayer !== true;
        const keepsRelationships = !isNew &&
          this.#relationships !== null &&
          mergedSaved.isPlayer !== true;
        state.character = mergedSaved;
        state.avatarMeta = {
          hasAvatar: mergedSaved.hasAvatar === true,
          avatarUpdatedAt: typeof mergedSaved.avatarUpdatedAt === CharacterEditorView.#Type.String
            ? mergedSaved.avatarUpdatedAt
            : null,
          avatarPrompt: typeof mergedSaved.avatarPrompt === CharacterEditorView.#Type.String
            ? mergedSaved.avatarPrompt
            : CharacterEditorView.#Copy.Empty,
        };
        state.values = CharacterEditorView.#buildPlayValues(mergedSaved, mergedSaved.bookHints ?? null);
        state.baselineAvatarToken = state.values.avatarToken;
        state.initialSnapshot = CharacterEditorView.#serializeValues(state.values);
        state.slugManuallyEdited = true;
        state.warnings = warnings;
        state.busy = false;
        if (mergedSaved.isPlayer === true) {
          this.#lorebook = null;
          this.#relationships = null;
          if (
            state.activeSection === CharacterEditorView.Section.Lorebook ||
            state.activeSection === CharacterEditorView.Section.Relationships
          ) {
            state.activeSection = CharacterEditorView.Section.Basics;
          }
        } else {
          if (!keepsLorebook) {
            this.#lorebook = this.#createLorebook(mergedSaved);
          }
          if (!keepsRelationships) {
            this.#relationships = this.#createRelationships(mergedSaved);
          }
        }
        if (isNew && warnings.length === CharacterEditorView.#Numbers.Zero) {
          this.#setBanner(CharacterEditorView.#Copy.SavedCharacterSuccess, CharacterEditorView.#BannerLevel.Success);
        }
        this.#renderKeepingFocus(CharacterEditorView.#Ids.SaveBtn);
        if (this.#onSaved !== null) {
          await this.#onSaved(savedCharacter, {
            sourceMode: CharacterEditorView.Mode.Play,
            isNew,
            warnings,
            discardedSubforms,
          });
        }
        if (
          warnings.length > CharacterEditorView.#Numbers.Zero &&
          !this.#destroyed &&
          this.#state === state &&
          openGen === this.#openGeneration &&
          this.#firstWarningElement !== null
        ) {
          FocusKeeper.reveal(this.#firstWarningElement);
        }
        return;
      }

      if (this.#onSaved !== null) {
        await this.#onSaved(savedCharacter, {
          sourceMode: CharacterEditorView.Mode.Play,
          isNew,
          warnings,
          discardedSubforms,
        });
      }
      if (!this.#destroyed && this.#state === state && openGen === this.#openGeneration) {
        this.close();
      }
    } catch (saveError) {
      if (
        this.#destroyed ||
        this.#state !== state ||
        openGen !== this.#openGeneration ||
        this.#saveAbort !== controller
      ) {
        return;
      }
      if (saveError instanceof Error && saveError.name === CharacterEditorView.#Copy.AbortErrorName) {
        return;
      }
      state.busy = false;
      this.#setBanner(ErrorText.of(saveError), CharacterEditorView.#BannerLevel.Danger);
      this.#renderKeepingFocus(CharacterEditorView.#Ids.SaveBtn);
    } finally {
      if (this.#saveAbort === controller) {
        this.#saveAbort = null;
      }
    }
  }

  /**
   * @param {object} state
   * @param {object} builderDraft
   * @param {{sourceMode: string, draftTarget: object | null}} targetMeta
   * @returns {Promise<void>}
   */
  async #executeBuilderSave(state, builderDraft, targetMeta) {
    const openGen = this.#openGeneration;
    if (this.#onSaved !== null) {
      await this.#onSaved(builderDraft, targetMeta);
    }
    if (!this.#destroyed && this.#state === state && openGen === this.#openGeneration) {
      this.close();
    }
  }

  /**
   * @param {object} state
   * @param {object} libPayload
   * @param {{discardSubforms?: boolean}} [options]
   * @returns {Promise<void>}
   */
  async #executeLibrarySave(state, libPayload, { discardSubforms = false } = {}) {
    this.#abortController(this.#saveAbort);
    const controller = new AbortController();
    this.#saveAbort = controller;
    const openGen = this.#openGeneration;
    const isNewTemplate = state.templateId === null;
    const isPlayer = state.values.isPlayer === true;
    state.busy = true;
    this.#clearBanner();
    this.#renderKeepingFocus(CharacterEditorView.#Ids.SaveBtn);
    try {
      const response = isNewTemplate
        ? await this.#api.createCharacterTemplate(libPayload, { signal: controller.signal })
        : await this.#api.updateCharacterTemplate(state.templateId, libPayload, { signal: controller.signal });
      if (
        this.#destroyed ||
        this.#state !== state ||
        openGen !== this.#openGeneration ||
        this.#saveAbort !== controller
      ) {
        return;
      }
      const savedTemplate = response?.characterTemplate ?? response;
      const rebuilt = CharacterEditorView.#buildLibraryValues(savedTemplate, state.libraryRole);
      state.templateId = typeof savedTemplate?.id === CharacterEditorView.#Type.String
        ? savedTemplate.id
        : state.templateId;
      state.libraryRole = rebuilt.role;
      state.values = rebuilt.values;
      state.baselineAvatarToken = rebuilt.values.avatarToken;
      state.initialSnapshot = CharacterEditorView.#serializeValues(rebuilt.values);
      state.avatarMeta = {
        hasAvatar: savedTemplate?.hasAvatar === true,
        avatarUpdatedAt: typeof savedTemplate?.avatarUpdatedAt === CharacterEditorView.#Type.String
          ? savedTemplate.avatarUpdatedAt
          : null,
        avatarPrompt: typeof savedTemplate?.avatarPrompt === CharacterEditorView.#Type.String
          ? savedTemplate.avatarPrompt
          : CharacterEditorView.#Copy.Empty,
      };
      if (!isPlayer) {
        if (discardSubforms || this.#relationships === null) {
          this.#relationships = this.#createDraftRelationships();
        } else {
          this.#relationships.setPresetRelationships(rebuilt.values.presetRelationships);
        }
      }
      this.#setBanner(CharacterEditorView.#Copy.SavedTemplateSuccess, CharacterEditorView.#BannerLevel.Success);
      if (this.#onSaved !== null) {
        await this.#onSaved(savedTemplate, {
          sourceMode: CharacterEditorView.Mode.Library,
          isNew: isNewTemplate,
        });
      }
    } catch (saveErr) {
      if (
        this.#destroyed ||
        this.#state !== state ||
        openGen !== this.#openGeneration ||
        this.#saveAbort !== controller
      ) {
        return;
      }
      if (saveErr instanceof Error && saveErr.name === CharacterEditorView.#Copy.AbortErrorName) {
        return;
      }
      this.#setBanner(ErrorText.of(saveErr), CharacterEditorView.#BannerLevel.Danger);
    } finally {
      if (this.#saveAbort === controller) {
        this.#saveAbort = null;
      }
      if (!this.#destroyed && this.#state === state && openGen === this.#openGeneration) {
        state.busy = false;
        this.#renderKeepingFocus(CharacterEditorView.#Ids.SaveBtn);
      }
    }
  }

  /**
   * @param {object} state
   * @returns {Promise<void>}
   */
  async #performLibraryDuplicate(state) {
    if (state.templateId === null || typeof this.#api.duplicateCharacterTemplate !== CharacterEditorView.#Type.Function) {
      return;
    }
    this.#abortController(this.#duplicateAbort);
    const controller = new AbortController();
    this.#duplicateAbort = controller;
    const openGen = this.#openGeneration;
    const targetId = state.templateId;
    state.duplicating = true;
    this.#clearBanner();
    this.#renderKeepingFocus(CharacterEditorView.#Ids.DuplicateBtn);
    try {
      const response = await this.#api.duplicateCharacterTemplate(targetId, {}, { signal: controller.signal });
      if (
        this.#destroyed ||
        this.#state !== state ||
        openGen !== this.#openGeneration ||
        this.#duplicateAbort !== controller
      ) {
        return;
      }
      const duplicated = response?.characterTemplate ?? response;
      const built = CharacterEditorView.#buildLibraryValues(duplicated, state.libraryRole);
      state.templateId = typeof duplicated?.id === CharacterEditorView.#Type.String ? duplicated.id : state.templateId;
      state.libraryRole = built.role;
      state.values = built.values;
      state.baselineAvatarToken = built.values.avatarToken;
      state.initialSnapshot = CharacterEditorView.#serializeValues(built.values);
      state.avatarMeta = {
        hasAvatar: duplicated?.hasAvatar === true,
        avatarUpdatedAt: typeof duplicated?.avatarUpdatedAt === CharacterEditorView.#Type.String
          ? duplicated.avatarUpdatedAt
          : null,
        avatarPrompt: typeof duplicated?.avatarPrompt === CharacterEditorView.#Type.String
          ? duplicated.avatarPrompt
          : CharacterEditorView.#Copy.Empty,
      };
      this.#relationships = built.role === CharacterCardSchema.Role.Cast ? this.#createDraftRelationships() : null;
      this.#setBanner(CharacterEditorView.#Copy.DuplicatedTemplateSuccess, CharacterEditorView.#BannerLevel.Success);
      if (this.#onDuplicated !== null) {
        await this.#onDuplicated(duplicated);
      }
    } catch (dupError) {
      if (
        this.#destroyed ||
        this.#state !== state ||
        openGen !== this.#openGeneration ||
        this.#duplicateAbort !== controller
      ) {
        return;
      }
      if (dupError instanceof Error && dupError.name === CharacterEditorView.#Copy.AbortErrorName) {
        return;
      }
      this.#setBanner(ErrorText.of(dupError), CharacterEditorView.#BannerLevel.Danger);
    } finally {
      if (this.#duplicateAbort === controller) {
        this.#duplicateAbort = null;
      }
      if (!this.#destroyed && this.#state === state && openGen === this.#openGeneration) {
        state.duplicating = false;
        this.#renderKeepingFocus(CharacterEditorView.#Ids.DuplicateBtn);
      }
    }
  }

  /**
   * @param {string} [returnFocusId]
   * @param {{takeFocus?: boolean}} [options]
   * @returns {void}
   */
  #renderKeepingFocus(returnFocusId = CharacterEditorView.#Copy.Empty, { takeFocus = false } = {}) {
    if (this.#state === null || this.#documentRef === null || this.#destroyed) {
      return;
    }
    FocusKeeper.keep({
      documentRef: this.#documentRef,
      containerElement: this.#container,
      scrollSelector: CharacterEditorView.#Css.ScrollSelector,
      returnFocusId,
      renderFn: () => {
        this.#render({ initialFocus: false });
      },
    });
    if (
      returnFocusId.length > CharacterEditorView.#Numbers.Zero &&
      (takeFocus || this.#documentRef.activeElement === this.#documentRef.body)
    ) {
      const target = this.#container.querySelector(`#${returnFocusId}`);
      if (target !== null && typeof target.focus === CharacterEditorView.#Type.Function) {
        target.focus();
      }
    }
  }

  /**
   * @param {{initialFocus?: boolean}} [options]
   * @returns {void}
   */
  #render({ initialFocus = false } = {}) {
    const state = this.#state;
    const doc = this.#documentRef;
    if (state === null || doc === null || this.#destroyed) {
      return;
    }
    const isPlay = state.sourceMode === CharacterEditorView.Mode.Play;
    const isBuilder = state.sourceMode === CharacterEditorView.Mode.Builder;
    const isLibrary = state.sourceMode === CharacterEditorView.Mode.Library;
    const isPlayer = state.values.isPlayer === true;
    const isBusy = this.#isBusy(state);
    const isExistingPlay = isPlay && state.character !== null;
    const isExistingLibrary = isLibrary && state.templateId !== null;
    const isCreateAction = (isPlay && !isExistingPlay) || (isLibrary && !isExistingLibrary);

    const visibleSections = this.#visibleSections(state);
    if (!visibleSections.includes(state.activeSection)) {
      state.activeSection = CharacterEditorView.Section.Basics;
    }

    const shell = doc.createElement(CharacterEditorView.#Tag.Div);
    shell.className = CharacterEditorView.#Css.Shell;

    const topbar = doc.createElement(CharacterEditorView.#Tag.Header);
    topbar.className = CharacterEditorView.#Css.Topbar;

    const topbarLeft = doc.createElement(CharacterEditorView.#Tag.Div);
    topbarLeft.className = CharacterEditorView.#Css.TopbarLeft;

    const titleEl = doc.createElement(CharacterEditorView.#Tag.HeadingTwo);
    titleEl.id = CharacterEditorView.#Ids.Title;
    titleEl.className = CharacterEditorView.#Css.Title;
    if (isPlay) {
      titleEl.textContent = isExistingPlay
        ? CharacterEditorView.#Copy.EditCharacterTitle
        : CharacterEditorView.#Copy.AddCharacterTitle;
    } else if (isBuilder) {
      if (isPlayer) {
        titleEl.textContent = CharacterEditorView.#Copy.EditPlayerBuilderTitle;
      } else {
        titleEl.textContent = state.draftTarget.isNew
          ? CharacterEditorView.#Copy.AddCastBuilderTitle
          : CharacterEditorView.#Copy.EditCastBuilderTitle;
      }
    } else {
      const trimmedLabel = state.values.label.trim();
      titleEl.textContent = isExistingLibrary && trimmedLabel.length > CharacterEditorView.#Numbers.Zero
        ? `${CharacterEditorView.#Copy.EditTemplateTitlePrefix}${trimmedLabel}`
        : (isPlayer ? CharacterEditorView.#Copy.NewPlayerTemplateTitle : CharacterEditorView.#Copy.NewCastTemplateTitle);
    }
    topbarLeft.append(titleEl);

    if (isLibrary) {
      topbarLeft.append(
        this.#buildPill(
          isPlayer ? CharacterEditorView.#Copy.PlayerPersonaBadge : CharacterEditorView.#Copy.CastCardBadge,
          isPlayer ? CharacterEditorView.#Css.TagSuccess : CharacterEditorView.#Copy.Empty,
        ),
      );
    } else if (isPlayer) {
      topbarLeft.append(this.#buildPill(CharacterEditorView.#Copy.PlayerBadge, CharacterEditorView.#Css.TagSuccess));
    } else {
      const tierBadgeText = state.values.tier === CharacterCardSchema.Tier.Recurring
        ? CharacterEditorView.#Copy.RecurringBadge
        : CharacterEditorView.#Copy.MainBadge;
      topbarLeft.append(this.#buildPill(tierBadgeText));
    }
    if (isExistingPlay && state.character.archived === true) {
      topbarLeft.append(this.#buildPill(CharacterEditorView.#Copy.ArchivedBadge, CharacterEditorView.#Css.TagWarning));
    }

    const dirtyPill = doc.createElement(CharacterEditorView.#Tag.Span);
    dirtyPill.id = CharacterEditorView.#Ids.DirtyPill;
    dirtyPill.setAttribute(CharacterEditorView.#Attr.Role, CharacterEditorView.#Attr.StatusRole);
    dirtyPill.textContent = CharacterEditorView.#Copy.UnsavedChanges;
    this.#dirtyPillElement = dirtyPill;
    this.#syncDirtyIndicator();
    topbarLeft.append(dirtyPill);

    const topbarRight = doc.createElement(CharacterEditorView.#Tag.Div);
    topbarRight.className = CharacterEditorView.#Css.TopbarRight;

    if (
      isExistingPlay &&
      state.showPresence &&
      state.character.archived !== true &&
      this.#onSetPresence !== null
    ) {
      const presenceBar = doc.createElement(CharacterEditorView.#Tag.Div);
      presenceBar.className = CharacterEditorView.#Css.PresenceBar;
      for (const modeOption of CharacterCardSchema.PresenceOptions) {
        const isActive = state.presence === modeOption.value;
        const pillBtn = doc.createElement(CharacterEditorView.#Tag.Button);
        pillBtn.id = `${CharacterEditorView.#Ids.PresencePrefix}${modeOption.value}`;
        pillBtn.type = CharacterEditorView.#Attr.ButtonType;
        const classes = [CharacterEditorView.#Css.PillBtn];
        if (isActive) {
          classes.push(CharacterEditorView.#Css.Active);
        }
        if (state.presenceBusy) {
          classes.push(CharacterEditorView.#Css.Loading);
        }
        pillBtn.className = classes.join(CharacterEditorView.#Copy.Space);
        pillBtn.disabled = isBusy;
        pillBtn.textContent = modeOption.label;
        pillBtn.addEventListener(CharacterEditorView.#Event.Click, async () => {
          if (this.#isBusy(state) || state.presence === modeOption.value || this.#onSetPresence === null) {
            return;
          }
          state.presenceBusy = true;
          state.presenceError = CharacterEditorView.#Copy.Empty;
          this.#renderKeepingFocus(pillBtn.id, { takeFocus: true });
          try {
            await this.#onSetPresence(state.character.id, modeOption.value);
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
              this.#renderKeepingFocus(pillBtn.id, { takeFocus: true });
            }
          }
        });
        presenceBar.append(pillBtn);
      }
      topbarRight.append(presenceBar);
    }

    const backLabel = isPlay
      ? CharacterEditorView.#Copy.BackToPlay
      : (isBuilder ? CharacterEditorView.#Copy.BackToBuilder : CharacterEditorView.#Copy.BackToLibrary);
    topbarRight.append(
      this.#buildButton(backLabel, {
        id: CharacterEditorView.#Ids.BackBtn,
        variant: CharacterEditorView.#Variant.Secondary,
        compact: true,
        disabled: state.busy || state.duplicating,
        onClick: () => {
          this.requestDiscardIfDirty(() => {
            const sourceMode = state.sourceMode;
            this.close();
            if (this.#onCancel !== null) {
              this.#onCancel(sourceMode);
            }
          });
        },
      }),
    );

    topbar.append(topbarLeft, topbarRight);
    shell.append(topbar);

    if (state.presenceError.length > CharacterEditorView.#Numbers.Zero) {
      shell.append(
        AlertBanner.build({
          documentRef: doc,
          message: state.presenceError,
          className: CharacterEditorView.#Css.AlertDanger,
          isAlertRole: true,
          onDismiss: () => {
            state.presenceError = CharacterEditorView.#Copy.Empty;
            this.#renderKeepingFocus();
          },
        }),
      );
    }

    if (state.banner !== null) {
      const bannerClass = state.banner.level === CharacterEditorView.#BannerLevel.Danger
        ? CharacterEditorView.#Css.AlertDanger
        : (state.banner.level === CharacterEditorView.#BannerLevel.Success
          ? CharacterEditorView.#Css.AlertSuccess
          : CharacterEditorView.#Css.AlertInfo);
      shell.append(
        AlertBanner.build({
          documentRef: doc,
          message: state.banner.message,
          className: bannerClass,
          isAlertRole: state.banner.level === CharacterEditorView.#BannerLevel.Danger,
          onDismiss: () => {
            this.#clearBanner();
            this.#renderKeepingFocus();
          },
        }),
      );
    }

    this.#firstWarningElement = null;
    for (let warningIndex = CharacterEditorView.#Numbers.Zero; warningIndex < state.warnings.length; warningIndex += CharacterEditorView.#Numbers.One) {
      const warningText = state.warnings[warningIndex];
      const warningBox = AlertBanner.build({
        documentRef: doc,
        message: warningText,
        className: CharacterEditorView.#Css.AlertWarning,
        onDismiss: () => {
          state.warnings = state.warnings.filter((entry, candidateIdx) => candidateIdx !== warningIndex);
          this.#renderKeepingFocus();
        },
      });
      shell.append(warningBox);
      if (this.#firstWarningElement === null) {
        this.#firstWarningElement = warningBox;
      }
    }

    const body = doc.createElement(CharacterEditorView.#Tag.Div);
    body.className = CharacterEditorView.#Css.Body;

    const rail = doc.createElement(CharacterEditorView.#Tag.Nav);
    rail.className = CharacterEditorView.#Css.Rail;
    rail.setAttribute(CharacterEditorView.#Attr.AriaLabel, CharacterEditorView.#Copy.RailAriaLabel);

    for (const sectionKey of visibleSections) {
      const isActive = state.activeSection === sectionKey;
      const railBtn = doc.createElement(CharacterEditorView.#Tag.Button);
      railBtn.id = `${CharacterEditorView.#Ids.SectionBtnPrefix}${sectionKey}`;
      railBtn.type = CharacterEditorView.#Attr.ButtonType;
      railBtn.className = isActive
        ? CharacterEditorView.#Css.RailButtonActive
        : CharacterEditorView.#Css.RailButton;
      if (isActive) {
        railBtn.setAttribute(CharacterEditorView.#Attr.AriaCurrent, CharacterEditorView.#Attr.CurrentPage);
      }
      const labelSpan = doc.createElement(CharacterEditorView.#Tag.Span);
      labelSpan.textContent = CharacterEditorView.#SectionLabels[sectionKey];
      railBtn.append(labelSpan);

      let badgeCount = null;
      if (sectionKey === CharacterEditorView.Section.Lorebook) {
        badgeCount = isPlay ? (this.#lorebook?.getCurrentTotal() ?? null) : state.values.lorebookEntries.length;
      } else if (sectionKey === CharacterEditorView.Section.Relationships) {
        badgeCount = isPlay ? state.liveRelationshipsTotal : state.values.presetRelationships.length;
      }
      if (badgeCount !== null) {
        const countEl = doc.createElement(CharacterEditorView.#Tag.Span);
        countEl.className = CharacterEditorView.#Css.RailCount;
        countEl.textContent = String(badgeCount);
        railBtn.append(countEl);
      }

      railBtn.addEventListener(CharacterEditorView.#Event.Click, () => {
        if (state.activeSection === sectionKey) {
          return;
        }
        state.activeSection = sectionKey;
        this.#triggerPlaySubformLoadIfNeeded(sectionKey);
        this.#renderKeepingFocus(railBtn.id, { takeFocus: true });
      });
      rail.append(railBtn);
    }

    const main = doc.createElement(CharacterEditorView.#Tag.Div);
    main.className = CharacterEditorView.#Css.Main;

    const sectionHost = doc.createElement(CharacterEditorView.#Tag.Section);
    sectionHost.id = CharacterEditorView.#Ids.SectionHost;
    sectionHost.className = CharacterEditorView.#Css.SectionCard;

    let initialFocusEl = null;

    if (state.activeSection === CharacterEditorView.Section.Basics) {
      const basicsHeader = doc.createElement(CharacterEditorView.#Tag.Div);
      basicsHeader.className = CharacterEditorView.#Css.SectionHeader;
      const basicsTitle = doc.createElement(CharacterEditorView.#Tag.HeadingThree);
      basicsTitle.className = CharacterEditorView.#Css.SectionTitle;
      basicsTitle.textContent = CharacterEditorView.#SectionLabels[CharacterEditorView.Section.Basics];
      basicsHeader.append(basicsTitle);

      if (isBuilder || isLibrary) {
        basicsHeader.append(
          this.#buildButton(
            state.aiOpen ? CharacterEditorView.#Copy.AiToggleHide : CharacterEditorView.#Copy.AiToggleShow,
            {
              id: CharacterEditorView.#Ids.AiToggleBtn,
              variant: CharacterEditorView.#Variant.Secondary,
              compact: true,
              disabled: state.busy || state.duplicating,
              onClick: () => {
                state.aiOpen = !state.aiOpen;
                state.aiError = CharacterEditorView.#Copy.Empty;
                if (!state.aiOpen) {
                  this.#abortController(this.#aiAbort);
                  this.#aiAbort = null;
                  state.aiGenerating = false;
                } else if (isLibrary && state.worldTemplateOptions.length === CharacterEditorView.#Numbers.Zero) {
                  void this.#loadWorldTemplateOptions();
                }
                this.#renderKeepingFocus(CharacterEditorView.#Ids.AiToggleBtn, { takeFocus: true });
              },
            },
          ),
        );
      }
      sectionHost.append(basicsHeader);

      const portraitBar = doc.createElement(CharacterEditorView.#Tag.Div);
      portraitBar.className = CharacterEditorView.#Css.PortraitBar;

      const portraitFrame = doc.createElement(CharacterEditorView.#Tag.Div);
      portraitFrame.className = CharacterEditorView.#Css.PortraitFrame;
      const tokenClass = isPlayer && isPlay
        ? CharacterEditorView.#Css.AvatarPlayerToken
        : (CharacterCardSchema.ValidAvatarTokenSet.has(state.values.avatarToken)
          ? state.values.avatarToken
          : CharacterEditorView.#Css.AvatarSlateToken);
      const displayName = state.values.name.trim() || state.values.label.trim();
      const initialsText = state.values.avatarInitials.trim().length > CharacterEditorView.#Numbers.Zero
        ? state.values.avatarInitials.trim()
        : CharacterCardSchema.deriveInitials(displayName);
      const fallbackBadge = doc.createElement(CharacterEditorView.#Tag.Span);
      fallbackBadge.className = `${CharacterEditorView.#Css.PortraitBadgePrefix}${tokenClass}`;
      fallbackBadge.setAttribute(CharacterEditorView.#Attr.AriaHidden, CharacterEditorView.#Attr.True);
      fallbackBadge.textContent = initialsText;

      let portraitUrl = null;
      if (isExistingPlay && state.avatarMeta.hasAvatar && this.#avatarUrlBuilder !== null) {
        portraitUrl = this.#avatarUrlBuilder(state.character.id, state.avatarMeta.avatarUpdatedAt);
      } else if (
        isExistingLibrary &&
        state.avatarMeta.hasAvatar &&
        typeof this.#api.characterTemplateAvatarUrl === CharacterEditorView.#Type.Function
      ) {
        portraitUrl = this.#api.characterTemplateAvatarUrl(state.templateId, state.avatarMeta.avatarUpdatedAt);
      } else if (
        isBuilder &&
        state.sourceTemplateId !== null &&
        state.avatarMeta.hasAvatar &&
        typeof this.#api.characterTemplateAvatarUrl === CharacterEditorView.#Type.Function
      ) {
        portraitUrl = this.#api.characterTemplateAvatarUrl(state.sourceTemplateId, state.avatarMeta.avatarUpdatedAt);
      }

      if (portraitUrl !== null) {
        const previewImg = doc.createElement(CharacterEditorView.#Tag.Img);
        previewImg.className = CharacterEditorView.#Css.PortraitImg;
        previewImg.src = portraitUrl;
        previewImg.alt = `${displayName}${CharacterEditorView.#Copy.PortraitAltSuffix}`;
        previewImg.addEventListener(CharacterEditorView.#Event.Error, () => {
          portraitFrame.replaceChildren(fallbackBadge);
        });
        portraitFrame.append(previewImg);
      } else {
        portraitFrame.append(fallbackBadge);
      }

      const portraitMeta = doc.createElement(CharacterEditorView.#Tag.Div);
      portraitMeta.className = CharacterEditorView.#Css.PortraitMeta;
      if (isPlay || isLibrary) {
        const canChangeAvatar = (isExistingPlay || isExistingLibrary) && this.#avatarEditorModal !== null;
        const changeAvatarBtn = this.#buildButton(CharacterEditorView.#Copy.ChangeAvatar, {
          id: CharacterEditorView.#Ids.ChangeAvatarBtn,
          variant: CharacterEditorView.#Variant.Secondary,
          compact: true,
          disabled: !canChangeAvatar || isBusy,
          onClick: () => {
            if (!canChangeAvatar || this.#isBusy(state) || this.#avatarEditorModal === null) {
              return;
            }
            const openGen = this.#openGeneration;
            if (isExistingPlay) {
              const liveCharacterSnapshot = {
                ...state.character,
                name: state.values.name.trim() || state.character.name,
                hasAvatar: state.avatarMeta.hasAvatar,
                avatarUpdatedAt: state.avatarMeta.avatarUpdatedAt,
                avatarPrompt: state.avatarMeta.avatarPrompt,
                card: { ...state.values.card },
              };
              this.#avatarEditorModal.open({
                campaign: state.campaign,
                character: liveCharacterSnapshot,
                catalog: this.#getCatalog !== null ? this.#getCatalog() : state.modelCatalog,
                settings: this.#getSettings !== null ? this.#getSettings() : null,
                triggerElement: changeAvatarBtn,
                onAfterClose: (latestCharacter) => {
                  if (
                    this.#destroyed ||
                    this.#state !== state ||
                    openGen !== this.#openGeneration ||
                    latestCharacter === null ||
                    typeof latestCharacter !== CharacterEditorView.#Type.Object ||
                    latestCharacter === liveCharacterSnapshot
                  ) {
                    return;
                  }
                  this.syncAvatarUpdate(latestCharacter);
                  if (this.#onAvatarChanged !== null) {
                    void this.#onAvatarChanged(latestCharacter);
                  }
                },
              });
              return;
            }
            const targetTemplateId = state.templateId;
            const templateSnapshot = {
              id: targetTemplateId,
              name: state.values.name.trim() || state.values.label.trim(),
              hasAvatar: state.avatarMeta.hasAvatar,
              avatarUpdatedAt: state.avatarMeta.avatarUpdatedAt,
              avatarPrompt: state.avatarMeta.avatarPrompt,
              card: { ...state.values.card },
            };
            const avatarAdapter = {
              putAvatar: (payload, opts = {}) => this.#api.putCharacterTemplateAvatar(targetTemplateId, payload, opts),
              deleteAvatar: (opts = {}) => this.#api.deleteCharacterTemplateAvatar(targetTemplateId, opts),
              generateAvatar: (payload, opts = {}) => this.#api.generateCharacterTemplateAvatar(targetTemplateId, payload, opts),
              avatarUrl: (entity) => this.#api.characterTemplateAvatarUrl(
                entity?.id ?? targetTemplateId,
                entity?.avatarUpdatedAt ?? null,
              ),
            };
            this.#avatarEditorModal.open({
              campaign: null,
              character: templateSnapshot,
              avatarAdapter,
              catalog: this.#getCatalog !== null ? this.#getCatalog() : null,
              settings: this.#getSettings !== null ? this.#getSettings() : null,
              triggerElement: changeAvatarBtn,
              onAfterClose: (latestTemplate) => {
                if (
                  this.#destroyed ||
                  this.#state !== state ||
                  openGen !== this.#openGeneration ||
                  state.templateId !== targetTemplateId ||
                  latestTemplate === null ||
                  typeof latestTemplate !== CharacterEditorView.#Type.Object ||
                  latestTemplate === templateSnapshot
                ) {
                  return;
                }
                const didChange =
                  (latestTemplate.hasAvatar === true) !== state.avatarMeta.hasAvatar ||
                  (latestTemplate.avatarUpdatedAt ?? null) !== state.avatarMeta.avatarUpdatedAt ||
                  (latestTemplate.avatarPrompt ?? CharacterEditorView.#Copy.Empty) !== state.avatarMeta.avatarPrompt;
                this.syncAvatarUpdate(latestTemplate);
                if (didChange && this.#onAvatarChanged !== null) {
                  void this.#onAvatarChanged(latestTemplate);
                }
              },
            });
          },
        });
        portraitMeta.append(changeAvatarBtn);
        if (!isExistingPlay && isPlay) {
          const hint = doc.createElement(CharacterEditorView.#Tag.Paragraph);
          hint.className = CharacterEditorView.#Css.ItemMeta;
          hint.textContent = CharacterEditorView.#Copy.UnsavedAvatarHint;
          portraitMeta.append(hint);
        } else if (!isExistingLibrary && isLibrary) {
          const hint = doc.createElement(CharacterEditorView.#Tag.Paragraph);
          hint.className = CharacterEditorView.#Css.ItemMeta;
          hint.textContent = CharacterEditorView.#Copy.UnsavedTemplateAvatarHint;
          portraitMeta.append(hint);
        }
      } else {
        const notice = doc.createElement(CharacterEditorView.#Tag.Paragraph);
        notice.className = CharacterEditorView.#Css.ItemMeta;
        notice.textContent = state.sourceTemplateId !== null && state.avatarMeta.hasAvatar
          ? CharacterEditorView.#Copy.BuilderTemplateAvatarNotice
          : CharacterEditorView.#Copy.BuilderNoAvatarNotice;
        portraitMeta.append(notice);
      }

      portraitBar.append(portraitFrame, portraitMeta);
      sectionHost.append(portraitBar);

      if ((isBuilder || isLibrary) && state.aiOpen) {
        const aiPanel = doc.createElement(CharacterEditorView.#Tag.Div);
        aiPanel.className = CharacterEditorView.#Css.AiBar;

        if (isLibrary) {
          const worldSelect = doc.createElement(CharacterEditorView.#Tag.Select);
          worldSelect.id = CharacterEditorView.#Ids.AiWorldSelect;
          worldSelect.className = CharacterEditorView.#Css.FieldControl;
          worldSelect.disabled = isBusy;
          const emptyOpt = doc.createElement(CharacterEditorView.#Tag.Option);
          emptyOpt.value = CharacterEditorView.#Copy.Empty;
          emptyOpt.textContent = CharacterEditorView.#Copy.AiWorldSelectEmpty;
          worldSelect.append(emptyOpt);
          for (const worldItem of state.worldTemplateOptions) {
            const worldOpt = doc.createElement(CharacterEditorView.#Tag.Option);
            worldOpt.value = worldItem.id;
            worldOpt.textContent = worldItem.name || worldItem.id;
            worldSelect.append(worldOpt);
          }
          worldSelect.value = state.aiWorldTemplateId;
          worldSelect.addEventListener(CharacterEditorView.#Event.Change, () => {
            state.aiWorldTemplateId = worldSelect.value;
            const matched = state.worldTemplateOptions.find((entry) => entry.id === state.aiWorldTemplateId) ?? null;
            if (matched !== null) {
              const trimmedName = matched.name.trim();
              const trimmedDesc = matched.description.trim();
              state.aiSettingContext = trimmedDesc.length > CharacterEditorView.#Numbers.Zero
                ? (trimmedName.length > CharacterEditorView.#Numbers.Zero
                  ? `${trimmedName}${CharacterEditorView.#Copy.ColonSpace}${trimmedDesc}`
                  : trimmedDesc)
                : trimmedName;
            }
            this.#renderKeepingFocus(CharacterEditorView.#Ids.AiWorldSelect);
          });
          aiPanel.append(this.#createField(CharacterEditorView.#Copy.AiWorldSelectLabel, worldSelect));

          const contextInput = doc.createElement(CharacterEditorView.#Tag.Textarea);
          contextInput.id = CharacterEditorView.#Ids.AiContextInput;
          contextInput.className = CharacterEditorView.#Css.FieldControl;
          contextInput.rows = CharacterEditorView.#Numbers.AiContextRows;
          contextInput.placeholder = CharacterEditorView.#Copy.AiContextPlaceholder;
          contextInput.value = state.aiSettingContext;
          contextInput.disabled = isBusy;
          contextInput.addEventListener(CharacterEditorView.#Event.Input, () => {
            state.aiSettingContext = contextInput.value;
          });
          aiPanel.append(this.#createField(CharacterEditorView.#Copy.AiContextLabel, contextInput));
        }

        const conceptInput = doc.createElement(CharacterEditorView.#Tag.Input);
        conceptInput.id = CharacterEditorView.#Ids.AiConceptInput;
        conceptInput.type = CharacterEditorView.#Attr.TextType;
        conceptInput.className = CharacterEditorView.#Css.FieldControl;
        conceptInput.placeholder = CharacterEditorView.#Copy.AiConceptPlaceholder;
        conceptInput.value = state.aiConcept;
        conceptInput.disabled = isBusy;
        conceptInput.addEventListener(CharacterEditorView.#Event.Input, () => {
          state.aiConcept = conceptInput.value;
        });
        aiPanel.append(this.#createField(CharacterEditorView.#Copy.AiConceptLabel, conceptInput));

        if (state.aiError.length > CharacterEditorView.#Numbers.Zero) {
          aiPanel.append(
            AlertBanner.build({
              documentRef: doc,
              message: state.aiError,
              className: CharacterEditorView.#Css.AlertDanger,
              isAlertRole: true,
              onDismiss: () => {
                state.aiError = CharacterEditorView.#Copy.Empty;
                this.#renderKeepingFocus();
              },
            }),
          );
        }

        const aiActions = doc.createElement(CharacterEditorView.#Tag.Div);
        aiActions.className = CharacterEditorView.#Css.ActionRowEnd;
        aiActions.append(
          this.#buildButton(CharacterEditorView.#Copy.Cancel, {
            id: CharacterEditorView.#Ids.AiCancelBtn,
            variant: CharacterEditorView.#Variant.Secondary,
            compact: true,
            onClick: () => {
              this.#abortController(this.#aiAbort);
              this.#aiAbort = null;
              state.aiGenerating = false;
              state.aiOpen = false;
              state.aiError = CharacterEditorView.#Copy.Empty;
              this.#renderKeepingFocus(CharacterEditorView.#Ids.AiToggleBtn, { takeFocus: true });
            },
          }),
          this.#buildButton(CharacterEditorView.#Copy.AiGenerateBtn, {
            id: CharacterEditorView.#Ids.AiGenerateBtn,
            variant: CharacterEditorView.#Variant.Primary,
            compact: true,
            busy: state.aiGenerating,
            busyLabel: CharacterEditorView.#Copy.AiGenerating,
            disabled: isBusy && !state.aiGenerating,
            onClick: async () => {
              if (this.#isBusy(state)) {
                return;
              }
              this.#abortController(this.#aiAbort);
              const controller = new AbortController();
              this.#aiAbort = controller;
              const openGen = this.#openGeneration;
              state.aiGenerating = true;
              state.aiError = CharacterEditorView.#Copy.Empty;
              this.#renderKeepingFocus(CharacterEditorView.#Ids.AiGenerateBtn);
              try {
                const scenario = this.#buildScenarioContext(state);
                const genPayload = isPlayer
                  ? {
                      scenario,
                      nameHint: state.values.name.trim(),
                      concept: state.aiConcept.trim(),
                    }
                  : {
                      scenario,
                      concept: state.aiConcept.trim(),
                      tier: state.values.tier,
                    };
                if (isBuilder && !isPlayer) {
                  genPayload.player = state.playerContext;
                  genPayload.existingCast = state.existingCast;
                }
                if (isBuilder && state.builderModelOverride.length > CharacterEditorView.#Numbers.Zero) {
                  genPayload.modelOverride = state.builderModelOverride;
                }
                const generated = isPlayer
                  ? await this.#api.generatePlayer(genPayload, { signal: controller.signal })
                  : await this.#api.generateCharacter(genPayload, { signal: controller.signal });
                if (
                  this.#destroyed ||
                  this.#state !== state ||
                  openGen !== this.#openGeneration ||
                  this.#aiAbort !== controller
                ) {
                  return;
                }
                if (generated !== null && typeof generated === CharacterEditorView.#Type.Object) {
                  if (typeof generated.name === CharacterEditorView.#Type.String && generated.name.trim().length > CharacterEditorView.#Numbers.Zero) {
                    state.values.name = generated.name.trim();
                    if (isLibrary && state.values.label.trim().length === CharacterEditorView.#Numbers.Zero) {
                      state.values.label = generated.name.trim();
                    }
                  }
                  if (isBuilder && !state.slugManuallyEdited) {
                    const rawGeneratedSlug = typeof generated.slug === CharacterEditorView.#Type.String &&
                      generated.slug.trim().length > CharacterEditorView.#Numbers.Zero
                      ? generated.slug.trim()
                      : state.values.name.trim();
                    if (rawGeneratedSlug.length > CharacterEditorView.#Numbers.Zero) {
                      state.values.slug = BuilderDraftState.deduplicateSlug(rawGeneratedSlug, state.takenSlugs);
                    }
                  }
                  if (Array.isArray(generated.aliases)) {
                    state.values.aliasesText = generated.aliases
                      .filter((alias) => typeof alias === CharacterEditorView.#Type.String && alias.trim().length > CharacterEditorView.#Numbers.Zero)
                      .join(CharacterEditorView.#Copy.CommaSpace);
                  }
                  if (Array.isArray(generated.knowledgeDomains)) {
                    const importedDomains = generated.knowledgeDomains
                      .filter((domain) => typeof domain === CharacterEditorView.#Type.String)
                      .map((domain) => domain.trim())
                      .filter((domain) => domain.length > CharacterEditorView.#Numbers.Zero);
                    if (importedDomains.length > CharacterEditorView.#Numbers.Zero) {
                      state.values.knowledgeDomainsText = importedDomains.join(CharacterEditorView.#Copy.CommaSpace);
                    }
                  }
                  if (generated.card !== null && typeof generated.card === CharacterEditorView.#Type.Object) {
                    for (const fieldName of CharacterCardSchema.TemplateTextFieldNames) {
                      if (typeof generated.card[fieldName] === CharacterEditorView.#Type.String) {
                        state.values.card[fieldName] = generated.card[fieldName];
                      }
                    }
                    if (Array.isArray(generated.card.speechExamples)) {
                      state.values.speechExamples = generated.card.speechExamples.filter(
                        (line) => typeof line === CharacterEditorView.#Type.String && line.trim().length > CharacterEditorView.#Numbers.Zero,
                      );
                    }
                  }
                  if (!isPlayer && Array.isArray(generated.lorebookEntries)) {
                    const importedEntries = generated.lorebookEntries
                      .filter((entry) => entry !== null && typeof entry === CharacterEditorView.#Type.Object)
                      .map((entry) => {
                        const kind = typeof entry.kind === CharacterEditorView.#Type.String &&
                          CharacterCardSchema.ValidLorebookKindSet.has(entry.kind)
                          ? entry.kind
                          : CharacterEditorView.#Copy.StatusKind;
                        return {
                          kind,
                          about: kind === CharacterEditorView.#Copy.KnowledgeKind && typeof entry.about === CharacterEditorView.#Type.String
                            ? entry.about
                            : CharacterEditorView.#Copy.Empty,
                          text: typeof entry.text === CharacterEditorView.#Type.String ? entry.text : CharacterEditorView.#Copy.Empty,
                        };
                      })
                      .filter((entry) => entry.text.trim().length > CharacterEditorView.#Numbers.Zero);
                    if (importedEntries.length > CharacterEditorView.#Numbers.Zero) {
                      state.values.lorebookEntries = importedEntries.slice(
                        CharacterEditorView.#Numbers.Zero,
                        CharacterCardSchema.Limits.MaxLorebookEntries,
                      );
                    }
                  }
                  if (!isPlayer && Array.isArray(generated.presetRelationships)) {
                    const importedPresets = BuilderDraftState.normalizePresetRelationships(generated.presetRelationships);
                    if (importedPresets.length > CharacterEditorView.#Numbers.Zero) {
                      state.values.presetRelationships = importedPresets;
                      this.#relationships?.setPresetRelationships(importedPresets);
                    }
                  }
                  this.#setBanner(CharacterEditorView.#Copy.AiGeneratedSuccess, CharacterEditorView.#BannerLevel.Success);
                }
              } catch (aiErr) {
                if (
                  this.#destroyed ||
                  this.#state !== state ||
                  openGen !== this.#openGeneration ||
                  this.#aiAbort !== controller
                ) {
                  return;
                }
                if (aiErr instanceof Error && aiErr.name === CharacterEditorView.#Copy.AbortErrorName) {
                  return;
                }
                state.aiError = ErrorText.of(aiErr);
              } finally {
                if (this.#aiAbort === controller) {
                  this.#aiAbort = null;
                }
                if (!this.#destroyed && this.#state === state && openGen === this.#openGeneration) {
                  state.aiGenerating = false;
                  this.#renderKeepingFocus(CharacterEditorView.#Ids.AiGenerateBtn);
                }
              }
            },
          }),
        );
        aiPanel.append(aiActions);
        sectionHost.append(aiPanel);
      }

      if (isLibrary) {
        const labelInput = doc.createElement(CharacterEditorView.#Tag.Input);
        labelInput.id = CharacterEditorView.#Ids.LabelInput;
        labelInput.type = CharacterEditorView.#Attr.TextType;
        labelInput.className = state.invalidFields.has(CharacterEditorView.#Ids.LabelInput)
          ? `${CharacterEditorView.#Css.FieldControl} ${CharacterEditorView.#Css.Invalid}`
          : CharacterEditorView.#Css.FieldControl;
        labelInput.maxLength = CharacterCardSchema.Limits.MaxLabelLength;
        labelInput.required = true;
        labelInput.setAttribute(CharacterEditorView.#Attr.AriaRequired, CharacterEditorView.#Attr.True);
        if (state.invalidFields.has(CharacterEditorView.#Ids.LabelInput)) {
          labelInput.setAttribute(CharacterEditorView.#Attr.AriaInvalid, CharacterEditorView.#Attr.True);
        }
        labelInput.placeholder = CharacterEditorView.#Copy.LibraryLabelPlaceholder;
        labelInput.value = state.values.label;
        labelInput.disabled = isBusy;
        labelInput.addEventListener(CharacterEditorView.#Event.Input, () => {
          state.values.label = labelInput.value;
          this.#clearInvalidField(CharacterEditorView.#Ids.LabelInput, labelInput);
          this.#syncDirtyIndicator();
        });
        sectionHost.append(this.#createField(CharacterEditorView.#Copy.LibraryLabel, labelInput, { required: true }));
        initialFocusEl = labelInput;
      }

      const identityRow = doc.createElement(CharacterEditorView.#Tag.Div);
      identityRow.className = (isPlay || isBuilder) ? CharacterEditorView.#Css.GridTwo : CharacterEditorView.#Css.FieldGroup;

      const nameInput = doc.createElement(CharacterEditorView.#Tag.Input);
      nameInput.id = CharacterEditorView.#Ids.NameInput;
      nameInput.type = CharacterEditorView.#Attr.TextType;
      nameInput.maxLength = CharacterCardSchema.Limits.MaxNameLength;
      nameInput.required = true;
      nameInput.setAttribute(CharacterEditorView.#Attr.AriaRequired, CharacterEditorView.#Attr.True);
      nameInput.className = state.invalidFields.has(CharacterEditorView.#Ids.NameInput)
        ? `${CharacterEditorView.#Css.FieldControl} ${CharacterEditorView.#Css.Invalid}`
        : CharacterEditorView.#Css.FieldControl;
      if (state.invalidFields.has(CharacterEditorView.#Ids.NameInput)) {
        nameInput.setAttribute(CharacterEditorView.#Attr.AriaInvalid, CharacterEditorView.#Attr.True);
      }
      nameInput.placeholder = CharacterEditorView.#Copy.NamePlaceholder;
      nameInput.value = state.values.name;
      nameInput.disabled = isBusy;
      if (initialFocusEl === null) {
        initialFocusEl = nameInput;
      }

      let slugInput = null;
      if (isPlay || isBuilder) {
        slugInput = doc.createElement(CharacterEditorView.#Tag.Input);
        slugInput.id = CharacterEditorView.#Ids.SlugInput;
        slugInput.type = CharacterEditorView.#Attr.TextType;
        slugInput.maxLength = CharacterCardSchema.Limits.MaxSlugLength;
        slugInput.required = true;
        slugInput.setAttribute(CharacterEditorView.#Attr.AriaRequired, CharacterEditorView.#Attr.True);
        slugInput.pattern = CharacterEditorView.#Copy.SlugPattern;
        slugInput.className = state.invalidFields.has(CharacterEditorView.#Ids.SlugInput)
          ? `${CharacterEditorView.#Css.FieldControl} ${CharacterEditorView.#Css.Invalid}`
          : CharacterEditorView.#Css.FieldControl;
        if (state.invalidFields.has(CharacterEditorView.#Ids.SlugInput)) {
          slugInput.setAttribute(CharacterEditorView.#Attr.AriaInvalid, CharacterEditorView.#Attr.True);
        }
        slugInput.placeholder = CharacterEditorView.#Copy.SlugPlaceholder;
        slugInput.value = state.values.slug;
        slugInput.disabled = isBusy;
        slugInput.addEventListener(CharacterEditorView.#Event.Input, () => {
          state.slugManuallyEdited = true;
          state.values.slug = slugInput.value;
          this.#clearInvalidField(CharacterEditorView.#Ids.SlugInput, slugInput);
          this.#syncDirtyIndicator();
        });
      }

      nameInput.addEventListener(CharacterEditorView.#Event.Input, () => {
        state.values.name = nameInput.value;
        this.#clearInvalidField(CharacterEditorView.#Ids.NameInput, nameInput);
        if (slugInput !== null && !state.slugManuallyEdited) {
          const autoSlug = CharacterEditorView.#autoSlugify(nameInput.value);
          state.values.slug = autoSlug;
          slugInput.value = autoSlug;
        }
        this.#syncDirtyIndicator();
      });

      if (slugInput !== null) {
        identityRow.append(
          this.#createField(CharacterEditorView.#Copy.NameLabel, nameInput, { required: true }),
          this.#createField(CharacterEditorView.#Copy.SlugLabel, slugInput, { required: true }),
        );
        sectionHost.append(identityRow);
      } else {
        sectionHost.append(this.#createField(CharacterEditorView.#Copy.NameLabel, nameInput, { required: true }));
      }

      const aliasesInput = doc.createElement(CharacterEditorView.#Tag.Input);
      aliasesInput.id = CharacterEditorView.#Ids.AliasesInput;
      aliasesInput.type = CharacterEditorView.#Attr.TextType;
      aliasesInput.className = state.invalidFields.has(CharacterEditorView.#Ids.AliasesInput)
        ? `${CharacterEditorView.#Css.FieldControl} ${CharacterEditorView.#Css.Invalid}`
        : CharacterEditorView.#Css.FieldControl;
      if (state.invalidFields.has(CharacterEditorView.#Ids.AliasesInput)) {
        aliasesInput.setAttribute(CharacterEditorView.#Attr.AriaInvalid, CharacterEditorView.#Attr.True);
      }
      aliasesInput.placeholder = CharacterEditorView.#Copy.AliasesPlaceholder;
      aliasesInput.value = state.values.aliasesText;
      aliasesInput.disabled = isBusy;
      aliasesInput.addEventListener(CharacterEditorView.#Event.Input, () => {
        state.values.aliasesText = aliasesInput.value;
        this.#clearInvalidField(CharacterEditorView.#Ids.AliasesInput, aliasesInput);
        this.#syncDirtyIndicator();
      });
      sectionHost.append(this.#createField(CharacterEditorView.#Copy.AliasesLabel, aliasesInput));

      const tierInitialsRow = doc.createElement(CharacterEditorView.#Tag.Div);
      tierInitialsRow.className = CharacterEditorView.#Css.GridTwo;

      if (!isPlayer) {
        const tierSelect = doc.createElement(CharacterEditorView.#Tag.Select);
        tierSelect.id = CharacterEditorView.#Ids.TierSelect;
        tierSelect.className = CharacterEditorView.#Css.FieldControl;
        tierSelect.disabled = isBusy;
        const mainOpt = doc.createElement(CharacterEditorView.#Tag.Option);
        mainOpt.value = CharacterCardSchema.Tier.Main;
        mainOpt.textContent = CharacterEditorView.#Copy.MainTier;
        const recurringOpt = doc.createElement(CharacterEditorView.#Tag.Option);
        recurringOpt.value = CharacterCardSchema.Tier.Recurring;
        recurringOpt.textContent = CharacterEditorView.#Copy.RecurringTier;
        tierSelect.append(mainOpt, recurringOpt);
        tierSelect.value = state.values.tier;
        tierSelect.addEventListener(CharacterEditorView.#Event.Change, () => {
          state.values.tier = tierSelect.value;
          this.#syncDirtyIndicator();
        });
        tierInitialsRow.append(this.#createField(CharacterEditorView.#Copy.TierLabel, tierSelect));
      }

      const initialsInput = doc.createElement(CharacterEditorView.#Tag.Input);
      initialsInput.id = CharacterEditorView.#Ids.InitialsInput;
      initialsInput.type = CharacterEditorView.#Attr.TextType;
      initialsInput.maxLength = CharacterCardSchema.Limits.MaxInitialsLength;
      initialsInput.className = state.invalidFields.has(CharacterEditorView.#Ids.InitialsInput)
        ? `${CharacterEditorView.#Css.FieldControl} ${CharacterEditorView.#Css.Invalid}`
        : CharacterEditorView.#Css.FieldControl;
      if (state.invalidFields.has(CharacterEditorView.#Ids.InitialsInput)) {
        initialsInput.setAttribute(CharacterEditorView.#Attr.AriaInvalid, CharacterEditorView.#Attr.True);
      }
      initialsInput.placeholder = CharacterEditorView.#Copy.InitialsPlaceholder;
      initialsInput.value = state.values.avatarInitials;
      initialsInput.disabled = isBusy;
      initialsInput.addEventListener(CharacterEditorView.#Event.Input, () => {
        state.values.avatarInitials = initialsInput.value;
        this.#clearInvalidField(CharacterEditorView.#Ids.InitialsInput, initialsInput);
        this.#syncDirtyIndicator();
      });
      tierInitialsRow.append(this.#createField(CharacterEditorView.#Copy.InitialsLabel, initialsInput));
      sectionHost.append(tierInitialsRow);

      const tokenGroup = doc.createElement(CharacterEditorView.#Tag.Div);
      tokenGroup.className = CharacterEditorView.#Css.FieldGroup;
      const tokenLabel = doc.createElement(CharacterEditorView.#Tag.Span);
      tokenLabel.className = CharacterEditorView.#Css.FieldLabel;
      tokenLabel.textContent = CharacterEditorView.#Copy.AvatarTokenLabel;
      const tokenPicker = doc.createElement(CharacterEditorView.#Tag.Div);
      tokenPicker.className = CharacterEditorView.#Css.TokenPicker;
      tokenPicker.setAttribute(CharacterEditorView.#Attr.Role, CharacterEditorView.#Attr.RadioGroup);
      tokenPicker.setAttribute(CharacterEditorView.#Attr.AriaLabel, CharacterEditorView.#Copy.AvatarTokenLabel);

      for (const tokenEntry of CharacterCardSchema.AvatarTokens) {
        const isSelected = state.values.avatarToken === tokenEntry.value;
        const optionBtn = doc.createElement(CharacterEditorView.#Tag.Button);
        optionBtn.id = `${CharacterEditorView.#Ids.AvatarTokenPrefix}${tokenEntry.value}`;
        optionBtn.type = CharacterEditorView.#Attr.ButtonType;
        optionBtn.className = isSelected
          ? CharacterEditorView.#Css.TokenOptionActive
          : CharacterEditorView.#Css.TokenOption;
        optionBtn.setAttribute(CharacterEditorView.#Attr.Role, CharacterEditorView.#Attr.Radio);
        optionBtn.setAttribute(
          CharacterEditorView.#Attr.AriaChecked,
          isSelected ? CharacterEditorView.#Attr.True : CharacterEditorView.#Attr.False,
        );
        optionBtn.disabled = isBusy;
        optionBtn.addEventListener(CharacterEditorView.#Event.Click, () => {
          if (!this.#isBusy(state)) {
            state.values.avatarToken = tokenEntry.value;
            this.#renderKeepingFocus(optionBtn.id, { takeFocus: true });
          }
        });
        const swatch = doc.createElement(CharacterEditorView.#Tag.Span);
        swatch.className = `${CharacterEditorView.#Css.AvatarSwatchPrefix}${tokenEntry.value}`;
        swatch.setAttribute(CharacterEditorView.#Attr.AriaHidden, CharacterEditorView.#Attr.True);
        const tokenName = doc.createElement(CharacterEditorView.#Tag.Span);
        tokenName.textContent = tokenEntry.label;
        optionBtn.append(swatch, tokenName);
        tokenPicker.append(optionBtn);
      }
      tokenGroup.append(tokenLabel, tokenPicker);
      sectionHost.append(tokenGroup);

      if (isPlay) {
        const playerLabel = doc.createElement(CharacterEditorView.#Tag.Label);
        playerLabel.className = CharacterEditorView.#Css.CheckboxRow;
        const playerCheckbox = doc.createElement(CharacterEditorView.#Tag.Input);
        playerCheckbox.id = CharacterEditorView.#Ids.PlayerCheckbox;
        playerCheckbox.type = CharacterEditorView.#Attr.CheckboxType;
        playerCheckbox.checked = state.values.isPlayer;
        playerCheckbox.disabled = isBusy;
        playerCheckbox.addEventListener(CharacterEditorView.#Event.Change, () => {
          state.values.isPlayer = playerCheckbox.checked;
          if (!state.values.isPlayer && this.#lorebook === null) {
            this.#lorebook = this.#createLorebook(state.character);
          }
          if (!state.values.isPlayer && this.#relationships === null) {
            this.#relationships = this.#createRelationships(state.character);
          }
          this.#renderKeepingFocus(CharacterEditorView.#Ids.PlayerCheckbox, { takeFocus: true });
        });
        const playerText = doc.createElement(CharacterEditorView.#Tag.Span);
        playerText.textContent = CharacterEditorView.#Copy.PlayerCheckboxLabel;
        playerLabel.append(playerCheckbox, playerText);
        sectionHost.append(playerLabel);

        const modelGroup = doc.createElement(CharacterEditorView.#Tag.Div);
        modelGroup.className = CharacterEditorView.#Css.ModelSlotGroup;
        const modelInput = doc.createElement(CharacterEditorView.#Tag.Input);
        modelInput.id = CharacterEditorView.#Ids.ModelInput;
        modelInput.type = CharacterEditorView.#Attr.TextType;
        modelInput.className = CharacterEditorView.#Css.FieldControl;
        modelInput.value = state.values.modelOverride;
        modelInput.disabled = isBusy;
        modelInput.placeholder = CharacterEditorView.#Copy.ModelOverridePlaceholder;
        modelGroup.append(this.#createField(CharacterEditorView.#Copy.ModelOverrideLabel, modelInput));

        if (state.modelCatalog !== null || state.onRefreshModels !== null) {
          const pickerToolbar = doc.createElement(CharacterEditorView.#Tag.Div);
          pickerToolbar.className = CharacterEditorView.#Css.ActionRowSplit;

          const filterInput = doc.createElement(CharacterEditorView.#Tag.Input);
          filterInput.id = CharacterEditorView.#Ids.ModelFilter;
          filterInput.type = CharacterEditorView.#Attr.SearchType;
          filterInput.className = CharacterEditorView.#Css.FieldControl;
          filterInput.placeholder = CharacterEditorView.#Copy.ModelFilterPlaceholder;
          filterInput.value = state.modelFilter;
          filterInput.disabled = isBusy;

          const modelSelect = doc.createElement(CharacterEditorView.#Tag.Select);
          modelSelect.id = CharacterEditorView.#Ids.ModelPicker;
          modelSelect.className = CharacterEditorView.#Css.ModelPickerSelect;
          modelSelect.setAttribute(CharacterEditorView.#Attr.AriaLabel, CharacterEditorView.#Copy.ModelQuickPickLabel);
          modelSelect.disabled = isBusy;
          ModelCatalogView.populateSelect({
            documentRef: doc,
            selectElement: modelSelect,
            catalog: state.modelCatalog,
            currentValue: state.values.modelOverride,
            filterQuery: state.modelFilter,
            emptyOptionText: CharacterEditorView.#Copy.TierDefaultPlaceholder,
            hiddenOptionText: ModelCatalogView.SelectPlaceholder,
          });

          if (state.onRefreshModels !== null) {
            pickerToolbar.append(
              filterInput,
              this.#buildButton(
                state.modelCatalogLoading ? ModelCatalogView.RefreshBusyLabel : ModelCatalogView.RefreshLabel,
                {
                  id: CharacterEditorView.#Ids.RefreshModels,
                  variant: CharacterEditorView.#Variant.Secondary,
                  compact: true,
                  busy: state.modelCatalogLoading,
                  disabled: isBusy,
                  onClick: () => {
                    state.refreshFocusPending = true;
                    return state.onRefreshModels();
                  },
                },
              ),
            );
          } else {
            pickerToolbar.append(filterInput);
          }

          filterInput.addEventListener(CharacterEditorView.#Event.Input, () => {
            state.modelFilter = filterInput.value;
            ModelCatalogView.populateSelect({
              documentRef: doc,
              selectElement: modelSelect,
              catalog: state.modelCatalog,
              currentValue: state.values.modelOverride,
              filterQuery: state.modelFilter,
              emptyOptionText: CharacterEditorView.#Copy.TierDefaultPlaceholder,
              hiddenOptionText: ModelCatalogView.SelectPlaceholder,
            });
          });
          modelInput.addEventListener(CharacterEditorView.#Event.Input, () => {
            state.values.modelOverride = modelInput.value;
            ModelCatalogView.populateSelect({
              documentRef: doc,
              selectElement: modelSelect,
              catalog: state.modelCatalog,
              currentValue: state.values.modelOverride,
              filterQuery: state.modelFilter,
              emptyOptionText: CharacterEditorView.#Copy.TierDefaultPlaceholder,
              hiddenOptionText: ModelCatalogView.SelectPlaceholder,
            });
            this.#syncDirtyIndicator();
          });
          modelSelect.addEventListener(CharacterEditorView.#Event.Change, () => {
            state.values.modelOverride = modelSelect.value;
            modelInput.value = modelSelect.value;
            this.#syncDirtyIndicator();
          });
          modelGroup.append(pickerToolbar, modelSelect);

          const catalogStatusText = ModelCatalogView.statusText(state.modelCatalog, state.modelCatalogLoading);
          if (catalogStatusText.length > CharacterEditorView.#Numbers.Zero) {
            const statusLine = doc.createElement(CharacterEditorView.#Tag.Div);
            statusLine.className = CharacterEditorView.#Css.ItemMeta;
            statusLine.textContent = catalogStatusText;
            modelGroup.append(statusLine);
          }
          if (state.modelCatalogError.length > CharacterEditorView.#Numbers.Zero) {
            modelGroup.append(
              AlertBanner.build({
                documentRef: doc,
                message: state.modelCatalogError,
                className: CharacterEditorView.#Css.AlertDanger,
                isAlertRole: true,
                onDismiss: () => {
                  state.modelCatalogError = CharacterEditorView.#Copy.Empty;
                  this.#renderKeepingFocus();
                },
              }),
            );
          }
          if (
            typeof state.modelCatalog?.warning === CharacterEditorView.#Type.String &&
            state.modelCatalog.warning.length > CharacterEditorView.#Numbers.Zero &&
            state.modelCatalog.warning !== state.dismissedCatalogWarning
          ) {
            modelGroup.append(
              AlertBanner.build({
                documentRef: doc,
                message: state.modelCatalog.warning,
                className: CharacterEditorView.#Css.AlertWarning,
                onDismiss: () => {
                  state.dismissedCatalogWarning = state.modelCatalog.warning;
                  this.#renderKeepingFocus();
                },
              }),
            );
          }
        } else {
          modelInput.addEventListener(CharacterEditorView.#Event.Input, () => {
            state.values.modelOverride = modelInput.value;
            this.#syncDirtyIndicator();
          });
        }
        sectionHost.append(modelGroup);
      }

      if (isBuilder && !isPlayer) {
        const presentLabel = doc.createElement(CharacterEditorView.#Tag.Label);
        presentLabel.className = CharacterEditorView.#Css.CheckboxRow;
        const presentCheckbox = doc.createElement(CharacterEditorView.#Tag.Input);
        presentCheckbox.id = CharacterEditorView.#Ids.PresentCheckbox;
        presentCheckbox.type = CharacterEditorView.#Attr.CheckboxType;
        presentCheckbox.checked = state.values.presentAtOpening;
        presentCheckbox.disabled = isBusy;
        presentCheckbox.addEventListener(CharacterEditorView.#Event.Change, () => {
          state.values.presentAtOpening = presentCheckbox.checked;
          this.#syncDirtyIndicator();
        });
        const presentText = doc.createElement(CharacterEditorView.#Tag.Span);
        presentText.textContent = CharacterEditorView.#Copy.PresentAtOpeningLabel;
        presentLabel.append(presentCheckbox, presentText);
        sectionHost.append(presentLabel);
      }

      const canSaveToLibrary = (isExistingPlay && typeof this.#api.saveCharacterToLibrary === CharacterEditorView.#Type.Function) ||
        (isBuilder && typeof this.#api.createCharacterTemplate === CharacterEditorView.#Type.Function);
      if (canSaveToLibrary) {
        if (state.savedLibraryNotice !== null) {
          const noticeRow = doc.createElement(CharacterEditorView.#Tag.Div);
          noticeRow.className = CharacterEditorView.#Css.SaveLibrarySuccessRow;
          noticeRow.append(
            AlertBanner.build({
              documentRef: doc,
              message: `${CharacterEditorView.#Copy.SaveLibrarySuccessPrefix}${state.savedLibraryNotice.label}${CharacterEditorView.#Copy.SaveLibrarySuccessSuffix}`,
              className: CharacterEditorView.#Css.AlertSuccess,
              onDismiss: () => {
                state.savedLibraryNotice = null;
                this.#renderKeepingFocus();
              },
            }),
          );
          if (this.#onOpenLibrary !== null) {
            const noticeTab = state.savedLibraryNotice.tab;
            const noticeTemplateId = state.savedLibraryNotice.templateId;
            noticeRow.append(
              this.#buildButton(CharacterEditorView.#Copy.OpenLibrary, {
                id: CharacterEditorView.#Ids.OpenLibraryBtn,
                variant: CharacterEditorView.#Variant.Secondary,
                compact: true,
                disabled: isBusy,
                onClick: () => {
                  if (this.#isBusy(state)) {
                    return;
                  }
                  this.requestDiscardIfDirty(() => {
                    this.close();
                    this.#onOpenLibrary({
                      tab: noticeTab,
                      characterTemplateId: noticeTemplateId,
                    });
                  });
                },
              }),
            );
          }
          sectionHost.append(noticeRow);
        }

        if (!state.saveLibraryOpen) {
          const saveLibRow = doc.createElement(CharacterEditorView.#Tag.Div);
          saveLibRow.className = CharacterEditorView.#Css.ActionRowEnd;
          saveLibRow.append(
            this.#buildButton(CharacterEditorView.#Copy.SaveToLibrary, {
              id: CharacterEditorView.#Ids.SaveLibraryToggle,
              variant: CharacterEditorView.#Variant.Secondary,
              compact: true,
              disabled: isBusy,
              onClick: () => {
                if (this.#isBusy(state)) {
                  return;
                }
                const cleanName = CharacterEditorView.#sanitizeLibraryText(state.values.name);
                const cleanTitle = CharacterEditorView.#sanitizeLibraryText(state.campaignTitle);
                const rawDefault = cleanTitle.length > CharacterEditorView.#Numbers.Zero
                  ? `${cleanName}${CharacterEditorView.#Copy.ParenOpen}${cleanTitle}${CharacterEditorView.#Copy.ParenClose}`
                  : cleanName;
                state.saveLibraryOpen = true;
                state.saveLibraryLabel = Array.from(rawDefault)
                  .slice(CharacterEditorView.#Numbers.Zero, CharacterCardSchema.Limits.MaxLabelLength)
                  .join(CharacterEditorView.#Copy.Empty)
                  .trim();
                state.saveLibraryError = CharacterEditorView.#Copy.Empty;
                state.saveLibraryInvalid = false;
                state.savedLibraryNotice = null;
                this.#renderKeepingFocus(CharacterEditorView.#Ids.SaveLibraryLabel, { takeFocus: true });
              },
            }),
          );
          sectionHost.append(saveLibRow);
        } else {
          const saveLibForm = doc.createElement(CharacterEditorView.#Tag.Form);
          saveLibForm.id = CharacterEditorView.#Ids.SaveLibraryForm;
          saveLibForm.className = CharacterEditorView.#Css.SaveLibraryForm;
          saveLibForm.noValidate = true;

          const libLabelInput = doc.createElement(CharacterEditorView.#Tag.Input);
          libLabelInput.id = CharacterEditorView.#Ids.SaveLibraryLabel;
          libLabelInput.type = CharacterEditorView.#Attr.TextType;
          libLabelInput.className = state.saveLibraryInvalid
            ? `${CharacterEditorView.#Css.FieldControl} ${CharacterEditorView.#Css.Invalid}`
            : CharacterEditorView.#Css.FieldControl;
          libLabelInput.maxLength = CharacterCardSchema.Limits.MaxLabelLength;
          libLabelInput.required = true;
          libLabelInput.setAttribute(CharacterEditorView.#Attr.AriaRequired, CharacterEditorView.#Attr.True);
          if (state.saveLibraryInvalid) {
            libLabelInput.setAttribute(CharacterEditorView.#Attr.AriaInvalid, CharacterEditorView.#Attr.True);
          }
          libLabelInput.placeholder = CharacterEditorView.#Copy.SaveLibraryPlaceholder;
          libLabelInput.value = state.saveLibraryLabel;
          libLabelInput.disabled = state.saveLibraryBusy;
          libLabelInput.addEventListener(CharacterEditorView.#Event.Input, () => {
            state.saveLibraryLabel = libLabelInput.value;
            state.saveLibraryInvalid = false;
            libLabelInput.removeAttribute(CharacterEditorView.#Attr.AriaInvalid);
            libLabelInput.classList.remove(CharacterEditorView.#Css.Invalid);
          });
          saveLibForm.append(this.#createField(CharacterEditorView.#Copy.SaveLibraryLabel, libLabelInput, { required: true }));

          if (state.saveLibraryError.length > CharacterEditorView.#Numbers.Zero) {
            saveLibForm.append(
              AlertBanner.build({
                documentRef: doc,
                message: state.saveLibraryError,
                className: CharacterEditorView.#Css.AlertDanger,
                isAlertRole: true,
                onDismiss: () => {
                  state.saveLibraryError = CharacterEditorView.#Copy.Empty;
                  this.#renderKeepingFocus();
                },
              }),
            );
          }

          const saveLibActions = doc.createElement(CharacterEditorView.#Tag.Div);
          saveLibActions.className = CharacterEditorView.#Css.ActionRowEnd;
          saveLibActions.append(
            this.#buildButton(CharacterEditorView.#Copy.Cancel, {
              id: CharacterEditorView.#Ids.SaveLibraryCancel,
              variant: CharacterEditorView.#Variant.Secondary,
              compact: true,
              disabled: state.saveLibraryBusy,
              onClick: () => {
                if (state.saveLibraryBusy) {
                  return;
                }
                state.saveLibraryOpen = false;
                state.saveLibraryLabel = CharacterEditorView.#Copy.Empty;
                state.saveLibraryError = CharacterEditorView.#Copy.Empty;
                state.saveLibraryInvalid = false;
                this.#renderKeepingFocus(CharacterEditorView.#Ids.SaveLibraryToggle, { takeFocus: true });
              },
            }),
            this.#buildButton(CharacterEditorView.#Copy.Save, {
              id: CharacterEditorView.#Ids.SaveLibrarySubmit,
              variant: CharacterEditorView.#Variant.Primary,
              compact: true,
              type: CharacterEditorView.#Attr.SubmitType,
              busy: state.saveLibraryBusy,
              busyLabel: CharacterEditorView.#Copy.Saving,
            }),
          );
          saveLibForm.append(saveLibActions);

          saveLibForm.addEventListener(CharacterEditorView.#Event.Submit, async (event) => {
            event.preventDefault();
            if (state.saveLibraryBusy) {
              return;
            }
            const labelCheck = this.#validateSingleLine(state.saveLibraryLabel, {
              required: true,
              maxLength: CharacterCardSchema.Limits.MaxLabelLength,
              requiredError: CharacterEditorView.#Errors.LabelRequired,
              tooLongError: CharacterEditorView.#Errors.LabelTooLong,
              forbiddenError: CharacterEditorView.#Errors.LabelForbidden,
            });
            if (labelCheck.error !== null) {
              state.saveLibraryInvalid = true;
              state.saveLibraryError = labelCheck.error;
              this.#renderKeepingFocus(CharacterEditorView.#Ids.SaveLibraryLabel, { takeFocus: true });
              return;
            }
            const builderDomainsCheck = isExistingPlay
              ? null
              : GlossaryTab.parseKnowledgeDomains(state.values.knowledgeDomainsText);
            if (builderDomainsCheck !== null && builderDomainsCheck.error !== null) {
              state.saveLibraryInvalid = false;
              state.saveLibraryError = builderDomainsCheck.error;
              this.#renderKeepingFocus(CharacterEditorView.#Ids.SaveLibrarySubmit, { takeFocus: true });
              return;
            }
            this.#abortController(this.#saveLibraryAbort);
            const controller = new AbortController();
            this.#saveLibraryAbort = controller;
            const openGen = this.#openGeneration;
            state.saveLibraryBusy = true;
            state.saveLibraryInvalid = false;
            state.saveLibraryError = CharacterEditorView.#Copy.Empty;
            this.#renderKeepingFocus(CharacterEditorView.#Ids.SaveLibrarySubmit);
            try {
              let response;
              if (isExistingPlay) {
                response = await this.#api.saveCharacterToLibrary(
                  state.campaignId,
                  state.character.id,
                  { label: labelCheck.value },
                  { signal: controller.signal },
                );
              } else {
                const role = isPlayer ? CharacterCardSchema.Role.Player : CharacterCardSchema.Role.Cast;
                const cleanName = state.values.name.trim();
                const cardPayload = {};
                for (const fieldName of CharacterCardSchema.TemplateTextFieldNames) {
                  cardPayload[fieldName] = state.values.card[fieldName].trim();
                }
                cardPayload.speechExamples = state.values.speechExamples
                  .map((line) => line.trim())
                  .filter((line) => line.length > CharacterEditorView.#Numbers.Zero);
                const templatePayload = {
                  role,
                  label: labelCheck.value,
                  name: cleanName,
                  slug: state.values.slug.trim().length > CharacterEditorView.#Numbers.Zero
                    ? state.values.slug.trim().toLowerCase()
                    : CharacterEditorView.#autoSlugify(cleanName),
                  aliases: state.values.aliasesText
                    .split(CharacterEditorView.#Copy.Comma)
                    .map((entry) => entry.trim())
                    .filter((entry) => entry.length > CharacterEditorView.#Numbers.Zero),
                  knowledgeDomains: builderDomainsCheck.domains,
                  tier: isPlayer ? CharacterCardSchema.Tier.Main : state.values.tier,
                  card: cardPayload,
                  avatarToken: state.values.avatarToken,
                };
                const cleanInitials = state.values.avatarInitials.trim();
                if (cleanInitials.length > CharacterEditorView.#Numbers.Zero) {
                  templatePayload.avatarInitials = cleanInitials;
                }
                if (!isPlayer) {
                  templatePayload.lorebookEntries = BuilderDraftState.mapLorebookEntries(state.values.lorebookEntries);
                  templatePayload.presetRelationships = BuilderDraftState.mapPresetRelationships(
                    state.values.presetRelationships,
                  );
                }
                response = await this.#api.createCharacterTemplate(templatePayload, { signal: controller.signal });
              }
              if (
                this.#destroyed ||
                this.#state !== state ||
                openGen !== this.#openGeneration ||
                this.#saveLibraryAbort !== controller
              ) {
                return;
              }
              const savedTemplate = response?.characterTemplate ?? response ?? null;
              const resolvedRole = typeof savedTemplate?.role === CharacterEditorView.#Type.String
                ? savedTemplate.role
                : (isPlayer ? CharacterCardSchema.Role.Player : CharacterCardSchema.Role.Cast);
              const targetTab = resolvedRole === CharacterCardSchema.Role.Player
                ? CharacterEditorView.#Copy.PlayerLibraryTab
                : CharacterEditorView.#Copy.CastLibraryTab;
              state.saveLibraryBusy = false;
              state.saveLibraryOpen = false;
              state.saveLibraryLabel = CharacterEditorView.#Copy.Empty;
              state.savedLibraryNotice = {
                label: typeof savedTemplate?.label === CharacterEditorView.#Type.String &&
                  savedTemplate.label.length > CharacterEditorView.#Numbers.Zero
                  ? savedTemplate.label
                  : labelCheck.value,
                templateId: typeof savedTemplate?.id === CharacterEditorView.#Type.String ? savedTemplate.id : null,
                tab: targetTab,
              };
              this.#renderKeepingFocus(CharacterEditorView.#Ids.SaveLibraryToggle, { takeFocus: true });
            } catch (saveLibErr) {
              if (
                this.#destroyed ||
                this.#state !== state ||
                openGen !== this.#openGeneration ||
                this.#saveLibraryAbort !== controller
              ) {
                return;
              }
              if (saveLibErr instanceof Error && saveLibErr.name === CharacterEditorView.#Copy.AbortErrorName) {
                return;
              }
              state.saveLibraryBusy = false;
              state.saveLibraryError = ErrorText.of(saveLibErr);
              this.#renderKeepingFocus(CharacterEditorView.#Ids.SaveLibraryLabel, { takeFocus: true });
            } finally {
              if (this.#saveLibraryAbort === controller) {
                this.#saveLibraryAbort = null;
              }
            }
          });
          sectionHost.append(saveLibForm);
        }
      }
    } else if (state.activeSection === CharacterEditorView.Section.Lorebook) {
      if (isPlay) {
        if (this.#lorebook !== null) {
          sectionHost.append(this.#lorebook.build());
        }
      } else {
        const loreHeader = doc.createElement(CharacterEditorView.#Tag.Div);
        loreHeader.className = CharacterEditorView.#Css.SectionHeader;
        const loreTitle = doc.createElement(CharacterEditorView.#Tag.HeadingThree);
        loreTitle.className = CharacterEditorView.#Css.SectionTitle;
        loreTitle.textContent = CharacterEditorView.#SectionLabels[CharacterEditorView.Section.Lorebook];
        loreHeader.append(
          loreTitle,
          this.#buildButton(CharacterEditorView.#Copy.AddLorebookEntry, {
            id: CharacterEditorView.#Ids.AddLorebookBtn,
            variant: CharacterEditorView.#Variant.Secondary,
            compact: true,
            disabled: isBusy || state.values.lorebookEntries.length >= CharacterCardSchema.Limits.MaxLorebookEntries,
            onClick: () => {
              if (state.values.lorebookEntries.length >= CharacterCardSchema.Limits.MaxLorebookEntries) {
                return;
              }
              const nextIndex = state.values.lorebookEntries.length;
              state.values.lorebookEntries.push({
                kind: CharacterEditorView.#Copy.StatusKind,
                about: CharacterEditorView.#Copy.Empty,
                text: CharacterEditorView.#Copy.Empty,
              });
              this.#renderKeepingFocus(`${CharacterEditorView.#Ids.LorebookTextPrefix}${nextIndex}`, { takeFocus: true });
            },
          }),
        );
        sectionHost.append(loreHeader);

        if (state.values.lorebookEntries.length === CharacterEditorView.#Numbers.Zero) {
          const emptyNote = doc.createElement(CharacterEditorView.#Tag.Paragraph);
          emptyNote.className = CharacterEditorView.#Css.ItemMeta;
          emptyNote.textContent = CharacterEditorView.#Copy.NoLorebookEntries;
          sectionHost.append(emptyNote);
        } else {
          const listEl = doc.createElement(CharacterEditorView.#Tag.Div);
          listEl.className = CharacterEditorView.#Css.LorebookList;
          for (let index = CharacterEditorView.#Numbers.Zero; index < state.values.lorebookEntries.length; index += CharacterEditorView.#Numbers.One) {
            const entry = state.values.lorebookEntries[index];
            const row = doc.createElement(CharacterEditorView.#Tag.Div);
            row.className = CharacterEditorView.#Css.LorebookRow;

            const rowHead = doc.createElement(CharacterEditorView.#Tag.Div);
            rowHead.className = CharacterEditorView.#Css.LorebookHead;

            const kindSelect = doc.createElement(CharacterEditorView.#Tag.Select);
            kindSelect.id = `${CharacterEditorView.#Ids.LorebookKindPrefix}${index}`;
            kindSelect.className = CharacterEditorView.#Css.FieldControl;
            kindSelect.disabled = isBusy;
            for (const kindOpt of CharacterCardSchema.LorebookKinds) {
              const opt = doc.createElement(CharacterEditorView.#Tag.Option);
              opt.value = kindOpt.value;
              opt.textContent = kindOpt.label;
              kindSelect.append(opt);
            }
            kindSelect.value = entry.kind;
            kindSelect.addEventListener(CharacterEditorView.#Event.Change, () => {
              entry.kind = kindSelect.value;
              if (entry.kind !== CharacterEditorView.#Copy.KnowledgeKind) {
                entry.about = CharacterEditorView.#Copy.Empty;
              }
              this.#renderKeepingFocus(kindSelect.id);
            });
            rowHead.append(
              this.#createField(CharacterEditorView.#Copy.LorebookKindLabel, kindSelect),
              this.#buildButton(CharacterEditorView.#Copy.Remove, {
                id: `${CharacterEditorView.#Ids.LorebookRemovePrefix}${index}`,
                variant: CharacterEditorView.#Variant.Ghost,
                compact: true,
                disabled: isBusy,
                onClick: () => {
                  state.values.lorebookEntries.splice(index, CharacterEditorView.#Numbers.One);
                  this.#renderKeepingFocus(CharacterEditorView.#Ids.AddLorebookBtn, { takeFocus: true });
                },
              }),
            );
            row.append(rowHead);

            if (entry.kind === CharacterEditorView.#Copy.KnowledgeKind) {
              const aboutId = `${CharacterEditorView.#Ids.LorebookAboutPrefix}${index}`;
              const aboutInput = doc.createElement(CharacterEditorView.#Tag.Input);
              aboutInput.id = aboutId;
              aboutInput.type = CharacterEditorView.#Attr.TextType;
              aboutInput.maxLength = CharacterCardSchema.Limits.MaxLorebookAboutLength;
              aboutInput.className = state.invalidFields.has(aboutId)
                ? `${CharacterEditorView.#Css.FieldControl} ${CharacterEditorView.#Css.Invalid}`
                : CharacterEditorView.#Css.FieldControl;
              if (state.invalidFields.has(aboutId)) {
                aboutInput.setAttribute(CharacterEditorView.#Attr.AriaInvalid, CharacterEditorView.#Attr.True);
              }
              aboutInput.placeholder = CharacterEditorView.#Copy.LorebookTopicPlaceholder;
              aboutInput.value = entry.about;
              aboutInput.disabled = isBusy;
              aboutInput.addEventListener(CharacterEditorView.#Event.Input, () => {
                entry.about = aboutInput.value;
                this.#clearInvalidField(aboutId, aboutInput);
                this.#syncDirtyIndicator();
              });
              row.append(this.#createField(CharacterEditorView.#Copy.LorebookTopicLabel, aboutInput));
            }

            const textId = `${CharacterEditorView.#Ids.LorebookTextPrefix}${index}`;
            const textInput = doc.createElement(CharacterEditorView.#Tag.Input);
            textInput.id = textId;
            textInput.type = CharacterEditorView.#Attr.TextType;
            textInput.maxLength = CharacterCardSchema.Limits.MaxLorebookTextLength;
            textInput.required = true;
            textInput.setAttribute(CharacterEditorView.#Attr.AriaRequired, CharacterEditorView.#Attr.True);
            textInput.className = state.invalidFields.has(textId)
              ? `${CharacterEditorView.#Css.FieldControl} ${CharacterEditorView.#Css.Invalid}`
              : CharacterEditorView.#Css.FieldControl;
            if (state.invalidFields.has(textId)) {
              textInput.setAttribute(CharacterEditorView.#Attr.AriaInvalid, CharacterEditorView.#Attr.True);
            }
            textInput.placeholder = CharacterEditorView.#Copy.LorebookTextPlaceholder;
            textInput.value = entry.text;
            textInput.disabled = isBusy;
            textInput.addEventListener(CharacterEditorView.#Event.Input, () => {
              entry.text = textInput.value;
              this.#clearInvalidField(textId, textInput);
              this.#syncDirtyIndicator();
            });
            row.append(this.#createField(CharacterEditorView.#Copy.LorebookTextLabel, textInput, { required: true }));
            listEl.append(row);
          }
          sectionHost.append(listEl);
        }
      }
    } else if (state.activeSection === CharacterEditorView.Section.Relationships) {
      if (this.#relationships !== null) {
        if (!isPlay) {
          this.#relationships.setDisabled(isBusy);
        }
        sectionHost.append(this.#relationships.build());
      }
    } else if (state.activeSection === CharacterEditorView.Section.Appearance) {
      const heading = doc.createElement(CharacterEditorView.#Tag.HeadingThree);
      heading.className = CharacterEditorView.#Css.SectionTitle;
      heading.textContent = CharacterEditorView.#SectionLabels[CharacterEditorView.Section.Appearance];
      sectionHost.append(heading);

      this.#appendSchemaFields(sectionHost, state, CharacterEditorView.Section.Appearance, isBusy);

      if (isPlay) {
        const currentCharId = state.character?.id ?? null;
        const castKnowers = state.castCharacters.filter(
          (member) =>
            member !== null &&
            typeof member === CharacterEditorView.#Type.Object &&
            member.archived !== true &&
            typeof member.id === CharacterEditorView.#Type.String &&
            member.id.length > CharacterEditorView.#Numbers.Zero &&
            member.id !== currentCharId,
        );
        const activeKnowerIds = new Set(castKnowers.map((member) => member.id));
        const staleKnowers = state.values.hiddenFeaturesKnownBy
          .filter((knowerId) => !activeKnowerIds.has(knowerId))
          .map((staleId) => ({
            id: staleId,
            label: `${staleId}${CharacterEditorView.#Copy.RemovedKnowerSuffix}`,
          }));
        const knowerChoices = [
          ...castKnowers.map((member) => ({
            id: member.id,
            label: typeof member.name === CharacterEditorView.#Type.String && member.name.trim().length > CharacterEditorView.#Numbers.Zero
              ? member.name
              : member.id,
          })),
          ...staleKnowers,
        ];
        if (knowerChoices.length > CharacterEditorView.#Numbers.Zero) {
          sectionHost.append(
            this.#buildCheckboxGroupField({
              labelText: CharacterEditorView.#Copy.HiddenFeaturesKnownByLabel,
              idPrefix: CharacterEditorView.#Ids.HiddenKnownByPrefix,
              choices: knowerChoices,
              selectedIds: state.values.hiddenFeaturesKnownBy,
              disabled: isBusy,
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
                this.#syncDirtyIndicator();
              },
            }),
          );
        }
      }
    } else if (state.activeSection === CharacterEditorView.Section.Personality) {
      const heading = doc.createElement(CharacterEditorView.#Tag.HeadingThree);
      heading.className = CharacterEditorView.#Css.SectionTitle;
      heading.textContent = CharacterEditorView.#SectionLabels[CharacterEditorView.Section.Personality];
      sectionHost.append(heading);

      this.#appendSchemaFields(sectionHost, state, CharacterEditorView.Section.Personality, isBusy);

      const isBuilderPlayer = isBuilder && isPlayer;
      if (!isBuilderPlayer) {
        const voiceHeading = doc.createElement(CharacterEditorView.#Tag.HeadingFour);
        voiceHeading.className = CharacterEditorView.#Css.SectionTitle;
        voiceHeading.textContent = CharacterEditorView.#Copy.VoiceHeading;
        sectionHost.append(voiceHeading);

        this.#appendSchemaFields(sectionHost, state, CharacterEditorView.#Copy.VoiceSectionKey, isBusy);

        const examplesGroup = doc.createElement(CharacterEditorView.#Tag.Div);
        examplesGroup.className = CharacterEditorView.#Css.FieldGroup;
        const examplesHeader = doc.createElement(CharacterEditorView.#Tag.Div);
        examplesHeader.className = CharacterEditorView.#Css.FieldHeader;
        const examplesLabel = doc.createElement(CharacterEditorView.#Tag.Span);
        examplesLabel.className = CharacterEditorView.#Css.FieldLabel;
        examplesLabel.textContent = CharacterEditorView.#Copy.SpeechExamplesTitle;
        examplesHeader.append(examplesLabel);
        if (isBuilder || isLibrary) {
          const regenBtnId = `${CharacterEditorView.#Ids.RegenBtnPrefix}${CharacterEditorView.#Copy.SpeechExampleField}`;
          examplesHeader.append(
            this.#buildButton(CharacterEditorView.#Copy.AiRegenBtn, {
              id: regenBtnId,
              variant: CharacterEditorView.#Variant.Ghost,
              compact: true,
              busy: state.regenBusyField === CharacterEditorView.#Copy.SpeechExampleField,
              busyLabel: CharacterEditorView.#Copy.AiRegenerating,
              disabled: isBusy && state.regenBusyField !== CharacterEditorView.#Copy.SpeechExampleField,
              onClick: () => this.#regenerateField(
                CharacterEditorView.#Copy.SpeechExampleField,
                CharacterEditorView.#Copy.SpeechExamplesTitle,
                regenBtnId,
              ),
            }),
          );
        }
        examplesGroup.append(examplesHeader);

        for (let index = CharacterEditorView.#Numbers.Zero; index < state.values.speechExamples.length; index += CharacterEditorView.#Numbers.One) {
          const exampleText = state.values.speechExamples[index];
          const exampleRow = doc.createElement(CharacterEditorView.#Tag.Div);
          exampleRow.className = CharacterEditorView.#Css.ExampleRow;
          const exampleInput = doc.createElement(CharacterEditorView.#Tag.Input);
          exampleInput.id = `${CharacterEditorView.#Ids.ExampleInputPrefix}${index}`;
          exampleInput.type = CharacterEditorView.#Attr.TextType;
          exampleInput.className = CharacterEditorView.#Css.FieldControl;
          exampleInput.value = exampleText;
          exampleInput.disabled = isBusy;
          exampleInput.setAttribute(
            CharacterEditorView.#Attr.AriaLabel,
            `${CharacterEditorView.#Copy.SpeechExampleAriaPrefix}${index + CharacterEditorView.#Numbers.One}`,
          );
          exampleInput.addEventListener(CharacterEditorView.#Event.Input, () => {
            state.values.speechExamples[index] = exampleInput.value;
            this.#syncDirtyIndicator();
          });
          const removeBtn = this.#buildButton(CharacterEditorView.#Copy.Remove, {
            id: `${CharacterEditorView.#Ids.ExampleRemovePrefix}${index}`,
            variant: CharacterEditorView.#Variant.Secondary,
            compact: true,
            disabled: isBusy,
            onClick: () => {
              state.values.speechExamples.splice(index, CharacterEditorView.#Numbers.One);
              const nextFocusId = index > CharacterEditorView.#Numbers.Zero
                ? `${CharacterEditorView.#Ids.ExampleRemovePrefix}${index - CharacterEditorView.#Numbers.One}`
                : CharacterEditorView.#Ids.ExampleAddBtn;
              this.#renderKeepingFocus(nextFocusId, { takeFocus: true });
            },
          });
          exampleRow.append(exampleInput, removeBtn);
          examplesGroup.append(exampleRow);
        }
        examplesGroup.append(
          this.#buildButton(CharacterEditorView.#Copy.AddExampleLabel, {
            id: CharacterEditorView.#Ids.ExampleAddBtn,
            variant: CharacterEditorView.#Variant.Secondary,
            compact: true,
            disabled: isBusy,
            onClick: () => {
              state.values.speechExamples.push(CharacterEditorView.#Copy.Empty);
              const newInputId = `${CharacterEditorView.#Ids.ExampleInputPrefix}${state.values.speechExamples.length - CharacterEditorView.#Numbers.One}`;
              this.#renderKeepingFocus(newInputId, { takeFocus: true });
            },
          }),
        );
        sectionHost.append(examplesGroup);
      }
    } else if (state.activeSection === CharacterEditorView.Section.Role) {
      const heading = doc.createElement(CharacterEditorView.#Tag.HeadingThree);
      heading.className = CharacterEditorView.#Css.SectionTitle;
      heading.textContent = CharacterEditorView.#SectionLabels[CharacterEditorView.Section.Role];
      sectionHost.append(heading);

      this.#appendSchemaFields(sectionHost, state, CharacterEditorView.Section.Role, isBusy);

      const domainHintTrackers = [];
      const domainsInput = doc.createElement(CharacterEditorView.#Tag.Input);
      domainsInput.id = CharacterEditorView.#Ids.KnowledgeDomainsInput;
      domainsInput.type = CharacterEditorView.#Attr.TextType;
      domainsInput.className = state.invalidFields.has(CharacterEditorView.#Ids.KnowledgeDomainsInput)
        ? `${CharacterEditorView.#Css.FieldControl} ${CharacterEditorView.#Css.Invalid}`
        : CharacterEditorView.#Css.FieldControl;
      if (state.invalidFields.has(CharacterEditorView.#Ids.KnowledgeDomainsInput)) {
        domainsInput.setAttribute(CharacterEditorView.#Attr.AriaInvalid, CharacterEditorView.#Attr.True);
      }
      domainsInput.value = state.values.knowledgeDomainsText;
      domainsInput.disabled = isBusy;
      domainsInput.placeholder = CharacterEditorView.#Copy.KnowledgeDomainsPlaceholder;
      domainsInput.addEventListener(CharacterEditorView.#Event.Input, () => {
        state.values.knowledgeDomainsText = domainsInput.value;
        this.#clearInvalidField(CharacterEditorView.#Ids.KnowledgeDomainsInput, domainsInput);
        const liveDomains = new Set(GlossaryTab.parseKnowledgeDomains(state.values.knowledgeDomainsText).domains);
        for (const tracker of domainHintTrackers) {
          const matched = tracker.domains.some((domain) => liveDomains.has(domain));
          tracker.hintEl.className = matched
            ? CharacterEditorView.#Css.KnowsAboutHint
            : CharacterEditorView.#Css.KnowsAboutHintHidden;
        }
        this.#syncDirtyIndicator();
      });
      sectionHost.append(this.#createField(CharacterEditorView.#Copy.KnowledgeDomainsLabel, domainsInput));

      if (isPlay) {
        const editCharId = state.character?.id ?? null;
        const currentParsedDomains = new Set(GlossaryTab.parseKnowledgeDomains(state.values.knowledgeDomainsText).domains);
        const validGlossaryEntries = state.glossaryEntries.filter(
          (entry) =>
            entry !== null &&
            typeof entry === CharacterEditorView.#Type.Object &&
            typeof entry.id === CharacterEditorView.#Type.String &&
            entry.id.length > CharacterEditorView.#Numbers.Zero,
        );
        const glossaryById = new Map(validGlossaryEntries.map((entry) => [entry.id, entry]));
        const deepGlossaryEntries = validGlossaryEntries.filter(
          (entry) => typeof entry.deepNotes === CharacterEditorView.#Type.String &&
            entry.deepNotes.trim().length > CharacterEditorView.#Numbers.Zero,
        );
        const deepGlossaryIds = new Set(deepGlossaryEntries.map((entry) => entry.id));
        const glossaryChoices = [
          ...deepGlossaryEntries.map((entry) => {
            const entryDomains = GlossaryTab.parseKnowledgeDomains(entry.knowledgeDomains).domains;
            const hintEl = doc.createElement(CharacterEditorView.#Tag.Span);
            hintEl.className = entryDomains.some((domain) => currentParsedDomains.has(domain))
              ? CharacterEditorView.#Css.KnowsAboutHint
              : CharacterEditorView.#Css.KnowsAboutHintHidden;
            hintEl.textContent = CharacterEditorView.#Copy.ViaDomainHint;
            domainHintTrackers.push({ domains: entryDomains, hintEl });
            return {
              id: entry.id,
              label: typeof entry.term === CharacterEditorView.#Type.String && entry.term.trim().length > CharacterEditorView.#Numbers.Zero
                ? entry.term
                : entry.id,
              badgeText: GlossaryTab.categoryLabel(entry.category),
              hintEl,
            };
          }),
          ...state.values.knownGlossaryIds
            .filter((entryId) => !deepGlossaryIds.has(entryId))
            .map((extraId) => {
              const matched = glossaryById.get(extraId) ?? null;
              if (matched !== null) {
                return {
                  id: extraId,
                  label: typeof matched.term === CharacterEditorView.#Type.String && matched.term.trim().length > CharacterEditorView.#Numbers.Zero
                    ? matched.term
                    : extraId,
                  badgeText: GlossaryTab.categoryLabel(matched.category),
                  hintEl: null,
                };
              }
              return {
                id: extraId,
                label: `${extraId}${CharacterEditorView.#Copy.RemovedKnowerSuffix}`,
                badgeText: null,
                hintEl: null,
              };
            }),
        ];

        const validCastMembers = state.castCharacters.filter(
          (member) =>
            member !== null &&
            typeof member === CharacterEditorView.#Type.Object &&
            typeof member.id === CharacterEditorView.#Type.String &&
            member.id.length > CharacterEditorView.#Numbers.Zero,
        );
        const castById = new Map(validCastMembers.map((member) => [member.id, member]));
        const hiddenFeatureSubjects = validCastMembers.filter(
          (member) =>
            member.archived !== true &&
            member.id !== editCharId &&
            typeof member.card?.hiddenFeatures === CharacterEditorView.#Type.String &&
            member.card.hiddenFeatures.trim().length > CharacterEditorView.#Numbers.Zero,
        );
        const hiddenFeatureSubjectIds = new Set(hiddenFeatureSubjects.map((member) => member.id));
        const hiddenFeatureChoices = [
          ...hiddenFeatureSubjects.map((member) => ({
            id: member.id,
            label: typeof member.name === CharacterEditorView.#Type.String && member.name.trim().length > CharacterEditorView.#Numbers.Zero
              ? member.name
              : member.id,
          })),
          ...state.values.knownHiddenFeatureCharacterIds
            .filter((subjectId) => subjectId !== editCharId && !hiddenFeatureSubjectIds.has(subjectId))
            .map((extraId) => {
              const matched = castById.get(extraId) ?? null;
              if (matched !== null) {
                const memberLabel = typeof matched.name === CharacterEditorView.#Type.String && matched.name.trim().length > CharacterEditorView.#Numbers.Zero
                  ? matched.name
                  : extraId;
                return {
                  id: extraId,
                  label: matched.archived === true
                    ? `${memberLabel}${CharacterEditorView.#Copy.ArchivedKnowerSuffix}`
                    : memberLabel,
                };
              }
              return {
                id: extraId,
                label: `${extraId}${CharacterEditorView.#Copy.RemovedKnowerSuffix}`,
              };
            }),
        ];

        if (
          glossaryChoices.length > CharacterEditorView.#Numbers.Zero ||
          hiddenFeatureChoices.length > CharacterEditorView.#Numbers.Zero
        ) {
          const knowsHeading = doc.createElement(CharacterEditorView.#Tag.HeadingFour);
          knowsHeading.className = CharacterEditorView.#Css.SectionTitle;
          knowsHeading.textContent = CharacterEditorView.#Copy.KnowsAboutHeading;
          sectionHost.append(knowsHeading);

          if (glossaryChoices.length > CharacterEditorView.#Numbers.Zero) {
            sectionHost.append(
              this.#buildCheckboxGroupField({
                labelText: CharacterEditorView.#Copy.KnownGlossaryLabel,
                idPrefix: CharacterEditorView.#Ids.KnownGlossaryPrefix,
                choices: glossaryChoices,
                selectedIds: state.values.knownGlossaryIds,
                disabled: isBusy,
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
                  this.#syncDirtyIndicator();
                },
              }),
            );
          }
          if (hiddenFeatureChoices.length > CharacterEditorView.#Numbers.Zero) {
            sectionHost.append(
              this.#buildCheckboxGroupField({
                labelText: CharacterEditorView.#Copy.KnownHiddenFeaturesLabel,
                idPrefix: CharacterEditorView.#Ids.KnownHiddenFeaturePrefix,
                choices: hiddenFeatureChoices,
                selectedIds: state.values.knownHiddenFeatureCharacterIds,
                disabled: isBusy,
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
                  this.#syncDirtyIndicator();
                },
              }),
            );
          }
        }
      }
    } else if (state.activeSection === CharacterEditorView.Section.Intimacy) {
      const heading = doc.createElement(CharacterEditorView.#Tag.HeadingThree);
      heading.className = CharacterEditorView.#Css.SectionTitle;
      heading.textContent = CharacterEditorView.#SectionLabels[CharacterEditorView.Section.Intimacy];
      sectionHost.append(heading);

      this.#appendSchemaFields(sectionHost, state, CharacterEditorView.Section.Intimacy, isBusy);
    }

    main.append(sectionHost);
    body.append(rail, main);
    shell.append(body);

    const footer = doc.createElement(CharacterEditorView.#Tag.Footer);
    footer.className = CharacterEditorView.#Css.Footer;

    const footerDanger = doc.createElement(CharacterEditorView.#Tag.Div);
    footerDanger.className = CharacterEditorView.#Css.FooterDanger;

    if (isExistingLibrary) {
      footerDanger.append(
        this.#buildButton(CharacterEditorView.#Copy.Duplicate, {
          id: CharacterEditorView.#Ids.DuplicateBtn,
          variant: CharacterEditorView.#Variant.Secondary,
          compact: true,
          busy: state.duplicating,
          busyLabel: CharacterEditorView.#Copy.Duplicating,
          disabled: isBusy && !state.duplicating,
          onClick: () => {
            if (this.#isBusy(state)) {
              return;
            }
            if (this.hasUnsavedChanges()) {
              this.#confirmModal.open({
                title: CharacterEditorView.#Copy.DuplicateDiscardTitle,
                message: CharacterEditorView.#Copy.DuplicateDiscardMessage,
                confirmLabel: CharacterEditorView.#Copy.DuplicateDiscardConfirm,
                busyLabel: CharacterEditorView.#Copy.Duplicating,
                onConfirm: async () => {
                  await this.#performLibraryDuplicate(state);
                },
              });
              return;
            }
            void this.#performLibraryDuplicate(state);
          },
        }),
        this.#buildButton(CharacterEditorView.#Copy.Delete, {
          id: CharacterEditorView.#Ids.DeleteBtn,
          variant: CharacterEditorView.#Variant.Danger,
          compact: true,
          disabled: isBusy,
          onClick: () => {
            if (this.#isBusy(state) || state.templateId === null) {
              return;
            }
            const targetId = state.templateId;
            const openGen = this.#openGeneration;
            const displayLabel = state.values.label.trim() || state.values.name.trim();
            this.#confirmModal.open({
              title: CharacterEditorView.#Copy.DeleteTemplateTitle,
              message: `${CharacterEditorView.#Copy.DeleteTemplateMessagePrefix}${displayLabel}${CharacterEditorView.#Copy.DeleteTemplateMessageSuffix}`,
              confirmLabel: CharacterEditorView.#Copy.DeleteTemplateConfirm,
              busyLabel: CharacterEditorView.#Copy.DeleteTemplateBusy,
              onConfirm: async () => {
                this.#abortController(this.#deleteAbort);
                const controller = new AbortController();
                this.#deleteAbort = controller;
                try {
                  await this.#api.deleteCharacterTemplate(targetId, { signal: controller.signal });
                } finally {
                  if (this.#deleteAbort === controller) {
                    this.#deleteAbort = null;
                  }
                }
                if (this.#destroyed || this.#state !== state || openGen !== this.#openGeneration) {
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

    const footerPrimary = doc.createElement(CharacterEditorView.#Tag.Div);
    footerPrimary.className = CharacterEditorView.#Css.FooterPrimary;
    footerPrimary.append(
      this.#buildButton(CharacterEditorView.#Copy.Cancel, {
        id: CharacterEditorView.#Ids.CancelBtn,
        variant: CharacterEditorView.#Variant.Secondary,
        disabled: state.busy || state.duplicating,
        onClick: () => {
          this.requestDiscardIfDirty(() => {
            const sourceMode = state.sourceMode;
            this.close();
            if (this.#onCancel !== null) {
              this.#onCancel(sourceMode);
            }
          });
        },
      }),
      this.#buildButton(
        isCreateAction ? CharacterEditorView.#Copy.Create : CharacterEditorView.#Copy.Save,
        {
          id: CharacterEditorView.#Ids.SaveBtn,
          variant: CharacterEditorView.#Variant.Primary,
          busy: state.busy,
          busyLabel: CharacterEditorView.#Copy.Saving,
          disabled: isBusy && !state.busy,
          onClick: async () => {
            if (this.#isBusy(state)) {
              return;
            }
            state.invalidFields.clear();
            let firstFailure = null;

            /**
             * @param {string} sectionKey
             * @param {string} fieldId
             * @param {string} message
             * @returns {void}
             */
            const recordInvalid = (sectionKey, fieldId, message) => {
              state.invalidFields.add(fieldId);
              if (firstFailure === null) {
                firstFailure = { sectionKey, fieldId, message };
              }
            };

            let labelValue = CharacterEditorView.#Copy.Empty;
            if (isLibrary) {
              const labelCheck = this.#validateSingleLine(state.values.label, {
                required: true,
                maxLength: CharacterCardSchema.Limits.MaxLabelLength,
                requiredError: CharacterEditorView.#Errors.LabelRequired,
                tooLongError: CharacterEditorView.#Errors.LabelTooLong,
                forbiddenError: CharacterEditorView.#Errors.LabelForbidden,
              });
              if (labelCheck.error !== null) {
                recordInvalid(CharacterEditorView.Section.Basics, CharacterEditorView.#Ids.LabelInput, labelCheck.error);
              }
              labelValue = labelCheck.value;
            }

            const nameCheck = this.#validateSingleLine(state.values.name, {
              required: true,
              maxLength: CharacterCardSchema.Limits.MaxNameLength,
              requiredError: CharacterEditorView.#Errors.NameRequired,
              tooLongError: CharacterEditorView.#Errors.NameTooLong,
              forbiddenError: CharacterEditorView.#Errors.NameForbidden,
            });
            if (nameCheck.error !== null) {
              recordInvalid(CharacterEditorView.Section.Basics, CharacterEditorView.#Ids.NameInput, nameCheck.error);
            } else {
              const foldedName = nameCheck.value
                .normalize(CharacterEditorView.#Copy.NfcForm)
                .replace(CharacterEditorView.#Pattern.NarratorMarks, CharacterEditorView.#Copy.Empty)
                .toLowerCase()
                .replace(CharacterEditorView.#Pattern.HonorificSuffix, CharacterEditorView.#Copy.Empty)
                .replace(CharacterEditorView.#Pattern.Apostrophes, CharacterEditorView.#Copy.PlainApostrophe)
                .replace(CharacterEditorView.#Pattern.FullStops, CharacterEditorView.#Copy.Space)
                .replace(CharacterEditorView.#Pattern.Whitespace, CharacterEditorView.#Copy.Space)
                .trim()
                .replace(CharacterEditorView.#Pattern.WrappingQuotes, CharacterEditorView.#Copy.FirstCapture)
                .replace(CharacterEditorView.#Pattern.LeadingThe, CharacterEditorView.#Copy.Empty);
              if (foldedName === CharacterEditorView.#Copy.ReservedNarrator) {
                recordInvalid(
                  CharacterEditorView.Section.Basics,
                  CharacterEditorView.#Ids.NameInput,
                  CharacterEditorView.#Errors.NameReserved,
                );
              } else if (isBuilder && state.takenNames.has(nameCheck.value.toLowerCase())) {
                recordInvalid(
                  CharacterEditorView.Section.Basics,
                  CharacterEditorView.#Ids.NameInput,
                  CharacterEditorView.#Errors.NameDuplicate,
                );
              }
            }

            let normalizedSlug = CharacterEditorView.#Copy.Empty;
            if (isPlay || isBuilder) {
              normalizedSlug = state.values.slug.trim().toLowerCase();
              if (!CharacterEditorView.#Pattern.Slug.test(normalizedSlug)) {
                recordInvalid(
                  CharacterEditorView.Section.Basics,
                  CharacterEditorView.#Ids.SlugInput,
                  CharacterEditorView.#Errors.SlugInvalid,
                );
              } else if (normalizedSlug === CharacterEditorView.#Copy.ReservedNarrator) {
                recordInvalid(
                  CharacterEditorView.Section.Basics,
                  CharacterEditorView.#Ids.SlugInput,
                  CharacterEditorView.#Errors.SlugReserved,
                );
              } else if (isBuilder && state.takenSlugs.has(normalizedSlug)) {
                recordInvalid(
                  CharacterEditorView.Section.Basics,
                  CharacterEditorView.#Ids.SlugInput,
                  CharacterEditorView.#Errors.SlugDuplicate,
                );
              }
            }

            const rawAliasParts = state.values.aliasesText
              .split(CharacterEditorView.#Copy.Comma)
              .map((part) => part.trim())
              .filter((part) => part.length > CharacterEditorView.#Numbers.Zero);
            const aliases = [];
            if (rawAliasParts.length > CharacterCardSchema.Limits.MaxAliases) {
              recordInvalid(
                CharacterEditorView.Section.Basics,
                CharacterEditorView.#Ids.AliasesInput,
                CharacterEditorView.#Errors.TooManyAliases,
              );
            } else {
              const seenAliases = new Set();
              for (const aliasPart of rawAliasParts) {
                const aliasCheck = this.#validateSingleLine(aliasPart, {
                  required: true,
                  maxLength: CharacterCardSchema.Limits.MaxAliasLength,
                  requiredError: CharacterEditorView.#Errors.AliasForbidden,
                  tooLongError: CharacterEditorView.#Errors.AliasTooLong,
                  forbiddenError: CharacterEditorView.#Errors.AliasForbidden,
                });
                if (aliasCheck.error !== null) {
                  recordInvalid(
                    CharacterEditorView.Section.Basics,
                    CharacterEditorView.#Ids.AliasesInput,
                    aliasCheck.error,
                  );
                  break;
                }
                const foldedAlias = aliasCheck.value.toLowerCase();
                if (!seenAliases.has(foldedAlias)) {
                  seenAliases.add(foldedAlias);
                  aliases.push(aliasCheck.value);
                }
              }
            }

            const initialsCheck = this.#validateSingleLine(state.values.avatarInitials, {
              required: false,
              maxLength: CharacterCardSchema.Limits.MaxInitialsLength,
              tooLongError: CharacterEditorView.#Errors.InitialsTooLong,
              forbiddenError: CharacterEditorView.#Errors.InitialsForbidden,
            });
            if (initialsCheck.error !== null) {
              recordInvalid(
                CharacterEditorView.Section.Basics,
                CharacterEditorView.#Ids.InitialsInput,
                initialsCheck.error,
              );
            }

            const domainsCheck = GlossaryTab.parseKnowledgeDomains(state.values.knowledgeDomainsText);
            if (domainsCheck.error !== null) {
              recordInvalid(
                CharacterEditorView.Section.Role,
                CharacterEditorView.#Ids.KnowledgeDomainsInput,
                domainsCheck.error,
              );
            }

            const validatedLorebook = [];
            if ((isBuilder || isLibrary) && !isPlayer) {
              if (state.values.lorebookEntries.length > CharacterCardSchema.Limits.MaxLorebookEntries) {
                recordInvalid(
                  CharacterEditorView.Section.Lorebook,
                  CharacterEditorView.#Ids.AddLorebookBtn,
                  CharacterEditorView.#Errors.TooManyLorebook,
                );
              } else {
                let statusCount = CharacterEditorView.#Numbers.Zero;
                for (let idx = CharacterEditorView.#Numbers.Zero; idx < state.values.lorebookEntries.length; idx += CharacterEditorView.#Numbers.One) {
                  const entry = state.values.lorebookEntries[idx];
                  const kind = CharacterCardSchema.ValidLorebookKindSet.has(entry.kind)
                    ? entry.kind
                    : CharacterEditorView.#Copy.StatusKind;
                  if (kind === CharacterEditorView.#Copy.StatusKind) {
                    statusCount += CharacterEditorView.#Numbers.One;
                    if (statusCount > CharacterEditorView.#Numbers.One) {
                      recordInvalid(
                        CharacterEditorView.Section.Lorebook,
                        `${CharacterEditorView.#Ids.LorebookKindPrefix}${idx}`,
                        CharacterEditorView.#Errors.LorebookDuplicateStatus,
                      );
                    }
                  }
                  let aboutValue = null;
                  let aboutValid = true;
                  if (kind === CharacterEditorView.#Copy.KnowledgeKind) {
                    const aboutCheck = this.#validateSingleLine(entry.about, {
                      required: false,
                      maxLength: CharacterCardSchema.Limits.MaxLorebookAboutLength,
                      tooLongError: CharacterEditorView.#Errors.LorebookAboutTooLong,
                      forbiddenError: CharacterEditorView.#Errors.LorebookAboutForbidden,
                      requireVisible: true,
                      visibleError: CharacterEditorView.#Errors.LorebookAboutVisible,
                    });
                    if (aboutCheck.error !== null) {
                      aboutValid = false;
                      recordInvalid(
                        CharacterEditorView.Section.Lorebook,
                        `${CharacterEditorView.#Ids.LorebookAboutPrefix}${idx}`,
                        aboutCheck.error,
                      );
                    } else if (aboutCheck.value.length > CharacterEditorView.#Numbers.Zero) {
                      if (!CharacterCardSchema.AboutNameCharPattern.test(aboutCheck.value)) {
                        aboutValid = false;
                        recordInvalid(
                          CharacterEditorView.Section.Lorebook,
                          `${CharacterEditorView.#Ids.LorebookAboutPrefix}${idx}`,
                          CharacterEditorView.#Errors.LorebookAboutNeedsName,
                        );
                      } else {
                        aboutValue = aboutCheck.value;
                      }
                    }
                  }
                  const textCheck = this.#validateSingleLine(entry.text, {
                    required: true,
                    maxLength: CharacterCardSchema.Limits.MaxLorebookTextLength,
                    requiredError: CharacterEditorView.#Errors.LorebookTextRequired,
                    tooLongError: CharacterEditorView.#Errors.LorebookTextTooLong,
                    forbiddenError: CharacterEditorView.#Errors.LorebookTextForbidden,
                    requireVisible: true,
                    visibleError: CharacterEditorView.#Errors.LorebookTextVisible,
                  });
                  if (textCheck.error !== null) {
                    recordInvalid(
                      CharacterEditorView.Section.Lorebook,
                      `${CharacterEditorView.#Ids.LorebookTextPrefix}${idx}`,
                      textCheck.error,
                    );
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
            }

            if (firstFailure !== null) {
              state.activeSection = firstFailure.sectionKey;
              this.#setBanner(firstFailure.message, CharacterEditorView.#BannerLevel.Danger);
              this.#renderKeepingFocus(firstFailure.fieldId, { takeFocus: true });
              return;
            }

            if (isPlay) {
              const trimmedOverride = state.values.modelOverride.trim();
              const submitCharId = state.character?.id ?? null;
              const playCard = Object.fromEntries(
                CharacterCardSchema.TextFieldNames.map((fieldName) => [fieldName, state.values.card[fieldName].trim()]),
              );
              playCard.speechExamples = state.values.speechExamples
                .map((example) => example.trim())
                .filter((example) => example.length > CharacterEditorView.#Numbers.Zero);
              playCard.hiddenFeaturesKnownBy = [...state.values.hiddenFeaturesKnownBy];
              const playPayload = {
                name: nameCheck.value,
                slug: normalizedSlug,
                aliases,
                knowledgeDomains: domainsCheck.domains,
                knownGlossaryIds: [...state.values.knownGlossaryIds],
                knownHiddenFeatureCharacterIds: state.values.knownHiddenFeatureCharacterIds.filter(
                  (subjectId) => subjectId !== submitCharId,
                ),
                tier: state.values.isPlayer ? CharacterCardSchema.Tier.Main : state.values.tier,
                isPlayer: state.values.isPlayer,
                modelOverride: trimmedOverride.length > CharacterEditorView.#Numbers.Zero ? trimmedOverride : null,
                card: playCard,
                avatarToken: state.values.avatarToken,
              };
              if (initialsCheck.value.length > CharacterEditorView.#Numbers.Zero) {
                playPayload.avatarInitials = initialsCheck.value;
              }

              if (!state.values.isPlayer && this.#hasDirtySubforms()) {
                this.#confirmModal.open({
                  title: CharacterEditorView.#Copy.DiscardSubformTitle,
                  message: CharacterEditorView.#Copy.DiscardSubformMessage,
                  confirmLabel: CharacterEditorView.#Copy.DiscardSubformConfirm,
                  busyLabel: CharacterEditorView.#Copy.Saving,
                  onConfirm: async () => {
                    if (this.#state !== state) {
                      return;
                    }
                    await this.#executePlaySave(state, playPayload, { discardSubforms: true });
                  },
                });
                return;
              }
              await this.#executePlaySave(state, playPayload);
              return;
            }

            if (isBuilder) {
              const builderCard = Object.fromEntries(
                CharacterCardSchema.TemplateTextFieldNames.map((fieldName) => [
                  fieldName,
                  state.values.card[fieldName].trim(),
                ]),
              );
              const builderDraft = {
                name: nameCheck.value,
                slug: normalizedSlug,
                aliasesText: aliases.join(CharacterEditorView.#Copy.CommaSpace),
                knowledgeDomainsText: domainsCheck.domains.join(CharacterEditorView.#Copy.CommaSpace),
                tier: isPlayer ? CharacterCardSchema.Tier.Main : state.values.tier,
                avatarToken: state.values.avatarToken,
                avatarInitials: initialsCheck.value,
                card: builderCard,
                speechExamples: state.values.speechExamples
                  .map((line) => line.trim())
                  .filter((line) => line.length > CharacterEditorView.#Numbers.Zero),
                sourceTemplateId: state.sourceTemplateId,
                hasAvatar: state.avatarMeta.hasAvatar,
                avatarUpdatedAt: state.avatarMeta.avatarUpdatedAt,
              };
              if (!isPlayer) {
                builderDraft.present = state.values.presentAtOpening;
                builderDraft.lorebookEntries = validatedLorebook.map((entry) => ({
                  kind: entry.kind,
                  about: entry.about ?? null,
                  text: entry.text,
                }));
                builderDraft.presetRelationships = BuilderDraftState.mapPresetRelationships(
                  state.values.presetRelationships,
                );
              }
              const targetMeta = {
                sourceMode: CharacterEditorView.Mode.Builder,
                draftTarget: state.draftTarget,
              };
              if (!isPlayer && this.#hasDirtySubforms()) {
                this.#confirmModal.open({
                  title: CharacterEditorView.#Copy.DiscardSubformTitle,
                  message: CharacterEditorView.#Copy.DiscardSubformMessage,
                  confirmLabel: CharacterEditorView.#Copy.DiscardSubformConfirm,
                  busyLabel: CharacterEditorView.#Copy.Saving,
                  onConfirm: async () => {
                    if (this.#state !== state) {
                      return;
                    }
                    await this.#executeBuilderSave(state, builderDraft, targetMeta);
                  },
                });
                return;
              }
              await this.#executeBuilderSave(state, builderDraft, targetMeta);
              return;
            }

            const libCard = Object.fromEntries(
              CharacterCardSchema.TemplateTextFieldNames.map((fieldName) => [
                fieldName,
                state.values.card[fieldName].trim(),
              ]),
            );
            libCard.speechExamples = state.values.speechExamples
              .map((line) => line.trim())
              .filter((line) => line.length > CharacterEditorView.#Numbers.Zero);
            const libPayload = {
              role: state.libraryRole,
              label: labelValue,
              name: nameCheck.value,
              aliases,
              knowledgeDomains: domainsCheck.domains,
              tier: isPlayer ? CharacterCardSchema.Tier.Main : state.values.tier,
              card: libCard,
              lorebookEntries: isPlayer ? [] : validatedLorebook,
              avatarToken: state.values.avatarToken,
            };
            if (!isPlayer) {
              libPayload.presetRelationships = BuilderDraftState.mapPresetRelationships(state.values.presetRelationships);
            }
            if (initialsCheck.value.length > CharacterEditorView.#Numbers.Zero) {
              libPayload.avatarInitials = initialsCheck.value;
            } else if (state.templateId !== null) {
              libPayload.avatarInitials = CharacterCardSchema.deriveInitials(nameCheck.value);
            }

            if (!isPlayer && this.#hasDirtySubforms()) {
              this.#confirmModal.open({
                title: CharacterEditorView.#Copy.DiscardSubformTitle,
                message: CharacterEditorView.#Copy.DiscardSubformMessage,
                confirmLabel: CharacterEditorView.#Copy.DiscardSubformConfirm,
                busyLabel: CharacterEditorView.#Copy.Saving,
                onConfirm: async () => {
                  if (this.#state !== state) {
                    return;
                  }
                  await this.#executeLibrarySave(state, libPayload, { discardSubforms: true });
                },
              });
              return;
            }
            await this.#executeLibrarySave(state, libPayload);
          },
        },
      ),
    );

    footer.append(footerDanger, footerPrimary);
    shell.append(footer);

    this.#container.replaceChildren(shell);

    if (initialFocus && initialFocusEl !== null && typeof initialFocusEl.focus === CharacterEditorView.#Type.Function) {
      initialFocusEl.focus();
    }
  }

  /**
   * @param {HTMLElement} container
   * @param {object} state
   * @param {string} schemaSectionKey
   * @param {boolean} isBusy
   * @returns {void}
   */
  #appendSchemaFields(container, state, schemaSectionKey, isBusy) {
    const doc = this.#documentRef;
    const isPlay = state.sourceMode === CharacterEditorView.Mode.Play;
    const isBuilderPlayer = state.sourceMode === CharacterEditorView.Mode.Builder && state.values.isPlayer;
    const schemaSection = CharacterCardSchema.Sections.find((section) => section.key === schemaSectionKey);
    if (schemaSection === undefined) {
      return;
    }
    for (const field of schemaSection.fields) {
      if (!isPlay && !field.templateVisible) {
        continue;
      }
      if (isBuilderPlayer && !field.inPlayer) {
        continue;
      }
      const control = doc.createElement(
        field.single ? CharacterEditorView.#Tag.Input : CharacterEditorView.#Tag.Textarea,
      );
      control.id = `${CharacterEditorView.#Ids.CardFieldPrefix}${field.name}`;
      control.className = CharacterEditorView.#Css.FieldControl;
      control.value = state.values.card[field.name] ?? CharacterEditorView.#Copy.Empty;
      control.disabled = isBusy;
      if (field.single) {
        control.type = CharacterEditorView.#Attr.TextType;
      } else {
        control.rows = CharacterEditorView.#Numbers.Three;
      }
      control.addEventListener(CharacterEditorView.#Event.Input, () => {
        state.values.card[field.name] = control.value;
        this.#syncDirtyIndicator();
      });

      const group = doc.createElement(CharacterEditorView.#Tag.Div);
      group.className = CharacterEditorView.#Css.FieldGroup;
      const fieldHeader = doc.createElement(CharacterEditorView.#Tag.Div);
      fieldHeader.className = CharacterEditorView.#Css.FieldHeader;
      const label = doc.createElement(CharacterEditorView.#Tag.Label);
      label.className = CharacterEditorView.#Css.FieldLabel;
      label.setAttribute(CharacterEditorView.#Attr.For, control.id);
      label.textContent = field.label;
      fieldHeader.append(label);

      if (!isPlay && field.supportsRegen) {
        const regenBtnId = `${CharacterEditorView.#Ids.RegenBtnPrefix}${field.name}`;
        fieldHeader.append(
          this.#buildButton(CharacterEditorView.#Copy.AiRegenBtn, {
            id: regenBtnId,
            variant: CharacterEditorView.#Variant.Ghost,
            compact: true,
            busy: state.regenBusyField === field.name,
            busyLabel: CharacterEditorView.#Copy.AiRegenerating,
            disabled: isBusy && state.regenBusyField !== field.name,
            onClick: () => this.#regenerateField(field.name, field.label, regenBtnId),
          }),
        );
      }

      group.append(fieldHeader, control);
      if (isPlay && field.book !== null) {
        const bookText = state.values.bookHints[field.book];
        const hint = doc.createElement(CharacterEditorView.#Tag.Paragraph);
        hint.id = `${CharacterEditorView.#Ids.CardHintPrefix}${field.book}`;
        hint.className = bookText === undefined
          ? CharacterEditorView.#Css.FieldHintHidden
          : CharacterEditorView.#Css.FieldHint;
        hint.textContent = bookText === undefined
          ? CharacterEditorView.#Copy.Empty
          : `${CharacterEditorView.#Copy.HintPrefix}${bookText}`;
        group.append(hint);
      }
      container.append(group);
    }
  }

  /**
   * @param {{labelText: string, idPrefix: string, choices: ReadonlyArray<{id: string, label: string, badgeText?: string | null, hintEl?: HTMLElement | null}>, selectedIds: ReadonlyArray<string>, disabled: boolean, onToggle: (choiceId: string, checked: boolean) => void}} config
   * @returns {HTMLElement}
   */
  #buildCheckboxGroupField({ labelText, idPrefix, choices, selectedIds, disabled, onToggle }) {
    const doc = this.#documentRef;
    const group = doc.createElement(CharacterEditorView.#Tag.Div);
    group.className = CharacterEditorView.#Css.FieldGroup;
    const groupLabel = doc.createElement(CharacterEditorView.#Tag.Span);
    groupLabel.className = CharacterEditorView.#Css.FieldLabel;
    groupLabel.textContent = labelText;
    const grid = doc.createElement(CharacterEditorView.#Tag.Div);
    grid.className = CharacterEditorView.#Css.CheckboxGrid;
    const selectedSet = new Set(selectedIds);
    for (const choice of choices) {
      const row = doc.createElement(CharacterEditorView.#Tag.Label);
      row.className = CharacterEditorView.#Css.CheckboxRow;
      const checkbox = doc.createElement(CharacterEditorView.#Tag.Input);
      checkbox.id = `${idPrefix}${choice.id}`;
      checkbox.type = CharacterEditorView.#Attr.CheckboxType;
      checkbox.checked = selectedSet.has(choice.id);
      checkbox.disabled = disabled;
      checkbox.addEventListener(CharacterEditorView.#Event.Change, () => {
        onToggle(choice.id, checkbox.checked);
      });
      const nameSpan = doc.createElement(CharacterEditorView.#Tag.Span);
      nameSpan.textContent = choice.label;
      row.append(checkbox, nameSpan);
      if (typeof choice.badgeText === CharacterEditorView.#Type.String && choice.badgeText.length > CharacterEditorView.#Numbers.Zero) {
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
  #buildPill(text, extraClass = CharacterEditorView.#Copy.Empty) {
    const pill = this.#documentRef.createElement(CharacterEditorView.#Tag.Span);
    pill.className = extraClass.length > CharacterEditorView.#Numbers.Zero
      ? `${CharacterEditorView.#Css.TagPill} ${extraClass}`
      : CharacterEditorView.#Css.TagPill;
    pill.textContent = text;
    return pill;
  }

  /**
   * @param {string} labelText
   * @param {HTMLElement} controlElement
   * @param {{required?: boolean}} [options]
   * @returns {HTMLElement}
   */
  #createField(labelText, controlElement, { required = false } = {}) {
    const doc = this.#documentRef;
    const group = doc.createElement(CharacterEditorView.#Tag.Div);
    group.className = CharacterEditorView.#Css.FieldGroup;
    const label = doc.createElement(CharacterEditorView.#Tag.Label);
    label.className = CharacterEditorView.#Css.FieldLabel;
    if (typeof controlElement.id === CharacterEditorView.#Type.String && controlElement.id.length > CharacterEditorView.#Numbers.Zero) {
      label.setAttribute(CharacterEditorView.#Attr.For, controlElement.id);
    }
    label.textContent = labelText;
    if (required) {
      const marker = doc.createElement(CharacterEditorView.#Tag.Span);
      marker.className = CharacterEditorView.#Css.RequiredMarker;
      marker.setAttribute(CharacterEditorView.#Attr.AriaHidden, CharacterEditorView.#Attr.True);
      marker.textContent = CharacterEditorView.#Copy.RequiredStar;
      label.append(marker);
    }
    group.append(label, controlElement);
    return group;
  }

  /**
   * @param {string} label
   * @param {{id?: string, variant?: string, type?: string, compact?: boolean, busy?: boolean, busyLabel?: string, disabled?: boolean, onClick?: (() => void | Promise<void>) | null}} [options]
   * @returns {HTMLButtonElement}
   */
  #buildButton(
    label,
    {
      id = CharacterEditorView.#Copy.Empty,
      variant = CharacterEditorView.#Variant.Secondary,
      type = CharacterEditorView.#Attr.ButtonType,
      compact = false,
      busy = false,
      busyLabel = CharacterEditorView.#Copy.Empty,
      disabled = false,
      onClick = null,
    } = {},
  ) {
    const button = this.#documentRef.createElement(CharacterEditorView.#Tag.Button);
    if (id.length > CharacterEditorView.#Numbers.Zero) {
      button.id = id;
    }
    button.type = type;
    const classes = [CharacterEditorView.#Css.Button];
    if (variant === CharacterEditorView.#Variant.Primary) {
      classes.push(CharacterEditorView.#Css.Primary);
    } else if (variant === CharacterEditorView.#Variant.Ghost) {
      classes.push(CharacterEditorView.#Css.Ghost);
    } else if (variant === CharacterEditorView.#Variant.Danger) {
      classes.push(CharacterEditorView.#Css.Danger);
    } else {
      classes.push(CharacterEditorView.#Css.Secondary);
    }
    if (compact) {
      classes.push(CharacterEditorView.#Css.Compact);
    }
    if (busy) {
      classes.push(CharacterEditorView.#Css.Loading);
    }
    button.className = classes.join(CharacterEditorView.#Copy.Space);
    button.disabled = busy || disabled;
    button.textContent = busy && busyLabel.length > CharacterEditorView.#Numbers.Zero ? busyLabel : label;
    if (typeof onClick === CharacterEditorView.#Type.Function) {
      button.addEventListener(CharacterEditorView.#Event.Click, onClick);
    }
    return button;
  }
}
