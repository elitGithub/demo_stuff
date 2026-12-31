import { AlertBanner } from './AlertBanner.mjs';
import { BuilderCharactersSection } from './BuilderCharactersSection.mjs';
import { BuilderDraftState } from './BuilderDraftState.mjs';
import { BuilderOpeningSection } from './BuilderOpeningSection.mjs';
import { BuilderScenarioSection } from './BuilderScenarioSection.mjs';
import { BuilderWorldSection } from './BuilderWorldSection.mjs';
import { ErrorText } from './ErrorText.mjs';
import { FocusKeeper } from './FocusKeeper.mjs';

export class BuilderView {
  static Settings = Object.freeze({
    Empty: '',
    Zero: 0,
    One: 1,
    PageLimit: 25,
    DefaultAutoSaveDebounceMs: 800,
    DefaultSearchDebounceMs: 250,
    AbortErrorName: 'AbortError',
    ScrollSelector: '.builder-view',
    StatusDotPrefix: 'builder-status-dot is-',
    SectionBtnPrefix: 'builder-section-btn-',
    TableSectionId: 'builder-table-section',
    ProseDialsSectionId: BuilderScenarioSection.Settings.Ids.ProseDialsSection,
    ModelsCadenceSectionId: BuilderScenarioSection.Settings.Ids.ModelsCadenceSection,
    ValueType: Object.freeze({
      Object: 'object',
      String: 'string',
      Number: 'number',
      Function: 'function',
      Undefined: 'undefined',
    }),
    SaveStatus: Object.freeze({
      Idle: 'idle',
      Unsaved: 'unsaved',
      Saving: 'saving',
      Saved: 'saved',
      Error: 'error',
    }),
    BannerLevel: Object.freeze({
      Info: 'info',
      Success: 'success',
      Warning: 'warning',
      Danger: 'danger',
    }),
    Variant: Object.freeze({
      Primary: 'primary',
      Secondary: 'secondary',
      Danger: 'danger',
    }),
    Tag: Object.freeze({
      Div: 'div',
      Header: 'header',
      Nav: 'nav',
      Section: 'section',
      HeadingTwo: 'h2',
      Paragraph: 'p',
      Span: 'span',
      Input: 'input',
      Button: 'button',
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
      AriaLabel: 'aria-label',
      AriaCurrent: 'aria-current',
      AriaExpanded: 'aria-expanded',
      AriaInvalid: 'aria-invalid',
      Step: 'step',
      True: 'true',
      False: 'false',
    }),
    Ids: Object.freeze({
      Shell: 'builder-shell',
      DraftTitle: 'builder-draft-title',
      AutoSaveStatus: 'builder-autosave-status',
      AutoSaveRetryBtn: 'builder-autosave-retry-btn',
      DraftsToggleBtn: 'builder-drafts-toggle-btn',
      NewDraftBtn: 'builder-new-draft-btn',
      BackToPlayBtn: 'builder-back-to-play-btn',
      DraftsPanel: 'builder-drafts-panel',
      DraftsSearch: 'builder-drafts-search',
      DraftsLoadMoreBtn: 'builder-drafts-load-more-btn',
      DraftResumePrefix: 'builder-draft-resume-',
      DraftDuplicatePrefix: 'builder-draft-duplicate-',
      DraftDeletePrefix: 'builder-draft-delete-',
      AlertHost: 'builder-alert-host',
      SectionHost: 'builder-section-host',
      StatusDotPrefix: 'builder-status-dot-',
      NavBackBtn: 'builder-nav-back-btn',
      NavNextBtn: 'builder-nav-next-btn',
      CreateCampaignBtn: 'builder-create-campaign-btn',
    }),
    Css: Object.freeze({
      Shell: 'builder-shell',
      Topbar: 'builder-topbar',
      TopbarLeft: 'builder-topbar-left',
      TopbarRight: 'builder-topbar-right',
      DraftTitle: 'builder-draft-title',
      AutoSaveGroup: 'builder-autosave-group',
      AutoSavePill: 'status-pill builder-autosave-pill',
      AutoSavePillSuccess: 'status-pill builder-autosave-pill is-success',
      AutoSavePillWarning: 'status-pill builder-autosave-pill is-warning',
      AutoSavePillDanger: 'status-pill builder-autosave-pill is-danger',
      DraftsPanel: 'builder-drafts-panel',
      DraftList: 'builder-draft-list',
      DraftCard: 'builder-draft-card',
      DraftCardActive: 'builder-draft-card is-active',
      Body: 'builder-body',
      Rail: 'builder-rail',
      RailBtn: 'builder-rail-btn',
      RailBtnActive: 'builder-rail-btn is-active',
      Main: 'builder-main',
      Footer: 'builder-footer',
      HeaderActions: 'header-actions',
      ActionsSplit: 'action-row-split',
      ActionsEnd: 'action-row-end',
      FieldControl: 'field-control',
      ItemTitle: 'item-title',
      Meta: 'item-meta',
      TagPill: 'tag-pill',
      AlertInfo: 'inline-alert',
      AlertSuccess: 'inline-alert is-success',
      AlertWarning: 'inline-alert is-warning',
      AlertDanger: 'inline-alert is-danger',
      ButtonPrimary: 'btn btn-primary',
      ButtonPrimaryLoading: 'btn btn-primary is-loading',
      ButtonSecondary: 'btn btn-secondary',
      ButtonSecondaryCompact: 'btn btn-secondary btn-compact',
      ButtonSecondaryCompactLoading: 'btn btn-secondary btn-compact is-loading',
      ButtonDangerCompact: 'btn is-danger btn-compact',
    }),
    Text: Object.freeze({
      UntitledDraft: 'Untitled draft',
      RailAriaLabel: 'Campaign builder sections',
      SavedDraftsPrefix: 'Saved Drafts (',
      SavedDraftsSuffix: ')',
      NewDraft: '+ New Draft',
      BackToPlay: 'Back to Play',
      SearchDraftsPlaceholder: 'Search saved drafts...',
      LoadingDrafts: 'Loading drafts...',
      EmptyDrafts: 'No saved drafts yet.',
      ActiveBadge: 'Active',
      Resume: 'Resume',
      Duplicate: 'Duplicate',
      Duplicating: 'Duplicating...',
      Delete: 'Delete',
      LoadMore: 'Load more',
      Loading: 'Loading...',
      StatusNotSaved: 'Not saved yet',
      StatusUnsaved: 'Unsaved',
      StatusSaving: 'Saving...',
      StatusSaved: 'Saved',
      StatusError: 'Save failed',
      RetrySave: 'Retry',
      Back: 'Back',
      Next: 'Next',
      CreateCampaign: 'Create Campaign',
      CreatingCampaign: 'Creating campaign...',
      ImportedLegacyInfo: 'Imported your previous browser draft into Saved Drafts.',
      DuplicatedDraftSuccess: 'Draft duplicated.',
      DeletedDraftSuccess: 'Draft deleted.',
      DeleteDraftTitle: 'Delete builder draft?',
      DeleteDraftMsgPrefix: 'Permanently delete draft "',
      DeleteDraftMsgSuffix: '"? This cannot be undone.',
      DeleteDraftConfirm: 'Delete Draft',
      DeleteDraftBusy: 'Deleting...',
      DotSep: ' · ',
      CastCountSuffix: ' cast',
      HooksCountSuffix: ' hooks',
      LoreCountSuffix: ' lore',
    }),
    Errors: Object.freeze({
      Options: 'BuilderView options must be a plain object.',
      UnknownOptionPrefix: 'Unknown BuilderView option: ',
      CallbackInvalidPrefix: 'BuilderView callback must be a function or null: ',
      Container: 'BuilderView container element is required.',
      Api: 'BuilderView api instance is required.',
      ConfirmModal: 'BuilderView confirmModal instance is required.',
      DraftNotFound: 'Builder draft could not be found.',
    }),
  });

