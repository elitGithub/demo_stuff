import { AlertBanner } from './AlertBanner.mjs';
import { ErrorText } from './ErrorText.mjs';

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

  static Visibility = Object.freeze({
    Public: 'public',
    Hidden: 'hidden',
  });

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
    PactAdd: 'pact-add',
    PactEdit: 'pact-edit',
    PactEnd: 'pact-end',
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
    RequiredMarker: 'required-marker',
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
    AlertDanger: 'inline-alert is-danger',
    Button: 'btn',
    Primary: 'btn-primary',
    Secondary: 'btn-secondary',
    Ghost: 'btn-ghost',
    Danger: 'is-danger',
    Compact: 'btn-compact',
    Loading: 'is-loading',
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
    StanceInput: 'relations-form-stance',
    SummaryInput: 'pacts-form-summary',
    PactStatusSelect: 'pacts-form-status',
    PactEndReasonInput: 'pacts-form-end-reason',
    CancelBtn: 'relations-form-cancel',
    SaveBtn: 'relations-form-save',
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
    StanceLabel: 'Standing attitude / bond',
    StancePlaceholder: 'One concise sentence describing how From regards To',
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
    KnownByPrefix: 'Known by: ',
    KnownByParticipantsOnly: 'participants only',
    HiddenBadge: 'Hidden',
    PinnedBadge: 'Pinned',
    Prev: 'Prev',
    Next: 'Next',
    ShowingPrefix: 'Showing ',
    ShowingDash: '-',
    ShowingOf: ' of ',
    ZeroRelationships: '0 relationships',
    ZeroPacts: '0 pacts',
    RequiredStar: ' *',
    FromRequiredError: 'From entity is required.',
    ToRequiredError: 'To entity is required.',
    StanceRequiredError: 'Standing attitude is required.',
    SummaryRequiredError: 'Pact summary is required.',
    CommaSpace: ', ',
    Space: ' ',
  });

  static #Tag = Object.freeze({
    Div: 'div',
    Section: 'section',
    H3: 'h3',
    H4: 'h4',
    P: 'p',
    Span: 'span',
    Form: 'form',
    Label: 'label',
    Input: 'input',
    Textarea: 'textarea',
    Select: 'select',
    Option: 'option',
    Button: 'button',
  });

  static #InputType = Object.freeze({
    Text: 'text',
    Search: 'search',
    Checkbox: 'checkbox',
    Button: 'button',
    Submit: 'submit',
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
  static #TextareaRows = 2;
  static #Empty = '';
  static #Comma = ',';

  #documentRef;
  #callbacks;
  #requestRender;
  #campaignId = null;
  #characters = [];
  #encounterNpcs = [];
  #relationships = [];
  #relationshipsTotal = 0;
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
  #mode = null;
  #targetRow = null;
  #saving = false;
  #formError = RelationsSubTab.#Empty;
  #draft = RelationsSubTab.#createEmptyDraft();

  /**
   * @param {{documentRef?: Document | null, callbacks?: Record<string, Function>, requestRender?: ((focusId?: string) => void) | null}} [options]
   * @throws {TypeError}
   */
  constructor(options = {}) {
    if (options === null || typeof options !== RelationsSubTab.#Type.Object || Array.isArray(options)) {
      throw new TypeError(RelationsSubTab.#Messages.InvalidOptions);
    }
    const {
      documentRef = null,
      callbacks = {},
      requestRender = null,
    } = options;
    this.#documentRef = documentRef ?? (typeof document !== RelationsSubTab.#Type.Undefined ? document : null);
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
      stance: RelationsSubTab.#Empty,
      summary: RelationsSubTab.#Empty,
      status: RelationsSubTab.PactFilter.Active,
      endReason: RelationsSubTab.#Empty,
      hidden: false,
      pinned: false,
      selectedKnowers: [],
      customKnowers: RelationsSubTab.#Empty,
    };
  }

  /**
   * @param {string | null} campaignId
   * @returns {void}
   */
  setCampaign(campaignId) {
    if (this.#campaignId === campaignId) {
      return;
    }
    this.#campaignId = campaignId;
    this.#relationships = [];
    this.#relationshipsTotal = RelationsSubTab.#Zero;
    this.#pacts = [];
    this.#pactsTotal = RelationsSubTab.#Zero;
    this.#page = RelationsSubTab.#DefaultPage;
    this.#pactPage = RelationsSubTab.#DefaultPage;
    this.#pactStatus = RelationsSubTab.PactFilter.Active;
    this.#query = RelationsSubTab.#Empty;
    this.#queryDraft = RelationsSubTab.#Empty;
    this.#loading = false;
    this.#error = RelationsSubTab.#Empty;
    this.#mode = null;
    this.#targetRow = null;
    this.#saving = false;
    this.#formError = RelationsSubTab.#Empty;
    this.#draft = RelationsSubTab.#createEmptyDraft();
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
   * @param {{relationships?: ReadonlyArray<object>, relationshipsTotal?: number, pacts?: ReadonlyArray<object>, pactsTotal?: number, page?: number, pactPage?: number, pageSize?: number}} data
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
   * @returns {HTMLElement}
   */
  build() {
    const css = RelationsSubTab.#Css;
    const copy = RelationsSubTab.#Copy;
    const ids = RelationsSubTab.#Ids;
    const tag = RelationsSubTab.#Tag;
    const root = this.#documentRef.createElement(tag.Div);
    root.className = css.Root;

    const searchForm = this.#documentRef.createElement(tag.Form);
    searchForm.className = css.FilterForm;
    const searchRow = this.#documentRef.createElement(tag.Div);
    searchRow.className = css.FilterRow;
    const searchInput = this.#documentRef.createElement(tag.Input);
    searchInput.id = ids.SearchInput;
    searchInput.type = RelationsSubTab.#InputType.Search;
    searchInput.className = css.FieldControl;
    searchInput.placeholder = copy.SearchPlaceholder;
    searchInput.value = this.#queryDraft;
    searchInput.disabled = this.#loading;
    searchInput.addEventListener(RelationsSubTab.#Event.Input, () => {
      this.#queryDraft = searchInput.value;
    });
    searchRow.append(
      searchInput,
      this.#buildButton(copy.Search, {
        id: ids.SearchBtn,
        variant: RelationsSubTab.#Variant.Secondary,
        compact: true,
        type: RelationsSubTab.#InputType.Submit,
        busy: this.#loading,
        busyLabel: copy.Searching,
      }),
    );
    if (this.#query.length > RelationsSubTab.#Zero) {
      searchRow.append(
        this.#buildButton(copy.Clear, {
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
          documentRef: this.#documentRef,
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

    const relSection = this.#documentRef.createElement(tag.Section);
    relSection.className = css.SectionBlock;
    const relHeader = this.#documentRef.createElement(tag.Div);
    relHeader.className = css.Header;
    const relTitle = this.#documentRef.createElement(tag.H3);
    relTitle.className = css.Title;
    relTitle.textContent = `${copy.RelSectionPrefix}${this.#relationshipsTotal}${copy.TitleSuffix}`;
    relHeader.append(
      relTitle,
      this.#buildButton(copy.AddRelationship, {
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
      relSection.append(this.#buildEditorForm());
    }

    if (this.#loading && this.#relationships.length === RelationsSubTab.#Zero) {
      relSection.append(
        AlertBanner.build({
          documentRef: this.#documentRef,
          message: copy.LoadingText,
          className: css.AlertInfo,
        }),
      );
    } else if (this.#relationships.length === RelationsSubTab.#Zero) {
      relSection.append(
        AlertBanner.build({
          documentRef: this.#documentRef,
          message: copy.EmptyRelationships,
          className: css.AlertInfo,
        }),
      );
    } else {
      const relList = this.#documentRef.createElement(tag.Div);
      relList.className = css.List;
      for (const rel of this.#relationships) {
        const card = this.#documentRef.createElement(tag.Div);
        card.id = `${ids.RelCardPrefix}${rel.id}`;
        card.className = css.Card;

        const topRow = this.#documentRef.createElement(tag.Div);
        topRow.className = css.CardRow;
        const titleGroup = this.#documentRef.createElement(tag.Div);
        titleGroup.className = css.CardTitleGroup;
        const codeBadge = this.#documentRef.createElement(tag.Span);
        codeBadge.className = css.CodeBadge;
        codeBadge.textContent = `[${rel.code}]`;
        const titleEl = this.#documentRef.createElement(tag.Div);
        titleEl.className = css.CardTitle;
        titleEl.textContent = `${rel.fromLabel}${copy.RelArrow}${rel.toLabel}`;
        titleGroup.append(codeBadge, titleEl);

        const badgeRow = this.#documentRef.createElement(tag.Div);
        badgeRow.className = css.BadgeRow;
        if (rel.visibility === RelationsSubTab.Visibility.Hidden) {
          const hiddenBadge = this.#documentRef.createElement(tag.Span);
          hiddenBadge.className = css.WarningPill;
          hiddenBadge.textContent = copy.HiddenBadge;
          badgeRow.append(hiddenBadge);
        }
        if (rel.pinned) {
          const pinnedBadge = this.#documentRef.createElement(tag.Span);
          pinnedBadge.className = css.DefaultPill;
          pinnedBadge.textContent = copy.PinnedBadge;
          badgeRow.append(pinnedBadge);
        }
        topRow.append(titleGroup, badgeRow);
        card.append(topRow);

        const stanceEl = this.#documentRef.createElement(tag.P);
        stanceEl.className = css.Copy;
        stanceEl.textContent = rel.stance;
        card.append(stanceEl);

        if (rel.visibility === RelationsSubTab.Visibility.Hidden) {
          card.append(this.#buildKnowersLine(rel.knowers));
        }

        const cardActions = this.#documentRef.createElement(tag.Div);
        cardActions.className = css.CardActions;
        cardActions.append(
          this.#buildButton(copy.Edit, {
            id: `${ids.RelEditBtnPrefix}${rel.id}`,
            variant: RelationsSubTab.#Variant.Secondary,
            compact: true,
            disabled: this.#saving,
            onClick: () => {
              this.#openEditForm(RelationsSubTab.#FormMode.RelEdit, rel, ids.StanceInput);
            },
          }),
          this.#buildButton(copy.Delete, {
            id: `${ids.RelDeleteBtnPrefix}${rel.id}`,
            variant: RelationsSubTab.#Variant.Danger,
            compact: true,
            disabled: this.#saving,
            onClick: () => {
              if (typeof this.#callbacks.onRequestDeleteRelationship === RelationsSubTab.#Type.Function) {
                this.#callbacks.onRequestDeleteRelationship(rel);
              }
            },
          }),
        );
        card.append(cardActions);
        relList.append(card);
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

    const pactSection = this.#documentRef.createElement(tag.Section);
    pactSection.className = css.SectionBlock;
    const pactHeader = this.#documentRef.createElement(tag.Div);
    pactHeader.className = css.Header;
    const pactTitle = this.#documentRef.createElement(tag.H3);
    pactTitle.className = css.Title;
    pactTitle.textContent = `${copy.PactSectionPrefix}${this.#pactsTotal}${copy.TitleSuffix}`;
    pactHeader.append(
      pactTitle,
      this.#buildButton(copy.AddPact, {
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
            this.#formError = RelationsSubTab.#Empty;
            this.#draft = RelationsSubTab.#createEmptyDraft();
            this.#notifyRender(ids.FromInput);
          }
        },
      }),
    );
    pactSection.append(pactHeader);

    const pactFilterPills = this.#documentRef.createElement(tag.Div);
    pactFilterPills.className = css.PillGroup;
    for (const option of RelationsSubTab.#PactFilterOptions) {
      const pillBtn = this.#documentRef.createElement(tag.Button);
      pillBtn.type = RelationsSubTab.#InputType.Button;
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
      pactSection.append(this.#buildEditorForm());
    }

    if (this.#loading && this.#pacts.length === RelationsSubTab.#Zero) {
      pactSection.append(
        AlertBanner.build({
          documentRef: this.#documentRef,
          message: copy.LoadingText,
          className: css.AlertInfo,
        }),
      );
    } else if (this.#pacts.length === RelationsSubTab.#Zero) {
      pactSection.append(
        AlertBanner.build({
          documentRef: this.#documentRef,
          message: copy.EmptyPacts,
          className: css.AlertInfo,
        }),
      );
    } else {
      const pactList = this.#documentRef.createElement(tag.Div);
      pactList.className = css.List;
      for (const pact of this.#pacts) {
        const card = this.#documentRef.createElement(tag.Div);
        card.id = `${ids.PactCardPrefix}${pact.id}`;
        card.className = css.Card;

        const topRow = this.#documentRef.createElement(tag.Div);
        topRow.className = css.CardRow;
        const titleGroup = this.#documentRef.createElement(tag.Div);
        titleGroup.className = css.CardTitleGroup;
        const codeBadge = this.#documentRef.createElement(tag.Span);
        codeBadge.className = css.CodeBadge;
        codeBadge.textContent = `[${pact.code}]`;
        const titleEl = this.#documentRef.createElement(tag.Div);
        titleEl.className = css.CardTitle;
        titleEl.textContent = `${pact.fromLabel}${copy.PactArrow}${pact.toLabel}`;
        titleGroup.append(codeBadge, titleEl);

        const badgeRow = this.#documentRef.createElement(tag.Div);
        badgeRow.className = css.BadgeRow;
        if (pact.status !== RelationsSubTab.PactFilter.Active) {
          const statusBadge = this.#documentRef.createElement(tag.Span);
          statusBadge.className = css.StatusPill;
          statusBadge.textContent = RelationsSubTab.#PactStatusLabel[pact.status] ?? pact.status;
          badgeRow.append(statusBadge);
        }
        if (pact.visibility === RelationsSubTab.Visibility.Hidden) {
          const hiddenBadge = this.#documentRef.createElement(tag.Span);
          hiddenBadge.className = css.WarningPill;
          hiddenBadge.textContent = copy.HiddenBadge;
          badgeRow.append(hiddenBadge);
        }
        if (pact.pinned) {
          const pinnedBadge = this.#documentRef.createElement(tag.Span);
          pinnedBadge.className = css.DefaultPill;
          pinnedBadge.textContent = copy.PinnedBadge;
          badgeRow.append(pinnedBadge);
        }
        topRow.append(titleGroup, badgeRow);
        card.append(topRow);

        const summaryEl = this.#documentRef.createElement(tag.P);
        summaryEl.className = css.Copy;
        summaryEl.textContent = pact.summary;
        card.append(summaryEl);

        if (pact.visibility === RelationsSubTab.Visibility.Hidden) {
          card.append(this.#buildKnowersLine(pact.knowers));
        }

        if (
          pact.status !== RelationsSubTab.PactFilter.Active &&
          typeof pact.endReason === RelationsSubTab.#Type.String &&
          pact.endReason.length > RelationsSubTab.#Zero
        ) {
          const reasonMeta = this.#documentRef.createElement(tag.Div);
          reasonMeta.className = css.Meta;
          reasonMeta.textContent = `${copy.ReasonPrefix}${pact.endReason}`;
          card.append(reasonMeta);
        }

        const cardActions = this.#documentRef.createElement(tag.Div);
        cardActions.className = css.CardActions;
        cardActions.append(
          this.#buildButton(copy.Edit, {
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
            this.#buildButton(copy.End, {
              id: `${ids.PactEndBtnPrefix}${pact.id}`,
              variant: RelationsSubTab.#Variant.Secondary,
              compact: true,
              disabled: this.#saving,
              onClick: () => {
                this.#mode = RelationsSubTab.#FormMode.PactEnd;
                this.#targetRow = pact;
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
          this.#buildButton(copy.Delete, {
            id: `${ids.PactDeleteBtnPrefix}${pact.id}`,
            variant: RelationsSubTab.#Variant.Danger,
            compact: true,
            disabled: this.#saving,
            onClick: () => {
              if (typeof this.#callbacks.onRequestDeletePact === RelationsSubTab.#Type.Function) {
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
    this.#formError = RelationsSubTab.#Empty;
    this.#draft = {
      ...RelationsSubTab.#createEmptyDraft(),
      from: row.fromLabel ?? RelationsSubTab.#Empty,
      to: row.toLabel ?? RelationsSubTab.#Empty,
      stance: row.stance ?? RelationsSubTab.#Empty,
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
   * @returns {HTMLElement}
   */
  #buildEditorForm() {
    const css = RelationsSubTab.#Css;
    const copy = RelationsSubTab.#Copy;
    const ids = RelationsSubTab.#Ids;
    const tag = RelationsSubTab.#Tag;
    const mode = this.#mode;
    const target = this.#targetRow;
    const form = this.#documentRef.createElement(tag.Form);
    form.id = ids.Form;
    form.className = css.FormBox;

    const heading = this.#documentRef.createElement(tag.H4);
    heading.className = css.FormTitle;
    if (mode === RelationsSubTab.#FormMode.RelAdd) {
      heading.textContent = copy.AddRelHeading;
    } else if (mode === RelationsSubTab.#FormMode.RelEdit) {
      heading.textContent = `${copy.EditRelHeadingPrefix}[${target.code}] ${target.fromLabel}${copy.RelArrow}${target.toLabel}`;
    } else if (mode === RelationsSubTab.#FormMode.PactAdd) {
      heading.textContent = copy.AddPactHeading;
    } else if (mode === RelationsSubTab.#FormMode.PactEdit) {
      heading.textContent = `${copy.EditPactHeadingPrefix}[${target.code}] ${target.fromLabel}${copy.PactArrow}${target.toLabel}`;
    } else {
      heading.textContent = `${copy.EndPactHeadingPrefix}[${target.code}] ${target.fromLabel}${copy.PactArrow}${target.toLabel}`;
    }
    form.append(heading);

    if (mode !== RelationsSubTab.#FormMode.PactEnd) {
      const toggleBar = this.#documentRef.createElement(tag.Div);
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
        const knowerGroup = this.#documentRef.createElement(tag.Div);
        knowerGroup.className = css.FieldGroup;
        const knowerHeading = this.#documentRef.createElement(tag.Span);
        knowerHeading.className = css.FieldLabel;
        knowerHeading.textContent = copy.KnowersHeading;
        knowerGroup.append(knowerHeading);

        const choices = this.#buildKnowerChoices();
        if (choices.length > RelationsSubTab.#Zero) {
          const knowerGrid = this.#documentRef.createElement(tag.Div);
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

        const customInput = this.#documentRef.createElement(tag.Input);
        customInput.id = ids.CustomKnowers;
        customInput.type = RelationsSubTab.#InputType.Text;
        customInput.className = css.FieldControl;
        customInput.placeholder = copy.CustomKnowersPlaceholder;
        customInput.value = this.#draft.customKnowers;
        customInput.disabled = this.#saving;
        customInput.addEventListener(RelationsSubTab.#Event.Input, () => {
          this.#draft.customKnowers = customInput.value;
        });
        knowerGroup.append(this.#buildField(copy.CustomKnowersLabel, customInput, false));
        form.append(knowerGroup);
      }
    }

    if (mode === RelationsSubTab.#FormMode.RelAdd || mode === RelationsSubTab.#FormMode.PactAdd) {
      const fromInput = this.#documentRef.createElement(tag.Input);
      fromInput.id = ids.FromInput;
      fromInput.type = RelationsSubTab.#InputType.Text;
      fromInput.className = css.FieldControl;
      fromInput.placeholder = copy.FromPlaceholder;
      fromInput.value = this.#draft.from;
      fromInput.required = true;
      fromInput.disabled = this.#saving;
      fromInput.addEventListener(RelationsSubTab.#Event.Input, () => {
        this.#draft.from = fromInput.value;
      });

      const toInput = this.#documentRef.createElement(tag.Input);
      toInput.id = ids.ToInput;
      toInput.type = RelationsSubTab.#InputType.Text;
      toInput.className = css.FieldControl;
      toInput.placeholder = copy.ToPlaceholder;
      toInput.value = this.#draft.to;
      toInput.required = true;
      toInput.disabled = this.#saving;
      toInput.addEventListener(RelationsSubTab.#Event.Input, () => {
        this.#draft.to = toInput.value;
      });

      const endpointsGrid = this.#documentRef.createElement(tag.Div);
      endpointsGrid.className = css.GridTwo;
      endpointsGrid.append(
        this.#buildField(copy.FromLabel, fromInput, true),
        this.#buildField(copy.ToLabel, toInput, true),
      );
      form.append(endpointsGrid);
    }

    if (mode === RelationsSubTab.#FormMode.RelAdd || mode === RelationsSubTab.#FormMode.RelEdit) {
      const stanceInput = this.#documentRef.createElement(tag.Textarea);
      stanceInput.id = ids.StanceInput;
      stanceInput.className = css.FieldControl;
      stanceInput.rows = RelationsSubTab.#TextareaRows;
      stanceInput.placeholder = copy.StancePlaceholder;
      stanceInput.value = this.#draft.stance;
      stanceInput.required = true;
      stanceInput.disabled = this.#saving;
      stanceInput.addEventListener(RelationsSubTab.#Event.Input, () => {
        this.#draft.stance = stanceInput.value;
      });
      form.append(this.#buildField(copy.StanceLabel, stanceInput, true));
    } else if (mode === RelationsSubTab.#FormMode.PactAdd || mode === RelationsSubTab.#FormMode.PactEdit) {
      const summaryInput = this.#documentRef.createElement(tag.Textarea);
      summaryInput.id = ids.SummaryInput;
      summaryInput.className = css.FieldControl;
      summaryInput.rows = RelationsSubTab.#TextareaRows;
      summaryInput.placeholder = copy.SummaryPlaceholder;
      summaryInput.value = this.#draft.summary;
      summaryInput.required = true;
      summaryInput.disabled = this.#saving;
      summaryInput.addEventListener(RelationsSubTab.#Event.Input, () => {
        this.#draft.summary = summaryInput.value;
      });
      form.append(this.#buildField(copy.SummaryLabel, summaryInput, true));

      if (mode === RelationsSubTab.#FormMode.PactEdit) {
        const statusSelect = this.#buildSelect(
          ids.PactStatusSelect,
          RelationsSubTab.PactStatusOptions,
          this.#draft.status,
          (nextVal) => {
            this.#draft.status = nextVal;
          },
        );
        const endReasonInput = this.#documentRef.createElement(tag.Input);
        endReasonInput.id = ids.PactEndReasonInput;
        endReasonInput.type = RelationsSubTab.#InputType.Text;
        endReasonInput.className = css.FieldControl;
        endReasonInput.placeholder = copy.EndReasonPlaceholder;
        endReasonInput.value = this.#draft.endReason;
        endReasonInput.disabled = this.#saving;
        endReasonInput.addEventListener(RelationsSubTab.#Event.Input, () => {
          this.#draft.endReason = endReasonInput.value;
        });
        const statusGrid = this.#documentRef.createElement(tag.Div);
        statusGrid.className = css.GridTwo;
        statusGrid.append(
          this.#buildField(copy.StatusLabel, statusSelect, false),
          this.#buildField(copy.EndReasonLabel, endReasonInput, false),
        );
        form.append(statusGrid);
      }
    } else if (mode === RelationsSubTab.#FormMode.PactEnd) {
      const outcomeSelect = this.#buildSelect(
        ids.PactStatusSelect,
        RelationsSubTab.EndPactStatusOptions,
        this.#draft.status,
        (nextVal) => {
          this.#draft.status = nextVal;
        },
      );
      const endReasonInput = this.#documentRef.createElement(tag.Input);
      endReasonInput.id = ids.PactEndReasonInput;
      endReasonInput.type = RelationsSubTab.#InputType.Text;
      endReasonInput.className = css.FieldControl;
      endReasonInput.placeholder = copy.EndReasonPlaceholder;
      endReasonInput.value = this.#draft.endReason;
      endReasonInput.disabled = this.#saving;
      endReasonInput.addEventListener(RelationsSubTab.#Event.Input, () => {
        this.#draft.endReason = endReasonInput.value;
      });
      form.append(
        this.#buildField(copy.OutcomeLabel, outcomeSelect, true),
        this.#buildField(copy.EndReasonLabel, endReasonInput, false),
      );
    }

    if (this.#formError.length > RelationsSubTab.#Zero) {
      form.append(
        AlertBanner.build({
          documentRef: this.#documentRef,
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

    const actions = this.#documentRef.createElement(tag.Div);
    actions.className = css.ActionsEnd;
    actions.append(
      this.#buildButton(copy.Cancel, {
        id: ids.CancelBtn,
        variant: RelationsSubTab.#Variant.Secondary,
        compact: true,
        disabled: this.#saving,
        onClick: () => {
          this.#closeForm();
        },
      }),
      this.#buildButton(copy.Save, {
        id: ids.SaveBtn,
        variant: RelationsSubTab.#Variant.Primary,
        compact: true,
        type: RelationsSubTab.#InputType.Submit,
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
      const campaignAtSubmit = this.#campaignId;

      /**
       * @returns {Array<string>}
       */
      const collectKnowers = () => {
        const customList = this.#draft.customKnowers
          .split(RelationsSubTab.#Comma)
          .map((entry) => entry.trim())
          .filter((entry) => entry.length > RelationsSubTab.#Zero);
        return [...new Set([...this.#draft.selectedKnowers, ...customList])];
      };

      let submitPromise;
      if (mode === RelationsSubTab.#FormMode.RelAdd || mode === RelationsSubTab.#FormMode.RelEdit) {
        const trimmedStance = this.#draft.stance.trim();
        if (trimmedStance.length === RelationsSubTab.#Zero) {
          this.#formError = copy.StanceRequiredError;
          this.#notifyRender();
          return;
        }
        if (typeof this.#callbacks.onUpsertRelationship !== RelationsSubTab.#Type.Function) {
          return;
        }
        const payload = {
          stance: trimmedStance,
          visibility: this.#draft.hidden ? RelationsSubTab.Visibility.Hidden : RelationsSubTab.Visibility.Public,
          pinned: this.#draft.pinned,
          knowers: this.#draft.hidden ? collectKnowers() : [],
        };
        if (mode === RelationsSubTab.#FormMode.RelEdit) {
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
        submitPromise = () => this.#callbacks.onUpsertRelationship(payload);
      } else if (mode === RelationsSubTab.#FormMode.PactAdd) {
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
        if (typeof this.#callbacks.onCreatePact !== RelationsSubTab.#Type.Function) {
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
          payload.knowers = collectKnowers();
        }
        submitPromise = () => this.#callbacks.onCreatePact(payload);
      } else if (mode === RelationsSubTab.#FormMode.PactEdit) {
        const trimmedSummary = this.#draft.summary.trim();
        if (trimmedSummary.length === RelationsSubTab.#Zero) {
          this.#formError = copy.SummaryRequiredError;
          this.#notifyRender();
          return;
        }
        if (typeof this.#callbacks.onUpdatePact !== RelationsSubTab.#Type.Function) {
          return;
        }
        submitPromise = () => this.#callbacks.onUpdatePact(target.id, {
          summary: trimmedSummary,
          status: this.#draft.status,
          endReason: this.#draft.endReason.trim(),
          visibility: this.#draft.hidden ? RelationsSubTab.Visibility.Hidden : RelationsSubTab.Visibility.Public,
          pinned: this.#draft.pinned,
          knowers: this.#draft.hidden ? collectKnowers() : [],
        });
      } else {
        if (typeof this.#callbacks.onUpdatePact !== RelationsSubTab.#Type.Function) {
          return;
        }
        submitPromise = () => this.#callbacks.onUpdatePact(target.id, {
          status: this.#draft.status,
          endReason: this.#draft.endReason.trim(),
        });
      }

      this.#saving = true;
      this.#formError = RelationsSubTab.#Empty;
      this.#notifyRender();
      try {
        await submitPromise();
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
    });

    return form;
  }

  /**
   * @param {ReadonlyArray<object> | undefined} knowers
   * @returns {HTMLElement}
   */
  #buildKnowersLine(knowers) {
    const copy = RelationsSubTab.#Copy;
    const line = this.#documentRef.createElement(RelationsSubTab.#Tag.Div);
    line.className = RelationsSubTab.#Css.Meta;
    const labels = Array.isArray(knowers)
      ? knowers
          .map((entry) => entry?.knowerLabel)
          .filter((label) => typeof label === RelationsSubTab.#Type.String && label.length > RelationsSubTab.#Zero)
      : [];
    line.textContent = labels.length > RelationsSubTab.#Zero
      ? `${copy.KnownByPrefix}${labels.join(copy.CommaSpace)}`
      : `${copy.KnownByPrefix}${copy.KnownByParticipantsOnly}`;
    return line;
  }

  /**
   * @param {{shownLength: number, total: number, page: number, zeroLabel: string, prevId: string, nextId: string, onPageChange: (nextPage: number) => Promise<void>}} options
   * @returns {HTMLElement}
   */
  #buildSectionPager({ shownLength, total, page, zeroLabel, prevId, nextId, onPageChange }) {
    const css = RelationsSubTab.#Css;
    const copy = RelationsSubTab.#Copy;
    const tag = RelationsSubTab.#Tag;
    const pager = this.#documentRef.createElement(tag.Div);
    pager.className = css.Pager;
    const info = this.#documentRef.createElement(tag.Span);
    info.className = css.PagerInfo;
    if (total === RelationsSubTab.#Zero || shownLength === RelationsSubTab.#Zero) {
      info.textContent = zeroLabel;
    } else {
      const startIndex = (page - RelationsSubTab.#One) * this.#pageSize + RelationsSubTab.#One;
      const endIndex = Math.min(startIndex + shownLength - RelationsSubTab.#One, total);
      info.textContent = `${copy.ShowingPrefix}${startIndex}${copy.ShowingDash}${endIndex}${copy.ShowingOf}${total}`;
    }
    const totalPages = Math.max(RelationsSubTab.#One, Math.ceil(total / this.#pageSize));
    const buttons = this.#documentRef.createElement(tag.Div);
    buttons.className = css.PagerButtons;
    buttons.append(
      this.#buildButton(copy.Prev, {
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
      this.#buildButton(copy.Next, {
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
   * @param {string} labelText
   * @param {HTMLElement} control
   * @param {boolean} required
   * @returns {HTMLElement}
   */
  #buildField(labelText, control, required) {
    const css = RelationsSubTab.#Css;
    const tag = RelationsSubTab.#Tag;
    const wrapper = this.#documentRef.createElement(tag.Label);
    wrapper.className = css.FieldGroup;
    const labelSpan = this.#documentRef.createElement(tag.Span);
    labelSpan.className = css.FieldLabel;
    labelSpan.textContent = labelText;
    if (required) {
      const marker = this.#documentRef.createElement(tag.Span);
      marker.className = css.RequiredMarker;
      marker.textContent = RelationsSubTab.#Copy.RequiredStar;
      labelSpan.append(marker);
    }
    wrapper.append(labelSpan, control);
    return wrapper;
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
    input.type = RelationsSubTab.#InputType.Checkbox;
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
   * @param {string} label
   * @param {{id?: string, variant?: string, compact?: boolean, type?: string, disabled?: boolean, busy?: boolean, busyLabel?: string, onClick?: (() => void | Promise<void>) | null}} [options]
   * @returns {HTMLButtonElement}
   */
  #buildButton(
    label,
    {
      id = RelationsSubTab.#Empty,
      variant = RelationsSubTab.#Variant.Secondary,
      compact = false,
      type = RelationsSubTab.#InputType.Button,
      disabled = false,
      busy = false,
      busyLabel = label,
      onClick = null,
    } = {},
  ) {
    const css = RelationsSubTab.#Css;
    const button = this.#documentRef.createElement(RelationsSubTab.#Tag.Button);
    button.type = type;
    if (id.length > RelationsSubTab.#Zero) {
      button.id = id;
    }
    const classes = [css.Button];
    if (variant === RelationsSubTab.#Variant.Primary) {
      classes.push(css.Primary);
    } else if (variant === RelationsSubTab.#Variant.Ghost) {
      classes.push(css.Ghost);
    } else if (variant === RelationsSubTab.#Variant.Danger) {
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
    button.className = classes.join(RelationsSubTab.#Copy.Space);
    button.textContent = busy ? busyLabel : label;
    button.disabled = Boolean(disabled || busy);
    if (typeof onClick === RelationsSubTab.#Type.Function) {
      button.addEventListener(RelationsSubTab.#Event.Click, onClick);
    }
    return button;
  }
}
