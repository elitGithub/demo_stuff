import { AlertBanner } from './AlertBanner.mjs';
import { CharacterCardSchema } from './CharacterCardSchema.mjs';

export class LorebookSection {
  static #PageSize = 25;
  static #DatePadLength = 2;
  static #DatePadChar = '0';
  static #Zero = 0;
  static #Empty = '';
  static #StringType = 'string';
  static #MaxAboutLength = CharacterCardSchema.Limits.MaxLorebookAboutLength;
  static #SingleLineForbiddenPattern = CharacterCardSchema.LorebookSingleLinePattern;
  static #EnterKey = 'Enter';
  static #AriaRequired = 'aria-required';
  static #AriaTrue = 'true';
  static #AriaFalse = 'false';
  static #AllowedOptionKeys = Object.freeze(new Set([
    'documentRef',
    'api',
    'campaignId',
    'character',
    'sectionId',
    'requestRender',
    'onChanged',
    'isCurrent',
    'isOpen',
    'collapsible',
  ]));
  static #AlertSource = Object.freeze({
    Form: 'form',
    Refresh: 'refresh',
    Task: 'task',
    EditorPrefix: 'editor:',
    RemovePrefix: 'remove:',
    RestorePrefix: 'restore:',
    MorePrefix: 'more:',
    HistoryPrefix: 'history:',
  });
  static #TakeFocus = Object.freeze({ takeFocus: true });

  static #Title = 'Lorebook';

  static #Phase = Object.freeze({
    Idle: 'idle',
    Loading: 'loading',
    Ready: 'ready',
    Failed: 'failed',
  });

  static #ListKey = Object.freeze({
    Current: 'current',
    Retired: 'retired',
  });

  static #RowAction = Object.freeze({
    Edit: 'edit',
    Remove: 'remove',
    Restore: 'restore',
  });

  static #KindValue = Object.freeze({
    Direction: 'direction',
    Knowledge: 'knowledge',
  });

  static #Variant = Object.freeze({
    Primary: 'primary',
    Secondary: 'secondary',
  });

  static #Kinds = Object.freeze([
    Object.freeze({
      value: LorebookSection.#KindValue.Direction,
      label: CharacterCardSchema.LorebookKindLabels.direction,
    }),
    ...CharacterCardSchema.LorebookKinds,
  ]);

  static #AuthorLabels = Object.freeze({
    operator: 'You',
    round: 'Brain',
  });

  static #EmptyList = Object.freeze({
    items: Object.freeze([]),
    total: 0,
    nextCursor: null,
  });

  static #Text = Object.freeze({
    Unsaved: 'Save the character first, then add entries.',
    Loading: 'Loading entries...',
    Retry: 'Retry',
    AddEntry: 'Add entry',
    KindLabel: 'Kind',
    TopicLabel: 'Topic or person (optional)',
    TopicPlaceholder: 'Optional person, faction, or topic',
    TextLabel: 'Text',
    RequiredMarker: '*',
    Cancel: 'Cancel',
    Save: 'Save',
    Saving: 'Saving...',
    Edit: 'Edit',
    Remove: 'Remove',
    Removing: 'Removing...',
    Restore: 'Restore',
    Restoring: 'Restoring...',
    History: 'History',
    Working: 'Loading...',
    LoadMore: 'Load more',
    NeedsReview: 'Needs review',
    DirectionNote: 'Read only by the brain round.',
    KnowledgePrefix: 'Knows about ',
    EmptyCurrent: 'No entries yet.',
    EmptyRetired: 'No retired entries.',
    EmptyHistory: 'No earlier versions.',
    RefreshFailed: 'The list could not be refreshed.',
    TextRequired: 'Text is required.',
    AboutInvalid: 'Topic or person must be at most 60 characters without <, >, or control characters.',
  });

  static #Format = Object.freeze({
    /**
     * @param {number} shown
     * @param {number} total
     * @returns {string}
     */
    showing: (shown, total) => `Showing ${shown} of ${total}`,
    /**
     * @param {number} total
     * @returns {string}
     */
    retired: (total) => `Retired (${total})`,
    /**
     * @param {number} year
     * @param {string} month
     * @param {string} day
     * @returns {string}
     */
    day: (year, month, day) => `${year}-${month}-${day}`,
  });

  static #Errors = Object.freeze({
    Options: 'LorebookSection options must be a plain object.',
    UnknownOptionPrefix: 'Unknown LorebookSection option: ',
    DocumentRef: 'documentRef is required.',
    Api: 'api client is required.',
    CampaignId: 'campaignId is required for a saved character.',
    SectionId: 'sectionId is required.',
    RequestRender: 'requestRender callback is required.',
    OnChanged: 'onChanged callback is required.',
    IsCurrent: 'isCurrent callback is required.',
  });

  static #Ids = Object.freeze({
    Summary: 'lorebook-summary',
    Retry: 'lorebook-retry',
    Add: 'lorebook-add',
    Kind: 'lorebook-kind',
    About: 'lorebook-about',
    Text: 'lorebook-text',
    Cancel: 'lorebook-cancel',
    Save: 'lorebook-save',
    LoadMore: 'lorebook-load-more',
    RetiredToggle: 'lorebook-retired-toggle',
    RetiredLoadMore: 'lorebook-retired-load-more',
    EditPrefix: 'lorebook-entry-edit-',
    RemovePrefix: 'lorebook-entry-remove-',
    RestorePrefix: 'lorebook-entry-restore-',
    HistoryPrefix: 'lorebook-entry-history-',
    TextPrefix: 'lorebook-entry-text-',
    CancelPrefix: 'lorebook-entry-cancel-',
    SavePrefix: 'lorebook-entry-save-',
    HistoryMorePrefix: 'lorebook-history-load-more-',
  });

  static #Css = Object.freeze({
    Section: 'card-section',
    SectionTitle: 'card-section-title',
    SectionBody: 'card-section-body',
    Note: 'item-meta',
    Alert: 'inline-alert is-danger',
    Entry: 'item-card',
    EntryHead: 'item-card-row',
    EntryTitle: 'item-title',
    EntryText: 'item-copy',
    Pills: 'pill-group',
    Pill: 'tag-pill',
    PillWarning: 'tag-pill is-warning',
    Actions: 'action-row-end',
    Pager: 'pager-footer',
    List: 'lorebook-list',
    Form: 'lorebook-form',
    Editor: 'lorebook-editor',
    History: 'lorebook-history',
    HistoryItem: 'lorebook-history-item',
    RetiredToggle: 'btn btn-ghost btn-compact lorebook-retired-toggle',
    FieldGroup: 'field-group',
    FieldLabel: 'field-label',
    FieldControl: 'field-control',
    RequiredMarker: 'required-marker',
    Button: 'btn',
    ButtonCompact: 'btn-compact',
    ButtonLoading: 'is-loading',
    Primary: 'btn-primary',
    Secondary: 'btn-secondary',
  });

  static #Parts = Object.freeze({
    Text: LorebookSection.#Text,
    Css: LorebookSection.#Css,
    Ids: LorebookSection.#Ids,
    Kinds: LorebookSection.#Kinds,
    KindValue: LorebookSection.#KindValue,
    Variant: LorebookSection.#Variant,
    ListKey: LorebookSection.#ListKey,
    RowAction: LorebookSection.#RowAction,
  });

  #documentRef;
  #api;
  #campaignId;
  #characterId;
  #sectionId;
  #requestRender;
  #onChanged;
  #isCurrent;
  #element = null;
  #isRefreshing = false;
  #collapsible;
  #isOpen;
  #phase = LorebookSection.#Phase.Idle;
  #loadError = '';
  #staleLists = new Set();
  #lists = {
    [LorebookSection.#ListKey.Current]: LorebookSection.#EmptyList,
    [LorebookSection.#ListKey.Retired]: LorebookSection.#EmptyList,
  };
  #loadingMore = new Set();
  #retiredOpen = false;
  #form = null;
  #editor = null;
  #rowBusy = new Map();
  #histories = new Map();
  #alertMessage = '';
  #alertSource = null;
  #chain = Promise.resolve();

  /**
   * @param {{documentRef: Document, api: object, campaignId?: string | null, character?: {id: string} | null, sectionId: string, requestRender: (returnFocusId?: string, options?: {takeFocus?: boolean}) => void, onChanged: () => void, isCurrent: () => boolean, isOpen?: boolean, collapsible?: boolean}} [options]
   * @throws {TypeError}
   */
  constructor(options = {}) {
    if (options === null || typeof options !== 'object' || Array.isArray(options)) {
      throw new TypeError(LorebookSection.#Errors.Options);
    }
    for (const optionKey of Reflect.ownKeys(options)) {
      if (!LorebookSection.#AllowedOptionKeys.has(optionKey)) {
        throw new TypeError(`${LorebookSection.#Errors.UnknownOptionPrefix}${String(optionKey)}`);
      }
    }
    const {
      documentRef,
      api,
      campaignId = null,
      character = null,
      sectionId,
      requestRender,
      onChanged,
      isCurrent,
      isOpen = false,
      collapsible = true,
    } = options;
    if (documentRef === null || typeof documentRef !== 'object') {
      throw new TypeError(LorebookSection.#Errors.DocumentRef);
    }
    if (api === null || typeof api !== 'object') {
      throw new TypeError(LorebookSection.#Errors.Api);
    }
    if (character !== null && (typeof campaignId !== 'string' || campaignId.length === 0)) {
      throw new TypeError(LorebookSection.#Errors.CampaignId);
    }
    if (typeof sectionId !== 'string' || sectionId.length === 0) {
      throw new TypeError(LorebookSection.#Errors.SectionId);
    }
    if (typeof requestRender !== 'function') {
      throw new TypeError(LorebookSection.#Errors.RequestRender);
    }
    if (typeof onChanged !== 'function') {
      throw new TypeError(LorebookSection.#Errors.OnChanged);
    }
    if (typeof isCurrent !== 'function') {
      throw new TypeError(LorebookSection.#Errors.IsCurrent);
    }
    this.#documentRef = documentRef;
    this.#api = api;
    this.#campaignId = campaignId;
    this.#characterId = character === null ? null : character.id;
    this.#sectionId = sectionId;
    this.#requestRender = requestRender;
    this.#onChanged = onChanged;
    this.#isCurrent = isCurrent;
    this.#collapsible = Boolean(collapsible);
    this.#isOpen = isOpen;
  }

  /**
   * @returns {number | null}
   */
  getCurrentTotal() {
    if (this.#phase !== LorebookSection.#Phase.Ready) {
      return null;
    }
    return this.#lists[LorebookSection.#ListKey.Current].total;
  }

  /**
   * @returns {boolean}
   */
  hasUnsavedChanges() {
    if (
      this.#form !== null
      && (
        this.#form.text.trim().length > LorebookSection.#Zero
        || this.#form.about.trim().length > LorebookSection.#Zero
      )
    ) {
      return true;
    }
    if (this.#editor !== null && this.#editor.text !== this.#editor.initialText) {
      return true;
    }
    return false;
  }

  /**
   * @returns {void}
   */
  discardDraft() {
    this.#clearAlert(LorebookSection.#AlertSource.Form);
    if (this.#editor !== null) {
      this.#clearAlert(`${LorebookSection.#AlertSource.EditorPrefix}${this.#editor.entryId}`);
    }
    this.#form = null;
    this.#editor = null;
  }

  /**
   * @returns {HTMLElement}
   */
  build() {
    const { Text, Css, Ids, KindValue, Kinds, Variant } = LorebookSection.#Parts;
    if (this.#collapsible && this.#element !== null) {
      this.#isOpen = this.#element.open;
    }
    const container = this.#documentRef.createElement(this.#collapsible ? 'details' : 'div');
    container.id = this.#sectionId;
    container.className = Css.Section;
    this.#element = container;
    if (this.#collapsible) {
      container.open = this.#isOpen;
      container.addEventListener('toggle', () => {
        if (container !== this.#element) {
          return;
        }
        this.#isOpen = container.open;
        if (container.open) {
          this.load();
        }
      });
    }

    const heading = this.#documentRef.createElement(this.#collapsible ? 'summary' : 'h3');
    heading.id = Ids.Summary;
    heading.className = Css.SectionTitle;
    heading.textContent = LorebookSection.#Title;
    const body = this.#documentRef.createElement('div');
    body.className = Css.SectionBody;
    container.append(heading, body);

    if (this.#characterId === null) {
      body.append(this.#buildNote(Text.Unsaved));
      return container;
    }
    if (this.#phase === LorebookSection.#Phase.Idle || this.#phase === LorebookSection.#Phase.Loading) {
      body.append(this.#buildNote(Text.Loading));
      return container;
    }
    if (this.#phase === LorebookSection.#Phase.Failed) {
      body.append(
        this.#buildAlert(this.#loadError),
        this.#buildButton(Text.Retry, { id: Ids.Retry, onClick: () => this.#retry() }),
      );
      return container;
    }

    const header = this.#documentRef.createElement('div');
    header.className = Css.Actions;
    header.append(
      this.#buildButton(Text.AddEntry, {
        id: Ids.Add,
        onClick: () => {
          if (this.#form === null) {
            this.#form = { kind: Kinds[0].value, about: '', text: '', busy: false };
          }
          this.#requestRender(Ids.Kind, LorebookSection.#TakeFocus);
        },
      }),
    );
    body.append(header);
    if (this.#alertMessage.length > 0) {
      body.append(
        this.#buildAlert(this.#alertMessage, () => {
          this.#clearAlert();
          this.#requestRender();
        }),
      );
    }
    if (this.#staleLists.size > 0) {
      body.append(
        this.#buildAlert(Text.RefreshFailed),
        this.#buildButton(Text.Retry, {
          id: Ids.Retry,
          busy: this.#isRefreshing,
          busyLabel: Text.Working,
          onClick: () => this.#retry(),
        }),
      );
    }

    const form = this.#form;
    if (form !== null) {
      const formElement = this.#documentRef.createElement('div');
      formElement.className = Css.Form;

      const kindSelect = this.#documentRef.createElement('select');
      kindSelect.id = Ids.Kind;
      kindSelect.className = Css.FieldControl;
      kindSelect.disabled = form.busy;
      kindSelect.required = true;
      kindSelect.setAttribute(LorebookSection.#AriaRequired, LorebookSection.#AriaTrue);
      for (const kind of Kinds) {
        const option = this.#documentRef.createElement('option');
        option.value = kind.value;
        option.textContent = kind.label;
        kindSelect.append(option);
      }
      kindSelect.value = form.kind;
      kindSelect.addEventListener('change', () => {
        form.kind = kindSelect.value;
        if (form.kind !== KindValue.Knowledge) {
          form.about = LorebookSection.#Empty;
        }
        this.#clearAlert(LorebookSection.#AlertSource.Form);
        this.#requestRender();
      });
      formElement.append(this.#buildField(Text.KindLabel, kindSelect));

      if (form.kind === KindValue.Knowledge) {
        const aboutInput = this.#documentRef.createElement('input');
        aboutInput.id = Ids.About;
        aboutInput.type = 'text';
        aboutInput.className = Css.FieldControl;
        aboutInput.maxLength = LorebookSection.#MaxAboutLength;
        aboutInput.value = form.about;
        aboutInput.disabled = form.busy;
        aboutInput.placeholder = Text.TopicPlaceholder;
        aboutInput.addEventListener('input', () => {
          form.about = aboutInput.value;
        });
        aboutInput.addEventListener('keydown', (event) => {
          if (event.key === LorebookSection.#EnterKey) {
            event.preventDefault();
            this.#submitForm(Ids.About);
          }
        });
        formElement.append(
          this.#buildField(Text.TopicLabel, aboutInput, { required: false }),
        );
      }

      const textInput = this.#documentRef.createElement('input');
      textInput.id = Ids.Text;
      textInput.type = 'text';
      textInput.className = Css.FieldControl;
      textInput.value = form.text;
      textInput.disabled = form.busy;
      textInput.required = true;
      textInput.setAttribute(LorebookSection.#AriaRequired, LorebookSection.#AriaTrue);
      textInput.addEventListener('input', () => {
        form.text = textInput.value;
      });
      textInput.addEventListener('keydown', (event) => {
        if (event.key === LorebookSection.#EnterKey) {
          event.preventDefault();
          this.#submitForm(Ids.Text);
        }
      });
      formElement.append(this.#buildField(Text.TextLabel, textInput));

      const formActions = this.#documentRef.createElement('div');
      formActions.className = Css.Actions;
      formActions.append(
        this.#buildButton(Text.Cancel, {
          id: Ids.Cancel,
          disabled: form.busy,
          onClick: () => {
            this.#form = null;
            this.#clearAlert(LorebookSection.#AlertSource.Form);
            this.#requestRender(Ids.Add, LorebookSection.#TakeFocus);
          },
        }),
        this.#buildButton(Text.Save, {
          id: Ids.Save,
          variant: Variant.Primary,
          busy: form.busy,
          busyLabel: Text.Saving,
          onClick: () => this.#submitForm(Ids.Save),
        }),
      );
      formElement.append(formActions);
      body.append(formElement);
    }

    const current = this.#lists[LorebookSection.#ListKey.Current];
    const currentList = this.#documentRef.createElement('div');
    currentList.className = Css.List;
    for (const entry of current.items) {
      currentList.append(this.#buildRow(entry, { isRetired: false }));
    }
    body.append(currentList);
    if (current.items.length === 0) {
      body.append(this.#buildNote(Text.EmptyCurrent));
    }
    if (current.total > 0) {
      body.append(
        this.#buildPager({
          shown: current.items.length,
          total: current.total,
          hasMore: current.nextCursor !== null,
          busy: this.#loadingMore.has(LorebookSection.#ListKey.Current),
          buttonId: Ids.LoadMore,
          onLoadMore: () => this.#loadMore(LorebookSection.#ListKey.Current),
        }),
      );
    }

    const retired = this.#lists[LorebookSection.#ListKey.Retired];
    const retiredToggle = this.#documentRef.createElement('button');
    retiredToggle.id = Ids.RetiredToggle;
    retiredToggle.type = 'button';
    retiredToggle.className = Css.RetiredToggle;
    retiredToggle.setAttribute(
      'aria-expanded',
      this.#retiredOpen ? LorebookSection.#AriaTrue : LorebookSection.#AriaFalse,
    );
    retiredToggle.textContent = LorebookSection.#Format.retired(retired.total);
    retiredToggle.addEventListener('click', () => {
      this.#retiredOpen = !this.#retiredOpen;
      if (!this.#retiredOpen && this.#alertSource !== null) {
        const { MorePrefix, RestorePrefix } = LorebookSection.#AlertSource;
        const isRetiredSource = this.#alertSource === `${MorePrefix}${LorebookSection.#ListKey.Retired}`
          || this.#alertSource.startsWith(RestorePrefix);
        if (isRetiredSource) {
          this.#clearAlert();
        }
      }
      this.#requestRender();
    });
    body.append(retiredToggle);
    if (this.#retiredOpen) {
      const retiredList = this.#documentRef.createElement('div');
      retiredList.className = Css.List;
      for (const entry of retired.items) {
        retiredList.append(this.#buildRow(entry, { isRetired: true }));
      }
      body.append(retiredList);
      if (retired.items.length === 0) {
        body.append(this.#buildNote(Text.EmptyRetired));
      }
      if (retired.total > 0) {
        body.append(
          this.#buildPager({
            shown: retired.items.length,
            total: retired.total,
            hasMore: retired.nextCursor !== null,
            busy: this.#loadingMore.has(LorebookSection.#ListKey.Retired),
            buttonId: Ids.RetiredLoadMore,
            onLoadMore: () => this.#loadMore(LorebookSection.#ListKey.Retired),
          }),
        );
      }
    }
    return container;
  }

  /**
   * @returns {Promise<void>}
   */
  async load() {
    if (this.#characterId === null || this.#phase !== LorebookSection.#Phase.Idle || !this.#isCurrent()) {
      return;
    }
    await this.#startLoad();
  }

  /**
   * @param {string} [focusId]
   * @returns {Promise<void>}
   */
  async #startLoad(focusId = '') {
    this.#phase = LorebookSection.#Phase.Loading;
    this.#loadError = '';
    this.#requestRender();
    try {
      const [current, retired] = await Promise.all([
        this.#fetchList(LorebookSection.#ListKey.Current),
        this.#fetchList(LorebookSection.#ListKey.Retired),
      ]);
      this.#lists = {
        [LorebookSection.#ListKey.Current]: current,
        [LorebookSection.#ListKey.Retired]: retired,
      };
      this.#phase = LorebookSection.#Phase.Ready;
    } catch (error) {
      this.#phase = LorebookSection.#Phase.Failed;
      this.#loadError = error.message;
    }
    this.#requestRender(this.#phase === LorebookSection.#Phase.Ready ? focusId : LorebookSection.#Ids.Retry);
  }

  /**
   * @returns {Promise<void>}
   */
  async #retry() {
    if (this.#phase === LorebookSection.#Phase.Loading) {
      return;
    }
    if (this.#phase === LorebookSection.#Phase.Failed) {
      await this.#startLoad(LorebookSection.#Ids.Add);
      return;
    }
    if (this.#isRefreshing) {
      return;
    }
    this.#isRefreshing = true;
    this.#requestRender();
    await this.#enqueue(async () => {
      let isRefreshed = false;
      try {
        const results = [
          await this.#reloadOr(LorebookSection.#ListKey.Current),
          await this.#reloadOr(LorebookSection.#ListKey.Retired),
        ];
        isRefreshed = results.every(Boolean);
        if (isRefreshed) {
          this.#clearAlert(LorebookSection.#AlertSource.Refresh);
          const { EditorPrefix, RemovePrefix, RestorePrefix, HistoryPrefix } = LorebookSection.#AlertSource;
          const rowPrefix = [EditorPrefix, RemovePrefix, RestorePrefix, HistoryPrefix].find(
            (prefix) => this.#alertSource !== null && this.#alertSource.startsWith(prefix),
          );
          if (rowPrefix !== undefined) {
            const rowId = this.#alertSource.slice(rowPrefix.length);
            const isShown = Object.values(this.#lists).some((list) => list.items.some((item) => item.id === rowId));
            if (!isShown) {
              this.#clearAlert();
            }
          }
        }
      } finally {
        this.#isRefreshing = false;
      }
      this.#requestRender(isRefreshed ? LorebookSection.#Ids.Add : LorebookSection.#Ids.Retry);
    });
  }

  /**
   * @param {string} message
   * @param {string | null} source
   * @returns {void}
   */
  #setAlert(message, source) {
    this.#alertMessage = message;
    this.#alertSource = source;
  }

  /**
   * @param {string | null} [source]
   * @returns {void}
   */
  #clearAlert(source = null) {
    if (source === null || this.#alertSource === source) {
      this.#alertMessage = '';
      this.#alertSource = null;
    }
  }

  /**
   * @returns {void}
   */
  #notifyChanged() {
    try {
      this.#onChanged();
    } catch (error) {
      this.#setAlert(error.message, LorebookSection.#AlertSource.Task);
    }
  }

  /**
   * @param {(() => Promise<void>)} task
   * @returns {Promise<void>}
   */
  #enqueue(task) {
    const next = this.#chain.then(task).catch((error) => {
      this.#setAlert(error.message, LorebookSection.#AlertSource.Task);
      this.#requestRender();
    });
    this.#chain = next;
    return next;
  }

  /**
   * @param {string} listKey
   * @param {{minimumRows?: number, mustContainId?: string | null}} [options]
   * @returns {Promise<{items: Array<object>, total: number, nextCursor: string | null}>}
   * @throws {Error}
   */
  async #fetchList(listKey, { minimumRows = 0, mustContainId = null } = {}) {
    const items = [];
    let cursor = null;
    let total = 0;
    do {
      const page = await this.#api.listCardEntries(this.#campaignId, this.#characterId, {
        state: listKey,
        limit: LorebookSection.#PageSize,
        after: cursor,
      });
      items.push(...page.items);
      total = page.total;
      cursor = page.nextCursor;
    } while (
      cursor !== null
      && this.#isCurrent()
      && (items.length < minimumRows || (mustContainId !== null && !items.some((item) => item.id === mustContainId)))
    );
    return { items, total, nextCursor: cursor };
  }

  /**
   * @param {string} listKey
   * @param {(() => void) | null} [fallback]
   * @param {{extraRows?: number, mustContainId?: string | null}} [options]
   * @returns {Promise<boolean>}
   */
  async #reloadOr(listKey, fallback = null, { extraRows = 0, mustContainId = null } = {}) {
    if (!this.#isCurrent()) {
      return false;
    }
    try {
      const minimumRows = this.#lists[listKey].items.length + extraRows;
      this.#lists[listKey] = await this.#fetchList(listKey, { minimumRows, mustContainId });
      this.#staleLists.delete(listKey);
      return true;
    } catch (error) {
      if (fallback !== null) {
        fallback();
      }
      this.#staleLists.add(listKey);
      this.#setAlert(error.message, LorebookSection.#AlertSource.Refresh);
      return false;
    }
  }

  /**
   * @param {string} listKey
   * @param {number} delta
   * @param {string | null} removedId
   * @returns {void}
   */
  #adjustList(listKey, delta, removedId) {
    const list = this.#lists[listKey];
    this.#lists[listKey] = {
      items: removedId === null ? list.items : list.items.filter((item) => item.id !== removedId),
      total: list.total + delta,
      nextCursor: list.nextCursor,
    };
  }

  /**
   * @param {string} entryId
   * @param {string} listKey
   * @returns {string | null}
   */
  #enabledRowFocusId(entryId, listKey) {
    const { ListKey, Ids } = LorebookSection.#Parts;
    if (this.#rowBusy.has(entryId)) {
      return null;
    }
    if (listKey === ListKey.Retired) {
      return `${Ids.RestorePrefix}${entryId}`;
    }
    if (this.#editor !== null && this.#editor.entryId === entryId) {
      return `${Ids.TextPrefix}${entryId}`;
    }
    const isEditSaving = this.#editor !== null && this.#editor.busy;
    return `${isEditSaving ? Ids.RemovePrefix : Ids.EditPrefix}${entryId}`;
  }

  /**
   * @param {string} listKey
   * @returns {Promise<void>}
   */
  async #loadMore(listKey) {
    if (this.#loadingMore.has(listKey)) {
      return;
    }
    this.#loadingMore.add(listKey);
    this.#requestRender();
    await this.#enqueue(async () => {
      const list = this.#lists[listKey];
      const { ListKey, Ids } = LorebookSection.#Parts;
      let focusId = listKey === ListKey.Current ? Ids.LoadMore : Ids.RetiredLoadMore;
      const source = `${LorebookSection.#AlertSource.MorePrefix}${listKey}`;
      try {
        if (list.nextCursor !== null && this.#isCurrent()) {
          const page = await this.#api.listCardEntries(this.#campaignId, this.#characterId, {
            state: listKey,
            limit: LorebookSection.#PageSize,
            after: list.nextCursor,
          });
          const knownIds = new Set(list.items.map((item) => item.id));
          const fresh = page.items.filter((item) => !knownIds.has(item.id));
          this.#lists[listKey] = {
            items: [...list.items, ...fresh],
            total: page.total,
            nextCursor: page.nextCursor,
          };
          this.#clearAlert(source);
          if (fresh.length > 0) {
            focusId = this.#enabledRowFocusId(fresh[0].id, listKey) ?? focusId;
          }
        }
      } catch (error) {
        this.#setAlert(error.message, source);
      } finally {
        this.#loadingMore.delete(listKey);
      }
      this.#requestRender(focusId);
    });
  }

  /**
   * @param {string} focusId
   * @returns {Promise<void>}
   */
  async #submitForm(focusId) {
    const { Text, KindValue } = LorebookSection.#Parts;
    const form = this.#form;
    if (form === null || form.busy) {
      return;
    }
    const isKnowledge = form.kind === KindValue.Knowledge;
    const about = form.about.trim();
    const text = form.text.trim();
    if (
      isKnowledge &&
      about.length > LorebookSection.#Zero &&
      (
        !about.isWellFormed() ||
        Array.from(about).length > LorebookSection.#MaxAboutLength ||
        LorebookSection.#SingleLineForbiddenPattern.test(about)
      )
    ) {
      this.#setAlert(Text.AboutInvalid, LorebookSection.#AlertSource.Form);
      this.#requestRender(LorebookSection.#Ids.About, LorebookSection.#TakeFocus);
      return;
    }
    if (text.length === LorebookSection.#Zero) {
      this.#setAlert(Text.TextRequired, LorebookSection.#AlertSource.Form);
      this.#requestRender(LorebookSection.#Ids.Text, LorebookSection.#TakeFocus);
      return;
    }
    const includeAbout = isKnowledge && about.length > LorebookSection.#Zero;
    const payload = includeAbout ? { kind: form.kind, about, text } : { kind: form.kind, text };
    form.busy = true;
    this.#requestRender();
    let created;
    try {
      created = await this.#api.createCardEntry(this.#campaignId, this.#characterId, payload);
    } catch (error) {
      form.busy = false;
      if (this.#form !== form) {
        return;
      }
      this.#setAlert(error.message, LorebookSection.#AlertSource.Form);
      this.#requestRender(focusId);
      return;
    }
    await this.#enqueue(async () => {
      let stillSameForm = false;
      try {
        const isSettled = await this.#reloadOr(
          LorebookSection.#ListKey.Current,
          () => this.#adjustList(LorebookSection.#ListKey.Current, 1, null),
          { extraRows: 1, mustContainId: created.id },
        );
        stillSameForm = this.#form === form;
        if (isSettled && stillSameForm) {
          this.#clearAlert(LorebookSection.#AlertSource.Form);
        }
        if (stillSameForm) {
          this.#form = null;
        }
      } finally {
        form.busy = false;
        this.#notifyChanged();
      }
      this.#requestRender(stillSameForm ? LorebookSection.#Ids.Add : undefined);
    });
  }

  /**
   * @param {{id: string, text: string}} entry
   * @param {string} focusId
   * @returns {Promise<void>}
   */
  async #submitEdit(entry, focusId) {
    const { Text, Ids } = LorebookSection.#Parts;
    const editor = this.#editor;
    if (editor === null || editor.entryId !== entry.id || editor.busy) {
      return;
    }
    const text = editor.text.trim();
    const rowSource = `${LorebookSection.#AlertSource.EditorPrefix}${entry.id}`;
    if (text.length === 0) {
      this.#setAlert(Text.TextRequired, rowSource);
      this.#requestRender(`${Ids.TextPrefix}${entry.id}`, LorebookSection.#TakeFocus);
      return;
    }
    if (text === entry.text) {
      this.#editor = null;
      this.#clearAlert(rowSource);
      this.#requestRender(`${Ids.EditPrefix}${entry.id}`, LorebookSection.#TakeFocus);
      return;
    }
    editor.busy = true;
    this.#rowBusy.set(entry.id, LorebookSection.#RowAction.Edit);
    this.#requestRender();
    let saved;
    try {
      saved = await this.#api.editCardEntry(this.#campaignId, this.#characterId, entry.id, { text });
    } catch (error) {
      editor.busy = false;
      this.#rowBusy.delete(entry.id);
      if (this.#editor !== editor) {
        this.#requestRender();
        return;
      }
      this.#setAlert(error.message, rowSource);
      this.#requestRender(focusId);
      return;
    }
    await this.#enqueue(async () => {
      let stillSameEditor = false;
      try {
        const current = this.#lists[LorebookSection.#ListKey.Current];
        this.#lists[LorebookSection.#ListKey.Current] = {
          items: current.items.map((item) => (item.id === entry.id ? saved : item)),
          total: current.total,
          nextCursor: current.nextCursor,
        };
        this.#histories.delete(entry.id);
        stillSameEditor = this.#editor === editor;
        if (stillSameEditor) {
          this.#editor = null;
          this.#clearAlert(rowSource);
        }
      } finally {
        editor.busy = false;
        this.#rowBusy.delete(entry.id);
        this.#notifyChanged();
      }
      this.#requestRender(stillSameEditor ? `${Ids.EditPrefix}${saved.id}` : undefined);
    });
  }

  /**
   * @param {{id: string}} entry
   * @param {{request: () => Promise<object>, fromKey: string, toKey: string, buttonId: string}} options
   * @returns {Promise<void>}
   */
  async #moveEntry(entry, { request, fromKey, toKey, buttonId }) {
    const { ListKey, RowAction, Ids } = LorebookSection.#Parts;
    if (this.#rowBusy.has(entry.id)) {
      return;
    }
    const isRemoval = fromKey === ListKey.Current;
    this.#rowBusy.set(entry.id, isRemoval ? RowAction.Remove : RowAction.Restore);
    this.#requestRender();
    try {
      await request();
    } catch (error) {
      this.#rowBusy.delete(entry.id);
      const movePrefix = isRemoval ? LorebookSection.#AlertSource.RemovePrefix : LorebookSection.#AlertSource.RestorePrefix;
      this.#setAlert(error.message, `${movePrefix}${entry.id}`);
      this.#requestRender(buttonId);
      return;
    }
    await this.#enqueue(async () => {
      const snapshotIds = this.#lists[fromKey].items.map((item) => item.id);
      const position = snapshotIds.indexOf(entry.id);
      try {
        const results = [
          await this.#reloadOr(fromKey, () => this.#adjustList(fromKey, -1, entry.id)),
          await this.#reloadOr(
            toKey,
            () => this.#adjustList(toKey, 1, null),
            {
              extraRows: 1,
              mustContainId: (toKey === ListKey.Current || this.#retiredOpen) ? entry.id : null,
            },
          ),
        ];
        this.#histories.delete(entry.id);
        if (this.#editor !== null && this.#editor.entryId === entry.id) {
          this.#editor = null;
        }
        if (results.every(Boolean)) {
          this.#clearAlert();
        }
      } finally {
        this.#rowBusy.delete(entry.id);
        this.#notifyChanged();
      }
      let focusId = Ids.RetiredToggle;
      if (isRemoval) {
        const keptIds = new Set(this.#lists[fromKey].items.map((item) => item.id));
        const candidateIds = [snapshotIds[position + 1], snapshotIds[position - 1]].filter(
          (candidateId) => candidateId !== undefined && keptIds.has(candidateId),
        );
        focusId = candidateIds
          .map((candidateId) => this.#enabledRowFocusId(candidateId, fromKey))
          .find((candidateFocusId) => candidateFocusId !== null) ?? Ids.Add;
      }
      this.#requestRender(focusId);
    });
  }

  /**
   * @param {string} entryId
   * @param {{items: Array<object>, total: number, nextCursor: string | null, busy: boolean, loaded: boolean}} historyState
   * @returns {Promise<void>}
   */
  async #loadHistoryPage(entryId, historyState) {
    const { Ids } = LorebookSection.#Parts;
    const isFirstPage = !historyState.loaded;
    const source = `${LorebookSection.#AlertSource.HistoryPrefix}${entryId}`;
    historyState.busy = true;
    this.#requestRender();
    try {
      const page = await this.#api.listCardEntryHistory(this.#campaignId, this.#characterId, entryId, {
        limit: LorebookSection.#PageSize,
        after: historyState.nextCursor,
      });
      if (this.#histories.get(entryId) !== historyState) {
        return;
      }
      historyState.items.push(...page.items);
      historyState.total = page.total;
      historyState.nextCursor = page.nextCursor;
      historyState.loaded = true;
      historyState.busy = false;
      this.#clearAlert(source);
    } catch (error) {
      if (this.#histories.get(entryId) !== historyState) {
        return;
      }
      historyState.busy = false;
      if (isFirstPage) {
        this.#histories.delete(entryId);
      }
      this.#setAlert(error.message, source);
    }
    const keepsMore = !isFirstPage && historyState.nextCursor !== null;
    this.#requestRender(keepsMore ? `${Ids.HistoryMorePrefix}${entryId}` : `${Ids.HistoryPrefix}${entryId}`);
  }

  /**
   * @param {string} kind
   * @param {string | null} aboutName
   * @returns {string}
   */
  static kindLabel(kind, aboutName) {
    const { Text, Kinds, KindValue } = LorebookSection.#Parts;
    if (kind === KindValue.Knowledge) {
      const trimmedAbout = typeof aboutName === LorebookSection.#StringType
        ? aboutName.trim()
        : LorebookSection.#Empty;
      if (trimmedAbout.length > LorebookSection.#Zero) {
        return `${Text.KnowledgePrefix}${trimmedAbout}`;
      }
    }
    return Kinds.find((candidate) => candidate.value === kind)?.label ?? kind;
  }

  /**
   * @param {number} value
   * @returns {string}
   */
  static #padDatePart(value) {
    return String(value).padStart(LorebookSection.#DatePadLength, LorebookSection.#DatePadChar);
  }

  /**
   * @param {string} text
   * @returns {HTMLElement}
   */
  #buildNote(text) {
    const note = this.#documentRef.createElement('p');
    note.className = LorebookSection.#Css.Note;
    note.textContent = text;
    return note;
  }

  /**
   * @param {string} message
   * @param {(() => void) | null} [onDismiss]
   * @returns {HTMLElement}
   */
  #buildAlert(message, onDismiss = null) {
    return AlertBanner.build({
      documentRef: this.#documentRef,
      message,
      className: LorebookSection.#Css.Alert,
      isAlertRole: true,
      onDismiss,
    });
  }

  /**
   * @param {string} labelText
   * @param {HTMLElement} controlElement
   * @param {{required?: boolean}} [options]
   * @returns {HTMLElement}
   */
  #buildField(labelText, controlElement, { required = true } = {}) {
    const group = this.#documentRef.createElement('div');
    group.className = LorebookSection.#Css.FieldGroup;
    const label = this.#documentRef.createElement('label');
    label.className = LorebookSection.#Css.FieldLabel;
    label.setAttribute('for', controlElement.id);
    label.append(this.#documentRef.createTextNode(labelText));
    if (required) {
      const marker = this.#documentRef.createElement('span');
      marker.className = LorebookSection.#Css.RequiredMarker;
      marker.setAttribute('aria-hidden', LorebookSection.#AriaTrue);
      marker.textContent = LorebookSection.#Text.RequiredMarker;
      label.append(marker);
    }
    group.append(label, controlElement);
    return group;
  }

  /**
   * @param {string} text
   * @param {{id?: string, variant?: string, busy?: boolean, busyLabel?: string, disabled?: boolean, onClick: () => unknown}} options
   * @returns {HTMLElement}
   */
  #buildButton(
    text,
    { id = '', variant = LorebookSection.#Variant.Secondary, busy = false, busyLabel = '', disabled = false, onClick },
  ) {
    const { Css, Variant } = LorebookSection.#Parts;
    const button = this.#documentRef.createElement('button');
    if (id.length > 0) {
      button.id = id;
    }
    button.type = 'button';
    const classes = [Css.Button, variant === Variant.Primary ? Css.Primary : Css.Secondary, Css.ButtonCompact];
    if (busy) {
      classes.push(Css.ButtonLoading);
    }
    button.className = classes.join(' ');
    button.disabled = busy || disabled;
    button.textContent = busy ? busyLabel : text;
    button.addEventListener('click', onClick);
    return button;
  }

  /**
   * @param {{shown: number, total: number, hasMore: boolean, busy: boolean, buttonId: string, onLoadMore: () => unknown}} options
   * @returns {HTMLElement}
   */
  #buildPager({ shown, total, hasMore, busy, buttonId, onLoadMore }) {
    const footer = this.#documentRef.createElement('div');
    footer.className = LorebookSection.#Css.Pager;
    const count = this.#documentRef.createElement('span');
    count.className = LorebookSection.#Css.Note;
    count.textContent = LorebookSection.#Format.showing(shown, total);
    footer.append(count);
    if (hasMore) {
      footer.append(
        this.#buildButton(LorebookSection.#Text.LoadMore, {
          id: buttonId,
          busy,
          busyLabel: LorebookSection.#Text.Working,
          onClick: onLoadMore,
        }),
      );
    }
    return footer;
  }

  /**
   * @param {{id: string, kind: string, aboutName: string | null, text: string, author: string, needsReview: boolean, hasHistory: boolean}} entry
   * @param {{isRetired: boolean}} options
   * @returns {HTMLElement}
   */
  #buildRow(entry, { isRetired }) {
    const { Text, Css, Ids, KindValue, Variant, ListKey, RowAction } = LorebookSection.#Parts;
    const row = this.#documentRef.createElement('div');
    row.className = Css.Entry;

    const head = this.#documentRef.createElement('div');
    head.className = Css.EntryHead;
    const title = this.#documentRef.createElement('span');
    title.className = Css.EntryTitle;
    title.textContent = LorebookSection.kindLabel(entry.kind, entry.aboutName);
    const pills = this.#documentRef.createElement('div');
    pills.className = Css.Pills;
    const authorPill = this.#documentRef.createElement('span');
    authorPill.className = Css.Pill;
    authorPill.textContent = LorebookSection.#AuthorLabels[entry.author];
    pills.append(authorPill);
    if (!isRetired && entry.needsReview) {
      const reviewPill = this.#documentRef.createElement('span');
      reviewPill.className = Css.PillWarning;
      reviewPill.textContent = Text.NeedsReview;
      pills.append(reviewPill);
    }
    head.append(title, pills);
    row.append(head);

    const editor = this.#editor;
    const isEditing = !isRetired && editor !== null && editor.entryId === entry.id;
    if (isEditing) {
      const editorElement = this.#documentRef.createElement('div');
      editorElement.className = Css.Editor;
      const input = this.#documentRef.createElement('input');
      input.id = `${Ids.TextPrefix}${entry.id}`;
      input.type = 'text';
      input.className = Css.FieldControl;
      input.value = editor.text;
      input.disabled = editor.busy;
      input.required = true;
      input.setAttribute(LorebookSection.#AriaRequired, LorebookSection.#AriaTrue);
      input.addEventListener('input', () => {
        editor.text = input.value;
      });
      input.addEventListener('keydown', (event) => {
        if (event.key === LorebookSection.#EnterKey) {
          event.preventDefault();
          this.#submitEdit(entry, input.id);
        }
      });
      const editorActions = this.#documentRef.createElement('div');
      editorActions.className = Css.Actions;
      editorActions.append(
        this.#buildButton(Text.Cancel, {
          id: `${Ids.CancelPrefix}${entry.id}`,
          disabled: editor.busy,
          onClick: () => {
            this.#editor = null;
            this.#clearAlert(`${LorebookSection.#AlertSource.EditorPrefix}${entry.id}`);
            this.#requestRender(`${Ids.EditPrefix}${entry.id}`, LorebookSection.#TakeFocus);
          },
        }),
        this.#buildButton(Text.Save, {
          id: `${Ids.SavePrefix}${entry.id}`,
          variant: Variant.Primary,
          busy: editor.busy,
          busyLabel: Text.Saving,
          onClick: () => this.#submitEdit(entry, `${Ids.SavePrefix}${entry.id}`),
        }),
      );
      editorElement.append(this.#buildField(Text.TextLabel, input), editorActions);
      row.append(editorElement);
    } else {
      const copy = this.#documentRef.createElement('p');
      copy.className = Css.EntryText;
      copy.textContent = entry.text;
      row.append(copy);
    }

    if (!isRetired && entry.kind === KindValue.Direction) {
      row.append(this.#buildNote(Text.DirectionNote));
    }
    if (isEditing) {
      return row;
    }

    const rowAction = this.#rowBusy.get(entry.id);
    const isRowBusy = rowAction !== undefined;
    const actions = this.#documentRef.createElement('div');
    actions.className = Css.Actions;
    if (isRetired) {
      actions.append(
        this.#buildButton(Text.Restore, {
          id: `${Ids.RestorePrefix}${entry.id}`,
          busy: rowAction === RowAction.Restore,
          busyLabel: Text.Restoring,
          disabled: isRowBusy,
          onClick: () => this.#moveEntry(entry, {
            request: () => this.#api.restoreCardEntry(this.#campaignId, this.#characterId, entry.id),
            fromKey: ListKey.Retired,
            toKey: ListKey.Current,
            buttonId: `${Ids.RestorePrefix}${entry.id}`,
          }),
        }),
      );
      row.append(actions);
      return row;
    }

    const history = this.#histories.get(entry.id);
    const isEditSaving = editor !== null && editor.busy;
    actions.append(
      this.#buildButton(Text.Edit, {
        id: `${Ids.EditPrefix}${entry.id}`,
        disabled: isRowBusy || isEditSaving,
        onClick: () => {
          if (this.#rowBusy.has(entry.id) || isEditSaving) {
            return;
          }
          if (this.#editor !== null) {
            this.#clearAlert(`${LorebookSection.#AlertSource.EditorPrefix}${this.#editor.entryId}`);
          }
          this.#editor = {
            entryId: entry.id,
            text: entry.text,
            initialText: entry.text,
            busy: false,
          };
          this.#requestRender(`${Ids.TextPrefix}${entry.id}`, LorebookSection.#TakeFocus);
        },
      }),
      this.#buildButton(Text.Remove, {
        id: `${Ids.RemovePrefix}${entry.id}`,
        busy: rowAction === RowAction.Remove,
        busyLabel: Text.Removing,
        disabled: isRowBusy,
        onClick: () => this.#moveEntry(entry, {
          request: () => this.#api.retireCardEntry(this.#campaignId, this.#characterId, entry.id),
          fromKey: ListKey.Current,
          toKey: ListKey.Retired,
          buttonId: `${Ids.RemovePrefix}${entry.id}`,
        }),
      }),
    );
    if (entry.hasHistory) {
      actions.append(
        this.#buildButton(Text.History, {
          id: `${Ids.HistoryPrefix}${entry.id}`,
          busy: history !== undefined && history.busy && !history.loaded,
          busyLabel: Text.Working,
          disabled: isRowBusy,
          onClick: async () => {
            const existing = this.#histories.get(entry.id);
            if (existing !== undefined) {
              if (existing.loaded) {
                this.#histories.delete(entry.id);
                this.#clearAlert(`${LorebookSection.#AlertSource.HistoryPrefix}${entry.id}`);
                this.#requestRender(`${Ids.HistoryPrefix}${entry.id}`);
              }
              return;
            }
            const historyState = { items: [], total: 0, nextCursor: null, busy: false, loaded: false };
            this.#histories.set(entry.id, historyState);
            await this.#loadHistoryPage(entry.id, historyState);
          },
        }),
      );
    }
    row.append(actions);

    if (history !== undefined && history.loaded) {
      const panel = this.#documentRef.createElement('div');
      panel.className = Css.History;
      for (const version of history.items) {
        const item = this.#documentRef.createElement('div');
        item.className = Css.HistoryItem;
        const versionText = this.#documentRef.createElement('p');
        versionText.className = Css.EntryText;
        versionText.textContent = version.text;
        const versionPills = this.#documentRef.createElement('div');
        versionPills.className = Css.Pills;
        const versionAuthor = this.#documentRef.createElement('span');
        versionAuthor.className = Css.Pill;
        versionAuthor.textContent = LorebookSection.#AuthorLabels[version.author];
        const versionDate = this.#documentRef.createElement('span');
        versionDate.className = Css.Note;
        const versionMoment = new Date(version.createdAt);
        versionDate.textContent = LorebookSection.#Format.day(
          versionMoment.getFullYear(),
          LorebookSection.#padDatePart(versionMoment.getMonth() + 1),
          LorebookSection.#padDatePart(versionMoment.getDate()),
        );
        versionPills.append(versionAuthor, versionDate);
        item.append(versionText, versionPills);
        panel.append(item);
      }
      if (history.total === 0) {
        panel.append(this.#buildNote(Text.EmptyHistory));
      }
      panel.append(
        this.#buildPager({
          shown: history.items.length,
          total: history.total,
          hasMore: history.nextCursor !== null,
          busy: history.busy,
          buttonId: `${Ids.HistoryMorePrefix}${entry.id}`,
          onLoadMore: async () => {
            if (!history.busy) {
              await this.#loadHistoryPage(entry.id, history);
            }
          },
        }),
      );
      row.append(panel);
    }
    return row;
  }
}
