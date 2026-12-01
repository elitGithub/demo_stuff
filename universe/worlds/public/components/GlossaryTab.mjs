export class GlossaryTab {
  static #Empty = '';
  static #CommaSeparator = ',';
  static #JoinSeparator = ', ';
  static #MaxQueryLength = 100;
  static #MaxTermLength = 120;
  static #MaxAliases = 20;
  static #MaxDefinitionLength = 1000;
  static #DefinitionRows = 3;
  static #EmptyPage = Object.freeze({
    items: Object.freeze([]),
    total: 0,
    nextCursor: null,
  });

  static #ControlCharPattern = /\p{Cc}/u;
  static #ForbiddenPattern = /[\p{Cc}<>]/u;

  static #Ids = Object.freeze({
    SearchInput: 'glossary-search-input',
    AddToggle: 'glossary-add-toggle',
    AddForm: 'glossary-add-form',
    AddTerm: 'glossary-add-term',
    AddAliases: 'glossary-add-aliases',
    AddDefinition: 'glossary-add-definition',
    AddAlways: 'glossary-add-always',
    EditFormPrefix: 'glossary-edit-form-',
    EditTermPrefix: 'glossary-edit-term-',
    EditAliasesPrefix: 'glossary-edit-aliases-',
    EditDefinitionPrefix: 'glossary-edit-definition-',
    EditAlwaysPrefix: 'glossary-edit-always-',
    CardPrefix: 'glossary-card-',
    EditButtonPrefix: 'glossary-edit-',
    DeleteButtonPrefix: 'glossary-delete-',
    LoadMore: 'glossary-load-more',
  });

  static #Css = Object.freeze({
    Section: 'inspector-section',
    Header: 'section-header',
    Title: 'section-title',
    SplitRow: 'action-row-split',
    FieldGroup: 'field-group',
    FieldLabel: 'field-label',
    FieldControl: 'field-control',
    RequiredMarker: 'required-marker',
    CheckboxRow: 'checkbox-row',
    FormBox: 'lorebook-form',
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
    AlertDanger: 'inline-alert is-danger',
    PillDefault: 'tag-pill',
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
  });

  static #Text = Object.freeze({
    Title: 'Glossary',
    AddEntry: 'Add Entry',
    SearchPlaceholder: 'Search term, alias, or definition...',
    Search: 'Search',
    Clear: 'Clear',
    Loading: 'Loading...',
    LoadingList: 'Loading glossary...',
    EmptyAll: 'No glossary entries yet.',
    EmptyFiltered: 'No glossary entries match your search.',
    TermLabel: 'Term',
    TermPlaceholder: 'Canon term (e.g. Second Age)',
    AliasesLabel: 'Aliases (comma-separated)',
    AliasesPlaceholder: 'Optional comma-separated aliases',
    DefinitionLabel: 'Definition',
    DefinitionPlaceholder: 'Canonical meaning or lore rule',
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
  });

  static #Errors = Object.freeze({
    Options: 'GlossaryTab options must be a plain object.',
    DocumentRef: 'documentRef must be an object or null.',
    Callbacks: 'callbacks must be an object.',
    RequestRender: 'requestRender must be a function.',
    QueryTooLong: `Search text must be ${GlossaryTab.#MaxQueryLength} characters or fewer.`,
    QueryControlChar: 'Search text must not contain control characters.',
    TermRequired: 'Term is required.',
    TermTooLong: `Term must be at most ${GlossaryTab.#MaxTermLength} characters.`,
    TermForbidden: 'Term must not contain <, >, or control characters.',
    AliasTooLong: `Each alias must be at most ${GlossaryTab.#MaxTermLength} characters.`,
    AliasForbidden: 'Aliases must not contain <, >, or control characters.',
    TooManyAliases: `Aliases must contain at most ${GlossaryTab.#MaxAliases} items.`,
    DefinitionRequired: 'Definition is required.',
    DefinitionTooLong: `Definition must be at most ${GlossaryTab.#MaxDefinitionLength} characters.`,
    DefinitionForbidden: 'Definition must not contain <, >, or control characters.',
  });

  static #Attribute = Object.freeze({
    Role: 'role',
    Alert: 'alert',
    AriaRequired: 'aria-required',
    AriaLabel: 'aria-label',
    AriaHidden: 'aria-hidden',
    For: 'for',
    True: 'true',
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
  #campaignVersion = 0;
  #query = GlossaryTab.#Empty;
  #queryDraft = GlossaryTab.#Empty;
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

  /**
   * @returns {{term: string, aliasesText: string, definition: string, alwaysActive: boolean}}
   */
  static #emptyDraft() {
    return {
      term: GlossaryTab.#Empty,
      aliasesText: GlossaryTab.#Empty,
      definition: GlossaryTab.#Empty,
      alwaysActive: false,
    };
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
   * @returns {void}
   */
  setCampaign(campaignId) {
    if (campaignId === this.#campaignId) {
      return;
    }
    this.#campaignVersion += 1;
    this.#campaignId = campaignId;
    this.#query = GlossaryTab.#Empty;
    this.#queryDraft = GlossaryTab.#Empty;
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
    this.#requestRender();
  }

  /**
   * @param {{items: Array<object>, total: number, nextCursor: string | null}} page
   * @param {{append?: boolean, query?: string}} [options]
   * @returns {void}
   */
  setPage(page, { append = false, query = this.#query } = {}) {
    const incomingItems = Array.isArray(page.items) ? page.items : [];
    const items = append ? [...this.#page.items, ...incomingItems] : [...incomingItems];
    const total = Number.isInteger(page.total) ? page.total : items.length;
    const nextCursor = page.nextCursor;
    this.#query = query;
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
   * @returns {string}
   */
  getQuery() {
    return this.#query;
  }

  /**
   * @returns {HTMLElement}
   */
  build() {
    const section = this.#documentRef.createElement('section');
    section.className = GlossaryTab.#Css.Section;

    const header = this.#documentRef.createElement('div');
    header.className = GlossaryTab.#Css.Header;
    const title = this.#documentRef.createElement('h3');
    title.className = GlossaryTab.#Css.Title;
    title.textContent = this.#loaded
      ? GlossaryTab.#Format.countedTitle(GlossaryTab.#Text.Title, this.#page.total)
      : GlossaryTab.#Text.Title;
    header.append(title);

    if (!this.#addOpen) {
      header.append(
        this.#buildButton(GlossaryTab.#Text.AddEntry, {
          id: GlossaryTab.#Ids.AddToggle,
          variant: GlossaryTab.#Variant.Primary,
          compact: true,
          onClick: () => {
            this.#addOpen = true;
            this.#addDraft = GlossaryTab.#emptyDraft();
            this.#addError = GlossaryTab.#Empty;
            this.#editingId = null;
            this.#requestRender(GlossaryTab.#Ids.AddTerm);
          },
        }),
      );
    }
    section.append(header);

    const searchForm = this.#documentRef.createElement('form');
    searchForm.className = GlossaryTab.#Css.SplitRow;
    const searchInput = this.#documentRef.createElement('input');
    searchInput.id = GlossaryTab.#Ids.SearchInput;
    searchInput.type = 'search';
    searchInput.className = GlossaryTab.#Css.FieldControl;
    searchInput.maxLength = GlossaryTab.#MaxQueryLength;
    searchInput.placeholder = GlossaryTab.#Text.SearchPlaceholder;
    searchInput.setAttribute(GlossaryTab.#Attribute.AriaLabel, GlossaryTab.#Text.SearchPlaceholder);
    searchInput.value = this.#queryDraft;
    searchInput.disabled = this.#loading;
    searchInput.addEventListener(GlossaryTab.#Event.Input, () => {
      this.#queryDraft = searchInput.value;
    });

    searchForm.append(
      searchInput,
      this.#buildButton(GlossaryTab.#Text.Search, {
        variant: GlossaryTab.#Variant.Secondary,
        compact: true,
        type: 'submit',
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
            await this.#runSearch(GlossaryTab.#Empty);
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
      await this.#runSearch(this.#queryDraft.trim());
    });
    section.append(searchForm);

    if (this.#error.length > 0) {
      section.append(this.#buildAlert(this.#error, GlossaryTab.#Css.AlertDanger, true));
    }

    if (this.#addOpen) {
      section.append(
        this.#buildEntryForm({
          formId: GlossaryTab.#Ids.AddForm,
          formClass: GlossaryTab.#Css.FormBox,
          termId: GlossaryTab.#Ids.AddTerm,
          aliasesId: GlossaryTab.#Ids.AddAliases,
          definitionId: GlossaryTab.#Ids.AddDefinition,
          alwaysId: GlossaryTab.#Ids.AddAlways,
          draft: this.#addDraft,
          busy: this.#addSaving,
          error: this.#addError,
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
              this.#addError = saveError instanceof Error ? saveError.message : String(saveError);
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
      return section;
    }

    if (this.#page.items.length === 0) {
      const emptyMessage = this.#query.length > 0
        ? GlossaryTab.#Text.EmptyFiltered
        : GlossaryTab.#Text.EmptyAll;
      section.append(this.#buildAlert(emptyMessage, GlossaryTab.#Css.AlertInfo, false));
    } else {
      const list = this.#documentRef.createElement('div');
      list.className = GlossaryTab.#Css.List;

      for (const entry of this.#page.items) {
        const card = this.#documentRef.createElement('div');
        card.id = `${GlossaryTab.#Ids.CardPrefix}${entry.id}`;
        card.className = GlossaryTab.#Css.Card;

        if (this.#editingId === entry.id) {
          card.append(
            this.#buildEntryForm({
              formId: `${GlossaryTab.#Ids.EditFormPrefix}${entry.id}`,
              formClass: GlossaryTab.#Css.InlineEditor,
              termId: `${GlossaryTab.#Ids.EditTermPrefix}${entry.id}`,
              aliasesId: `${GlossaryTab.#Ids.EditAliasesPrefix}${entry.id}`,
              definitionId: `${GlossaryTab.#Ids.EditDefinitionPrefix}${entry.id}`,
              alwaysId: `${GlossaryTab.#Ids.EditAlwaysPrefix}${entry.id}`,
              draft: this.#editDraft,
              busy: this.#editSaving,
              error: this.#editError,
              onCancel: () => {
                this.#editingId = null;
                this.#editDraft = GlossaryTab.#emptyDraft();
                this.#editError = GlossaryTab.#Empty;
                this.#requestRender(`${GlossaryTab.#Ids.EditButtonPrefix}${entry.id}`);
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
                  this.#editError = saveError instanceof Error ? saveError.message : String(saveError);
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
          const headRow = this.#documentRef.createElement('div');
          headRow.className = GlossaryTab.#Css.CardRow;
          const termTitle = this.#documentRef.createElement('span');
          termTitle.className = GlossaryTab.#Css.CardTitle;
          termTitle.textContent = entry.term;
          const badge = this.#documentRef.createElement('span');
          badge.className = entry.alwaysActive ? GlossaryTab.#Css.PillSuccess : GlossaryTab.#Css.PillDefault;
          badge.textContent = entry.alwaysActive
            ? GlossaryTab.#Text.AlwaysBadge
            : GlossaryTab.#Text.OnMentionBadge;
          headRow.append(termTitle, badge);
          card.append(headRow);

          if (Array.isArray(entry.aliases) && entry.aliases.length > 0) {
            card.append(this.#buildMeta(`${GlossaryTab.#Text.AliasesPrefix}${entry.aliases.join(GlossaryTab.#JoinSeparator)}`));
          }

          const definitionCopy = this.#documentRef.createElement('p');
          definitionCopy.className = GlossaryTab.#Css.Copy;
          definitionCopy.textContent = entry.definition;
          card.append(definitionCopy);

          const actions = this.#documentRef.createElement('div');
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
                  aliasesText: Array.isArray(entry.aliases) ? entry.aliases.join(GlossaryTab.#JoinSeparator) : GlossaryTab.#Empty,
                  definition: entry.definition,
                  alwaysActive: Boolean(entry.alwaysActive),
                };
                this.#editError = GlossaryTab.#Empty;
                this.#addOpen = false;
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
      const pager = this.#documentRef.createElement('div');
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
                this.#error = loadError instanceof Error ? loadError.message : String(loadError);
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

    return section;
  }

  /**
   * @param {string} nextQuery
   * @returns {Promise<void>}
   */
  async #runSearch(nextQuery) {
    const version = this.#campaignVersion;
    this.#loading = true;
    this.#error = GlossaryTab.#Empty;
    this.#requestRender(GlossaryTab.#Ids.SearchInput);
    try {
      await this.#callbacks[GlossaryTab.#Callback.Load]({
        query: nextQuery,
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
      this.#error = searchError instanceof Error ? searchError.message : String(searchError);
    } finally {
      if (version === this.#campaignVersion) {
        this.#loading = false;
        this.#requestRender(GlossaryTab.#Ids.SearchInput);
      }
    }
  }

  /**
   * @param {{formId: string, formClass: string, termId: string, aliasesId: string, definitionId: string, alwaysId: string, draft: {term: string, aliasesText: string, definition: string, alwaysActive: boolean}, busy: boolean, error: string, onCancel: () => void, onSubmit: () => Promise<void>}} options
   * @returns {HTMLFormElement}
   */
  #buildEntryForm({
    formId,
    formClass,
    termId,
    aliasesId,
    definitionId,
    alwaysId,
    draft,
    busy,
    error,
    onCancel,
    onSubmit,
  }) {
    const form = this.#documentRef.createElement('form');
    form.id = formId;
    form.className = formClass;
    form.noValidate = true;

    const termInput = this.#documentRef.createElement('input');
    termInput.id = termId;
    termInput.type = 'text';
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

    const aliasesInput = this.#documentRef.createElement('input');
    aliasesInput.id = aliasesId;
    aliasesInput.type = 'text';
    aliasesInput.className = GlossaryTab.#Css.FieldControl;
    aliasesInput.placeholder = GlossaryTab.#Text.AliasesPlaceholder;
    aliasesInput.value = draft.aliasesText;
    aliasesInput.disabled = busy;
    aliasesInput.addEventListener(GlossaryTab.#Event.Input, () => {
      draft.aliasesText = aliasesInput.value;
    });
    form.append(this.#buildField(GlossaryTab.#Text.AliasesLabel, aliasesInput));

    const definitionArea = this.#documentRef.createElement('textarea');
    definitionArea.id = definitionId;
    definitionArea.className = GlossaryTab.#Css.FieldControl;
    definitionArea.rows = GlossaryTab.#DefinitionRows;
    definitionArea.required = true;
    definitionArea.setAttribute(GlossaryTab.#Attribute.AriaRequired, GlossaryTab.#Attribute.True);
    definitionArea.maxLength = GlossaryTab.#MaxDefinitionLength;
    definitionArea.placeholder = GlossaryTab.#Text.DefinitionPlaceholder;
    definitionArea.value = draft.definition;
    definitionArea.disabled = busy;
    definitionArea.addEventListener(GlossaryTab.#Event.Input, () => {
      draft.definition = definitionArea.value;
    });
    form.append(this.#buildField(GlossaryTab.#Text.DefinitionLabel, definitionArea, { required: true }));

    const alwaysRow = this.#documentRef.createElement('label');
    alwaysRow.className = GlossaryTab.#Css.CheckboxRow;
    const alwaysCheck = this.#documentRef.createElement('input');
    alwaysCheck.id = alwaysId;
    alwaysCheck.type = 'checkbox';
    alwaysCheck.checked = draft.alwaysActive;
    alwaysCheck.disabled = busy;
    alwaysCheck.addEventListener(GlossaryTab.#Event.Change, () => {
      draft.alwaysActive = alwaysCheck.checked;
    });
    const alwaysLabel = this.#documentRef.createElement('span');
    alwaysLabel.textContent = GlossaryTab.#Text.AlwaysLabel;
    alwaysRow.append(alwaysCheck, alwaysLabel);
    form.append(alwaysRow);

    if (error.length > 0) {
      form.append(this.#buildAlert(error, GlossaryTab.#Css.AlertDanger, true));
    }

    const actions = this.#documentRef.createElement('div');
    actions.className = GlossaryTab.#Css.Actions;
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
        type: 'submit',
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
   * @param {{term: string, aliasesText: string, definition: string, alwaysActive: boolean}} draft
   * @returns {{payload: {term: string, aliases: Array<string>, definition: string, alwaysActive: boolean} | null, error: string | null}}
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

    if (GlossaryTab.#ForbiddenPattern.test(draft.definition)) {
      return { payload: null, error: GlossaryTab.#Errors.DefinitionForbidden };
    }
    const definition = draft.definition.trim();
    if (definition.length === 0) {
      return { payload: null, error: GlossaryTab.#Errors.DefinitionRequired };
    }
    if (Array.from(definition).length > GlossaryTab.#MaxDefinitionLength) {
      return { payload: null, error: GlossaryTab.#Errors.DefinitionTooLong };
    }

    return {
      payload: {
        term,
        aliases,
        definition,
        alwaysActive: Boolean(draft.alwaysActive),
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
    const group = this.#documentRef.createElement('div');
    group.className = GlossaryTab.#Css.FieldGroup;
    const label = this.#documentRef.createElement('label');
    label.className = GlossaryTab.#Css.FieldLabel;
    if (typeof controlElement.id === 'string' && controlElement.id.length > 0) {
      label.setAttribute(GlossaryTab.#Attribute.For, controlElement.id);
    }
    label.textContent = labelText;
    if (required) {
      const marker = this.#documentRef.createElement('span');
      marker.className = GlossaryTab.#Css.RequiredMarker;
      marker.setAttribute(GlossaryTab.#Attribute.AriaHidden, GlossaryTab.#Attribute.True);
      marker.textContent = '*';
      label.append(marker);
    }
    group.append(label, controlElement);
    return group;
  }

  /**
   * @param {string} text
   * @returns {HTMLElement}
   */
  #buildMeta(text) {
    const meta = this.#documentRef.createElement('div');
    meta.className = GlossaryTab.#Css.Meta;
    meta.textContent = text;
    return meta;
  }

  /**
   * @param {string} text
   * @param {string} className
   * @param {boolean} isAlertRole
   * @returns {HTMLElement}
   */
  #buildAlert(text, className, isAlertRole) {
    const box = this.#documentRef.createElement('div');
    box.className = className;
    if (isAlertRole) {
      box.setAttribute(GlossaryTab.#Attribute.Role, GlossaryTab.#Attribute.Alert);
    }
    box.textContent = text;
    return box;
  }

  /**
   * @param {string} label
   * @param {{id?: string, variant?: string, compact?: boolean, type?: 'button' | 'submit', busy?: boolean, busyLabel?: string, disabled?: boolean, onClick?: (() => void | Promise<void>) | null}} [options]
   * @returns {HTMLButtonElement}
   */
  #buildButton(
    label,
    {
      id = GlossaryTab.#Empty,
      variant = GlossaryTab.#Variant.Secondary,
      compact = false,
      type = 'button',
      busy = false,
      busyLabel = GlossaryTab.#Text.Loading,
      disabled = false,
      onClick = null,
    } = {},
  ) {
    const button = this.#documentRef.createElement('button');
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
    button.className = classes.join(' ');
    button.disabled = busy || disabled;
    button.textContent = busy ? busyLabel : label;
    if (typeof onClick === 'function') {
      button.addEventListener(GlossaryTab.#Event.Click, onClick);
    }
    return button;
  }
}
