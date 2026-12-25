import { AlertBanner } from './AlertBanner.mjs';
import { AutoGrowTextarea } from './AutoGrowTextarea.mjs';
import { BuilderDraftState } from './BuilderDraftState.mjs';
import { ErrorText } from './ErrorText.mjs';

export class RelationshipsSection {
  static AdapterMode = Object.freeze({
    Live: 'live',
    Draft: 'draft',
  });

  static FacetKind = Object.freeze({
    Likes: 'likes',
    Loves: 'loves',
    Desires: 'desires',
    Trusts: 'trusts',
    Respects: 'respects',
    Protects: 'protects',
    Distrusts: 'distrusts',
    Resents: 'resents',
    Hates: 'hates',
    Fears: 'fears',
  });

  static FacetStrength = Object.freeze({
    Faint: 'faint',
    Steady: 'steady',
    Deep: 'deep',
  });

  static FacetStatus = Object.freeze({
    Active: 'active',
    Faded: 'faded',
  });

  static MilestoneWeight = Object.freeze({
    Core: 'core',
    Notable: 'notable',
  });

  static Visibility = Object.freeze({
    Hidden: 'hidden',
    Public: 'public',
  });

  static FacetKindOptions = Object.freeze([
    Object.freeze({ value: RelationshipsSection.FacetKind.Likes, label: 'Likes' }),
    Object.freeze({ value: RelationshipsSection.FacetKind.Loves, label: 'Loves' }),
    Object.freeze({ value: RelationshipsSection.FacetKind.Desires, label: 'Desires' }),
    Object.freeze({ value: RelationshipsSection.FacetKind.Trusts, label: 'Trusts' }),
    Object.freeze({ value: RelationshipsSection.FacetKind.Respects, label: 'Respects' }),
    Object.freeze({ value: RelationshipsSection.FacetKind.Protects, label: 'Protects' }),
    Object.freeze({ value: RelationshipsSection.FacetKind.Distrusts, label: 'Distrusts' }),
    Object.freeze({ value: RelationshipsSection.FacetKind.Resents, label: 'Resents' }),
    Object.freeze({ value: RelationshipsSection.FacetKind.Hates, label: 'Hates' }),
    Object.freeze({ value: RelationshipsSection.FacetKind.Fears, label: 'Fears' }),
  ]);

  static FacetStrengthOptions = Object.freeze([
    Object.freeze({ value: RelationshipsSection.FacetStrength.Faint, label: 'Faint' }),
    Object.freeze({ value: RelationshipsSection.FacetStrength.Steady, label: 'Steady' }),
    Object.freeze({ value: RelationshipsSection.FacetStrength.Deep, label: 'Deep' }),
  ]);

  static FacetStatusOptions = Object.freeze([
    Object.freeze({ value: RelationshipsSection.FacetStatus.Active, label: 'Active' }),
    Object.freeze({ value: RelationshipsSection.FacetStatus.Faded, label: 'Faded' }),
  ]);

  static MilestoneWeightOptions = Object.freeze([
    Object.freeze({ value: RelationshipsSection.MilestoneWeight.Core, label: 'Core' }),
    Object.freeze({ value: RelationshipsSection.MilestoneWeight.Notable, label: 'Notable' }),
  ]);

  static EnumLabels = Object.freeze({
    facetKind: Object.freeze({
      [RelationshipsSection.FacetKind.Likes]: 'Likes',
      [RelationshipsSection.FacetKind.Loves]: 'Loves',
      [RelationshipsSection.FacetKind.Desires]: 'Desires',
      [RelationshipsSection.FacetKind.Trusts]: 'Trusts',
      [RelationshipsSection.FacetKind.Respects]: 'Respects',
      [RelationshipsSection.FacetKind.Protects]: 'Protects',
      [RelationshipsSection.FacetKind.Distrusts]: 'Distrusts',
      [RelationshipsSection.FacetKind.Resents]: 'Resents',
      [RelationshipsSection.FacetKind.Hates]: 'Hates',
      [RelationshipsSection.FacetKind.Fears]: 'Fears',
    }),
    facetStrength: Object.freeze({
      [RelationshipsSection.FacetStrength.Faint]: 'Faint',
      [RelationshipsSection.FacetStrength.Steady]: 'Steady',
      [RelationshipsSection.FacetStrength.Deep]: 'Deep',
    }),
    facetStatus: Object.freeze({
      [RelationshipsSection.FacetStatus.Active]: 'Active',
      [RelationshipsSection.FacetStatus.Faded]: 'Faded',
    }),
    milestoneWeight: Object.freeze({
      [RelationshipsSection.MilestoneWeight.Core]: 'Core',
      [RelationshipsSection.MilestoneWeight.Notable]: 'Notable',
    }),
    visibility: Object.freeze({
      [RelationshipsSection.Visibility.Hidden]: 'Hidden',
      [RelationshipsSection.Visibility.Public]: 'Public',
    }),
  });

