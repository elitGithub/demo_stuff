import { AlertBanner } from './AlertBanner.mjs';
import { ErrorText } from './ErrorText.mjs';
import { FocusKeeper } from './FocusKeeper.mjs';
import { WorldTemplateEditor } from './WorldTemplateEditor.mjs';

export class LibraryView {
  static Tab = Object.freeze({
    WorldTemplates: 'world_templates',
    PlayerPersonas: 'player_personas',
    CastCards: 'cast_cards',
  });

  static Settings = Object.freeze({
    Empty: '',
    Space: ' ',
    Zero: 0,
    One: 1,
    PageLimit: 25,
    CountProbeLimit: 1,
    DefaultSearchDebounceMs: 250,
    MaxQueryLength: 100,
    AbortErrorName: 'AbortError',
    ScrollSelector: '.library-shell',
    RolePlayer: 'player',
    RoleCast: 'cast',
    TierMain: 'main',
    DefaultAvatarToken: 'slate',
    DefaultInitials: 'CH',
    AvatarClassPrefix: 'avatar-',
    ValidAvatarTokens: new Set(['sage', 'rose', 'amber', 'slate', 'plum', 'teal', 'indigo', 'coral', 'player']),
    ControlCharPattern: /\p{Cc}/u,
    WhitespacePattern: /\s+/,
    ValueType: Object.freeze({
      String: 'string',
      Object: 'object',
      Function: 'function',
      Number: 'number',
      Undefined: 'undefined',
    }),
    Mode: Object.freeze({
      List: 'list',
      WorldEditor: 'world_editor',
    }),
    TabDefs: Object.freeze([
      Object.freeze({ id: LibraryView.Tab.WorldTemplates, label: 'World Templates' }),
      Object.freeze({ id: LibraryView.Tab.PlayerPersonas, label: 'Player Personas' }),
      Object.freeze({ id: LibraryView.Tab.CastCards, label: 'Cast Cards' }),
    ]),
    BannerLevel: Object.freeze({
      Info: 'info',
      Success: 'success',
      Warning: 'warning',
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
      Header: 'header',
      Nav: 'nav',
      HeadingTwo: 'h2',
      HeadingThree: 'h3',
      Paragraph: 'p',
      Span: 'span',
      Img: 'img',
      Input: 'input',
      Button: 'button',
      Article: 'article',
    }),
    InputType: Object.freeze({
      Search: 'search',
      Button: 'button',
    }),
    Event: Object.freeze({
      Click: 'click',
      Input: 'input',
    }),
    Attr: Object.freeze({
      Role: 'role',
      Tablist: 'tablist',
      Tab: 'tab',
      AriaSelected: 'aria-selected',
      AriaLabel: 'aria-label',
      True: 'true',
      False: 'false',
      Alt: 'alt',
    }),
    Ids: Object.freeze({
      Shell: 'library-shell',
      TabPrefix: 'library-tab-',
      SearchInput: 'library-search-input',
      SearchClearBtn: 'library-search-clear-btn',
      RestoreStartersBtn: 'library-restore-starters-btn',
      NewBtn: 'library-new-btn',
      LoadMoreBtn: 'library-load-more-btn',
      CardPrefix: 'library-card-',
      EditPrefix: 'library-edit-',
      DuplicatePrefix: 'library-dup-',
      DeletePrefix: 'library-del-',
    }),
    Css: Object.freeze({
      Shell: 'library-shell',
      Header: 'library-header',
      Title: 'library-title',
      Tabs: 'library-tabs',
      TabBtn: 'library-tab-btn',
      TabBtnActive: 'library-tab-btn is-active',
      Toolbar: 'library-toolbar',
      SearchWrap: 'library-search-wrap',
      ToolbarActions: 'library-toolbar-actions',
      FieldControl: 'field-control',
      Grid: 'library-grid',
      Card: 'library-card',
      CardHeader: 'library-card-header',
      CardIdentity: 'library-card-identity',
      CardTitle: 'library-card-title',
      CardSubtitle: 'item-meta',
      CardCopy: 'item-copy library-card-copy',
      CardTags: 'library-card-tags',
      CardMeta: 'item-meta',
      CardActions: 'action-row-end',
      AvatarWrap: 'cast-avatar',
      AvatarImg: 'cast-avatar-img',
      AvatarBadge: 'cast-avatar-badge',
      Footer: 'pager-footer',
      PillDefault: 'tag-pill',
      PillSuccess: 'tag-pill is-success',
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
      Loading: 'is-loading',
    }),
    Text: Object.freeze({
      Heading: 'Library',
      TabsAriaLabel: 'Library categories',
      SearchPlaceholder: 'Search library...',
      SearchAriaLabel: 'Search library items',
      Clear: 'Clear',
      RestoreStarters: 'Restore starters',
      RestoringStarters: 'Restoring...',
      NewButton: '+ New',
      Loading: 'Loading...',
      LoadingItems: 'Loading library items...',
      EmptyWorld: 'No world templates found.',
      EmptyPlayer: 'No player personas found.',
      EmptyCast: 'No cast cards found.',
      StarterBadge: 'Starter',
      EncounterDefaultsBadge: 'Encounter defaults',
      RuleDefaultsBadge: 'Rule overrides',
      TierMainLabel: 'Main',
      TierRecurringLabel: 'Recurring',
      Edit: 'Edit',
      Opening: 'Opening...',
      Duplicate: 'Duplicate',
      Duplicating: 'Duplicating...',
      Delete: 'Delete',
      LoadMore: 'Load more',
      CountOpen: ' (',
      CountClose: ')',
      DotSep: ' · ',
      AtPrefix: '@',
      SlugOpen: ' (',
      SlugClose: ')',
      VariableSingular: ' variable',
      VariablePlural: ' variables',
      EntrySingular: ' entry',
      EntryPlural: ' entries',
      LorebookSingular: ' lorebook entry',
      LorebookPlural: ' lorebook entries',
      ShowingPrefix: 'Showing ',
      ShowingMiddle: ' of ',
      RestoredPrefix: 'Restored ',
      RestoredSingular: ' starter template',
      RestoredPlural: ' starter templates',
      SkippedPrefix: ' (',
      SkippedSuffix: ' already present)',
      Period: '.',
      ResetStartersTitle: 'Reset starter templates?',
      ResetStartersMessage: 'All starter templates are already present. Reset existing starter templates back to their original defaults?',
      ResetStartersConfirm: 'Reset Starters',
      ResetStartersBusy: 'Resetting...',
      ResetStartersDonePrefix: 'Reset ',
      ResetStartersDoneSuffix: ' to defaults.',
      DuplicatedWorldSuccess: 'World template duplicated.',
      DuplicatedCharacterSuccess: 'Character template duplicated.',
      DeletedWorldSuccess: 'World template deleted.',
      DeletedCharacterSuccess: 'Character template deleted.',
      DeleteWorldTitle: 'Delete world template?',
      DeleteWorldMsgPrefix: 'Permanently delete "',
      DeleteWorldMsgSuffix: '"? Existing campaigns will not be affected.',
      DeleteCharacterTitle: 'Delete character template?',
      DeleteCharacterMsgPrefix: 'Permanently delete "',
      DeleteCharacterMsgSuffix: '"? Campaign characters created from this template will remain untouched.',
      DeleteConfirm: 'Delete Template',
      DeleteBusy: 'Deleting...',
      CharacterTemplateNotFound: 'Character template could not be found.',
      TemplateNotFound: 'World template could not be found.',
    }),
    Errors: Object.freeze({
      Options: 'LibraryView options must be a plain object.',
      UnknownOptionPrefix: 'Unknown LibraryView option: ',
      OnOpenCharacterEditorInvalid: 'LibraryView onOpenCharacterEditor must be a function or null.',
      Container: 'LibraryView container element is required.',
      Api: 'LibraryView api instance is required.',
      ConfirmModal: 'LibraryView confirmModal instance is required.',
      QueryTooLong: 'Search text must be 100 characters or fewer.',
      QueryControlChar: 'Search text must not contain control characters.',
    }),
  });