  static #AllowedOptionKeys = Object.freeze(new Set([
    'container',
    'documentRef',
    'windowRef',
    'storage',
    'api',
    'confirmModal',
    'getCatalog',
    'getSettings',
    'onCampaignCreated',
    'onBackToPlay',
    'onEditCharacter',
    'autoSaveDebounceMs',
    'searchDebounceMs',
    'successAutoDismissMs',
    'worldSection',
    'openingSection',
  ]));

  #container;
  #documentRef;
  #storage = null;
  #api;
  #confirmModal;
  #getCatalog;
  #getSettings;
  #onCampaignCreated;
  #onBackToPlay;
  #onEditCharacter;
  #autoSaveDebounceMs;
  #searchDebounceMs;
  #successAutoDismissMs;

  #scenarioSection;
  #charactersSection;
  #worldSection;
  #openingSection;

  #isOpen = false;
  #openGeneration = BuilderView.Settings.Zero;
  #destroyed = false;

  #activeDraftId = null;
  #activeSection = BuilderDraftState.Section.Scenario;
  #draft;
  #dirty = false;
  #saveSeq = BuilderView.Settings.Zero;
  #draftSessionSeq = BuilderView.Settings.Zero;
  #saveStatus = BuilderView.Settings.SaveStatus.Idle;
  #saveError = BuilderView.Settings.Empty;
  #saveTimer = null;
  #saveAbort = null;
  #inFlightSavePromise = null;

  #draftsOpen = false;
  #draftsQuery = BuilderView.Settings.Empty;
  #draftsSearchTimer = null;
  #draftsPage = { items: [], total: BuilderView.Settings.Zero, nextCursor: null, loaded: false };
  #draftsLoading = false;
  #draftsLoadingMore = false;
  #busyDraftActionId = null;
  #launching = false;

  #banner = null;
  #bannerAutoDismissCancel = null;
  #invalidFieldId = null;

  #openAbort = null;
  #listAbort = null;
  #listSeq = BuilderView.Settings.Zero;
  #draftActionAbort = null;
  #launchAbort = null;

  #draftTitleEl = null;
  #autoSaveGroupEl = null;
  #draftsToggleBtnEl = null;
  #statusDotEls = new Map();

  /**
   * @param {{container: HTMLElement, documentRef?: Document | null, windowRef?: Window | object | null, storage?: Storage | null, api: object, confirmModal: object, getCatalog?: (() => object | null) | null, getSettings?: (() => object | null) | null, onCampaignCreated?: ((created: object) => void | Promise<void>) | null, onBackToPlay?: (() => void) | null, onEditCharacter?: ((payload: {draftTarget: {kind: string, index: number | null, isNew: boolean}, characterDraft: Record<string, unknown>, existingCast: Array<Record<string, unknown>>, playerContext: Record<string, unknown> | null, takenNames: Array<string>, takenSlugs: Array<string>, worldContext: Record<string, unknown>, campaignTitle: string, modelOverride: string | null}) => void) | null, autoSaveDebounceMs?: number, searchDebounceMs?: number, successAutoDismissMs?: number, worldSection?: object | null, openingSection?: object | null}} [options]
   * @throws {TypeError}
   */
  constructor(options = {}) {
    const cfg = BuilderView.Settings;
    if (options === null || typeof options !== cfg.ValueType.Object || Array.isArray(options)) {
      throw new TypeError(cfg.Errors.Options);
    }
    const prototype = Object.getPrototypeOf(options);
    if (prototype !== Object.prototype && prototype !== null) {
      throw new TypeError(cfg.Errors.Options);
    }
    for (const optionKey of Reflect.ownKeys(options)) {
      if (!BuilderView.#AllowedOptionKeys.has(optionKey)) {
        throw new TypeError(`${cfg.Errors.UnknownOptionPrefix}${String(optionKey)}`);
      }
    }
    const {
      container,
      documentRef = null,
      windowRef = null,
      storage = undefined,
      api,
      confirmModal,
      getCatalog = null,
      getSettings = null,
      onCampaignCreated = null,
      onBackToPlay = null,
      onEditCharacter = null,
      autoSaveDebounceMs = cfg.DefaultAutoSaveDebounceMs,
      searchDebounceMs = cfg.DefaultSearchDebounceMs,
      successAutoDismissMs = AlertBanner.DefaultSuccessAutoDismissMs,
      worldSection = null,
      openingSection = null,
    } = options;
    if (container === null || typeof container !== cfg.ValueType.Object) {
      throw new TypeError(cfg.Errors.Container);
    }
    if (api === null || typeof api !== cfg.ValueType.Object) {
      throw new TypeError(cfg.Errors.Api);
    }
    if (confirmModal === null || typeof confirmModal !== cfg.ValueType.Object) {
      throw new TypeError(cfg.Errors.ConfirmModal);
    }
    for (const [callbackName, callbackValue] of Object.entries({
      getCatalog,
      getSettings,
      onCampaignCreated,
      onBackToPlay,
      onEditCharacter,
    })) {
      if (callbackValue !== null && typeof callbackValue !== cfg.ValueType.Function) {
        throw new TypeError(`${cfg.Errors.CallbackInvalidPrefix}${callbackName}`);
      }
    }

    this.#container = container;
    this.#documentRef = documentRef ?? (typeof document !== cfg.ValueType.Undefined ? document : null);
    this.#api = api;
    this.#confirmModal = confirmModal;
    this.#getCatalog = getCatalog ?? (() => null);
    this.#getSettings = getSettings ?? (() => null);
    this.#onCampaignCreated = onCampaignCreated ?? (() => {});
    this.#onBackToPlay = onBackToPlay ?? (() => {});
    this.#onEditCharacter = onEditCharacter ?? (() => {});
    this.#autoSaveDebounceMs = typeof autoSaveDebounceMs === cfg.ValueType.Number && autoSaveDebounceMs >= cfg.Zero
      ? autoSaveDebounceMs
      : cfg.DefaultAutoSaveDebounceMs;
    this.#searchDebounceMs = typeof searchDebounceMs === cfg.ValueType.Number && searchDebounceMs >= cfg.Zero
      ? searchDebounceMs
      : cfg.DefaultSearchDebounceMs;
    this.#successAutoDismissMs = successAutoDismissMs;

    if (storage !== undefined) {
      this.#storage = storage;
    } else {
      try {
        this.#storage = windowRef?.localStorage ?? (typeof localStorage !== cfg.ValueType.Undefined ? localStorage : null);
      } catch {
        this.#storage = null;
      }
    }

    this.#draft = BuilderDraftState.createEmptyDraft({ settings: this.#getSettings() });

    const sectionCallbacks = {
      documentRef: this.#documentRef,
      api: this.#api,
      onDraftMutated: () => {
        this.#markDraftMutated();
      },
      onRerender: (focusId = cfg.Empty) => {
        if (!this.#destroyed && this.#isOpen) {
          this.#keepRender(focusId);
        }
      },
      onAlert: (message, level = cfg.BannerLevel.Info) => {
        this.#setBanner(message, level);
        if (!this.#destroyed && this.#isOpen) {
          this.#renderBannerOnly();
        }
      },
      isOpenCheck: () => !this.#destroyed && this.#isOpen,
    };

    this.#scenarioSection = new BuilderScenarioSection({
      ...sectionCallbacks,
      getCatalog: this.#getCatalog,
    });

    this.#charactersSection = new BuilderCharactersSection({
      ...sectionCallbacks,
      searchDebounceMs: this.#searchDebounceMs,
      onEditCharacter: ({ kind, index, isNew, characterDraft }) => {
        const isPlayer = kind === BuilderCharactersSection.Settings.RolePlayer;
        const excludeCastIndex = !isPlayer && !isNew && Number.isInteger(index) ? index : null;
        const existingCast = BuilderDraftState.buildCastContext(this.#draft, excludeCastIndex);
        const playerContext = !isPlayer ? BuilderDraftState.buildPlayerContext(this.#draft) : null;
        const takenNames = [];
        const takenSlugs = [];
        if (!isPlayer && this.#draft.playerIncluded) {
          const playerName = this.#draft.player.name.trim().toLowerCase();
          if (playerName.length > cfg.Zero) {
            takenNames.push(playerName);
          }
          const playerSlug = this.#draft.player.slug.trim().toLowerCase();
          if (playerSlug.length > cfg.Zero) {
            takenSlugs.push(playerSlug);
          }
        }
        for (let castIdx = cfg.Zero; castIdx < this.#draft.cast.length; castIdx += cfg.One) {
          if (castIdx === excludeCastIndex) {
            continue;
          }
          const member = this.#draft.cast[castIdx];
          const memberName = member.name.trim().toLowerCase();
          if (memberName.length > cfg.Zero) {
            takenNames.push(memberName);
          }
          const memberSlug = member.slug.trim().toLowerCase();
          if (memberSlug.length > cfg.Zero) {
            takenSlugs.push(memberSlug);
          }
        }
        const modelOverride = this.#draft.generatorModelOverride.trim();
        this.#onEditCharacter({
          draftTarget: { kind, index, isNew },
          characterDraft,
          existingCast,
          playerContext,
          takenNames,
          takenSlugs,
          worldContext: BuilderDraftState.buildScenarioContext(this.#draft, {
            includeSecretPremise: isPlayer,
            includeProseSettings: false,
          }),
          campaignTitle: this.#draft.scenario.title.trim(),
          modelOverride: modelOverride.length > cfg.Zero ? modelOverride : null,
        });
      },
    });

    this.#worldSection = worldSection ?? new BuilderWorldSection({
      ...sectionCallbacks,
      searchDebounceMs: this.#searchDebounceMs,
    });

    this.#openingSection = openingSection ?? new BuilderOpeningSection({
      ...sectionCallbacks,
      onJumpToSection: (sectionId) => {
        this.#selectSection(sectionId);
      },
    });
  }

  /**
   * @param {{draftId?: string | null}} [options]
   * @returns {Promise<void>}
   * @throws {Error}
   */
  async open({ draftId = null } = {}) {
    const cfg = BuilderView.Settings;
    if (this.#destroyed) {
      return;
    }
    this.#isOpen = true;
    const openGen = ++this.#openGeneration;
    this.#clearBanner();
    this.#invalidFieldId = null;
    this.#abortController(this.#openAbort);
    const openController = new AbortController();
    this.#openAbort = openController;
    this.#render();

    let importedLegacy = false;
    let legacyRaw = null;
    if (this.#storage !== null && typeof this.#storage.getItem === cfg.ValueType.Function) {
      try {
        const rawText = this.#storage.getItem(BuilderDraftState.LegacyStorageKey);
        if (typeof rawText === cfg.ValueType.String && rawText.trim().length > cfg.Zero) {
          const parsed = JSON.parse(rawText);
          if (parsed !== null && typeof parsed === cfg.ValueType.Object && !Array.isArray(parsed)) {
            legacyRaw = parsed;
          }
        }
      } catch {
        legacyRaw = null;
      }
    }
    if (legacyRaw !== null) {
      try {
        const mapped = BuilderDraftState.fromLegacyDraft(legacyRaw, { settings: this.#getSettings() });
        const createdRes = await this.#api.createBuilderDraft(
          {
            title: mapped.title,
            campaignType: mapped.campaignType,
            activeSection: mapped.activeSection,
            draft: mapped.draft,
          },
          { signal: openController.signal },
        );
        if (this.#storage !== null && typeof this.#storage.removeItem === cfg.ValueType.Function) {
          try {
            this.#storage.removeItem(BuilderDraftState.LegacyStorageKey);
          } catch {
          }
        }
        if (this.#destroyed || !this.#isOpen || openGen !== this.#openGeneration) {
          return;
        }
        const createdRecord = createdRes?.draft ?? createdRes;
        this.#applyLoadedDraftRecord(createdRecord);
        this.#setBanner(cfg.Text.ImportedLegacyInfo, cfg.BannerLevel.Info);
        importedLegacy = true;
      } catch (importError) {
        if (this.#destroyed || !this.#isOpen || openGen !== this.#openGeneration) {
          return;
        }
        if (!(importError instanceof Error && importError.name === cfg.AbortErrorName)) {
          this.#setBanner(ErrorText.of(importError), cfg.BannerLevel.Danger);
        }
      }
    }

    await this.#loadDraftsList({ append: false, openGen });
    if (this.#destroyed || !this.#isOpen || openGen !== this.#openGeneration) {
      return;
    }

    if (!importedLegacy) {
      const requestedId = typeof draftId === cfg.ValueType.String && draftId.trim().length > cfg.Zero
        ? draftId.trim()
        : null;
      if (requestedId !== null) {
        await this.#loadDraftById(requestedId, openGen);
      } else if (this.#activeDraftId === null && !this.#dirty && this.#draftsPage.items.length > cfg.Zero) {
        await this.#loadDraftById(this.#draftsPage.items[cfg.Zero].id, openGen);
      } else if (!this.#dirty) {
        this.#keepRender();
      } else {
        this.#syncHeaderAndRailInPlace();
      }
    } else {
      this.#render();
    }

    if (this.#openAbort === openController) {
      this.#openAbort = null;
    }
  }

  /**
   * @returns {Promise<void>}
   */
  async flushAndClose() {
    const cfg = BuilderView.Settings;
    this.#clearSaveTimer();
    this.#clearDraftSearchTimer();
    this.#clearBanner();
    this.#abortController(this.#openAbort);
    this.#openAbort = null;
    this.#abortController(this.#listAbort);
    this.#listAbort = null;
    this.#abortController(this.#draftActionAbort);
    this.#draftActionAbort = null;
    this.#abortController(this.#launchAbort);
    this.#launchAbort = null;
    this.#scenarioSection.close();
    this.#charactersSection.close();
    this.#worldSection?.close?.();
    this.#openingSection?.close?.();

    if (this.#dirty || this.#inFlightSavePromise !== null) {
      await this.#flushSave({ forClose: true });
    }

    this.#isOpen = false;
    this.#openGeneration += cfg.One;
    this.#launching = false;
    this.#busyDraftActionId = null;
  }

  /**
   * @param {{kind: string, index: number | null, isNew: boolean}} draftTarget
   * @param {Record<string, unknown>} nextCharacterDraft
   * @returns {void}
   */
  applyEditedCharacter(draftTarget, nextCharacterDraft) {
    const cfg = BuilderView.Settings;
    if (
      this.#destroyed ||
      draftTarget === null ||
      typeof draftTarget !== cfg.ValueType.Object ||
      nextCharacterDraft === null ||
      typeof nextCharacterDraft !== cfg.ValueType.Object
    ) {
      return;
    }
    let focusId = cfg.Empty;
    if (draftTarget.kind === BuilderCharactersSection.Settings.RolePlayer) {
      this.#draft.player = nextCharacterDraft;
      this.#draft.playerIncluded = true;
      focusId = BuilderDraftState.FieldIds.PlayerEditBtn;
    } else if (draftTarget.kind === BuilderCharactersSection.Settings.RoleCast) {
      if (draftTarget.isNew === true) {
        this.#draft.cast.push(nextCharacterDraft);
        focusId = `${BuilderDraftState.FieldIds.CastEditPrefix}${this.#draft.cast.length - cfg.One}`;
      } else if (
        Number.isInteger(draftTarget.index) &&
        draftTarget.index >= cfg.Zero &&
        draftTarget.index < this.#draft.cast.length
      ) {
        this.#draft.cast[draftTarget.index] = nextCharacterDraft;
        focusId = `${BuilderDraftState.FieldIds.CastEditPrefix}${draftTarget.index}`;
      } else {
        return;
      }
    } else {
      return;
    }
    this.#markDraftMutated();
    if (this.#isOpen) {
      this.#keepRender(focusId, { takeFocus: true });
    }
  }

  /**
   * @returns {void}
   */
  setModelCatalog() {
    if (
      !this.#destroyed &&
      this.#isOpen &&
      this.#activeSection === BuilderDraftState.Section.Scenario
    ) {
      this.#keepRender();
    }
  }

  /**
   * @returns {void}
   */
  destroy() {
    const cfg = BuilderView.Settings;
    this.#destroyed = true;
    this.#isOpen = false;
    this.#openGeneration += cfg.One;
    this.#clearSaveTimer();
    this.#clearDraftSearchTimer();
    this.#clearBanner();
    this.#abortController(this.#openAbort);
    this.#openAbort = null;
    this.#abortController(this.#listAbort);
    this.#listAbort = null;
    this.#abortController(this.#draftActionAbort);
    this.#draftActionAbort = null;
    this.#abortController(this.#launchAbort);
    this.#launchAbort = null;
    this.#abortController(this.#saveAbort);
    this.#saveAbort = null;
    this.#scenarioSection.destroy();
    this.#charactersSection.destroy();
    this.#worldSection?.destroy?.();
    this.#openingSection?.destroy?.();
  }

  /**
   * @param {Record<string, unknown>} record
   * @returns {void}
   */
  #applyLoadedDraftRecord(record) {
    const cfg = BuilderView.Settings;
    this.#draftSessionSeq += cfg.One;
    this.#activeDraftId = typeof record?.id === cfg.ValueType.String ? record.id : null;
    this.#activeSection = BuilderDraftState.SectionOrder.includes(record?.activeSection)
      ? record.activeSection
      : BuilderDraftState.Section.Scenario;
    this.#draft = BuilderDraftState.normalizeDraft(record?.draft, { settings: this.#getSettings() });
    this.#dirty = false;
    this.#saveStatus = this.#activeDraftId !== null ? cfg.SaveStatus.Saved : cfg.SaveStatus.Idle;
    this.#saveError = cfg.Empty;
    this.#invalidFieldId = null;
    this.#resetSectionsDraftUiState();
  }

  /**
   * @returns {void}
   */
  #resetSectionsDraftUiState() {
    this.#charactersSection.resetDraftUiState();
    this.#worldSection?.resetDraftUiState?.();
    this.#openingSection?.resetDraftUiState?.();
  }

  /**
   * @returns {void}
   */
  #markDraftMutated() {
    const cfg = BuilderView.Settings;
    if (this.#launching) {
      return;
    }
    if (this.#invalidFieldId !== null) {
      const invalidEl = this.#container.querySelector(`#${this.#invalidFieldId}`);
      if (invalidEl !== null) {
        invalidEl.removeAttribute(cfg.Attr.AriaInvalid);
      }
      this.#invalidFieldId = null;
    }
    this.#dirty = true;
    this.#saveSeq += cfg.One;
    if (this.#saveStatus !== cfg.SaveStatus.Saving) {
      this.#saveStatus = cfg.SaveStatus.Unsaved;
    }
    this.#syncHeaderAndRailInPlace();
    this.#clearSaveTimer();
    this.#saveTimer = setTimeout(() => {
      this.#saveTimer = null;
      void this.#flushSave({ forClose: false });
    }, this.#autoSaveDebounceMs);
  }

  /**
   * @param {{forClose?: boolean}} [options]
   * @returns {Promise<boolean>}
   */
  async #flushSave({ forClose = false } = {}) {
    const cfg = BuilderView.Settings;
    if (this.#destroyed || this.#launching || (!this.#isOpen && !forClose)) {
      return false;
    }
    this.#clearSaveTimer();
    if (!this.#dirty && this.#inFlightSavePromise === null) {
      return true;
    }
    while (this.#inFlightSavePromise !== null) {
      try {
        await this.#inFlightSavePromise;
      } catch {
      }
      if (this.#destroyed || this.#launching || (!this.#isOpen && !forClose)) {
        return false;
      }
      if (!this.#dirty && this.#inFlightSavePromise === null) {
        return true;
      }
    }

    while (this.#dirty && !this.#destroyed && !this.#launching && (this.#isOpen || forClose)) {
      const targetSeq = this.#saveSeq;
      const sessionSeq = this.#draftSessionSeq;
      const draftIdAtStart = this.#activeDraftId;
      const payload = {
        title: BuilderDraftState.sanitizeTitle(this.#draft.scenario.title),
        campaignType: this.#draft.campaignType,
        activeSection: this.#activeSection,
        draft: structuredClone(this.#draft),
      };
      this.#saveStatus = cfg.SaveStatus.Saving;
      this.#saveError = cfg.Empty;
      if (!this.#destroyed && this.#isOpen) {
        this.#syncHeaderAndRailInPlace();
      }

      const controller = new AbortController();
      this.#saveAbort = controller;
      const savePromise = draftIdAtStart === null
        ? this.#api.createBuilderDraft(payload, { signal: controller.signal })
        : this.#api.updateBuilderDraft(draftIdAtStart, payload, { signal: controller.signal });
      this.#inFlightSavePromise = savePromise;

      try {
        const response = await savePromise;
        if (this.#saveAbort === controller) {
          this.#saveAbort = null;
        }
        if (this.#inFlightSavePromise === savePromise) {
          this.#inFlightSavePromise = null;
        }
        if (
          this.#destroyed ||
          this.#launching ||
          sessionSeq !== this.#draftSessionSeq ||
          (draftIdAtStart !== null && this.#activeDraftId !== draftIdAtStart)
        ) {
          return false;
        }
        const savedRecord = response?.draft ?? response;
        if (typeof savedRecord?.id === cfg.ValueType.String) {
          if (draftIdAtStart === null && this.#activeDraftId === null) {
            this.#activeDraftId = savedRecord.id;
          }
          this.#upsertDraftSummary(savedRecord);
        }
        if (this.#saveSeq === targetSeq) {
          this.#dirty = false;
          this.#saveStatus = cfg.SaveStatus.Saved;
          if (this.#isOpen) {
            this.#syncHeaderAndRailInPlace();
          }
          return true;
        }
      } catch (saveError) {
        if (this.#saveAbort === controller) {
          this.#saveAbort = null;
        }
        if (this.#inFlightSavePromise === savePromise) {
          this.#inFlightSavePromise = null;
        }
        if (saveError instanceof Error && saveError.name === cfg.AbortErrorName) {
          return false;
        }
        if (
          this.#destroyed ||
          this.#launching ||
          sessionSeq !== this.#draftSessionSeq ||
          (draftIdAtStart !== null && this.#activeDraftId !== draftIdAtStart)
        ) {
          return false;
        }
        this.#saveStatus = cfg.SaveStatus.Error;
        this.#saveError = ErrorText.of(saveError);
        if (this.#isOpen) {
          this.#syncHeaderAndRailInPlace();
          if (!forClose) {
            this.#setBanner(this.#saveError, cfg.BannerLevel.Danger);
            this.#renderBannerOnly();
          }
        }
        return false;
      }
    }
    return !this.#dirty;
  }

  /**
   * @param {Record<string, unknown>} record
   * @returns {void}
   */
  #upsertDraftSummary(record) {
    const cfg = BuilderView.Settings;
    if (record === null || typeof record !== cfg.ValueType.Object || typeof record.id !== cfg.ValueType.String) {
      return;
    }
    const summary = {
      id: record.id,
      title: typeof record.title === cfg.ValueType.String ? record.title : cfg.Empty,
      campaignType: record.campaignType ?? this.#draft.campaignType,
      activeSection: record.activeSection ?? this.#activeSection,
      castCount: Array.isArray(record.draft?.cast) ? record.draft.cast.length : this.#draft.cast.length,
      glossaryCount: Array.isArray(record.draft?.world?.glossary)
        ? record.draft.world.glossary.length
        : this.#draft.world.glossary.length,
      hookCount: Array.isArray(record.draft?.scenario?.hooks)
        ? record.draft.scenario.hooks.length
        : this.#draft.scenario.hooks.length,
      createdAt: record.createdAt ?? null,
      updatedAt: record.updatedAt ?? null,
    };
    const existingIdx = this.#draftsPage.items.findIndex((item) => item.id === summary.id);
    if (existingIdx >= cfg.Zero) {
      const rest = this.#draftsPage.items.filter((item) => item.id !== summary.id);
      this.#draftsPage.items = [summary, ...rest];
    } else {
      this.#draftsPage.items = [summary, ...this.#draftsPage.items];
      this.#draftsPage.total += cfg.One;
    }
  }

  /**
   * @param {{append?: boolean, openGen?: number}} [options]
   * @returns {Promise<void>}
   */
  async #loadDraftsList({ append = false, openGen = this.#openGeneration } = {}) {
    const cfg = BuilderView.Settings;
    const afterCursor = append ? this.#draftsPage.nextCursor : null;
    if (append && afterCursor === null) {
      return;
    }
    this.#abortController(this.#listAbort);
    const controller = new AbortController();
    this.#listAbort = controller;
    const seq = ++this.#listSeq;

    if (append) {
      this.#draftsLoadingMore = true;
    } else {
      this.#draftsLoading = true;
    }
    if (!this.#destroyed && this.#isOpen && this.#draftsOpen) {
      this.#keepRender();
    }

    try {
      const queryTrimmed = this.#draftsQuery.trim();
      const response = await this.#api.listBuilderDrafts({
        limit: cfg.PageLimit,
        after: afterCursor,
        q: queryTrimmed.length > cfg.Zero ? queryTrimmed : null,
        signal: controller.signal,
      });
      if (this.#destroyed || !this.#isOpen || openGen !== this.#openGeneration || seq !== this.#listSeq) {
        return;
      }
      const incoming = Array.isArray(response?.items) ? response.items : [];
      const items = append ? [...this.#draftsPage.items, ...incoming] : [...incoming];
      const total = Number.isInteger(response?.total) ? response.total : items.length;
      const nextCursor = response?.nextCursor ?? null;
      this.#draftsPage = { items, total, nextCursor, loaded: true };
    } catch (listError) {
      if (this.#destroyed || !this.#isOpen || openGen !== this.#openGeneration || seq !== this.#listSeq) {
        return;
      }
      if (!(listError instanceof Error && listError.name === cfg.AbortErrorName)) {
        this.#setBanner(ErrorText.of(listError), cfg.BannerLevel.Danger);
      }
    } finally {
      if (this.#listAbort === controller) {
        this.#listAbort = null;
      }
      if (!this.#destroyed && this.#isOpen && openGen === this.#openGeneration && seq === this.#listSeq) {
        this.#draftsLoading = false;
        this.#draftsLoadingMore = false;
        if (this.#draftsOpen) {
          this.#keepRender();
        } else {
          this.#syncHeaderAndRailInPlace();
        }
      }
    }
  }

  /**
   * @param {string} targetDraftId
   * @param {number} [openGen]
   * @returns {Promise<void>}
   */
  async #loadDraftById(targetDraftId, openGen = this.#openGeneration) {
    const cfg = BuilderView.Settings;
    this.#abortController(this.#draftActionAbort);
    const controller = new AbortController();
    this.#draftActionAbort = controller;
    this.#busyDraftActionId = targetDraftId;
    if (!this.#destroyed && this.#isOpen) {
      this.#render();
    }
    try {
      const response = await this.#api.getBuilderDraft(targetDraftId, { signal: controller.signal });
      if (this.#destroyed || !this.#isOpen || openGen !== this.#openGeneration) {
        return;
      }
      const loaded = response?.draft ?? response ?? null;
      if (loaded === null || typeof loaded !== cfg.ValueType.Object) {
        this.#setBanner(cfg.Errors.DraftNotFound, cfg.BannerLevel.Danger);
      } else {
        this.#applyLoadedDraftRecord(loaded);
        this.#draftsOpen = false;
      }
    } catch (loadError) {
      if (this.#destroyed || !this.#isOpen || openGen !== this.#openGeneration) {
        return;
      }
      if (!(loadError instanceof Error && loadError.name === cfg.AbortErrorName)) {
        this.#setBanner(ErrorText.of(loadError), cfg.BannerLevel.Danger);
      }
    } finally {
      if (this.#draftActionAbort === controller) {
        this.#draftActionAbort = null;
      }
      if (!this.#destroyed && this.#isOpen && openGen === this.#openGeneration) {
        this.#busyDraftActionId = null;
        this.#render();
      }
    }
  }

  /**
   * @param {string} nextSection
   * @returns {void}
   */
  #selectSection(nextSection) {
    if (!BuilderDraftState.SectionOrder.includes(nextSection) || nextSection === this.#activeSection) {
      return;
    }
    this.#activeSection = nextSection;
    this.#invalidFieldId = null;
    if (this.#activeDraftId !== null || this.#dirty) {
      this.#markDraftMutated();
    }
    this.#keepRender();
  }

  /**
   * @returns {void}
   */
  #syncHeaderAndRailInPlace() {
    const cfg = BuilderView.Settings;
    if (this.#documentRef === null) {
      return;
    }
    if (this.#draftTitleEl !== null) {
      const trimmedTitle = this.#draft.scenario.title.trim();
      this.#draftTitleEl.textContent = trimmedTitle.length > cfg.Zero ? trimmedTitle : cfg.Text.UntitledDraft;
    }
    if (this.#draftsToggleBtnEl !== null) {
      this.#draftsToggleBtnEl.textContent = `${cfg.Text.SavedDraftsPrefix}${this.#draftsPage.total}${cfg.Text.SavedDraftsSuffix}`;
    }
    if (this.#autoSaveGroupEl !== null) {
      this.#populateAutoSaveGroup(this.#autoSaveGroupEl);
    }
    const statuses = BuilderDraftState.computeSectionStatuses(this.#draft);
    for (const sectionId of BuilderDraftState.SectionOrder) {
      const dotEl = this.#statusDotEls.get(sectionId);
      if (dotEl !== undefined) {
        dotEl.className = `${cfg.StatusDotPrefix}${statuses[sectionId]}`;
      }
    }
  }

  /**
   * @param {HTMLElement} groupEl
   * @returns {void}
   */
  #populateAutoSaveGroup(groupEl) {
    const cfg = BuilderView.Settings;
    const pill = this.#documentRef.createElement(cfg.Tag.Span);
    pill.id = cfg.Ids.AutoSaveStatus;
    if (this.#saveStatus === cfg.SaveStatus.Saved) {
      pill.className = cfg.Css.AutoSavePillSuccess;
      pill.textContent = cfg.Text.StatusSaved;
    } else if (this.#saveStatus === cfg.SaveStatus.Saving) {
      pill.className = cfg.Css.AutoSavePill;
      pill.textContent = cfg.Text.StatusSaving;
    } else if (this.#saveStatus === cfg.SaveStatus.Unsaved) {
      pill.className = cfg.Css.AutoSavePillWarning;
      pill.textContent = cfg.Text.StatusUnsaved;
    } else if (this.#saveStatus === cfg.SaveStatus.Error) {
      pill.className = cfg.Css.AutoSavePillDanger;
      pill.textContent = cfg.Text.StatusError;
      if (this.#saveError.length > cfg.Zero) {
        pill.title = this.#saveError;
      }
    } else {
      pill.className = cfg.Css.AutoSavePill;
      pill.textContent = cfg.Text.StatusNotSaved;
    }

    if (this.#saveStatus === cfg.SaveStatus.Error) {
      const retryBtn = this.#createButton(cfg.Text.RetrySave, {
        id: cfg.Ids.AutoSaveRetryBtn,
        compact: true,
        onClick: () => {
          this.#dirty = true;
          void this.#flushSave({ forClose: false });
        },
      });
      groupEl.replaceChildren(pill, retryBtn);
    } else {
      groupEl.replaceChildren(pill);
    }
  }

  /**
   * @returns {void}
   */
  #renderBannerOnly() {
    const cfg = BuilderView.Settings;
    const alertHost = this.#container.querySelector(`#${cfg.Ids.AlertHost}`);
    if (alertHost === null) {
      return;
    }
    if (this.#banner === null) {
      alertHost.replaceChildren();
      return;
    }
    let className = cfg.Css.AlertInfo;
    if (this.#banner.level === cfg.BannerLevel.Success) {
      className = cfg.Css.AlertSuccess;
    } else if (this.#banner.level === cfg.BannerLevel.Warning) {
      className = cfg.Css.AlertWarning;
    } else if (this.#banner.level === cfg.BannerLevel.Danger) {
      className = cfg.Css.AlertDanger;
    }
    const bannerEl = AlertBanner.build({
      documentRef: this.#documentRef,
      message: this.#banner.message,
      className,
      isAlertRole: this.#banner.level === cfg.BannerLevel.Danger,
      onDismiss: () => {
        this.#clearBanner();
        this.#renderBannerOnly();
      },
    });
    alertHost.replaceChildren(bannerEl);
  }

  /**
   * @param {string} [returnFocusId]
   * @param {{takeFocus?: boolean}} [options]
   * @returns {void}
   */
  #keepRender(returnFocusId = BuilderView.Settings.Empty, { takeFocus = false } = {}) {
    if (this.#documentRef === null || this.#destroyed || !this.#isOpen) {
      return;
    }
    const cfg = BuilderView.Settings;
    FocusKeeper.keep({
      documentRef: this.#documentRef,
      containerElement: this.#container,
      scrollSelector: cfg.ScrollSelector,
      renderFn: () => {
        this.#render();
      },
      returnFocusId,
    });
    if (takeFocus && returnFocusId.length > cfg.Zero) {
      const targetEl = this.#container.querySelector(`#${returnFocusId}`);
      if (targetEl !== null && typeof targetEl.focus === cfg.ValueType.Function) {
        targetEl.focus({ preventScroll: true });
      }
    }
  }

  /**
   * @returns {void}
   * @throws {Error}
   */
  #render() {
    if (this.#documentRef === null || this.#destroyed || !this.#isOpen) {
      return;
    }
    const cfg = BuilderView.Settings;
    const isBusy = this.#launching || this.#busyDraftActionId !== null;
    const statuses = BuilderDraftState.computeSectionStatuses(this.#draft);
    const activeIndex = BuilderDraftState.SectionOrder.indexOf(this.#activeSection);

    const shell = this.#documentRef.createElement(cfg.Tag.Div);
    shell.id = cfg.Ids.Shell;
    shell.className = cfg.Css.Shell;

    const topbar = this.#documentRef.createElement(cfg.Tag.Header);
    topbar.className = cfg.Css.Topbar;

    const topbarLeft = this.#documentRef.createElement(cfg.Tag.Div);
    topbarLeft.className = cfg.Css.TopbarLeft;

    const draftTitle = this.#documentRef.createElement(cfg.Tag.HeadingTwo);
    draftTitle.id = cfg.Ids.DraftTitle;
    draftTitle.className = cfg.Css.DraftTitle;
    draftTitle.textContent = this.#draft.scenario.title.trim() || cfg.Text.UntitledDraft;
    this.#draftTitleEl = draftTitle;

    const autoSaveGroup = this.#documentRef.createElement(cfg.Tag.Div);
    autoSaveGroup.className = cfg.Css.AutoSaveGroup;
    this.#populateAutoSaveGroup(autoSaveGroup);
    this.#autoSaveGroupEl = autoSaveGroup;

    topbarLeft.append(draftTitle, autoSaveGroup);

    const topbarRight = this.#documentRef.createElement(cfg.Tag.Div);
    topbarRight.className = cfg.Css.TopbarRight;

    const draftsToggleBtn = this.#createButton(
      `${cfg.Text.SavedDraftsPrefix}${this.#draftsPage.total}${cfg.Text.SavedDraftsSuffix}`,
      {
        id: cfg.Ids.DraftsToggleBtn,
        compact: true,
        disabled: isBusy,
        onClick: () => {
          this.#draftsOpen = !this.#draftsOpen;
          this.#render();
          if (this.#draftsOpen && !this.#draftsPage.loaded) {
            void this.#loadDraftsList({ append: false });
          }
        },
      },
    );
    draftsToggleBtn.setAttribute(cfg.Attr.AriaExpanded, this.#draftsOpen ? cfg.Attr.True : cfg.Attr.False);
    this.#draftsToggleBtnEl = draftsToggleBtn;

    const newDraftBtn = this.#createButton(cfg.Text.NewDraft, {
      id: cfg.Ids.NewDraftBtn,
      compact: true,
      disabled: isBusy,
      onClick: async () => {
        if (this.#dirty || this.#inFlightSavePromise !== null) {
          const saved = await this.#flushSave({ forClose: false });
          if (!saved) {
            return;
          }
        }
        if (this.#destroyed || !this.#isOpen) {
          return;
        }
        this.#draftSessionSeq += cfg.One;
        this.#activeDraftId = null;
        this.#activeSection = BuilderDraftState.Section.Scenario;
        this.#draft = BuilderDraftState.createEmptyDraft({ settings: this.#getSettings() });
        this.#dirty = false;
        this.#saveStatus = cfg.SaveStatus.Idle;
        this.#saveError = cfg.Empty;
        this.#invalidFieldId = null;
        this.#draftsOpen = false;
        this.#resetSectionsDraftUiState();
        this.#clearBanner();
        this.#render();
      },
    });

    const backToPlayBtn = this.#createButton(cfg.Text.BackToPlay, {
      id: cfg.Ids.BackToPlayBtn,
      compact: true,
      disabled: this.#launching,
      onClick: () => {
        this.#onBackToPlay();
      },
    });

    topbarRight.append(draftsToggleBtn, newDraftBtn, backToPlayBtn);
    topbar.append(topbarLeft, topbarRight);
    shell.append(topbar);

    if (this.#draftsOpen) {
      const draftsPanel = this.#documentRef.createElement(cfg.Tag.Section);
      draftsPanel.id = cfg.Ids.DraftsPanel;
      draftsPanel.className = cfg.Css.DraftsPanel;

      const searchInput = this.#documentRef.createElement(cfg.Tag.Input);
      searchInput.id = cfg.Ids.DraftsSearch;
      searchInput.type = cfg.InputType.Search;
      searchInput.className = cfg.Css.FieldControl;
      searchInput.placeholder = cfg.Text.SearchDraftsPlaceholder;
      searchInput.value = this.#draftsQuery;
      searchInput.disabled = isBusy;
      searchInput.addEventListener(cfg.Event.Input, () => {
        this.#draftsQuery = searchInput.value;
        this.#clearDraftSearchTimer();
        this.#draftsSearchTimer = setTimeout(() => {
          this.#draftsSearchTimer = null;
          void this.#loadDraftsList({ append: false });
        }, this.#searchDebounceMs);
      });
      draftsPanel.append(searchInput);

      if (this.#draftsLoading && this.#draftsPage.items.length === cfg.Zero) {
        const loadingP = this.#documentRef.createElement(cfg.Tag.Paragraph);
        loadingP.className = cfg.Css.Meta;
        loadingP.textContent = cfg.Text.LoadingDrafts;
        draftsPanel.append(loadingP);
      } else if (this.#draftsPage.items.length === cfg.Zero) {
        const emptyP = this.#documentRef.createElement(cfg.Tag.Paragraph);
        emptyP.className = cfg.Css.Meta;
        emptyP.textContent = cfg.Text.EmptyDrafts;
        draftsPanel.append(emptyP);
      } else {
        const listEl = this.#documentRef.createElement(cfg.Tag.Div);
        listEl.className = cfg.Css.DraftList;
        for (const item of this.#draftsPage.items) {
          const isCurrent = item.id === this.#activeDraftId;
          const card = this.#documentRef.createElement(cfg.Tag.Div);
          card.className = isCurrent ? cfg.Css.DraftCardActive : cfg.Css.DraftCard;

          const cardTop = this.#documentRef.createElement(cfg.Tag.Div);
          cardTop.className = cfg.Css.ActionsSplit;
          const titleSpan = this.#documentRef.createElement(cfg.Tag.Span);
          titleSpan.className = cfg.Css.ItemTitle;
          titleSpan.textContent = item.title?.trim() || cfg.Text.UntitledDraft;
          const badgeGroup = this.#documentRef.createElement(cfg.Tag.Div);
          badgeGroup.className = cfg.Css.HeaderActions;
          const typeBadge = this.#documentRef.createElement(cfg.Tag.Span);
          typeBadge.className = cfg.Css.TagPill;
          typeBadge.textContent = item.campaignType;
          badgeGroup.append(typeBadge);
          if (isCurrent) {
            const activeBadge = this.#documentRef.createElement(cfg.Tag.Span);
            activeBadge.className = cfg.Css.TagPill;
            activeBadge.textContent = cfg.Text.ActiveBadge;
            badgeGroup.append(activeBadge);
          }
          cardTop.append(titleSpan, badgeGroup);

          const meta = this.#documentRef.createElement(cfg.Tag.Span);
          meta.className = cfg.Css.Meta;
          meta.textContent = `${item.castCount ?? cfg.Zero}${cfg.Text.CastCountSuffix}${cfg.Text.DotSep}${item.hookCount ?? cfg.Zero}${cfg.Text.HooksCountSuffix}${cfg.Text.DotSep}${item.glossaryCount ?? cfg.Zero}${cfg.Text.LoreCountSuffix}`;

          const cardActions = this.#documentRef.createElement(cfg.Tag.Div);
          cardActions.className = cfg.Css.ActionsEnd;
          cardActions.append(
            this.#createButton(cfg.Text.Resume, {
              id: `${cfg.Ids.DraftResumePrefix}${item.id}`,
              compact: true,
              disabled: isBusy || isCurrent,
              onClick: async () => {
                if (this.#dirty || this.#inFlightSavePromise !== null) {
                  const saved = await this.#flushSave({ forClose: false });
                  if (!saved) {
                    return;
                  }
                }
                if (!this.#destroyed && this.#isOpen) {
                  await this.#loadDraftById(item.id);
                }
              },
            }),
            this.#createButton(cfg.Text.Duplicate, {
              id: `${cfg.Ids.DraftDuplicatePrefix}${item.id}`,
              compact: true,
              disabled: isBusy,
              busy: this.#busyDraftActionId === item.id,
              busyLabel: cfg.Text.Duplicating,
              onClick: async () => {
                const openGen = this.#openGeneration;
                this.#abortController(this.#draftActionAbort);
                const controller = new AbortController();
                this.#draftActionAbort = controller;
                this.#busyDraftActionId = item.id;
                this.#render();
                try {
                  const res = await this.#api.duplicateBuilderDraft(item.id, {}, { signal: controller.signal });
                  if (this.#destroyed || !this.#isOpen || openGen !== this.#openGeneration) {
                    return;
                  }
                  const dupRecord = res?.draft ?? res;
                  if (dupRecord !== null && typeof dupRecord === cfg.ValueType.Object) {
                    this.#upsertDraftSummary(dupRecord);
                  }
                  this.#setBanner(cfg.Text.DuplicatedDraftSuccess, cfg.BannerLevel.Success);
                } catch (dupError) {
                  if (this.#destroyed || !this.#isOpen || openGen !== this.#openGeneration) {
                    return;
                  }
                  if (!(dupError instanceof Error && dupError.name === cfg.AbortErrorName)) {
                    this.#setBanner(ErrorText.of(dupError), cfg.BannerLevel.Danger);
                  }
                } finally {
                  if (this.#draftActionAbort === controller) {
                    this.#draftActionAbort = null;
                  }
                  if (!this.#destroyed && this.#isOpen && openGen === this.#openGeneration) {
                    this.#busyDraftActionId = null;
                    this.#render();
                  }
                }
              },
            }),
            this.#createButton(cfg.Text.Delete, {
              id: `${cfg.Ids.DraftDeletePrefix}${item.id}`,
              variant: cfg.Variant.Danger,
              disabled: isBusy,
              onClick: () => {
                const draftLabel = item.title?.trim() || cfg.Text.UntitledDraft;
                this.#confirmModal.open({
                  title: cfg.Text.DeleteDraftTitle,
                  message: `${cfg.Text.DeleteDraftMsgPrefix}${draftLabel}${cfg.Text.DeleteDraftMsgSuffix}`,
                  confirmLabel: cfg.Text.DeleteDraftConfirm,
                  busyLabel: cfg.Text.DeleteDraftBusy,
                  onConfirm: async () => {
                    const openGen = this.#openGeneration;
                    const isDeletingActive = this.#activeDraftId === item.id;
                    const wasDirty = this.#dirty;
                    if (isDeletingActive) {
                      this.#clearSaveTimer();
                      this.#abortController(this.#saveAbort);
                      this.#saveAbort = null;
                      this.#draftSessionSeq += cfg.One;
                      this.#dirty = false;
                    }
                    try {
                      await this.#api.deleteBuilderDraft(item.id);
                    } catch (deleteError) {
                      if (isDeletingActive && this.#activeDraftId === item.id) {
                        this.#dirty = wasDirty;
                      }
                      throw deleteError;
                    }
                    if (this.#destroyed || !this.#isOpen || openGen !== this.#openGeneration) {
                      return;
                    }
                    this.#draftsPage.items = this.#draftsPage.items.filter((entry) => entry.id !== item.id);
                    this.#draftsPage.total = Math.max(cfg.Zero, this.#draftsPage.total - cfg.One);
                    if (isDeletingActive) {
                      this.#activeDraftId = null;
                      this.#dirty = false;
                      this.#saveStatus = cfg.SaveStatus.Idle;
                      this.#saveError = cfg.Empty;
                      this.#draft = BuilderDraftState.createEmptyDraft({ settings: this.#getSettings() });
                      this.#activeSection = BuilderDraftState.Section.Scenario;
                      this.#resetSectionsDraftUiState();
                    }
                    this.#setBanner(cfg.Text.DeletedDraftSuccess, cfg.BannerLevel.Success);
                    this.#render();
                  },
                });
              },
            }),
          );

          card.append(cardTop, meta, cardActions);
          listEl.append(card);
        }
        draftsPanel.append(listEl);

        if (this.#draftsPage.nextCursor !== null) {
          const moreRow = this.#documentRef.createElement(cfg.Tag.Div);
          moreRow.className = cfg.Css.ActionsEnd;
          moreRow.append(
            this.#createButton(cfg.Text.LoadMore, {
              id: cfg.Ids.DraftsLoadMoreBtn,
              compact: true,
              disabled: isBusy || this.#draftsLoadingMore,
              busy: this.#draftsLoadingMore,
              busyLabel: cfg.Text.Loading,
              onClick: () => {
                void this.#loadDraftsList({ append: true });
              },
            }),
          );
          draftsPanel.append(moreRow);
        }
      }

      shell.append(draftsPanel);
    }

    const body = this.#documentRef.createElement(cfg.Tag.Div);
    body.className = cfg.Css.Body;

    const rail = this.#documentRef.createElement(cfg.Tag.Nav);
    rail.className = cfg.Css.Rail;
    rail.setAttribute(cfg.Attr.AriaLabel, cfg.Text.RailAriaLabel);
    this.#statusDotEls.clear();

    for (const secDef of BuilderDraftState.SectionDefs) {
      const isCurrent = secDef.id === this.#activeSection;
      const btn = this.#documentRef.createElement(cfg.Tag.Button);
      btn.id = `${cfg.SectionBtnPrefix}${secDef.id}`;
      btn.type = cfg.InputType.Button;
      btn.className = isCurrent ? cfg.Css.RailBtnActive : cfg.Css.RailBtn;
      btn.disabled = this.#launching;
      if (isCurrent) {
        btn.setAttribute(cfg.Attr.AriaCurrent, cfg.Attr.Step);
      }

      const dot = this.#documentRef.createElement(cfg.Tag.Span);
      dot.id = `${cfg.Ids.StatusDotPrefix}${secDef.id}`;
      dot.className = `${cfg.StatusDotPrefix}${statuses[secDef.id]}`;
      this.#statusDotEls.set(secDef.id, dot);

      const labelSpan = this.#documentRef.createElement(cfg.Tag.Span);
      labelSpan.textContent = secDef.label;

      btn.append(dot, labelSpan);
      btn.addEventListener(cfg.Event.Click, () => {
        this.#selectSection(secDef.id);
      });
      rail.append(btn);
    }

    const mainCol = this.#documentRef.createElement(cfg.Tag.Div);
    mainCol.className = cfg.Css.Main;

    const alertHost = this.#documentRef.createElement(cfg.Tag.Div);
    alertHost.id = cfg.Ids.AlertHost;
    mainCol.append(alertHost);

    const sectionHost = this.#documentRef.createElement(cfg.Tag.Div);
    sectionHost.id = cfg.Ids.SectionHost;

    if (this.#activeSection === BuilderDraftState.Section.Scenario) {
      this.#scenarioSection.render(sectionHost, this.#draft, { disabled: isBusy });
    } else if (this.#activeSection === BuilderDraftState.Section.Player) {
      this.#charactersSection.renderPlayer(sectionHost, this.#draft, { disabled: isBusy });
    } else if (this.#activeSection === BuilderDraftState.Section.Cast) {
      this.#charactersSection.renderCast(sectionHost, this.#draft, { disabled: isBusy });
    } else if (this.#activeSection === BuilderDraftState.Section.World) {
      this.#worldSection.render(sectionHost, this.#draft, { disabled: isBusy });
    } else if (this.#activeSection === BuilderDraftState.Section.Opening) {
      this.#openingSection.render(sectionHost, this.#draft, { disabled: isBusy });
    }

    mainCol.append(sectionHost);

    const footer = this.#documentRef.createElement(cfg.Tag.Div);
    footer.className = cfg.Css.Footer;

    const backBtn = this.#createButton(cfg.Text.Back, {
      id: cfg.Ids.NavBackBtn,
      disabled: isBusy || activeIndex <= cfg.Zero,
      onClick: () => {
        if (activeIndex > cfg.Zero) {
          this.#selectSection(BuilderDraftState.SectionOrder[activeIndex - cfg.One]);
        }
      },
    });

    const isLastSection = activeIndex === BuilderDraftState.SectionOrder.length - cfg.One;
    const rightBtn = isLastSection
      ? this.#createButton(cfg.Text.CreateCampaign, {
          id: cfg.Ids.CreateCampaignBtn,
          variant: cfg.Variant.Primary,
          disabled: isBusy,
          busy: this.#launching,
          busyLabel: cfg.Text.CreatingCampaign,
          onClick: async () => {
            if (this.#launching) {
              return;
            }
            const validation = BuilderDraftState.validateFullDraft(this.#draft);
            if (!validation.valid) {
              const firstError = validation.errors[cfg.Zero];
              const focusFieldId = firstError.summaryFieldId ?? firstError.fieldId;
              this.#activeSection = firstError.section;
              this.#invalidFieldId = focusFieldId;
              const shouldExpandCadence =
                firstError.expandCadenceSection === true ||
                firstError.fieldId.startsWith(BuilderDraftState.FieldIds.CadencePrefix);
              const shouldExpandProseDials = firstError.expandProseDialsSection === true;
              if (shouldExpandCadence) {
                this.#scenarioSection.expandModelsCadence();
              }
              if (shouldExpandProseDials) {
                this.#scenarioSection.expandProseDials();
              }
              if (firstError.expandTableSection === true) {
                this.#worldSection.expandTableSection?.();
              }
              this.#setBanner(firstError.message, cfg.BannerLevel.Danger);
              this.#render();
              if (firstError.expandTableSection === true) {
                const tableSection = this.#container.querySelector(`#${cfg.TableSectionId}`);
                if (tableSection !== null) {
                  tableSection.open = true;
                }
              }
              if (shouldExpandCadence) {
                const cadenceSection = this.#container.querySelector(`#${cfg.ModelsCadenceSectionId}`);
                if (cadenceSection !== null) {
                  cadenceSection.open = true;
                }
              }
              if (shouldExpandProseDials) {
                const proseDialsSection = this.#container.querySelector(`#${cfg.ProseDialsSectionId}`);
                if (proseDialsSection !== null) {
                  proseDialsSection.open = true;
                }
              }
              const targetField = this.#container.querySelector(`#${focusFieldId}`);
              if (targetField !== null) {
                targetField.setAttribute(cfg.Attr.AriaInvalid, cfg.Attr.True);
                if (typeof targetField.focus === cfg.ValueType.Function) {
                  targetField.focus();
                }
              }
              return;
            }

            const openGen = this.#openGeneration;
            this.#clearSaveTimer();
            this.#abortController(this.#saveAbort);
            this.#saveAbort = null;
            this.#draftSessionSeq += cfg.One;
            this.#abortController(this.#launchAbort);
            const controller = new AbortController();
            this.#launchAbort = controller;
            this.#launching = true;
            this.#clearBanner();
            this.#render();

            try {
              const payload = BuilderDraftState.toWizardPayload(this.#draft, {
                draftId: this.#activeDraftId,
                settings: this.#getSettings(),
              });
              const created = await this.#api.createCampaignFromWizard(payload, { signal: controller.signal });
              if (this.#destroyed || !this.#isOpen || openGen !== this.#openGeneration) {
                return;
              }
              if (this.#activeDraftId !== null) {
                const deletedId = this.#activeDraftId;
                this.#draftsPage.items = this.#draftsPage.items.filter((entry) => entry.id !== deletedId);
                this.#draftsPage.total = Math.max(cfg.Zero, this.#draftsPage.total - cfg.One);
              }
              this.#activeDraftId = null;
              this.#dirty = false;
              this.#saveStatus = cfg.SaveStatus.Idle;
              this.#draft = BuilderDraftState.createEmptyDraft({ settings: this.#getSettings() });
              this.#activeSection = BuilderDraftState.Section.Scenario;
              this.#resetSectionsDraftUiState();
              this.#launching = false;
              await this.#onCampaignCreated(created);
            } catch (launchError) {
              if (this.#destroyed || !this.#isOpen || openGen !== this.#openGeneration) {
                return;
              }
              this.#launching = false;
              if (!(launchError instanceof Error && launchError.name === cfg.AbortErrorName)) {
                this.#setBanner(ErrorText.of(launchError), cfg.BannerLevel.Danger);
              }
              this.#render();
            } finally {
              if (this.#launchAbort === controller) {
                this.#launchAbort = null;
              }
            }
          },
        })
      : this.#createButton(cfg.Text.Next, {
          id: cfg.Ids.NavNextBtn,
          variant: cfg.Variant.Primary,
          disabled: isBusy,
          onClick: () => {
            if (activeIndex < BuilderDraftState.SectionOrder.length - cfg.One) {
              this.#selectSection(BuilderDraftState.SectionOrder[activeIndex + cfg.One]);
            }
          },
        });

    footer.append(backBtn, rightBtn);
    mainCol.append(footer);

    body.append(rail, mainCol);
    shell.append(body);
    this.#container.replaceChildren(shell);
    this.#renderBannerOnly();

    if (this.#invalidFieldId !== null) {
      const invalidEl = this.#container.querySelector(`#${this.#invalidFieldId}`);
      if (invalidEl !== null) {
        invalidEl.setAttribute(cfg.Attr.AriaInvalid, cfg.Attr.True);
      }
    }
  }

  /**
   * @returns {void}
   */
  #clearSaveTimer() {
    if (this.#saveTimer !== null) {
      clearTimeout(this.#saveTimer);
      this.#saveTimer = null;
    }
  }

  /**
   * @returns {void}
   */
  #clearDraftSearchTimer() {
    if (this.#draftsSearchTimer !== null) {
      clearTimeout(this.#draftsSearchTimer);
      this.#draftsSearchTimer = null;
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
  #setBanner(message, level = BuilderView.Settings.BannerLevel.Info) {
    const cfg = BuilderView.Settings;
    this.#clearBanner();
    this.#banner = { message, level };
    if (level === cfg.BannerLevel.Success) {
      this.#bannerAutoDismissCancel = AlertBanner.scheduleAutoDismiss(() => {
        if (this.#destroyed || !this.#isOpen) {
          return;
        }
        this.#banner = null;
        this.#bannerAutoDismissCancel = null;
        this.#renderBannerOnly();
      }, this.#successAutoDismissMs);
    }
  }

  /**
   * @param {string} label
   * @param {{id?: string, variant?: string, compact?: boolean, disabled?: boolean, busy?: boolean, busyLabel?: string, onClick?: (() => void) | null}} [options]
   * @returns {HTMLButtonElement}
   */
  #createButton(
    label,
    {
      id = BuilderView.Settings.Empty,
      variant = BuilderView.Settings.Variant.Secondary,
      compact = false,
      disabled = false,
      busy = false,
      busyLabel = label,
      onClick = null,
    } = {},
  ) {
    const cfg = BuilderView.Settings;
    const btn = this.#documentRef.createElement(cfg.Tag.Button);
    btn.type = cfg.InputType.Button;
    if (id.length > cfg.Zero) {
      btn.id = id;
    }
    if (variant === cfg.Variant.Primary) {
      btn.className = busy ? cfg.Css.ButtonPrimaryLoading : cfg.Css.ButtonPrimary;
    } else if (variant === cfg.Variant.Danger) {
      btn.className = cfg.Css.ButtonDangerCompact;
    } else if (compact) {
      btn.className = busy ? cfg.Css.ButtonSecondaryCompactLoading : cfg.Css.ButtonSecondaryCompact;
    } else {
      btn.className = cfg.Css.ButtonSecondary;
    }
    btn.textContent = busy ? busyLabel : label;
    btn.disabled = disabled || busy;
    if (typeof onClick === cfg.ValueType.Function) {
      btn.addEventListener(cfg.Event.Click, onClick);
    }
    return btn;
  }
}