  static #AllowedOptionKeys = Object.freeze([
    'documentRef',
    'mode',
    'sectionId',
    'idPrefix',
    'collapsible',
    'isOpen',
    'disabled',
    'characterId',
    'characterName',
    'pageSize',
    'presetRelationships',
    'onChange',
    'onLoadRelationships',
    'onSaveRelationship',
    'onUpdateRelationship',
    'onDeleteRelationship',
    'onCreateFacet',
    'onUpdateFacet',
    'onDeleteFacet',
    'onCreateMilestone',
    'onUpdateMilestone',
    'onDeleteMilestone',
    'onConfirmDelete',
    'requestRender',
    'onChanged',
    'isCurrent',
  ]);

  static #Phase = Object.freeze({
    Idle: 'idle',
    Loading: 'loading',
    Ready: 'ready',
    Failed: 'failed',
  });

  static #EditorMode = Object.freeze({
    RootAdd: 'root-add',
    RootEdit: 'root-edit',
    FacetAdd: 'facet-add',
    FacetEdit: 'facet-edit',
    MilestoneAdd: 'milestone-add',
    MilestoneEdit: 'milestone-edit',
  });

  static #Variant = Object.freeze({
    Primary: 'primary',
    Secondary: 'secondary',
    Ghost: 'ghost',
    Danger: 'danger',
  });

  static #Css = Object.freeze({
    Section: 'card-section',
    SectionTitle: 'card-section-title',
    SectionBody: 'card-section-body',
    InlineRoot: 'rel-section-root',
    Header: 'section-header',
    Title: 'section-title',
    List: 'card-list',
    Card: 'item-card rel-tree-card',
    CardRow: 'item-card-row rel-tree-head',
    CardTitleGroup: 'world-state-title-group',
    CardTitle: 'item-title',
    CodeBadge: 'tag-pill world-state-code-pill',
    BadgeRow: 'world-state-badge-row',
    DefaultPill: 'tag-pill',
    WarningPill: 'tag-pill is-warning',
    StatusPill: 'tag-pill is-dirty',
    Copy: 'item-copy',
    TempLine: 'item-meta rel-tree-temp',
    Meta: 'item-meta',
    CardActions: 'world-state-card-actions',
    ActionsEnd: 'action-row-end',
    TreeBody: 'rel-tree-body',
    Subsection: 'rel-tree-subsection',
    SubsectionHead: 'rel-tree-subsection-head',
    SubsectionTitle: 'rel-tree-subsection-title',
    Sublist: 'rel-tree-sublist',
    FacetRow: 'rel-facet-row',
    FacetFaded: 'rel-facet-row rel-facet-faded',
    MilestoneRow: 'rel-milestone-row',
    ChipRow: 'rel-chip-row',
    FormBox: 'lorebook-form world-state-form',
    FormTitle: 'world-state-form-title',
    ToggleBar: 'world-state-toggle-bar',
    GridTwo: 'form-grid-two',
    FieldGroup: 'field-group',
    FieldLabel: 'field-label',
    FieldControl: 'field-control',
    RequiredMarker: 'required-marker',
    CheckboxRow: 'checkbox-row',
    CheckboxGrid: 'template-checkbox-grid',
    Pager: 'world-state-pager',
    PagerButtons: 'world-state-pager-buttons',
    AlertInfo: 'inline-alert',
    AlertDanger: 'inline-alert is-danger',
    Button: 'btn',
    Primary: 'btn-primary',
    Secondary: 'btn-secondary',
    Ghost: 'btn-ghost',
    Danger: 'is-danger',
    Compact: 'btn-compact',
    Loading: 'is-loading',
  });

  static #Tag = Object.freeze({
    Details: 'details',
    Summary: 'summary',
    Div: 'div',
    H4: 'h4',
    H5: 'h5',
    P: 'p',
    Span: 'span',
    Form: 'form',
    Label: 'label',
    Input: 'input',
    Select: 'select',
    Option: 'option',
    Button: 'button',
  });

  static #Attr = Object.freeze({
    TypeButton: 'button',
    TypeSubmit: 'submit',
    TypeText: 'text',
    TypeNumber: 'number',
    TypeCheckbox: 'checkbox',
    AriaExpanded: 'aria-expanded',
    AriaRequired: 'aria-required',
    AriaHidden: 'aria-hidden',
    TrueStr: 'true',
    FalseStr: 'false',
    For: 'for',
  });

  static #Event = Object.freeze({
    Toggle: 'toggle',
    Click: 'click',
    Input: 'input',
    Change: 'change',
    Submit: 'submit',
  });

  static #Type = Object.freeze({
    Object: 'object',
    String: 'string',
    Boolean: 'boolean',
    Function: 'function',
  });

  static #Copy = Object.freeze({
    SectionTitle: 'Relationships',
    UnsavedNote: 'Save the character first, then manage relationships.',
    LoadingText: 'Loading relationships...',
    Retry: 'Retry',
    AddRelationship: 'Add Relationship',
    EmptyList: 'No outgoing relationships recorded yet.',
    AddRootHeading: 'Add Relationship',
    EditRootHeadingPrefix: 'Edit relationship with ',
    AddFacetHeading: 'Add Facet',
    EditFacetHeading: 'Edit Facet',
    AddMilestoneHeading: 'Add Milestone',
    EditMilestoneHeading: 'Edit Milestone',
    HiddenToggle: 'Hidden (restricted visibility)',
    PinnedToggle: 'Pinned (protect from Scribe overwrites)',
    KnowersHeading: 'Known by',
    CustomKnowersLabel: 'Additional knowers (comma-separated)',
    CustomKnowersPlaceholder: 'e.g. Warden Garrow, Old Morwen',
    FromLabel: 'From',
    FromPlaceholder: 'Character, NPC, or subject name',
    ToLabel: 'To',
    ToPlaceholder: 'Character, NPC, or subject name',
    BondLabel: 'Standing bond',
    BondPlaceholder: 'One concise sentence describing how this character regards them',
    TemperatureLabel: 'Current temperature',
    TemperaturePlaceholder: 'Optional short phrase for how things feel right now',
    FacetKindLabel: 'Kind',
    FacetStrengthLabel: 'Strength',
    FacetStatusLabel: 'Status',
    FacetTextLabel: 'Facet',
    FacetTextPlaceholder: 'Concise distinct feeling or dynamic',
    MilestoneSummaryLabel: 'Summary',
    MilestoneSummaryPlaceholder: 'Concise defining moment in this relationship',
    MilestoneWeightLabel: 'Weight',
    MilestoneFacetLabel: 'Linked facet (optional)',
    MilestoneFacetNone: 'None',
    MilestoneDayLabel: 'Day',
    MilestoneSceneLabel: 'Scene',
    Cancel: 'Cancel',
    Save: 'Save',
    Saving: 'Saving...',
    Edit: 'Edit',
    Fade: 'Fade',
    Delete: 'Delete',
    ClearReview: 'Clear review',
    ClearingReview: 'Clearing...',
    Expand: 'Details',
    Collapse: 'Hide details',
    AddFacet: 'Add facet',
    AddMilestone: 'Add milestone',
    FacetsHeadingPrefix: 'Facets (',
    FadedHeadingPrefix: 'Faded (',
    MilestonesHeadingPrefix: 'Milestones (',
    CloseParen: ')',
    NoFacets: 'No facets yet.',
    NoMilestones: 'No milestones yet.',
    HiddenBadge: 'Hidden',
    PinnedBadge: 'Pinned',
    NeedsReviewBadge: 'Needs review',
    TempPrefix: 'Now: ',
    RelArrow: ' -> ',
    KnownByPrefix: 'Known by: ',
    KnownByParticipantsOnly: 'participants only',
    DayPrefix: 'Day ',
    ScenePrefix: 'Scene ',
    TurnPrefix: 'Turn #',
    BracketOpen: '[',
    BracketClose: ']',
    Space: ' ',
    CommaSpace: ', ',
    RequiredStar: ' *',
    Prev: 'Prev',
    Next: 'Next',
    ShowingPrefix: 'Showing ',
    ShowingDash: '-',
    ShowingOf: ' of ',
    ZeroRelationships: '0 relationships',
    ConfirmDeleteRelTitle: 'Delete relationship?',
    ConfirmDeleteRelMessagePrefix: 'Delete the relationship with ',
    ConfirmDeleteFacetTitle: 'Delete facet?',
    ConfirmDeleteFacetMessagePrefix: 'Delete this facet: ',
    ConfirmDeleteMilestoneTitle: 'Delete milestone?',
    ConfirmDeleteMilestoneMessagePrefix: 'Delete this milestone: ',
    ConfirmDeleteSuffix: '?',
    ConfirmDeleteBtn: 'Delete',
    ToRequiredError: 'To entity is required.',
    BondRequiredError: 'Standing bond is required.',
    FacetTextRequiredError: 'Facet description is required.',
    MilestoneSummaryRequiredError: 'Milestone summary is required.',
    MilestoneDayInvalidError: 'Day must be a positive whole number (1 or greater).',
    MilestoneSceneInvalidError: 'Scene must be a positive whole number (1 or greater).',
  });

  static #Suffix = Object.freeze({
    Summary: '-summary',
    Retry: '-retry',
    AddBtn: '-add-btn',
    Form: '-form',
    Hidden: '-hidden',
    Pinned: '-pinned',
    KnowerPrefix: '-knower-',
    CustomKnowers: '-custom-knowers',
    From: '-from',
    To: '-to',
    Bond: '-bond',
    Temperature: '-temperature',
    Kind: '-kind',
    Strength: '-strength',
    Status: '-status',
    Text: '-text',
    SummaryInput: '-summary-input',
    Weight: '-weight',
    FacetSelect: '-facet-select',
    Day: '-day',
    Scene: '-scene',
    Cancel: '-cancel',
    Save: '-save',
    CardPrefix: '-card-',
    TogglePrefix: '-toggle-',
    EditPrefix: '-edit-',
    DeletePrefix: '-delete-',
    ClearReviewPrefix: '-clear-review-',
    FacetAddPrefix: '-facet-add-',
    FacetClearReviewPrefix: '-facet-clear-review-',
    FacetEditPrefix: '-facet-edit-',
    FacetFadePrefix: '-facet-fade-',
    FacetDeletePrefix: '-facet-delete-',
    MilestoneAddPrefix: '-milestone-add-',
    MilestoneClearReviewPrefix: '-milestone-clear-review-',
    MilestoneEditPrefix: '-milestone-edit-',
    MilestoneDeletePrefix: '-milestone-delete-',
    PrevBtn: '-prev',
    NextBtn: '-next',
  });

  static #Errors = Object.freeze({
    Options: 'RelationshipsSection options must be a plain object.',
    UnknownOptionPrefix: 'Unsupported RelationshipsSection option: ',
    DocumentRef: 'documentRef is required.',
    InvalidModePrefix: 'Unsupported RelationshipsSection mode: ',
    SectionId: 'sectionId must be a non-empty string.',
    IdPrefix: 'idPrefix must be a non-empty string.',
    RequestRender: 'requestRender must be a function.',
    OnChange: 'onChange callback is required for draft mode.',
    OnLoad: 'onLoadRelationships callback is required for live mode.',
  });

  static #DefaultPrefix = 'rel-section';
  static #DefaultLivePageSize = 10;
  static #DefaultDraftPageSize = 10;
  static #FromKindCharacter = 'character';
  static #Zero = 0;
  static #One = 1;
  static #DecimalRadix = 10;
  static #Empty = '';
  static #Comma = ',';
  static #DigitsPattern = /^\d+$/;

  #documentRef;
  #mode;
  #sectionId;
  #idPrefix;
  #collapsible;
  #isOpen;
  #disabled;
  #characterId;
  #characterName;
  #pageSize;
  #presetRelationships;
  #onChange;
  #onLoadRelationships;
  #onSaveRelationship;
  #onUpdateRelationship;
  #onDeleteRelationship;
  #onCreateFacet;
  #onUpdateFacet;
  #onDeleteFacet;
  #onCreateMilestone;
  #onUpdateMilestone;
  #onDeleteMilestone;
  #onConfirmDelete;
  #requestRender;
  #onChanged;
  #isCurrent;
  #element = null;
  #phase = RelationshipsSection.#Phase.Idle;
  #hasLoaded = false;
  #loadError = RelationshipsSection.#Empty;
  #items = [];
  #total = 0;
  #page = RelationshipsSection.#One;
  #expandedKeys = new Set();
  #editorMode = null;
  #targetRelKey = null;
  #targetChildKey = null;
  #draft = null;
  #initialDraftSnapshot = null;
  #saving = false;
  #clearingIds = new Set();
  #fetchSeq = RelationshipsSection.#Zero;
  #formError = RelationshipsSection.#Empty;
  #actionError = RelationshipsSection.#Empty;

  /**
   * @param {{documentRef: Document, mode: string, sectionId?: string, idPrefix?: string, collapsible?: boolean, isOpen?: boolean, disabled?: boolean, characterId?: string | null, characterName?: string, pageSize?: number, presetRelationships?: ReadonlyArray<object>, onChange?: ((nextList: Array<object>) => void) | null, onLoadRelationships?: ((params: object) => Promise<object>) | null, onSaveRelationship?: ((payload: object) => Promise<object>) | null, onUpdateRelationship?: ((relId: string, patch: object) => Promise<object>) | null, onDeleteRelationship?: ((relId: string) => Promise<object>) | null, onCreateFacet?: ((relId: string, payload: object) => Promise<object>) | null, onUpdateFacet?: ((relId: string, facetId: string, patch: object) => Promise<object>) | null, onDeleteFacet?: ((relId: string, facetId: string) => Promise<object>) | null, onCreateMilestone?: ((relId: string, payload: object) => Promise<object>) | null, onUpdateMilestone?: ((relId: string, milestoneId: string, patch: object) => Promise<object>) | null, onDeleteMilestone?: ((relId: string, milestoneId: string) => Promise<object>) | null, onConfirmDelete?: ((config: {title: string, message: string, confirmLabel: string, onConfirm: () => Promise<void> | void}) => void) | null, requestRender?: ((focusId?: string) => void) | null, onChanged?: (() => void) | null, isCurrent?: (() => boolean) | null}} [options]
   * @throws {TypeError}
   */
  constructor(options = {}) {
    const errors = RelationshipsSection.#Errors;
    const types = RelationshipsSection.#Type;
    if (options === null || typeof options !== types.Object || Array.isArray(options)) {
      throw new TypeError(errors.Options);
    }
    const allowedSet = new Set(RelationshipsSection.#AllowedOptionKeys);
    for (const key of Object.keys(options)) {
      if (!allowedSet.has(key)) {
        throw new TypeError(`${errors.UnknownOptionPrefix}${key}`);
      }
    }
    const symbolKeys = Object.getOwnPropertySymbols(options);
    if (symbolKeys.length > RelationshipsSection.#Zero) {
      throw new TypeError(`${errors.UnknownOptionPrefix}${String(symbolKeys[RelationshipsSection.#Zero])}`);
    }
    const {
      documentRef,
      mode = RelationshipsSection.AdapterMode.Draft,
      sectionId = RelationshipsSection.#DefaultPrefix,
      idPrefix = RelationshipsSection.#DefaultPrefix,
      collapsible = true,
      isOpen = false,
      disabled = false,
      characterId = null,
      characterName = RelationshipsSection.#Empty,
      pageSize = mode === RelationshipsSection.AdapterMode.Live
        ? RelationshipsSection.#DefaultLivePageSize
        : RelationshipsSection.#DefaultDraftPageSize,
      presetRelationships = [],
      onChange = null,
      onLoadRelationships = null,
      onSaveRelationship = null,
      onUpdateRelationship = null,
      onDeleteRelationship = null,
      onCreateFacet = null,
      onUpdateFacet = null,
      onDeleteFacet = null,
      onCreateMilestone = null,
      onUpdateMilestone = null,
      onDeleteMilestone = null,
      onConfirmDelete = null,
      requestRender = null,
      onChanged = null,
      isCurrent = null,
    } = options;

    if (documentRef === null || documentRef === undefined || typeof documentRef !== types.Object) {
      throw new TypeError(errors.DocumentRef);
    }
    if (
      mode !== RelationshipsSection.AdapterMode.Live &&
      mode !== RelationshipsSection.AdapterMode.Draft
    ) {
      throw new TypeError(`${errors.InvalidModePrefix}${String(mode)}`);
    }
    this.setIdentifiers({ sectionId, idPrefix });
    if (requestRender !== null && typeof requestRender !== types.Function) {
      throw new TypeError(errors.RequestRender);
    }
    if (mode === RelationshipsSection.AdapterMode.Draft && typeof onChange !== types.Function) {
      throw new TypeError(errors.OnChange);
    }
    if (
      mode === RelationshipsSection.AdapterMode.Live &&
      characterId !== null &&
      typeof onLoadRelationships !== types.Function
    ) {
      throw new TypeError(errors.OnLoad);
    }

    this.#documentRef = documentRef;
    this.#mode = mode;
    this.#collapsible = Boolean(collapsible);
    this.#isOpen = Boolean(isOpen);
    this.#disabled = Boolean(disabled);
    this.#characterId = typeof characterId === types.String && characterId.length > RelationshipsSection.#Zero
      ? characterId
      : null;
    this.#characterName = typeof characterName === types.String ? characterName : RelationshipsSection.#Empty;
    this.#pageSize = Number.isInteger(pageSize) && pageSize > RelationshipsSection.#Zero
      ? pageSize
      : RelationshipsSection.#DefaultLivePageSize;
    this.#presetRelationships = Array.isArray(presetRelationships)
      ? presetRelationships.map((entry) => RelationshipsSection.#clonePreset(entry))
      : [];
    this.#onChange = onChange;
    this.#onLoadRelationships = onLoadRelationships;
    this.#onSaveRelationship = onSaveRelationship;
    this.#onUpdateRelationship = onUpdateRelationship;
    this.#onDeleteRelationship = onDeleteRelationship;
    this.#onCreateFacet = onCreateFacet;
    this.#onUpdateFacet = onUpdateFacet;
    this.#onDeleteFacet = onDeleteFacet;
    this.#onCreateMilestone = onCreateMilestone;
    this.#onUpdateMilestone = onUpdateMilestone;
    this.#onDeleteMilestone = onDeleteMilestone;
    this.#onConfirmDelete = typeof onConfirmDelete === types.Function ? onConfirmDelete : null;
    this.#requestRender = requestRender;
    this.#onChanged = typeof onChanged === types.Function ? onChanged : null;
    this.#isCurrent = typeof isCurrent === types.Function ? isCurrent : () => true;
  }

  /**
   * @returns {boolean}
   */
  hasUnsavedChanges() {
    if (this.#draft === null) {
      return false;
    }
    return RelationshipsSection.#serializeDraft(this.#draft) !== this.#initialDraftSnapshot;
  }

  /**
   * @returns {void}
   */
  discardDraft() {
    this.#editorMode = null;
    this.#targetRelKey = null;
    this.#targetChildKey = null;
    this.#setDraft(null);
    this.#formError = RelationshipsSection.#Empty;
  }

  /**
   * @param {Document} doc
   * @param {object} relationship
   * @param {{idPrefix?: string, relKey?: string, cardId?: string, editBtnId?: string, deleteBtnId?: string, expanded?: boolean, onToggleExpand?: (() => void) | null, busy?: boolean, clearingReview?: boolean, clearingFacetIds?: Set<string> | null, clearingMilestoneIds?: Set<string> | null, showFrom?: boolean, showKnowers?: boolean, onEditRoot?: (() => void) | null, onDeleteRoot?: (() => void) | null, onClearReview?: (() => void | Promise<void>) | null, onAddFacet?: (() => void) | null, onClearFacetReview?: ((facet: object, facetIndex: number) => void | Promise<void>) | null, onEditFacet?: ((facet: object, facetIndex: number) => void) | null, onFadeFacet?: ((facet: object, facetIndex: number) => void | Promise<void>) | null, onDeleteFacet?: ((facet: object, facetIndex: number) => void) | null, onAddMilestone?: (() => void) | null, onClearMilestoneReview?: ((milestone: object, milestoneIndex: number) => void | Promise<void>) | null, onEditMilestone?: ((milestone: object, milestoneIndex: number) => void) | null, onDeleteMilestone?: ((milestone: object, milestoneIndex: number) => void) | null, inlineFormElement?: HTMLElement | null}} [options]
   * @returns {HTMLElement}
   */
  static renderRelationshipTreeCard(doc, relationship, options = {}) {
    const css = RelationshipsSection.#Css;
    const copy = RelationshipsSection.#Copy;
    const tag = RelationshipsSection.#Tag;
    const attr = RelationshipsSection.#Attr;
    const suffix = RelationshipsSection.#Suffix;
    const types = RelationshipsSection.#Type;
    const {
      idPrefix = RelationshipsSection.#DefaultPrefix,
      relKey: explicitRelKey = RelationshipsSection.#Empty,
      cardId = RelationshipsSection.#Empty,
      editBtnId = RelationshipsSection.#Empty,
      deleteBtnId = RelationshipsSection.#Empty,
      expanded = false,
      onToggleExpand = null,
      busy = false,
      clearingReview = false,
      clearingFacetIds = null,
      clearingMilestoneIds = null,
      showFrom = true,
      showKnowers = false,
      onEditRoot = null,
      onDeleteRoot = null,
      onClearReview = null,
      onAddFacet = null,
      onClearFacetReview = null,
      onEditFacet = null,
      onFadeFacet = null,
      onDeleteFacet = null,
      onAddMilestone = null,
      onClearMilestoneReview = null,
      onEditMilestone = null,
      onDeleteMilestone = null,
      inlineFormElement = null,
    } = options;

    const relKey = explicitRelKey.length > RelationshipsSection.#Zero
      ? explicitRelKey
      : String(relationship.id ?? RelationshipsSection.#Zero);
    const card = doc.createElement(tag.Div);
    card.id = cardId.length > RelationshipsSection.#Zero ? cardId : `${idPrefix}${suffix.CardPrefix}${relKey}`;
    card.className = css.Card;

    const topRow = doc.createElement(tag.Div);
    topRow.className = css.CardRow;

    const titleGroup = doc.createElement(tag.Div);
    titleGroup.className = css.CardTitleGroup;
    if (typeof relationship.code === types.String && relationship.code.length > RelationshipsSection.#Zero) {
      const codeBadge = doc.createElement(tag.Span);
      codeBadge.className = css.CodeBadge;
      codeBadge.textContent = `${copy.BracketOpen}${relationship.code}${copy.BracketClose}`;
      titleGroup.append(codeBadge);
    }
    const titleEl = doc.createElement(tag.Div);
    titleEl.className = css.CardTitle;
    const fromLabel = typeof relationship.fromLabel === types.String ? relationship.fromLabel : RelationshipsSection.#Empty;
    const toLabel = typeof relationship.toLabel === types.String ? relationship.toLabel : RelationshipsSection.#Empty;
    titleEl.textContent = showFrom && fromLabel.length > RelationshipsSection.#Zero
      ? `${fromLabel}${copy.RelArrow}${toLabel}`
      : toLabel;
    titleGroup.append(titleEl);

    const badgeRow = doc.createElement(tag.Div);
    badgeRow.className = css.BadgeRow;
    if (relationship.visibility === RelationshipsSection.Visibility.Hidden) {
      const hiddenBadge = doc.createElement(tag.Span);
      hiddenBadge.className = css.WarningPill;
      hiddenBadge.textContent = copy.HiddenBadge;
      badgeRow.append(hiddenBadge);
    }
    if (relationship.pinned === true) {
      const pinnedBadge = doc.createElement(tag.Span);
      pinnedBadge.className = css.DefaultPill;
      pinnedBadge.textContent = copy.PinnedBadge;
      badgeRow.append(pinnedBadge);
    }
    if (relationship.needsReview === true) {
      const reviewBadge = doc.createElement(tag.Span);
      reviewBadge.className = css.WarningPill;
      reviewBadge.textContent = copy.NeedsReviewBadge;
      badgeRow.append(reviewBadge);
    }

    topRow.append(titleGroup, badgeRow);
    card.append(topRow);

    const bondEl = doc.createElement(tag.P);
    bondEl.className = css.Copy;
    bondEl.textContent = typeof relationship.bond === types.String ? relationship.bond : RelationshipsSection.#Empty;
    card.append(bondEl);

    const temperature = typeof relationship.temperature === types.String
      ? relationship.temperature.trim()
      : RelationshipsSection.#Empty;
    if (temperature.length > RelationshipsSection.#Zero) {
      const tempEl = doc.createElement(tag.Div);
      tempEl.className = css.TempLine;
      tempEl.textContent = `${copy.TempPrefix}${temperature}`;
      card.append(tempEl);
    }

    if (showKnowers && relationship.visibility === RelationshipsSection.Visibility.Hidden) {
      card.append(RelationshipsSection.buildKnowersLine(doc, relationship.knowers));
    }

    const facets = Array.isArray(relationship.facets) ? relationship.facets : [];
    const milestones = Array.isArray(relationship.milestones) ? relationship.milestones : [];

    const cardActions = doc.createElement(tag.Div);
    cardActions.className = css.CardActions;
    if (typeof onToggleExpand === types.Function) {
      const toggleLabel = expanded
        ? copy.Collapse
        : `${copy.Expand} (${facets.length}/${milestones.length})`;
      const toggleBtn = RelationshipsSection.buildButton(doc, toggleLabel, {
        id: `${idPrefix}${suffix.TogglePrefix}${relKey}`,
        variant: RelationshipsSection.#Variant.Ghost,
        compact: true,
        onClick: onToggleExpand,
      });
      toggleBtn.setAttribute(attr.AriaExpanded, expanded ? attr.TrueStr : attr.FalseStr);
      cardActions.append(toggleBtn);
    }
    if (relationship.needsReview === true && typeof onClearReview === types.Function) {
      cardActions.append(
        RelationshipsSection.buildButton(doc, copy.ClearReview, {
          id: `${idPrefix}${suffix.ClearReviewPrefix}${relKey}`,
          variant: RelationshipsSection.#Variant.Secondary,
          compact: true,
          busy: clearingReview,
          busyLabel: copy.ClearingReview,
          disabled: busy,
          onClick: onClearReview,
        }),
      );
    }
    if (typeof onEditRoot === types.Function) {
      cardActions.append(
        RelationshipsSection.buildButton(doc, copy.Edit, {
          id: editBtnId.length > RelationshipsSection.#Zero ? editBtnId : `${idPrefix}${suffix.EditPrefix}${relKey}`,
          variant: RelationshipsSection.#Variant.Secondary,
          compact: true,
          disabled: busy,
          onClick: onEditRoot,
        }),
      );
    }
    if (typeof onDeleteRoot === types.Function) {
      cardActions.append(
        RelationshipsSection.buildButton(doc, copy.Delete, {
          id: deleteBtnId.length > RelationshipsSection.#Zero ? deleteBtnId : `${idPrefix}${suffix.DeletePrefix}${relKey}`,
          variant: RelationshipsSection.#Variant.Danger,
          compact: true,
          disabled: busy,
          onClick: onDeleteRoot,
        }),
      );
    }
    card.append(cardActions);

    if (expanded || inlineFormElement !== null) {
      const treeBody = doc.createElement(tag.Div);
      treeBody.className = css.TreeBody;

      const activeFacets = [];
      const fadedFacets = [];
      for (let facetIndex = RelationshipsSection.#Zero; facetIndex < facets.length; facetIndex += RelationshipsSection.#One) {
        const facet = facets[facetIndex];
        if (facet?.status === RelationshipsSection.FacetStatus.Faded) {
          fadedFacets.push({ facet, facetIndex });
        } else {
          activeFacets.push({ facet, facetIndex });
        }
      }

      const facetSection = doc.createElement(tag.Div);
      facetSection.className = css.Subsection;
      const facetHead = doc.createElement(tag.Div);
      facetHead.className = css.SubsectionHead;
      const facetTitle = doc.createElement(tag.H5);
      facetTitle.className = css.SubsectionTitle;
      facetTitle.textContent = `${copy.FacetsHeadingPrefix}${activeFacets.length}${copy.CloseParen}`;
      facetHead.append(facetTitle);
      if (typeof onAddFacet === types.Function) {
        facetHead.append(
          RelationshipsSection.buildButton(doc, copy.AddFacet, {
            id: `${idPrefix}${suffix.FacetAddPrefix}${relKey}`,
            variant: RelationshipsSection.#Variant.Secondary,
            compact: true,
            disabled: busy,
            onClick: onAddFacet,
          }),
        );
      }
      facetSection.append(facetHead);

      if (activeFacets.length === RelationshipsSection.#Zero && fadedFacets.length === RelationshipsSection.#Zero) {
        const emptyMeta = doc.createElement(tag.Div);
        emptyMeta.className = css.Meta;
        emptyMeta.textContent = copy.NoFacets;
        facetSection.append(emptyMeta);
      } else {
        const facetList = doc.createElement(tag.Div);
        facetList.className = css.Sublist;
        for (const entry of activeFacets) {
          facetList.append(
            RelationshipsSection.#buildFacetRow(doc, entry.facet, entry.facetIndex, {
              idPrefix,
              relKey,
              isFaded: false,
              busy,
              clearingReview: clearingFacetIds !== null && clearingFacetIds.has(entry.facet.id),
              onClearFacetReview,
              onEditFacet,
              onFadeFacet,
              onDeleteFacet,
            }),
          );
        }
        if (fadedFacets.length > RelationshipsSection.#Zero) {
          const fadedTitle = doc.createElement(tag.Div);
          fadedTitle.className = css.Meta;
          fadedTitle.textContent = `${copy.FadedHeadingPrefix}${fadedFacets.length}${copy.CloseParen}`;
          facetList.append(fadedTitle);
          for (const entry of fadedFacets) {
            facetList.append(
              RelationshipsSection.#buildFacetRow(doc, entry.facet, entry.facetIndex, {
                idPrefix,
                relKey,
                isFaded: true,
                busy,
                clearingReview: clearingFacetIds !== null && clearingFacetIds.has(entry.facet.id),
                onClearFacetReview,
                onEditFacet,
                onFadeFacet: null,
                onDeleteFacet,
              }),
            );
          }
        }
        facetSection.append(facetList);
      }
      treeBody.append(facetSection);

      const milestoneSection = doc.createElement(tag.Div);
      milestoneSection.className = css.Subsection;
      const milestoneHead = doc.createElement(tag.Div);
      milestoneHead.className = css.SubsectionHead;
      const milestoneTitle = doc.createElement(tag.H5);
      milestoneTitle.className = css.SubsectionTitle;
      milestoneTitle.textContent = `${copy.MilestonesHeadingPrefix}${milestones.length}${copy.CloseParen}`;
      milestoneHead.append(milestoneTitle);
      if (typeof onAddMilestone === types.Function) {
        milestoneHead.append(
          RelationshipsSection.buildButton(doc, copy.AddMilestone, {
            id: `${idPrefix}${suffix.MilestoneAddPrefix}${relKey}`,
            variant: RelationshipsSection.#Variant.Secondary,
            compact: true,
            disabled: busy,
            onClick: onAddMilestone,
          }),
        );
      }
      milestoneSection.append(milestoneHead);

      if (milestones.length === RelationshipsSection.#Zero) {
        const emptyMilestones = doc.createElement(tag.Div);
        emptyMilestones.className = css.Meta;
        emptyMilestones.textContent = copy.NoMilestones;
        milestoneSection.append(emptyMilestones);
      } else {
        const facetCodeById = new Map();
        for (const facet of facets) {
          if (typeof facet?.id === types.String && typeof facet?.code === types.String) {
            facetCodeById.set(facet.id, facet.code);
          }
        }
        const milestoneList = doc.createElement(tag.Div);
        milestoneList.className = css.Sublist;
        for (let milestoneIndex = RelationshipsSection.#Zero; milestoneIndex < milestones.length; milestoneIndex += RelationshipsSection.#One) {
          const milestone = milestones[milestoneIndex];
          const milestoneKey = String(milestone.id ?? milestoneIndex);
          const row = doc.createElement(tag.Div);
          row.className = css.MilestoneRow;

          const chipRow = doc.createElement(tag.Div);
          chipRow.className = css.ChipRow;
          if (typeof milestone.code === types.String && milestone.code.length > RelationshipsSection.#Zero) {
            const codeChip = doc.createElement(tag.Span);
            codeChip.className = css.CodeBadge;
            codeChip.textContent = `${copy.BracketOpen}${milestone.code}${copy.BracketClose}`;
            chipRow.append(codeChip);
          }
          const weightChip = doc.createElement(tag.Span);
          weightChip.className = milestone.weight === RelationshipsSection.MilestoneWeight.Core
            ? css.StatusPill
            : css.DefaultPill;
          weightChip.textContent = RelationshipsSection.EnumLabels.milestoneWeight[milestone.weight] ?? milestone.weight;
          chipRow.append(weightChip);

          if (Number.isInteger(milestone.day)) {
            const dayChip = doc.createElement(tag.Span);
            dayChip.className = css.DefaultPill;
            dayChip.textContent = `${copy.DayPrefix}${milestone.day}`;
            chipRow.append(dayChip);
          }
          if (Number.isInteger(milestone.sceneNumber)) {
            const sceneChip = doc.createElement(tag.Span);
            sceneChip.className = css.DefaultPill;
            sceneChip.textContent = `${copy.ScenePrefix}${milestone.sceneNumber}`;
            chipRow.append(sceneChip);
          }
          if (Number.isInteger(milestone.turnSeq)) {
            const turnChip = doc.createElement(tag.Span);
            turnChip.className = css.DefaultPill;
            turnChip.textContent = `${copy.TurnPrefix}${milestone.turnSeq}`;
            chipRow.append(turnChip);
          }
          if (typeof milestone.facetId === types.String && facetCodeById.has(milestone.facetId)) {
            const linkedChip = doc.createElement(tag.Span);
            linkedChip.className = css.CodeBadge;
            linkedChip.textContent = `${copy.BracketOpen}${facetCodeById.get(milestone.facetId)}${copy.BracketClose}`;
            chipRow.append(linkedChip);
          }
          if (milestone.visibility === RelationshipsSection.Visibility.Hidden) {
            const hiddenChip = doc.createElement(tag.Span);
            hiddenChip.className = css.WarningPill;
            hiddenChip.textContent = copy.HiddenBadge;
            chipRow.append(hiddenChip);
          }
          if (milestone.pinned === true) {
            const pinnedChip = doc.createElement(tag.Span);
            pinnedChip.className = css.DefaultPill;
            pinnedChip.textContent = copy.PinnedBadge;
            chipRow.append(pinnedChip);
          }
          if (milestone.needsReview === true) {
            const reviewChip = doc.createElement(tag.Span);
            reviewChip.className = css.WarningPill;
            reviewChip.textContent = copy.NeedsReviewBadge;
            chipRow.append(reviewChip);
          }
          row.append(chipRow);

          const summaryP = doc.createElement(tag.P);
          summaryP.className = css.Copy;
          summaryP.textContent = typeof milestone.summary === types.String
            ? milestone.summary
            : RelationshipsSection.#Empty;
          row.append(summaryP);

          const rowActions = doc.createElement(tag.Div);
          rowActions.className = css.CardActions;
          if (milestone.needsReview === true && typeof onClearMilestoneReview === types.Function) {
            rowActions.append(
              RelationshipsSection.buildButton(doc, copy.ClearReview, {
                id: `${idPrefix}${suffix.MilestoneClearReviewPrefix}${relKey}-${milestoneKey}`,
                variant: RelationshipsSection.#Variant.Secondary,
                compact: true,
                busy: clearingMilestoneIds !== null && clearingMilestoneIds.has(milestone.id),
                busyLabel: copy.ClearingReview,
                disabled: busy,
                onClick: () => onClearMilestoneReview(milestone, milestoneIndex),
              }),
            );
          }
          if (typeof onEditMilestone === types.Function) {
            rowActions.append(
              RelationshipsSection.buildButton(doc, copy.Edit, {
                id: `${idPrefix}${suffix.MilestoneEditPrefix}${relKey}-${milestoneKey}`,
                variant: RelationshipsSection.#Variant.Secondary,
                compact: true,
                disabled: busy,
                onClick: () => onEditMilestone(milestone, milestoneIndex),
              }),
            );
          }
          if (typeof onDeleteMilestone === types.Function) {
            rowActions.append(
              RelationshipsSection.buildButton(doc, copy.Delete, {
                id: `${idPrefix}${suffix.MilestoneDeletePrefix}${relKey}-${milestoneKey}`,
                variant: RelationshipsSection.#Variant.Danger,
                compact: true,
                disabled: busy,
                onClick: () => onDeleteMilestone(milestone, milestoneIndex),
              }),
            );
          }
          if (rowActions.children.length > RelationshipsSection.#Zero) {
            row.append(rowActions);
          }
          milestoneList.append(row);
        }
        milestoneSection.append(milestoneList);
      }
      treeBody.append(milestoneSection);

      if (inlineFormElement !== null) {
        treeBody.append(inlineFormElement);
      }
      card.append(treeBody);
    }

    return card;
  }

  /**
   * @param {Document} doc
   * @param {{from?: string, to?: string, bond: string, temperature: string, hidden: boolean, pinned: boolean, selectedKnowers?: Array<string>, customKnowers?: string}} draft
   * @param {{idPrefix?: string, ids?: Record<string, string>, headingText: string, showFrom?: boolean, showTo?: boolean, showKnowers?: boolean, knowerChoices?: ReadonlyArray<{key: string, label: string}>, saving?: boolean, errorMessage?: string, onDismissError?: (() => void) | null, onToggleHidden?: ((checked: boolean) => void) | null, onCancel: () => void, onSubmit: () => void | Promise<void>}} options
   * @returns {HTMLElement}
   */
  static buildRootForm(doc, draft, options) {
    const css = RelationshipsSection.#Css;
    const copy = RelationshipsSection.#Copy;
    const tag = RelationshipsSection.#Tag;
    const evt = RelationshipsSection.#Event;
    const suffix = RelationshipsSection.#Suffix;
    const types = RelationshipsSection.#Type;
    const {
      idPrefix = RelationshipsSection.#DefaultPrefix,
      ids = {},
      headingText,
      showFrom = false,
      showTo = true,
      showKnowers = false,
      knowerChoices = [],
      saving = false,
      errorMessage = RelationshipsSection.#Empty,
      onDismissError = null,
      onToggleHidden = null,
      onCancel,
      onSubmit,
    } = options;

    const formId = ids.form ?? `${idPrefix}${suffix.Form}`;
    const hiddenId = ids.hidden ?? `${idPrefix}${suffix.Hidden}`;
    const pinnedId = ids.pinned ?? `${idPrefix}${suffix.Pinned}`;
    const knowerPrefix = ids.knowerPrefix ?? `${idPrefix}${suffix.KnowerPrefix}`;
    const customKnowersId = ids.customKnowers ?? `${idPrefix}${suffix.CustomKnowers}`;
    const fromId = ids.from ?? `${idPrefix}${suffix.From}`;
    const toId = ids.to ?? `${idPrefix}${suffix.To}`;
    const bondId = ids.bond ?? `${idPrefix}${suffix.Bond}`;
    const temperatureId = ids.temperature ?? `${idPrefix}${suffix.Temperature}`;
    const cancelId = ids.cancel ?? `${idPrefix}${suffix.Cancel}`;
    const saveId = ids.save ?? `${idPrefix}${suffix.Save}`;

    const form = doc.createElement(tag.Form);
    form.id = formId;
    form.className = css.FormBox;

    const heading = doc.createElement(tag.H4);
    heading.className = css.FormTitle;
    heading.textContent = headingText;
    form.append(heading);

    RelationshipsSection.#appendVisibilityControls(doc, form, draft, {
      hiddenId,
      pinnedId,
      knowerPrefix,
      customKnowersId,
      showKnowers,
      knowerChoices,
      saving,
      onToggleHidden,
    });

    if (showFrom && showTo) {
      const fromInput = RelationshipsSection.#buildTextInput(doc, {
        id: fromId,
        value: draft.from ?? RelationshipsSection.#Empty,
        placeholder: copy.FromPlaceholder,
        required: true,
        disabled: saving,
        onInput: (nextVal) => {
          draft.from = nextVal;
        },
      });
      const toInput = RelationshipsSection.#buildTextInput(doc, {
        id: toId,
        value: draft.to ?? RelationshipsSection.#Empty,
        placeholder: copy.ToPlaceholder,
        required: true,
        disabled: saving,
        onInput: (nextVal) => {
          draft.to = nextVal;
        },
      });
      const endpointsGrid = doc.createElement(tag.Div);
      endpointsGrid.className = css.GridTwo;
      endpointsGrid.append(
        RelationshipsSection.buildField(doc, copy.FromLabel, fromInput, true),
        RelationshipsSection.buildField(doc, copy.ToLabel, toInput, true),
      );
      form.append(endpointsGrid);
    } else if (showTo) {
      const toInput = RelationshipsSection.#buildTextInput(doc, {
        id: toId,
        value: draft.to ?? RelationshipsSection.#Empty,
        placeholder: copy.ToPlaceholder,
        required: true,
        disabled: saving,
        onInput: (nextVal) => {
          draft.to = nextVal;
        },
      });
      form.append(RelationshipsSection.buildField(doc, copy.ToLabel, toInput, true));
    }

    const bondField = AutoGrowTextarea.build(doc, {
      id: bondId,
      value: draft.bond ?? RelationshipsSection.#Empty,
      placeholder: copy.BondPlaceholder,
      required: true,
      disabled: saving,
      onInput: (nextVal) => {
        draft.bond = nextVal;
      },
    });
    form.append(
      RelationshipsSection.buildField(doc, copy.BondLabel, bondField.wrapper, true, bondField.textarea.id),
    );

    const tempField = AutoGrowTextarea.build(doc, {
      id: temperatureId,
      value: draft.temperature ?? RelationshipsSection.#Empty,
      placeholder: copy.TemperaturePlaceholder,
      required: false,
      disabled: saving,
      onInput: (nextVal) => {
        draft.temperature = nextVal;
      },
    });
    form.append(
      RelationshipsSection.buildField(
        doc,
        copy.TemperatureLabel,
        tempField.wrapper,
        false,
        tempField.textarea.id,
      ),
    );

    RelationshipsSection.#appendFormErrorAndFooter(doc, form, {
      errorMessage,
      onDismissError,
      cancelId,
      saveId,
      saving,
      onCancel,
    });

    form.addEventListener(evt.Submit, async (event) => {
      event.preventDefault();
      if (!saving && typeof onSubmit === types.Function) {
        await onSubmit();
      }
    });

    return form;
  }

  /**
   * @param {Document} doc
   * @param {{kind: string, strength: string, status?: string, text: string, hidden: boolean, pinned: boolean, selectedKnowers?: Array<string>, customKnowers?: string}} draft
   * @param {{idPrefix?: string, headingText: string, showStatus?: boolean, showKnowers?: boolean, knowerChoices?: ReadonlyArray<{key: string, label: string}>, saving?: boolean, errorMessage?: string, onDismissError?: (() => void) | null, onToggleHidden?: ((checked: boolean) => void) | null, onCancel: () => void, onSubmit: () => void | Promise<void>}} options
   * @returns {HTMLElement}
   */
  static buildFacetForm(doc, draft, options) {
    const css = RelationshipsSection.#Css;
    const copy = RelationshipsSection.#Copy;
    const tag = RelationshipsSection.#Tag;
    const evt = RelationshipsSection.#Event;
    const suffix = RelationshipsSection.#Suffix;
    const types = RelationshipsSection.#Type;
    const {
      idPrefix = RelationshipsSection.#DefaultPrefix,
      headingText,
      showStatus = false,
      showKnowers = false,
      knowerChoices = [],
      saving = false,
      errorMessage = RelationshipsSection.#Empty,
      onDismissError = null,
      onToggleHidden = null,
      onCancel,
      onSubmit,
    } = options;

    const form = doc.createElement(tag.Form);
    form.id = `${idPrefix}${suffix.Form}`;
    form.className = css.FormBox;

    const heading = doc.createElement(tag.H4);
    heading.className = css.FormTitle;
    heading.textContent = headingText;
    form.append(heading);

    RelationshipsSection.#appendVisibilityControls(doc, form, draft, {
      hiddenId: `${idPrefix}${suffix.Hidden}`,
      pinnedId: `${idPrefix}${suffix.Pinned}`,
      knowerPrefix: `${idPrefix}${suffix.KnowerPrefix}`,
      customKnowersId: `${idPrefix}${suffix.CustomKnowers}`,
      showKnowers,
      knowerChoices,
      saving,
      onToggleHidden,
    });

    const kindSelect = RelationshipsSection.#buildSelect(
      doc,
      `${idPrefix}${suffix.Kind}`,
      RelationshipsSection.FacetKindOptions,
      draft.kind,
      saving,
      (nextVal) => {
        draft.kind = nextVal;
      },
    );
    const strengthSelect = RelationshipsSection.#buildSelect(
      doc,
      `${idPrefix}${suffix.Strength}`,
      RelationshipsSection.FacetStrengthOptions,
      draft.strength,
      saving,
      (nextVal) => {
        draft.strength = nextVal;
      },
    );
    const metaGrid = doc.createElement(tag.Div);
    metaGrid.className = css.GridTwo;
    metaGrid.append(
      RelationshipsSection.buildField(doc, copy.FacetKindLabel, kindSelect, true),
      RelationshipsSection.buildField(doc, copy.FacetStrengthLabel, strengthSelect, true),
    );
    form.append(metaGrid);

    if (showStatus) {
      const statusSelect = RelationshipsSection.#buildSelect(
        doc,
        `${idPrefix}${suffix.Status}`,
        RelationshipsSection.FacetStatusOptions,
        draft.status ?? RelationshipsSection.FacetStatus.Active,
        saving,
        (nextVal) => {
          draft.status = nextVal;
        },
      );
      form.append(RelationshipsSection.buildField(doc, copy.FacetStatusLabel, statusSelect, false));
    }

    const textField = AutoGrowTextarea.build(doc, {
      id: `${idPrefix}${suffix.Text}`,
      value: draft.text ?? RelationshipsSection.#Empty,
      placeholder: copy.FacetTextPlaceholder,
      required: true,
      disabled: saving,
      onInput: (nextVal) => {
        draft.text = nextVal;
      },
    });
    form.append(
      RelationshipsSection.buildField(
        doc,
        copy.FacetTextLabel,
        textField.wrapper,
        true,
        textField.textarea.id,
      ),
    );

    RelationshipsSection.#appendFormErrorAndFooter(doc, form, {
      errorMessage,
      onDismissError,
      cancelId: `${idPrefix}${suffix.Cancel}`,
      saveId: `${idPrefix}${suffix.Save}`,
      saving,
      onCancel,
    });

    form.addEventListener(evt.Submit, async (event) => {
      event.preventDefault();
      if (!saving && typeof onSubmit === types.Function) {
        await onSubmit();
      }
    });

    return form;
  }

  /**
   * @param {Document} doc
   * @param {{summary: string, weight: string, facetId?: string, day?: string, sceneNumber?: string, turnSeq?: string, hidden: boolean, pinned: boolean, selectedKnowers?: Array<string>, customKnowers?: string}} draft
   * @param {{idPrefix?: string, headingText: string, facets?: ReadonlyArray<object>, showFacetLink?: boolean, showTiming?: boolean, showKnowers?: boolean, knowerChoices?: ReadonlyArray<{key: string, label: string}>, saving?: boolean, errorMessage?: string, onDismissError?: (() => void) | null, onToggleHidden?: ((checked: boolean) => void) | null, onCancel: () => void, onSubmit: () => void | Promise<void>}} options
   * @returns {HTMLElement}
   */
  static buildMilestoneForm(doc, draft, options) {
    const css = RelationshipsSection.#Css;
    const copy = RelationshipsSection.#Copy;
    const tag = RelationshipsSection.#Tag;
    const evt = RelationshipsSection.#Event;
    const suffix = RelationshipsSection.#Suffix;
    const types = RelationshipsSection.#Type;
    const {
      idPrefix = RelationshipsSection.#DefaultPrefix,
      headingText,
      facets = [],
      showFacetLink = false,
      showTiming = false,
      showKnowers = false,
      knowerChoices = [],
      saving = false,
      errorMessage = RelationshipsSection.#Empty,
      onDismissError = null,
      onToggleHidden = null,
      onCancel,
      onSubmit,
    } = options;

    const form = doc.createElement(tag.Form);
    form.id = `${idPrefix}${suffix.Form}`;
    form.className = css.FormBox;

    const heading = doc.createElement(tag.H4);
    heading.className = css.FormTitle;
    heading.textContent = headingText;
    form.append(heading);

    RelationshipsSection.#appendVisibilityControls(doc, form, draft, {
      hiddenId: `${idPrefix}${suffix.Hidden}`,
      pinnedId: `${idPrefix}${suffix.Pinned}`,
      knowerPrefix: `${idPrefix}${suffix.KnowerPrefix}`,
      customKnowersId: `${idPrefix}${suffix.CustomKnowers}`,
      showKnowers,
      knowerChoices,
      saving,
      onToggleHidden,
    });

    const summaryField = AutoGrowTextarea.build(doc, {
      id: `${idPrefix}${suffix.SummaryInput}`,
      value: draft.summary ?? RelationshipsSection.#Empty,
      placeholder: copy.MilestoneSummaryPlaceholder,
      required: true,
      disabled: saving,
      onInput: (nextVal) => {
        draft.summary = nextVal;
      },
    });
    form.append(
      RelationshipsSection.buildField(
        doc,
        copy.MilestoneSummaryLabel,
        summaryField.wrapper,
        true,
        summaryField.textarea.id,
      ),
    );

    const weightSelect = RelationshipsSection.#buildSelect(
      doc,
      `${idPrefix}${suffix.Weight}`,
      RelationshipsSection.MilestoneWeightOptions,
      draft.weight ?? RelationshipsSection.MilestoneWeight.Core,
      saving,
      (nextVal) => {
        draft.weight = nextVal;
      },
    );

    if (showFacetLink && Array.isArray(facets) && facets.length > RelationshipsSection.#Zero) {
      const facetChoices = [
        { value: RelationshipsSection.#Empty, label: copy.MilestoneFacetNone },
        ...facets
          .filter((facet) => typeof facet?.id === types.String && facet.id.length > RelationshipsSection.#Zero)
          .map((facet) => {
            const codePart = typeof facet.code === types.String && facet.code.length > RelationshipsSection.#Zero
              ? `${copy.BracketOpen}${facet.code}${copy.BracketClose}${copy.Space}`
              : RelationshipsSection.#Empty;
            const kindLabel = RelationshipsSection.EnumLabels.facetKind[facet.kind] ?? facet.kind;
            return {
              value: facet.id,
              label: `${codePart}${kindLabel}: ${facet.text ?? RelationshipsSection.#Empty}`,
            };
          }),
      ];
      const facetSelect = RelationshipsSection.#buildSelect(
        doc,
        `${idPrefix}${suffix.FacetSelect}`,
        facetChoices,
        draft.facetId ?? RelationshipsSection.#Empty,
        saving,
        (nextVal) => {
          draft.facetId = nextVal;
        },
      );
      const topGrid = doc.createElement(tag.Div);
      topGrid.className = css.GridTwo;
      topGrid.append(
        RelationshipsSection.buildField(doc, copy.MilestoneWeightLabel, weightSelect, true),
        RelationshipsSection.buildField(doc, copy.MilestoneFacetLabel, facetSelect, false),
      );
      form.append(topGrid);
    } else {
      form.append(RelationshipsSection.buildField(doc, copy.MilestoneWeightLabel, weightSelect, true));
    }

    if (showTiming) {
      const timingGrid = doc.createElement(tag.Div);
      timingGrid.className = css.GridTwo;
      const dayInput = RelationshipsSection.#buildTextInput(doc, {
        id: `${idPrefix}${suffix.Day}`,
        type: RelationshipsSection.#Attr.TypeNumber,
        value: draft.day ?? RelationshipsSection.#Empty,
        placeholder: RelationshipsSection.#Empty,
        required: false,
        disabled: saving,
        onInput: (nextVal) => {
          draft.day = nextVal;
        },
      });
      const sceneInput = RelationshipsSection.#buildTextInput(doc, {
        id: `${idPrefix}${suffix.Scene}`,
        type: RelationshipsSection.#Attr.TypeNumber,
        value: draft.sceneNumber ?? RelationshipsSection.#Empty,
        placeholder: RelationshipsSection.#Empty,
        required: false,
        disabled: saving,
        onInput: (nextVal) => {
          draft.sceneNumber = nextVal;
        },
      });
      timingGrid.append(
        RelationshipsSection.buildField(doc, copy.MilestoneDayLabel, dayInput, false),
        RelationshipsSection.buildField(doc, copy.MilestoneSceneLabel, sceneInput, false),
      );
      form.append(timingGrid);
    }

    RelationshipsSection.#appendFormErrorAndFooter(doc, form, {
      errorMessage,
      onDismissError,
      cancelId: `${idPrefix}${suffix.Cancel}`,
      saveId: `${idPrefix}${suffix.Save}`,
      saving,
      onCancel,
    });

    form.addEventListener(evt.Submit, async (event) => {
      event.preventDefault();
      if (!saving && typeof onSubmit === types.Function) {
        await onSubmit();
      }
    });

    return form;
  }

  /**
   * @param {Document} doc
   * @param {string} labelText
   * @param {HTMLElement} control
   * @param {boolean} required
   * @param {string} [forId]
   * @returns {HTMLElement}
   */
  static buildField(doc, labelText, control, required, forId = RelationshipsSection.#Empty) {
    const css = RelationshipsSection.#Css;
    const tag = RelationshipsSection.#Tag;
    const attr = RelationshipsSection.#Attr;
    const wrapper = doc.createElement(tag.Div);
    wrapper.className = css.FieldGroup;
    const labelElement = doc.createElement(tag.Label);
    labelElement.className = css.FieldLabel;
    const resolvedFor = forId.length > RelationshipsSection.#Zero
      ? forId
      : (typeof control.id === RelationshipsSection.#Type.String ? control.id : RelationshipsSection.#Empty);
    if (resolvedFor.length > RelationshipsSection.#Zero) {
      labelElement.setAttribute(attr.For, resolvedFor);
    }
    labelElement.textContent = labelText;
    if (required) {
      const marker = doc.createElement(tag.Span);
      marker.className = css.RequiredMarker;
      marker.setAttribute(attr.AriaHidden, attr.TrueStr);
      marker.textContent = RelationshipsSection.#Copy.RequiredStar;
      labelElement.append(marker);
    }
    wrapper.append(labelElement, control);
    return wrapper;
  }

  /**
   * @param {Document} doc
   * @param {string} label
   * @param {{id?: string, variant?: string, compact?: boolean, type?: string, disabled?: boolean, busy?: boolean, busyLabel?: string, onClick?: (() => void | Promise<void>) | null}} [options]
   * @returns {HTMLButtonElement}
   */
  static buildButton(
    doc,
    label,
    {
      id = RelationshipsSection.#Empty,
      variant = RelationshipsSection.#Variant.Secondary,
      compact = false,
      type = RelationshipsSection.#Attr.TypeButton,
      disabled = false,
      busy = false,
      busyLabel = label,
      onClick = null,
    } = {},
  ) {
    const css = RelationshipsSection.#Css;
    const button = doc.createElement(RelationshipsSection.#Tag.Button);
    button.type = type;
    if (id.length > RelationshipsSection.#Zero) {
      button.id = id;
    }
    const classes = [css.Button];
    if (variant === RelationshipsSection.#Variant.Primary) {
      classes.push(css.Primary);
    } else if (variant === RelationshipsSection.#Variant.Ghost) {
      classes.push(css.Ghost);
    } else if (variant === RelationshipsSection.#Variant.Danger) {
      classes.push(css.Ghost, css.Danger);
    } else {
      classes.push(css.Secondary);
    }
    if (compact) {
      classes.push(css.Compact);
    }
    if (busy) {
      classes.push(css.Loading);
    }
    button.className = classes.join(RelationshipsSection.#Copy.Space);
    button.textContent = busy ? busyLabel : label;
    button.disabled = Boolean(disabled || busy);
    if (typeof onClick === RelationshipsSection.#Type.Function) {
      button.addEventListener(RelationshipsSection.#Event.Click, onClick);
    }
    return button;
  }

  /**
   * @param {ReadonlyArray<string>} selectedKnowers
   * @param {string} customKnowers
   * @returns {Array<string>}
   */
  static collectKnowers(selectedKnowers, customKnowers) {
    const selected = Array.isArray(selectedKnowers) ? selectedKnowers : [];
    const customText = typeof customKnowers === RelationshipsSection.#Type.String
      ? customKnowers
      : RelationshipsSection.#Empty;
    const customList = customText
      .split(RelationshipsSection.#Comma)
      .map((entry) => entry.trim())
      .filter((entry) => entry.length > RelationshipsSection.#Zero);
    return [...new Set([...selected, ...customList])];
  }

  /**
   * @param {unknown} rawValue
   * @returns {{valid: boolean, value: number | null}}
   */
  static parseOptionalPositiveInt(rawValue) {
    const trimmed = String(rawValue ?? RelationshipsSection.#Empty).trim();
    if (trimmed.length === RelationshipsSection.#Zero) {
      return { valid: true, value: null };
    }
    if (!RelationshipsSection.#DigitsPattern.test(trimmed)) {
      return { valid: false, value: null };
    }
    const parsed = Number.parseInt(trimmed, RelationshipsSection.#DecimalRadix);
    if (!Number.isSafeInteger(parsed) || parsed < RelationshipsSection.#One) {
      return { valid: false, value: null };
    }
    return { valid: true, value: parsed };
  }

  /**
   * @param {{sectionId: string, idPrefix: string}} identifiers
   * @returns {void}
   * @throws {TypeError}
   */
  setIdentifiers({ sectionId, idPrefix }) {
    const types = RelationshipsSection.#Type;
    if (typeof sectionId !== types.String || sectionId.trim().length === RelationshipsSection.#Zero) {
      throw new TypeError(RelationshipsSection.#Errors.SectionId);
    }
    if (typeof idPrefix !== types.String || idPrefix.trim().length === RelationshipsSection.#Zero) {
      throw new TypeError(RelationshipsSection.#Errors.IdPrefix);
    }
    this.#sectionId = sectionId;
    this.#idPrefix = idPrefix;
  }

  /**
   * @param {ReadonlyArray<object>} nextList
   * @returns {void}
   */
  setPresetRelationships(nextList) {
    this.#presetRelationships = Array.isArray(nextList)
      ? nextList.map((entry) => RelationshipsSection.#clonePreset(entry))
      : [];
  }

  /**
   * @param {boolean} disabled
   * @returns {void}
   */
  setDisabled(disabled) {
    this.#disabled = Boolean(disabled);
  }

  /**
   * @returns {Promise<void>}
   */
  async load() {
    if (
      this.#mode !== RelationshipsSection.AdapterMode.Live ||
      this.#characterId === null ||
      this.#phase !== RelationshipsSection.#Phase.Idle ||
      !this.#isCurrent()
    ) {
      return;
    }
    await this.#fetchLivePage(this.#page);
  }

  /**
   * @returns {Promise<void>}
   */
  async reload() {
    if (
      this.#mode !== RelationshipsSection.AdapterMode.Live ||
      this.#characterId === null ||
      !this.#isCurrent()
    ) {
      return;
    }
    await this.#fetchLivePage(this.#page);
  }

  /**
   * @returns {HTMLElement}
   */
  build() {
    const doc = this.#documentRef;
    const css = RelationshipsSection.#Css;
    const copy = RelationshipsSection.#Copy;
    const tag = RelationshipsSection.#Tag;
    const suffix = RelationshipsSection.#Suffix;
    const types = RelationshipsSection.#Type;
    const isLive = this.#mode === RelationshipsSection.AdapterMode.Live;
    const body = doc.createElement(tag.Div);
    body.className = this.#collapsible ? css.SectionBody : css.InlineRoot;

    if (isLive && this.#characterId === null) {
      const note = doc.createElement(tag.P);
      note.className = css.Meta;
      note.textContent = copy.UnsavedNote;
      body.append(note);
    } else if (
      isLive &&
      (this.#phase === RelationshipsSection.#Phase.Idle || this.#phase === RelationshipsSection.#Phase.Loading) &&
      this.#items.length === RelationshipsSection.#Zero
    ) {
      const loadingNote = doc.createElement(tag.P);
      loadingNote.className = css.Meta;
      loadingNote.textContent = copy.LoadingText;
      body.append(loadingNote);
    } else if (
      isLive &&
      this.#phase === RelationshipsSection.#Phase.Failed &&
      this.#items.length === RelationshipsSection.#Zero
    ) {
      body.append(
        AlertBanner.build({
          documentRef: doc,
          message: this.#loadError,
          className: css.AlertDanger,
          isAlertRole: true,
        }),
        RelationshipsSection.buildButton(doc, copy.Retry, {
          id: `${this.#idPrefix}${suffix.Retry}`,
          variant: RelationshipsSection.#Variant.Secondary,
          compact: true,
          onClick: async () => {
            await this.#fetchLivePage(this.#page);
          },
        }),
      );
    } else {
      const totalCount = isLive ? this.#total : this.#presetRelationships.length;
      const header = doc.createElement(tag.Div);
      header.className = css.Header;
      if (!this.#collapsible) {
        const titleEl = doc.createElement(tag.H4);
        titleEl.className = css.Title;
        titleEl.textContent = `${copy.SectionTitle} (${totalCount})`;
        header.append(titleEl);
      }
      header.append(
        RelationshipsSection.buildButton(doc, copy.AddRelationship, {
          id: `${this.#idPrefix}${suffix.AddBtn}`,
          variant: RelationshipsSection.#Variant.Primary,
          compact: true,
          disabled: this.#disabled || this.#saving,
          onClick: () => {
            if (this.#editorMode === RelationshipsSection.#EditorMode.RootAdd) {
              this.#closeEditor();
            } else {
              this.#editorMode = RelationshipsSection.#EditorMode.RootAdd;
              this.#targetRelKey = null;
              this.#targetChildKey = null;
              this.#formError = RelationshipsSection.#Empty;
              this.#setDraft({
                to: RelationshipsSection.#Empty,
                bond: RelationshipsSection.#Empty,
                temperature: RelationshipsSection.#Empty,
                hidden: true,
                pinned: !isLive,
              });
              this.#notifyRender(`${this.#idPrefix}${suffix.To}`);
            }
          },
        }),
      );
      body.append(header);

      if (isLive && this.#loadError.length > RelationshipsSection.#Zero) {
        body.append(
          this.#buildDismissibleError(this.#loadError, () => {
            this.#loadError = RelationshipsSection.#Empty;
            this.#notifyRender();
          }),
        );
      }

      if (this.#actionError.length > RelationshipsSection.#Zero) {
        body.append(
          this.#buildDismissibleError(this.#actionError, () => {
            this.#actionError = RelationshipsSection.#Empty;
            this.#notifyRender();
          }),
        );
      }

      if (
        this.#editorMode === RelationshipsSection.#EditorMode.RootAdd ||
        this.#editorMode === RelationshipsSection.#EditorMode.RootEdit
      ) {
        const isEdit = this.#editorMode === RelationshipsSection.#EditorMode.RootEdit;
        let targetEntry = null;
        if (isEdit && this.#targetRelKey !== null) {
          if (isLive) {
            const foundIdx = this.#items.findIndex(
              (item, itemIdx) => String(item.id ?? itemIdx) === this.#targetRelKey,
            );
            if (foundIdx >= RelationshipsSection.#Zero) {
              targetEntry = { key: this.#targetRelKey, index: foundIdx, relationship: this.#items[foundIdx] };
            }
          } else {
            const parsedIdx = Number.parseInt(this.#targetRelKey, RelationshipsSection.#DecimalRadix);
            if (
              Number.isInteger(parsedIdx) &&
              parsedIdx >= RelationshipsSection.#Zero &&
              parsedIdx < this.#presetRelationships.length
            ) {
              targetEntry = {
                key: this.#targetRelKey,
                index: parsedIdx,
                relationship: this.#presetRelationships[parsedIdx],
              };
            }
          }
        }
        const headingText = isEdit && targetEntry !== null
          ? `${copy.EditRootHeadingPrefix}${targetEntry.relationship.toLabel ?? RelationshipsSection.#Empty}`
          : copy.AddRootHeading;

        body.append(
          RelationshipsSection.buildRootForm(doc, this.#draft, {
            idPrefix: this.#idPrefix,
            headingText,
            showFrom: false,
            showTo: !isEdit || !isLive,
            showKnowers: false,
            saving: this.#saving,
            errorMessage: this.#formError,
            onDismissError: () => {
              this.#formError = RelationshipsSection.#Empty;
              this.#notifyRender();
            },
            onCancel: () => {
              this.#closeEditor();
            },
            onSubmit: async () => {
              const isRootEdit = isEdit && targetEntry !== null;
              const rawTo = this.#draft.to ?? RelationshipsSection.#Empty;
              const rawBond = this.#draft.bond ?? RelationshipsSection.#Empty;
              const rawTemperature = this.#draft.temperature ?? RelationshipsSection.#Empty;
              const trimmedTo = rawTo.trim();
              const trimmedBond = rawBond.trim();
              const trimmedTemperature = rawTemperature.trim();
              const visibility = this.#draft.hidden
                ? RelationshipsSection.Visibility.Hidden
                : RelationshipsSection.Visibility.Public;
              const pinned = Boolean(this.#draft.pinned);

              if (!isLive) {
                const existingTargets = new Set();
                for (let idx = RelationshipsSection.#Zero; idx < this.#presetRelationships.length; idx += RelationshipsSection.#One) {
                  if (isRootEdit && idx === targetEntry.index) {
                    continue;
                  }
                  const normalizedExisting = BuilderDraftState.normalizePresetTarget(this.#presetRelationships[idx].toLabel);
                  if (normalizedExisting.length > RelationshipsSection.#Zero) {
                    existingTargets.add(normalizedExisting);
                  }
                }
                const rootError = BuilderDraftState.validatePresetRoot(
                  {
                    toLabel: rawTo,
                    bond: rawBond,
                    temperature: rawTemperature,
                    visibility,
                    pinned,
                  },
                  { existingTargets },
                );
                if (rootError !== null) {
                  this.#formError = rootError;
                  this.#notifyRender();
                  return;
                }
                const nextList = this.#presetRelationships.map((entry) => RelationshipsSection.#clonePreset(entry));
                if (isRootEdit) {
                  nextList[targetEntry.index] = {
                    ...nextList[targetEntry.index],
                    toLabel: trimmedTo,
                    bond: trimmedBond,
                    temperature: trimmedTemperature,
                    visibility,
                    pinned,
                  };
                } else {
                  nextList.push({
                    toLabel: trimmedTo,
                    bond: trimmedBond,
                    temperature: trimmedTemperature,
                    visibility,
                    pinned,
                    facets: [],
                    milestones: [],
                  });
                }
                this.#commitDraftList(nextList);
                this.#closeEditor();
                return;
              }

              if (!isRootEdit && trimmedTo.length === RelationshipsSection.#Zero) {
                this.#formError = copy.ToRequiredError;
                this.#notifyRender();
                return;
              }
              if (trimmedBond.length === RelationshipsSection.#Zero) {
                this.#formError = copy.BondRequiredError;
                this.#notifyRender();
                return;
              }

              await this.#runLiveMutation(async () => {
                if (isRootEdit && typeof this.#onUpdateRelationship === types.Function) {
                  await this.#onUpdateRelationship(targetEntry.relationship.id, {
                    bond: trimmedBond,
                    temperature: trimmedTemperature,
                    visibility,
                    pinned,
                    needsReview: false,
                  });
                } else if (typeof this.#onSaveRelationship === types.Function) {
                  const payload = {
                    fromKind: RelationshipsSection.#FromKindCharacter,
                    fromRef: this.#characterId,
                    fromLabel: this.#characterName,
                    to: isRootEdit ? targetEntry.relationship.toLabel : trimmedTo,
                    bond: trimmedBond,
                    temperature: trimmedTemperature,
                    visibility,
                    pinned,
                  };
                  if (isRootEdit) {
                    payload.toKind = targetEntry.relationship.toKind;
                    payload.toRef = targetEntry.relationship.toRef;
                    payload.toLabel = targetEntry.relationship.toLabel;
                  }
                  await this.#onSaveRelationship(payload);
                }
              });
            },
          }),
        );
      }

      const pageSlice = [];
      if (isLive) {
        for (let idx = RelationshipsSection.#Zero; idx < this.#items.length; idx += RelationshipsSection.#One) {
          pageSlice.push({
            key: String(this.#items[idx].id ?? idx),
            index: idx,
            relationship: this.#items[idx],
          });
        }
      } else {
        const startIdx = (this.#page - RelationshipsSection.#One) * this.#pageSize;
        const endIdx = Math.min(startIdx + this.#pageSize, this.#presetRelationships.length);
        for (let idx = startIdx; idx < endIdx; idx += RelationshipsSection.#One) {
          pageSlice.push({
            key: String(idx),
            index: idx,
            relationship: this.#presetRelationships[idx],
          });
        }
      }

      if (pageSlice.length === RelationshipsSection.#Zero) {
        body.append(
          AlertBanner.build({
            documentRef: doc,
            message: copy.EmptyList,
            className: css.AlertInfo,
          }),
        );
      } else {
        const listEl = doc.createElement(tag.Div);
        listEl.className = css.List;
        for (const entry of pageSlice) {
          const rel = entry.relationship;
          const relKey = entry.key;
          const relIndex = entry.index;
          const isExpanded = this.#expandedKeys.has(relKey);
          let inlineForm = null;
          if (this.#targetRelKey === relKey) {
            if (
              this.#editorMode === RelationshipsSection.#EditorMode.FacetAdd ||
              this.#editorMode === RelationshipsSection.#EditorMode.FacetEdit
            ) {
              const isFacetEdit = this.#editorMode === RelationshipsSection.#EditorMode.FacetEdit;
              inlineForm = RelationshipsSection.buildFacetForm(doc, this.#draft, {
                idPrefix: this.#idPrefix,
                headingText: isFacetEdit ? copy.EditFacetHeading : copy.AddFacetHeading,
                showStatus: isLive && isFacetEdit,
                showKnowers: false,
                saving: this.#saving,
                errorMessage: this.#formError,
                onDismissError: () => {
                  this.#formError = RelationshipsSection.#Empty;
                  this.#notifyRender();
                },
                onCancel: () => {
                  this.#closeEditor();
                },
                onSubmit: async () => {
                  const rawText = this.#draft.text ?? RelationshipsSection.#Empty;
                  const trimmedText = rawText.trim();
                  const visibility = this.#draft.hidden
                    ? RelationshipsSection.Visibility.Hidden
                    : RelationshipsSection.Visibility.Public;
                  const pinned = Boolean(this.#draft.pinned);
                  if (!isLive) {
                    const facetError = BuilderDraftState.validatePresetFacet({
                      kind: this.#draft.kind,
                      strength: this.#draft.strength,
                      text: rawText,
                      visibility,
                      pinned,
                    });
                    if (facetError !== null) {
                      this.#formError = facetError;
                      this.#notifyRender();
                      return;
                    }
                    const nextList = this.#presetRelationships.map((preset) => RelationshipsSection.#clonePreset(preset));
                    const targetPreset = nextList[relIndex];
                    const nextFacet = {
                      kind: this.#draft.kind,
                      strength: this.#draft.strength,
                      text: trimmedText,
                      visibility,
                      pinned,
                    };
                    if (isFacetEdit) {
                      const editIdx = Number.parseInt(this.#targetChildKey, RelationshipsSection.#DecimalRadix);
                      if (
                        Number.isInteger(editIdx) &&
                        editIdx >= RelationshipsSection.#Zero &&
                        editIdx < targetPreset.facets.length
                      ) {
                        targetPreset.facets[editIdx] = nextFacet;
                      }
                    } else {
                      targetPreset.facets.push(nextFacet);
                    }
                    this.#commitDraftList(nextList);
                    this.#closeEditor();
                    return;
                  }
                  if (trimmedText.length === RelationshipsSection.#Zero) {
                    this.#formError = copy.FacetTextRequiredError;
                    this.#notifyRender();
                    return;
                  }
                  await this.#runLiveMutation(async () => {
                    if (isFacetEdit && typeof this.#onUpdateFacet === types.Function) {
                      await this.#onUpdateFacet(rel.id, this.#targetChildKey, {
                        kind: this.#draft.kind,
                        strength: this.#draft.strength,
                        status: this.#draft.status,
                        text: trimmedText,
                        visibility,
                        pinned,
                        needsReview: false,
                      });
                    } else if (!isFacetEdit && typeof this.#onCreateFacet === types.Function) {
                      await this.#onCreateFacet(rel.id, {
                        kind: this.#draft.kind,
                        strength: this.#draft.strength,
                        text: trimmedText,
                        visibility,
                        pinned,
                      });
                    }
                  });
                },
              });
            } else if (
              this.#editorMode === RelationshipsSection.#EditorMode.MilestoneAdd ||
              this.#editorMode === RelationshipsSection.#EditorMode.MilestoneEdit
            ) {
              const isMilestoneEdit = this.#editorMode === RelationshipsSection.#EditorMode.MilestoneEdit;
              inlineForm = RelationshipsSection.buildMilestoneForm(doc, this.#draft, {
                idPrefix: this.#idPrefix,
                headingText: isMilestoneEdit ? copy.EditMilestoneHeading : copy.AddMilestoneHeading,
                facets: Array.isArray(rel.facets) ? rel.facets : [],
                showFacetLink: isLive,
                showTiming: true,
                showKnowers: false,
                saving: this.#saving,
                errorMessage: this.#formError,
                onDismissError: () => {
                  this.#formError = RelationshipsSection.#Empty;
                  this.#notifyRender();
                },
                onCancel: () => {
                  this.#closeEditor();
                },
                onSubmit: async () => {
                  const rawSummary = this.#draft.summary ?? RelationshipsSection.#Empty;
                  const trimmedSummary = rawSummary.trim();
                  const visibility = this.#draft.hidden
                    ? RelationshipsSection.Visibility.Hidden
                    : RelationshipsSection.Visibility.Public;
                  const pinned = Boolean(this.#draft.pinned);
                  const dayCheck = RelationshipsSection.parseOptionalPositiveInt(this.#draft.day);
                  if (!dayCheck.valid) {
                    this.#formError = copy.MilestoneDayInvalidError;
                    this.#notifyRender();
                    return;
                  }
                  const sceneCheck = RelationshipsSection.parseOptionalPositiveInt(this.#draft.sceneNumber);
                  if (!sceneCheck.valid) {
                    this.#formError = copy.MilestoneSceneInvalidError;
                    this.#notifyRender();
                    return;
                  }
                  const day = dayCheck.value;
                  const sceneNumber = sceneCheck.value;
                  if (!isLive) {
                    const currentPreset = this.#presetRelationships[relIndex];
                    const editIdx = isMilestoneEdit
                      ? Number.parseInt(this.#targetChildKey, RelationshipsSection.#DecimalRadix)
                      : null;
                    const hasValidEditIdx = isMilestoneEdit &&
                      Number.isInteger(editIdx) &&
                      editIdx >= RelationshipsSection.#Zero &&
                      editIdx < (currentPreset?.milestones?.length ?? RelationshipsSection.#Zero);
                    const existingTurnSeq = hasValidEditIdx
                      ? (currentPreset.milestones[editIdx]?.turnSeq ?? null)
                      : null;
                    const milestoneError = BuilderDraftState.validatePresetMilestone({
                      summary: rawSummary,
                      weight: this.#draft.weight,
                      day,
                      sceneNumber,
                      turnSeq: existingTurnSeq,
                      visibility,
                      pinned,
                    });
                    if (milestoneError !== null) {
                      this.#formError = milestoneError;
                      this.#notifyRender();
                      return;
                    }
                    const nextList = this.#presetRelationships.map((preset) => RelationshipsSection.#clonePreset(preset));
                    const targetPreset = nextList[relIndex];
                    const nextMilestone = {
                      summary: trimmedSummary,
                      weight: this.#draft.weight,
                      day,
                      sceneNumber,
                      turnSeq: existingTurnSeq,
                      visibility,
                      pinned,
                    };
                    if (isMilestoneEdit) {
                      if (hasValidEditIdx) {
                        targetPreset.milestones[editIdx] = nextMilestone;
                      }
                    } else {
                      targetPreset.milestones.push(nextMilestone);
                    }
                    this.#commitDraftList(nextList);
                    this.#closeEditor();
                    return;
                  }
                  if (trimmedSummary.length === RelationshipsSection.#Zero) {
                    this.#formError = copy.MilestoneSummaryRequiredError;
                    this.#notifyRender();
                    return;
                  }
                  const facetId = typeof this.#draft.facetId === types.String &&
                    this.#draft.facetId.trim().length > RelationshipsSection.#Zero
                    ? this.#draft.facetId.trim()
                    : null;
                  await this.#runLiveMutation(async () => {
                    if (isMilestoneEdit && typeof this.#onUpdateMilestone === types.Function) {
                      await this.#onUpdateMilestone(rel.id, this.#targetChildKey, {
                        summary: trimmedSummary,
                        weight: this.#draft.weight,
                        facetId,
                        day,
                        sceneNumber,
                        visibility,
                        pinned,
                        needsReview: false,
                      });
                    } else if (!isMilestoneEdit && typeof this.#onCreateMilestone === types.Function) {
                      await this.#onCreateMilestone(rel.id, {
                        summary: trimmedSummary,
                        weight: this.#draft.weight,
                        facetId,
                        day,
                        sceneNumber,
                        visibility,
                        pinned,
                      });
                    }
                  });
                },
              });
            }
          }

          listEl.append(
            RelationshipsSection.renderRelationshipTreeCard(doc, rel, {
              idPrefix: this.#idPrefix,
              relKey,
              expanded: isExpanded,
              busy: this.#disabled || this.#saving,
              clearingReview: isLive && this.#clearingIds.has(rel.id),
              clearingFacetIds: isLive ? this.#clearingIds : null,
              clearingMilestoneIds: isLive ? this.#clearingIds : null,
              showFrom: false,
              showKnowers: false,
              onToggleExpand: () => {
                if (this.#expandedKeys.has(relKey)) {
                  this.#expandedKeys.delete(relKey);
                } else {
                  this.#expandedKeys.add(relKey);
                }
                this.#notifyRender();
              },
              onClearReview: isLive && rel.needsReview === true && typeof this.#onUpdateRelationship === types.Function
                ? () => this.#runClearReview(rel.id, () => this.#onUpdateRelationship(rel.id, { needsReview: false }))
                : null,
              onEditRoot: () => {
                this.#editorMode = RelationshipsSection.#EditorMode.RootEdit;
                this.#targetRelKey = relKey;
                this.#targetChildKey = null;
                this.#formError = RelationshipsSection.#Empty;
                this.#setDraft({
                  to: rel.toLabel ?? RelationshipsSection.#Empty,
                  bond: rel.bond ?? RelationshipsSection.#Empty,
                  temperature: rel.temperature ?? RelationshipsSection.#Empty,
                  hidden: rel.visibility === RelationshipsSection.Visibility.Hidden,
                  pinned: Boolean(rel.pinned),
                });
                this.#notifyRender(`${this.#idPrefix}${suffix.Bond}`);
              },
              onDeleteRoot: () => {
                this.#requestDelete(
                  copy.ConfirmDeleteRelTitle,
                  `${copy.ConfirmDeleteRelMessagePrefix}${rel.toLabel ?? RelationshipsSection.#Empty}${copy.ConfirmDeleteSuffix}`,
                  async () => {
                    if (!isLive) {
                      const nextList = this.#presetRelationships
                        .filter((unusedEntry, idx) => idx !== relIndex)
                        .map((preset) => RelationshipsSection.#clonePreset(preset));
                      this.#commitDraftList(nextList);
                      return;
                    }
                    if (typeof this.#onDeleteRelationship === types.Function) {
                      await this.#runLiveAction(async () => {
                        await this.#onDeleteRelationship(rel.id);
                      });
                    }
                  },
                );
              },
              onAddFacet: () => {
                this.#expandedKeys.add(relKey);
                this.#editorMode = RelationshipsSection.#EditorMode.FacetAdd;
                this.#targetRelKey = relKey;
                this.#targetChildKey = null;
                this.#formError = RelationshipsSection.#Empty;
                this.#setDraft({
                  kind: RelationshipsSection.FacetKind.Trusts,
                  strength: RelationshipsSection.FacetStrength.Steady,
                  status: RelationshipsSection.FacetStatus.Active,
                  text: RelationshipsSection.#Empty,
                  hidden: rel.visibility === RelationshipsSection.Visibility.Hidden,
                  pinned: Boolean(rel.pinned),
                });
                this.#notifyRender(`${this.#idPrefix}${suffix.Text}`);
              },
              onClearFacetReview: isLive && typeof this.#onUpdateFacet === types.Function
                ? (facet) => this.#runClearReview(facet.id, () => this.#onUpdateFacet(rel.id, facet.id, { needsReview: false }))
                : null,
              onEditFacet: (facet, facetIndex) => {
                this.#expandedKeys.add(relKey);
                this.#editorMode = RelationshipsSection.#EditorMode.FacetEdit;
                this.#targetRelKey = relKey;
                this.#targetChildKey = isLive ? facet.id : String(facetIndex);
                this.#formError = RelationshipsSection.#Empty;
                this.#setDraft({
                  kind: facet.kind ?? RelationshipsSection.FacetKind.Likes,
                  strength: facet.strength ?? RelationshipsSection.FacetStrength.Steady,
                  status: facet.status ?? RelationshipsSection.FacetStatus.Active,
                  text: facet.text ?? RelationshipsSection.#Empty,
                  hidden: facet.visibility === RelationshipsSection.Visibility.Hidden,
                  pinned: Boolean(facet.pinned),
                });
                this.#notifyRender(`${this.#idPrefix}${suffix.Text}`);
              },
              onFadeFacet: isLive && typeof this.#onUpdateFacet === types.Function
                ? async (facet) => {
                  await this.#runLiveAction(async () => {
                    await this.#onUpdateFacet(rel.id, facet.id, {
                      status: RelationshipsSection.FacetStatus.Faded,
                      needsReview: false,
                    });
                  });
                }
                : null,
              onDeleteFacet: (facet, facetIndex) => {
                this.#requestDelete(
                  copy.ConfirmDeleteFacetTitle,
                  `${copy.ConfirmDeleteFacetMessagePrefix}${facet.text ?? RelationshipsSection.#Empty}${copy.ConfirmDeleteSuffix}`,
                  async () => {
                    if (!isLive) {
                      const nextList = this.#presetRelationships.map((preset) => RelationshipsSection.#clonePreset(preset));
                      if (nextList[relIndex] !== undefined) {
                        nextList[relIndex].facets.splice(facetIndex, RelationshipsSection.#One);
                      }
                      this.#commitDraftList(nextList);
                      return;
                    }
                    if (typeof this.#onDeleteFacet === types.Function) {
                      await this.#runLiveAction(async () => {
                        await this.#onDeleteFacet(rel.id, facet.id);
                      });
                    }
                  },
                );
              },
              onAddMilestone: () => {
                this.#expandedKeys.add(relKey);
                this.#editorMode = RelationshipsSection.#EditorMode.MilestoneAdd;
                this.#targetRelKey = relKey;
                this.#targetChildKey = null;
                this.#formError = RelationshipsSection.#Empty;
                this.#setDraft({
                  summary: RelationshipsSection.#Empty,
                  weight: RelationshipsSection.MilestoneWeight.Core,
                  facetId: RelationshipsSection.#Empty,
                  day: RelationshipsSection.#Empty,
                  sceneNumber: RelationshipsSection.#Empty,
                  hidden: rel.visibility === RelationshipsSection.Visibility.Hidden,
                  pinned: Boolean(rel.pinned),
                });
                this.#notifyRender(`${this.#idPrefix}${suffix.SummaryInput}`);
              },
              onClearMilestoneReview: isLive && typeof this.#onUpdateMilestone === types.Function
                ? (milestone) => this.#runClearReview(
                  milestone.id,
                  () => this.#onUpdateMilestone(rel.id, milestone.id, { needsReview: false }),
                )
                : null,
              onEditMilestone: (milestone, milestoneIndex) => {
                this.#expandedKeys.add(relKey);
                this.#editorMode = RelationshipsSection.#EditorMode.MilestoneEdit;
                this.#targetRelKey = relKey;
                this.#targetChildKey = isLive ? milestone.id : String(milestoneIndex);
                this.#formError = RelationshipsSection.#Empty;
                this.#setDraft({
                  summary: milestone.summary ?? RelationshipsSection.#Empty,
                  weight: milestone.weight ?? RelationshipsSection.MilestoneWeight.Core,
                  facetId: milestone.facetId ?? RelationshipsSection.#Empty,
                  day: Number.isInteger(milestone.day) ? String(milestone.day) : RelationshipsSection.#Empty,
                  sceneNumber: Number.isInteger(milestone.sceneNumber)
                    ? String(milestone.sceneNumber)
                    : RelationshipsSection.#Empty,
                  hidden: milestone.visibility === RelationshipsSection.Visibility.Hidden,
                  pinned: Boolean(milestone.pinned),
                });
                this.#notifyRender(`${this.#idPrefix}${suffix.SummaryInput}`);
              },
              onDeleteMilestone: (milestone, milestoneIndex) => {
                this.#requestDelete(
                  copy.ConfirmDeleteMilestoneTitle,
                  `${copy.ConfirmDeleteMilestoneMessagePrefix}${milestone.summary ?? RelationshipsSection.#Empty}${copy.ConfirmDeleteSuffix}`,
                  async () => {
                    if (!isLive) {
                      const nextList = this.#presetRelationships.map((preset) => RelationshipsSection.#clonePreset(preset));
                      if (nextList[relIndex] !== undefined) {
                        nextList[relIndex].milestones.splice(milestoneIndex, RelationshipsSection.#One);
                      }
                      this.#commitDraftList(nextList);
                      return;
                    }
                    if (typeof this.#onDeleteMilestone === types.Function) {
                      await this.#runLiveAction(async () => {
                        await this.#onDeleteMilestone(rel.id, milestone.id);
                      });
                    }
                  },
                );
              },
              inlineFormElement: inlineForm,
            }),
          );
        }
        body.append(listEl);
      }

      if (totalCount > this.#pageSize || this.#page > RelationshipsSection.#One) {
        const pager = doc.createElement(tag.Div);
        pager.className = css.Pager;
        const info = doc.createElement(tag.Span);
        info.className = css.Meta;
        if (totalCount === RelationshipsSection.#Zero || pageSlice.length === RelationshipsSection.#Zero) {
          info.textContent = copy.ZeroRelationships;
        } else {
          const startIndex = (this.#page - RelationshipsSection.#One) * this.#pageSize + RelationshipsSection.#One;
          const endIndex = Math.min(startIndex + pageSlice.length - RelationshipsSection.#One, totalCount);
          info.textContent = `${copy.ShowingPrefix}${startIndex}${copy.ShowingDash}${endIndex}${copy.ShowingOf}${totalCount}`;
        }
        const totalPages = Math.max(RelationshipsSection.#One, Math.ceil(totalCount / this.#pageSize));
        const buttons = doc.createElement(tag.Div);
        buttons.className = css.PagerButtons;
        const isBusy = this.#saving || this.#phase === RelationshipsSection.#Phase.Loading;
        buttons.append(
          RelationshipsSection.buildButton(doc, copy.Prev, {
            id: `${this.#idPrefix}${suffix.PrevBtn}`,
            variant: RelationshipsSection.#Variant.Secondary,
            compact: true,
            disabled: isBusy || this.#page <= RelationshipsSection.#One,
            onClick: async () => {
              if (this.#page > RelationshipsSection.#One) {
                await this.#changePage(this.#page - RelationshipsSection.#One);
              }
            },
          }),
          RelationshipsSection.buildButton(doc, copy.Next, {
            id: `${this.#idPrefix}${suffix.NextBtn}`,
            variant: RelationshipsSection.#Variant.Secondary,
            compact: true,
            disabled: isBusy || this.#page >= totalPages,
            onClick: async () => {
              if (this.#page < totalPages) {
                await this.#changePage(this.#page + RelationshipsSection.#One);
              }
            },
          }),
        );
        pager.append(info, buttons);
        body.append(pager);
      }
    }

    if (!this.#collapsible) {
      body.id = this.#sectionId;
      return body;
    }

    const details = doc.createElement(tag.Details);
    details.id = this.#sectionId;
    details.className = css.Section;
    if (this.#element !== null) {
      this.#isOpen = this.#element.open;
    }
    this.#element = details;
    details.open = this.#isOpen;
    details.addEventListener(RelationshipsSection.#Event.Toggle, () => {
      if (details !== this.#element) {
        return;
      }
      this.#isOpen = details.open;
      if (details.open && isLive) {
        void this.load();
      }
    });

    const summary = doc.createElement(tag.Summary);
    summary.id = `${this.#idPrefix}${suffix.Summary}`;
    summary.className = css.SectionTitle;
    const countValue = !isLive
      ? this.#presetRelationships.length
      : (this.#hasLoaded ? this.#total : null);
    summary.textContent = countValue === null
      ? copy.SectionTitle
      : `${copy.SectionTitle} (${countValue})`;
    details.append(summary, body);
    return details;
  }

  /**
   * @param {string} message
   * @param {() => void} onDismiss
   * @returns {HTMLElement}
   */
  #buildDismissibleError(message, onDismiss) {
    return AlertBanner.build({
      documentRef: this.#documentRef,
      message,
      className: RelationshipsSection.#Css.AlertDanger,
      isAlertRole: true,
      onDismiss,
    });
  }

  /**
   * @param {() => Promise<void>} task
   * @returns {Promise<void>}
   */
  async #runLiveMutation(task) {
    this.#saving = true;
    this.#formError = RelationshipsSection.#Empty;
    this.#notifyRender();
    try {
      await task();
      if (this.#isCurrent()) {
        this.#saving = false;
        this.#closeEditor();
        await this.#fetchLivePage(this.#page);
        this.#notifyChanged();
      }
    } catch (submitError) {
      if (this.#isCurrent()) {
        this.#saving = false;
        this.#formError = ErrorText.of(submitError);
        this.#notifyRender();
      }
    }
  }

  /**
   * @param {() => Promise<void>} task
   * @returns {Promise<void>}
   */
  async #runLiveAction(task) {
    this.#saving = true;
    this.#actionError = RelationshipsSection.#Empty;
    this.#notifyRender();
    try {
      await task();
      if (this.#isCurrent()) {
        this.#saving = false;
        await this.#fetchLivePage(this.#page);
        this.#notifyChanged();
      }
    } catch (actionError) {
      if (this.#isCurrent()) {
        this.#saving = false;
        this.#actionError = ErrorText.of(actionError);
        this.#notifyRender();
      }
    }
  }

  /**
   * @param {string} clearId
   * @param {() => Promise<unknown>} task
   * @returns {Promise<void>}
   */
  async #runClearReview(clearId, task) {
    if (this.#clearingIds.has(clearId)) {
      return;
    }
    this.#clearingIds.add(clearId);
    this.#actionError = RelationshipsSection.#Empty;
    this.#notifyRender();
    try {
      await task();
      if (this.#isCurrent()) {
        await this.#fetchLivePage(this.#page);
        this.#notifyChanged();
      }
    } catch (clearError) {
      if (this.#isCurrent()) {
        this.#actionError = ErrorText.of(clearError);
      }
    } finally {
      this.#clearingIds.delete(clearId);
      if (this.#isCurrent()) {
        this.#notifyRender();
      }
    }
  }

  /**
   * @param {number} targetPage
   * @param {{allowClamp?: boolean}} [options]
   * @returns {Promise<void>}
   */
  async #fetchLivePage(targetPage, { allowClamp = true } = {}) {
    if (typeof this.#onLoadRelationships !== RelationshipsSection.#Type.Function || this.#characterId === null) {
      return;
    }
    this.#fetchSeq += RelationshipsSection.#One;
    const fetchSeq = this.#fetchSeq;
    this.#phase = RelationshipsSection.#Phase.Loading;
    this.#loadError = RelationshipsSection.#Empty;
    this.#notifyRender();
    try {
      const response = await this.#onLoadRelationships({
        fromKind: RelationshipsSection.#FromKindCharacter,
        fromRef: this.#characterId,
        includeFaded: true,
        page: targetPage,
        pageSize: this.#pageSize,
      });
      if (fetchSeq !== this.#fetchSeq || !this.#isCurrent()) {
        return;
      }
      const items = Array.isArray(response?.relationships) ? [...response.relationships] : [];
      const total = Number.isInteger(response?.relationshipsTotal)
        ? response.relationshipsTotal
        : items.length;
      const resolvedPage = Number.isInteger(response?.page) && response.page > RelationshipsSection.#Zero
        ? response.page
        : targetPage;
      const maxPage = Math.max(RelationshipsSection.#One, Math.ceil(total / this.#pageSize));
      if (
        allowClamp &&
        items.length === RelationshipsSection.#Zero &&
        total > RelationshipsSection.#Zero &&
        resolvedPage > RelationshipsSection.#One
      ) {
        const clampedPage = Math.min(maxPage, resolvedPage - RelationshipsSection.#One);
        await this.#fetchLivePage(clampedPage, { allowClamp: false });
        return;
      }
      this.#items = items;
      this.#total = total;
      this.#page = total === RelationshipsSection.#Zero ? RelationshipsSection.#One : resolvedPage;
      this.#phase = RelationshipsSection.#Phase.Ready;
      this.#hasLoaded = true;
    } catch (loadError) {
      if (fetchSeq !== this.#fetchSeq || !this.#isCurrent()) {
        return;
      }
      this.#phase = RelationshipsSection.#Phase.Failed;
      this.#loadError = ErrorText.of(loadError);
    }
    this.#notifyRender();
  }

  /**
   * @param {string} title
   * @param {string} message
   * @param {() => Promise<void>} onConfirm
   * @returns {void}
   */
  #requestDelete(title, message, onConfirm) {
    if (this.#onConfirmDelete !== null) {
      this.#onConfirmDelete({
        title,
        message,
        confirmLabel: RelationshipsSection.#Copy.ConfirmDeleteBtn,
        onConfirm,
      });
      return;
    }
    void onConfirm();
  }

  /**
   * @param {Array<object>} nextList
   * @returns {void}
   */
  #commitDraftList(nextList) {
    this.#presetRelationships = nextList;
    const maxPage = Math.max(
      RelationshipsSection.#One,
      Math.ceil(this.#presetRelationships.length / this.#pageSize),
    );
    if (this.#page > maxPage) {
      this.#page = maxPage;
    }
    this.#onChange(nextList.map((entry) => RelationshipsSection.#clonePreset(entry)));
  }

  /**
   * @param {number} nextPage
   * @returns {Promise<void>}
   */
  async #changePage(nextPage) {
    if (this.#mode === RelationshipsSection.AdapterMode.Live) {
      await this.#fetchLivePage(nextPage);
    } else {
      this.#page = nextPage;
      this.#notifyRender();
    }
  }

  /**
   * @param {object | null} nextDraft
   * @returns {void}
   */
  #setDraft(nextDraft) {
    this.#draft = nextDraft;
    this.#initialDraftSnapshot = nextDraft === null
      ? null
      : RelationshipsSection.#serializeDraft(nextDraft);
  }

  /**
   * @param {object} draft
   * @returns {string}
   * @throws {TypeError}
   */
  static #serializeDraft(draft) {
    const empty = RelationshipsSection.#Empty;
    const rawKnowers = draft.selectedKnowers instanceof Set
      ? Array.from(draft.selectedKnowers)
      : (Array.isArray(draft.selectedKnowers) ? draft.selectedKnowers : []);
    const normalizedKnowers = [...rawKnowers].sort();
    return JSON.stringify({
      mode: draft.mode ?? empty,
      relId: draft.relId ?? empty,
      relIndex: draft.relIndex ?? null,
      facetId: draft.facetId ?? empty,
      facetIndex: draft.facetIndex ?? null,
      milestoneId: draft.milestoneId ?? empty,
      milestoneIndex: draft.milestoneIndex ?? null,
      from: draft.from ?? empty,
      to: draft.to ?? empty,
      bond: draft.bond ?? empty,
      temperature: draft.temperature ?? empty,
      kind: draft.kind ?? empty,
      strength: draft.strength ?? empty,
      status: draft.status ?? empty,
      text: draft.text ?? empty,
      summary: draft.summary ?? empty,
      weight: draft.weight ?? empty,
      day: draft.day ?? empty,
      sceneNumber: draft.sceneNumber ?? empty,
      turnSeq: draft.turnSeq ?? empty,
      hidden: Boolean(draft.hidden),
      pinned: Boolean(draft.pinned),
      selectedKnowers: normalizedKnowers,
      customKnowers: draft.customKnowers ?? empty,
    });
  }

  /**
   * @returns {void}
   */
  #closeEditor() {
    this.discardDraft();
    this.#notifyRender();
  }

  /**
   * @param {string} [focusId]
   * @returns {void}
   */
  #notifyRender(focusId = RelationshipsSection.#Empty) {
    if (this.#requestRender !== null) {
      this.#requestRender(focusId);
    }
  }

  /**
   * @returns {void}
   */
  #notifyChanged() {
    if (this.#onChanged !== null) {
      this.#onChanged();
    }
  }

  /**
   * @param {Document} doc
   * @param {object} facet
   * @param {number} facetIndex
   * @param {{idPrefix: string, relKey: string, isFaded: boolean, busy: boolean, clearingReview: boolean, onClearFacetReview: Function | null, onEditFacet: Function | null, onFadeFacet: Function | null, onDeleteFacet: Function | null}} options
   * @returns {HTMLElement}
   */
  static #buildFacetRow(doc, facet, facetIndex, { idPrefix, relKey, isFaded, busy, clearingReview, onClearFacetReview, onEditFacet, onFadeFacet, onDeleteFacet }) {
    const css = RelationshipsSection.#Css;
    const copy = RelationshipsSection.#Copy;
    const tag = RelationshipsSection.#Tag;
    const suffix = RelationshipsSection.#Suffix;
    const types = RelationshipsSection.#Type;
    const facetKey = String(facet.id ?? facetIndex);
    const row = doc.createElement(tag.Div);
    row.className = isFaded ? css.FacetFaded : css.FacetRow;

    const chipRow = doc.createElement(tag.Div);
    chipRow.className = css.ChipRow;
    if (typeof facet.code === types.String && facet.code.length > RelationshipsSection.#Zero) {
      const codeChip = doc.createElement(tag.Span);
      codeChip.className = css.CodeBadge;
      codeChip.textContent = `${copy.BracketOpen}${facet.code}${copy.BracketClose}`;
      chipRow.append(codeChip);
    }
    const kindChip = doc.createElement(tag.Span);
    kindChip.className = css.StatusPill;
    kindChip.textContent = RelationshipsSection.EnumLabels.facetKind[facet.kind] ?? facet.kind;
    chipRow.append(kindChip);

    const strengthChip = doc.createElement(tag.Span);
    strengthChip.className = css.DefaultPill;
    strengthChip.textContent = RelationshipsSection.EnumLabels.facetStrength[facet.strength] ?? facet.strength;
    chipRow.append(strengthChip);

    if (facet.visibility === RelationshipsSection.Visibility.Hidden) {
      const hiddenChip = doc.createElement(tag.Span);
      hiddenChip.className = css.WarningPill;
      hiddenChip.textContent = copy.HiddenBadge;
      chipRow.append(hiddenChip);
    }
    if (facet.pinned === true) {
      const pinnedChip = doc.createElement(tag.Span);
      pinnedChip.className = css.DefaultPill;
      pinnedChip.textContent = copy.PinnedBadge;
      chipRow.append(pinnedChip);
    }
    if (facet.needsReview === true) {
      const reviewChip = doc.createElement(tag.Span);
      reviewChip.className = css.WarningPill;
      reviewChip.textContent = copy.NeedsReviewBadge;
      chipRow.append(reviewChip);
    }
    row.append(chipRow);

    const textP = doc.createElement(tag.P);
    textP.className = css.Copy;
    textP.textContent = typeof facet.text === types.String ? facet.text : RelationshipsSection.#Empty;
    row.append(textP);

    const rowActions = doc.createElement(tag.Div);
    rowActions.className = css.CardActions;
    if (facet.needsReview === true && typeof onClearFacetReview === types.Function) {
      rowActions.append(
        RelationshipsSection.buildButton(doc, copy.ClearReview, {
          id: `${idPrefix}${suffix.FacetClearReviewPrefix}${relKey}-${facetKey}`,
          variant: RelationshipsSection.#Variant.Secondary,
          compact: true,
          busy: clearingReview,
          busyLabel: copy.ClearingReview,
          disabled: busy,
          onClick: () => onClearFacetReview(facet, facetIndex),
        }),
      );
    }
    if (typeof onEditFacet === types.Function) {
      rowActions.append(
        RelationshipsSection.buildButton(doc, copy.Edit, {
          id: `${idPrefix}${suffix.FacetEditPrefix}${relKey}-${facetKey}`,
          variant: RelationshipsSection.#Variant.Secondary,
          compact: true,
          disabled: busy,
          onClick: () => onEditFacet(facet, facetIndex),
        }),
      );
    }
    if (!isFaded && typeof onFadeFacet === types.Function) {
      rowActions.append(
        RelationshipsSection.buildButton(doc, copy.Fade, {
          id: `${idPrefix}${suffix.FacetFadePrefix}${relKey}-${facetKey}`,
          variant: RelationshipsSection.#Variant.Secondary,
          compact: true,
          disabled: busy,
          onClick: () => onFadeFacet(facet, facetIndex),
        }),
      );
    }
    if (typeof onDeleteFacet === types.Function) {
      rowActions.append(
        RelationshipsSection.buildButton(doc, copy.Delete, {
          id: `${idPrefix}${suffix.FacetDeletePrefix}${relKey}-${facetKey}`,
          variant: RelationshipsSection.#Variant.Danger,
          compact: true,
          disabled: busy,
          onClick: () => onDeleteFacet(facet, facetIndex),
        }),
      );
    }
    if (rowActions.children.length > RelationshipsSection.#Zero) {
      row.append(rowActions);
    }
    return row;
  }

  /**
   * @param {Document} doc
   * @param {HTMLElement} form
   * @param {object} draft
   * @param {{hiddenId: string, pinnedId: string, knowerPrefix: string, customKnowersId: string, showKnowers: boolean, knowerChoices: ReadonlyArray<{key: string, label: string}>, saving: boolean, onToggleHidden: ((checked: boolean) => void) | null}} options
   * @returns {void}
   */
  static #appendVisibilityControls(doc, form, draft, options) {
    const css = RelationshipsSection.#Css;
    const copy = RelationshipsSection.#Copy;
    const tag = RelationshipsSection.#Tag;
    const types = RelationshipsSection.#Type;
    const {
      hiddenId,
      pinnedId,
      knowerPrefix,
      customKnowersId,
      showKnowers,
      knowerChoices,
      saving,
      onToggleHidden,
    } = options;

    const toggleBar = doc.createElement(tag.Div);
    toggleBar.className = css.ToggleBar;
    toggleBar.append(
      RelationshipsSection.#buildCheckboxRow(doc, hiddenId, copy.HiddenToggle, Boolean(draft.hidden), saving, (checked) => {
        draft.hidden = checked;
        if (typeof onToggleHidden === types.Function) {
          onToggleHidden(checked);
        }
      }),
      RelationshipsSection.#buildCheckboxRow(doc, pinnedId, copy.PinnedToggle, Boolean(draft.pinned), saving, (checked) => {
        draft.pinned = checked;
      }),
    );
    form.append(toggleBar);

    if (showKnowers && draft.hidden) {
      const knowerGroup = doc.createElement(tag.Div);
      knowerGroup.className = css.FieldGroup;
      const knowerHeading = doc.createElement(tag.Span);
      knowerHeading.className = css.FieldLabel;
      knowerHeading.textContent = copy.KnowersHeading;
      knowerGroup.append(knowerHeading);

      const selectedList = Array.isArray(draft.selectedKnowers) ? draft.selectedKnowers : [];
      if (knowerChoices.length > RelationshipsSection.#Zero) {
        const knowerGrid = doc.createElement(tag.Div);
        knowerGrid.className = css.CheckboxGrid;
        const selectedSet = new Set(selectedList);
        for (const choice of knowerChoices) {
          knowerGrid.append(
            RelationshipsSection.#buildCheckboxRow(
              doc,
              `${knowerPrefix}${choice.key}`,
              choice.label,
              selectedSet.has(choice.label),
              saving,
              (checked) => {
                const current = Array.isArray(draft.selectedKnowers) ? draft.selectedKnowers : [];
                if (checked) {
                  if (!current.includes(choice.label)) {
                    draft.selectedKnowers = [...current, choice.label];
                  }
                } else {
                  draft.selectedKnowers = current.filter((entry) => entry !== choice.label);
                }
              },
            ),
          );
        }
        knowerGroup.append(knowerGrid);
      }

      const customInput = RelationshipsSection.#buildTextInput(doc, {
        id: customKnowersId,
        value: draft.customKnowers ?? RelationshipsSection.#Empty,
        placeholder: copy.CustomKnowersPlaceholder,
        required: false,
        disabled: saving,
        onInput: (nextVal) => {
          draft.customKnowers = nextVal;
        },
      });
      knowerGroup.append(RelationshipsSection.buildField(doc, copy.CustomKnowersLabel, customInput, false));
      form.append(knowerGroup);
    }
  }

  /**
   * @param {Document} doc
   * @param {HTMLElement} form
   * @param {{errorMessage: string, onDismissError: (() => void) | null, cancelId: string, saveId: string, saving: boolean, onCancel: () => void}} options
   * @returns {void}
   */
  static #appendFormErrorAndFooter(doc, form, { errorMessage, onDismissError, cancelId, saveId, saving, onCancel }) {
    const css = RelationshipsSection.#Css;
    const copy = RelationshipsSection.#Copy;
    const tag = RelationshipsSection.#Tag;
    if (typeof errorMessage === RelationshipsSection.#Type.String && errorMessage.length > RelationshipsSection.#Zero) {
      form.append(
        AlertBanner.build({
          documentRef: doc,
          message: errorMessage,
          className: css.AlertDanger,
          isAlertRole: true,
          onDismiss: onDismissError,
        }),
      );
    }

    const actions = doc.createElement(tag.Div);
    actions.className = css.ActionsEnd;
    actions.append(
      RelationshipsSection.buildButton(doc, copy.Cancel, {
        id: cancelId,
        variant: RelationshipsSection.#Variant.Secondary,
        compact: true,
        disabled: saving,
        onClick: onCancel,
      }),
      RelationshipsSection.buildButton(doc, copy.Save, {
        id: saveId,
        variant: RelationshipsSection.#Variant.Primary,
        compact: true,
        type: RelationshipsSection.#Attr.TypeSubmit,
        busy: saving,
        busyLabel: copy.Saving,
      }),
    );
    form.append(actions);
  }

  /**
   * @param {Document} doc
   * @param {ReadonlyArray<object> | undefined} knowers
   * @returns {HTMLElement}
   */
  static buildKnowersLine(doc, knowers) {
    const copy = RelationshipsSection.#Copy;
    const line = doc.createElement(RelationshipsSection.#Tag.Div);
    line.className = RelationshipsSection.#Css.Meta;
    const labels = Array.isArray(knowers)
      ? knowers
          .map((entry) => entry?.knowerLabel)
          .filter((label) => typeof label === RelationshipsSection.#Type.String && label.length > RelationshipsSection.#Zero)
      : [];
    line.textContent = labels.length > RelationshipsSection.#Zero
      ? `${copy.KnownByPrefix}${labels.join(copy.CommaSpace)}`
      : `${copy.KnownByPrefix}${copy.KnownByParticipantsOnly}`;
    return line;
  }

  /**
   * @param {Document} doc
   * @param {{id: string, type?: string, value: string, placeholder: string, required: boolean, disabled: boolean, onInput: (value: string) => void}} options
   * @returns {HTMLInputElement}
   */
  static #buildTextInput(doc, { id, type = RelationshipsSection.#Attr.TypeText, value, placeholder, required, disabled, onInput }) {
    const attr = RelationshipsSection.#Attr;
    const input = doc.createElement(RelationshipsSection.#Tag.Input);
    input.id = id;
    input.type = type;
    input.className = RelationshipsSection.#Css.FieldControl;
    input.placeholder = placeholder;
    input.value = value;
    input.required = required;
    if (required) {
      input.setAttribute(attr.AriaRequired, attr.TrueStr);
    }
    input.disabled = disabled;
    input.addEventListener(RelationshipsSection.#Event.Input, () => {
      onInput(input.value);
    });
    return input;
  }

  /**
   * @param {Document} doc
   * @param {string} inputId
   * @param {string} labelText
   * @param {boolean} checked
   * @param {boolean} disabled
   * @param {(checked: boolean) => void} onChange
   * @returns {HTMLElement}
   */
  static #buildCheckboxRow(doc, inputId, labelText, checked, disabled, onChange) {
    const tag = RelationshipsSection.#Tag;
    const row = doc.createElement(tag.Label);
    row.className = RelationshipsSection.#Css.CheckboxRow;
    const input = doc.createElement(tag.Input);
    input.id = inputId;
    input.type = RelationshipsSection.#Attr.TypeCheckbox;
    input.checked = checked;
    input.disabled = disabled;
    input.addEventListener(RelationshipsSection.#Event.Change, () => {
      onChange(input.checked);
    });
    const text = doc.createElement(tag.Span);
    text.textContent = labelText;
    row.append(input, text);
    return row;
  }

  /**
   * @param {Document} doc
   * @param {string} selectId
   * @param {ReadonlyArray<{value: string, label: string}>} optionsList
   * @param {string} selectedValue
   * @param {boolean} disabled
   * @param {(nextVal: string) => void} onChange
   * @returns {HTMLSelectElement}
   */
  static #buildSelect(doc, selectId, optionsList, selectedValue, disabled, onChange) {
    const tag = RelationshipsSection.#Tag;
    const select = doc.createElement(tag.Select);
    select.id = selectId;
    select.className = RelationshipsSection.#Css.FieldControl;
    select.disabled = disabled;
    for (const optionDef of optionsList) {
      const opt = doc.createElement(tag.Option);
      opt.value = optionDef.value;
      opt.textContent = optionDef.label;
      opt.selected = optionDef.value === selectedValue;
      select.append(opt);
    }
    select.value = selectedValue;
    select.addEventListener(RelationshipsSection.#Event.Change, () => {
      onChange(select.value);
    });
    return select;
  }

  /**
   * @param {object} preset
   * @returns {object}
   */
  static #clonePreset(preset) {
    const types = RelationshipsSection.#Type;
    return {
      toLabel: typeof preset?.toLabel === types.String ? preset.toLabel : RelationshipsSection.#Empty,
      bond: typeof preset?.bond === types.String ? preset.bond : RelationshipsSection.#Empty,
      temperature: typeof preset?.temperature === types.String ? preset.temperature : RelationshipsSection.#Empty,
      visibility: preset?.visibility === RelationshipsSection.Visibility.Public
        ? RelationshipsSection.Visibility.Public
        : RelationshipsSection.Visibility.Hidden,
      pinned: typeof preset?.pinned === types.Boolean ? preset.pinned : true,
      facets: Array.isArray(preset?.facets)
        ? preset.facets.map((facet) => ({
            kind: facet?.kind ?? RelationshipsSection.FacetKind.Likes,
            strength: facet?.strength ?? RelationshipsSection.FacetStrength.Steady,
            text: typeof facet?.text === types.String ? facet.text : RelationshipsSection.#Empty,
            visibility: facet?.visibility === RelationshipsSection.Visibility.Public
              ? RelationshipsSection.Visibility.Public
              : RelationshipsSection.Visibility.Hidden,
            pinned: typeof facet?.pinned === types.Boolean ? facet.pinned : true,
          }))
        : [],
      milestones: Array.isArray(preset?.milestones)
        ? preset.milestones.map((milestone) => ({
            summary: typeof milestone?.summary === types.String ? milestone.summary : RelationshipsSection.#Empty,
            weight: milestone?.weight === RelationshipsSection.MilestoneWeight.Notable
              ? RelationshipsSection.MilestoneWeight.Notable
              : RelationshipsSection.MilestoneWeight.Core,
            day: Number.isInteger(milestone?.day) ? milestone.day : null,
            sceneNumber: Number.isInteger(milestone?.sceneNumber) ? milestone.sceneNumber : null,
            turnSeq: Number.isInteger(milestone?.turnSeq) ? milestone.turnSeq : null,
            visibility: milestone?.visibility === RelationshipsSection.Visibility.Public
              ? RelationshipsSection.Visibility.Public
              : RelationshipsSection.Visibility.Hidden,
            pinned: typeof milestone?.pinned === types.Boolean ? milestone.pinned : true,
          }))
        : [],
    };
  }
}
