import { AlertBanner } from './AlertBanner.mjs';
import { AutoGrowTextarea } from './AutoGrowTextarea.mjs';
import { ErrorText } from './ErrorText.mjs';
import { FocusKeeper } from './FocusKeeper.mjs';
import { ModalLayer } from './ModalLayer.mjs';
import { RelationshipsSection } from './RelationshipsSection.mjs';

export class RelationsSubTab {
  static PactFilter = Object.freeze({
    Active: 'active',
    History: 'history',
    All: 'all',
  });

  static PactStatusOptions = Object.freeze([
    Object.freeze({ value: 'active', label: 'Active' }),
    Object.freeze({ value: 'fulfilled', label: 'Fulfilled' }),
    Object.freeze({ value: 'broken', label: 'Broken' }),
    Object.freeze({ value: 'ended', label: 'Ended' }),
  ]);

  static EndPactStatusOptions = Object.freeze([
    Object.freeze({ value: 'fulfilled', label: 'Fulfilled' }),
    Object.freeze({ value: 'broken', label: 'Broken' }),
    Object.freeze({ value: 'ended', label: 'Ended' }),
  ]);

  static Visibility = RelationshipsSection.Visibility;

  static #PactFilterOptions = Object.freeze([
    Object.freeze({ id: 'active', label: 'Active' }),
    Object.freeze({ id: 'history', label: 'History' }),
    Object.freeze({ id: 'all', label: 'All' }),
  ]);

  static #PactStatusLabel = Object.freeze({
    active: 'Active',
    fulfilled: 'Fulfilled',
    broken: 'Broken',
    ended: 'Ended',
  });

  static #FormMode = Object.freeze({
    RelAdd: 'rel-add',
    RelEdit: 'rel-edit',
    FacetAdd: 'facet-add',
    FacetEdit: 'facet-edit',
    MilestoneAdd: 'milestone-add',
    MilestoneEdit: 'milestone-edit',
    PactAdd: 'pact-add',
    PactEdit: 'pact-edit',
    PactEnd: 'pact-end',
  });

  static #RestructurePhase = Object.freeze({
    Idle: 'idle',
    Running: 'running',
    Error: 'error',
    Review: 'review',
  });

  static #Css = Object.freeze({
    Root: 'world-state-subtab',
    SectionBlock: 'world-state-section-block',
    Header: 'section-header',
    Title: 'section-title',
    PillGroup: 'pill-group',
    PillBtn: 'pill-btn',
    PillBtnActive: 'pill-btn is-active',
    FilterForm: 'world-state-filter-bar',
    FilterRow: 'action-row-split',
    FormBox: 'lorebook-form world-state-form',
    FormTitle: 'world-state-form-title',
    ToggleBar: 'world-state-toggle-bar',
    GridTwo: 'form-grid-two',
    FieldGroup: 'field-group',
    FieldLabel: 'field-label',
    FieldControl: 'field-control',
    CheckboxRow: 'checkbox-row',
    CheckboxGrid: 'template-checkbox-grid',
    List: 'card-list',
    Card: 'item-card',
    CardRow: 'item-card-row',
    CardTitleGroup: 'world-state-title-group',
    CardTitle: 'item-title',
    CodeBadge: 'tag-pill world-state-code-pill',
    BadgeRow: 'world-state-badge-row',
    DefaultPill: 'tag-pill',
    WarningPill: 'tag-pill is-warning',
    StatusPill: 'tag-pill is-dirty',
    Copy: 'item-copy',
    Meta: 'item-meta',
    CardActions: 'world-state-card-actions',
    ActionsEnd: 'action-row-end',
    Pager: 'world-state-pager',
    PagerInfo: 'item-meta',
    PagerButtons: 'world-state-pager-buttons',
    AlertInfo: 'inline-alert',
    AlertWarning: 'inline-alert is-warning',
    AlertDanger: 'inline-alert is-danger',
    RestructureBanner: 'world-state-migration-banner rel-restructure-banner',
    RestructureActions: 'world-state-migration-actions',
    ModalBackdrop: 'modal-backdrop',
    ModalCard: 'modal-card world-state-migration-modal',
    ModalHeader: 'modal-header',
    ModalTitle: 'modal-title',
    ModalBody: 'modal-body world-state-migration-body',
    ModalBodySelector: '.modal-body',
    ModalFooter: 'modal-footer',
    ModalFooterActions: 'action-row-end',
    ProgressPanel: 'migration-progress-panel',
    ProgressLabel: 'migration-progress-label',
    ProgressBar: 'migration-progress-bar',
    ProgressCount: 'item-meta migration-progress-count',
    PairCard: 'item-card rel-restructure-pair-card',
    PairCardSkipped: 'item-card rel-restructure-pair-card rel-restructure-pair-skipped',
    SummaryList: 'rel-restructure-summary-list',
    ChipRow: 'rel-chip-row',
  });

  static #Ids = Object.freeze({
    SearchInput: 'relations-search-input',
    SearchBtn: 'relations-search-btn',
    ClearBtn: 'relations-clear-btn',
    AddRelToggle: 'relations-add-toggle',
    AddPactToggle: 'pacts-add-toggle',
    PactStatusPillPrefix: 'pacts-status-pill-',
    Form: 'relations-editor-form',
    HiddenCheck: 'relations-form-hidden',
    PinnedCheck: 'relations-form-pinned',
    KnowerCheckPrefix: 'relations-form-knower-',
    CustomKnowers: 'relations-form-custom-knowers',
    FromInput: 'relations-form-from',
    ToInput: 'relations-form-to',
    BondInput: 'relations-form-bond',
    TemperatureInput: 'relations-form-temperature',
    SummaryInput: 'pacts-form-summary',
    PactStatusSelect: 'pacts-form-status',
    PactEndReasonInput: 'pacts-form-end-reason',
    CancelBtn: 'relations-form-cancel',
    SaveBtn: 'relations-form-save',
    RelTreePrefix: 'relationship',
    FacetFormPrefix: 'relations-facet-form',
    MilestoneFormPrefix: 'relations-milestone-form',
    RelCardPrefix: 'relationship-card-',
    RelEditBtnPrefix: 'relationship-edit-btn-',
    RelDeleteBtnPrefix: 'relationship-delete-btn-',
    RelPrevBtn: 'relationships-prev-page',
    RelNextBtn: 'relationships-next-page',
    PactCardPrefix: 'pact-card-',
    PactEditBtnPrefix: 'pact-edit-btn-',
    PactEndBtnPrefix: 'pact-end-btn-',
    PactDeleteBtnPrefix: 'pact-delete-btn-',
    PactPrevBtn: 'pacts-prev-page',
    PactNextBtn: 'pacts-next-page',
    RestructureBanner: 'relations-restructure-banner',
    RestructurePreviewBtn: 'relations-restructure-preview-btn',
    RestructureDismissBtn: 'relations-restructure-dismiss-btn',
    RestructureModalBackdrop: 'relations-restructure-modal',
    RestructureModalTitle: 'relations-restructure-modal-title',
    RestructureCloseBtn: 'relations-restructure-close-btn',
    RestructureProgressLabel: 'relations-restructure-progress-label',
    RestructureProgressBar: 'relations-restructure-progress-bar',
    RestructureProgressCount: 'relations-restructure-progress-count',
    RestructureCancelBtn: 'relations-restructure-cancel-btn',
    RestructureRetryBtn: 'relations-restructure-retry-btn',
    RestructureApplyBtn: 'relations-restructure-apply-btn',
    RestructurePairSkipPrefix: 'relations-restructure-skip-',
    RestructurePairBondPrefix: 'relations-restructure-bond-',
    RestructurePairTempPrefix: 'relations-restructure-temp-',
  });

  static #Copy = Object.freeze({
    SearchPlaceholder: 'Search relationships and pacts...',
    Search: 'Search',
    Searching: 'Loading...',
    Clear: 'Clear',
    RelSectionPrefix: 'Standing Relationships (',
    PactSectionPrefix: 'Pacts, Oaths & Debts (',
    TitleSuffix: ')',
    AddRelationship: 'Add Relationship',
    AddPact: 'Add Pact',
    EmptyRelationships: 'No standing relationships recorded yet.',
    EmptyPacts: 'No pacts, oaths, or debts match the current filter.',
    LoadingText: 'Loading relationships and pacts...',
    AddRelHeading: 'Add / Update Standing Relationship',
    EditRelHeadingPrefix: 'Edit ',
    AddFacetHeading: 'Add Facet',
    EditFacetHeading: 'Edit Facet',
    AddMilestoneHeading: 'Add Milestone',
    EditMilestoneHeading: 'Edit Milestone',
    AddPactHeading: 'Add Pact, Oath, or Debt',
    EditPactHeadingPrefix: 'Edit ',
    EndPactHeadingPrefix: 'End ',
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
    TemperatureLabel: 'Current temperature',
    TemperaturePlaceholder: 'Optional short phrase for how things feel right now',
    SummaryLabel: 'Pact, oath, bargain, or debt',
    SummaryPlaceholder: 'Durable promise, debt, or sworn obligation',
    StatusLabel: 'Status',
    OutcomeLabel: 'Outcome',
    EndReasonLabel: 'Reason',
    EndReasonPlaceholder: 'How the pact was fulfilled, broken, or ended',
    Cancel: 'Cancel',
    Save: 'Save',
    Saving: 'Saving...',
    Edit: 'Edit',
    End: 'End',
    Delete: 'Delete',
    RelArrow: ' -> ',
    PactArrow: ' <-> ',
    ReasonPrefix: 'Reason: ',
    HiddenBadge: 'Hidden',
    PinnedBadge: 'Pinned',
    Prev: 'Prev',
    Next: 'Next',
    ShowingPrefix: 'Showing ',
    ShowingDash: '-',
    ShowingOf: ' of ',
    ZeroRelationships: '0 relationships',
    ZeroPacts: '0 pacts',
    FromRequiredError: 'From entity is required.',
    ToRequiredError: 'To entity is required.',
    BondRequiredError: 'Standing bond is required.',
    FacetTextRequiredError: 'Facet description is required.',
    MilestoneSummaryRequiredError: 'Milestone summary is required.',
    MilestoneDayInvalidError: 'Day must be a positive whole number (1 or greater).',
    MilestoneSceneInvalidError: 'Scene must be a positive whole number (1 or greater).',
    SummaryRequiredError: 'Pact summary is required.',
    RestructureBannerCopy:
      'Convert existing flat relationships into qualitative bonds, current temperatures, facets, and milestones.',
    RestructureBtn: 'Restructure relationships',
    RestructuringBtn: 'Analyzing...',
    DismissBtn: 'Dismiss',
    DismissingBtn: 'Dismissing...',
    RestructureModalTitle: 'Restructure Relationships',
    RestructureDiscardTitle: 'Discard restructure preview?',
    RestructureDiscardRunningMessage: 'Relationship restructuring is still running. Stop it and discard progress?',
    RestructureDiscardReviewMessage: 'You have unapplied relationship restructure proposals. Discard them?',
    RestructureDiscardConfirm: 'Discard',
    RestructureDiscardBusy: 'Discarding...',
    CloseBtn: 'Close',
    RetryBtn: 'Retry',
    ApplyBtn: 'Apply',
    ApplyingBtn: 'Applying...',
    PreparingLabel: 'Preparing relationship restructure...',
    PairsProgressSep: ' / ',
    PairsProgressSuffix: ' pairs processed',
    EmptyRestructurePreview: 'No relationship updates were proposed.',
    SkipPairToggle: 'Skip this pair (leave unchanged)',
    CurrentBondPrefix: 'Current bond: ',
    ProposedFacetsPrefix: 'Facets (',
    ProposedMilestonesPrefix: 'Milestones (',
    RestructureBondRequiredPrefix: 'Standing bond is required for ',
    BracketOpen: '[',
    BracketClose: ']',
    CommaSpace: ', ',
  });

  static #Tag = Object.freeze({
    Div: 'div',
    Section: 'section',
    H2: 'h2',
    H3: 'h3',
    H4: 'h4',
    P: 'p',
    Span: 'span',
    Form: 'form',
    Label: 'label',
    Input: 'input',
    Select: 'select',
    Option: 'option',
    Button: 'button',
    Progress: 'progress',
  });

  static #Attr = Object.freeze({
    Text: 'text',
    Search: 'search',
    Checkbox: 'checkbox',
    Button: 'button',
    Submit: 'submit',
    Role: 'role',
    Dialog: 'dialog',
    AriaModal: 'aria-modal',
    AriaLabelledBy: 'aria-labelledby',
    AriaLive: 'aria-live',
    AriaPolite: 'polite',
    TrueStr: 'true',
    Max: 'max',
    Value: 'value',
  });

  static #Event = Object.freeze({
    Click: 'click',
    Input: 'input',
    Change: 'change',
    Submit: 'submit',
  });

  static #Type = Object.freeze({
    Object: 'object',
    String: 'string',
    Function: 'function',
    Undefined: 'undefined',
  });

  static #Messages = Object.freeze({
    InvalidOptions: 'RelationsSubTab options must be a plain object.',
    CharKeyPrefix: 'char-',
    NpcKeyPrefix: 'npc-',
    RestructuredAtKey: 'relationshipsRestructuredAt',
  });

  static #Variant = Object.freeze({
    Primary: 'primary',
    Secondary: 'secondary',
    Ghost: 'ghost',
    Danger: 'danger',
  });

  static #Zero = 0;
  static #One = 1;
  static #DefaultPage = 1;
  static #DefaultPageSize = 20;
  static #Empty = '';

  #documentRef;
  #modalRoot;
  #callbacks;
  #requestRender;
  #campaignId = null;
  #characters = [];
  #encounterNpcs = [];
  #relationships = [];
  #relationshipsTotal = 0;
  #relationshipsRestructuredAt = null;
  #pacts = [];
  #pactsTotal = 0;
  #page = RelationsSubTab.#DefaultPage;
  #pactPage = RelationsSubTab.#DefaultPage;
  #pageSize = RelationsSubTab.#DefaultPageSize;
  #pactStatus = RelationsSubTab.PactFilter.Active;
  #query = RelationsSubTab.#Empty;
  #queryDraft = RelationsSubTab.#Empty;
  #loading = false;
  #error = RelationsSubTab.#Empty;
  #expandedRelIds = new Set();
  #clearingReviewIds = new Set();
  #mode = null;
  #targetRow = null;
  #targetChild = null;
  #saving = false;
  #formError = RelationsSubTab.#Empty;
  #draft = RelationsSubTab.#createEmptyDraft();
  #restructureState = RelationsSubTab.#createRestructureState();
  #restructureBackdropElement = null;

  /**
   * @param {{documentRef?: Document | null, modalRoot?: HTMLElement | null, callbacks?: Record<string, Function>, requestRender?: ((focusId?: string) => void) | null}} [options]
   * @throws {TypeError}
   */
  constructor(options = {}) {
    if (options === null || typeof options !== RelationsSubTab.#Type.Object || Array.isArray(options)) {
      throw new TypeError(RelationsSubTab.#Messages.InvalidOptions);
    }
    const {
      documentRef = null,
      modalRoot = null,
      callbacks = {},
      requestRender = null,
    } = options;
    this.#documentRef = documentRef ?? (typeof document !== RelationsSubTab.#Type.Undefined ? document : null);
    this.#modalRoot = modalRoot ?? null;
    this.#callbacks = callbacks !== null && typeof callbacks === RelationsSubTab.#Type.Object ? callbacks : {};
    this.#requestRender = typeof requestRender === RelationsSubTab.#Type.Function ? requestRender : null;
  }

  /**
   * @returns {object}
   */
  static #createEmptyDraft() {
    return {
      from: RelationsSubTab.#Empty,
      to: RelationsSubTab.#Empty,
      bond: RelationsSubTab.#Empty,
      temperature: RelationsSubTab.#Empty,
      kind: RelationshipsSection.FacetKind.Trusts,
      strength: RelationshipsSection.FacetStrength.Steady,
      text: RelationsSubTab.#Empty,
      summary: RelationsSubTab.#Empty,
      weight: RelationshipsSection.MilestoneWeight.Core,
      facetId: RelationsSubTab.#Empty,
      day: RelationsSubTab.#Empty,
      sceneNumber: RelationsSubTab.#Empty,
      status: RelationsSubTab.PactFilter.Active,
      endReason: RelationsSubTab.#Empty,
      hidden: false,
      pinned: false,
      selectedKnowers: [],
      customKnowers: RelationsSubTab.#Empty,
    };
  }

  /**
   * @returns {object}
   */
  static #createRestructureState() {
    return {
      modalOpen: false,
      phase: RelationsSubTab.#RestructurePhase.Idle,
      progress: null,
      previewError: RelationsSubTab.#Empty,
      preview: null,
      draftPairs: [],
      previewing: false,
      applying: false,
      applyError: RelationsSubTab.#Empty,
      dismissing: false,
      bannerError: RelationsSubTab.#Empty,
      abortController: null,
    };
  }

  /**
   * @param {string | null} campaignId
   * @param {string | null} [relationshipsRestructuredAt]
   * @returns {void}
   */
  setCampaign(campaignId, relationshipsRestructuredAt = null) {
    if (this.#campaignId === campaignId) {
      if (relationshipsRestructuredAt !== undefined) {
        this.#relationshipsRestructuredAt = relationshipsRestructuredAt ?? null;
      }
      return;
    }
    this.#closeRestructureModal();
    this.#campaignId = campaignId;
    this.#relationships = [];
    this.#relationshipsTotal = RelationsSubTab.#Zero;
    this.#relationshipsRestructuredAt = relationshipsRestructuredAt ?? null;
    this.#pacts = [];
    this.#pactsTotal = RelationsSubTab.#Zero;
    this.#page = RelationsSubTab.#DefaultPage;
    this.#pactPage = RelationsSubTab.#DefaultPage;
    this.#pactStatus = RelationsSubTab.PactFilter.Active;
    this.#query = RelationsSubTab.#Empty;
    this.#queryDraft = RelationsSubTab.#Empty;
    this.#loading = false;
    this.#error = RelationsSubTab.#Empty;
    this.#expandedRelIds = new Set();
    this.#clearingReviewIds = new Set();
    this.#mode = null;
    this.#targetRow = null;
    this.#targetChild = null;
    this.#saving = false;
    this.#formError = RelationsSubTab.#Empty;
    this.#draft = RelationsSubTab.#createEmptyDraft();
    this.#restructureState = RelationsSubTab.#createRestructureState();
  }

  /**
   * @param {{characters?: ReadonlyArray<object>, encounterNpcs?: ReadonlyArray<object>}} [entities]
   * @returns {void}
   */
  setEntities({ characters = [], encounterNpcs = [] } = {}) {
    this.#characters = Array.isArray(characters) ? [...characters] : [];
    this.#encounterNpcs = Array.isArray(encounterNpcs) ? [...encounterNpcs] : [];
  }

  /**
   * @param {{relationships?: ReadonlyArray<object>, relationshipsTotal?: number, relationshipsRestructuredAt?: string | null, pacts?: ReadonlyArray<object>, pactsTotal?: number, page?: number, pactPage?: number, pageSize?: number}} data
   * @returns {void}
   */
  setData(data) {
    if (data === null || typeof data !== RelationsSubTab.#Type.Object) {
      return;
    }
    this.#relationships = Array.isArray(data.relationships) ? [...data.relationships] : [];
    this.#relationshipsTotal = Number.isInteger(data.relationshipsTotal)
      ? data.relationshipsTotal
      : this.#relationships.length;
    if (Object.hasOwn(data, RelationsSubTab.#Messages.RestructuredAtKey)) {
      this.#relationshipsRestructuredAt = data.relationshipsRestructuredAt ?? null;
    }
    this.#pacts = Array.isArray(data.pacts) ? [...data.pacts] : [];
    this.#pactsTotal = Number.isInteger(data.pactsTotal) ? data.pactsTotal : this.#pacts.length;
    this.#page = Number.isInteger(data.page) && data.page > RelationsSubTab.#Zero
      ? data.page
      : RelationsSubTab.#DefaultPage;
    this.#pactPage = Number.isInteger(data.pactPage) && data.pactPage > RelationsSubTab.#Zero
      ? data.pactPage
      : this.#page;
    this.#pageSize = Number.isInteger(data.pageSize) && data.pageSize > RelationsSubTab.#Zero
      ? data.pageSize
      : RelationsSubTab.#DefaultPageSize;
    this.#loading = false;
    this.#error = RelationsSubTab.#Empty;
    this.#notifyRender();
  }

  /**
   * @param {boolean} isLoading
   * @returns {void}
   */
  setLoading(isLoading) {
    this.#loading = Boolean(isLoading);
    this.#notifyRender();
  }

  /**
   * @param {string} message
   * @returns {void}
   */
  setError(message) {
    this.#loading = false;
    this.#error = typeof message === RelationsSubTab.#Type.String ? message : RelationsSubTab.#Empty;
    this.#notifyRender();
  }

  /**
   * @returns {Readonly<{query: string, pactStatus: string, page: number, pactPage: number, pageSize: number}>}
   */
  getQueryParams() {
    return Object.freeze({
      query: this.#query,
      pactStatus: this.#pactStatus,
      page: this.#page,
      pactPage: this.#pactPage,
      pageSize: this.#pageSize,
    });
  }

  /**
   * @returns {number}
   */
  getCombinedTotal() {
    return this.#relationshipsTotal + this.#pactsTotal;
  }

  /**
   * @returns {boolean}
   */
  #isConfirmOpen() {
    return (
      typeof this.#callbacks.isConfirmOpen === RelationsSubTab.#Type.Function &&
      this.#callbacks.isConfirmOpen() === true
    );
  }

  /**
   * @returns {boolean}
   */
  #hasUnsavedRestructureState() {
    return (
      this.#restructureState.modalOpen &&
      (this.#restructureState.phase === RelationsSubTab.#RestructurePhase.Running ||
        (this.#restructureState.phase === RelationsSubTab.#RestructurePhase.Review &&
          this.#restructureState.draftPairs.length > RelationsSubTab.#Zero))
    );
  }

  /**
   * @returns {void}
   */
  #requestCloseRestructureModal() {
    if (this.#restructureState.applying) {
      return;
    }
    if (
      !this.#hasUnsavedRestructureState() ||
      typeof this.#callbacks.onConfirmAction !== RelationsSubTab.#Type.Function
    ) {
      this.#closeRestructureModal();
      this.#notifyRender();
      return;
    }
    const phaseAtConfirm = this.#restructureState.phase;
    const message = phaseAtConfirm === RelationsSubTab.#RestructurePhase.Running
      ? RelationsSubTab.#Copy.RestructureDiscardRunningMessage
      : RelationsSubTab.#Copy.RestructureDiscardReviewMessage;
    this.#callbacks.onConfirmAction({
      title: RelationsSubTab.#Copy.RestructureDiscardTitle,
      message,
      confirmLabel: RelationsSubTab.#Copy.RestructureDiscardConfirm,
      busyLabel: RelationsSubTab.#Copy.RestructureDiscardBusy,
      onConfirm: () => {
        if (
          phaseAtConfirm === RelationsSubTab.#RestructurePhase.Running &&
          this.#restructureState.phase === RelationsSubTab.#RestructurePhase.Review &&
          this.#restructureState.draftPairs.length > RelationsSubTab.#Zero
        ) {
          return;
        }
        this.#closeRestructureModal();
        this.#notifyRender();
      },
    });
  }

  /**
   * @returns {boolean}
   */
  handleEscape() {
    if (!this.#restructureState.modalOpen) {
      return false;
    }
    if (this.#isConfirmOpen()) {
      return true;
    }
    if (this.#restructureState.applying) {
      return true;
    }
    this.#requestCloseRestructureModal();
    return true;
  }

  /**
   * @returns {void}
   */
  renderRestructureModal() {
    if (this.#modalRoot === null || this.#documentRef === null) {
      return;
    }
    if (!this.#restructureState.modalOpen) {
      ModalLayer.unmount(this.#modalRoot, this.#restructureBackdropElement);
      this.#restructureBackdropElement = null;
      return;
    }
    FocusKeeper.keep({
      documentRef: this.#documentRef,
      containerElement: this.#modalRoot,
      scrollSelector: RelationsSubTab.#Css.ModalBodySelector,
      renderFn: () => {
        this.#restructureBackdropElement = ModalLayer.mount(
          this.#modalRoot,
          this.#restructureBackdropElement,
          this.#buildRestructureModalBackdrop(),
        );
      },
    });
  }

  /**
   * @returns {HTMLElement}
   */
  build() {
    const doc = this.#documentRef;
    const css = RelationsSubTab.#Css;
    const copy = RelationsSubTab.#Copy;
    const ids = RelationsSubTab.#Ids;
    const tag = RelationsSubTab.#Tag;
    const attr = RelationsSubTab.#Attr;
    const types = RelationsSubTab.#Type;
    const root = doc.createElement(tag.Div);
    root.className = css.Root;

    const searchForm = doc.createElement(tag.Form);
    searchForm.className = css.FilterForm;
    const searchRow = doc.createElement(tag.Div);
    searchRow.className = css.FilterRow;
    const searchInput = doc.createElement(tag.Input);
    searchInput.id = ids.SearchInput;
    searchInput.type = attr.Search;
    searchInput.className = css.FieldControl;
    searchInput.placeholder = copy.SearchPlaceholder;
    searchInput.value = this.#queryDraft;
    searchInput.disabled = this.#loading;
    searchInput.addEventListener(RelationsSubTab.#Event.Input, () => {
      this.#queryDraft = searchInput.value;
    });
    searchRow.append(
      searchInput,
      RelationshipsSection.buildButton(doc, copy.Search, {
        id: ids.SearchBtn,
        variant: RelationsSubTab.#Variant.Secondary,
        compact: true,
        type: attr.Submit,
        busy: this.#loading,
        busyLabel: copy.Searching,
      }),
    );
    if (this.#query.length > RelationsSubTab.#Zero) {
      searchRow.append(
        RelationshipsSection.buildButton(doc, copy.Clear, {
          id: ids.ClearBtn,
          variant: RelationsSubTab.#Variant.Ghost,
          compact: true,
          disabled: this.#loading,
          onClick: async () => {
            this.#query = RelationsSubTab.#Empty;
            this.#queryDraft = RelationsSubTab.#Empty;
            this.#page = RelationsSubTab.#DefaultPage;
            this.#pactPage = RelationsSubTab.#DefaultPage;
            await this.#triggerLoad();
          },
        }),
      );
    }
    searchForm.append(searchRow);
    searchForm.addEventListener(RelationsSubTab.#Event.Submit, async (event) => {
      event.preventDefault();
      if (this.#loading) {
        return;
      }
      this.#query = this.#queryDraft.trim();
      this.#page = RelationsSubTab.#DefaultPage;
      this.#pactPage = RelationsSubTab.#DefaultPage;
      await this.#triggerLoad();
    });
    root.append(searchForm);

    if (this.#error.length > RelationsSubTab.#Zero) {
      root.append(
        AlertBanner.build({
          documentRef: doc,
          message: this.#error,
          className: css.AlertDanger,
          isAlertRole: true,
          onDismiss: () => {
            this.#error = RelationsSubTab.#Empty;
            this.#notifyRender();
          },
        }),
      );
    }

    if (
      this.#relationshipsRestructuredAt === null &&
      this.#relationshipsTotal > RelationsSubTab.#Zero
    ) {
      const banner = doc.createElement(tag.Div);
      banner.id = ids.RestructureBanner;
      banner.className = css.RestructureBanner;
      const bannerText = doc.createElement(tag.P);
      bannerText.className = css.Copy;
      bannerText.textContent = copy.RestructureBannerCopy;
      banner.append(bannerText);
      if (this.#restructureState.bannerError.length > RelationsSubTab.#Zero) {
        banner.append(
          AlertBanner.build({
            documentRef: doc,
            message: this.#restructureState.bannerError,
            className: css.AlertDanger,
            isAlertRole: true,
            onDismiss: () => {
              this.#restructureState.bannerError = RelationsSubTab.#Empty;
              this.#notifyRender();
            },
          }),
        );
      }
      const bannerActions = doc.createElement(tag.Div);
      bannerActions.className = css.RestructureActions;
      bannerActions.append(
        RelationshipsSection.buildButton(doc, copy.DismissBtn, {
          id: ids.RestructureDismissBtn,
          variant: RelationsSubTab.#Variant.Secondary,
          compact: true,
          busy: this.#restructureState.dismissing,
          busyLabel: copy.DismissingBtn,
          disabled: this.#restructureState.previewing || typeof this.#callbacks.onDismissRelationshipRestructure !== types.Function,
          onClick: async () => {
            if (
              this.#restructureState.dismissing ||
              typeof this.#callbacks.onDismissRelationshipRestructure !== types.Function
            ) {
              return;
            }
            const campaignAtDismiss = this.#campaignId;
            this.#restructureState.dismissing = true;
            this.#restructureState.bannerError = RelationsSubTab.#Empty;
            this.#notifyRender();
            try {
              await this.#callbacks.onDismissRelationshipRestructure();
              if (this.#campaignId === campaignAtDismiss) {
                this.#restructureState.dismissing = false;
                this.#notifyRender();
              }
            } catch (dismissError) {
              if (this.#campaignId === campaignAtDismiss) {
                this.#restructureState.dismissing = false;
                this.#restructureState.bannerError = ErrorText.of(dismissError);
                this.#notifyRender();
              }
            }
          },
        }),
        RelationshipsSection.buildButton(doc, copy.RestructureBtn, {
          id: ids.RestructurePreviewBtn,
          variant: RelationsSubTab.#Variant.Primary,
          compact: true,
          busy: this.#restructureState.previewing,
          busyLabel: copy.RestructuringBtn,
          disabled: this.#restructureState.dismissing || typeof this.#callbacks.onPreviewRelationshipRestructure !== types.Function,
          onClick: async () => {
            await this.#startRestructurePreview();
          },
        }),
      );
      banner.append(bannerActions);
      root.append(banner);
    }

    const relSection = doc.createElement(tag.Section);
    relSection.className = css.SectionBlock;
    const relHeader = doc.createElement(tag.Div);
    relHeader.className = css.Header;
    const relTitle = doc.createElement(tag.H3);
    relTitle.className = css.Title;
    relTitle.textContent = `${copy.RelSectionPrefix}${this.#relationshipsTotal}${copy.TitleSuffix}`;
    relHeader.append(
      relTitle,
      RelationshipsSection.buildButton(doc, copy.AddRelationship, {
        id: ids.AddRelToggle,
        variant: RelationsSubTab.#Variant.Primary,
        compact: true,
        disabled: this.#saving,
        onClick: () => {
          if (this.#mode === RelationsSubTab.#FormMode.RelAdd) {
            this.#closeForm();
          } else {
            this.#mode = RelationsSubTab.#FormMode.RelAdd;
            this.#targetRow = null;
            this.#targetChild = null;
            this.#formError = RelationsSubTab.#Empty;
            this.#draft = RelationsSubTab.#createEmptyDraft();
            this.#notifyRender(ids.FromInput);
          }
        },
      }),
    );
    relSection.append(relHeader);

    const isRelForm =
      this.#mode === RelationsSubTab.#FormMode.RelAdd || this.#mode === RelationsSubTab.#FormMode.RelEdit;
    if (isRelForm) {
      const isEdit = this.#mode === RelationsSubTab.#FormMode.RelEdit;
      const target = this.#targetRow;
      relSection.append(
        RelationshipsSection.buildRootForm(doc, this.#draft, {
          ids: {
            form: ids.Form,
            hidden: ids.HiddenCheck,
            pinned: ids.PinnedCheck,
            knowerPrefix: ids.KnowerCheckPrefix,
            customKnowers: ids.CustomKnowers,
            from: ids.FromInput,
            to: ids.ToInput,
            bond: ids.BondInput,
            temperature: ids.TemperatureInput,
            cancel: ids.CancelBtn,
            save: ids.SaveBtn,
          },
          headingText: isEdit
            ? `${copy.EditRelHeadingPrefix}${copy.BracketOpen}${target.code}${copy.BracketClose} ${target.fromLabel}${copy.RelArrow}${target.toLabel}`
            : copy.AddRelHeading,
          showFrom: !isEdit,
          showTo: !isEdit,
          showKnowers: true,
          knowerChoices: this.#buildKnowerChoices(),
          saving: this.#saving,
          errorMessage: this.#formError,
          onDismissError: () => {
            this.#formError = RelationsSubTab.#Empty;
            this.#notifyRender();
          },
          onToggleHidden: () => {
            this.#notifyRender();
          },
          onCancel: () => {
            this.#closeForm();
          },
          onSubmit: async () => {
            if (this.#saving || this.#mode === null) {
              return;
            }
            const trimmedBond = this.#draft.bond.trim();
            if (trimmedBond.length === RelationsSubTab.#Zero) {
              this.#formError = copy.BondRequiredError;
              this.#notifyRender();
              return;
            }
            const trimmedTemperature = this.#draft.temperature.trim();
            const visibility = this.#draft.hidden
              ? RelationsSubTab.Visibility.Hidden
              : RelationsSubTab.Visibility.Public;
            const knowers = this.#draft.hidden
              ? RelationshipsSection.collectKnowers(this.#draft.selectedKnowers, this.#draft.customKnowers)
              : [];

            if (isEdit && typeof this.#callbacks.onUpdateRelationship === types.Function) {
              await this.#submitFormTask(async () => {
                await this.#callbacks.onUpdateRelationship(target.id, {
                  bond: trimmedBond,
                  temperature: trimmedTemperature,
                  visibility,
                  pinned: this.#draft.pinned,
                  knowers,
                  needsReview: false,
                });
              });
              return;
            }
            if (typeof this.#callbacks.onUpsertRelationship !== types.Function) {
              return;
            }
            const payload = {
              bond: trimmedBond,
              temperature: trimmedTemperature,
              visibility,
              pinned: this.#draft.pinned,
              knowers,
            };
            if (isEdit) {
              payload.fromKind = target.fromKind;
              payload.fromRef = target.fromRef;
              payload.fromLabel = target.fromLabel;
              payload.toKind = target.toKind;
              payload.toRef = target.toRef;
              payload.toLabel = target.toLabel;
            } else {
              const trimmedFrom = this.#draft.from.trim();
              const trimmedTo = this.#draft.to.trim();
              if (trimmedFrom.length === RelationsSubTab.#Zero) {
                this.#formError = copy.FromRequiredError;
                this.#notifyRender();
                return;
              }
              if (trimmedTo.length === RelationsSubTab.#Zero) {
                this.#formError = copy.ToRequiredError;
                this.#notifyRender();
                return;
              }
              payload.from = trimmedFrom;
              payload.to = trimmedTo;
            }
            await this.#submitFormTask(async () => {
              await this.#callbacks.onUpsertRelationship(payload);
            });
          },
        }),
      );
    }

    if (this.#loading && this.#relationships.length === RelationsSubTab.#Zero) {
      relSection.append(
        AlertBanner.build({
          documentRef: doc,
          message: copy.LoadingText,
          className: css.AlertInfo,
        }),
      );
    } else if (this.#relationships.length === RelationsSubTab.#Zero) {
      relSection.append(
        AlertBanner.build({
          documentRef: doc,
          message: copy.EmptyRelationships,
          className: css.AlertInfo,
        }),
      );
    } else {
      const relList = doc.createElement(tag.Div);
      relList.className = css.List;
      for (const rel of this.#relationships) {
        const isTargetRel = this.#targetRow !== null && this.#targetRow.id === rel.id;
        let inlineForm = null;
        if (isTargetRel && (this.#mode === RelationsSubTab.#FormMode.FacetAdd || this.#mode === RelationsSubTab.#FormMode.FacetEdit)) {
          const isFacetEdit = this.#mode === RelationsSubTab.#FormMode.FacetEdit;
          const targetFacet = this.#targetChild;
          inlineForm = RelationshipsSection.buildFacetForm(doc, this.#draft, {
            idPrefix: ids.FacetFormPrefix,
            headingText: isFacetEdit ? copy.EditFacetHeading : copy.AddFacetHeading,
            showStatus: isFacetEdit,
            showKnowers: true,
            knowerChoices: this.#buildKnowerChoices(),
            saving: this.#saving,
            errorMessage: this.#formError,
            onDismissError: () => {
              this.#formError = RelationsSubTab.#Empty;
              this.#notifyRender();
            },
            onToggleHidden: () => {
              this.#notifyRender();
            },
            onCancel: () => {
              this.#closeForm();
            },
            onSubmit: async () => {
              const trimmedText = this.#draft.text.trim();
              if (trimmedText.length === RelationsSubTab.#Zero) {
                this.#formError = copy.FacetTextRequiredError;
                this.#notifyRender();
                return;
              }
              const visibility = this.#draft.hidden
                ? RelationsSubTab.Visibility.Hidden
                : RelationsSubTab.Visibility.Public;
              const knowers = this.#draft.hidden
                ? RelationshipsSection.collectKnowers(this.#draft.selectedKnowers, this.#draft.customKnowers)
                : [];
              if (isFacetEdit && typeof this.#callbacks.onUpdateFacet === types.Function) {
                await this.#submitFormTask(async () => {
                  await this.#callbacks.onUpdateFacet(rel.id, targetFacet.id, {
                    kind: this.#draft.kind,
                    strength: this.#draft.strength,
                    status: this.#draft.status,
                    text: trimmedText,
                    visibility,
                    pinned: this.#draft.pinned,
                    knowers,
                    needsReview: false,
                  });
                });
              } else if (!isFacetEdit && typeof this.#callbacks.onCreateFacet === types.Function) {
                await this.#submitFormTask(async () => {
                  await this.#callbacks.onCreateFacet(rel.id, {
                    kind: this.#draft.kind,
                    strength: this.#draft.strength,
                    text: trimmedText,
                    visibility,
                    pinned: this.#draft.pinned,
                    knowers,
                  });
                });
              }
            },
          });
        } else if (isTargetRel && (this.#mode === RelationsSubTab.#FormMode.MilestoneAdd || this.#mode === RelationsSubTab.#FormMode.MilestoneEdit)) {
          const isMilestoneEdit = this.#mode === RelationsSubTab.#FormMode.MilestoneEdit;
          const targetMilestone = this.#targetChild;
          inlineForm = RelationshipsSection.buildMilestoneForm(doc, this.#draft, {
            idPrefix: ids.MilestoneFormPrefix,
            headingText: isMilestoneEdit ? copy.EditMilestoneHeading : copy.AddMilestoneHeading,
            facets: Array.isArray(rel.facets) ? rel.facets : [],
            showFacetLink: true,
            showTiming: true,
            showKnowers: true,
            knowerChoices: this.#buildKnowerChoices(),
            saving: this.#saving,
            errorMessage: this.#formError,
            onDismissError: () => {
              this.#formError = RelationsSubTab.#Empty;
              this.#notifyRender();
            },
            onToggleHidden: () => {
              this.#notifyRender();
            },
            onCancel: () => {
              this.#closeForm();
            },
            onSubmit: async () => {
              const trimmedSummary = this.#draft.summary.trim();
              if (trimmedSummary.length === RelationsSubTab.#Zero) {
                this.#formError = copy.MilestoneSummaryRequiredError;
                this.#notifyRender();
                return;
              }
              const visibility = this.#draft.hidden
                ? RelationsSubTab.Visibility.Hidden
                : RelationsSubTab.Visibility.Public;
              const knowers = this.#draft.hidden
                ? RelationshipsSection.collectKnowers(this.#draft.selectedKnowers, this.#draft.customKnowers)
                : [];
              const facetId = typeof this.#draft.facetId === types.String &&
                this.#draft.facetId.trim().length > RelationsSubTab.#Zero
                ? this.#draft.facetId.trim()
                : null;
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
              if (isMilestoneEdit && typeof this.#callbacks.onUpdateMilestone === types.Function) {
                await this.#submitFormTask(async () => {
                  await this.#callbacks.onUpdateMilestone(rel.id, targetMilestone.id, {
                    summary: trimmedSummary,
                    weight: this.#draft.weight,
                    facetId,
                    day,
                    sceneNumber,
                    visibility,
                    pinned: this.#draft.pinned,
                    knowers,
                    needsReview: false,
                  });
                });
              } else if (!isMilestoneEdit && typeof this.#callbacks.onCreateMilestone === types.Function) {
                await this.#submitFormTask(async () => {
                  await this.#callbacks.onCreateMilestone(rel.id, {
                    summary: trimmedSummary,
                    weight: this.#draft.weight,
                    facetId,
                    day,
                    sceneNumber,
                    visibility,
                    pinned: this.#draft.pinned,
                    knowers,
                  });
                });
              }
            },
          });
        }

        relList.append(
          RelationshipsSection.renderRelationshipTreeCard(doc, rel, {
            idPrefix: ids.RelTreePrefix,
            cardId: `${ids.RelCardPrefix}${rel.id}`,
            editBtnId: `${ids.RelEditBtnPrefix}${rel.id}`,
            deleteBtnId: `${ids.RelDeleteBtnPrefix}${rel.id}`,
            expanded: this.#expandedRelIds.has(rel.id),
            busy: this.#saving,
            clearingReview: this.#clearingReviewIds.has(rel.id),
            clearingFacetIds: this.#clearingReviewIds,
            clearingMilestoneIds: this.#clearingReviewIds,
            showFrom: true,
            showKnowers: true,
            onToggleExpand: () => {
              if (this.#expandedRelIds.has(rel.id)) {
                this.#expandedRelIds.delete(rel.id);
              } else {
                this.#expandedRelIds.add(rel.id);
              }
              this.#notifyRender();
            },
            onClearReview: rel.needsReview === true && typeof this.#callbacks.onUpdateRelationship === types.Function
              ? () => this.#runClearReview(rel.id, () => this.#callbacks.onUpdateRelationship(rel.id, { needsReview: false }))
              : null,
            onEditRoot: () => {
              this.#openEditForm(RelationsSubTab.#FormMode.RelEdit, rel, ids.BondInput);
            },
            onDeleteRoot: () => {
              if (typeof this.#callbacks.onRequestDeleteRelationship === types.Function) {
                this.#callbacks.onRequestDeleteRelationship(rel);
              }
            },
            onAddFacet: typeof this.#callbacks.onCreateFacet === types.Function
              ? () => {
                this.#expandedRelIds.add(rel.id);
                this.#openChildForm(RelationsSubTab.#FormMode.FacetAdd, rel, null);
              }
              : null,
            onClearFacetReview: typeof this.#callbacks.onUpdateFacet === types.Function
              ? (facet) => this.#runClearReview(
                facet.id,
                () => this.#callbacks.onUpdateFacet(rel.id, facet.id, { needsReview: false }),
              )
              : null,
            onEditFacet: typeof this.#callbacks.onUpdateFacet === types.Function
              ? (facet) => {
                this.#expandedRelIds.add(rel.id);
                this.#openChildForm(RelationsSubTab.#FormMode.FacetEdit, rel, facet);
              }
              : null,
            onFadeFacet: typeof this.#callbacks.onUpdateFacet === types.Function
              ? async (facet) => {
                const campaignAtFade = this.#campaignId;
                this.#saving = true;
                this.#error = RelationsSubTab.#Empty;
                this.#notifyRender();
                try {
                  await this.#callbacks.onUpdateFacet(rel.id, facet.id, {
                    status: RelationshipsSection.FacetStatus.Faded,
                    needsReview: false,
                  });
                } catch (fadeError) {
                  if (this.#campaignId === campaignAtFade) {
                    this.#error = ErrorText.of(fadeError);
                  }
                } finally {
                  if (this.#campaignId === campaignAtFade) {
                    this.#saving = false;
                    this.#notifyRender();
                  }
                }
              }
              : null,
            onDeleteFacet: typeof this.#callbacks.onRequestDeleteFacet === types.Function
              ? (facet) => {
                this.#callbacks.onRequestDeleteFacet(rel, facet);
              }
              : null,
            onAddMilestone: typeof this.#callbacks.onCreateMilestone === types.Function
              ? () => {
                this.#expandedRelIds.add(rel.id);
                this.#openChildForm(RelationsSubTab.#FormMode.MilestoneAdd, rel, null);
              }
              : null,
            onClearMilestoneReview: typeof this.#callbacks.onUpdateMilestone === types.Function
              ? (milestone) => this.#runClearReview(
                milestone.id,
                () => this.#callbacks.onUpdateMilestone(rel.id, milestone.id, { needsReview: false }),
              )
              : null,
            onEditMilestone: typeof this.#callbacks.onUpdateMilestone === types.Function
              ? (milestone) => {
                this.#expandedRelIds.add(rel.id);
                this.#openChildForm(RelationsSubTab.#FormMode.MilestoneEdit, rel, milestone);
              }
              : null,
            onDeleteMilestone: typeof this.#callbacks.onRequestDeleteMilestone === types.Function
              ? (milestone) => {
                this.#callbacks.onRequestDeleteMilestone(rel, milestone);
              }
              : null,
            inlineFormElement: inlineForm,
          }),
        );
      }
      relSection.append(relList);
    }

    relSection.append(
      this.#buildSectionPager({
        shownLength: this.#relationships.length,
        total: this.#relationshipsTotal,
        page: this.#page,
        zeroLabel: copy.ZeroRelationships,
        prevId: ids.RelPrevBtn,
        nextId: ids.RelNextBtn,
        onPageChange: async (nextPage) => {
          this.#page = nextPage;
          await this.#triggerLoad();
        },
      }),
    );
    root.append(relSection);

    const pactSection = doc.createElement(tag.Section);
    pactSection.className = css.SectionBlock;
    const pactHeader = doc.createElement(tag.Div);
    pactHeader.className = css.Header;
    const pactTitle = doc.createElement(tag.H3);
    pactTitle.className = css.Title;
    pactTitle.textContent = `${copy.PactSectionPrefix}${this.#pactsTotal}${copy.TitleSuffix}`;
    pactHeader.append(
      pactTitle,
      RelationshipsSection.buildButton(doc, copy.AddPact, {
        id: ids.AddPactToggle,
        variant: RelationsSubTab.#Variant.Primary,
        compact: true,
        disabled: this.#saving,
        onClick: () => {
          if (this.#mode === RelationsSubTab.#FormMode.PactAdd) {
            this.#closeForm();
          } else {
            this.#mode = RelationsSubTab.#FormMode.PactAdd;
            this.#targetRow = null;
            this.#targetChild = null;
            this.#formError = RelationsSubTab.#Empty;
            this.#draft = RelationsSubTab.#createEmptyDraft();
            this.#notifyRender(ids.FromInput);
          }
        },
      }),
    );
    pactSection.append(pactHeader);

    const pactFilterPills = doc.createElement(tag.Div);
    pactFilterPills.className = css.PillGroup;
    for (const option of RelationsSubTab.#PactFilterOptions) {
      const pillBtn = doc.createElement(tag.Button);
      pillBtn.type = attr.Button;
      pillBtn.id = `${ids.PactStatusPillPrefix}${option.id}`;
      pillBtn.className = this.#pactStatus === option.id ? css.PillBtnActive : css.PillBtn;
      pillBtn.disabled = this.#loading || this.#saving;
      pillBtn.textContent = option.label;
      pillBtn.addEventListener(RelationsSubTab.#Event.Click, async () => {
        if (this.#loading || this.#saving) {
          return;
        }
        this.#pactStatus = option.id;
        this.#pactPage = RelationsSubTab.#DefaultPage;
        await this.#triggerLoad();
      });
      pactFilterPills.append(pillBtn);
    }
    pactSection.append(pactFilterPills);

    const isPactForm =
      this.#mode === RelationsSubTab.#FormMode.PactAdd ||
      this.#mode === RelationsSubTab.#FormMode.PactEdit ||
      this.#mode === RelationsSubTab.#FormMode.PactEnd;
    if (isPactForm) {
      const mode = this.#mode;
      const target = this.#targetRow;
      const form = doc.createElement(tag.Form);
      form.id = ids.Form;
      form.className = css.FormBox;

      const heading = doc.createElement(tag.H4);
      heading.className = css.FormTitle;
      if (mode === RelationsSubTab.#FormMode.PactAdd) {
        heading.textContent = copy.AddPactHeading;
      } else if (mode === RelationsSubTab.#FormMode.PactEdit) {
        heading.textContent = `${copy.EditPactHeadingPrefix}${copy.BracketOpen}${target.code}${copy.BracketClose} ${target.fromLabel}${copy.PactArrow}${target.toLabel}`;
      } else {
        heading.textContent = `${copy.EndPactHeadingPrefix}${copy.BracketOpen}${target.code}${copy.BracketClose} ${target.fromLabel}${copy.PactArrow}${target.toLabel}`;
      }
      form.append(heading);

      if (mode !== RelationsSubTab.#FormMode.PactEnd) {
        const toggleBar = doc.createElement(tag.Div);
        toggleBar.className = css.ToggleBar;
        toggleBar.append(
          this.#buildCheckboxRow(ids.HiddenCheck, copy.HiddenToggle, this.#draft.hidden, (checked) => {
            this.#draft.hidden = checked;
            this.#notifyRender();
          }),
          this.#buildCheckboxRow(ids.PinnedCheck, copy.PinnedToggle, this.#draft.pinned, (checked) => {
            this.#draft.pinned = checked;
          }),
        );
        form.append(toggleBar);

        if (this.#draft.hidden) {
          const knowerGroup = doc.createElement(tag.Div);
          knowerGroup.className = css.FieldGroup;
          const knowerHeading = doc.createElement(tag.Span);
          knowerHeading.className = css.FieldLabel;
          knowerHeading.textContent = copy.KnowersHeading;
          knowerGroup.append(knowerHeading);

          const choices = this.#buildKnowerChoices();
          if (choices.length > RelationsSubTab.#Zero) {
            const knowerGrid = doc.createElement(tag.Div);
            knowerGrid.className = css.CheckboxGrid;
            const selectedSet = new Set(this.#draft.selectedKnowers);
            for (const choice of choices) {
              knowerGrid.append(
                this.#buildCheckboxRow(
                  `${ids.KnowerCheckPrefix}${choice.key}`,
                  choice.label,
                  selectedSet.has(choice.label),
                  (checked) => {
                    if (checked) {
                      if (!this.#draft.selectedKnowers.includes(choice.label)) {
                        this.#draft.selectedKnowers = [...this.#draft.selectedKnowers, choice.label];
                      }
                    } else {
                      this.#draft.selectedKnowers = this.#draft.selectedKnowers.filter(
                        (entry) => entry !== choice.label,
                      );
                    }
                  },
                ),
              );
            }
            knowerGroup.append(knowerGrid);
          }

          const customInput = doc.createElement(tag.Input);
          customInput.id = ids.CustomKnowers;
          customInput.type = attr.Text;
          customInput.className = css.FieldControl;
          customInput.placeholder = copy.CustomKnowersPlaceholder;
          customInput.value = this.#draft.customKnowers;
          customInput.disabled = this.#saving;
          customInput.addEventListener(RelationsSubTab.#Event.Input, () => {
            this.#draft.customKnowers = customInput.value;
          });
          knowerGroup.append(RelationshipsSection.buildField(doc, copy.CustomKnowersLabel, customInput, false));
          form.append(knowerGroup);
        }
      }

      if (mode === RelationsSubTab.#FormMode.PactAdd) {
        const fromInput = doc.createElement(tag.Input);
        fromInput.id = ids.FromInput;
        fromInput.type = attr.Text;
        fromInput.className = css.FieldControl;
        fromInput.placeholder = copy.FromPlaceholder;
        fromInput.value = this.#draft.from;
        fromInput.required = true;
        fromInput.disabled = this.#saving;
        fromInput.addEventListener(RelationsSubTab.#Event.Input, () => {
          this.#draft.from = fromInput.value;
        });

        const toInput = doc.createElement(tag.Input);
        toInput.id = ids.ToInput;
        toInput.type = attr.Text;
        toInput.className = css.FieldControl;
        toInput.placeholder = copy.ToPlaceholder;
        toInput.value = this.#draft.to;
        toInput.required = true;
        toInput.disabled = this.#saving;
        toInput.addEventListener(RelationsSubTab.#Event.Input, () => {
          this.#draft.to = toInput.value;
        });

        const endpointsGrid = doc.createElement(tag.Div);
        endpointsGrid.className = css.GridTwo;
        endpointsGrid.append(
          RelationshipsSection.buildField(doc, copy.FromLabel, fromInput, true),
          RelationshipsSection.buildField(doc, copy.ToLabel, toInput, true),
        );
        form.append(endpointsGrid);
      }

      if (mode === RelationsSubTab.#FormMode.PactAdd || mode === RelationsSubTab.#FormMode.PactEdit) {
        const summaryField = AutoGrowTextarea.build(doc, {
          id: ids.SummaryInput,
          placeholder: copy.SummaryPlaceholder,
          value: this.#draft.summary,
          required: true,
          disabled: this.#saving,
          onInput: (nextVal) => {
            this.#draft.summary = nextVal;
          },
        });
        form.append(
          RelationshipsSection.buildField(
            doc,
            copy.SummaryLabel,
            summaryField.wrapper,
            true,
            summaryField.textarea.id,
          ),
        );

        if (mode === RelationsSubTab.#FormMode.PactEdit) {
          const statusSelect = this.#buildSelect(
            ids.PactStatusSelect,
            RelationsSubTab.PactStatusOptions,
            this.#draft.status,
            (nextVal) => {
              this.#draft.status = nextVal;
            },
          );
          const endReasonInput = doc.createElement(tag.Input);
          endReasonInput.id = ids.PactEndReasonInput;
          endReasonInput.type = attr.Text;
          endReasonInput.className = css.FieldControl;
          endReasonInput.placeholder = copy.EndReasonPlaceholder;
          endReasonInput.value = this.#draft.endReason;
          endReasonInput.disabled = this.#saving;
          endReasonInput.addEventListener(RelationsSubTab.#Event.Input, () => {
            this.#draft.endReason = endReasonInput.value;
          });
          const statusGrid = doc.createElement(tag.Div);
          statusGrid.className = css.GridTwo;
          statusGrid.append(
            RelationshipsSection.buildField(doc, copy.StatusLabel, statusSelect, false),
            RelationshipsSection.buildField(doc, copy.EndReasonLabel, endReasonInput, false),
          );
          form.append(statusGrid);
        }
      } else {
        const outcomeSelect = this.#buildSelect(
          ids.PactStatusSelect,
          RelationsSubTab.EndPactStatusOptions,
          this.#draft.status,
          (nextVal) => {
            this.#draft.status = nextVal;
          },
        );
        const endReasonInput = doc.createElement(tag.Input);
        endReasonInput.id = ids.PactEndReasonInput;
        endReasonInput.type = attr.Text;
        endReasonInput.className = css.FieldControl;
        endReasonInput.placeholder = copy.EndReasonPlaceholder;
        endReasonInput.value = this.#draft.endReason;
        endReasonInput.disabled = this.#saving;
        endReasonInput.addEventListener(RelationsSubTab.#Event.Input, () => {
          this.#draft.endReason = endReasonInput.value;
        });
        form.append(
          RelationshipsSection.buildField(doc, copy.OutcomeLabel, outcomeSelect, true),
          RelationshipsSection.buildField(doc, copy.EndReasonLabel, endReasonInput, false),
        );
      }

      if (this.#formError.length > RelationsSubTab.#Zero) {
        form.append(
          AlertBanner.build({
            documentRef: doc,
            message: this.#formError,
            className: css.AlertDanger,
            isAlertRole: true,
            onDismiss: () => {
              this.#formError = RelationsSubTab.#Empty;
              this.#notifyRender();
            },
          }),
        );
      }

      const actions = doc.createElement(tag.Div);
      actions.className = css.ActionsEnd;
      actions.append(
        RelationshipsSection.buildButton(doc, copy.Cancel, {
          id: ids.CancelBtn,
          variant: RelationsSubTab.#Variant.Secondary,
          compact: true,
          disabled: this.#saving,
          onClick: () => {
            this.#closeForm();
          },
        }),
        RelationshipsSection.buildButton(doc, copy.Save, {
          id: ids.SaveBtn,
          variant: RelationsSubTab.#Variant.Primary,
          compact: true,
          type: attr.Submit,
          busy: this.#saving,
          busyLabel: copy.Saving,
        }),
      );
      form.append(actions);

      form.addEventListener(RelationsSubTab.#Event.Submit, async (event) => {
        event.preventDefault();
        if (this.#saving || this.#mode === null) {
          return;
        }
        if (mode === RelationsSubTab.#FormMode.PactAdd) {
          const trimmedFrom = this.#draft.from.trim();
          const trimmedTo = this.#draft.to.trim();
          const trimmedSummary = this.#draft.summary.trim();
          if (trimmedFrom.length === RelationsSubTab.#Zero) {
            this.#formError = copy.FromRequiredError;
            this.#notifyRender();
            return;
          }
          if (trimmedTo.length === RelationsSubTab.#Zero) {
            this.#formError = copy.ToRequiredError;
            this.#notifyRender();
            return;
          }
          if (trimmedSummary.length === RelationsSubTab.#Zero) {
            this.#formError = copy.SummaryRequiredError;
            this.#notifyRender();
            return;
          }
          if (typeof this.#callbacks.onCreatePact !== types.Function) {
            return;
          }
          const payload = {
            from: trimmedFrom,
            to: trimmedTo,
            summary: trimmedSummary,
            visibility: this.#draft.hidden ? RelationsSubTab.Visibility.Hidden : RelationsSubTab.Visibility.Public,
            pinned: this.#draft.pinned,
          };
          if (this.#draft.hidden) {
            payload.knowers = RelationshipsSection.collectKnowers(this.#draft.selectedKnowers, this.#draft.customKnowers);
          }
          await this.#submitFormTask(async () => {
            await this.#callbacks.onCreatePact(payload);
          });
        } else if (mode === RelationsSubTab.#FormMode.PactEdit) {
          const trimmedSummary = this.#draft.summary.trim();
          if (trimmedSummary.length === RelationsSubTab.#Zero) {
            this.#formError = copy.SummaryRequiredError;
            this.#notifyRender();
            return;
          }
          if (typeof this.#callbacks.onUpdatePact !== types.Function) {
            return;
          }
          await this.#submitFormTask(async () => {
            await this.#callbacks.onUpdatePact(target.id, {
              summary: trimmedSummary,
              status: this.#draft.status,
              endReason: this.#draft.endReason.trim(),
              visibility: this.#draft.hidden ? RelationsSubTab.Visibility.Hidden : RelationsSubTab.Visibility.Public,
              pinned: this.#draft.pinned,
              knowers: this.#draft.hidden
                ? RelationshipsSection.collectKnowers(this.#draft.selectedKnowers, this.#draft.customKnowers)
                : [],
            });
          });
        } else {
          if (typeof this.#callbacks.onUpdatePact !== types.Function) {
            return;
          }
          await this.#submitFormTask(async () => {
            await this.#callbacks.onUpdatePact(target.id, {
              status: this.#draft.status,
              endReason: this.#draft.endReason.trim(),
            });
          });
        }
      });

      pactSection.append(form);
    }

    if (this.#loading && this.#pacts.length === RelationsSubTab.#Zero) {
      pactSection.append(
        AlertBanner.build({
          documentRef: doc,
          message: copy.LoadingText,
          className: css.AlertInfo,
        }),
      );
    } else if (this.#pacts.length === RelationsSubTab.#Zero) {
      pactSection.append(
        AlertBanner.build({
          documentRef: doc,
          message: copy.EmptyPacts,
          className: css.AlertInfo,
        }),
      );
    } else {
      const pactList = doc.createElement(tag.Div);
      pactList.className = css.List;
      for (const pact of this.#pacts) {
        const card = doc.createElement(tag.Div);
        card.id = `${ids.PactCardPrefix}${pact.id}`;
        card.className = css.Card;

        const topRow = doc.createElement(tag.Div);
        topRow.className = css.CardRow;
        const titleGroup = doc.createElement(tag.Div);
        titleGroup.className = css.CardTitleGroup;
        const codeBadge = doc.createElement(tag.Span);
        codeBadge.className = css.CodeBadge;
        codeBadge.textContent = `${copy.BracketOpen}${pact.code}${copy.BracketClose}`;
        const titleEl = doc.createElement(tag.Div);
        titleEl.className = css.CardTitle;
        titleEl.textContent = `${pact.fromLabel}${copy.PactArrow}${pact.toLabel}`;
        titleGroup.append(codeBadge, titleEl);

        const badgeRow = doc.createElement(tag.Div);
        badgeRow.className = css.BadgeRow;
        if (pact.status !== RelationsSubTab.PactFilter.Active) {
          const statusBadge = doc.createElement(tag.Span);
          statusBadge.className = css.StatusPill;
          statusBadge.textContent = RelationsSubTab.#PactStatusLabel[pact.status] ?? pact.status;
          badgeRow.append(statusBadge);
        }
        if (pact.visibility === RelationsSubTab.Visibility.Hidden) {
          const hiddenBadge = doc.createElement(tag.Span);
          hiddenBadge.className = css.WarningPill;
          hiddenBadge.textContent = copy.HiddenBadge;
          badgeRow.append(hiddenBadge);
        }
        if (pact.pinned) {
          const pinnedBadge = doc.createElement(tag.Span);
          pinnedBadge.className = css.DefaultPill;
          pinnedBadge.textContent = copy.PinnedBadge;
          badgeRow.append(pinnedBadge);
        }
        topRow.append(titleGroup, badgeRow);
        card.append(topRow);

        const summaryEl = doc.createElement(tag.P);
        summaryEl.className = css.Copy;
        summaryEl.textContent = pact.summary;
        card.append(summaryEl);

        if (pact.visibility === RelationsSubTab.Visibility.Hidden) {
          card.append(RelationshipsSection.buildKnowersLine(doc, pact.knowers));
        }

        if (
          pact.status !== RelationsSubTab.PactFilter.Active &&
          typeof pact.endReason === types.String &&
          pact.endReason.length > RelationsSubTab.#Zero
        ) {
          const reasonMeta = doc.createElement(tag.Div);
          reasonMeta.className = css.Meta;
          reasonMeta.textContent = `${copy.ReasonPrefix}${pact.endReason}`;
          card.append(reasonMeta);
        }

        const cardActions = doc.createElement(tag.Div);
        cardActions.className = css.CardActions;
        cardActions.append(
          RelationshipsSection.buildButton(doc, copy.Edit, {
            id: `${ids.PactEditBtnPrefix}${pact.id}`,
            variant: RelationsSubTab.#Variant.Secondary,
            compact: true,
            disabled: this.#saving,
            onClick: () => {
              this.#openEditForm(RelationsSubTab.#FormMode.PactEdit, pact, ids.SummaryInput);
            },
          }),
        );
        if (pact.status === RelationsSubTab.PactFilter.Active) {
          cardActions.append(
            RelationshipsSection.buildButton(doc, copy.End, {
              id: `${ids.PactEndBtnPrefix}${pact.id}`,
              variant: RelationsSubTab.#Variant.Secondary,
              compact: true,
              disabled: this.#saving,
              onClick: () => {
                this.#mode = RelationsSubTab.#FormMode.PactEnd;
                this.#targetRow = pact;
                this.#targetChild = null;
                this.#formError = RelationsSubTab.#Empty;
                this.#draft = {
                  ...RelationsSubTab.#createEmptyDraft(),
                  status: RelationsSubTab.EndPactStatusOptions[RelationsSubTab.#Zero].value,
                  endReason: RelationsSubTab.#Empty,
                };
                this.#notifyRender(ids.PactStatusSelect);
              },
            }),
          );
        }
        cardActions.append(
          RelationshipsSection.buildButton(doc, copy.Delete, {
            id: `${ids.PactDeleteBtnPrefix}${pact.id}`,
            variant: RelationsSubTab.#Variant.Danger,
            compact: true,
            disabled: this.#saving,
            onClick: () => {
              if (typeof this.#callbacks.onRequestDeletePact === types.Function) {
                this.#callbacks.onRequestDeletePact(pact);
              }
            },
          }),
        );
        card.append(cardActions);
        pactList.append(card);
      }
      pactSection.append(pactList);
    }

    pactSection.append(
      this.#buildSectionPager({
        shownLength: this.#pacts.length,
        total: this.#pactsTotal,
        page: this.#pactPage,
        zeroLabel: copy.ZeroPacts,
        prevId: ids.PactPrevBtn,
        nextId: ids.PactNextBtn,
        onPageChange: async (nextPage) => {
          this.#pactPage = nextPage;
          await this.#triggerLoad();
        },
      }),
    );
    root.append(pactSection);

    if (this.#restructureState.modalOpen && this.#modalRoot === null) {
      root.append(this.#buildRestructureModalBackdrop());
    }

    return root;
  }

  /**
   * @param {string} mode
   * @param {object} row
   * @param {string} focusId
   * @returns {void}
   */
  #openEditForm(mode, row, focusId) {
    const knownLabels = Array.isArray(row.knowers)
      ? row.knowers.map((entry) => entry.knowerLabel).filter(Boolean)
      : [];
    const knownChoiceLabels = new Set(this.#buildKnowerChoices().map((choice) => choice.label));
    this.#mode = mode;
    this.#targetRow = row;
    this.#targetChild = null;
    this.#formError = RelationsSubTab.#Empty;
    this.#draft = {
      ...RelationsSubTab.#createEmptyDraft(),
      from: row.fromLabel ?? RelationsSubTab.#Empty,
      to: row.toLabel ?? RelationsSubTab.#Empty,
      bond: row.bond ?? RelationsSubTab.#Empty,
      temperature: row.temperature ?? RelationsSubTab.#Empty,
      summary: row.summary ?? RelationsSubTab.#Empty,
      status: row.status ?? RelationsSubTab.PactFilter.Active,
      endReason: row.endReason ?? RelationsSubTab.#Empty,
      hidden: row.visibility === RelationsSubTab.Visibility.Hidden,
      pinned: Boolean(row.pinned),
      selectedKnowers: knownLabels.filter((label) => knownChoiceLabels.has(label)),
      customKnowers: knownLabels.filter((label) => !knownChoiceLabels.has(label)).join(RelationsSubTab.#Copy.CommaSpace),
    };
    this.#notifyRender(focusId);
  }

  /**
   * @param {string} mode
   * @param {object} relationship
   * @param {object | null} childRow
   * @returns {void}
   */
  #openChildForm(mode, relationship, childRow) {
    const sourceRow = childRow ?? relationship;
    const knownLabels = Array.isArray(sourceRow.knowers)
      ? sourceRow.knowers.map((entry) => entry.knowerLabel).filter(Boolean)
      : [];
    const knownChoiceLabels = new Set(this.#buildKnowerChoices().map((choice) => choice.label));
    this.#mode = mode;
    this.#targetRow = relationship;
    this.#targetChild = childRow;
    this.#formError = RelationsSubTab.#Empty;
    this.#draft = {
      ...RelationsSubTab.#createEmptyDraft(),
      kind: childRow?.kind ?? RelationshipsSection.FacetKind.Trusts,
      strength: childRow?.strength ?? RelationshipsSection.FacetStrength.Steady,
      status: childRow?.status ?? RelationshipsSection.FacetStatus.Active,
      text: childRow?.text ?? RelationsSubTab.#Empty,
      summary: childRow?.summary ?? RelationsSubTab.#Empty,
      weight: childRow?.weight ?? RelationshipsSection.MilestoneWeight.Core,
      facetId: childRow?.facetId ?? RelationsSubTab.#Empty,
      day: Number.isInteger(childRow?.day) ? String(childRow.day) : RelationsSubTab.#Empty,
      sceneNumber: Number.isInteger(childRow?.sceneNumber) ? String(childRow.sceneNumber) : RelationsSubTab.#Empty,
      hidden: sourceRow.visibility === RelationsSubTab.Visibility.Hidden,
      pinned: Boolean(sourceRow.pinned),
      selectedKnowers: knownLabels.filter((label) => knownChoiceLabels.has(label)),
      customKnowers: knownLabels.filter((label) => !knownChoiceLabels.has(label)).join(RelationsSubTab.#Copy.CommaSpace),
    };
    this.#notifyRender();
  }

  /**
   * @param {() => Promise<void>} task
   * @returns {Promise<void>}
   */
  async #submitFormTask(task) {
    const campaignAtSubmit = this.#campaignId;
    this.#saving = true;
    this.#formError = RelationsSubTab.#Empty;
    this.#notifyRender();
    try {
      await task();
      if (this.#campaignId === campaignAtSubmit) {
        this.#saving = false;
        this.#closeForm();
      }
    } catch (submitError) {
      if (this.#campaignId === campaignAtSubmit) {
        this.#saving = false;
        this.#formError = ErrorText.of(submitError);
        this.#notifyRender();
      }
    }
  }

  /**
   * @returns {Promise<void>}
   */
  async #startRestructurePreview() {
    const types = RelationsSubTab.#Type;
    if (
      this.#restructureState.previewing ||
      typeof this.#callbacks.onPreviewRelationshipRestructure !== types.Function
    ) {
      return;
    }
    const prevController = this.#restructureState.abortController;
    if (prevController !== null && !prevController.signal.aborted) {
      prevController.abort();
    }
    const controller = typeof AbortController === types.Function ? new AbortController() : null;
    const campaignAtStart = this.#campaignId;
    this.#restructureState.abortController = controller;
    this.#restructureState.modalOpen = true;
    this.#restructureState.phase = RelationsSubTab.#RestructurePhase.Running;
    this.#restructureState.progress = null;
    this.#restructureState.previewError = RelationsSubTab.#Empty;
    this.#restructureState.preview = null;
    this.#restructureState.draftPairs = [];
    this.#restructureState.applyError = RelationsSubTab.#Empty;
    this.#restructureState.previewing = true;
    this.#restructureState.bannerError = RelationsSubTab.#Empty;
    this.#notifyRender();

    try {
      const response = await this.#callbacks.onPreviewRelationshipRestructure({
        signal: controller?.signal ?? null,
        onProgress: (progressPayload) => {
          if (
            this.#campaignId !== campaignAtStart ||
            this.#restructureState.abortController !== controller ||
            !this.#restructureState.modalOpen
          ) {
            return;
          }
          this.#restructureState.progress = progressPayload;
          this.#notifyRender();
        },
      });
      if (
        this.#campaignId !== campaignAtStart ||
        this.#restructureState.abortController !== controller ||
        !this.#restructureState.modalOpen
      ) {
        return;
      }
      const preview = response?.preview ?? { pairs: [], warnings: [] };
      const rawPairs = Array.isArray(preview.pairs) ? preview.pairs : [];
      this.#restructureState.preview = {
        pairs: rawPairs,
        warnings: Array.isArray(preview.warnings) ? preview.warnings : [],
      };
      this.#restructureState.draftPairs = rawPairs.map((pair) => ({
        code: pair.code,
        fromLabel: pair.fromLabel ?? RelationsSubTab.#Empty,
        toLabel: pair.toLabel ?? RelationsSubTab.#Empty,
        currentBond: pair.currentBond ?? RelationsSubTab.#Empty,
        skip: Boolean(pair.skip),
        bond: typeof pair.bond === types.String ? pair.bond : (pair.currentBond ?? RelationsSubTab.#Empty),
        temperature: typeof pair.temperature === types.String ? pair.temperature : RelationsSubTab.#Empty,
        facets: Array.isArray(pair.facets) ? pair.facets : [],
        milestones: Array.isArray(pair.milestones) ? pair.milestones : [],
      }));
      this.#restructureState.phase = RelationsSubTab.#RestructurePhase.Review;
      this.#restructureState.previewing = false;
      this.#restructureState.abortController = null;
      this.#notifyRender();
    } catch (previewError) {
      if (
        this.#campaignId !== campaignAtStart ||
        this.#restructureState.abortController !== controller
      ) {
        return;
      }
      this.#restructureState.abortController = null;
      this.#restructureState.previewing = false;
      if (controller.signal.aborted === true || !this.#restructureState.modalOpen) {
        return;
      }
      this.#restructureState.phase = RelationsSubTab.#RestructurePhase.Error;
      this.#restructureState.previewError = ErrorText.of(previewError);
      this.#notifyRender();
    }
  }

  /**
   * @returns {void}
   */
  #closeRestructureModal() {
    const activeController = this.#restructureState.abortController;
    this.#restructureState.abortController = null;
    if (activeController !== null && !activeController.signal.aborted) {
      activeController.abort();
    }
    this.#restructureState.modalOpen = false;
    this.#restructureState.phase = RelationsSubTab.#RestructurePhase.Idle;
    this.#restructureState.progress = null;
    this.#restructureState.previewError = RelationsSubTab.#Empty;
    this.#restructureState.preview = null;
    this.#restructureState.draftPairs = [];
    this.#restructureState.previewing = false;
    this.#restructureState.applying = false;
    this.#restructureState.applyError = RelationsSubTab.#Empty;
    if (this.#modalRoot !== null) {
      ModalLayer.unmount(this.#modalRoot, this.#restructureBackdropElement);
      this.#restructureBackdropElement = null;
    }
  }

  /**
   * @returns {HTMLElement}
   */
  #buildRestructureModalBackdrop() {
    const doc = this.#documentRef;
    const css = RelationsSubTab.#Css;
    const copy = RelationsSubTab.#Copy;
    const ids = RelationsSubTab.#Ids;
    const tag = RelationsSubTab.#Tag;
    const attr = RelationsSubTab.#Attr;
    const types = RelationsSubTab.#Type;
    const state = this.#restructureState;

    const backdrop = doc.createElement(tag.Div);
    backdrop.id = ids.RestructureModalBackdrop;
    backdrop.className = css.ModalBackdrop;
    ModalLayer.bindBackdropDismiss(backdrop, {
      shouldDismiss: () => !state.applying && !this.#hasUnsavedRestructureState() && !this.#isConfirmOpen(),
      onDismiss: () => {
        this.#closeRestructureModal();
        this.#notifyRender();
      },
    });

    const modalCard = doc.createElement(tag.Div);
    modalCard.className = css.ModalCard;
    modalCard.setAttribute(attr.Role, attr.Dialog);
    modalCard.setAttribute(attr.AriaModal, attr.TrueStr);
    modalCard.setAttribute(attr.AriaLabelledBy, ids.RestructureModalTitle);

    const modalHeader = doc.createElement(tag.Div);
    modalHeader.className = css.ModalHeader;
    const modalTitle = doc.createElement(tag.H2);
    modalTitle.id = ids.RestructureModalTitle;
    modalTitle.className = css.ModalTitle;
    modalTitle.textContent = copy.RestructureModalTitle;
    const closeBtn = RelationshipsSection.buildButton(doc, copy.CloseBtn, {
      id: ids.RestructureCloseBtn,
      variant: RelationsSubTab.#Variant.Ghost,
      compact: true,
      disabled: state.applying,
      onClick: () => {
        this.#requestCloseRestructureModal();
      },
    });
    modalHeader.append(modalTitle, closeBtn);

    const modalBody = doc.createElement(tag.Div);
    modalBody.className = css.ModalBody;

    const modalFooter = doc.createElement(tag.Div);
    modalFooter.className = css.ModalFooter;
    const footerActions = doc.createElement(tag.Div);
    footerActions.className = css.ModalFooterActions;

    if (state.phase === RelationsSubTab.#RestructurePhase.Running) {
      const progress = state.progress;
      const progressPanel = doc.createElement(tag.Div);
      progressPanel.className = css.ProgressPanel;
      progressPanel.setAttribute(attr.AriaLive, attr.AriaPolite);

      const statusLabel = doc.createElement(tag.P);
      statusLabel.id = ids.RestructureProgressLabel;
      statusLabel.className = css.ProgressLabel;
      statusLabel.textContent =
        typeof progress?.message === types.String && progress.message.trim().length > RelationsSubTab.#Zero
          ? progress.message
          : copy.PreparingLabel;

      const progressBar = doc.createElement(tag.Progress);
      progressBar.id = ids.RestructureProgressBar;
      progressBar.className = css.ProgressBar;
      progressPanel.append(statusLabel, progressBar);

      const totalPairs = Number(progress?.totalPairs ?? RelationsSubTab.#Zero);
      if (Number.isFinite(totalPairs) && totalPairs > RelationsSubTab.#Zero) {
        const rawCompleted = Number(progress?.completedPairs ?? RelationsSubTab.#Zero);
        const clampedCompleted = Number.isFinite(rawCompleted)
          ? Math.max(RelationsSubTab.#Zero, Math.min(rawCompleted, totalPairs))
          : RelationsSubTab.#Zero;
        progressBar.setAttribute(attr.Max, String(totalPairs));
        progressBar.setAttribute(attr.Value, String(clampedCompleted));
        const countMeta = doc.createElement(tag.Div);
        countMeta.id = ids.RestructureProgressCount;
        countMeta.className = css.ProgressCount;
        countMeta.textContent = `${clampedCompleted}${copy.PairsProgressSep}${totalPairs}${copy.PairsProgressSuffix}`;
        progressPanel.append(countMeta);
      }

      modalBody.append(progressPanel);
      footerActions.append(
        RelationshipsSection.buildButton(doc, copy.Cancel, {
          id: ids.RestructureCancelBtn,
          variant: RelationsSubTab.#Variant.Secondary,
          onClick: () => {
            this.#requestCloseRestructureModal();
          },
        }),
      );
    } else if (state.phase === RelationsSubTab.#RestructurePhase.Error) {
      modalBody.append(
        AlertBanner.build({
          documentRef: doc,
          message: state.previewError,
          className: css.AlertDanger,
          isAlertRole: true,
        }),
      );
      footerActions.append(
        RelationshipsSection.buildButton(doc, copy.DismissBtn, {
          id: ids.RestructureCancelBtn,
          variant: RelationsSubTab.#Variant.Secondary,
          onClick: () => {
            this.#requestCloseRestructureModal();
          },
        }),
        RelationshipsSection.buildButton(doc, copy.RetryBtn, {
          id: ids.RestructureRetryBtn,
          variant: RelationsSubTab.#Variant.Primary,
          disabled: typeof this.#callbacks.onPreviewRelationshipRestructure !== types.Function,
          onClick: async () => {
            await this.#startRestructurePreview();
          },
        }),
      );
    } else if (state.preview !== null) {
      for (const warningText of state.preview.warnings) {
        modalBody.append(
          AlertBanner.build({
            documentRef: doc,
            message: warningText,
            className: css.AlertWarning,
          }),
        );
      }

      if (state.draftPairs.length === RelationsSubTab.#Zero) {
        modalBody.append(
          AlertBanner.build({
            documentRef: doc,
            message: copy.EmptyRestructurePreview,
            className: css.AlertInfo,
          }),
        );
      } else {
        const pairList = doc.createElement(tag.Div);
        pairList.className = css.List;
        for (let pairIdx = RelationsSubTab.#Zero; pairIdx < state.draftPairs.length; pairIdx += RelationsSubTab.#One) {
          const pair = state.draftPairs[pairIdx];
          const pairCard = doc.createElement(tag.Div);
          pairCard.className = pair.skip ? css.PairCardSkipped : css.PairCard;

          const skipToggleBar = doc.createElement(tag.Div);
          skipToggleBar.className = css.ToggleBar;
          const skipLabel = doc.createElement(tag.Label);
          skipLabel.className = css.CheckboxRow;
          const skipInput = doc.createElement(tag.Input);
          skipInput.id = `${ids.RestructurePairSkipPrefix}${pair.code}`;
          skipInput.type = attr.Checkbox;
          skipInput.checked = pair.skip;
          skipInput.disabled = state.applying;
          skipInput.addEventListener(RelationsSubTab.#Event.Change, () => {
            pair.skip = skipInput.checked;
            this.#notifyRender();
          });
          const skipSpan = doc.createElement(tag.Span);
          skipSpan.textContent = copy.SkipPairToggle;
          skipLabel.append(skipInput, skipSpan);
          skipToggleBar.append(skipLabel);
          pairCard.append(skipToggleBar);

          const headRow = doc.createElement(tag.Div);
          headRow.className = css.CardTitleGroup;
          const codeSpan = doc.createElement(tag.Span);
          codeSpan.className = css.CodeBadge;
          codeSpan.textContent = `${copy.BracketOpen}${pair.code}${copy.BracketClose}`;
          const titleSpan = doc.createElement(tag.Div);
          titleSpan.className = css.CardTitle;
          titleSpan.textContent = pair.fromLabel.length > RelationsSubTab.#Zero
            ? `${pair.fromLabel}${copy.RelArrow}${pair.toLabel}`
            : pair.code;
          headRow.append(codeSpan, titleSpan);
          pairCard.append(headRow);

          if (pair.currentBond.length > RelationsSubTab.#Zero) {
            const currentMeta = doc.createElement(tag.Div);
            currentMeta.className = css.Meta;
            currentMeta.textContent = `${copy.CurrentBondPrefix}${pair.currentBond}`;
            pairCard.append(currentMeta);
          }

          if (!pair.skip) {
            const bondField = AutoGrowTextarea.build(doc, {
              id: `${ids.RestructurePairBondPrefix}${pair.code}`,
              value: pair.bond,
              required: true,
              disabled: state.applying,
              onInput: (nextVal) => {
                pair.bond = nextVal;
              },
            });
            pairCard.append(
              RelationshipsSection.buildField(
                doc,
                copy.BondLabel,
                bondField.wrapper,
                true,
                bondField.textarea.id,
              ),
            );

            const tempField = AutoGrowTextarea.build(doc, {
              id: `${ids.RestructurePairTempPrefix}${pair.code}`,
              placeholder: copy.TemperaturePlaceholder,
              value: pair.temperature,
              required: false,
              disabled: state.applying,
              onInput: (nextVal) => {
                pair.temperature = nextVal;
              },
            });
            pairCard.append(
              RelationshipsSection.buildField(
                doc,
                copy.TemperatureLabel,
                tempField.wrapper,
                false,
                tempField.textarea.id,
              ),
            );

            if (pair.facets.length > RelationsSubTab.#Zero) {
              const facetsTitle = doc.createElement(tag.Div);
              facetsTitle.className = css.Meta;
              facetsTitle.textContent = `${copy.ProposedFacetsPrefix}${pair.facets.length}${copy.TitleSuffix}`;
              const facetsSummary = doc.createElement(tag.Div);
              facetsSummary.className = css.SummaryList;
              for (const facet of pair.facets) {
                const line = doc.createElement(tag.Div);
                line.className = css.ChipRow;
                const kindPill = doc.createElement(tag.Span);
                kindPill.className = css.StatusPill;
                kindPill.textContent = RelationshipsSection.EnumLabels.facetKind[facet.kind] ?? facet.kind;
                const strengthPill = doc.createElement(tag.Span);
                strengthPill.className = css.DefaultPill;
                strengthPill.textContent = RelationshipsSection.EnumLabels.facetStrength[facet.strength] ?? facet.strength;
                const textSpan = doc.createElement(tag.Span);
                textSpan.className = css.Copy;
                textSpan.textContent = facet.text;
                line.append(kindPill, strengthPill, textSpan);
                facetsSummary.append(line);
              }
              pairCard.append(facetsTitle, facetsSummary);
            }

            if (pair.milestones.length > RelationsSubTab.#Zero) {
              const milestonesTitle = doc.createElement(tag.Div);
              milestonesTitle.className = css.Meta;
              milestonesTitle.textContent = `${copy.ProposedMilestonesPrefix}${pair.milestones.length}${copy.TitleSuffix}`;
              const milestonesSummary = doc.createElement(tag.Div);
              milestonesSummary.className = css.SummaryList;
              for (const milestone of pair.milestones) {
                const line = doc.createElement(tag.Div);
                line.className = css.ChipRow;
                const weightPill = doc.createElement(tag.Span);
                weightPill.className = css.DefaultPill;
                weightPill.textContent = RelationshipsSection.EnumLabels.milestoneWeight[milestone.weight] ?? milestone.weight;
                const textSpan = doc.createElement(tag.Span);
                textSpan.className = css.Copy;
                textSpan.textContent = milestone.summary;
                line.append(weightPill, textSpan);
                milestonesSummary.append(line);
              }
              pairCard.append(milestonesTitle, milestonesSummary);
            }
          }

          pairList.append(pairCard);
        }
        modalBody.append(pairList);
      }

      if (state.applyError.length > RelationsSubTab.#Zero) {
        modalBody.append(
          AlertBanner.build({
            documentRef: doc,
            message: state.applyError,
            className: css.AlertDanger,
            isAlertRole: true,
            onDismiss: () => {
              state.applyError = RelationsSubTab.#Empty;
              this.#notifyRender();
            },
          }),
        );
      }

      footerActions.append(
        RelationshipsSection.buildButton(doc, copy.Cancel, {
          id: ids.RestructureCancelBtn,
          variant: RelationsSubTab.#Variant.Secondary,
          disabled: state.applying,
          onClick: () => {
            this.#requestCloseRestructureModal();
          },
        }),
        RelationshipsSection.buildButton(doc, copy.ApplyBtn, {
          id: ids.RestructureApplyBtn,
          variant: RelationsSubTab.#Variant.Primary,
          busy: state.applying,
          busyLabel: copy.ApplyingBtn,
          disabled: typeof this.#callbacks.onApplyRelationshipRestructure !== types.Function,
          onClick: async () => {
            if (
              state.applying ||
              typeof this.#callbacks.onApplyRelationshipRestructure !== types.Function
            ) {
              return;
            }
            const pairsPayload = [];
            for (const pair of state.draftPairs) {
              if (pair.skip) {
                pairsPayload.push({ code: pair.code, skip: true });
              } else {
                const cleanBond = pair.bond.trim();
                if (cleanBond.length === RelationsSubTab.#Zero) {
                  state.applyError = `${copy.RestructureBondRequiredPrefix}${pair.code}.`;
                  this.#notifyRender();
                  return;
                }
                pairsPayload.push({
                  code: pair.code,
                  skip: false,
                  bond: cleanBond,
                  temperature: pair.temperature.trim(),
                  facets: pair.facets.map((facet) => ({
                    kind: facet.kind,
                    strength: facet.strength,
                    text: facet.text,
                    visibility: facet.visibility,
                    pinned: Boolean(facet.pinned),
                  })),
                  milestones: pair.milestones.map((milestone) => ({
                    summary: milestone.summary,
                    weight: milestone.weight,
                    visibility: milestone.visibility,
                    pinned: Boolean(milestone.pinned),
                    facetIndex: Number.isInteger(milestone.facetIndex) ? milestone.facetIndex : null,
                  })),
                });
              }
            }
            const campaignAtApply = this.#campaignId;
            state.applying = true;
            state.applyError = RelationsSubTab.#Empty;
            this.#notifyRender();
            try {
              await this.#callbacks.onApplyRelationshipRestructure({ pairs: pairsPayload });
              if (this.#campaignId === campaignAtApply) {
                this.#closeRestructureModal();
                this.#notifyRender();
              }
            } catch (applyError) {
              if (this.#campaignId === campaignAtApply) {
                state.applying = false;
                state.applyError = ErrorText.of(applyError);
                this.#notifyRender();
              }
            }
          },
        }),
      );
    }

    modalFooter.append(footerActions);
    modalCard.append(modalHeader, modalBody, modalFooter);
    backdrop.append(modalCard);
    return backdrop;
  }

  /**
   * @param {{shownLength: number, total: number, page: number, zeroLabel: string, prevId: string, nextId: string, onPageChange: (nextPage: number) => Promise<void>}} options
   * @returns {HTMLElement}
   */
  #buildSectionPager({ shownLength, total, page, zeroLabel, prevId, nextId, onPageChange }) {
    const doc = this.#documentRef;
    const css = RelationsSubTab.#Css;
    const copy = RelationsSubTab.#Copy;
    const tag = RelationsSubTab.#Tag;
    const pager = doc.createElement(tag.Div);
    pager.className = css.Pager;
    const info = doc.createElement(tag.Span);
    info.className = css.PagerInfo;
    if (total === RelationsSubTab.#Zero || shownLength === RelationsSubTab.#Zero) {
      info.textContent = zeroLabel;
    } else {
      const startIndex = (page - RelationsSubTab.#One) * this.#pageSize + RelationsSubTab.#One;
      const endIndex = Math.min(startIndex + shownLength - RelationsSubTab.#One, total);
      info.textContent = `${copy.ShowingPrefix}${startIndex}${copy.ShowingDash}${endIndex}${copy.ShowingOf}${total}`;
    }
    const totalPages = Math.max(RelationsSubTab.#One, Math.ceil(total / this.#pageSize));
    const buttons = doc.createElement(tag.Div);
    buttons.className = css.PagerButtons;
    buttons.append(
      RelationshipsSection.buildButton(doc, copy.Prev, {
        id: prevId,
        variant: RelationsSubTab.#Variant.Secondary,
        compact: true,
        disabled: this.#loading || page <= RelationsSubTab.#One,
        onClick: async () => {
          if (page > RelationsSubTab.#One) {
            await onPageChange(page - RelationsSubTab.#One);
          }
        },
      }),
      RelationshipsSection.buildButton(doc, copy.Next, {
        id: nextId,
        variant: RelationsSubTab.#Variant.Secondary,
        compact: true,
        disabled: this.#loading || page >= totalPages,
        onClick: async () => {
          if (page < totalPages) {
            await onPageChange(page + RelationsSubTab.#One);
          }
        },
      }),
    );
    pager.append(info, buttons);
    return pager;
  }

  /**
   * @returns {Array<{key: string, label: string}>}
   */
  #buildKnowerChoices() {
    const choices = [];
    const seen = new Set();
    for (const character of this.#characters) {
      if (typeof character?.name === RelationsSubTab.#Type.String && character.name.trim().length > RelationsSubTab.#Zero) {
        const label = character.name.trim();
        if (!seen.has(label.toLowerCase())) {
          seen.add(label.toLowerCase());
          choices.push({ key: `${RelationsSubTab.#Messages.CharKeyPrefix}${character.id ?? label}`, label });
        }
      }
    }
    for (const npc of this.#encounterNpcs) {
      const label = typeof npc?.name === RelationsSubTab.#Type.String && npc.name.trim().length > RelationsSubTab.#Zero
        ? npc.name.trim()
        : typeof npc?.handle === RelationsSubTab.#Type.String
          ? npc.handle.trim()
          : RelationsSubTab.#Empty;
      if (label.length > RelationsSubTab.#Zero && !seen.has(label.toLowerCase())) {
        seen.add(label.toLowerCase());
        choices.push({ key: `${RelationsSubTab.#Messages.NpcKeyPrefix}${npc.handle ?? label}`, label });
      }
    }
    return choices;
  }

  /**
   * @returns {Promise<void>}
   */
  async #triggerLoad() {
    if (typeof this.#callbacks.onLoadRelationships !== RelationsSubTab.#Type.Function) {
      this.#notifyRender();
      return;
    }
    this.#loading = true;
    this.#error = RelationsSubTab.#Empty;
    this.#notifyRender();
    try {
      await this.#callbacks.onLoadRelationships(this.getQueryParams());
    } catch (loadError) {
      this.#loading = false;
      this.#error = ErrorText.of(loadError);
      this.#notifyRender();
    }
  }

  /**
   * @returns {void}
   */
  #closeForm() {
    this.#mode = null;
    this.#targetRow = null;
    this.#targetChild = null;
    this.#formError = RelationsSubTab.#Empty;
    this.#draft = RelationsSubTab.#createEmptyDraft();
    this.#notifyRender();
  }

  /**
   * @param {string} [focusId]
   * @returns {void}
   */
  #notifyRender(focusId = RelationsSubTab.#Empty) {
    if (this.#requestRender !== null) {
      this.#requestRender(focusId);
    }
  }

  /**
   * @param {string} inputId
   * @param {string} labelText
   * @param {boolean} checked
   * @param {(checked: boolean) => void} onChange
   * @returns {HTMLElement}
   */
  #buildCheckboxRow(inputId, labelText, checked, onChange) {
    const css = RelationsSubTab.#Css;
    const tag = RelationsSubTab.#Tag;
    const row = this.#documentRef.createElement(tag.Label);
    row.className = css.CheckboxRow;
    const input = this.#documentRef.createElement(tag.Input);
    input.id = inputId;
    input.type = RelationsSubTab.#Attr.Checkbox;
    input.checked = checked;
    input.disabled = this.#saving;
    input.addEventListener(RelationsSubTab.#Event.Change, () => {
      onChange(input.checked);
    });
    const text = this.#documentRef.createElement(tag.Span);
    text.textContent = labelText;
    row.append(input, text);
    return row;
  }

  /**
   * @param {string} selectId
   * @param {ReadonlyArray<{value: string, label: string}>} optionsList
   * @param {string} selectedValue
   * @param {(nextVal: string) => void} onChange
   * @returns {HTMLElement}
   */
  #buildSelect(selectId, optionsList, selectedValue, onChange) {
    const tag = RelationsSubTab.#Tag;
    const select = this.#documentRef.createElement(tag.Select);
    select.id = selectId;
    select.className = RelationsSubTab.#Css.FieldControl;
    select.disabled = this.#saving;
    for (const optionDef of optionsList) {
      const opt = this.#documentRef.createElement(tag.Option);
      opt.value = optionDef.value;
      opt.textContent = optionDef.label;
      opt.selected = optionDef.value === selectedValue;
      select.append(opt);
    }
    select.value = selectedValue;
    select.addEventListener(RelationsSubTab.#Event.Change, () => {
      onChange(select.value);
    });
    return select;
  }

  /**
   * @param {string} clearId
   * @param {() => Promise<unknown>} task
   * @returns {Promise<void>}
   */
  async #runClearReview(clearId, task) {
    if (this.#clearingReviewIds.has(clearId)) {
      return;
    }
    const campaignAtClear = this.#campaignId;
    this.#clearingReviewIds.add(clearId);
    this.#error = RelationsSubTab.#Empty;
    this.#notifyRender();
    try {
      await task();
    } catch (clearError) {
      if (this.#campaignId === campaignAtClear) {
        this.#error = ErrorText.of(clearError);
      }
    } finally {
      this.#clearingReviewIds.delete(clearId);
      if (this.#campaignId === campaignAtClear) {
        this.#notifyRender();
      }
    }
  }
}
