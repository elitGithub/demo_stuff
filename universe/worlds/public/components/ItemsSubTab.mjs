import { AlertBanner } from './AlertBanner.mjs';
import { ErrorText } from './ErrorText.mjs';

export class ItemsSubTab {
  static StatusFilter = Object.freeze({
    Active: 'active',
    History: 'history',
    All: 'all',
  });

  static ItemStatusOptions = Object.freeze([
    Object.freeze({ value: 'active', label: 'Active' }),
    Object.freeze({ value: 'consumed', label: 'Consumed' }),
    Object.freeze({ value: 'destroyed', label: 'Destroyed' }),
    Object.freeze({ value: 'lost', label: 'Lost' }),
  ]);

  static EndStatusOptions = Object.freeze([
    Object.freeze({ value: 'consumed', label: 'Consumed' }),
    Object.freeze({ value: 'destroyed', label: 'Destroyed' }),
    Object.freeze({ value: 'lost', label: 'Lost' }),
  ]);

  static Visibility = Object.freeze({
    Public: 'public',
    Hidden: 'hidden',
  });

  static #FormMode = Object.freeze({
    Add: 'add',
    Edit: 'edit',
    Move: 'move',
    Split: 'split',
    End: 'end',
  });

  static #StatusPillOptions = Object.freeze([
    Object.freeze({ id: 'active', label: 'Active' }),
    Object.freeze({ id: 'history', label: 'History' }),
    Object.freeze({ id: 'all', label: 'All' }),
  ]);

  static #HolderKindLabel = Object.freeze({
    character: 'Character',
    npc: 'NPC',
    place: 'Place',
    storage: 'Storage',
  });

  static #StatusLabel = Object.freeze({
    active: 'Active',
    consumed: 'Consumed',
    destroyed: 'Destroyed',
    lost: 'Lost',
  });

  static #Css = Object.freeze({
    Root: 'world-state-subtab',
    Header: 'section-header',
    Title: 'section-title',
    PillGroup: 'pill-group',
    PillBtn: 'pill-btn',
    PillBtnActive: 'pill-btn is-active',
    FilterForm: 'world-state-filter-bar',
    FilterRow: 'world-state-filter-row',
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
    SplitBranchCard: 'world-state-branch-card',
    SplitBranchHeader: 'item-card-row',
    List: 'card-list',
    Card: 'item-card',
    CardRow: 'item-card-row',
    CardTitleGroup: 'world-state-title-group',
    CardTitle: 'item-title',
    CodeBadge: 'tag-pill world-state-code-pill',
    BadgeRow: 'world-state-badge-row',
    HolderPill: 'tag-pill',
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
    AddToggle: 'items-add-toggle',
    StatusPillPrefix: 'items-status-pill-',
    HolderFilter: 'items-holder-filter',
    SearchInput: 'items-search-input',
    SearchBtn: 'items-search-btn',
    ClearBtn: 'items-clear-btn',
    Form: 'items-editor-form',
    HiddenCheck: 'items-form-hidden',
    PinnedCheck: 'items-form-pinned',
    KnowerCheckPrefix: 'items-form-knower-',
    CustomKnowers: 'items-form-custom-knowers',
    NameInput: 'items-form-name',
    HolderInput: 'items-form-holder',
    QuantityInput: 'items-form-quantity',
    DescriptionInput: 'items-form-description',
    StatusSelect: 'items-form-status',
    EndReasonInput: 'items-form-end-reason',
    MoveHolderInput: 'items-move-holder',
    MoveNotesInput: 'items-move-notes',
    SplitRemainingInput: 'items-split-remaining',
    SplitBranchHolderPrefix: 'items-split-branch-holder-',
    SplitBranchQtyPrefix: 'items-split-branch-qty-',
    SplitBranchNotesPrefix: 'items-split-branch-notes-',
    SplitAddBranchBtn: 'items-split-add-branch',
    EndStatusSelect: 'items-end-status',
    EndReasonOnlyInput: 'items-end-reason',
    CancelBtn: 'items-form-cancel',
    SaveBtn: 'items-form-save',
    CardPrefix: 'item-card-',
    EditBtnPrefix: 'item-edit-btn-',
    MoveBtnPrefix: 'item-move-btn-',
    SplitBtnPrefix: 'item-split-btn-',
    EndBtnPrefix: 'item-end-btn-',
    DeleteBtnPrefix: 'item-delete-btn-',
    PrevBtn: 'items-prev-page',
    NextBtn: 'items-next-page',
  });

  static #Copy = Object.freeze({
    TitlePrefix: 'Items (',
    TitleSuffix: ')',
    AddItem: 'Add Item',
    HolderFilterPlaceholder: 'Filter by holder (name, place:..., storage:...)',
    SearchPlaceholder: 'Search items...',
    Search: 'Search',
    Searching: 'Loading...',
    Clear: 'Clear',
    EmptyList: 'No items match the current filters.',
    LoadingList: 'Loading items...',
    AddHeading: 'Add Item',
    EditHeadingPrefix: 'Edit ',
    MoveHeadingPrefix: 'Move ',
    SplitHeadingPrefix: 'Split ',
    EndHeadingPrefix: 'Consume / Remove ',
    HiddenToggle: 'Hidden (restricted visibility)',
    PinnedToggle: 'Pinned (protect from Scribe overwrites)',
    KnowersHeading: 'Known by',
    CustomKnowersLabel: 'Additional knowers (comma-separated)',
    CustomKnowersPlaceholder: 'e.g. Warden Garrow, Old Morwen',
    NameLabel: 'Item name',
    NamePlaceholder: 'e.g. Silver coins',
    HolderLabel: 'Holder',
    HolderPlaceholder: 'Name, place:Place Name, or storage:Owner:Container',
    NewHolderLabel: 'New holder',
    QuantityLabel: 'Quantity / amount',
    QuantityPlaceholder: 'e.g. 50 coins',
    DescriptionLabel: 'Description / notes',
    DescriptionPlaceholder: 'Condition, markings, or details',
    NotesLabel: 'Notes (optional)',
    StatusLabel: 'Status',
    EndReasonLabel: 'Reason',
    EndReasonPlaceholder: 'How it was spent, broken, or lost',
    RemainingLabel: 'Remaining on original (0 retires original)',
    RemainingPlaceholder: '0',
    BranchHeadingPrefix: 'Branch ',
    RemoveBranch: 'Remove',
    AddBranch: 'Add branch',
    Cancel: 'Cancel',
    Save: 'Save',
    Saving: 'Saving...',
    SaveSplit: 'Save Split',
    Splitting: 'Splitting...',
    Edit: 'Edit',
    Move: 'Move',
    Split: 'Split',
    ConsumeRemove: 'Consume / Remove',
    Delete: 'Delete',
    HolderMetaPrefix: 'Holder: ',
    QuantityMetaPrefix: 'Quantity: ',
    ReasonMetaPrefix: 'Reason: ',
    KnownByPrefix: 'Known by: ',
    KnownByHolderOnly: 'holder only',
    HiddenBadge: 'Hidden',
    PinnedBadge: 'Pinned',
    Prev: 'Prev',
    Next: 'Next',
    ShowingPrefix: 'Showing ',
    ShowingDash: '-',
    ShowingOf: ' of ',
    ZeroItems: '0 items',
    RequiredStar: ' *',
    NameRequiredError: 'Item name is required.',
    HolderRequiredError: 'Holder is required.',
    SplitBranchHolderError: 'Every split branch requires a holder.',
    DefaultRemainingZero: '0',
    CommaSpace: ', ',
    OpenParen: ' (',
    CloseParen: ')',
    Space: ' ',
  });

  static #Tag = Object.freeze({
    Div: 'div',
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
    InvalidOptions: 'ItemsSubTab options must be a plain object.',
    CharKeyPrefix: 'char-',
    NpcKeyPrefix: 'npc-',
    HolderKindPlace: 'place',
    HolderKindStorage: 'storage',
    PlacePrefix: 'place:',
    StoragePrefix: 'storage:',
    Colon: ':',
    StorageRefContainerStartIndex: 2,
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
  #items = [];
  #total = 0;
  #page = ItemsSubTab.#DefaultPage;
  #pageSize = ItemsSubTab.#DefaultPageSize;
  #statusFilter = ItemsSubTab.StatusFilter.Active;
  #holderFilter = ItemsSubTab.#Empty;
  #holderFilterDraft = ItemsSubTab.#Empty;
  #query = ItemsSubTab.#Empty;
  #queryDraft = ItemsSubTab.#Empty;
  #loading = false;
  #error = ItemsSubTab.#Empty;
  #mode = null;
  #targetItem = null;
  #saving = false;
  #formError = ItemsSubTab.#Empty;
  #draft = ItemsSubTab.#createEmptyDraft();

  /**
   * @param {{documentRef?: Document | null, callbacks?: Record<string, Function>, requestRender?: ((focusId?: string) => void) | null}} [options]
   * @throws {TypeError}
   */
  constructor(options = {}) {
    if (options === null || typeof options !== ItemsSubTab.#Type.Object || Array.isArray(options)) {
      throw new TypeError(ItemsSubTab.#Messages.InvalidOptions);
    }
    const {
      documentRef = null,
      callbacks = {},
      requestRender = null,
    } = options;
    this.#documentRef = documentRef ?? (typeof document !== ItemsSubTab.#Type.Undefined ? document : null);
    this.#callbacks = callbacks !== null && typeof callbacks === ItemsSubTab.#Type.Object ? callbacks : {};
    this.#requestRender = typeof requestRender === ItemsSubTab.#Type.Function ? requestRender : null;
  }

  /**
   * @param {object} item
   * @returns {string}
   */
  static #formatHolderInput(item) {
    const messages = ItemsSubTab.#Messages;
    const copy = ItemsSubTab.#Copy;
    const rawLabel = typeof item?.holderLabel === ItemsSubTab.#Type.String
      ? item.holderLabel.trim()
      : ItemsSubTab.#Empty;
    if (item?.holderKind === messages.HolderKindPlace) {
      if (rawLabel.toLowerCase().startsWith(messages.PlacePrefix)) {
        return rawLabel;
      }
      return `${messages.PlacePrefix}${rawLabel}`;
    }
    if (item?.holderKind === messages.HolderKindStorage) {
      if (rawLabel.toLowerCase().startsWith(messages.StoragePrefix)) {
        return rawLabel;
      }
      const openIdx = rawLabel.indexOf(copy.OpenParen);
      if (openIdx > ItemsSubTab.#Zero && rawLabel.endsWith(copy.CloseParen)) {
        const ownerPart = rawLabel.slice(ItemsSubTab.#Zero, openIdx).trim();
        const containerPart = rawLabel
          .slice(openIdx + copy.OpenParen.length, rawLabel.length - copy.CloseParen.length)
          .trim();
        if (ownerPart.length > ItemsSubTab.#Zero && containerPart.length > ItemsSubTab.#Zero) {
          return `${messages.StoragePrefix}${ownerPart}${messages.Colon}${containerPart}`;
        }
      }
      if (typeof item?.holderRef === ItemsSubTab.#Type.String) {
        const refParts = item.holderRef.split(messages.Colon);
        const containerSlug = refParts.slice(messages.StorageRefContainerStartIndex).join(messages.Colon).trim();
        const ownerFallback = rawLabel.length > ItemsSubTab.#Zero
          ? rawLabel
          : (refParts[ItemsSubTab.#One] ?? ItemsSubTab.#Empty).trim();
        if (ownerFallback.length > ItemsSubTab.#Zero && containerSlug.length > ItemsSubTab.#Zero) {
          return `${messages.StoragePrefix}${ownerFallback}${messages.Colon}${containerSlug}`;
        }
      }
    }
    return rawLabel;
  }

  /**
   * @returns {object}
   */
  static #createEmptyDraft() {
    return {
      name: ItemsSubTab.#Empty,
      holder: ItemsSubTab.#Empty,
      quantityText: ItemsSubTab.#Empty,
      description: ItemsSubTab.#Empty,
      status: ItemsSubTab.StatusFilter.Active,
      endReason: ItemsSubTab.#Empty,
      hidden: false,
      pinned: false,
      selectedKnowers: [],
      customKnowers: ItemsSubTab.#Empty,
      remainingQuantityText: ItemsSubTab.#Copy.DefaultRemainingZero,
      branches: [
        { holder: ItemsSubTab.#Empty, quantityText: ItemsSubTab.#Empty, notes: ItemsSubTab.#Empty },
        { holder: ItemsSubTab.#Empty, quantityText: ItemsSubTab.#Empty, notes: ItemsSubTab.#Empty },
      ],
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
    this.#items = [];
    this.#total = ItemsSubTab.#Zero;
    this.#page = ItemsSubTab.#DefaultPage;
    this.#statusFilter = ItemsSubTab.StatusFilter.Active;
    this.#holderFilter = ItemsSubTab.#Empty;
    this.#holderFilterDraft = ItemsSubTab.#Empty;
    this.#query = ItemsSubTab.#Empty;
    this.#queryDraft = ItemsSubTab.#Empty;
    this.#loading = false;
    this.#error = ItemsSubTab.#Empty;
    this.#mode = null;
    this.#targetItem = null;
    this.#saving = false;
    this.#formError = ItemsSubTab.#Empty;
    this.#draft = ItemsSubTab.#createEmptyDraft();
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
   * @param {{items?: ReadonlyArray<object>, total?: number, page?: number, pageSize?: number}} pageData
   * @returns {void}
   */
  setPage(pageData) {
    if (pageData === null || typeof pageData !== ItemsSubTab.#Type.Object) {
      return;
    }
    this.#items = Array.isArray(pageData.items) ? [...pageData.items] : [];
    this.#total = Number.isInteger(pageData.total) ? pageData.total : this.#items.length;
    this.#page = Number.isInteger(pageData.page) && pageData.page > ItemsSubTab.#Zero
      ? pageData.page
      : ItemsSubTab.#DefaultPage;
    this.#pageSize = Number.isInteger(pageData.pageSize) && pageData.pageSize > ItemsSubTab.#Zero
      ? pageData.pageSize
      : ItemsSubTab.#DefaultPageSize;
    this.#loading = false;
    this.#error = ItemsSubTab.#Empty;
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
    this.#error = typeof message === ItemsSubTab.#Type.String ? message : ItemsSubTab.#Empty;
    this.#notifyRender();
  }

  /**
   * @returns {Readonly<{status: string, holder: string, query: string, page: number, pageSize: number}>}
   */
  getQueryParams() {
    return Object.freeze({
      status: this.#statusFilter,
      holder: this.#holderFilter,
      query: this.#query,
      page: this.#page,
      pageSize: this.#pageSize,
    });
  }

  /**
   * @returns {number}
   */
  getTotal() {
    return this.#total;
  }

  /**
   * @returns {HTMLElement}
   */
  build() {
    const css = ItemsSubTab.#Css;
    const copy = ItemsSubTab.#Copy;
    const ids = ItemsSubTab.#Ids;
    const tag = ItemsSubTab.#Tag;
    const root = this.#documentRef.createElement(tag.Div);
    root.className = css.Root;

    const header = this.#documentRef.createElement(tag.Div);
    header.className = css.Header;
    const title = this.#documentRef.createElement(tag.H3);
    title.className = css.Title;
    title.textContent = `${copy.TitlePrefix}${this.#total}${copy.TitleSuffix}`;
    const addBtn = this.#buildButton(copy.AddItem, {
      id: ids.AddToggle,
      variant: ItemsSubTab.#Variant.Primary,
      compact: true,
      disabled: this.#saving,
      onClick: () => {
        if (this.#mode === ItemsSubTab.#FormMode.Add) {
          this.#closeForm();
        } else {
          this.#mode = ItemsSubTab.#FormMode.Add;
          this.#targetItem = null;
          this.#formError = ItemsSubTab.#Empty;
          this.#draft = ItemsSubTab.#createEmptyDraft();
          this.#notifyRender(ids.NameInput);
        }
      },
    });
    header.append(title, addBtn);
    root.append(header);

    const statusPills = this.#documentRef.createElement(tag.Div);
    statusPills.className = css.PillGroup;
    for (const option of ItemsSubTab.#StatusPillOptions) {
      const pillBtn = this.#documentRef.createElement(tag.Button);
      pillBtn.type = ItemsSubTab.#InputType.Button;
      pillBtn.id = `${ids.StatusPillPrefix}${option.id}`;
      pillBtn.className = this.#statusFilter === option.id ? css.PillBtnActive : css.PillBtn;
      pillBtn.disabled = this.#loading || this.#saving;
      pillBtn.textContent = option.label;
      pillBtn.addEventListener(ItemsSubTab.#Event.Click, async () => {
        if (this.#loading || this.#saving) {
          return;
        }
        this.#statusFilter = option.id;
        this.#page = ItemsSubTab.#DefaultPage;
        await this.#triggerLoad();
      });
      statusPills.append(pillBtn);
    }
    root.append(statusPills);

    const filterForm = this.#documentRef.createElement(tag.Form);
    filterForm.className = css.FilterForm;
    const filterRow = this.#documentRef.createElement(tag.Div);
    filterRow.className = css.FilterRow;

    const holderFilterInput = this.#documentRef.createElement(tag.Input);
    holderFilterInput.id = ids.HolderFilter;
    holderFilterInput.type = ItemsSubTab.#InputType.Text;
    holderFilterInput.className = css.FieldControl;
    holderFilterInput.placeholder = copy.HolderFilterPlaceholder;
    holderFilterInput.value = this.#holderFilterDraft;
    holderFilterInput.disabled = this.#loading;
    holderFilterInput.addEventListener(ItemsSubTab.#Event.Input, () => {
      this.#holderFilterDraft = holderFilterInput.value;
    });

    const searchInput = this.#documentRef.createElement(tag.Input);
    searchInput.id = ids.SearchInput;
    searchInput.type = ItemsSubTab.#InputType.Search;
    searchInput.className = css.FieldControl;
    searchInput.placeholder = copy.SearchPlaceholder;
    searchInput.value = this.#queryDraft;
    searchInput.disabled = this.#loading;
    searchInput.addEventListener(ItemsSubTab.#Event.Input, () => {
      this.#queryDraft = searchInput.value;
    });

    const searchBtn = this.#buildButton(copy.Search, {
      id: ids.SearchBtn,
      variant: ItemsSubTab.#Variant.Secondary,
      compact: true,
      type: ItemsSubTab.#InputType.Submit,
      busy: this.#loading,
      busyLabel: copy.Searching,
    });
    filterRow.append(holderFilterInput, searchInput, searchBtn);

    if (this.#query.length > ItemsSubTab.#Zero || this.#holderFilter.length > ItemsSubTab.#Zero) {
      filterRow.append(
        this.#buildButton(copy.Clear, {
          id: ids.ClearBtn,
          variant: ItemsSubTab.#Variant.Ghost,
          compact: true,
          disabled: this.#loading,
          onClick: async () => {
            this.#query = ItemsSubTab.#Empty;
            this.#queryDraft = ItemsSubTab.#Empty;
            this.#holderFilter = ItemsSubTab.#Empty;
            this.#holderFilterDraft = ItemsSubTab.#Empty;
            this.#page = ItemsSubTab.#DefaultPage;
            await this.#triggerLoad();
          },
        }),
      );
    }
    filterForm.append(filterRow);
    filterForm.addEventListener(ItemsSubTab.#Event.Submit, async (event) => {
      event.preventDefault();
      if (this.#loading) {
        return;
      }
      this.#query = this.#queryDraft.trim();
      this.#holderFilter = this.#holderFilterDraft.trim();
      this.#page = ItemsSubTab.#DefaultPage;
      await this.#triggerLoad();
    });
    root.append(filterForm);

    if (this.#error.length > ItemsSubTab.#Zero) {
      root.append(
        AlertBanner.build({
          documentRef: this.#documentRef,
          message: this.#error,
          className: css.AlertDanger,
          isAlertRole: true,
          onDismiss: () => {
            this.#error = ItemsSubTab.#Empty;
            this.#notifyRender();
          },
        }),
      );
    }

    if (this.#mode !== null) {
      const mode = this.#mode;
      const target = this.#targetItem;
      const form = this.#documentRef.createElement(tag.Form);
      form.id = ids.Form;
      form.className = css.FormBox;

      const heading = this.#documentRef.createElement(tag.H4);
      heading.className = css.FormTitle;
      if (mode === ItemsSubTab.#FormMode.Add) {
        heading.textContent = copy.AddHeading;
      } else if (mode === ItemsSubTab.#FormMode.Edit) {
        heading.textContent = `${copy.EditHeadingPrefix}[${target.code}] ${target.name}`;
      } else if (mode === ItemsSubTab.#FormMode.Move) {
        heading.textContent = `${copy.MoveHeadingPrefix}[${target.code}] ${target.name}`;
      } else if (mode === ItemsSubTab.#FormMode.Split) {
        heading.textContent = `${copy.SplitHeadingPrefix}[${target.code}] ${target.name}`;
      } else {
        heading.textContent = `${copy.EndHeadingPrefix}[${target.code}] ${target.name}`;
      }
      form.append(heading);

      if (mode === ItemsSubTab.#FormMode.Add || mode === ItemsSubTab.#FormMode.Edit) {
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
          if (choices.length > ItemsSubTab.#Zero) {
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
          customInput.type = ItemsSubTab.#InputType.Text;
          customInput.className = css.FieldControl;
          customInput.placeholder = copy.CustomKnowersPlaceholder;
          customInput.value = this.#draft.customKnowers;
          customInput.disabled = this.#saving;
          customInput.addEventListener(ItemsSubTab.#Event.Input, () => {
            this.#draft.customKnowers = customInput.value;
          });
          knowerGroup.append(this.#buildField(copy.CustomKnowersLabel, customInput, false));
          form.append(knowerGroup);
        }

        const nameInput = this.#documentRef.createElement(tag.Input);
        nameInput.id = ids.NameInput;
        nameInput.type = ItemsSubTab.#InputType.Text;
        nameInput.className = css.FieldControl;
        nameInput.placeholder = copy.NamePlaceholder;
        nameInput.value = this.#draft.name;
        nameInput.required = true;
        nameInput.disabled = this.#saving;
        nameInput.addEventListener(ItemsSubTab.#Event.Input, () => {
          this.#draft.name = nameInput.value;
        });

        const holderInput = this.#documentRef.createElement(tag.Input);
        holderInput.id = ids.HolderInput;
        holderInput.type = ItemsSubTab.#InputType.Text;
        holderInput.className = css.FieldControl;
        holderInput.placeholder = copy.HolderPlaceholder;
        holderInput.value = this.#draft.holder;
        holderInput.required = true;
        holderInput.disabled = this.#saving;
        holderInput.addEventListener(ItemsSubTab.#Event.Input, () => {
          this.#draft.holder = holderInput.value;
        });

        const qtyInput = this.#documentRef.createElement(tag.Input);
        qtyInput.id = ids.QuantityInput;
        qtyInput.type = ItemsSubTab.#InputType.Text;
        qtyInput.className = css.FieldControl;
        qtyInput.placeholder = copy.QuantityPlaceholder;
        qtyInput.value = this.#draft.quantityText;
        qtyInput.disabled = this.#saving;
        qtyInput.addEventListener(ItemsSubTab.#Event.Input, () => {
          this.#draft.quantityText = qtyInput.value;
        });

        const descInput = this.#documentRef.createElement(tag.Textarea);
        descInput.id = ids.DescriptionInput;
        descInput.className = css.FieldControl;
        descInput.rows = ItemsSubTab.#TextareaRows;
        descInput.placeholder = copy.DescriptionPlaceholder;
        descInput.value = this.#draft.description;
        descInput.disabled = this.#saving;
        descInput.addEventListener(ItemsSubTab.#Event.Input, () => {
          this.#draft.description = descInput.value;
        });

        const topGrid = this.#documentRef.createElement(tag.Div);
        topGrid.className = css.GridTwo;
        topGrid.append(
          this.#buildField(copy.NameLabel, nameInput, true),
          this.#buildField(copy.HolderLabel, holderInput, true),
        );
        form.append(
          topGrid,
          this.#buildField(copy.QuantityLabel, qtyInput, false),
          this.#buildField(copy.DescriptionLabel, descInput, false),
        );

        if (mode === ItemsSubTab.#FormMode.Edit) {
          const statusSelect = this.#buildSelect(
            ids.StatusSelect,
            ItemsSubTab.ItemStatusOptions,
            this.#draft.status,
            (nextVal) => {
              this.#draft.status = nextVal;
            },
          );
          const endReasonInput = this.#documentRef.createElement(tag.Input);
          endReasonInput.id = ids.EndReasonInput;
          endReasonInput.type = ItemsSubTab.#InputType.Text;
          endReasonInput.className = css.FieldControl;
          endReasonInput.placeholder = copy.EndReasonPlaceholder;
          endReasonInput.value = this.#draft.endReason;
          endReasonInput.disabled = this.#saving;
          endReasonInput.addEventListener(ItemsSubTab.#Event.Input, () => {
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
      } else if (mode === ItemsSubTab.#FormMode.Move) {
        const moveHolderInput = this.#documentRef.createElement(tag.Input);
        moveHolderInput.id = ids.MoveHolderInput;
        moveHolderInput.type = ItemsSubTab.#InputType.Text;
        moveHolderInput.className = css.FieldControl;
        moveHolderInput.placeholder = copy.HolderPlaceholder;
        moveHolderInput.value = this.#draft.holder;
        moveHolderInput.required = true;
        moveHolderInput.disabled = this.#saving;
        moveHolderInput.addEventListener(ItemsSubTab.#Event.Input, () => {
          this.#draft.holder = moveHolderInput.value;
        });
        const moveNotesInput = this.#documentRef.createElement(tag.Input);
        moveNotesInput.id = ids.MoveNotesInput;
        moveNotesInput.type = ItemsSubTab.#InputType.Text;
        moveNotesInput.className = css.FieldControl;
        moveNotesInput.placeholder = copy.DescriptionPlaceholder;
        moveNotesInput.value = this.#draft.description;
        moveNotesInput.disabled = this.#saving;
        moveNotesInput.addEventListener(ItemsSubTab.#Event.Input, () => {
          this.#draft.description = moveNotesInput.value;
        });
        form.append(
          this.#buildField(copy.NewHolderLabel, moveHolderInput, true),
          this.#buildField(copy.NotesLabel, moveNotesInput, false),
        );
      } else if (mode === ItemsSubTab.#FormMode.Split) {
        const remainingInput = this.#documentRef.createElement(tag.Input);
        remainingInput.id = ids.SplitRemainingInput;
        remainingInput.type = ItemsSubTab.#InputType.Text;
        remainingInput.className = css.FieldControl;
        remainingInput.placeholder = copy.RemainingPlaceholder;
        remainingInput.value = this.#draft.remainingQuantityText;
        remainingInput.disabled = this.#saving;
        remainingInput.addEventListener(ItemsSubTab.#Event.Input, () => {
          this.#draft.remainingQuantityText = remainingInput.value;
        });
        form.append(this.#buildField(copy.RemainingLabel, remainingInput, false));

        for (
          let branchIndex = ItemsSubTab.#Zero;
          branchIndex < this.#draft.branches.length;
          branchIndex += ItemsSubTab.#One
        ) {
          const branch = this.#draft.branches[branchIndex];
          const branchCard = this.#documentRef.createElement(tag.Div);
          branchCard.className = css.SplitBranchCard;
          const branchHeader = this.#documentRef.createElement(tag.Div);
          branchHeader.className = css.SplitBranchHeader;
          const branchTitle = this.#documentRef.createElement(tag.Span);
          branchTitle.className = css.FieldLabel;
          branchTitle.textContent = `${copy.BranchHeadingPrefix}${branchIndex + ItemsSubTab.#One}`;
          branchHeader.append(branchTitle);
          if (this.#draft.branches.length > ItemsSubTab.#One) {
            branchHeader.append(
              this.#buildButton(copy.RemoveBranch, {
                variant: ItemsSubTab.#Variant.Ghost,
                compact: true,
                disabled: this.#saving,
                onClick: () => {
                  this.#draft.branches.splice(branchIndex, ItemsSubTab.#One);
                  this.#notifyRender();
                },
              }),
            );
          }
          const branchHolder = this.#documentRef.createElement(tag.Input);
          branchHolder.id = `${ids.SplitBranchHolderPrefix}${branchIndex}`;
          branchHolder.type = ItemsSubTab.#InputType.Text;
          branchHolder.className = css.FieldControl;
          branchHolder.placeholder = copy.HolderPlaceholder;
          branchHolder.value = branch.holder;
          branchHolder.required = true;
          branchHolder.disabled = this.#saving;
          branchHolder.addEventListener(ItemsSubTab.#Event.Input, () => {
            branch.holder = branchHolder.value;
          });

          const branchQty = this.#documentRef.createElement(tag.Input);
          branchQty.id = `${ids.SplitBranchQtyPrefix}${branchIndex}`;
          branchQty.type = ItemsSubTab.#InputType.Text;
          branchQty.className = css.FieldControl;
          branchQty.placeholder = copy.QuantityPlaceholder;
          branchQty.value = branch.quantityText;
          branchQty.disabled = this.#saving;
          branchQty.addEventListener(ItemsSubTab.#Event.Input, () => {
            branch.quantityText = branchQty.value;
          });

          const branchNotes = this.#documentRef.createElement(tag.Input);
          branchNotes.id = `${ids.SplitBranchNotesPrefix}${branchIndex}`;
          branchNotes.type = ItemsSubTab.#InputType.Text;
          branchNotes.className = css.FieldControl;
          branchNotes.placeholder = copy.DescriptionPlaceholder;
          branchNotes.value = branch.notes;
          branchNotes.disabled = this.#saving;
          branchNotes.addEventListener(ItemsSubTab.#Event.Input, () => {
            branch.notes = branchNotes.value;
          });

          const branchGrid = this.#documentRef.createElement(tag.Div);
          branchGrid.className = css.GridTwo;
          branchGrid.append(
            this.#buildField(copy.HolderLabel, branchHolder, true),
            this.#buildField(copy.QuantityLabel, branchQty, false),
          );
          branchCard.append(branchHeader, branchGrid, this.#buildField(copy.NotesLabel, branchNotes, false));
          form.append(branchCard);
        }

        form.append(
          this.#buildButton(copy.AddBranch, {
            id: ids.SplitAddBranchBtn,
            variant: ItemsSubTab.#Variant.Secondary,
            compact: true,
            disabled: this.#saving,
            onClick: () => {
              this.#draft.branches.push({
                holder: ItemsSubTab.#Empty,
                quantityText: ItemsSubTab.#Empty,
                notes: ItemsSubTab.#Empty,
              });
              this.#notifyRender();
            },
          }),
        );
      } else if (mode === ItemsSubTab.#FormMode.End) {
        const endSelect = this.#buildSelect(
          ids.EndStatusSelect,
          ItemsSubTab.EndStatusOptions,
          this.#draft.status,
          (nextVal) => {
            this.#draft.status = nextVal;
          },
        );
        const endReason = this.#documentRef.createElement(tag.Input);
        endReason.id = ids.EndReasonOnlyInput;
        endReason.type = ItemsSubTab.#InputType.Text;
        endReason.className = css.FieldControl;
        endReason.placeholder = copy.EndReasonPlaceholder;
        endReason.value = this.#draft.endReason;
        endReason.disabled = this.#saving;
        endReason.addEventListener(ItemsSubTab.#Event.Input, () => {
          this.#draft.endReason = endReason.value;
        });
        form.append(
          this.#buildField(copy.StatusLabel, endSelect, true),
          this.#buildField(copy.EndReasonLabel, endReason, false),
        );
      }

      if (this.#formError.length > ItemsSubTab.#Zero) {
        form.append(
          AlertBanner.build({
            documentRef: this.#documentRef,
            message: this.#formError,
            className: css.AlertDanger,
            isAlertRole: true,
            onDismiss: () => {
              this.#formError = ItemsSubTab.#Empty;
              this.#notifyRender();
            },
          }),
        );
      }

      const actions = this.#documentRef.createElement(tag.Div);
      actions.className = css.ActionsEnd;
      const cancelBtn = this.#buildButton(copy.Cancel, {
        id: ids.CancelBtn,
        variant: ItemsSubTab.#Variant.Secondary,
        compact: true,
        disabled: this.#saving,
        onClick: () => {
          this.#closeForm();
        },
      });
      const isSplitMode = mode === ItemsSubTab.#FormMode.Split;
      const saveBtn = this.#buildButton(isSplitMode ? copy.SaveSplit : copy.Save, {
        id: ids.SaveBtn,
        variant: ItemsSubTab.#Variant.Primary,
        compact: true,
        type: ItemsSubTab.#InputType.Submit,
        busy: this.#saving,
        busyLabel: isSplitMode ? copy.Splitting : copy.Saving,
      });
      actions.append(cancelBtn, saveBtn);
      form.append(actions);

      form.addEventListener(ItemsSubTab.#Event.Submit, async (event) => {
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
            .split(ItemsSubTab.#Comma)
            .map((entry) => entry.trim())
            .filter((entry) => entry.length > ItemsSubTab.#Zero);
          return [...new Set([...this.#draft.selectedKnowers, ...customList])];
        };

        let submitPromise;
        if (mode === ItemsSubTab.#FormMode.Add) {
          const trimmedName = this.#draft.name.trim();
          const trimmedHolder = this.#draft.holder.trim();
          if (trimmedName.length === ItemsSubTab.#Zero) {
            this.#formError = copy.NameRequiredError;
            this.#notifyRender();
            return;
          }
          if (trimmedHolder.length === ItemsSubTab.#Zero) {
            this.#formError = copy.HolderRequiredError;
            this.#notifyRender();
            return;
          }
          if (typeof this.#callbacks.onCreateItem !== ItemsSubTab.#Type.Function) {
            return;
          }
          const payload = {
            name: trimmedName,
            holder: trimmedHolder,
            quantityText: this.#draft.quantityText.trim(),
            description: this.#draft.description.trim(),
            visibility: this.#draft.hidden ? ItemsSubTab.Visibility.Hidden : ItemsSubTab.Visibility.Public,
            pinned: this.#draft.pinned,
          };
          if (this.#draft.hidden) {
            payload.knowers = collectKnowers();
          }
          submitPromise = () => this.#callbacks.onCreateItem(payload);
        } else if (mode === ItemsSubTab.#FormMode.Edit) {
          const trimmedName = this.#draft.name.trim();
          const trimmedHolder = this.#draft.holder.trim();
          if (trimmedName.length === ItemsSubTab.#Zero) {
            this.#formError = copy.NameRequiredError;
            this.#notifyRender();
            return;
          }
          if (trimmedHolder.length === ItemsSubTab.#Zero) {
            this.#formError = copy.HolderRequiredError;
            this.#notifyRender();
            return;
          }
          if (typeof this.#callbacks.onUpdateItem !== ItemsSubTab.#Type.Function) {
            return;
          }
          const patch = {
            name: trimmedName,
            quantityText: this.#draft.quantityText.trim(),
            description: this.#draft.description.trim(),
            status: this.#draft.status,
            endReason: this.#draft.endReason.trim(),
            visibility: this.#draft.hidden ? ItemsSubTab.Visibility.Hidden : ItemsSubTab.Visibility.Public,
            pinned: this.#draft.pinned,
            knowers: this.#draft.hidden ? collectKnowers() : [],
          };
          if (trimmedHolder !== ItemsSubTab.#formatHolderInput(target)) {
            patch.holder = trimmedHolder;
          }
          submitPromise = () => this.#callbacks.onUpdateItem(target.id, patch);
        } else if (mode === ItemsSubTab.#FormMode.Move) {
          const trimmedHolder = this.#draft.holder.trim();
          if (trimmedHolder.length === ItemsSubTab.#Zero) {
            this.#formError = copy.HolderRequiredError;
            this.#notifyRender();
            return;
          }
          if (typeof this.#callbacks.onUpdateItem !== ItemsSubTab.#Type.Function) {
            return;
          }
          submitPromise = () => this.#callbacks.onUpdateItem(target.id, {
            holder: trimmedHolder,
            description: this.#draft.description.trim(),
          });
        } else if (mode === ItemsSubTab.#FormMode.Split) {
          const resolvedBranches = [];
          for (const branch of this.#draft.branches) {
            const trimmedBranchHolder = branch.holder.trim();
            if (trimmedBranchHolder.length === ItemsSubTab.#Zero) {
              this.#formError = copy.SplitBranchHolderError;
              this.#notifyRender();
              return;
            }
            const branchPayload = {
              holder: trimmedBranchHolder,
              quantityText: branch.quantityText.trim(),
            };
            if (branch.notes.trim().length > ItemsSubTab.#Zero) {
              branchPayload.notes = branch.notes.trim();
            }
            resolvedBranches.push(branchPayload);
          }
          if (typeof this.#callbacks.onUpdateItem !== ItemsSubTab.#Type.Function) {
            return;
          }
          submitPromise = () => this.#callbacks.onUpdateItem(target.id, {
            split: {
              remainingQuantityText: this.#draft.remainingQuantityText.trim(),
              branches: resolvedBranches,
            },
          });
        } else {
          if (typeof this.#callbacks.onUpdateItem !== ItemsSubTab.#Type.Function) {
            return;
          }
          submitPromise = () => this.#callbacks.onUpdateItem(target.id, {
            status: this.#draft.status,
            endReason: this.#draft.endReason.trim(),
          });
        }

        this.#saving = true;
        this.#formError = ItemsSubTab.#Empty;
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

      root.append(form);
    }

    if (this.#loading && this.#items.length === ItemsSubTab.#Zero) {
      root.append(
        AlertBanner.build({
          documentRef: this.#documentRef,
          message: copy.LoadingList,
          className: css.AlertInfo,
        }),
      );
    } else if (this.#items.length === ItemsSubTab.#Zero) {
      root.append(
        AlertBanner.build({
          documentRef: this.#documentRef,
          message: copy.EmptyList,
          className: css.AlertInfo,
        }),
      );
    } else {
      const list = this.#documentRef.createElement(tag.Div);
      list.className = css.List;
      for (const item of this.#items) {
        const card = this.#documentRef.createElement(tag.Div);
        card.id = `${ids.CardPrefix}${item.id}`;
        card.className = css.Card;

        const topRow = this.#documentRef.createElement(tag.Div);
        topRow.className = css.CardRow;

        const titleGroup = this.#documentRef.createElement(tag.Div);
        titleGroup.className = css.CardTitleGroup;
        const codeBadge = this.#documentRef.createElement(tag.Span);
        codeBadge.className = css.CodeBadge;
        codeBadge.textContent = `[${item.code}]`;
        const titleEl = this.#documentRef.createElement(tag.Div);
        titleEl.className = css.CardTitle;
        titleEl.textContent = item.name;
        titleGroup.append(codeBadge, titleEl);

        const badgeRow = this.#documentRef.createElement(tag.Div);
        badgeRow.className = css.BadgeRow;
        if (item.status !== ItemsSubTab.StatusFilter.Active) {
          const statusBadge = this.#documentRef.createElement(tag.Span);
          statusBadge.className = css.StatusPill;
          statusBadge.textContent = ItemsSubTab.#StatusLabel[item.status] ?? item.status;
          badgeRow.append(statusBadge);
        }
        if (item.visibility === ItemsSubTab.Visibility.Hidden) {
          const hiddenBadge = this.#documentRef.createElement(tag.Span);
          hiddenBadge.className = css.WarningPill;
          hiddenBadge.textContent = copy.HiddenBadge;
          badgeRow.append(hiddenBadge);
        }
        if (item.pinned) {
          const pinnedBadge = this.#documentRef.createElement(tag.Span);
          pinnedBadge.className = css.HolderPill;
          pinnedBadge.textContent = copy.PinnedBadge;
          badgeRow.append(pinnedBadge);
        }
        topRow.append(titleGroup, badgeRow);
        card.append(topRow);

        const holderRow = this.#documentRef.createElement(tag.Div);
        holderRow.className = css.Meta;
        const kindText = ItemsSubTab.#HolderKindLabel[item.holderKind] ?? item.holderKind;
        holderRow.textContent = `${copy.HolderMetaPrefix}${item.holderLabel}${copy.OpenParen}${kindText}${copy.CloseParen}`;
        card.append(holderRow);

        if (typeof item.quantityText === ItemsSubTab.#Type.String && item.quantityText.length > ItemsSubTab.#Zero) {
          const qtyMeta = this.#documentRef.createElement(tag.Div);
          qtyMeta.className = css.Meta;
          qtyMeta.textContent = `${copy.QuantityMetaPrefix}${item.quantityText}`;
          card.append(qtyMeta);
        }

        if (typeof item.description === ItemsSubTab.#Type.String && item.description.length > ItemsSubTab.#Zero) {
          const copyEl = this.#documentRef.createElement(tag.P);
          copyEl.className = css.Copy;
          copyEl.textContent = item.description;
          card.append(copyEl);
        }

        if (item.visibility === ItemsSubTab.Visibility.Hidden) {
          const knowersMeta = this.#documentRef.createElement(tag.Div);
          knowersMeta.className = css.Meta;
          const knowerLabels = Array.isArray(item.knowers)
            ? item.knowers
                .map((knower) => knower?.knowerLabel)
                .filter((label) => typeof label === ItemsSubTab.#Type.String && label.length > ItemsSubTab.#Zero)
            : [];
          knowersMeta.textContent = knowerLabels.length > ItemsSubTab.#Zero
            ? `${copy.KnownByPrefix}${knowerLabels.join(copy.CommaSpace)}`
            : `${copy.KnownByPrefix}${copy.KnownByHolderOnly}`;
          card.append(knowersMeta);
        }

        if (
          item.status !== ItemsSubTab.StatusFilter.Active &&
          typeof item.endReason === ItemsSubTab.#Type.String &&
          item.endReason.length > ItemsSubTab.#Zero
        ) {
          const reasonMeta = this.#documentRef.createElement(tag.Div);
          reasonMeta.className = css.Meta;
          reasonMeta.textContent = `${copy.ReasonMetaPrefix}${item.endReason}`;
          card.append(reasonMeta);
        }

        const cardActions = this.#documentRef.createElement(tag.Div);
        cardActions.className = css.CardActions;
        const isActive = item.status === ItemsSubTab.StatusFilter.Active;

        cardActions.append(
          this.#buildButton(copy.Edit, {
            id: `${ids.EditBtnPrefix}${item.id}`,
            variant: ItemsSubTab.#Variant.Secondary,
            compact: true,
            disabled: this.#saving,
            onClick: () => {
              const knownLabels = Array.isArray(item.knowers)
                ? item.knowers.map((entry) => entry.knowerLabel).filter(Boolean)
                : [];
              const knownChoiceLabels = new Set(this.#buildKnowerChoices().map((choice) => choice.label));
              this.#mode = ItemsSubTab.#FormMode.Edit;
              this.#targetItem = item;
              this.#formError = ItemsSubTab.#Empty;
              this.#draft = {
                ...ItemsSubTab.#createEmptyDraft(),
                name: item.name ?? ItemsSubTab.#Empty,
                holder: ItemsSubTab.#formatHolderInput(item),
                quantityText: item.quantityText ?? ItemsSubTab.#Empty,
                description: item.description ?? ItemsSubTab.#Empty,
                status: item.status ?? ItemsSubTab.StatusFilter.Active,
                endReason: item.endReason ?? ItemsSubTab.#Empty,
                hidden: item.visibility === ItemsSubTab.Visibility.Hidden,
                pinned: Boolean(item.pinned),
                selectedKnowers: knownLabels.filter((label) => knownChoiceLabels.has(label)),
                customKnowers: knownLabels.filter((label) => !knownChoiceLabels.has(label)).join(copy.CommaSpace),
              };
              this.#notifyRender(ids.NameInput);
            },
          }),
          this.#buildButton(copy.Move, {
            id: `${ids.MoveBtnPrefix}${item.id}`,
            variant: ItemsSubTab.#Variant.Secondary,
            compact: true,
            disabled: this.#saving,
            onClick: () => {
              this.#mode = ItemsSubTab.#FormMode.Move;
              this.#targetItem = item;
              this.#formError = ItemsSubTab.#Empty;
              this.#draft = {
                ...ItemsSubTab.#createEmptyDraft(),
                holder: ItemsSubTab.#formatHolderInput(item),
                description: item.description ?? ItemsSubTab.#Empty,
              };
              this.#notifyRender(ids.MoveHolderInput);
            },
          }),
        );

        if (isActive) {
          cardActions.append(
            this.#buildButton(copy.Split, {
              id: `${ids.SplitBtnPrefix}${item.id}`,
              variant: ItemsSubTab.#Variant.Secondary,
              compact: true,
              disabled: this.#saving,
              onClick: () => {
                this.#mode = ItemsSubTab.#FormMode.Split;
                this.#targetItem = item;
                this.#formError = ItemsSubTab.#Empty;
                this.#draft = ItemsSubTab.#createEmptyDraft();
                this.#notifyRender(ids.SplitRemainingInput);
              },
            }),
            this.#buildButton(copy.ConsumeRemove, {
              id: `${ids.EndBtnPrefix}${item.id}`,
              variant: ItemsSubTab.#Variant.Secondary,
              compact: true,
              disabled: this.#saving,
              onClick: () => {
                this.#mode = ItemsSubTab.#FormMode.End;
                this.#targetItem = item;
                this.#formError = ItemsSubTab.#Empty;
                this.#draft = {
                  ...ItemsSubTab.#createEmptyDraft(),
                  status: ItemsSubTab.EndStatusOptions[ItemsSubTab.#Zero].value,
                  endReason: ItemsSubTab.#Empty,
                };
                this.#notifyRender(ids.EndStatusSelect);
              },
            }),
          );
        }

        cardActions.append(
          this.#buildButton(copy.Delete, {
            id: `${ids.DeleteBtnPrefix}${item.id}`,
            variant: ItemsSubTab.#Variant.Danger,
            compact: true,
            disabled: this.#saving,
            onClick: () => {
              if (typeof this.#callbacks.onRequestDeleteItem === ItemsSubTab.#Type.Function) {
                this.#callbacks.onRequestDeleteItem(item);
              }
            },
          }),
        );

        card.append(cardActions);
        list.append(card);
      }
      root.append(list);
    }

    const pager = this.#documentRef.createElement(tag.Div);
    pager.className = css.Pager;
    const pagerInfo = this.#documentRef.createElement(tag.Span);
    pagerInfo.className = css.PagerInfo;
    if (this.#total === ItemsSubTab.#Zero || this.#items.length === ItemsSubTab.#Zero) {
      pagerInfo.textContent = copy.ZeroItems;
    } else {
      const startIndex = (this.#page - ItemsSubTab.#One) * this.#pageSize + ItemsSubTab.#One;
      const endIndex = Math.min(startIndex + this.#items.length - ItemsSubTab.#One, this.#total);
      pagerInfo.textContent = `${copy.ShowingPrefix}${startIndex}${copy.ShowingDash}${endIndex}${copy.ShowingOf}${this.#total}`;
    }
    const totalPages = Math.max(ItemsSubTab.#One, Math.ceil(this.#total / this.#pageSize));
    const pagerButtons = this.#documentRef.createElement(tag.Div);
    pagerButtons.className = css.PagerButtons;
    pagerButtons.append(
      this.#buildButton(copy.Prev, {
        id: ids.PrevBtn,
        variant: ItemsSubTab.#Variant.Secondary,
        compact: true,
        disabled: this.#loading || this.#page <= ItemsSubTab.#One,
        onClick: async () => {
          if (this.#page > ItemsSubTab.#One) {
            this.#page -= ItemsSubTab.#One;
            await this.#triggerLoad();
          }
        },
      }),
      this.#buildButton(copy.Next, {
        id: ids.NextBtn,
        variant: ItemsSubTab.#Variant.Secondary,
        compact: true,
        disabled: this.#loading || this.#page >= totalPages,
        onClick: async () => {
          if (this.#page < totalPages) {
            this.#page += ItemsSubTab.#One;
            await this.#triggerLoad();
          }
        },
      }),
    );
    pager.append(pagerInfo, pagerButtons);
    root.append(pager);
    return root;
  }

  /**
   * @returns {Array<{key: string, label: string}>}
   */
  #buildKnowerChoices() {
    const choices = [];
    const seen = new Set();
    for (const character of this.#characters) {
      if (typeof character?.name === ItemsSubTab.#Type.String && character.name.trim().length > ItemsSubTab.#Zero) {
        const label = character.name.trim();
        if (!seen.has(label.toLowerCase())) {
          seen.add(label.toLowerCase());
          choices.push({ key: `${ItemsSubTab.#Messages.CharKeyPrefix}${character.id ?? label}`, label });
        }
      }
    }
    for (const npc of this.#encounterNpcs) {
      const label = typeof npc?.name === ItemsSubTab.#Type.String && npc.name.trim().length > ItemsSubTab.#Zero
        ? npc.name.trim()
        : typeof npc?.handle === ItemsSubTab.#Type.String
          ? npc.handle.trim()
          : ItemsSubTab.#Empty;
      if (label.length > ItemsSubTab.#Zero && !seen.has(label.toLowerCase())) {
        seen.add(label.toLowerCase());
        choices.push({ key: `${ItemsSubTab.#Messages.NpcKeyPrefix}${npc.handle ?? label}`, label });
      }
    }
    return choices;
  }

  /**
   * @returns {Promise<void>}
   */
  async #triggerLoad() {
    if (typeof this.#callbacks.onLoadItems !== ItemsSubTab.#Type.Function) {
      this.#notifyRender();
      return;
    }
    this.#loading = true;
    this.#error = ItemsSubTab.#Empty;
    this.#notifyRender();
    try {
      await this.#callbacks.onLoadItems(this.getQueryParams());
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
    this.#targetItem = null;
    this.#formError = ItemsSubTab.#Empty;
    this.#draft = ItemsSubTab.#createEmptyDraft();
    this.#notifyRender();
  }

  /**
   * @param {string} [focusId]
   * @returns {void}
   */
  #notifyRender(focusId = ItemsSubTab.#Empty) {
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
    const css = ItemsSubTab.#Css;
    const tag = ItemsSubTab.#Tag;
    const wrapper = this.#documentRef.createElement(tag.Label);
    wrapper.className = css.FieldGroup;
    const labelSpan = this.#documentRef.createElement(tag.Span);
    labelSpan.className = css.FieldLabel;
    labelSpan.textContent = labelText;
    if (required) {
      const marker = this.#documentRef.createElement(tag.Span);
      marker.className = css.RequiredMarker;
      marker.textContent = ItemsSubTab.#Copy.RequiredStar;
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
    const css = ItemsSubTab.#Css;
    const tag = ItemsSubTab.#Tag;
    const row = this.#documentRef.createElement(tag.Label);
    row.className = css.CheckboxRow;
    const input = this.#documentRef.createElement(tag.Input);
    input.id = inputId;
    input.type = ItemsSubTab.#InputType.Checkbox;
    input.checked = checked;
    input.disabled = this.#saving;
    input.addEventListener(ItemsSubTab.#Event.Change, () => {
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
    const tag = ItemsSubTab.#Tag;
    const select = this.#documentRef.createElement(tag.Select);
    select.id = selectId;
    select.className = ItemsSubTab.#Css.FieldControl;
    select.disabled = this.#saving;
    for (const optionDef of optionsList) {
      const opt = this.#documentRef.createElement(tag.Option);
      opt.value = optionDef.value;
      opt.textContent = optionDef.label;
      opt.selected = optionDef.value === selectedValue;
      select.append(opt);
    }
    select.value = selectedValue;
    select.addEventListener(ItemsSubTab.#Event.Change, () => {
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
      id = ItemsSubTab.#Empty,
      variant = ItemsSubTab.#Variant.Secondary,
      compact = false,
      type = ItemsSubTab.#InputType.Button,
      disabled = false,
      busy = false,
      busyLabel = label,
      onClick = null,
    } = {},
  ) {
    const css = ItemsSubTab.#Css;
    const button = this.#documentRef.createElement(ItemsSubTab.#Tag.Button);
    button.type = type;
    if (id.length > ItemsSubTab.#Zero) {
      button.id = id;
    }
    const classes = [css.Button];
    if (variant === ItemsSubTab.#Variant.Primary) {
      classes.push(css.Primary);
    } else if (variant === ItemsSubTab.#Variant.Ghost) {
      classes.push(css.Ghost);
    } else if (variant === ItemsSubTab.#Variant.Danger) {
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
    button.className = classes.join(ItemsSubTab.#Copy.Space);
    button.textContent = busy ? busyLabel : label;
    button.disabled = Boolean(disabled || busy);
    if (typeof onClick === ItemsSubTab.#Type.Function) {
      button.addEventListener(ItemsSubTab.#Event.Click, onClick);
    }
    return button;
  }
}