  static #AllowedOptionKeys = Object.freeze(new Set([
    'container',
    'documentRef',
    'api',
    'confirmModal',
    'onOpenCharacterEditor',
    'searchDebounceMs',
    'successAutoDismissMs',
  ]));

  #container;
  #documentRef;
  #api;
  #confirmModal;
  #searchDebounceMs;
  #successAutoDismissMs;

  #activeTab = LibraryView.Tab.WorldTemplates;
  #mode = LibraryView.Settings.Mode.List;
  #searchQuery = LibraryView.Settings.Empty;
  #searchTimer = null;
  #pages;
  #totals;
  #loading = false;
  #loadingMore = false;
  #restoring = false;
  #busyItemId = null;
  #openingItemId = null;
  #banner = null;
  #bannerAutoDismissCancel = null;
  #listAbort = null;
  #listSeq = LibraryView.Settings.Zero;
  #countAbort = null;
  #openSeq = LibraryView.Settings.Zero;
  #restoreSeq = LibraryView.Settings.Zero;
  #editAbort = null;
  #restoreAbort = null;
  #isOpen = false;
  #worldEditor;
  #onOpenCharacterEditor;
  #destroyed = false;

  /**
   * @param {{container: HTMLElement, documentRef?: Document | null, api: object, confirmModal: object, onOpenCharacterEditor?: ((options: {template: object | null, defaultRole: string}) => void) | null, searchDebounceMs?: number, successAutoDismissMs?: number}} [options]
   * @throws {TypeError}
   */
  constructor(options = {}) {
    const settings = LibraryView.Settings;
    if (options === null || typeof options !== settings.ValueType.Object || Array.isArray(options)) {
      throw new TypeError(settings.Errors.Options);
    }
    const prototype = Object.getPrototypeOf(options);
    if (prototype !== Object.prototype && prototype !== null) {
      throw new TypeError(settings.Errors.Options);
    }
    for (const optionKey of Reflect.ownKeys(options)) {
      if (!LibraryView.#AllowedOptionKeys.has(optionKey)) {
        throw new TypeError(`${settings.Errors.UnknownOptionPrefix}${String(optionKey)}`);
      }
    }
    const {
      container,
      documentRef = null,
      api,
      confirmModal,
      onOpenCharacterEditor = null,
      searchDebounceMs = settings.DefaultSearchDebounceMs,
      successAutoDismissMs = AlertBanner.DefaultSuccessAutoDismissMs,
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
    if (
      onOpenCharacterEditor !== null &&
      typeof onOpenCharacterEditor !== settings.ValueType.Function
    ) {
      throw new TypeError(settings.Errors.OnOpenCharacterEditorInvalid);
    }

    this.#container = container;
    this.#documentRef = documentRef ?? (typeof document !== settings.ValueType.Undefined ? document : null);
    this.#api = api;
    this.#confirmModal = confirmModal;
    this.#onOpenCharacterEditor = onOpenCharacterEditor;
    this.#searchDebounceMs = typeof searchDebounceMs === settings.ValueType.Number && searchDebounceMs >= settings.Zero
      ? searchDebounceMs
      : settings.DefaultSearchDebounceMs;
    this.#successAutoDismissMs = successAutoDismissMs;

    this.#pages = {
      [LibraryView.Tab.WorldTemplates]: { items: [], total: settings.Zero, nextCursor: null, loaded: false },
      [LibraryView.Tab.PlayerPersonas]: { items: [], total: settings.Zero, nextCursor: null, loaded: false },
      [LibraryView.Tab.CastCards]: { items: [], total: settings.Zero, nextCursor: null, loaded: false },
    };
    this.#totals = {
      [LibraryView.Tab.WorldTemplates]: null,
      [LibraryView.Tab.PlayerPersonas]: null,
      [LibraryView.Tab.CastCards]: null,
    };

    this.#worldEditor = new WorldTemplateEditor({
      container: this.#container,
      documentRef: this.#documentRef,
      api: this.#api,
      confirmModal: this.#confirmModal,
      successAutoDismissMs: this.#successAutoDismissMs,
      onBack: () => {
        this.#mode = settings.Mode.List;
        this.#render();
        void this.#loadActiveTab({ append: false });
      },
      onSaved: async () => {
        await this.#refreshTabCounts();
      },
      onDuplicated: async () => {
        await this.#refreshTabCounts();
      },
      onDeleted: async () => {
        this.#mode = settings.Mode.List;
        this.#setBanner(settings.Text.DeletedWorldSuccess, settings.BannerLevel.Success);
        this.#render();
        await Promise.all([
          this.#loadActiveTab({ append: false }),
          this.#refreshTabCounts(),
        ]);
      },
    });
  }

  /**
   * @param {{tab?: string | null, templateId?: string | null, characterTemplateId?: string | null}} [options]
   * @returns {Promise<void>}
   */
  async open({ tab = null, templateId = null, characterTemplateId = null } = {}) {
    const settings = LibraryView.Settings;
    if (this.#destroyed) {
      return;
    }
    this.#isOpen = true;
    this.#clearSearchTimer();
    this.#clearBanner();
    this.#openSeq += settings.One;
    this.#restoreSeq += settings.One;
    this.#abortController(this.#editAbort);
    this.#editAbort = null;
    this.#abortController(this.#restoreAbort);
    this.#restoreAbort = null;
    this.#openingItemId = null;
    this.#restoring = false;

    if (typeof templateId === settings.ValueType.String && templateId.trim().length > settings.Zero) {
      this.#activeTab = LibraryView.Tab.WorldTemplates;
    } else if (
      tab === LibraryView.Tab.WorldTemplates ||
      tab === LibraryView.Tab.PlayerPersonas ||
      tab === LibraryView.Tab.CastCards
    ) {
      this.#activeTab = tab;
    }

    if (typeof templateId === settings.ValueType.String && templateId.trim().length > settings.Zero) {
      const targetId = templateId.trim();
      const openSeq = ++this.#openSeq;
      const editController = new AbortController();
      this.#editAbort = editController;
      this.#worldEditor.close();
      this.#mode = settings.Mode.List;
      this.#openingItemId = targetId;
      this.#render();
      try {
        const response = await this.#api.getWorldTemplate(targetId, { signal: editController.signal });
        if (this.#destroyed || !this.#isOpen || openSeq !== this.#openSeq || this.#editAbort !== editController) {
          return;
        }
        const loadedTemplate = response?.template ?? response ?? null;
        if (loadedTemplate === null || typeof loadedTemplate !== settings.ValueType.Object) {
          this.#setBanner(settings.Text.TemplateNotFound, settings.BannerLevel.Danger);
          this.#openingItemId = null;
          this.#render();
          await Promise.all([
            this.#loadActiveTab({ append: false }),
            this.#refreshTabCounts(),
          ]);
          return;
        }
        this.#openingItemId = null;
        this.#mode = settings.Mode.WorldEditor;
        this.#worldEditor.open(loadedTemplate);
        void this.#refreshTabCounts();
      } catch (openError) {
        if (this.#destroyed || !this.#isOpen || openSeq !== this.#openSeq || this.#editAbort !== editController) {
          return;
        }
        if (openError instanceof Error && openError.name === settings.AbortErrorName) {
          return;
        }
        this.#openingItemId = null;
        this.#setBanner(ErrorText.of(openError), settings.BannerLevel.Danger);
        this.#render();
        await Promise.all([
          this.#loadActiveTab({ append: false }),
          this.#refreshTabCounts(),
        ]);
      } finally {
        if (this.#editAbort === editController) {
          this.#editAbort = null;
        }
      }
      return;
    }

    if (typeof characterTemplateId === settings.ValueType.String && characterTemplateId.trim().length > settings.Zero) {
      const targetId = characterTemplateId.trim();
      const openSeq = ++this.#openSeq;
      const editController = new AbortController();
      this.#editAbort = editController;
      this.#worldEditor.close();
      this.#mode = settings.Mode.List;
      this.#openingItemId = targetId;
      this.#render();
      try {
        const response = await this.#api.getCharacterTemplate(targetId, { signal: editController.signal });
        if (this.#destroyed || !this.#isOpen || openSeq !== this.#openSeq || this.#editAbort !== editController) {
          return;
        }
        const loadedTemplate = response?.characterTemplate ?? response ?? null;
        if (loadedTemplate === null || typeof loadedTemplate !== settings.ValueType.Object) {
          this.#setBanner(settings.Text.CharacterTemplateNotFound, settings.BannerLevel.Danger);
          this.#openingItemId = null;
          this.#render();
          await Promise.all([
            this.#loadActiveTab({ append: false }),
            this.#refreshTabCounts(),
          ]);
          return;
        }
        this.#activeTab = loadedTemplate.role === settings.RolePlayer
          ? LibraryView.Tab.PlayerPersonas
          : LibraryView.Tab.CastCards;
        this.#openingItemId = null;
        this.#mode = settings.Mode.List;
        this.#render();
        void this.#loadActiveTab({ append: false });
        void this.#refreshTabCounts();
        if (this.#onOpenCharacterEditor !== null) {
          this.#onOpenCharacterEditor({
            template: loadedTemplate,
            defaultRole: loadedTemplate.role === settings.RolePlayer ? settings.RolePlayer : settings.RoleCast,
          });
        }
      } catch (openError) {
        if (this.#destroyed || !this.#isOpen || openSeq !== this.#openSeq || this.#editAbort !== editController) {
          return;
        }
        if (openError instanceof Error && openError.name === settings.AbortErrorName) {
          return;
        }
        this.#openingItemId = null;
        this.#setBanner(ErrorText.of(openError), settings.BannerLevel.Danger);
        this.#render();
        await Promise.all([
          this.#loadActiveTab({ append: false }),
          this.#refreshTabCounts(),
        ]);
      } finally {
        if (this.#editAbort === editController) {
          this.#editAbort = null;
        }
      }
      return;
    }

    this.#worldEditor.close();
    this.#mode = settings.Mode.List;
    this.#render();
    await Promise.all([
      this.#loadActiveTab({ append: false }),
      this.#refreshTabCounts(),
    ]);
  }

  /**
   * @param {object | null} savedTemplate
   * @returns {Promise<void>}
   */
  async notifyCharacterSaved(savedTemplate) {
    if (this.#destroyed || !this.#isOpen) {
      return;
    }
    const settings = LibraryView.Settings;
    if (savedTemplate?.role === settings.RolePlayer) {
      this.#activeTab = LibraryView.Tab.PlayerPersonas;
    } else if (savedTemplate?.role === settings.RoleCast) {
      this.#activeTab = LibraryView.Tab.CastCards;
    }
    await Promise.all([
      this.#loadActiveTab({ append: false }),
      this.#refreshTabCounts(),
    ]);
  }

  /**
   * @returns {Promise<void>}
   */
  async notifyCharacterDuplicated() {
    if (this.#destroyed || !this.#isOpen) {
      return;
    }
    await Promise.all([
      this.#loadActiveTab({ append: false }),
      this.#refreshTabCounts(),
    ]);
  }

  /**
   * @returns {Promise<void>}
   */
  async notifyCharacterDeleted() {
    if (this.#destroyed || !this.#isOpen) {
      return;
    }
    const settings = LibraryView.Settings;
    this.#mode = settings.Mode.List;
    this.#setBanner(settings.Text.DeletedCharacterSuccess, settings.BannerLevel.Success);
    this.#render();
    await Promise.all([
      this.#loadActiveTab({ append: false }),
      this.#refreshTabCounts(),
    ]);
  }

  /**
   * @param {object | null} updatedTemplate
   * @returns {Promise<void>}
   */
  async notifyCharacterAvatarChanged(updatedTemplate) {
    if (this.#destroyed || !this.#isOpen) {
      return;
    }
    const settings = LibraryView.Settings;
    if (updatedTemplate !== null && typeof updatedTemplate === settings.ValueType.Object) {
      for (const charTab of [LibraryView.Tab.PlayerPersonas, LibraryView.Tab.CastCards]) {
        const page = this.#pages[charTab];
        page.items = page.items.map((existing) => (
          existing.id === updatedTemplate.id
            ? {
                ...existing,
                hasAvatar: updatedTemplate.hasAvatar === true,
                avatarUpdatedAt: updatedTemplate.avatarUpdatedAt ?? null,
              }
            : existing
        ));
      }
      if (this.#mode === settings.Mode.List) {
        this.#render();
      }
    }
    await this.#refreshTabCounts();
  }

  /**
   * @returns {void}
   */
  close() {
    const settings = LibraryView.Settings;
    this.#isOpen = false;
    this.#clearSearchTimer();
    this.#clearBanner();
    this.#openSeq += settings.One;
    this.#listSeq += settings.One;
    this.#restoreSeq += settings.One;
    this.#abortController(this.#listAbort);
    this.#listAbort = null;
    this.#abortController(this.#countAbort);
    this.#countAbort = null;
    this.#abortController(this.#editAbort);
    this.#editAbort = null;
    this.#abortController(this.#restoreAbort);
    this.#restoreAbort = null;
    this.#loading = false;
    this.#loadingMore = false;
    this.#restoring = false;
    this.#openingItemId = null;
    this.#busyItemId = null;
    this.#worldEditor.close();
    this.#mode = settings.Mode.List;
  }

  /**
   * @returns {boolean}
   */
  hasUnsavedChanges() {
    return this.#mode === LibraryView.Settings.Mode.WorldEditor && this.#worldEditor.hasUnsavedChanges();
  }

  /**
   * @param {() => void} onProceed
   * @returns {void}
   */
  requestDiscardIfDirty(onProceed) {
    if (this.#mode === LibraryView.Settings.Mode.WorldEditor) {
      this.#worldEditor.requestClose(() => {
        this.#mode = LibraryView.Settings.Mode.List;
        onProceed();
      });
      return;
    }
    onProceed();
  }

  /**
   * @returns {void}
   */
  destroy() {
    this.#destroyed = true;
    this.close();
    this.#worldEditor.destroy();
  }

  /**
   * @returns {void}
   */
  #clearSearchTimer() {
    if (this.#searchTimer !== null) {
      clearTimeout(this.#searchTimer);
      this.#searchTimer = null;
    }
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
  #setBanner(message, level = LibraryView.Settings.BannerLevel.Info) {
    const settings = LibraryView.Settings;
    this.#clearBanner();
    this.#banner = { message, level };
    if (level === settings.BannerLevel.Success) {
      this.#bannerAutoDismissCancel = AlertBanner.scheduleAutoDismiss(() => {
        if (this.#destroyed || !this.#isOpen) {
          return;
        }
        this.#banner = null;
        this.#bannerAutoDismissCancel = null;
        if (this.#mode === settings.Mode.List) {
          this.#render();
        }
      }, this.#successAutoDismissMs);
    }
  }

  /**
   * @returns {Promise<void>}
   */
  async #refreshTabCounts() {
    const settings = LibraryView.Settings;
    this.#abortController(this.#countAbort);
    const controller = new AbortController();
    this.#countAbort = controller;
    try {
      const [worldRes, playerRes, castRes] = await Promise.all([
        this.#api.listWorldTemplates({ limit: settings.CountProbeLimit, signal: controller.signal }),
        this.#api.listCharacterTemplates({
          role: settings.RolePlayer,
          limit: settings.CountProbeLimit,
          signal: controller.signal,
        }),
        this.#api.listCharacterTemplates({
          role: settings.RoleCast,
          limit: settings.CountProbeLimit,
          signal: controller.signal,
        }),
      ]);
      if (this.#destroyed || !this.#isOpen || this.#countAbort !== controller) {
        return;
      }
      if (Number.isInteger(worldRes?.total)) {
        this.#totals[LibraryView.Tab.WorldTemplates] = worldRes.total;
      }
      if (Number.isInteger(playerRes?.total)) {
        this.#totals[LibraryView.Tab.PlayerPersonas] = playerRes.total;
      }
      if (Number.isInteger(castRes?.total)) {
        this.#totals[LibraryView.Tab.CastCards] = castRes.total;
      }
      if (this.#mode === settings.Mode.List) {
        this.#render();
      }
    } catch (countError) {
      if (countError instanceof Error && countError.name === settings.AbortErrorName) {
        return;
      }
    } finally {
      if (this.#countAbort === controller) {
        this.#countAbort = null;
      }
    }
  }

  /**
   * @param {{append?: boolean}} [options]
   * @returns {Promise<void>}
   */
  async #loadActiveTab({ append = false } = {}) {
    const settings = LibraryView.Settings;
    const targetTab = this.#activeTab;
    const currentPage = this.#pages[targetTab];
    const queryTrimmed = this.#searchQuery.trim();
    if (queryTrimmed.length > settings.MaxQueryLength) {
      this.#setBanner(settings.Errors.QueryTooLong, settings.BannerLevel.Danger);
      this.#render(settings.Ids.SearchInput);
      return;
    }
    if (settings.ControlCharPattern.test(queryTrimmed)) {
      this.#setBanner(settings.Errors.QueryControlChar, settings.BannerLevel.Danger);
      this.#render(settings.Ids.SearchInput);
      return;
    }

    const afterCursor = append ? currentPage.nextCursor : null;
    if (append && afterCursor === null) {
      return;
    }

    this.#abortController(this.#listAbort);
    const controller = new AbortController();
    this.#listAbort = controller;
    const seq = ++this.#listSeq;

    if (append) {
      this.#loadingMore = true;
    } else {
      this.#loading = true;
    }
    if (this.#mode === settings.Mode.List) {
      this.#render();
    }

    try {
      let response;
      if (targetTab === LibraryView.Tab.WorldTemplates) {
        response = await this.#api.listWorldTemplates({
          limit: settings.PageLimit,
          after: afterCursor,
          q: queryTrimmed.length > settings.Zero ? queryTrimmed : null,
          signal: controller.signal,
        });
      } else {
        const role = targetTab === LibraryView.Tab.PlayerPersonas
          ? settings.RolePlayer
          : settings.RoleCast;
        response = await this.#api.listCharacterTemplates({
          role,
          limit: settings.PageLimit,
          after: afterCursor,
          q: queryTrimmed.length > settings.Zero ? queryTrimmed : null,
          signal: controller.signal,
        });
      }
      if (this.#destroyed || !this.#isOpen || seq !== this.#listSeq || targetTab !== this.#activeTab) {
        return;
      }
      const incoming = Array.isArray(response?.items) ? response.items : [];
      const items = append ? [...currentPage.items, ...incoming] : [...incoming];
      const total = Number.isInteger(response?.total) ? response.total : items.length;
      const nextCursor = response?.nextCursor ?? null;
      this.#pages[targetTab] = { items, total, nextCursor, loaded: true };
      if (queryTrimmed.length === settings.Zero) {
        this.#totals[targetTab] = total;
      }
    } catch (loadError) {
      if (this.#destroyed || !this.#isOpen || seq !== this.#listSeq) {
        return;
      }
      if (loadError instanceof Error && loadError.name === settings.AbortErrorName) {
        return;
      }
      this.#setBanner(ErrorText.of(loadError), settings.BannerLevel.Danger);
    } finally {
      if (this.#listAbort === controller) {
        this.#listAbort = null;
      }
      if (!this.#destroyed && this.#isOpen && seq === this.#listSeq) {
        this.#loading = false;
        this.#loadingMore = false;
        if (this.#mode === settings.Mode.List) {
          this.#render();
        }
      }
    }
  }

  /**
   * @param {string} [returnFocusId]
   * @returns {void}
   */
  #render(returnFocusId = LibraryView.Settings.Empty) {
    const settings = LibraryView.Settings;
    if (this.#documentRef === null || this.#destroyed || !this.#isOpen || this.#mode !== settings.Mode.List) {
      return;
    }

    FocusKeeper.keep({
      documentRef: this.#documentRef,
      containerElement: this.#container,
      scrollSelector: settings.ScrollSelector,
      returnFocusId,
      renderFn: () => {
        const doc = this.#documentRef;
        const activeTab = this.#activeTab;
        const page = this.#pages[activeTab];
        const isWorldTab = activeTab === LibraryView.Tab.WorldTemplates;

        const shell = doc.createElement(settings.Tag.Div);
        shell.id = settings.Ids.Shell;
        shell.className = settings.Css.Shell;

        const header = doc.createElement(settings.Tag.Header);
        header.className = settings.Css.Header;
        const heading = doc.createElement(settings.Tag.HeadingTwo);
        heading.className = settings.Css.Title;
        heading.textContent = settings.Text.Heading;
        header.append(heading);

        const tabsNav = doc.createElement(settings.Tag.Nav);
        tabsNav.className = settings.Css.Tabs;
        tabsNav.setAttribute(settings.Attr.Role, settings.Attr.Tablist);
        tabsNav.setAttribute(settings.Attr.AriaLabel, settings.Text.TabsAriaLabel);

        for (const tabDef of settings.TabDefs) {
          const isSelected = tabDef.id === activeTab;
          const totalCount = this.#totals[tabDef.id];
          const labelText = totalCount !== null
            ? `${tabDef.label}${settings.Text.CountOpen}${totalCount}${settings.Text.CountClose}`
            : tabDef.label;
          const tabBtn = doc.createElement(settings.Tag.Button);
          tabBtn.id = `${settings.Ids.TabPrefix}${tabDef.id}`;
          tabBtn.type = settings.InputType.Button;
          tabBtn.className = isSelected ? settings.Css.TabBtnActive : settings.Css.TabBtn;
          tabBtn.setAttribute(settings.Attr.Role, settings.Attr.Tab);
          tabBtn.setAttribute(settings.Attr.AriaSelected, isSelected ? settings.Attr.True : settings.Attr.False);
          tabBtn.textContent = labelText;
          tabBtn.addEventListener(settings.Event.Click, () => {
            if (this.#activeTab === tabDef.id) {
              return;
            }
            this.#clearSearchTimer();
            this.#openSeq += settings.One;
            this.#restoreSeq += settings.One;
            this.#abortController(this.#listAbort);
            this.#listAbort = null;
            this.#abortController(this.#editAbort);
            this.#editAbort = null;
            this.#abortController(this.#restoreAbort);
            this.#restoreAbort = null;
            this.#openingItemId = null;
            this.#restoring = false;
            this.#activeTab = tabDef.id;
            this.#clearBanner();
            this.#render(`${settings.Ids.TabPrefix}${tabDef.id}`);
            void this.#loadActiveTab({ append: false });
          });
          tabsNav.append(tabBtn);
        }
        header.append(tabsNav);
        shell.append(header);

        const toolbar = doc.createElement(settings.Tag.Div);
        toolbar.className = settings.Css.Toolbar;

        const searchWrap = doc.createElement(settings.Tag.Div);
        searchWrap.className = settings.Css.SearchWrap;

        const searchInput = doc.createElement(settings.Tag.Input);
        searchInput.id = settings.Ids.SearchInput;
        searchInput.type = settings.InputType.Search;
        searchInput.className = settings.Css.FieldControl;
        searchInput.maxLength = settings.MaxQueryLength;
        searchInput.placeholder = settings.Text.SearchPlaceholder;
        searchInput.setAttribute(settings.Attr.AriaLabel, settings.Text.SearchAriaLabel);
        searchInput.value = this.#searchQuery;
        searchInput.addEventListener(settings.Event.Input, () => {
          this.#searchQuery = searchInput.value;
          this.#clearSearchTimer();
          this.#searchTimer = setTimeout(() => {
            this.#searchTimer = null;
            if (!this.#destroyed && this.#mode === settings.Mode.List) {
              void this.#loadActiveTab({ append: false });
            }
          }, this.#searchDebounceMs);
          if (typeof this.#searchTimer?.unref === settings.ValueType.Function) {
            this.#searchTimer.unref();
          }
        });
        searchWrap.append(searchInput);

        if (this.#searchQuery.length > settings.Zero) {
          searchWrap.append(
            this.#buildButton(settings.Text.Clear, {
              id: settings.Ids.SearchClearBtn,
              variant: settings.Variant.Ghost,
              compact: true,
              onClick: () => {
                this.#clearSearchTimer();
                this.#searchQuery = settings.Empty;
                this.#render(settings.Ids.SearchInput);
                void this.#loadActiveTab({ append: false });
              },
            }),
          );
        }
        toolbar.append(searchWrap);

        const toolbarActions = doc.createElement(settings.Tag.Div);
        toolbarActions.className = settings.Css.ToolbarActions;

        if (isWorldTab) {
          toolbarActions.append(
            this.#buildButton(settings.Text.RestoreStarters, {
              id: settings.Ids.RestoreStartersBtn,
              variant: settings.Variant.Secondary,
              compact: true,
              busy: this.#restoring,
              busyLabel: settings.Text.RestoringStarters,
              onClick: async () => {
                if (this.#restoring) {
                  return;
                }
                this.#abortController(this.#restoreAbort);
                const restoreController = new AbortController();
                this.#restoreAbort = restoreController;
                const restoreSeq = ++this.#restoreSeq;
                const restoreTab = this.#activeTab;
                this.#restoring = true;
                this.#clearBanner();
                this.#render(settings.Ids.RestoreStartersBtn);
                try {
                  const result = await this.#api.restoreStarterWorldTemplates(
                    { overwriteExisting: false },
                    { signal: restoreController.signal },
                  );
                  if (
                    this.#destroyed ||
                    !this.#isOpen ||
                    restoreSeq !== this.#restoreSeq ||
                    this.#activeTab !== restoreTab
                  ) {
                    return;
                  }
                  const restoredCount = Array.isArray(result?.restoredIds) ? result.restoredIds.length : settings.Zero;
                  const skippedCount = Array.isArray(result?.skippedKeys) ? result.skippedKeys.length : settings.Zero;
                  if (restoredCount > settings.Zero) {
                    const noun = restoredCount === settings.One
                      ? settings.Text.RestoredSingular
                      : settings.Text.RestoredPlural;
                    const skippedText = skippedCount > settings.Zero
                      ? `${settings.Text.SkippedPrefix}${skippedCount}${settings.Text.SkippedSuffix}`
                      : settings.Empty;
                    this.#setBanner(
                      `${settings.Text.RestoredPrefix}${restoredCount}${noun}${skippedText}${settings.Text.Period}`,
                      settings.BannerLevel.Success,
                    );
                    await Promise.all([
                      this.#loadActiveTab({ append: false }),
                      this.#refreshTabCounts(),
                    ]);
                  } else if (skippedCount > settings.Zero) {
                    this.#confirmModal.open({
                      title: settings.Text.ResetStartersTitle,
                      message: settings.Text.ResetStartersMessage,
                      confirmLabel: settings.Text.ResetStartersConfirm,
                      busyLabel: settings.Text.ResetStartersBusy,
                      onConfirm: async () => {
                        const resetResult = await this.#api.restoreStarterWorldTemplates({
                          overwriteExisting: true,
                        });
                        if (
                          this.#destroyed ||
                          !this.#isOpen ||
                          restoreSeq !== this.#restoreSeq ||
                          this.#activeTab !== restoreTab
                        ) {
                          return;
                        }
                        const resetCount = Array.isArray(resetResult?.restoredIds)
                          ? resetResult.restoredIds.length
                          : settings.Zero;
                        const noun = resetCount === settings.One
                          ? settings.Text.RestoredSingular
                          : settings.Text.RestoredPlural;
                        this.#setBanner(
                          `${settings.Text.ResetStartersDonePrefix}${resetCount}${noun}${settings.Text.ResetStartersDoneSuffix}`,
                          settings.BannerLevel.Success,
                        );
                        await Promise.all([
                          this.#loadActiveTab({ append: false }),
                          this.#refreshTabCounts(),
                        ]);
                      },
                    });
                  }
                } catch (restoreError) {
                  if (
                    this.#destroyed ||
                    !this.#isOpen ||
                    restoreSeq !== this.#restoreSeq ||
                    this.#activeTab !== restoreTab
                  ) {
                    return;
                  }
                  if (restoreError instanceof Error && restoreError.name === settings.AbortErrorName) {
                    return;
                  }
                  this.#setBanner(ErrorText.of(restoreError), settings.BannerLevel.Danger);
                } finally {
                  if (this.#restoreAbort === restoreController) {
                    this.#restoreAbort = null;
                  }
                  if (!this.#destroyed && this.#isOpen && restoreSeq === this.#restoreSeq) {
                    this.#restoring = false;
                    if (this.#mode === settings.Mode.List) {
                      this.#render();
                    }
                  }
                }
              },
            }),
          );
        }

        toolbarActions.append(
          this.#buildButton(settings.Text.NewButton, {
            id: settings.Ids.NewBtn,
            variant: settings.Variant.Primary,
            compact: true,
            disabled: this.#restoring || this.#openingItemId !== null,
            onClick: () => {
              this.#clearSearchTimer();
              this.#abortController(this.#listAbort);
              this.#listAbort = null;
              if (isWorldTab) {
                this.#mode = settings.Mode.WorldEditor;
                this.#worldEditor.open(null);
                return;
              }
              const role = activeTab === LibraryView.Tab.PlayerPersonas
                ? settings.RolePlayer
                : settings.RoleCast;
              this.#worldEditor.close();
              this.#mode = settings.Mode.List;
              if (this.#onOpenCharacterEditor !== null) {
                this.#onOpenCharacterEditor({ template: null, defaultRole: role });
              }
            },
          }),
        );

        toolbar.append(toolbarActions);
        shell.append(toolbar);

        if (this.#banner !== null) {
          const levelClass = this.#banner.level === settings.BannerLevel.Danger
            ? settings.Css.AlertDanger
            : this.#banner.level === settings.BannerLevel.Success
              ? settings.Css.AlertSuccess
              : this.#banner.level === settings.BannerLevel.Warning
                ? settings.Css.AlertWarning
                : settings.Css.AlertInfo;
          shell.append(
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

        if (!page.loaded && this.#loading) {
          const loadingNote = doc.createElement(settings.Tag.Div);
          loadingNote.className = settings.Css.CardMeta;
          loadingNote.textContent = settings.Text.LoadingItems;
          shell.append(loadingNote);
        } else if (page.items.length === settings.Zero) {
          const emptyMsg = isWorldTab
            ? settings.Text.EmptyWorld
            : activeTab === LibraryView.Tab.PlayerPersonas
              ? settings.Text.EmptyPlayer
              : settings.Text.EmptyCast;
          shell.append(
            AlertBanner.build({
              documentRef: doc,
              message: emptyMsg,
              className: settings.Css.AlertInfo,
            }),
          );
        } else {
          const grid = doc.createElement(settings.Tag.Div);
          grid.className = settings.Css.Grid;
          const anyRowBusy = this.#busyItemId !== null || this.#openingItemId !== null;

          for (const item of page.items) {
            const card = doc.createElement(settings.Tag.Article);
            card.id = `${settings.Ids.CardPrefix}${item.id}`;
            card.className = settings.Css.Card;

            if (isWorldTab) {
              const cardHeader = doc.createElement(settings.Tag.Div);
              cardHeader.className = settings.Css.CardHeader;
              const titleEl = doc.createElement(settings.Tag.HeadingThree);
              titleEl.className = settings.Css.CardTitle;
              titleEl.textContent = item.name;
              cardHeader.append(titleEl);
              if (typeof item.builtinKey === settings.ValueType.String && item.builtinKey.length > settings.Zero) {
                const badge = doc.createElement(settings.Tag.Span);
                badge.className = settings.Css.PillDefault;
                badge.textContent = settings.Text.StarterBadge;
                cardHeader.append(badge);
              }
              card.append(cardHeader);

              if (typeof item.description === settings.ValueType.String && item.description.trim().length > settings.Zero) {
                const descEl = doc.createElement(settings.Tag.Paragraph);
                descEl.className = settings.Css.CardCopy;
                descEl.textContent = item.description;
                card.append(descEl);
              }

              const hasTags = Array.isArray(item.tags) && item.tags.length > settings.Zero;
              if (hasTags || item.hasEncounterDefaults || item.hasRuleDefaults) {
                const tagsRow = doc.createElement(settings.Tag.Div);
                tagsRow.className = settings.Css.CardTags;
                if (hasTags) {
                  for (const tagText of item.tags) {
                    const pill = doc.createElement(settings.Tag.Span);
                    pill.className = settings.Css.PillDefault;
                    pill.textContent = tagText;
                    tagsRow.append(pill);
                  }
                }
                if (item.hasEncounterDefaults) {
                  const encPill = doc.createElement(settings.Tag.Span);
                  encPill.className = settings.Css.PillSuccess;
                  encPill.textContent = settings.Text.EncounterDefaultsBadge;
                  tagsRow.append(encPill);
                }
                if (item.hasRuleDefaults) {
                  const rulePill = doc.createElement(settings.Tag.Span);
                  rulePill.className = settings.Css.PillSuccess;
                  rulePill.textContent = settings.Text.RuleDefaultsBadge;
                  tagsRow.append(rulePill);
                }
                card.append(tagsRow);
              }

              const varCount = Number(item.variableCount ?? settings.Zero);
              const entryCount = Number(item.entryCount ?? settings.Zero);
              const varText = `${varCount}${varCount === settings.One ? settings.Text.VariableSingular : settings.Text.VariablePlural}`;
              const entryText = `${entryCount}${entryCount === settings.One ? settings.Text.EntrySingular : settings.Text.EntryPlural}`;
              const metaEl = doc.createElement(settings.Tag.Div);
              metaEl.className = settings.Css.CardMeta;
              metaEl.textContent = `${varText}${settings.Text.DotSep}${entryText}`;
              card.append(metaEl);
            } else {
              const cardHeader = doc.createElement(settings.Tag.Div);
              cardHeader.className = settings.Css.CardHeader;

              const identityRow = doc.createElement(settings.Tag.Div);
              identityRow.className = settings.Css.CardIdentity;

              const avatarWrap = doc.createElement(settings.Tag.Span);
              avatarWrap.className = settings.Css.AvatarWrap;
              if (item.hasAvatar && typeof this.#api.characterTemplateAvatarUrl === settings.ValueType.Function) {
                const img = doc.createElement(settings.Tag.Img);
                img.className = settings.Css.AvatarImg;
                img.src = this.#api.characterTemplateAvatarUrl(item.id, item.avatarUpdatedAt ?? null);
                img.setAttribute(settings.Attr.Alt, item.name || item.label || settings.Empty);
                avatarWrap.append(img);
              } else {
                const token = typeof item.avatarToken === settings.ValueType.String &&
                  settings.ValidAvatarTokens.has(item.avatarToken)
                  ? item.avatarToken
                  : settings.DefaultAvatarToken;
                const badge = doc.createElement(settings.Tag.Span);
                badge.className = `${settings.Css.AvatarBadge}${settings.Space}${settings.AvatarClassPrefix}${token}`;
                const rawInitials = typeof item.avatarInitials === settings.ValueType.String &&
                  item.avatarInitials.trim().length > settings.Zero
                  ? item.avatarInitials.trim()
                  : (item.name || item.label || settings.DefaultInitials)
                      .trim()
                      .split(settings.WhitespacePattern)
                      .map((part) => part.slice(settings.Zero, settings.One))
                      .join(settings.Empty)
                      .slice(settings.Zero, settings.One + settings.One);
                badge.textContent = rawInitials.toUpperCase() || settings.DefaultInitials;
                avatarWrap.append(badge);
              }

              const nameBlock = doc.createElement(settings.Tag.Div);
              const titleEl = doc.createElement(settings.Tag.HeadingThree);
              titleEl.className = settings.Css.CardTitle;
              titleEl.textContent = item.label || item.name;
              const subEl = doc.createElement(settings.Tag.Div);
              subEl.className = settings.Css.CardSubtitle;
              subEl.textContent = `${item.name}${settings.Text.SlugOpen}${settings.Text.AtPrefix}${item.slug}${settings.Text.SlugClose}`;
              nameBlock.append(titleEl, subEl);
              identityRow.append(avatarWrap, nameBlock);
              cardHeader.append(identityRow);

              if (item.role === settings.RoleCast) {
                const tierPill = doc.createElement(settings.Tag.Span);
                tierPill.className = settings.Css.PillDefault;
                tierPill.textContent = item.tier === settings.TierMain
                  ? settings.Text.TierMainLabel
                  : settings.Text.TierRecurringLabel;
                cardHeader.append(tierPill);
              }
              card.append(cardHeader);

              const loreCount = Array.isArray(item.lorebookEntries) ? item.lorebookEntries.length : settings.Zero;
              const loreMeta = doc.createElement(settings.Tag.Div);
              loreMeta.className = settings.Css.CardMeta;
              loreMeta.textContent = `${loreCount}${loreCount === settings.One ? settings.Text.LorebookSingular : settings.Text.LorebookPlural}`;
              card.append(loreMeta);
            }

            const actions = doc.createElement(settings.Tag.Div);
            actions.className = settings.Css.CardActions;
            const isOpeningThis = this.#openingItemId === item.id;
            const isDupingThis = this.#busyItemId === item.id;

            actions.append(
              this.#buildButton(settings.Text.Edit, {
                id: `${settings.Ids.EditPrefix}${item.id}`,
                variant: settings.Variant.Secondary,
                compact: true,
                busy: isOpeningThis,
                busyLabel: settings.Text.Opening,
                disabled: anyRowBusy && !isOpeningThis,
                onClick: async () => {
                  if (anyRowBusy) {
                    return;
                  }
                  if (isWorldTab) {
                    await this.open({ tab: LibraryView.Tab.WorldTemplates, templateId: item.id });
                    return;
                  }
                  await this.open({ tab: activeTab, characterTemplateId: item.id });
                },
              }),
              this.#buildButton(settings.Text.Duplicate, {
                id: `${settings.Ids.DuplicatePrefix}${item.id}`,
                variant: settings.Variant.Secondary,
                compact: true,
                busy: isDupingThis,
                busyLabel: settings.Text.Duplicating,
                disabled: anyRowBusy && !isDupingThis,
                onClick: async () => {
                  if (anyRowBusy) {
                    return;
                  }
                  this.#busyItemId = item.id;
                  this.#clearBanner();
                  this.#render(`${settings.Ids.DuplicatePrefix}${item.id}`);
                  try {
                    if (isWorldTab) {
                      await this.#api.duplicateWorldTemplate(item.id, {});
                    } else {
                      await this.#api.duplicateCharacterTemplate(item.id, {});
                    }
                    if (this.#destroyed) {
                      return;
                    }
                    this.#setBanner(
                      isWorldTab ? settings.Text.DuplicatedWorldSuccess : settings.Text.DuplicatedCharacterSuccess,
                      settings.BannerLevel.Success,
                    );
                    await Promise.all([
                      this.#loadActiveTab({ append: false }),
                      this.#refreshTabCounts(),
                    ]);
                  } catch (dupError) {
                    if (this.#destroyed) {
                      return;
                    }
                    this.#setBanner(ErrorText.of(dupError), settings.BannerLevel.Danger);
                  } finally {
                    if (!this.#destroyed) {
                      this.#busyItemId = null;
                      if (this.#mode === settings.Mode.List) {
                        this.#render();
                      }
                    }
                  }
                },
              }),
              this.#buildButton(settings.Text.Delete, {
                id: `${settings.Ids.DeletePrefix}${item.id}`,
                variant: settings.Variant.Danger,
                compact: true,
                disabled: anyRowBusy,
                onClick: () => {
                  if (anyRowBusy) {
                    return;
                  }
                  const displayName = isWorldTab ? item.name : (item.label || item.name);
                  this.#confirmModal.open({
                    title: isWorldTab ? settings.Text.DeleteWorldTitle : settings.Text.DeleteCharacterTitle,
                    message: isWorldTab
                      ? `${settings.Text.DeleteWorldMsgPrefix}${displayName}${settings.Text.DeleteWorldMsgSuffix}`
                      : `${settings.Text.DeleteCharacterMsgPrefix}${displayName}${settings.Text.DeleteCharacterMsgSuffix}`,
                    confirmLabel: settings.Text.DeleteConfirm,
                    busyLabel: settings.Text.DeleteBusy,
                    onConfirm: async () => {
                      if (isWorldTab) {
                        await this.#api.deleteWorldTemplate(item.id);
                      } else {
                        await this.#api.deleteCharacterTemplate(item.id);
                      }
                      if (this.#destroyed) {
                        return;
                      }
                      this.#setBanner(
                        isWorldTab ? settings.Text.DeletedWorldSuccess : settings.Text.DeletedCharacterSuccess,
                        settings.BannerLevel.Success,
                      );
                      await Promise.all([
                        this.#loadActiveTab({ append: false }),
                        this.#refreshTabCounts(),
                      ]);
                    },
                  });
                },
              }),
            );
            card.append(actions);
            grid.append(card);
          }

          shell.append(grid);
        }

        if (page.loaded) {
          const footer = doc.createElement(settings.Tag.Div);
          footer.className = settings.Css.Footer;
          const showingMeta = doc.createElement(settings.Tag.Div);
          showingMeta.className = settings.Css.CardMeta;
          showingMeta.textContent = `${settings.Text.ShowingPrefix}${page.items.length}${settings.Text.ShowingMiddle}${page.total}`;
          footer.append(showingMeta);

          if (page.nextCursor !== null) {
            footer.append(
              this.#buildButton(settings.Text.LoadMore, {
                id: settings.Ids.LoadMoreBtn,
                variant: settings.Variant.Secondary,
                compact: true,
                busy: this.#loadingMore,
                busyLabel: settings.Text.Loading,
                onClick: () => {
                  if (!this.#loadingMore) {
                    void this.#loadActiveTab({ append: true });
                  }
                },
              }),
            );
          }
          shell.append(footer);
        }

        this.#container.replaceChildren(shell);
      },
    });
  }

  /**
   * @param {string} label
   * @param {{id?: string, variant?: string, compact?: boolean, busy?: boolean, busyLabel?: string, disabled?: boolean, onClick?: (() => void | Promise<void>) | null}} [options]
   * @returns {HTMLButtonElement}
   */
  #buildButton(
    label,
    {
      id = LibraryView.Settings.Empty,
      variant = LibraryView.Settings.Variant.Secondary,
      compact = false,
      busy = false,
      busyLabel = LibraryView.Settings.Text.Loading,
      disabled = false,
      onClick = null,
    } = {},
  ) {
    const settings = LibraryView.Settings;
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
