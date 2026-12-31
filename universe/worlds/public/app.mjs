import { WorldsApi } from './api.mjs';
import { AlertBanner } from './components/AlertBanner.mjs';
import { AppearancePrefs } from './components/AppearancePrefs.mjs';
import { AvatarEditorModal } from './components/AvatarEditorModal.mjs';
import { BuilderView } from './components/BuilderView.mjs';
import { CampaignEditorView } from './components/CampaignEditorView.mjs';
import { CampaignIcon } from './components/CampaignIcon.mjs';
import { CharacterEditorView } from './components/CharacterEditorView.mjs';
import { CharacterModal } from './components/CharacterModal.mjs';
import { ChatView } from './components/ChatView.mjs';
import { ComposerBar } from './components/ComposerBar.mjs';
import { ConfirmModal } from './components/ConfirmModal.mjs';
import { ErrorText } from './components/ErrorText.mjs';
import { InspectorDrawer } from './components/InspectorDrawer.mjs';
import { LibraryView } from './components/LibraryView.mjs';
import { SceneImageModal } from './components/SceneImageModal.mjs';
import { SceneRibbon } from './components/SceneRibbon.mjs';
import { StoryReminderPanel } from './components/StoryReminderPanel.mjs';
import { WorldDefaultChoices } from './components/WorldDefaultChoices.mjs';

export class WorldsApp {
  static BrainRefreshDebounceMs = 500;
  static BookkeepingPollIntervalMs = 1500;
  static SyncUi = Object.freeze({
    HealthPollIntervalMs: 10_000,
    VisibilityChangeEvent: 'visibilitychange',
    ConflictStatusCode: 409,
    BannerKeySeparator: ':',
    DefaultSavedMessage: 'Saved snapshot to cloud.',
    DefaultStatusUpdatedMessage: 'Cloud sync status updated.',
    Modes: Object.freeze({
      R2: 'r2',
      LocalOnly: 'local_only',
      Configured: 'configured',
    }),
    Statuses: Object.freeze({
      LocalOnly: 'local_only',
      ForeignBucket: 'foreign_bucket',
      Conflict: 'conflict',
      Error: 'error',
      ConflictBackedUp: 'conflict_backed_up',
      Offline: 'offline',
      Saving: 'saving',
      Unsaved: 'unsaved',
      Synced: 'synced',
      Saved: 'saved',
      InSync: 'in_sync',
      Unchanged: 'unchanged',
      Pulled: 'pulled',
      Initialized: 'initialized',
      Recovered: 'recovered',
      Ready: 'ready',
    }),
    SyncedStatuses: Object.freeze([
      'synced',
      'saved',
      'in_sync',
      'unchanged',
      'pulled',
      'initialized',
      'recovered',
      'ready',
    ]),
    BannerStatuses: Object.freeze(['conflict', 'conflict_backed_up', 'error']),
    Labels: Object.freeze({
      LocalOnly: 'Local only',
      ForeignBucket: 'Bucket guard error',
      Conflict: 'Cloud conflict',
      Error: 'Sync error',
      ConflictBackedUp: 'Conflict backed up',
      Offline: 'Cloud offline',
      Saving: 'Saving...',
      Unsaved: 'Unsaved changes',
      Synced: 'Cloud synced',
      SaveToCloud: 'Save to Cloud',
    }),
    Classes: Object.freeze({
      Pill: 'status-pill',
      PillSuccess: 'status-pill is-success',
      PillWarning: 'status-pill is-warning',
      PillDanger: 'status-pill is-danger',
      SaveButton: 'btn btn-secondary btn-compact',
      SaveButtonLoading: 'btn btn-secondary btn-compact is-loading',
    }),
    BannerLevels: Object.freeze({
      Info: 'info',
      Success: 'success',
      Warning: 'warning',
      Danger: 'danger',
    }),
    Tooltips: Object.freeze({
      LocalOnly: 'Local SQLite only (cloud sync not configured).',
      ForeignBucket: 'Cloud bucket guard blocked sync.',
      Conflict: 'Remote cloud snapshot has newer changes.',
      Error: 'Cloud sync error.',
      ConflictBackedUp: 'Local changes were backed up before pulling cloud snapshot.',
      Offline: 'Cloud sync offline; changes are saved locally.',
      Saving: 'Saving snapshot to cloud...',
      UnsavedPrefix: 'Unsaved local changes',
      NextAutoSavePrefix: ' (auto-save scheduled for ',
      NextAutoSaveSuffix: ')',
      UnsavedSuffix: '.',
      SyncedPrefix: 'Last synced: ',
      SyncedReady: 'Cloud sync ready.',
    }),
    Messages: Object.freeze({
      InvalidHealthPollIntervalMs: 'healthPollIntervalMs must be a positive safe integer.',
    }),
  });

  static #Phase = Object.freeze({
    Directing: 'directing',
    DirectorDone: 'director_done',
    Narrating: 'narrating',
    Replying: 'replying',
    Bookkeeping: 'bookkeeping',
  });

  static #PhaseLabel = Object.freeze({
    Directing: 'Directing...',
    DirectorDone: 'Scene planned...',
    Narrating: 'Narrating...',
    Replying: 'Replying...',
    Bookkeeping: 'Finishing memory update...',
  });

  static #SseEvent = Object.freeze({
    Phase: 'phase',
    BeatDelta: 'beat_delta',
    BeatReset: 'beat_reset',
    Committed: 'committed',
    Findings: 'findings',
    MemoryUpdated: 'memory_updated',
    Warning: 'warning',
    Done: 'done',
  });

  static #AbortErrorName = 'AbortError';
  static #BrainTabId = 'brain';
  static #GlossaryTabId = 'glossary';
  static #EncountersTabId = 'encounters';
  static #SceneTabId = 'scene';
  static #CampaignType = Object.freeze({
    Solo: 'solo',
    Ensemble: 'ensemble',
  });
  static #BrainPageSize = 25;
  static #BrainRequestLimit = 50;
  static #BrainRefreshEvents = Object.freeze(['character_done', 'done']);
  static #BrainCount = Object.freeze({ Pending: 'pending', NeedsReview: 'needsReview', Step: 1 });
  static #GlossaryPageSize = 25;
  static #GlossaryFetchLimit = 50;
  static #EncountersPageSize = 25;
  static #NpcPresence = Object.freeze({
    Active: 'active',
    Remote: 'remote',
    Departed: 'departed',
  });
  static #TurnMode = Object.freeze({ Normal: 'normal', Encounter: 'encounter' });
  static #SpeakerType = Object.freeze({
    Narrator: 'narrator',
    Player: 'player',
    NarratorLabel: 'Narrator',
  });
  static #Suggestion = Object.freeze({
    NarratorLabel: '@: Narrator',
    NarratorPrefix: '@: ',
    NarratorFolded: 'narrator',
    AtPrefix: '@',
    ColonSpace: ': ',
  });
  static #TurnPhaseBanner = Object.freeze({
    Starting: 'Starting...',
    Regenerating: 'Regenerating...',
  });
  static #TurnAlert = Object.freeze({
    WarningLevel: 'warning',
    InfoLevel: 'info',
    ErrorLevel: 'error',
    DefaultWarning: 'Warning',
    ReplySuffix: ' is replying...',
    StageOpen: '[',
    StageClose: '] ',
    TurnStopped: 'Turn stopped. No changes were committed.',
    TurnPostCommitStopped: 'Post-turn checks stopped (turn was already committed).',
    BeatStopped: 'Reply regeneration stopped. No changes were committed.',
    BeatPostCommitStopped: 'Post-turn checks stopped (reply was already committed).',
  });
  static #ApprovalNotice = Object.freeze({
    BannerSelector: '#approval-banner',
    TextSelector: '#approval-banner-text',
    ReviewSelector: '#approval-banner-review',
    BrainTabSelector: '#drawer-subtab-brain',
    SingularText: 'Brain: 1 entry waits for your approval',
    SingularCount: 1,
    PluralPrefix: 'Brain: ',
    PluralSuffix: ' entries wait for your approval',
    ShownClass: 'alert-banner is-warning approval-banner',
    HiddenClass: 'alert-banner is-warning approval-banner is-hidden',
  });
  static #BannerLevel = Object.freeze({ Warning: 'warning', Danger: 'danger' });
  static #DismissAllFindings = Object.freeze({
    Title: 'Dismiss all open findings?',
    ConfirmLabel: 'Dismiss All',
    BusyLabel: 'Dismissing...',
    SingularCount: 1,
    SingularWord: 'finding',
    PluralWord: 'findings',
    MessagePrefix: 'Dismiss all ',
    MessageMiddle: ' open Pedant ',
    MessageSuffix: ' for this campaign? Dismissed findings are removed from the open list.',
  });
  static #ResetWorldDefault = Object.freeze({
    Title: 'Reset to default?',
    MessagePrefix: 'Replace the Content of "',
    MessageSuffix: '" with the world default line? Unsaved changes in this form are discarded.',
    ConfirmLabel: 'Reset',
    BusyLabel: 'Resetting...',
  });
  static #ResetCampaign = Object.freeze({
    Title: 'Reset campaign?',
    MessagePrefix: 'Remove every turn after turn one of "',
    MessageSuffix: '" and everything play produced? This cannot be undone.',
    ConfirmLabel: 'Reset',
    BusyLabel: 'Resetting...',
    DonePrefix: 'Reset done: ',
    DoneSuffix: ' turns removed.',
    RelationshipsPrefix: ' Relationships the brain rewrote, not changed back: ',
    ListSeparator: ', ',
    SentenceEnd: '.',
  });
  static #FixedByHandNotice = Object.freeze({
    SingularText: '1 finding marked fixed by hand.',
    PluralSuffix: ' findings marked fixed by hand.',
  });
  static #EmptyText = '';
  static #Zero = 0;
  static #One = 1;
  static #Two = 2;
  static #DeleteTurnModal = Object.freeze({
    StandaloneTitle: 'Delete last encounter turn?',
    StandaloneMessage: 'Remove the most recent encounter reply, and restore the scene state before that turn?',
    StandaloneContinueTitle: 'Delete last continuation turn?',
    StandaloneContinueMessage: 'Remove the most recent continuation reply, and restore the scene state before that turn?',
    FlashbackExitTitle: 'Delete flashback summary?',
    FlashbackExitMessage: 'Delete this flashback summary and return to the active flashback?',
    FlashbackExitConfirmLabel: 'Delete Summary',
    PairTitle: 'Delete last turn pair?',
    PairMessage: 'Remove the most recent user message and reply, and restore the scene state before that turn?',
    ConfirmLabel: 'Delete Turn',
    BusyLabel: 'Deleting...',
  });
  static #CampaignPinning = Object.freeze({
    StorageKey: 'worlds_active_campaign_id_v1',
    QueryParam: 'campaign',
    QueryPrefix: '?',
    ListLimit: 25,
  });
  static #ValueType = Object.freeze({
    String: 'string',
    Function: 'function',
    Number: 'number',
    Object: 'object',
  });
  static #Sidebar = Object.freeze({
    DesktopMinWidth: 960,
    StorageKey: 'worlds.sidebarCollapsed',
    CollapsedClass: 'is-sidebar-collapsed',
    GridSelector: '.workspace-grid',
    DrawerSelector: '#inspector-drawer',
    ResizeEvent: 'resize',
    TrueValue: 'true',
    FalseValue: 'false',
    AriaExpanded: 'aria-expanded',
  });
  static #Presence = Object.freeze({
    Present: 'present',
    Remote: 'remote',
    Absent: 'absent',
  });
  static #Appearance = Object.freeze({
    ToggleSelector: '#theme-toggle-btn',
    ClickEvent: 'click',
    AriaPressedAttr: 'aria-pressed',
    TrueValue: 'true',
    FalseValue: 'false',
    LightLabel: 'Light',
    DarkLabel: 'Dark',
    SwitchToLightTitle: 'Switch to Warm Paper light theme',
    SwitchToDarkTitle: 'Switch to Warm Ink dark theme',
  });
  static #SpendBanner = Object.freeze({
    KeySeparator: '|',
    Prefix: 'Daily UTC spend (',
    Middle: ') reached your warning threshold ($',
    Suffix: ').',
  });
  static #FindingJump = Object.freeze({
    MaxLoadPages: 5,
    PageLimit: 50,
    Zero: 0,
    One: 1,
    InfoLevel: 'info',
    DangerLevel: 'danger',
    EarlierNoticePrefix: 'Turn #',
    EarlierNoticeSuffix: ' is further back — click Load earlier in chat.',
    MissingTurnNotice: 'Source turn is not in the loaded chat history.',
  });
  static #Identity = Object.freeze({
    BadgeSelector: '#campaign-icon-badge',
  });
  static #WorkspaceView = Object.freeze({
    Play: 'play',
    Builder: 'builder',
    Library: 'library',
    CampaignEditor: 'campaign_editor',
    CharacterEditor: 'character_editor',
    BuilderTitle: 'Campaign Builder — Worlds',
    LibraryTitle: 'Library — Worlds',
    EditCampaignTitleSuffix: ' — Edit Campaign — Worlds',
    EditCampaignFallbackTitle: 'Edit Campaign — Worlds',
    EditCharacterTitleSuffix: ' — Character — Worlds',
    NewCharacterTitle: 'New Character — Worlds',
    BuilderViewSelector: '#builder-view',
    LibraryButtonSelector: '#library-view-btn',
    LibraryViewSelector: '#library-view',
    CampaignEditorViewSelector: '#campaign-editor-view',
    CharacterEditorViewSelector: '#character-editor-view',
    HiddenClass: 'is-hidden',
    LibraryBtnInactiveClass: 'btn btn-secondary btn-compact',
    LibraryBtnActiveClass: 'btn btn-primary btn-compact',
    BuilderLabel: 'Builder',
    LibraryLabel: 'Library',
    BackToPlayLabel: 'Back to Play',
    BackToBuilderLabel: 'Back to Builder',
    BackToLibraryLabel: 'Back to Library',
    AriaPressedAttr: 'aria-pressed',
    TrueValue: 'true',
    FalseValue: 'false',
    ClickEvent: 'click',
  });
  static #SettingsPatchKeys = Object.freeze({
    Models: 'models',
    Sampling: 'sampling',
    OpenRouterApiKey: 'openRouterApiKey',
  });
  static #SceneImageDeleteModal = Object.freeze({
    Title: 'Delete scene image?',
    Message: 'Delete this visual snapshot from the chat? This cannot be undone.',
    ConfirmLabel: 'Delete image',
    BusyLabel: 'Deleting...',
  });
  static #WorldStateConfirm = Object.freeze({
    DeleteItemTitle: 'Delete item?',
    DeleteItemMessagePrefix: 'Permanently delete [',
    DeleteItemMessageMid: '] "',
    DeleteItemMessageSuffix: '" from campaign items?',
    DeleteItemConfirm: 'Delete Item',
    DeleteRelTitle: 'Delete standing relationship?',
    DeleteRelMessagePrefix: 'Permanently delete [',
    DeleteRelMessageMid: '] ',
    DeleteRelArrow: ' -> ',
    DeleteRelMessageSuffix: '?',
    DeleteRelConfirm: 'Delete Relationship',
    DeleteFacetTitle: 'Delete relationship facet?',
    DeleteFacetMessagePrefix: 'Permanently delete [',
    DeleteFacetMessageMid: '] "',
    DeleteFacetMessageSuffix: '"?',
    DeleteFacetConfirm: 'Delete Facet',
    DeleteMilestoneTitle: 'Delete relationship milestone?',
    DeleteMilestoneMessagePrefix: 'Permanently delete [',
    DeleteMilestoneMessageMid: '] "',
    DeleteMilestoneMessageSuffix: '"?',
    DeleteMilestoneConfirm: 'Delete Milestone',
    DeletePactTitle: 'Delete pact?',
    DeletePactMessagePrefix: 'Permanently delete [',
    DeletePactMessageMid: '] ',
    DeletePactArrow: ' <-> ',
    DeletePactMessageSuffix: '?',
    DeletePactConfirm: 'Delete Pact',
    BusyDeleting: 'Deleting...',
    NoCampaignError: 'No active campaign selected.',
  });
  static #ChatScrollBottomSelector = '#chat-scroll-bottom-btn';
  static #Reminder = Object.freeze({
    PanelSelector: '#story-reminder-panel',
    SelectionBarSelector: '#chat-selection-bar',
    ModalBackdropSelector: '.modal-backdrop',
    MobileMediaQuery: '(max-width: 639px)',
  });
  static #MobileMenu = Object.freeze({
    TopBarSelector: '#top-bar',
    MenuButtonSelector: '#top-bar-menu-btn',
    BackButtonSelector: '#top-bar-back-btn',
    OpenClass: 'is-mobile-menu-open',
    SecondaryViewClass: 'is-secondary-view',
    BackBtnVisibleClass: 'btn btn-primary btn-compact top-bar-back-btn',
    BackBtnHiddenClass: 'btn btn-primary btn-compact top-bar-back-btn is-hidden',
    AriaExpandedAttr: 'aria-expanded',
    TrueValue: 'true',
    FalseValue: 'false',
    ClickEvent: 'click',
    KeydownEvent: 'keydown',
    EscapeKey: 'Escape',
    MobileBreakpointPx: 640,
  });

  #api;
  #rootElement;
  #documentRef;
  #windowRef;
  #storage = null;
  #appearancePrefs;
  #iconStyle = CampaignIcon.DefaultStyle;
  #lastDocumentTitle = null;
  #lastCampaignIconKey = null;

  #topBar;
  #topBarMenuBtn;
  #topBarBackBtn;
  #modalRoot;
  #campaignIconBadge;
  #campaignSelect;
  #loadMoreCampaignsBtn;
  #campaignBuilderBtn;
  #libraryViewBtn;
  #editCampaignBtn;
  #themeToggleBtn;
  #spendBadge;
  #syncBadge;
  #syncSaveBtn;
  #inspectorToggleBtn;
  #workspaceGrid;
  #builderViewContainer;
  #libraryViewContainer;
  #campaignEditorViewContainer;
  #characterEditorViewContainer;
  #drawerElement;
  #findingsBadge;
  #spendWarningBanner;
  #globalStatusBanner;
  #approvalBanner;
  #approvalBannerText;
  #approvalBannerReviewBtn;

  #chatView;
  #sceneRibbon;
  #composerBar;
  #storyReminderPanel = null;
  #inspectorDrawer;
  #builderView = null;
  #libraryView = null;
  #campaignEditorView = null;
  #characterEditorView = null;
  #characterModal;
  #avatarEditorModal;
  #sceneImageModal;
  #confirmModal;
  #activeWorkspaceView = WorldsApp.#WorkspaceView.Play;
  #characterEditorReturnView = WorldsApp.#WorkspaceView.Play;
  #workspaceSwitchInFlight = false;

  #health = null;
  #settings = null;
  #modelCatalog = null;
  #modelCatalogLoading = false;
  #modelCatalogError = '';
  #modelLoadSeq = 0;
  #settingsRequestSeq = WorldsApp.#Zero;
  #modelAbortController = null;
  #campaigns = [];
  #campaignsTotal = 0;
  #campaignsNextCursor = null;
  #loadingMoreCampaigns = false;
  #activeCampaignId = null;

  #activeCharacters = [];
  #activeEncounterNpcs = [];
  #activeHooks = [];
  #allCampaignGlossary = [];
  #allGlossaryLoadedCampaignId = null;
  #allGlossaryLoadSeq = 0;
  #castIncludeArchived = false;
  #castQuery = '';
  #castRequestSeq = 0;
  #castAbortController = null;
  #campaignLoadSeq = 0;
  #memorySection = 'subjects';
  #memoryQuery = '';
  #openFindingsTotal = 0;

  #activeTurnController = null;
  #endingFlashbackCampaignId = null;
  #syncSaving = false;
  #healthPollIntervalMs;
  #healthPollTimer = null;
  #healthRefreshing = false;
  #visibilityListener = null;
  #lastSyncBannerKey = null;
  #dismissedSpendBannerKey = null;
  #successAutoDismissMs;
  #globalBannerAutoDismissCancel = null;
  #destroyed = false;
  #brainRounds = new Map();
  #brainListSeq = 0;
  #brainStatus = null;
  #brainRefreshDebounceMs;
  #brainRefreshTimer = null;
  #bookkeepingPollIntervalMs;
  #bookkeepingPollTimer = null;
  #bookkeepingPollToken = 0;
  #glossaryLoadSeq = 0;
  #hooksLoadSeq = 0;
  #encountersLoadSeq = 0;
  #itemsRequestSeq = 0;
  #relationshipsRequestSeq = 0;
  #characterPopupRequestSeq = 0;
  #sidebarCollapsed = false;
  #resizeListener = null;
  #mobileMenuOpen = false;
  #mobileMenuKeydownListener = null;
  #reminderKeydownListener = null;

  /**
   * @param {{api: WorldsApi, rootElement: HTMLElement, documentRef?: Document | null, windowRef?: Window | object | null, brainRefreshDebounceMs?: number, bookkeepingPollIntervalMs?: number, healthPollIntervalMs?: number, successAutoDismissMs?: number}} [options]
   * @throws {TypeError | RangeError}
   */
  constructor(options = {}) {
    if (options === null || typeof options !== 'object' || Array.isArray(options)) {
      throw new TypeError('WorldsApp options must be a plain object.');
    }
    const {
      api,
      rootElement,
      documentRef = null,
      windowRef = null,
      brainRefreshDebounceMs = WorldsApp.BrainRefreshDebounceMs,
      bookkeepingPollIntervalMs = WorldsApp.BookkeepingPollIntervalMs,
      healthPollIntervalMs = WorldsApp.SyncUi.HealthPollIntervalMs,
      successAutoDismissMs = AlertBanner.DefaultSuccessAutoDismissMs,
    } = options;
    if (api === null || typeof api !== 'object') {
      throw new TypeError('WorldsApi instance is required.');
    }
    if (rootElement === null || typeof rootElement !== 'object') {
      throw new TypeError('rootElement is required.');
    }
    if (!Number.isSafeInteger(healthPollIntervalMs) || healthPollIntervalMs <= WorldsApp.#Zero) {
      throw new RangeError(WorldsApp.SyncUi.Messages.InvalidHealthPollIntervalMs);
    }

    this.#api = api;
    this.#brainRefreshDebounceMs = brainRefreshDebounceMs;
    this.#bookkeepingPollIntervalMs = bookkeepingPollIntervalMs;
    this.#healthPollIntervalMs = healthPollIntervalMs;
    this.#successAutoDismissMs = successAutoDismissMs;
    this.#rootElement = rootElement;
    this.#documentRef = documentRef ?? (typeof document !== 'undefined' ? document : null);
    this.#windowRef = windowRef ?? (typeof window !== 'undefined' ? window : null);

    try {
      this.#storage = this.#windowRef?.localStorage ?? null;
    } catch {
      this.#storage = null;
    }
    this.#appearancePrefs = AppearancePrefs.load(this.#storage);
    AppearancePrefs.applyToDocument(this.#documentRef, this.#appearancePrefs);

    this.#topBar = this.#rootElement.querySelector(WorldsApp.#MobileMenu.TopBarSelector);
    this.#topBarMenuBtn = this.#rootElement.querySelector(WorldsApp.#MobileMenu.MenuButtonSelector);
    this.#topBarBackBtn = this.#rootElement.querySelector(WorldsApp.#MobileMenu.BackButtonSelector);
    this.#campaignIconBadge = this.#rootElement.querySelector(WorldsApp.#Identity.BadgeSelector);
    this.#campaignSelect = this.#rootElement.querySelector('#campaign-select');
    this.#loadMoreCampaignsBtn = this.#rootElement.querySelector('#load-more-campaigns-btn');
    this.#campaignBuilderBtn = this.#rootElement.querySelector('#campaign-builder-btn');
    this.#libraryViewBtn = this.#rootElement.querySelector(WorldsApp.#WorkspaceView.LibraryButtonSelector);
    this.#editCampaignBtn = this.#rootElement.querySelector('#edit-campaign-btn');
    this.#themeToggleBtn = this.#rootElement.querySelector(WorldsApp.#Appearance.ToggleSelector);
    this.#spendBadge = this.#rootElement.querySelector('#spend-badge');
    this.#syncBadge = this.#rootElement.querySelector('#sync-badge');
    this.#syncSaveBtn = this.#rootElement.querySelector('#sync-save-btn');
    this.#inspectorToggleBtn = this.#rootElement.querySelector('#inspector-toggle-btn');
    this.#workspaceGrid = this.#rootElement.querySelector(WorldsApp.#Sidebar.GridSelector);
    this.#builderViewContainer = this.#rootElement.querySelector(WorldsApp.#WorkspaceView.BuilderViewSelector);
    this.#libraryViewContainer = this.#rootElement.querySelector(WorldsApp.#WorkspaceView.LibraryViewSelector);
    this.#campaignEditorViewContainer = this.#rootElement.querySelector(
      WorldsApp.#WorkspaceView.CampaignEditorViewSelector,
    );
    this.#campaignEditorViewContainer?.classList.add(WorldsApp.#WorkspaceView.HiddenClass);
    this.#characterEditorViewContainer = this.#rootElement.querySelector(
      WorldsApp.#WorkspaceView.CharacterEditorViewSelector,
    );
    this.#characterEditorViewContainer?.classList.add(WorldsApp.#WorkspaceView.HiddenClass);
    this.#drawerElement = this.#rootElement.querySelector(WorldsApp.#Sidebar.DrawerSelector);
    this.#findingsBadge = this.#rootElement.querySelector('#findings-badge');
    this.#spendWarningBanner = this.#rootElement.querySelector('#spend-warning-banner');
    this.#globalStatusBanner = this.#rootElement.querySelector('#global-status-banner');
    this.#approvalBanner = this.#rootElement.querySelector(WorldsApp.#ApprovalNotice.BannerSelector);
    this.#approvalBannerText = this.#rootElement.querySelector(WorldsApp.#ApprovalNotice.TextSelector);
    this.#approvalBannerReviewBtn = this.#rootElement.querySelector(WorldsApp.#ApprovalNotice.ReviewSelector);
    this.#syncDocumentIdentity(null);

    const sceneRibbonContainer = this.#rootElement.querySelector('#scene-ribbon');
    const chatContainer = this.#rootElement.querySelector('#chat-view');
    const chatSelectionBar = this.#rootElement.querySelector(WorldsApp.#Reminder.SelectionBarSelector);
    const chatScrollBottomBtn = this.#rootElement.querySelector(WorldsApp.#ChatScrollBottomSelector);
    const composerContainer = this.#rootElement.querySelector('#composer-bar');
    const reminderPanelContainer = this.#rootElement.querySelector(WorldsApp.#Reminder.PanelSelector);
    const drawerElement = this.#rootElement.querySelector('#inspector-drawer');
    const backdropElement = this.#rootElement.querySelector('#drawer-backdrop');
    const modalRoot = this.#rootElement.querySelector('#modal-root');
    this.#modalRoot = modalRoot;

    /**
     * @param {string} characterId
     * @param {string | null} updatedAt
     * @returns {string}
     */
    const avatarUrlBuilder = (characterId, updatedAt) => {
      if (this.#activeCampaignId === null || typeof characterId !== WorldsApp.#ValueType.String) {
        return WorldsApp.#EmptyText;
      }
      return this.#api.characterAvatarUrl(this.#activeCampaignId, characterId, updatedAt);
    };

    /**
     * @param {string} imageId
     * @param {string | null} [updatedAt]
     * @returns {string}
     */
    const sceneImageUrlBuilder = (imageId, updatedAt = null) => {
      if (this.#activeCampaignId === null) {
        return WorldsApp.#EmptyText;
      }
      return this.#api.sceneImageFileUrl(this.#activeCampaignId, imageId, updatedAt);
    };

    try {
      this.#sidebarCollapsed = this.#windowRef?.localStorage?.getItem(WorldsApp.#Sidebar.StorageKey) === WorldsApp.#Sidebar.TrueValue;
    } catch {}

    this.#sceneRibbon = sceneRibbonContainer !== null
      ? new SceneRibbon({
          container: sceneRibbonContainer,
          documentRef: this.#documentRef,
          avatarUrlBuilder,
          onShowScene: (triggerElement = null) => {
            this.#openSceneImageModal({ triggerElement });
          },
          onEditScene: () => {
            this.#ensureInspectorVisible();
            this.#inspectorDrawer.openSceneEditor();
          },
          onEndFlashback: async () => {
            const campaignId = this.#activeCampaignId;
            if (
              campaignId === null ||
              this.#endingFlashbackCampaignId === campaignId ||
              this.#activeTurnController !== null
            ) {
              return;
            }
            this.#endingFlashbackCampaignId = campaignId;
            this.#renderSceneRibbon();
            try {
              const result = await this.#api.endFlashback(campaignId);
              if (this.#activeCampaignId !== campaignId) {
                return;
              }
              if (result?.campaign) {
                this.#applyUpdatedCampaign(result.campaign);
              }
              if (Array.isArray(result?.encounterNpcs)) {
                this.#activeEncounterNpcs = result.encounterNpcs;
                this.#inspectorDrawer.applyLiveEncounterNpcs(result.encounterNpcs);
              }
              if (result?.exitTurn !== null && result?.exitTurn !== undefined) {
                this.#chatView.commitStream({
                  userTurn: null,
                  assistantTurn: result.exitTurn,
                });
              }
              try {
                const refreshTasks = [
                  this.#refreshCast({ includeArchived: this.#castIncludeArchived }),
                  this.#loadEncounterNpcs(campaignId),
                  this.#refreshHealth(),
                ];
                if (!this.#isSoloCampaign()) {
                  refreshTasks.push(
                    this.#refreshMemory(campaignId),
                    this.#refreshItems(campaignId),
                    this.#refreshRelationships(campaignId),
                    this.#refreshRulings(campaignId),
                    this.#refreshFindings(campaignId),
                  );
                }
                await Promise.all(refreshTasks);
                if (!this.#isSoloCampaign()) {
                  this.#requestBrainRefresh(campaignId);
                }
              } catch (refreshError) {
                if (this.#activeCampaignId === campaignId) {
                  this.#setGlobalBanner(ErrorText.of(refreshError), WorldsApp.#BannerLevel.Warning);
                }
              }
            } catch (endError) {
              if (this.#activeCampaignId === campaignId) {
                this.#composerBar.setAlert(ErrorText.of(endError));
              }
            } finally {
              if (this.#endingFlashbackCampaignId === campaignId) {
                this.#endingFlashbackCampaignId = null;
              }
              this.#renderSceneRibbon();
              this.#syncComposerSuggestions();
            }
          },
          onOpenCharacterSheet: (characterId, triggerElement = null) => {
            void this.#openCharacterPopup(characterId, triggerElement);
          },
          onOpenWalkOns: () => {
            this.#ensureInspectorVisible();
            this.#inspectorDrawer.setTab(WorldsApp.#EncountersTabId);
          },
          onMobileExpandedChange: (expanded) => {
            if (expanded) {
              this.#setMobileMenuOpen(false);
              this.#composerBar.setMobileToolsOpen(false);
            }
            this.#chatView.syncScrollIndicator();
          },
        })
      : null;

    this.#confirmModal = new ConfirmModal({
      modalRoot,
      documentRef: this.#documentRef,
    });

    this.#avatarEditorModal = new AvatarEditorModal({
      modalRoot,
      documentRef: this.#documentRef,
      windowRef: this.#windowRef,
      avatarUrlBuilder,
      successAutoDismissMs: this.#successAutoDismissMs,
      onSaveAvatar: async (campaignId, characterId, payload) => {
        const result = await this.#api.saveCharacterAvatar(campaignId, characterId, payload);
        const updatedCharacter = result?.character ?? result;
        if (
          this.#activeCampaignId === campaignId &&
          updatedCharacter !== null &&
          typeof updatedCharacter === WorldsApp.#ValueType.Object
        ) {
          this.#applyUpdatedCharacter(updatedCharacter);
        }
        return updatedCharacter;
      },
      onDeleteAvatar: async (campaignId, characterId) => {
        const result = await this.#api.deleteCharacterAvatar(campaignId, characterId);
        const updatedCharacter = result?.character ?? result;
        if (
          this.#activeCampaignId === campaignId &&
          updatedCharacter !== null &&
          typeof updatedCharacter === WorldsApp.#ValueType.Object
        ) {
          this.#applyUpdatedCharacter(updatedCharacter);
        }
        return updatedCharacter;
      },
      onGenerateAvatar: (campaignId, characterId, payload, { signal } = {}) => {
        return this.#api.generateCharacterAvatar(campaignId, characterId, payload, { signal });
      },
      onSaveDefaultImageModel: async (avatarImageModel) => {
        this.#settingsRequestSeq += WorldsApp.#One;
        const updatedSettings = await this.#api.updateSettings({ avatarImageModel });
        this.#settings = updatedSettings;
        this.#inspectorDrawer.setSettings(updatedSettings);
        this.#avatarEditorModal.setSettings(updatedSettings);
        this.#sceneImageModal.setSettings(updatedSettings);
        this.#renderTopBar();
      },
      onRefreshModels: () => this.#loadModels(true),
      onRequestConfirm: (confirmOptions) => {
        this.#confirmModal.open(confirmOptions);
      },
      isConfirmOpen: () => this.#confirmModal.isOpen(),
    });

    this.#sceneImageModal = new SceneImageModal({
      modalRoot,
      documentRef: this.#documentRef,
      windowRef: this.#windowRef,
      api: this.#api,
      successAutoDismissMs: this.#successAutoDismissMs,
      onSaved: (sceneImage) => {
        if (this.#activeCampaignId === sceneImage.campaignId) {
          this.#chatView.appendSceneImage(sceneImage);
        }
      },
      onReplaced: (sceneImage) => {
        if (this.#activeCampaignId === sceneImage.campaignId) {
          this.#chatView.updateSceneImage(sceneImage);
          this.#chatView.focusSceneImageAction(sceneImage.id);
        }
      },
      onSaveDefaultSceneImageModel: async (sceneImageModel) => {
        this.#settingsRequestSeq += WorldsApp.#One;
        const updatedSettings = await this.#api.updateSettings({ sceneImageModel });
        this.#settings = updatedSettings;
        this.#inspectorDrawer.setSettings(updatedSettings);
        this.#avatarEditorModal.setSettings(updatedSettings);
        this.#sceneImageModal.setSettings(updatedSettings);
        this.#renderTopBar();
      },
      onSaveCampaignVisualStyle: async (campaignId, visualStyle) => {
        const updated = await this.#api.updateCampaign(campaignId, { visualStyle });
        this.#applyUpdatedCampaign(updated);
        return updated;
      },
      onRefreshModels: () => this.#loadModels(true),
    });

    this.#libraryView = this.#libraryViewContainer !== null
      ? new LibraryView({
          container: this.#libraryViewContainer,
          documentRef: this.#documentRef,
          api: this.#api,
          confirmModal: this.#confirmModal,
          onOpenCharacterEditor: ({ template = null, defaultRole = LibraryView.Settings.RoleCast } = {}) => {
            if (this.#characterEditorView === null) {
              return;
            }
            this.#characterEditorReturnView = WorldsApp.#WorkspaceView.Library;
            this.#enterWorkspaceView(WorldsApp.#WorkspaceView.CharacterEditor, {
              sourceMode: CharacterEditorView.Mode.Library,
              template,
              defaultRole,
            });
          },
          successAutoDismissMs: this.#successAutoDismissMs,
        })
      : null;

    this.#builderView = this.#builderViewContainer !== null
      ? new BuilderView({
          container: this.#builderViewContainer,
          documentRef: this.#documentRef,
          windowRef: this.#windowRef,
          api: this.#api,
          confirmModal: this.#confirmModal,
          getCatalog: () => this.#modelCatalog,
          getSettings: () => this.#settings,
          successAutoDismissMs: this.#successAutoDismissMs,
          onEditCharacter: (editorPayload) => {
            if (this.#characterEditorView === null) {
              return;
            }
            this.#characterEditorReturnView = WorldsApp.#WorkspaceView.Builder;
            this.#enterWorkspaceView(WorldsApp.#WorkspaceView.CharacterEditor, {
              sourceMode: CharacterEditorView.Mode.Builder,
              ...editorPayload,
            });
          },
          onCampaignCreated: async (created) => {
            const campaignsPage = await this.#api.listCampaigns({ limit: WorldsApp.#CampaignPinning.ListLimit });
            const fetchedItems = Array.isArray(campaignsPage.items) ? campaignsPage.items : [];
            const hasCreated = fetchedItems.some((entry) => entry.id === created.campaign.id);
            this.#campaigns = hasCreated ? fetchedItems : [created.campaign, ...fetchedItems];
            this.#campaignsTotal = Number.isInteger(campaignsPage.total) ? campaignsPage.total : this.#campaigns.length;
            this.#campaignsNextCursor = campaignsPage.nextCursor ?? null;
            await this.selectCampaign(created.campaign.id);
            const notices = [
              ...(Array.isArray(created.warnings) ? created.warnings : []),
              WorldDefaultChoices.skippedNotice(created.skippedWorldDefaultHeadings),
            ].filter((notice) => notice !== WorldDefaultChoices.Settings.NoNotice);
            if (notices.length > WorldsApp.#Zero) {
              this.#setGlobalBanner(
                notices.join(WorldsApp.#Suggestion.ColonSpace),
                WorldsApp.#BannerLevel.Warning,
              );
            }
            await this.#setWorkspaceView(WorldsApp.#WorkspaceView.Play);
          },
          onBackToPlay: () => {
            void this.#setWorkspaceView(WorldsApp.#WorkspaceView.Play);
          },
        })
      : null;

    this.#campaignEditorView = this.#campaignEditorViewContainer !== null
      ? new CampaignEditorView({
          container: this.#campaignEditorViewContainer,
          documentRef: this.#documentRef,
          onCancel: () => {
            void this.#setWorkspaceView(WorldsApp.#WorkspaceView.Play);
          },
          loadHooks: async (campaignId) => {
            const result = await this.#api.listHooks(campaignId);
            const items = Array.isArray(result?.items) ? result.items : [];
            if (this.#activeCampaignId === campaignId) {
              this.#activeHooks = items;
              this.#inspectorDrawer.applyLiveHooks(items);
            }
            return items;
          },
          onCreateHook: async (campaignId, payload) => {
            const created = await this.#api.createHook(campaignId, payload);
            await this.#syncCreatedHook(campaignId, created);
            return created;
          },
          onUpdateHook: async (campaignId, hookId, patch) => {
            const updated = await this.#api.updateHook(campaignId, hookId, patch);
            await this.#syncUpdatedHook(campaignId, updated);
            return updated;
          },
          onDeleteHook: async (campaignId, hookId) => {
            await this.#api.deleteHook(campaignId, hookId);
            this.#syncDeletedHook(campaignId, hookId);
          },
          /**
           * @param {string} campaignId
           * @param {{worldDefault?: string, worldDefaultExplicit?: boolean}} [copyOptions]
           * @returns {Promise<{copied: number, updated?: number, skippedWorldDefaultHeadings: string[], poolsCopied?: number, campaign?: object}>}
           * @throws {Error}
           */
          onCopyWorldDefaults: async (campaignId, copyOptions = {}) => {
            const normalizedOptions = {};
            if (copyOptions.worldDefault !== undefined) {
              normalizedOptions.worldDefault = copyOptions.worldDefault;
            }
            if (copyOptions.worldDefaultExplicit !== undefined) {
              normalizedOptions.worldDefaultExplicit = copyOptions.worldDefaultExplicit;
            }
            const result = await this.#api.copyWorldDefaults(campaignId, normalizedOptions);
            if (result && result.campaign) {
              this.#applyUpdatedCampaign(result.campaign);
            }
            await this.#refreshAfterGlossaryChange(campaignId);
            return result;
          },
          onRequestConfirm: (confirmOptions) => {
            this.#confirmModal.open(confirmOptions);
          },
          isConfirmOpen: () => this.#confirmModal.isOpen(),
          onSave: async (payload, existingCampaign) => {
            const updated = await this.#api.updateCampaign(existingCampaign.id, payload);
            this.#requestBrainRefresh(existingCampaign.id);
            this.#applyUpdatedCampaign(updated, { forceSettingsHydrate: true });
            this.#campaignEditorView?.close();
            if (this.#activeWorkspaceView === WorldsApp.#WorkspaceView.CampaignEditor) {
              this.#enterWorkspaceView(WorldsApp.#WorkspaceView.Play);
            }
            if (
              (payload.worldDefault !== undefined && payload.worldDefault !== null) ||
              payload.worldDefaultExplicit !== undefined
            ) {
              void this.#refreshAfterGlossaryChange(existingCampaign.id).catch((refreshError) => {
                this.#setGlobalBanner(ErrorText.of(refreshError), WorldsApp.#BannerLevel.Danger);
              });
            }
          },
          /**
           * @param {{id: string, title: string}} targetCampaign
           * @returns {void}
           * @throws {TypeError}
           */
          onRequestReset: (targetCampaign) => {
            const copy = WorldsApp.#ResetCampaign;
            this.#confirmModal.open({
              title: copy.Title,
              message: `${copy.MessagePrefix}${targetCampaign.title}${copy.MessageSuffix}`,
              confirmLabel: copy.ConfirmLabel,
              busyLabel: copy.BusyLabel,
              /**
               * @returns {Promise<void>}
               * @throws {Error}
               */
              onConfirm: async () => {
                const result = await this.#api.resetCampaign(targetCampaign.id);
                this.#storyReminderPanel?.clearCampaign(targetCampaign.id);
                const doneText = `${copy.DonePrefix}${result.removedTurnCount}${copy.DoneSuffix}`;
                const names = result.rewrittenRelationshipCharacters;
                this.#setGlobalBanner(
                  names.length > WorldsApp.#Zero
                    ? `${doneText}${copy.RelationshipsPrefix}${names.join(copy.ListSeparator)}${copy.SentenceEnd}`
                    : doneText,
                );
                this.#inspectorDrawer.setCampaign(null);
                this.#campaignEditorView?.close();
                if (this.#activeWorkspaceView === WorldsApp.#WorkspaceView.CampaignEditor) {
                  this.#enterWorkspaceView(WorldsApp.#WorkspaceView.Play);
                }
                void this.#api.listCampaigns({ limit: WorldsApp.#CampaignPinning.ListLimit })
                  .then(async (campaignsPage) => {
                    const readById = new Map(campaignsPage.items.map((entry) => [entry.id, entry]));
                    this.#campaigns = this.#campaigns.map((entry) => readById.get(entry.id) ?? entry);
                    await this.selectCampaign(targetCampaign.id);
                    this.#requestBrainRefresh(targetCampaign.id);
                  })
                  .catch((listError) => {
                    this.#setGlobalBanner(ErrorText.of(listError), WorldsApp.#BannerLevel.Danger);
                  });
              },
            });
          },
          onRequestDelete: (targetCampaign) => {
            this.#confirmModal.open({
              title: 'Delete campaign?',
              message: `Permanently delete "${targetCampaign.title}" and all its turns, cast, and memory?`,
              confirmLabel: 'Delete Campaign',
              busyLabel: 'Deleting...',
              onConfirm: async () => {
                await this.#api.deleteCampaign(targetCampaign.id);
                this.#storyReminderPanel?.clearCampaign(targetCampaign.id);
                this.#campaigns = this.#campaigns.filter((entry) => entry.id !== targetCampaign.id);
                this.#campaignsTotal = Math.max(0, this.#campaignsTotal - 1);
                if (this.#activeCampaignId === targetCampaign.id) {
                  const nextCampaign = this.#campaigns[0] ?? null;
                  if (nextCampaign !== null) {
                    await this.selectCampaign(nextCampaign.id);
                  } else {
                    this.#cancelCampaignLoads();
                    this.#activeCampaignId = null;
                    this.#writePinnedCampaignId(null);
                    this.#openFindingsTotal = 0;
                    this.#activeCharacters = [];
                    this.#activeEncounterNpcs = [];
                    this.#activeHooks = [];
                    this.#inspectorDrawer.setSceneCast([]);
                    this.#chatView.setCampaignActive(false);
                    this.#composerBar.setCampaignActive(false);
                    this.#composerBar.clearPreview();
                    this.#composerBar.clearPlayerSuggestions();
                    this.#composerBar.clearEventSuggestion();
                    this.#composerBar.resetContinueOptions();
                    this.#syncComposerSuggestions();
                    this.#storyReminderPanel?.setCampaign(null);
                    this.#inspectorDrawer.setCampaign(null);
                    this.#renderTopBar();
                  }
                } else {
                  this.#renderTopBar();
                }
                this.#campaignEditorView?.close();
                if (this.#activeWorkspaceView === WorldsApp.#WorkspaceView.CampaignEditor) {
                  this.#enterWorkspaceView(WorldsApp.#WorkspaceView.Play);
                }
              },
            });
          },
        })
      : null;

    this.#characterEditorView = this.#characterEditorViewContainer !== null
      ? new CharacterEditorView({
          container: this.#characterEditorViewContainer,
          documentRef: this.#documentRef,
          api: this.#api,
          confirmModal: this.#confirmModal,
          avatarEditorModal: this.#avatarEditorModal,
          avatarUrlBuilder,
          getCatalog: () => this.#modelCatalog,
          getSettings: () => this.#settings,
          successAutoDismissMs: this.#successAutoDismissMs,
          onCancel: () => {
            const returnView = this.#characterEditorReturnView;
            const isResume = returnView === WorldsApp.#WorkspaceView.Builder ||
              returnView === WorldsApp.#WorkspaceView.Library;
            this.#enterWorkspaceView(returnView, isResume ? { resume: true } : {});
          },
          onSaved: async (savedEntity, meta) => {
            if (meta?.sourceMode === CharacterEditorView.Mode.Builder) {
              this.#characterEditorView?.close();
              if (this.#activeWorkspaceView === WorldsApp.#WorkspaceView.CharacterEditor) {
                this.#enterWorkspaceView(WorldsApp.#WorkspaceView.Builder, { resume: true });
              }
              this.#builderView?.applyEditedCharacter(meta.draftTarget, savedEntity);
              return;
            }
            if (meta?.sourceMode === CharacterEditorView.Mode.Library) {
              this.#syncDocumentIdentity(this.#getActiveCampaign());
              await this.#libraryView?.notifyCharacterSaved(savedEntity);
              return;
            }
            if (meta?.sourceMode !== CharacterEditorView.Mode.Play) {
              return;
            }
            const campaignId = this.#activeCampaignId;
            if (campaignId === null) {
              return;
            }
            this.#requestBrainRefresh(campaignId);
            const activeCampaign = this.#getActiveCampaign();
            if (activeCampaign !== null && savedEntity !== null && typeof savedEntity === WorldsApp.#ValueType.Object) {
              if (savedEntity.isPlayer === true) {
                this.#applyUpdatedCampaign({
                  ...activeCampaign,
                  playerCharacterId: savedEntity.id,
                });
              } else if (activeCampaign.playerCharacterId === savedEntity.id) {
                this.#applyUpdatedCampaign({
                  ...activeCampaign,
                  playerCharacterId: null,
                });
              }
            }
            const refreshTasks = [
              this.#refreshCast({ includeArchived: this.#castIncludeArchived }),
              this.#loadAllCampaignGlossary(campaignId),
            ];
            if (!this.#isSoloCampaign()) {
              refreshTasks.push(
                this.#refreshItems(campaignId),
                this.#refreshRelationships(campaignId),
              );
            }
            if (this.#inspectorDrawer.getActiveTab() === WorldsApp.#GlossaryTabId) {
              refreshTasks.push(
                this.#loadGlossary(campaignId, {
                  query: this.#inspectorDrawer.getGlossaryQuery(),
                  category: this.#inspectorDrawer.getGlossaryCategory(),
                }),
              );
            }
            await Promise.all(refreshTasks);
            if (this.#activeCampaignId !== campaignId) {
              return;
            }
            const shouldReturnToPlay = !meta.isNew && (!Array.isArray(meta.warnings) || meta.warnings.length === WorldsApp.#Zero);
            if (shouldReturnToPlay) {
              this.#characterEditorView?.close();
              if (this.#activeWorkspaceView === WorldsApp.#WorkspaceView.CharacterEditor) {
                this.#enterWorkspaceView(WorldsApp.#WorkspaceView.Play);
              }
            } else if (this.#characterEditorView?.isOpen()) {
              this.#characterEditorView.updateLiveCharacter(savedEntity, {
                castCharacters: this.#activeCharacters,
                glossaryEntries: this.#allCampaignGlossary,
              });
              this.#syncDocumentIdentity(this.#getActiveCampaign());
            }
          },
          onDuplicated: async () => {
            this.#syncDocumentIdentity(this.#getActiveCampaign());
            await this.#libraryView?.notifyCharacterDuplicated();
          },
          onDeleted: async () => {
            await this.#libraryView?.notifyCharacterDeleted();
            if (this.#activeWorkspaceView === WorldsApp.#WorkspaceView.CharacterEditor) {
              this.#enterWorkspaceView(WorldsApp.#WorkspaceView.Library, { resume: true });
            }
          },
          onAvatarChanged: (updatedEntity) => {
            const sourceMode = this.#characterEditorView?.getSourceMode();
            if (
              sourceMode === CharacterEditorView.Mode.Play &&
              updatedEntity !== null &&
              typeof updatedEntity === WorldsApp.#ValueType.Object
            ) {
              this.#applyUpdatedCharacter(updatedEntity);
            } else if (
              sourceMode === CharacterEditorView.Mode.Library &&
              updatedEntity !== null &&
              typeof updatedEntity === WorldsApp.#ValueType.Object
            ) {
              void this.#libraryView?.notifyCharacterAvatarChanged(updatedEntity);
            }
          },
          onSetPresence: async (characterId, mode) => {
            await this.#setCharacterPresence(characterId, mode);
          },
          onOpenLibrary: (libraryOptions = {}) => {
            void this.#setWorkspaceView(WorldsApp.#WorkspaceView.Library, libraryOptions);
          },
          onEntriesChanged: () => {
            this.#requestBrainRefresh(this.#activeCampaignId);
          },
        })
      : null;

    this.#characterModal = new CharacterModal({
      modalRoot,
      documentRef: this.#documentRef,
      api: this.#api,
      avatarUrlBuilder,
      onChangeAvatar: (character) => {
        const campaign = this.#getActiveCampaign();
        if (campaign === null || character === null || typeof character !== WorldsApp.#ValueType.Object) {
          return;
        }
        const preservedBookHints = character.bookHints ?? null;
        this.#characterModal.close({ restoreFocus: false });
        this.#avatarEditorModal.open({
          campaign,
          character,
          catalog: this.#modelCatalog,
          settings: this.#settings,
          triggerElement: null,
          onAfterClose: (latestCharacter) => {
            if (
              this.#activeCampaignId !== campaign.id ||
              latestCharacter === null ||
              typeof latestCharacter !== WorldsApp.#ValueType.Object
            ) {
              return;
            }
            const currentCampaign = this.#getActiveCampaign();
            if (currentCampaign === null) {
              return;
            }
            const hasLatestHints = latestCharacter.bookHints !== null &&
              typeof latestCharacter.bookHints === WorldsApp.#ValueType.Object &&
              Object.keys(latestCharacter.bookHints).length > WorldsApp.#Zero;
            const reopenedCharacter = !hasLatestHints && preservedBookHints !== null
              ? { ...latestCharacter, bookHints: preservedBookHints }
              : latestCharacter;
            this.#characterModal.open({
              character: reopenedCharacter,
              campaignId: currentCampaign.id,
              presence: this.#characterPresence(latestCharacter.id),
              showPresence: this.#showCharacterPresence(currentCampaign, latestCharacter),
              triggerElement: null,
            });
          },
        });
      },
      onSetPresence: async (characterId, mode) => {
        await this.#setCharacterPresence(characterId, mode);
      },
      onOpenEditor: (character, initialSection) => {
        this.#openCharacterEditorPlay({ character, initialSection });
      },
    });

    this.#storyReminderPanel = reminderPanelContainer !== null
      ? new StoryReminderPanel({
          container: reminderPanelContainer,
          documentRef: this.#documentRef,
          onAsk: async ({ question, quote, includeSecrets, exchanges, signal }) => {
            const campaignId = this.#activeCampaignId;
            if (campaignId === null) {
              return null;
            }
            const loadSeq = this.#campaignLoadSeq;
            const result = await this.#api.museRemind(campaignId, {
              question,
              quote,
              includeSecrets,
              exchanges,
              signal,
            });
            if (this.#activeCampaignId !== campaignId || this.#campaignLoadSeq !== loadSeq) {
              return null;
            }
            await this.#refreshHealth();
            return result;
          },
          onJumpToTurn: async ({ turnId, turnSeq, beatId }) => {
            await this.#jumpToTurn({
              turnId,
              turnSeq,
              beatId,
              closeReminderOnMobile: true,
            });
          },
          onOpenChange: (isOpen) => {
            this.#syncReminderKeydownListener(isOpen);
          },
          onHistoryChange: (hasHistory) => {
            this.#composerBar?.setReminderHasHistory(hasHistory);
          },
        })
      : null;

    this.#chatView = new ChatView({
      container: chatContainer,
      documentRef: this.#documentRef,
      scrollBottomButton: chatScrollBottomBtn,
      selectionBarElement: chatSelectionBar,
      onAskReminder: this.#storyReminderPanel !== null
        ? (quote) => {
            this.#storyReminderPanel.openWithQuote(quote);
          }
        : null,
      windowRef: this.#windowRef,
      avatarUrlBuilder,
      sceneImageUrlBuilder,
      onOpenCharacterSheet: (characterId, triggerElement = null) => {
        void this.#openCharacterPopup(characterId, triggerElement);
      },
      onRegenerateSceneImage: (sceneImage, triggerElement = null) => {
        this.#openSceneImageModal({ existingImage: sceneImage, triggerElement });
      },
      onDeleteSceneImage: (sceneImage) => {
        const campaignId = this.#activeCampaignId;
        if (campaignId === null || sceneImage === null || typeof sceneImage !== WorldsApp.#ValueType.Object) {
          return;
        }
        this.#confirmModal.open({
          title: WorldsApp.#SceneImageDeleteModal.Title,
          message: WorldsApp.#SceneImageDeleteModal.Message,
          confirmLabel: WorldsApp.#SceneImageDeleteModal.ConfirmLabel,
          busyLabel: WorldsApp.#SceneImageDeleteModal.BusyLabel,
          /**
           * @returns {Promise<void>}
           * @throws {Error}
           */
          onConfirm: async () => {
            await this.#api.deleteSceneImage(campaignId, sceneImage.id);
            if (this.#activeCampaignId === campaignId) {
              this.#chatView.removeSceneImage(sceneImage.id);
            }
          },
        });
      },
      onLoadEarlier: async () => {
        try {
          await this.#loadEarlierTurnsPage();
        } catch (loadError) {
          this.#setGlobalBanner(ErrorText.of(loadError), WorldsApp.#FindingJump.DangerLevel);
        }
      },
      onRegenerate: async () => {
        if (this.#chatView.isLastTurnFlashbackExit()) {
          return;
        }
        if (this.#chatView.isLastTurnStandalone()) {
          const isContinue = this.#chatView.isLastTurnStandaloneContinue();
          await this.#executeSseTurn({
            regenerating: true,
            mode: isContinue ? WorldsApp.#TurnMode.Normal : WorldsApp.#TurnMode.Encounter,
            continueScene: isContinue,
            oocNudge: this.#chatView.getLastStandaloneOocNudge(),
          });
          return;
        }
        await this.#executeSseTurn({ regenerating: true });
      },
      onRegenerateBeat: async (beatId) => {
        await this.regenerateBeat(beatId);
      },
      /**
       * @param {string} turnId
       * @param {{text: string, beatId?: string | null}} edit
       * @returns {Promise<void>}
       * @throws {Error}
       */
      onSaveEdit: async (turnId, { text, beatId }) => {
        const campaignId = this.#activeCampaignId;
        if (campaignId === null) {
          return;
        }
        const editResult = await this.#api.editTurn(campaignId, turnId, { text, beatId });
        this.#chatView.replaceTurn(editResult.turn);
        this.#storyReminderPanel?.invalidateTurnQuote(turnId);
        if (this.#activeCampaignId === campaignId) {
          this.#composerBar.clearDiscussion();
        }
        if (!this.#isSoloCampaign()) {
          let refreshFailed = false;
          try {
            await Promise.all([
              this.#refreshMemory(campaignId),
              this.#refreshFindings(campaignId),
            ]);
          } catch (refreshError) {
            refreshFailed = true;
            this.#setGlobalBanner(ErrorText.of(refreshError), WorldsApp.SyncUi.BannerLevels.Warning);
          }
          const fixedCount = editResult.fixedFindings.length;
          if (!refreshFailed && fixedCount > WorldsApp.#Zero && this.#activeCampaignId === campaignId) {
            this.#setGlobalBanner(
              fixedCount === WorldsApp.#One
                ? WorldsApp.#FixedByHandNotice.SingularText
                : `${fixedCount}${WorldsApp.#FixedByHandNotice.PluralSuffix}`,
              WorldsApp.SyncUi.BannerLevels.Info,
            );
          }
          this.#requestBrainRefresh(campaignId);
        }
      },
      onRequestDelete: () => {
        const campaignId = this.#activeCampaignId;
        if (campaignId === null) {
          return;
        }
        const isStandalone = this.#chatView.isLastTurnStandalone();
        const isStandaloneContinue = this.#chatView.isLastTurnStandaloneContinue();
        const isFlashbackExit = this.#chatView.isLastTurnFlashbackExit();
        const modalTitle = !isStandalone
          ? WorldsApp.#DeleteTurnModal.PairTitle
          : isFlashbackExit
            ? WorldsApp.#DeleteTurnModal.FlashbackExitTitle
            : isStandaloneContinue
              ? WorldsApp.#DeleteTurnModal.StandaloneContinueTitle
              : WorldsApp.#DeleteTurnModal.StandaloneTitle;
        const modalMessage = !isStandalone
          ? WorldsApp.#DeleteTurnModal.PairMessage
          : isFlashbackExit
            ? WorldsApp.#DeleteTurnModal.FlashbackExitMessage
            : isStandaloneContinue
              ? WorldsApp.#DeleteTurnModal.StandaloneContinueMessage
              : WorldsApp.#DeleteTurnModal.StandaloneMessage;
        const confirmLabel = isFlashbackExit
          ? WorldsApp.#DeleteTurnModal.FlashbackExitConfirmLabel
          : WorldsApp.#DeleteTurnModal.ConfirmLabel;
        this.#confirmModal.open({
          title: modalTitle,
          message: modalMessage,
          confirmLabel,
          busyLabel: WorldsApp.#DeleteTurnModal.BusyLabel,
          /**
           * @returns {Promise<void>}
           * @throws {Error}
           */
          onConfirm: async () => {
            this.#chatView.setActionBusy(true);
            try {
              const result = await this.#api.deleteLastTurnPair(campaignId);
              this.#applyTurnState(result.restoredSceneState, result.restoredEncounterNpcs, result.restoredHooks);
              this.#chatView.removeLastTurns(
                result.deletedUserTurnId === null ? WorldsApp.#One : WorldsApp.#Two,
              );
              if (typeof result.deletedUserTurnId === WorldsApp.#ValueType.String) {
                this.#storyReminderPanel?.invalidateTurnQuote(result.deletedUserTurnId);
              }
              if (typeof result.deletedAssistantTurnId === WorldsApp.#ValueType.String) {
                this.#storyReminderPanel?.invalidateTurnQuote(result.deletedAssistantTurnId);
              }
              if (this.#activeCampaignId === campaignId) {
                this.#composerBar.clearDiscussion();
              }
              const refreshTasks = [];
              if (isFlashbackExit) {
                refreshTasks.push(
                  this.#refreshCast({ includeArchived: this.#castIncludeArchived }),
                  this.#loadEncounterNpcs(campaignId),
                );
              }
              if (!this.#isSoloCampaign()) {
                refreshTasks.push(
                  this.#refreshFindings(campaignId),
                  this.#refreshMemory(campaignId),
                  this.#refreshItems(campaignId),
                  this.#refreshRelationships(campaignId),
                );
                if (isFlashbackExit) {
                  refreshTasks.push(this.#refreshRulings(campaignId));
                }
              }
              if (refreshTasks.length > WorldsApp.#Zero) {
                try {
                  await Promise.all(refreshTasks);
                } catch (refreshError) {
                  this.#setGlobalBanner(ErrorText.of(refreshError), WorldsApp.#BannerLevel.Warning);
                }
              }
              if (!this.#isSoloCampaign()) {
                this.#requestBrainRefresh(campaignId);
              }
            } finally {
              this.#chatView.setActionBusy(false);
            }
          },
        });
      },
    });

    this.#composerBar = new ComposerBar({
      container: composerContainer,
      documentRef: this.#documentRef,
      successAutoDismissMs: this.#successAutoDismissMs,
      onSend: async ({ text, mode, oocNudge, continueScene = false, includePlayer = false }) => {
        await this.#executeSseTurn({
          text,
          mode,
          oocNudge,
          continueScene,
          includePlayer,
          regenerating: false,
        });
      },
      onStop: () => {
        if (this.#activeTurnController !== null && !this.#activeTurnController.signal.aborted) {
          this.#activeTurnController.abort();
        }
      },
      onPreview: async (text, { signal, flashbackDraft = null }) => {
        const campaignId = this.#activeCampaignId;
        if (campaignId === null) {
          return null;
        }
        const loadSeq = this.#campaignLoadSeq;
        const result = await this.#api.previewTurn(campaignId, text, { flashbackDraft, signal });
        if (this.#activeCampaignId !== campaignId || this.#campaignLoadSeq !== loadSeq) {
          return null;
        }
        return result;
      },
      onSuggestReplies: async ({ signal, flashbackDraft = null }) => {
        const campaignId = this.#activeCampaignId;
        if (campaignId === null) {
          return null;
        }
        const loadSeq = this.#campaignLoadSeq;
        const result = await this.#api.museSuggestReplies(campaignId, { flashbackDraft, signal });
        if (this.#activeCampaignId !== campaignId || this.#campaignLoadSeq !== loadSeq) {
          return null;
        }
        await this.#refreshHealth();
        return result;
      },
      onDiscuss: async ({ question, exchanges, currentDraft = null, flashbackDraft = null, signal }) => {
        const campaignId = this.#activeCampaignId;
        if (campaignId === null) {
          return null;
        }
        const loadSeq = this.#campaignLoadSeq;
        const result = await this.#api.museDiscuss(campaignId, {
          question,
          exchanges,
          currentDraft,
          flashbackDraft,
          signal,
        });
        if (this.#activeCampaignId !== campaignId || this.#campaignLoadSeq !== loadSeq) {
          return null;
        }
        await this.#refreshHealth();
        return result;
      },
      onOpenReminder: this.#storyReminderPanel !== null
        ? () => {
            this.#storyReminderPanel.open();
          }
        : null,
      onSuggestEvent: async (excludeThreadIds, { signal } = {}) => {
        const campaignId = this.#activeCampaignId;
        if (campaignId === null) {
          return null;
        }
        const loadSeq = this.#campaignLoadSeq;
        const result = await this.#api.museSuggest(campaignId, { excludeThreadIds, signal });
        if (this.#activeCampaignId !== campaignId || this.#campaignLoadSeq !== loadSeq) {
          return null;
        }
        await this.#refreshHealth();
        return result.suggestion ?? null;
      },
      onStartFlashback: async (payload) => {
        const campaignId = this.#activeCampaignId;
        if (campaignId === null) {
          return false;
        }
        const loadSeq = this.#campaignLoadSeq;
        const result = await this.#api.startFlashback(campaignId, payload);
        if (this.#activeCampaignId !== campaignId || this.#campaignLoadSeq !== loadSeq) {
          return false;
        }
        if (result?.campaign) {
          this.#applyUpdatedCampaign(result.campaign);
        }
        if (Array.isArray(result?.encounterNpcs)) {
          this.#activeEncounterNpcs = result.encounterNpcs;
          this.#inspectorDrawer.applyLiveEncounterNpcs(result.encounterNpcs);
        }
        this.#renderSceneRibbon();
        this.#syncComposerSuggestions();
        this.#chatView.render();
        return true;
      },
      onMobileToolsOpenChange: (open) => {
        if (open) {
          this.#setMobileMenuOpen(false);
          this.#sceneRibbon?.setMobileExpanded(false);
        }
        this.#chatView.syncScrollIndicator();
      },
    });

    this.#syncThemeToggleButton();

    this.#inspectorDrawer = new InspectorDrawer({
      drawerElement,
      backdropElement,
      modalRoot,
      documentRef: this.#documentRef,
      appearancePrefs: this.#appearancePrefs,
      successAutoDismissMs: this.#successAutoDismissMs,
      onChangeAppearance: (nextPrefs) => {
        this.#appearancePrefs = AppearancePrefs.save(this.#storage, nextPrefs);
        AppearancePrefs.applyToDocument(this.#documentRef, this.#appearancePrefs);
        this.#syncThemeToggleButton();
      },
      callbacks: {
        avatarUrlBuilder,
        onConfirmAction: (confirmConfig) => {
          this.#confirmModal.open(confirmConfig);
        },
        isConfirmOpen: () => this.#confirmModal.isOpen(),
        isBlockingModalOpen: () => (
          this.#characterModal.isOpen() ||
          this.#avatarEditorModal.isOpen() ||
          this.#sceneImageModal.isOpen()
        ),
        isOverlayAboveDrawerOpen: () => this.#storyReminderPanel?.isOpen() === true,
        onShowScene: (triggerElement = null) => {
          this.#openSceneImageModal({ triggerElement });
        },
        onOpenCharacterSheet: (characterId, triggerElement = null) => {
          void this.#openCharacterPopup(characterId, triggerElement);
        },
        onOpenChange: () => {
          this.#syncInspectorLayout();
        },
        onTabChange: async (tabId) => {
          const campaignId = this.#activeCampaignId;
          if (campaignId === null) {
            return;
          }
          try {
            if (tabId === 'memory') {
              if (!this.#isSoloCampaign()) {
                await Promise.all([
                  this.#refreshMemory(campaignId),
                  this.#refreshItems(campaignId),
                  this.#refreshRelationships(campaignId),
                ]);
              }
            } else if (tabId === 'findings') {
              if (!this.#isSoloCampaign()) {
                await Promise.all([
                  this.#refreshFindings(campaignId),
                  this.#refreshRulings(campaignId),
                ]);
              }
            } else if (tabId === WorldsApp.#BrainTabId) {
              if (!this.#isSoloCampaign()) {
                await this.#loadBrain(campaignId);
              }
            } else if (tabId === WorldsApp.#GlossaryTabId) {
              await Promise.all([
                this.#loadGlossary(campaignId, {
                  query: this.#inspectorDrawer.getGlossaryQuery(),
                  category: this.#inspectorDrawer.getGlossaryCategory(),
                }),
                this.#loadHooks(campaignId),
              ]);
            } else if (tabId === WorldsApp.#EncountersTabId) {
              await this.#loadEncounterNpcs(campaignId);
            } else if (tabId === 'cast' || tabId === 'scene') {
              await this.#refreshCast({ includeArchived: this.#castIncludeArchived });
            } else if (tabId === 'settings') {
              this.#settingsRequestSeq += WorldsApp.#One;
              const requestSeq = this.#settingsRequestSeq;
              const latestSettings = await this.#api.getSettings();
              if (requestSeq !== this.#settingsRequestSeq) {
                return;
              }
              this.#settings = latestSettings;
              this.#inspectorDrawer.setSettings(latestSettings);
              this.#avatarEditorModal.setSettings(latestSettings);
              this.#sceneImageModal.setSettings(latestSettings);
              this.#renderTopBar();
            }
          } catch (tabError) {
            this.#setGlobalBanner(ErrorText.of(tabError), 'danger');
          }
        },
        /**
         * @param {Record<string, unknown>} scenePatch
         * @param {Record<string, unknown> | null} [extraPatch]
         * @returns {Promise<void>}
         * @throws {Error}
         */
        onSaveScene: async (scenePatch, extraPatch = null) => {
          const campaign = this.#getActiveCampaign();
          if (campaign === null) {
            return;
          }
          const payload = extraPatch !== null && extraPatch !== undefined
            ? { sceneState: scenePatch, ...extraPatch }
            : { sceneState: scenePatch };
          const updated = await this.#api.updateCampaign(campaign.id, payload);
          this.#applyUpdatedCampaign(updated);
          if (
            Array.isArray(extraPatch?.encounterNpcPresence) &&
            extraPatch.encounterNpcPresence.length > WorldsApp.#Zero &&
            this.#activeCampaignId === campaign.id
          ) {
            await this.#loadEncounterNpcs(campaign.id);
          }
        },
        onSetPinnedStyle: async (pinnedStyle) => {
          const campaign = this.#getActiveCampaign();
          if (campaign === null) {
            return;
          }
          const updated = await this.#api.updateCampaign(campaign.id, {
            sceneState: { pinnedStyle },
          });
          this.#applyUpdatedCampaign(updated, { resetDraft: false });
        },
        /**
         * @param {string} campaignId
         * @param {{proseDensity: string, showTell: string, povTightness: string, sessionFocus: string}} patch
         * @returns {Promise<void>}
         * @throws {Error}
         */
        onSaveCampaignProseDials: async (campaignId, patch) => {
          const updated = await this.#api.updateCampaign(campaignId, patch);
          this.#applyUpdatedCampaign(updated, {
            skipEncounterLoad: true,
            forceProseDialsHydrate: true,
          });
        },
        onSetPresence: async (characterId, mode) => {
          await this.#setCharacterPresence(characterId, mode);
        },
        onAddCharacter: () => {
          this.#openCharacterEditorPlay({
            character: null,
            initialSection: CharacterEditorView.Section.Basics,
          });
        },
        onOpenCharacter: async (character, triggerElement = null) => {
          await this.#openCharacterPopup(character.id, triggerElement, {
            throwOnError: true,
            directToEditor: true,
          });
        },
        onToggleArchiveCharacter: async (character) => {
          const campaignId = this.#activeCampaignId;
          if (campaignId === null) {
            return;
          }
          const updatedChar = await this.#api.updateCharacter(campaignId, character.id, {
            archived: !character.archived,
          });
          const activeCampaign = this.#getActiveCampaign();
          if (activeCampaign !== null && activeCampaign.playerCharacterId === updatedChar.id && !updatedChar.isPlayer) {
            this.#applyUpdatedCampaign({
              ...activeCampaign,
              playerCharacterId: null,
            });
          }
          await this.#refreshCast({ includeArchived: this.#castIncludeArchived });
        },
        onDeleteCharacter: (character) => {
          const campaignId = this.#activeCampaignId;
          if (campaignId === null) {
            return;
          }
          this.#confirmModal.open({
            title: 'Delete character?',
            message: `Permanently delete "${character.name}" (@${character.slug})? Referenced characters must be archived instead.`,
            confirmLabel: 'Delete Character',
            busyLabel: 'Deleting...',
            onConfirm: async () => {
              await this.#api.deleteCharacter(campaignId, character.id);
              this.#requestBrainRefresh(campaignId);
              await Promise.all([
                this.#refreshCast({ includeArchived: this.#castIncludeArchived }),
                this.#refreshItems(campaignId),
                this.#refreshRelationships(campaignId),
              ]);
            },
          });
        },
        onSearchCast: async (query) => {
          await this.#refreshCast({ includeArchived: this.#castIncludeArchived, query });
        },
        onReloadCast: async (includeArchived, query) => {
          await this.#refreshCast({ includeArchived, query });
        },
        onLoadMoreCast: async (afterCursor, includeArchived, query) => {
          const campaignId = this.#activeCampaignId;
          if (campaignId === null) {
            return;
          }
          const requestSeq = this.#castRequestSeq;
          const page = await this.#api.listCharacters(campaignId, {
            includeArchived,
            limit: 25,
            after: afterCursor,
            query,
          });
          if (this.#activeCampaignId !== campaignId || this.#castRequestSeq !== requestSeq) {
            return;
          }
          this.#inspectorDrawer.setCastPage(page, { append: true, includeArchived, query });
        },
        onLoadMemory: async ({ section, query, after = null, append = false }) => {
          const campaignId = this.#activeCampaignId;
          if (campaignId === null) {
            return;
          }
          this.#memorySection = section;
          this.#memoryQuery = query;
          await this.#refreshMemory(campaignId, { section, query, after, append });
        },
        onUpdateMemory: async () => {
          const campaignId = this.#activeCampaignId;
          if (campaignId === null) {
            return null;
          }
          const loadSeq = this.#campaignLoadSeq;
          const result = await this.#api.updateMemory(campaignId);
          if (this.#activeCampaignId !== campaignId || this.#campaignLoadSeq !== loadSeq) {
            return null;
          }
          await Promise.all([
            this.#refreshMemory(campaignId, { loadSeq }),
            this.#refreshItems(campaignId, { loadSeq }),
            this.#refreshRelationships(campaignId, { loadSeq }),
            this.#refreshRulings(campaignId, { loadSeq }),
            this.#refreshHealth(),
          ]);
          return result;
        },
        onRunBookPass: async () => {
          const campaignId = this.#activeCampaignId;
          if (campaignId === null) {
            return null;
          }
          const loadSeq = this.#campaignLoadSeq;
          const summary = await this.#api.runBookPass(campaignId);
          if (this.#activeCampaignId !== campaignId || this.#campaignLoadSeq !== loadSeq) {
            return null;
          }
          await Promise.all([
            this.#refreshMemory(campaignId, { loadSeq }),
            this.#refreshItems(campaignId, { loadSeq }),
            this.#refreshRelationships(campaignId, { loadSeq }),
            this.#refreshRulings(campaignId, { loadSeq }),
            this.#refreshHealth(),
          ]);
          return summary;
        },
        onLoadItems: async (queryParams = {}) => {
          const campaignId = this.#activeCampaignId;
          if (campaignId === null) {
            return;
          }
          await this.#refreshItems(campaignId, queryParams);
        },
        onCreateItem: async (payload) => {
          const campaignId = this.#activeCampaignId;
          if (campaignId === null) {
            return null;
          }
          const created = await this.#api.createItem(campaignId, payload);
          await this.#refreshItems(campaignId);
          return created;
        },
        onUpdateItem: async (itemId, patch) => {
          const campaignId = this.#activeCampaignId;
          if (campaignId === null) {
            return null;
          }
          const updated = await this.#api.updateItem(campaignId, itemId, patch);
          await this.#refreshItems(campaignId);
          return updated;
        },
        onRequestDeleteItem: (item) => {
          const campaignId = this.#activeCampaignId;
          if (campaignId === null) {
            return;
          }
          const copy = WorldsApp.#WorldStateConfirm;
          this.#confirmModal.open({
            title: copy.DeleteItemTitle,
            message: `${copy.DeleteItemMessagePrefix}${item.code}${copy.DeleteItemMessageMid}${item.name}${copy.DeleteItemMessageSuffix}`,
            confirmLabel: copy.DeleteItemConfirm,
            busyLabel: copy.BusyDeleting,
            onConfirm: async () => {
              await this.#api.deleteItem(campaignId, item.id);
              await this.#refreshItems(campaignId);
            },
          });
        },
        onLoadRelationships: async (queryParams = {}) => {
          const campaignId = this.#activeCampaignId;
          if (campaignId === null) {
            return;
          }
          await this.#refreshRelationships(campaignId, queryParams);
        },
        onUpsertRelationship: async (payload) => {
          const campaignId = this.#activeCampaignId;
          if (campaignId === null) {
            return null;
          }
          const saved = await this.#api.upsertRelationship(campaignId, payload);
          await this.#refreshRelationships(campaignId);
          this.#requestBrainRefresh(campaignId);
          return saved;
        },
        onUpdateRelationship: async (relationshipId, patch) => {
          const campaignId = this.#activeCampaignId;
          if (campaignId === null) {
            return null;
          }
          const updated = await this.#api.updateRelationship(campaignId, relationshipId, patch);
          await this.#refreshRelationships(campaignId);
          this.#requestBrainRefresh(campaignId);
          return updated;
        },
        onRequestDeleteRelationship: (relationship) => {
          const campaignId = this.#activeCampaignId;
          if (campaignId === null) {
            return;
          }
          const copy = WorldsApp.#WorldStateConfirm;
          this.#confirmModal.open({
            title: copy.DeleteRelTitle,
            message: `${copy.DeleteRelMessagePrefix}${relationship.code}${copy.DeleteRelMessageMid}${relationship.fromLabel}${copy.DeleteRelArrow}${relationship.toLabel}${copy.DeleteRelMessageSuffix}`,
            confirmLabel: copy.DeleteRelConfirm,
            busyLabel: copy.BusyDeleting,
            onConfirm: async () => {
              await this.#api.deleteRelationship(campaignId, relationship.id);
              await this.#refreshRelationships(campaignId);
              this.#requestBrainRefresh(campaignId);
            },
          });
        },
        onCreateFacet: async (relationshipId, payload) => {
          const campaignId = this.#activeCampaignId;
          if (campaignId === null) {
            return null;
          }
          const created = await this.#api.createRelationshipFacet(campaignId, relationshipId, payload);
          await this.#refreshRelationships(campaignId);
          this.#requestBrainRefresh(campaignId);
          return created;
        },
        onUpdateFacet: async (relationshipId, facetId, patch) => {
          const campaignId = this.#activeCampaignId;
          if (campaignId === null) {
            return null;
          }
          const updated = await this.#api.updateRelationshipFacet(campaignId, relationshipId, facetId, patch);
          await this.#refreshRelationships(campaignId);
          this.#requestBrainRefresh(campaignId);
          return updated;
        },
        onRequestDeleteFacet: (relationship, facet) => {
          const campaignId = this.#activeCampaignId;
          if (campaignId === null) {
            return;
          }
          const copy = WorldsApp.#WorldStateConfirm;
          this.#confirmModal.open({
            title: copy.DeleteFacetTitle,
            message: `${copy.DeleteFacetMessagePrefix}${facet.code}${copy.DeleteFacetMessageMid}${facet.text}${copy.DeleteFacetMessageSuffix}`,
            confirmLabel: copy.DeleteFacetConfirm,
            busyLabel: copy.BusyDeleting,
            onConfirm: async () => {
              await this.#api.deleteRelationshipFacet(campaignId, relationship.id, facet.id);
              await this.#refreshRelationships(campaignId);
              this.#requestBrainRefresh(campaignId);
            },
          });
        },
        onCreateMilestone: async (relationshipId, payload) => {
          const campaignId = this.#activeCampaignId;
          if (campaignId === null) {
            return null;
          }
          const created = await this.#api.createRelationshipMilestone(campaignId, relationshipId, payload);
          await this.#refreshRelationships(campaignId);
          this.#requestBrainRefresh(campaignId);
          return created;
        },
        onUpdateMilestone: async (relationshipId, milestoneId, patch) => {
          const campaignId = this.#activeCampaignId;
          if (campaignId === null) {
            return null;
          }
          const updated = await this.#api.updateRelationshipMilestone(campaignId, relationshipId, milestoneId, patch);
          await this.#refreshRelationships(campaignId);
          this.#requestBrainRefresh(campaignId);
          return updated;
        },
        onRequestDeleteMilestone: (relationship, milestone) => {
          const campaignId = this.#activeCampaignId;
          if (campaignId === null) {
            return;
          }
          const copy = WorldsApp.#WorldStateConfirm;
          this.#confirmModal.open({
            title: copy.DeleteMilestoneTitle,
            message: `${copy.DeleteMilestoneMessagePrefix}${milestone.code}${copy.DeleteMilestoneMessageMid}${milestone.summary}${copy.DeleteMilestoneMessageSuffix}`,
            confirmLabel: copy.DeleteMilestoneConfirm,
            busyLabel: copy.BusyDeleting,
            onConfirm: async () => {
              await this.#api.deleteRelationshipMilestone(campaignId, relationship.id, milestone.id);
              await this.#refreshRelationships(campaignId);
              this.#requestBrainRefresh(campaignId);
            },
          });
        },
        onPreviewRelationshipRestructure: async ({ onProgress = null, signal = null } = {}) => {
          const campaignId = this.#activeCampaignId;
          if (campaignId === null) {
            throw new Error(WorldsApp.#WorldStateConfirm.NoCampaignError);
          }
          const loadSeq = this.#campaignLoadSeq;
          const preview = await this.#api.previewRelationshipRestructureStream(campaignId, {
            onProgress,
            signal,
          });
          if (this.#activeCampaignId === campaignId && this.#campaignLoadSeq === loadSeq) {
            await this.#refreshHealth();
          }
          return preview;
        },
        onApplyRelationshipRestructure: async (payload) => {
          const campaignId = this.#activeCampaignId;
          if (campaignId === null) {
            throw new Error(WorldsApp.#WorldStateConfirm.NoCampaignError);
          }
          const loadSeq = this.#campaignLoadSeq;
          const applied = await this.#api.applyRelationshipRestructure(campaignId, payload);
          if (this.#activeCampaignId !== campaignId || this.#campaignLoadSeq !== loadSeq) {
            return applied;
          }
          if (applied?.campaign) {
            this.#applyUpdatedCampaign(applied.campaign, { resetDraft: false });
          }
          await this.#refreshRelationships(campaignId, { loadSeq });
          this.#requestBrainRefresh(campaignId);
          return applied;
        },
        onDismissRelationshipRestructure: async () => {
          const campaignId = this.#activeCampaignId;
          if (campaignId === null) {
            return;
          }
          const loadSeq = this.#campaignLoadSeq;
          const dismissed = await this.#api.dismissRelationshipRestructure(campaignId);
          if (this.#activeCampaignId !== campaignId || this.#campaignLoadSeq !== loadSeq) {
            return;
          }
          if (dismissed?.campaign) {
            this.#applyUpdatedCampaign(dismissed.campaign, { resetDraft: false });
          }
          await this.#refreshRelationships(campaignId, { loadSeq });
        },
        onCreatePact: async (payload) => {
          const campaignId = this.#activeCampaignId;
          if (campaignId === null) {
            return null;
          }
          const created = await this.#api.createPact(campaignId, payload);
          await this.#refreshRelationships(campaignId);
          return created;
        },
        onUpdatePact: async (pactId, patch) => {
          const campaignId = this.#activeCampaignId;
          if (campaignId === null) {
            return null;
          }
          const updated = await this.#api.updatePact(campaignId, pactId, patch);
          await this.#refreshRelationships(campaignId);
          return updated;
        },
        onRequestDeletePact: (pact) => {
          const campaignId = this.#activeCampaignId;
          if (campaignId === null) {
            return;
          }
          const copy = WorldsApp.#WorldStateConfirm;
          this.#confirmModal.open({
            title: copy.DeletePactTitle,
            message: `${copy.DeletePactMessagePrefix}${pact.code}${copy.DeletePactMessageMid}${pact.fromLabel}${copy.DeletePactArrow}${pact.toLabel}${copy.DeletePactMessageSuffix}`,
            confirmLabel: copy.DeletePactConfirm,
            busyLabel: copy.BusyDeleting,
            onConfirm: async () => {
              await this.#api.deletePact(campaignId, pact.id);
              await this.#refreshRelationships(campaignId);
            },
          });
        },
        onPreviewWorldStateMigration: async ({ onProgress = null, signal = null } = {}) => {
          const campaignId = this.#activeCampaignId;
          if (campaignId === null) {
            throw new Error(WorldsApp.#WorldStateConfirm.NoCampaignError);
          }
          const loadSeq = this.#campaignLoadSeq;
          const preview = await this.#api.previewWorldStateMigrationStream(campaignId, {
            onProgress,
            signal,
          });
          if (this.#activeCampaignId === campaignId && this.#campaignLoadSeq === loadSeq) {
            await this.#refreshHealth();
          }
          return preview;
        },
        onApplyWorldStateMigration: async (payload) => {
          const campaignId = this.#activeCampaignId;
          if (campaignId === null) {
            throw new Error(WorldsApp.#WorldStateConfirm.NoCampaignError);
          }
          const loadSeq = this.#campaignLoadSeq;
          const applied = await this.#api.applyWorldStateMigration(campaignId, payload);
          if (this.#activeCampaignId !== campaignId || this.#campaignLoadSeq !== loadSeq) {
            return applied;
          }
          if (applied?.campaign) {
            this.#applyUpdatedCampaign(applied.campaign, { resetDraft: false });
          }
          await Promise.all([
            this.#refreshMemory(campaignId, { loadSeq }),
            this.#refreshItems(campaignId, { loadSeq }),
            this.#refreshRelationships(campaignId, { loadSeq }),
            this.#refreshRulings(campaignId, { loadSeq }),
          ]);
          return applied;
        },
        onDismissWorldStateMigration: async () => {
          const campaignId = this.#activeCampaignId;
          if (campaignId === null) {
            return;
          }
          const loadSeq = this.#campaignLoadSeq;
          const dismissed = await this.#api.dismissWorldStateMigration(campaignId);
          if (this.#activeCampaignId !== campaignId || this.#campaignLoadSeq !== loadSeq) {
            return;
          }
          if (dismissed?.campaign) {
            this.#applyUpdatedCampaign(dismissed.campaign, { resetDraft: false });
          }
          await Promise.all([
            this.#refreshMemory(campaignId, { loadSeq }),
            this.#refreshItems(campaignId, { loadSeq }),
            this.#refreshRelationships(campaignId, { loadSeq }),
          ]);
        },
        onTellPreview: async (instruction) => {
          const campaignId = this.#activeCampaignId;
          if (campaignId === null) {
            throw new Error('No active campaign selected.');
          }
          const preview = await this.#api.tellPreview(campaignId, instruction);
          await this.#refreshHealth();
          return preview;
        },
        onTellCommit: async (operations) => {
          const campaignId = this.#activeCampaignId;
          if (campaignId === null) {
            return;
          }
          await this.#api.tellCommit(campaignId, operations);
          await Promise.all([
            this.#refreshMemory(campaignId),
            this.#refreshRulings(campaignId),
          ]);
        },
        onConcealBookFact: async ({ factId, knowerSubjectIds }) => {
          const campaignId = this.#activeCampaignId;
          if (campaignId === null) {
            return;
          }
          await this.#api.concealBookFact(campaignId, { factId, knowerSubjectIds });
          await Promise.all([
            this.#refreshMemory(campaignId),
            this.#refreshRulings(campaignId),
          ]);
        },
        onLoadMoreFindings: async (afterCursor) => {
          const campaignId = this.#activeCampaignId;
          if (campaignId === null) {
            return;
          }
          await this.#refreshFindings(campaignId, { after: afterCursor, append: true });
        },
        onLoadMoreRulings: async (afterCursor) => {
          const campaignId = this.#activeCampaignId;
          if (campaignId === null) {
            return;
          }
          await this.#refreshRulings(campaignId, { after: afterCursor, append: true });
        },
        onResolveFinding: async (findingId, { action, replacementText = null }) => {
          const campaignId = this.#activeCampaignId;
          if (campaignId === null) {
            return;
          }
          await this.#api.resolveFinding(campaignId, findingId, { action, replacementText });
          await Promise.all([
            this.#refreshFindings(campaignId),
            this.#refreshRulings(campaignId),
            this.#refreshMemory(campaignId),
            this.#refreshItems(campaignId),
            this.#refreshRelationships(campaignId),
          ]);
        },
        /**
         * @param {{turnId: string, turnSeq: number | null, beatId: string | null}} target
         * @returns {Promise<void>}
         * @throws {Error}
         */
        onJumpToTurn: async ({ turnId, turnSeq, beatId }) => {
          await this.#jumpToTurn({
            turnId,
            turnSeq,
            beatId,
            closeInspector: true,
          });
        },
        /**
         * @param {number} openTotal
         * @returns {void}
         */
        onDismissAllFindings: (openTotal) => {
          const campaignId = this.#activeCampaignId;
          if (campaignId === null) {
            return;
          }
          const findingWord = openTotal === WorldsApp.#DismissAllFindings.SingularCount
            ? WorldsApp.#DismissAllFindings.SingularWord
            : WorldsApp.#DismissAllFindings.PluralWord;
          const message = `${WorldsApp.#DismissAllFindings.MessagePrefix}${openTotal}${WorldsApp.#DismissAllFindings.MessageMiddle}${findingWord}${WorldsApp.#DismissAllFindings.MessageSuffix}`;
          this.#confirmModal.open({
            title: WorldsApp.#DismissAllFindings.Title,
            message,
            confirmLabel: WorldsApp.#DismissAllFindings.ConfirmLabel,
            busyLabel: WorldsApp.#DismissAllFindings.BusyLabel,
            onConfirm: async () => {
              const loadSeq = this.#campaignLoadSeq;
              await this.#api.dismissAllFindings(campaignId);
              if (this.#activeCampaignId === campaignId && this.#campaignLoadSeq === loadSeq) {
                await this.#refreshFindings(campaignId, { loadSeq });
              }
            },
          });
        },
        /**
         * @param {Record<string, unknown>} patch
         * @param {{replaceWarnings?: boolean}} [options]
         * @returns {Promise<void>}
         * @throws {Error}
         */
        onSaveSettings: async (patch, { replaceWarnings = true } = {}) => {
          this.#settingsRequestSeq += WorldsApp.#One;
          const updatedSettings = await this.#api.updateSettings(patch);
          const patchKeys = WorldsApp.#SettingsPatchKeys;
          const hasModelOrSamplingPatch =
            Object.hasOwn(patch, patchKeys.Models) || Object.hasOwn(patch, patchKeys.Sampling);
          const hasNonModelPatch = Object.keys(patch).some(
            (key) => key !== patchKeys.Models && key !== patchKeys.Sampling && key !== patchKeys.OpenRouterApiKey,
          );
          this.#settings = updatedSettings;
          this.#inspectorDrawer.setSettings(updatedSettings, {
            forceModelHydrate: this.#activeCampaignId === null && hasModelOrSamplingPatch,
            forceNonModelHydrate: hasNonModelPatch,
            forceGlobalHydrate: hasModelOrSamplingPatch,
          });
          this.#avatarEditorModal.setSettings(updatedSettings);
          this.#sceneImageModal.setSettings(updatedSettings);
          if (replaceWarnings) {
            this.#inspectorDrawer.setSettingsWarnings(updatedSettings.warnings);
          }
          this.#renderTopBar();
        },
        /**
         * @param {string} campaignId
         * @param {{models: Record<string, string>, sampling: Record<string, {temperature: number | null, minP: number | null}>}} patch
         * @returns {Promise<{warnings: Array<string>}>}
         * @throws {Error}
         */
        onSaveCampaignModels: async (campaignId, patch) => {
          this.#settingsRequestSeq += WorldsApp.#One;
          const response = await this.#api.updateCampaign(campaignId, patch);
          const { warnings = [], ...cleanCampaign } = response;
          const cleanWarnings = Array.isArray(warnings) ? warnings : [];
          this.#campaigns = this.#campaigns.map((entry) => {
            return entry.id === cleanCampaign.id ? cleanCampaign : entry;
          });
          if (this.#activeCampaignId === cleanCampaign.id) {
            this.#inspectorDrawer.setCampaign(cleanCampaign, {
              resetDraft: true,
              skipEncounterLoad: true,
              forceModelHydrate: true,
            });
          }
          this.#inspectorDrawer.setSettingsWarnings(cleanWarnings);
          return { warnings: cleanWarnings };
        },
        onRefreshModels: () => this.#loadModels(true),
        /**
         * @returns {Promise<void>}
         */
        onLoadBrain: async () => {
          const campaignId = this.#activeCampaignId;
          if (campaignId === null) {
            return;
          }
          await this.#loadBrain(campaignId);
        },
        /**
         * @param {string | null} afterCursor
         * @returns {Promise<void>}
         */
        onLoadMoreBrainProposals: async (afterCursor) => {
          const campaignId = this.#activeCampaignId;
          if (campaignId === null) {
            return;
          }
          await this.#readMoreBrainRows(
            campaignId,
            () => this.#api.listBrainProposals(campaignId, {
              limit: WorldsApp.#BrainPageSize,
              after: afterCursor,
            }),
            (page) => {
              this.#inspectorDrawer.setBrainProposalsPage(page, { append: true });
              this.#requestBrainRefresh(campaignId);
            },
          );
        },
        /**
         * @param {string | null} afterCursor
         * @returns {Promise<void>}
         */
        onLoadMoreBrainReview: async (afterCursor) => {
          const campaignId = this.#activeCampaignId;
          if (campaignId === null) {
            return;
          }
          await this.#readMoreBrainRows(
            campaignId,
            () => this.#api.listBrainReview(campaignId, {
              limit: WorldsApp.#BrainPageSize,
              after: afterCursor,
            }),
            (page) => {
              this.#inspectorDrawer.setBrainReviewPage(page, { append: true });
              this.#requestBrainRefresh(campaignId);
            },
          );
        },
        /**
         * @param {string} proposalId
         * @param {string | {text?: string, bond?: string, temperature?: string} | null} editValue
         * @param {boolean} takesReviewRow
         * @returns {Promise<object>}
         * @throws {Error}
         */
        onAcceptBrainProposal: async (proposalId, editValue, takesReviewRow) => {
          const payload = {};
          if (typeof editValue === WorldsApp.#ValueType.String) {
            payload.text = editValue;
          } else if (editValue !== null && editValue !== undefined && typeof editValue === WorldsApp.#ValueType.Object) {
            if (editValue.text !== undefined && editValue.text !== null) {
              payload.text = editValue.text;
            }
            if (editValue.bond !== undefined && editValue.bond !== null) {
              payload.bond = editValue.bond;
            }
            if (editValue.temperature !== undefined && editValue.temperature !== null) {
              payload.temperature = editValue.temperature;
            }
          }
          const campaignAtAccept = this.#activeCampaignId;
          const answer = await this.#actOnBrainRow(
            (campaignId) => this.#api.acceptBrainProposal(campaignId, proposalId, payload),
            takesReviewRow
              ? [WorldsApp.#BrainCount.Pending, WorldsApp.#BrainCount.NeedsReview]
              : [WorldsApp.#BrainCount.Pending],
          );
          if (
            this.#activeCampaignId === campaignAtAccept &&
            campaignAtAccept !== null &&
            answer?.relationship !== null &&
            answer?.relationship !== undefined
          ) {
            void this.#refreshRelationships(campaignAtAccept);
          }
          return answer;
        },
        /**
         * @param {string} proposalId
         * @returns {Promise<object>}
         * @throws {Error}
         */
        onDropBrainProposal: (proposalId) => this.#actOnBrainRow(
          (campaignId) => this.#api.dropBrainProposal(campaignId, proposalId),
          [WorldsApp.#BrainCount.Pending],
        ),
        /**
         * @param {Array<string>} proposalIds
         * @returns {Promise<{accepted: number, skipped: number}>}
         * @throws {Error}
         */
        onAcceptAllBrainProposals: async (proposalIds) => {
          const campaignId = this.#activeCampaignId;
          const report = await this.#api.acceptAllBrainProposals(campaignId, { proposalIds });
          if (this.#activeCampaignId === campaignId) {
            void this.#loadBrain(campaignId);
            void this.#refreshRelationships(campaignId);
          }
          return report;
        },
        /**
         * @param {string} characterId
         * @param {string} entryId
         * @returns {Promise<object>}
         * @throws {Error}
         */
        onKeepEntry: (characterId, entryId) => this.#actOnBrainRow(
          (campaignId) => this.#api.keepCardEntry(campaignId, characterId, entryId),
          [WorldsApp.#BrainCount.NeedsReview],
        ),
        /**
         * @param {string} characterId
         * @param {string} entryId
         * @returns {Promise<object>}
         * @throws {Error}
         */
        onRemoveEntry: (characterId, entryId) => this.#actOnBrainRow(
          (campaignId) => this.#api.retireCardEntry(campaignId, characterId, entryId),
          [WorldsApp.#BrainCount.NeedsReview],
        ),
        /**
         * @param {string} characterId
         * @param {string} entryId
         * @returns {Promise<object>}
         * @throws {Error}
         */
        onRestoreEntry: (characterId, entryId) => this.#actOnBrainRow(
          (campaignId) => this.#api.restoreCardEntry(campaignId, characterId, entryId),
          [WorldsApp.#BrainCount.NeedsReview],
        ),
        /**
         * @param {string | null} afterCursor
         * @returns {Promise<void>}
         */
        onLoadMoreBrainCharacters: async (afterCursor) => {
          const campaignId = this.#activeCampaignId;
          if (campaignId === null) {
            return;
          }
          await this.#readMoreBrainRows(
            campaignId,
            () => this.#api.listBrainCharacters(campaignId, {
              limit: WorldsApp.#BrainPageSize,
              after: afterCursor,
            }),
            (page) => this.#inspectorDrawer.setBrainCharactersPage(page, { append: true }),
          );
        },
        /**
         * @param {string} characterId
         * @param {string | null} afterCursor
         * @returns {Promise<void>}
         */
        onLoadBrainSummaries: async (characterId, afterCursor) => {
          const campaignId = this.#activeCampaignId;
          if (campaignId === null) {
            return;
          }
          await this.#readMoreBrainRows(
            campaignId,
            () => this.#api.listBrainSummaries(campaignId, characterId, {
              limit: WorldsApp.#BrainPageSize,
              after: afterCursor,
            }),
            (page) => this.#inspectorDrawer.setBrainSummariesPage(characterId, page, { append: afterCursor !== null }),
          );
        },
        /**
         * @param {Array<string> | null} characterIds
         * @returns {Promise<void>}
         * @throws {TypeError}
         */
        onRunBrainRound: async (characterIds) => {
          const campaignId = this.#activeCampaignId;
          if (campaignId === null || this.#brainRounds.has(campaignId)) {
            return;
          }
          const round = { controller: new AbortController(), stopping: false, events: [] };
          this.#brainRounds.set(campaignId, round);
          this.#inspectorDrawer.setBrainRunning({ stopping: false });
          try {
            await this.#api.runBrainRound(campaignId, characterIds === null ? {} : { characterIds }, {
              /**
               * @param {{event: string, data: object}} roundEvent
               * @returns {void}
               */
              onEvent: (roundEvent) => {
                round.events.push(roundEvent);
                if (this.#activeCampaignId === campaignId) {
                  this.#inspectorDrawer.applyBrainRoundEvent(roundEvent);
                  if (WorldsApp.#BrainRefreshEvents.includes(roundEvent.event)) {
                    this.#requestBrainRefresh(campaignId);
                  }
                }
              },
              signal: round.controller.signal,
            });
          } catch (roundError) {
            const isAbort = roundError instanceof Error && roundError.name === WorldsApp.#AbortErrorName;
            if (!isAbort && this.#activeCampaignId === campaignId) {
              this.#inspectorDrawer.setBrainError(ErrorText.of(roundError));
            }
          } finally {
            this.#brainRounds.delete(campaignId);
            if (this.#activeCampaignId === campaignId) {
              this.#inspectorDrawer.setBrainRunning(null);
              this.#requestBrainRefresh(campaignId);
            }
          }
        },
        /**
         * @returns {void}
         * @throws {TypeError}
         */
        onStopBrainRound: () => {
          const round = this.#brainRounds.get(this.#activeCampaignId);
          if (round === undefined || round.stopping) {
            return;
          }
          round.stopping = true;
          this.#inspectorDrawer.setBrainRunning({ stopping: true });
          round.controller.abort();
        },
        /**
         * @param {{query?: string, category?: string | null, after?: string | null, append?: boolean}} [options]
         * @returns {Promise<void>}
         */
        onLoadGlossary: async ({ query = '', category = null, after = null, append = false } = {}) => {
          const campaignId = this.#activeCampaignId;
          if (campaignId === null) {
            return;
          }
          await this.#loadGlossary(campaignId, { query, category, after, append });
        },
        /**
         * @param {{term: string, category?: string, aliases: Array<string>, definition: string, secretNotes?: string, alwaysActive: boolean, worldDefaultHeading?: string | null}} payload
         * @returns {Promise<void>}
         * @throws {Error}
         */
        onCreateGlossaryEntry: async (payload) => {
          const campaignId = this.#activeCampaignId;
          if (campaignId === null) {
            return;
          }
          await this.#api.createGlossaryEntry(campaignId, payload);
          await this.#refreshAfterGlossaryChange(campaignId);
        },
        /**
         * @param {string} entryId
         * @param {{term: string, category?: string, aliases: Array<string>, definition: string, secretNotes?: string, alwaysActive: boolean, worldDefaultHeading?: string | null}} patch
         * @returns {Promise<void>}
         * @throws {Error}
         */
        onUpdateGlossaryEntry: async (entryId, patch) => {
          const campaignId = this.#activeCampaignId;
          if (campaignId === null) {
            return;
          }
          await this.#api.updateGlossaryEntry(campaignId, entryId, patch);
          await this.#refreshAfterGlossaryChange(campaignId);
        },
        /**
         * @param {{guidance?: string, count?: number, modelOverride?: string | null}} payload
         * @returns {Promise<Array<object>>}
         * @throws {Error}
         */
        onGenerateGlossary: async ({ guidance, count, modelOverride }) => {
          const campaignId = this.#activeCampaignId;
          if (campaignId === null) {
            return [];
          }
          return await this.#api.generateCampaignGlossary(campaignId, { guidance, count, modelOverride });
        },
        /**
         * @param {{name: string, description?: string, includeEncounters?: boolean, includeRules?: boolean}} payload
         * @returns {Promise<object | null>}
         * @throws {Error}
         */
        onSaveAsWorldTemplate: async (payload) => {
          const campaignId = this.#activeCampaignId;
          if (campaignId === null) {
            return null;
          }
          const result = await this.#api.saveCampaignAsWorldTemplate(campaignId, payload);
          return result?.template ?? result;
        },
        /**
         * @param {{tab?: string | null, templateId?: string | null, characterTemplateId?: string | null}} [libraryOptions]
         * @returns {void}
         */
        onOpenLibrary: (libraryOptions = {}) => {
          this.#setWorkspaceView(WorldsApp.#WorkspaceView.Library, libraryOptions);
        },
        /**
         * @param {object} entry
         * @returns {void}
         */
        onRequestDeleteGlossaryEntry: (entry) => {
          const campaignId = this.#activeCampaignId;
          if (campaignId === null) {
            return;
          }
          this.#confirmModal.open({
            title: 'Delete world lore entry?',
            message: `Permanently delete "${entry.term}" from world lore?`,
            confirmLabel: 'Delete Entry',
            busyLabel: 'Deleting...',
            /**
             * @returns {Promise<void>}
             * @throws {Error}
             */
            onConfirm: async () => {
              await this.#api.deleteGlossaryEntry(campaignId, entry.id);
              await this.#refreshAfterGlossaryChange(campaignId);
            },
          });
        },
        /**
         * @returns {Promise<{sets: Array<object>}>}
         * @throws {Error}
         */
        onLoadWorldDefaults: () => this.#api.getWorldDefaultSets(),
        /**
         * @param {{id: string, term: string}} entry
         * @param {string | null} variantKey
         * @returns {void}
         */
        onRequestResetWorldDefault: (entry, variantKey) => {
          const campaignId = this.#activeCampaignId;
          if (campaignId === null) {
            return;
          }
          const copy = WorldsApp.#ResetWorldDefault;
          this.#confirmModal.open({
            title: copy.Title,
            message: `${copy.MessagePrefix}${entry.term}${copy.MessageSuffix}`,
            confirmLabel: copy.ConfirmLabel,
            busyLabel: copy.BusyLabel,
            /**
             * @returns {Promise<void>}
             * @throws {Error}
             */
            onConfirm: async () => {
              await this.#api.resetWorldDefaultEntry(campaignId, entry.id, { variantKey });
              this.#inspectorDrawer.closeGlossaryEditForm(entry.id);
              await this.#refreshAfterGlossaryChange(campaignId);
            },
          });
        },
        /**
         * @param {{text: string}} payload
         * @returns {Promise<object | null>}
         * @throws {Error}
         */
        onCreateHook: async (payload) => {
          const campaignId = this.#activeCampaignId;
          if (campaignId === null) {
            return null;
          }
          const created = await this.#api.createHook(campaignId, payload);
          await this.#syncCreatedHook(campaignId, created);
          return created;
        },
        /**
         * @param {string} hookId
         * @param {{text?: string, status?: string, consequence?: string}} patch
         * @returns {Promise<object | null>}
         * @throws {Error}
         */
        onUpdateHook: async (hookId, patch) => {
          const campaignId = this.#activeCampaignId;
          if (campaignId === null) {
            return null;
          }
          const updated = await this.#api.updateHook(campaignId, hookId, patch);
          await this.#syncUpdatedHook(campaignId, updated);
          return updated;
        },
        /**
         * @param {object} hook
         * @returns {void}
         */
        onRequestDeleteHook: (hook) => {
          const campaignId = this.#activeCampaignId;
          if (campaignId === null) {
            return;
          }
          this.#confirmModal.open({
            title: 'Delete story hook?',
            message: `Permanently delete story hook ${hook.code}?`,
            confirmLabel: 'Delete Hook',
            busyLabel: 'Deleting...',
            /**
             * @returns {Promise<void>}
             * @throws {Error}
             */
            onConfirm: async () => {
              await this.#api.deleteHook(campaignId, hook.id);
              this.#syncDeletedHook(campaignId, hook.id);
            },
          });
        },
        /**
         * @param {{encounterPublicOdds: number, encounterPrivateOdds: number, autoAdvanceClock: boolean, encounterConfig: object}} patch
         * @returns {Promise<void>}
         * @throws {Error}
         */
        onSaveEncounterConfig: async (patch) => {
          const campaign = this.#getActiveCampaign();
          if (campaign === null) {
            return;
          }
          const updated = await this.#api.updateCampaign(campaign.id, patch);
          this.#applyUpdatedCampaign(updated, { resetDraft: true });
        },
        /**
         * @param {{regionPrompt?: string, modelOverride?: string | null}} payload
         * @returns {Promise<object>}
         * @throws {Error}
         */
        onDeriveEncounterConfig: async ({ regionPrompt, modelOverride }) => {
          const campaign = this.#getActiveCampaign();
          if (campaign === null) {
            return {};
          }
          return await this.#api.generateCampaignEncounterConfig(campaign.id, {
            regionPrompt,
            modelOverride,
          });
        },
        /**
         * @param {{customPrompt?: string, modelOverride?: string | null}} payload
         * @returns {Promise<Array<object>>}
         * @throws {Error}
         */
        onGenerateEncounterNpcs: async ({ customPrompt, modelOverride }) => {
          const campaign = this.#getActiveCampaign();
          if (campaign === null) {
            return [];
          }
          return await this.#api.generateCampaignEncounterNpcs(campaign.id, {
            customPrompt,
            modelOverride,
          });
        },
        /**
         * @returns {Promise<void>}
         */
        onLoadEncounterNpcs: async () => {
          const campaignId = this.#activeCampaignId;
          if (campaignId === null) {
            return;
          }
          await this.#loadEncounterNpcs(campaignId);
        },
        /**
         * @param {{presence?: string | null, active?: boolean | null, after?: string | null}} [options]
         * @returns {Promise<void>}
         */
        onLoadMoreEncounterNpcs: async ({ presence = null, active = null, after = null } = {}) => {
          const campaignId = this.#activeCampaignId;
          if (campaignId === null) {
            return;
          }
          let resolvedPresence = presence;
          if (typeof resolvedPresence !== WorldsApp.#ValueType.String || resolvedPresence.length === WorldsApp.#Zero) {
            resolvedPresence = active === true
              ? WorldsApp.#NpcPresence.Active
              : WorldsApp.#NpcPresence.Departed;
          }
          const encSeq = this.#encountersLoadSeq;
          try {
            const page = await this.#api.listEncounterNpcs(campaignId, {
              presence: resolvedPresence,
              limit: WorldsApp.#EncountersPageSize,
              after,
            });
            if (this.#activeCampaignId !== campaignId || encSeq !== this.#encountersLoadSeq) {
              return;
            }
            if (resolvedPresence === WorldsApp.#NpcPresence.Active) {
              this.#inspectorDrawer.setEncounterNpcsPages({ activePage: page, appendActive: true });
            } else if (resolvedPresence === WorldsApp.#NpcPresence.Remote) {
              this.#inspectorDrawer.setEncounterNpcsPages({ remotePage: page, appendRemote: true });
            } else {
              this.#inspectorDrawer.setEncounterNpcsPages({ pastPage: page, appendPast: true });
            }
            if (
              (resolvedPresence === WorldsApp.#NpcPresence.Active || resolvedPresence === WorldsApp.#NpcPresence.Remote) &&
              Array.isArray(page.items) &&
              page.items.length > WorldsApp.#Zero
            ) {
              const existingIds = new Set(this.#activeEncounterNpcs.map((npc) => npc.id));
              const newItems = page.items.filter((npc) => !existingIds.has(npc.id));
              if (newItems.length > WorldsApp.#Zero) {
                this.#activeEncounterNpcs = [...this.#activeEncounterNpcs, ...newItems];
                this.#renderSceneRibbon();
                this.#syncComposerSuggestions();
              }
            }
          } catch (loadError) {
            if (this.#activeCampaignId === campaignId && encSeq === this.#encountersLoadSeq) {
              this.#inspectorDrawer.setEncountersError(ErrorText.of(loadError));
            }
          }
        },
        /**
         * @param {Record<string, string>} payload
         * @returns {Promise<object | null>}
         * @throws {Error}
         */
        onCreateEncounterNpc: async (payload) => {
          const campaignId = this.#activeCampaignId;
          if (campaignId === null) {
            return null;
          }
          const createdNpc = await this.#api.createEncounterNpc(campaignId, payload);
          if (this.#activeCampaignId === campaignId) {
            await this.#loadEncounterNpcs(campaignId);
          }
          return createdNpc;
        },
        /**
         * @param {string} npcId
         * @param {Record<string, unknown>} patch
         * @returns {Promise<void>}
         * @throws {Error}
         */
        onUpdateEncounterNpc: async (npcId, patch) => {
          const campaignId = this.#activeCampaignId;
          if (campaignId === null) {
            return;
          }
          await this.#api.updateEncounterNpc(campaignId, npcId, patch);
          if (this.#activeCampaignId === campaignId) {
            const npcRefreshTasks = [this.#loadEncounterNpcs(campaignId)];
            if (!this.#isSoloCampaign()) {
              npcRefreshTasks.push(
                this.#refreshItems(campaignId),
                this.#refreshRelationships(campaignId),
              );
            }
            await Promise.all(npcRefreshTasks);
          }
        },
        /**
         * @param {object} npc
         * @returns {void}
         */
        onRequestDeleteEncounterNpc: (npc) => {
          const campaignId = this.#activeCampaignId;
          if (campaignId === null) {
            return;
          }
          const label = typeof npc.name === 'string' && npc.name.trim().length > 0 ? npc.name.trim() : `@${npc.handle}`;
          this.#confirmModal.open({
            title: 'Delete encounter NPC?',
            message: `Permanently delete "${label}" (@${npc.handle})?`,
            confirmLabel: 'Delete NPC',
            busyLabel: 'Deleting...',
            /**
             * @returns {Promise<void>}
             * @throws {Error}
             */
            onConfirm: async () => {
              await this.#api.deleteEncounterNpc(campaignId, npc.id);
              if (this.#activeCampaignId === campaignId) {
                await this.#loadEncounterNpcs(campaignId);
              }
            },
          });
        },
      },
    });
  }

  #turnsNextCursor = null;
  #oldestTurnSeq = null;

  /**
   * @returns {void}
   */
  destroy() {
    this.#destroyed = true;
    this.#setMobileMenuOpen(false);
    this.#syncReminderKeydownListener(false);
    this.#storyReminderPanel?.destroy();
    this.#cancelGlobalBannerAutoDismiss();
    this.#composerBar.destroy();
    this.#inspectorDrawer.destroy();
    this.#chatView.destroy();
    this.#builderView?.destroy();
    this.#libraryView?.destroy();
    this.#campaignEditorView?.close();
    this.#characterEditorView?.destroy();
    this.#characterModal.close({ restoreFocus: false });
    this.#avatarEditorModal.close({ restoreFocus: false, runAfterClose: false });
    this.#sceneImageModal.close({ restoreFocus: false });
    if (this.#healthPollTimer !== null) {
      clearInterval(this.#healthPollTimer);
      this.#healthPollTimer = null;
    }
    if (
      this.#visibilityListener !== null &&
      typeof this.#documentRef?.removeEventListener === WorldsApp.#ValueType.Function
    ) {
      this.#documentRef.removeEventListener(
        WorldsApp.SyncUi.VisibilityChangeEvent,
        this.#visibilityListener,
      );
      this.#visibilityListener = null;
    }
    if (
      this.#resizeListener !== null &&
      typeof this.#windowRef?.removeEventListener === WorldsApp.#ValueType.Function
    ) {
      this.#windowRef.removeEventListener(WorldsApp.#Sidebar.ResizeEvent, this.#resizeListener);
      this.#resizeListener = null;
    }
  }

  /**
   * @param {boolean} open
   * @param {{restoreFocus?: boolean}} [options]
   * @returns {void}
   */
  #setMobileMenuOpen(open, { restoreFocus = false } = {}) {
    const nextOpen = Boolean(open);
    const wasOpen = this.#mobileMenuOpen;
    this.#mobileMenuOpen = nextOpen;
    if (this.#topBar !== null) {
      if (nextOpen) {
        this.#topBar.classList.add(WorldsApp.#MobileMenu.OpenClass);
      } else {
        this.#topBar.classList.remove(WorldsApp.#MobileMenu.OpenClass);
      }
    }
    if (this.#topBarMenuBtn !== null) {
      this.#topBarMenuBtn.setAttribute(
        WorldsApp.#MobileMenu.AriaExpandedAttr,
        nextOpen ? WorldsApp.#MobileMenu.TrueValue : WorldsApp.#MobileMenu.FalseValue,
      );
    }
    if (
      nextOpen &&
      this.#mobileMenuKeydownListener === null &&
      typeof this.#documentRef?.addEventListener === WorldsApp.#ValueType.Function
    ) {
      this.#mobileMenuKeydownListener = (event) => {
        if (
          event.key !== WorldsApp.#MobileMenu.EscapeKey ||
          event.defaultPrevented ||
          (this.#modalRoot?.children.length ?? WorldsApp.#Zero) > WorldsApp.#Zero ||
          this.#storyReminderPanel?.isOpen() === true ||
          this.#inspectorDrawer.isOpen() ||
          this.#chatView.isLightboxOpen()
        ) {
          return;
        }
        event.preventDefault();
        this.#setMobileMenuOpen(false, { restoreFocus: true });
      };
      this.#documentRef.addEventListener(
        WorldsApp.#MobileMenu.KeydownEvent,
        this.#mobileMenuKeydownListener,
      );
    } else if (!nextOpen && this.#mobileMenuKeydownListener !== null) {
      if (typeof this.#documentRef?.removeEventListener === WorldsApp.#ValueType.Function) {
        this.#documentRef.removeEventListener(
          WorldsApp.#MobileMenu.KeydownEvent,
          this.#mobileMenuKeydownListener,
        );
      }
      this.#mobileMenuKeydownListener = null;
    }
    if (nextOpen) {
      this.#sceneRibbon?.setMobileExpanded(false);
      this.#composerBar.setMobileToolsOpen(false);
    }
    if (nextOpen !== wasOpen) {
      this.#chatView.syncScrollIndicator();
    }
    if (restoreFocus) {
      this.#topBarMenuBtn?.focus?.();
    }
  }

  /**
   * @param {boolean} isOpen
   * @returns {void}
   */
  #syncReminderKeydownListener(isOpen) {
    if (
      isOpen &&
      this.#reminderKeydownListener === null &&
      typeof this.#documentRef?.addEventListener === WorldsApp.#ValueType.Function
    ) {
      this.#reminderKeydownListener = (event) => {
        if (
          event.key !== WorldsApp.#MobileMenu.EscapeKey ||
          event.defaultPrevented ||
          this.#storyReminderPanel?.isOpen() !== true ||
          (this.#modalRoot?.children.length ?? WorldsApp.#Zero) > WorldsApp.#Zero ||
          this.#chatView.isLightboxOpen() ||
          this.#documentRef?.querySelector?.(WorldsApp.#Reminder.ModalBackdropSelector) !== null
        ) {
          return;
        }
        event.preventDefault();
        this.#storyReminderPanel.setOpen(false);
      };
      this.#documentRef.addEventListener(
        WorldsApp.#MobileMenu.KeydownEvent,
        this.#reminderKeydownListener,
      );
    } else if (!isOpen && this.#reminderKeydownListener !== null) {
      if (typeof this.#documentRef?.removeEventListener === WorldsApp.#ValueType.Function) {
        this.#documentRef.removeEventListener(
          WorldsApp.#MobileMenu.KeydownEvent,
          this.#reminderKeydownListener,
        );
      }
      this.#reminderKeydownListener = null;
    }
  }

  /**
   * @param {{turnId: string, turnSeq: number | null, beatId: string | null, closeInspector?: boolean, closeReminderOnMobile?: boolean}} target
   * @returns {Promise<void>}
   * @throws {Error}
   */
  async #jumpToTurn({
    turnId,
    turnSeq,
    beatId,
    closeInspector = false,
    closeReminderOnMobile = false,
  }) {
    const campaignId = this.#activeCampaignId;
    const loadSeq = this.#campaignLoadSeq;
    if (campaignId === null) {
      return;
    }
    if (!this.#chatView.hasTurn(turnId)) {
      for (
        let loadedPages = WorldsApp.#FindingJump.Zero;
        loadedPages < WorldsApp.#FindingJump.MaxLoadPages &&
        this.#turnsNextCursor !== null &&
        !this.#chatView.hasTurn(turnId);
        loadedPages += WorldsApp.#FindingJump.One
      ) {
        if (turnSeq !== null && this.#oldestTurnSeq !== null && this.#oldestTurnSeq <= turnSeq) {
          break;
        }
        const loadedCount = await this.#loadEarlierTurnsPage();
        if (this.#activeCampaignId !== campaignId || this.#campaignLoadSeq !== loadSeq) {
          return;
        }
        if (loadedCount === WorldsApp.#FindingJump.Zero) {
          break;
        }
      }
    }
    const jumped = this.#chatView.scrollToTurn(turnId, { beatId });
    if (jumped) {
      if (closeInspector) {
        this.#inspectorDrawer.setOpen(false);
      }
      if (
        closeReminderOnMobile &&
        this.#windowRef?.matchMedia?.(WorldsApp.#Reminder.MobileMediaQuery)?.matches === true
      ) {
        this.#storyReminderPanel?.setOpen(false);
      }
    } else {
      this.#setGlobalBanner(
        turnSeq !== null
          ? `${WorldsApp.#FindingJump.EarlierNoticePrefix}${turnSeq}${WorldsApp.#FindingJump.EarlierNoticeSuffix}`
          : WorldsApp.#FindingJump.MissingTurnNotice,
        WorldsApp.#FindingJump.InfoLevel,
      );
    }
  }

  /**
   * @returns {Promise<void>}
   */
  async init() {
    this.#topBarMenuBtn?.addEventListener(WorldsApp.#MobileMenu.ClickEvent, () => {
      this.#setMobileMenuOpen(!this.#mobileMenuOpen);
    });

    this.#topBarBackBtn?.addEventListener(WorldsApp.#MobileMenu.ClickEvent, () => {
      this.#setMobileMenuOpen(false);
      const targetView = this.#activeWorkspaceView === WorldsApp.#WorkspaceView.CharacterEditor
        ? this.#characterEditorReturnView
        : WorldsApp.#WorkspaceView.Play;
      void this.#setWorkspaceView(targetView);
    });

    this.#campaignSelect.addEventListener('change', () => {
      this.#setMobileMenuOpen(false);
      const selectedId = this.#campaignSelect.value;
      if (selectedId && selectedId !== this.#activeCampaignId) {
        void this.selectCampaign(selectedId);
      }
    });

    this.#loadMoreCampaignsBtn.addEventListener('click', async () => {
      if (this.#loadingMoreCampaigns || this.#campaignsNextCursor === null) {
        return;
      }
      this.#loadingMoreCampaigns = true;
      this.#renderTopBar();
      try {
        await this.#appendNextCampaignPage();
      } catch (loadError) {
        this.#setGlobalBanner(ErrorText.of(loadError), 'danger');
      } finally {
        this.#loadingMoreCampaigns = false;
        this.#renderTopBar();
      }
    });

    this.#campaignBuilderBtn.addEventListener('click', () => {
      this.#setMobileMenuOpen(false);
      if (this.#builderView === null) {
        return;
      }
      const targetView = this.#activeWorkspaceView === WorldsApp.#WorkspaceView.Builder
        ? WorldsApp.#WorkspaceView.Play
        : WorldsApp.#WorkspaceView.Builder;
      void this.#setWorkspaceView(targetView);
    });

    this.#libraryViewBtn?.addEventListener(WorldsApp.#WorkspaceView.ClickEvent, () => {
      this.#setMobileMenuOpen(false);
      const targetView = this.#activeWorkspaceView === WorldsApp.#WorkspaceView.Library
        ? WorldsApp.#WorkspaceView.Play
        : WorldsApp.#WorkspaceView.Library;
      void this.#setWorkspaceView(targetView);
    });

    this.#editCampaignBtn.addEventListener('click', () => {
      if (this.#editCampaignBtn.disabled) {
        return;
      }
      this.#setMobileMenuOpen(false);
      if (this.#activeWorkspaceView === WorldsApp.#WorkspaceView.CampaignEditor) {
        void this.#setWorkspaceView(WorldsApp.#WorkspaceView.Play);
        return;
      }
      const campaign = this.#getActiveCampaign();
      if (campaign !== null) {
        void this.#setWorkspaceView(WorldsApp.#WorkspaceView.CampaignEditor, {
          campaign,
          settings: this.#settings,
          characters: this.#activeCharacters,
          loadProtocol: () => this.#api.getCampaignProtocol(campaign.id),
          loadDefaultProtocol: () => this.#api.getProtocolDefaults(),
          /**
           * @returns {Promise<{sets: Array<object>}>}
           */
          loadWorldDefaults: () => this.#api.getWorldDefaultSets(),
        });
      }
    });

    this.#approvalBannerReviewBtn.addEventListener('click', () => {
      this.#setMobileMenuOpen(false);
      /**
       * @returns {void}
       */
      const openBrainReview = () => {
        this.#ensureInspectorVisible();
        this.#inspectorDrawer.setTab(WorldsApp.#BrainTabId);
        this.#rootElement.querySelector(WorldsApp.#ApprovalNotice.BrainTabSelector)?.focus();
      };
      if (this.#activeWorkspaceView !== WorldsApp.#WorkspaceView.Play) {
        void this.#setWorkspaceView(WorldsApp.#WorkspaceView.Play, { onEnteredPlay: openBrainReview });
        return;
      }
      openBrainReview();
    });

    this.#themeToggleBtn?.addEventListener(WorldsApp.#Appearance.ClickEvent, () => {
      const nextTheme = this.#appearancePrefs.theme === AppearancePrefs.Theme.Dark
        ? AppearancePrefs.Theme.Light
        : AppearancePrefs.Theme.Dark;
      this.#appearancePrefs = AppearancePrefs.save(this.#storage, {
        ...this.#appearancePrefs,
        theme: nextTheme,
      });
      AppearancePrefs.applyToDocument(this.#documentRef, this.#appearancePrefs);
      this.#syncThemeToggleButton();
      this.#inspectorDrawer.setAppearancePrefs(this.#appearancePrefs);
    });

    this.#inspectorToggleBtn.addEventListener('click', () => {
      this.#setMobileMenuOpen(false);
      if (this.#activeWorkspaceView !== WorldsApp.#WorkspaceView.Play) {
        return;
      }
      if (this.#isDesktopViewport()) {
        this.#sidebarCollapsed = !this.#sidebarCollapsed;
        try {
          this.#windowRef?.localStorage?.setItem(
            WorldsApp.#Sidebar.StorageKey,
            this.#sidebarCollapsed ? WorldsApp.#Sidebar.TrueValue : WorldsApp.#Sidebar.FalseValue,
          );
        } catch {}
        this.#syncInspectorLayout();
      } else {
        this.#inspectorDrawer.setOpen(!this.#inspectorDrawer.isOpen());
      }
    });

    if (
      this.#resizeListener === null &&
      typeof this.#windowRef?.addEventListener === WorldsApp.#ValueType.Function
    ) {
      this.#resizeListener = () => {
        if (
          this.#mobileMenuOpen &&
          typeof this.#windowRef?.innerWidth === WorldsApp.#ValueType.Number &&
          this.#windowRef.innerWidth >= WorldsApp.#MobileMenu.MobileBreakpointPx
        ) {
          this.#setMobileMenuOpen(false);
        }
        this.#syncInspectorLayout();
        this.#chatView.syncScrollIndicator();
      };
      this.#windowRef.addEventListener(WorldsApp.#Sidebar.ResizeEvent, this.#resizeListener);
    }
    this.#syncInspectorLayout();

    this.#syncSaveBtn.addEventListener('click', async () => {
      if (this.#syncSaving || Boolean(this.#health?.sync?.saving)) {
        return;
      }
      this.#syncSaving = true;
      this.#renderTopBar();
      try {
        const result = await this.#api.saveSync();
        if (this.#health !== null) {
          const isSaved = result.saved === true;
          this.#health = {
            ...this.#health,
            sync: {
              ...(this.#health.sync ?? {}),
              status: result.status,
              mode: result.status === WorldsApp.SyncUi.Statuses.LocalOnly
                ? WorldsApp.SyncUi.Modes.LocalOnly
                : (this.#health.sync?.mode ?? WorldsApp.SyncUi.Modes.R2),
              unsavedChanges: false,
              saving: false,
              nextAutoSaveAt: null,
              warning: null,
              conflictBackupPath: null,
              head: result.head ?? this.#health.sync?.head ?? null,
              lastSavedAt: isSaved
                ? new Date().toISOString()
                : (this.#health.sync?.lastSavedAt ?? null),
            },
          };
        }
        this.#lastSyncBannerKey = null;
        const level = result.saved
          ? WorldsApp.SyncUi.BannerLevels.Success
          : WorldsApp.SyncUi.BannerLevels.Info;
        const message = result.message || (
          result.saved
            ? WorldsApp.SyncUi.DefaultSavedMessage
            : WorldsApp.SyncUi.DefaultStatusUpdatedMessage
        );
        this.#setGlobalBanner(message, level);
      } catch (syncError) {
        const errorMessage = ErrorText.of(syncError);
        if (syncError?.statusCode === WorldsApp.SyncUi.ConflictStatusCode && this.#health !== null) {
          this.#health = {
            ...this.#health,
            sync: {
              ...(this.#health.sync ?? {}),
              status: WorldsApp.SyncUi.Statuses.Conflict,
              saving: false,
              warning: errorMessage,
            },
          };
          this.#lastSyncBannerKey = `${WorldsApp.SyncUi.Statuses.Conflict}${WorldsApp.SyncUi.BannerKeySeparator}${errorMessage}`;
        }
        this.#setGlobalBanner(errorMessage, WorldsApp.SyncUi.BannerLevels.Danger);
      } finally {
        this.#syncSaving = false;
        this.#renderTopBar();
      }
    });

    this.#inspectorDrawer.render();
    this.#chatView.render();

    void this.#loadModels(false);

    try {
      const [health, settings, campaignsPage] = await Promise.all([
        this.#api.getHealth(),
        this.#api.getSettings(),
        this.#api.listCampaigns({ limit: 25 }),
      ]);
      if (this.#destroyed) {
        return;
      }
      this.#health = health;
      this.#settings = settings;
      this.#campaigns = [...(campaignsPage.items ?? [])];
      this.#campaignsTotal = Number.isInteger(campaignsPage.total) ? campaignsPage.total : this.#campaigns.length;
      this.#campaignsNextCursor = campaignsPage.nextCursor ?? null;

      this.#inspectorDrawer.setSettings(settings);
      this.#avatarEditorModal.setSettings(settings);
      this.#sceneImageModal.setSettings(settings);
      this.#renderTopBar();

      if (this.#health?.sync?.mode === WorldsApp.SyncUi.Modes.R2 && !this.#destroyed) {
        if (this.#healthPollTimer === null) {
          this.#healthPollTimer = setInterval(() => {
            if (this.#destroyed || this.#documentRef?.hidden || this.#healthRefreshing) {
              return;
            }
            void this.#refreshHealth({ silent: true });
          }, this.#healthPollIntervalMs);
          this.#healthPollTimer?.unref?.();
        }
        if (
          this.#visibilityListener === null &&
          typeof this.#documentRef?.addEventListener === WorldsApp.#ValueType.Function
        ) {
          this.#visibilityListener = () => {
            if (!this.#documentRef.hidden && !this.#destroyed && !this.#healthRefreshing) {
              void this.#refreshHealth({ silent: true });
            }
          };
          this.#documentRef.addEventListener(
            WorldsApp.SyncUi.VisibilityChangeEvent,
            this.#visibilityListener,
          );
        }
      }

      if (this.#campaigns.length > WorldsApp.#Zero) {
        let preferredId = null;
        try {
          const rawSearch = this.#windowRef?.location?.search;
          if (typeof rawSearch === WorldsApp.#ValueType.String && rawSearch.length > WorldsApp.#Zero) {
            const fromUrl = new URLSearchParams(rawSearch).get(WorldsApp.#CampaignPinning.QueryParam);
            if (typeof fromUrl === WorldsApp.#ValueType.String && fromUrl.trim().length > WorldsApp.#Zero) {
              preferredId = fromUrl.trim();
            }
          }
        } catch {}
        if (preferredId === null) {
          try {
            const fromStorage = this.#windowRef?.sessionStorage?.getItem(WorldsApp.#CampaignPinning.StorageKey);
            if (typeof fromStorage === WorldsApp.#ValueType.String && fromStorage.trim().length > WorldsApp.#Zero) {
              preferredId = fromStorage.trim();
            }
          } catch {}
        }
        let targetCampaignId = this.#campaigns[WorldsApp.#Zero].id;
        if (preferredId !== null) {
          if (!this.#campaigns.some((entry) => entry.id === preferredId) && this.#campaignsNextCursor !== null) {
            this.#loadingMoreCampaigns = true;
            this.#renderTopBar();
            try {
              while (
                this.#activeCampaignId === null
                && !this.#campaigns.some((entry) => entry.id === preferredId)
                && this.#campaignsNextCursor !== null
              ) {
                const previousCursor = this.#campaignsNextCursor;
                try {
                  await this.#appendNextCampaignPage();
                } catch (pageError) {
                  this.#setGlobalBanner(ErrorText.of(pageError), WorldsApp.#BannerLevel.Danger);
                  break;
                }
                if (this.#campaignsNextCursor === previousCursor) {
                  break;
                }
              }
            } finally {
              this.#loadingMoreCampaigns = false;
              this.#renderTopBar();
            }
          }
          if (this.#campaigns.some((entry) => entry.id === preferredId)) {
            targetCampaignId = preferredId;
          }
        }
        if (this.#activeCampaignId === null) {
          await this.selectCampaign(targetCampaignId);
        }
      } else {
        this.#writePinnedCampaignId(null);
        this.#chatView.setCampaignActive(false);
        this.#composerBar.setCampaignActive(false);
        this.#storyReminderPanel?.setCampaign(null);
        this.#inspectorDrawer.setCampaign(null);
      }
    } catch (bootError) {
      this.#setGlobalBanner(ErrorText.of(bootError), 'danger');
    }
  }

  /**
   * @returns {Promise<number>}
   * @throws {Error}
   */
  async #loadEarlierTurnsPage() {
    const campaignId = this.#activeCampaignId;
    const loadSeq = this.#campaignLoadSeq;
    const currentCursor = this.#turnsNextCursor === null ? null : (this.#oldestTurnSeq ?? this.#turnsNextCursor);
    if (campaignId === null || currentCursor === null) {
      return WorldsApp.#FindingJump.Zero;
    }
    this.#chatView.setLoadingEarlier(true);
    try {
      const page = await this.#api.listTurns(campaignId, {
        limit: WorldsApp.#FindingJump.PageLimit,
        beforeSeq: currentCursor,
      });
      if (this.#activeCampaignId !== campaignId || this.#campaignLoadSeq !== loadSeq) {
        return WorldsApp.#FindingJump.Zero;
      }
      this.#oldestTurnSeq = page.items.length > WorldsApp.#FindingJump.Zero
        ? Math.min(
          this.#oldestTurnSeq ?? page.items[WorldsApp.#FindingJump.Zero].seq,
          ...page.items.map((turn) => turn.seq),
        )
        : this.#oldestTurnSeq;
      this.#turnsNextCursor = page.nextCursor ?? null;
      this.#chatView.prependTurnsPage(page);
      return page.items.length;
    } catch (loadError) {
      if (this.#activeCampaignId !== campaignId || this.#campaignLoadSeq !== loadSeq) {
        return WorldsApp.#FindingJump.Zero;
      }
      this.#chatView.setLoadingEarlier(false);
      throw loadError;
    }
  }

  /**
   * @param {string} campaignId
   * @returns {Promise<void>}
   */
  async selectCampaign(campaignId) {
    this.#cancelCampaignLoads();
    this.#confirmModal.close();
    const loadSeq = this.#campaignLoadSeq;
    this.#activeCampaignId = campaignId;
    this.#activeCharacters = [];
    this.#activeEncounterNpcs = [];
    this.#activeHooks = [];
    this.#memorySection = 'subjects';
    this.#memoryQuery = '';
    const activeCampaign = this.#getActiveCampaign();
    this.#chatView.setCampaignType(
      activeCampaign !== null && this.#isSoloCampaign(activeCampaign)
        ? WorldsApp.#CampaignType.Solo
        : WorldsApp.#CampaignType.Ensemble,
    );
    this.#chatView.setCampaignActive(activeCampaign !== null);
    this.#composerBar.setCampaignActive(activeCampaign !== null);
    this.#composerBar.clearPreview();
    this.#composerBar.clearPlayerSuggestions();
    this.#composerBar.clearEventSuggestion();
    this.#composerBar.resetContinueOptions();
    this.#composerBar.setAlert(null);
    this.#syncComposerSuggestions();
    this.#storyReminderPanel?.setCampaign(activeCampaign?.id ?? null);
    this.#inspectorDrawer.setCampaign(activeCampaign, { resetDraft: true, skipEncounterLoad: true });
    this.#renderTopBar();

    if (activeCampaign === null) {
      return;
    }

    this.#writePinnedCampaignId(activeCampaign.id);

    const isSolo = this.#isSoloCampaign(activeCampaign);
    if (isSolo) {
      this.#openFindingsTotal = 0;
      this.#renderTopBar();
    } else {
      const runningRound = this.#brainRounds.get(campaignId);
      if (runningRound !== undefined) {
        this.#inspectorDrawer.setBrainRunning({ stopping: runningRound.stopping });
        for (const roundEvent of runningRound.events) {
          this.#inspectorDrawer.applyBrainRoundEvent(roundEvent);
        }
      }
    }

    const castSeqAtStart = this.#castRequestSeq;
    try {
      const [turnsPage, castPage, allActiveCast] = await Promise.all([
        this.#api.listTurns(campaignId, { limit: 50 }),
        this.#api.listCharacters(campaignId, { includeArchived: this.#castIncludeArchived, limit: 25 }),
        this.#loadAllActiveCharacters(campaignId),
      ]);
      if (loadSeq !== this.#campaignLoadSeq || this.#activeCampaignId !== campaignId) {
        return;
      }

      this.#turnsNextCursor = turnsPage.nextCursor ?? null;
      this.#oldestTurnSeq = turnsPage.items.length > 0
        ? Math.min(...turnsPage.items.map((turn) => turn.seq))
        : null;
      if (castSeqAtStart === this.#castRequestSeq) {
        this.#activeCharacters = allActiveCast;
        this.#chatView.setCharacters(allActiveCast);
        this.#inspectorDrawer.setSceneCast(allActiveCast.filter((character) => !character.archived));
        this.#inspectorDrawer.setCastPage(castPage, {
          includeArchived: this.#castIncludeArchived,
          query: this.#castQuery,
        });
        this.#renderSceneRibbon();
        this.#syncComposerSuggestions();
      }
      this.#chatView.setTurnsPage(turnsPage);

      if (isSolo) {
        await Promise.all([
          this.#loadEncounterNpcs(campaignId, { loadSeq }),
          this.#loadHooks(campaignId, { loadSeq }),
          this.#loadAllCampaignGlossary(campaignId, { loadSeq }),
        ]);
      } else {
        await Promise.all([
          this.#loadEncounterNpcs(campaignId, { loadSeq }),
          this.#loadHooks(campaignId, { loadSeq }),
          this.#loadAllCampaignGlossary(campaignId, { loadSeq }),
          this.#refreshFindings(campaignId, { loadSeq }),
          this.#refreshMemory(campaignId, { loadSeq }),
          this.#refreshItems(campaignId, { loadSeq }),
          this.#refreshRelationships(campaignId, { loadSeq }),
          this.#refreshRulings(campaignId, { loadSeq }),
          this.#inspectorDrawer.getActiveTab() === WorldsApp.#BrainTabId
            ? null
            : this.#readBrainCounts(campaignId).catch((countsError) => {
              this.#setGlobalBanner(
                ErrorText.of(countsError),
                WorldsApp.#BannerLevel.Danger,
              );
            }),
        ]);
        await this.#attachOrRefreshBookkeeping(campaignId, loadSeq, { refreshIfIdle: false });
      }
    } catch (loadError) {
      if (loadSeq !== this.#campaignLoadSeq || this.#activeCampaignId !== campaignId) {
        return;
      }
      if (castSeqAtStart === this.#castRequestSeq) {
        this.#inspectorDrawer.setSceneCastFailed();
      }
      this.#setGlobalBanner(ErrorText.of(loadError), 'danger');
    }
  }

  /**
   * @param {string} campaignId
   * @param {number} loadSeq
   * @param {{refreshIfIdle?: boolean, surfaceLastError?: boolean}} [options]
   * @returns {Promise<void>}
   */
  async #attachOrRefreshBookkeeping(
    campaignId,
    loadSeq,
    { refreshIfIdle = false, surfaceLastError = true } = {},
  ) {
    try {
      const bookkeepingStatus = await this.#api.getBookkeepingStatus(campaignId);
      if (loadSeq !== this.#campaignLoadSeq || this.#activeCampaignId !== campaignId) {
        return;
      }
      if (bookkeepingStatus?.pending === true) {
        this.#startBookkeepingPoll(campaignId, loadSeq);
        return;
      }
      if (!refreshIfIdle) {
        return;
      }
      await Promise.all([
        this.#refreshFindings(campaignId, { loadSeq }),
        this.#refreshMemory(campaignId, { loadSeq }),
        this.#refreshItems(campaignId, { loadSeq }),
        this.#refreshRelationships(campaignId, { loadSeq }),
        this.#refreshRulings(campaignId, { loadSeq }),
      ]);
      if (loadSeq !== this.#campaignLoadSeq || this.#activeCampaignId !== campaignId) {
        return;
      }
      this.#requestBrainRefresh(campaignId);
      if (
        surfaceLastError &&
        typeof bookkeepingStatus?.lastError === WorldsApp.#ValueType.String &&
        bookkeepingStatus.lastError.length > WorldsApp.#Zero
      ) {
        this.#composerBar.setAlert(bookkeepingStatus.lastError, { level: WorldsApp.#BannerLevel.Warning });
      }
    } catch {
    }
  }

  /**
   * @returns {void}
   */
  #stopBookkeepingPoll() {
    this.#bookkeepingPollToken += WorldsApp.#BrainCount.Step;
    if (this.#bookkeepingPollTimer !== null) {
      clearTimeout(this.#bookkeepingPollTimer);
      this.#bookkeepingPollTimer = null;
    }
  }

  /**
   * @param {string} campaignId
   * @param {number} loadSeq
   * @returns {void}
   */
  #startBookkeepingPoll(campaignId, loadSeq) {
    this.#stopBookkeepingPoll();
    const pollToken = this.#bookkeepingPollToken;

    /**
     * @returns {void}
     */
    const scheduleTick = () => {
      this.#bookkeepingPollTimer = setTimeout(async () => {
        this.#bookkeepingPollTimer = null;
        if (
          pollToken !== this.#bookkeepingPollToken ||
          this.#activeCampaignId !== campaignId ||
          loadSeq !== this.#campaignLoadSeq
        ) {
          return;
        }
        try {
          const status = await this.#api.getBookkeepingStatus(campaignId);
          if (
            pollToken !== this.#bookkeepingPollToken ||
            this.#activeCampaignId !== campaignId ||
            loadSeq !== this.#campaignLoadSeq
          ) {
            return;
          }
          if (status?.pending === true) {
            scheduleTick();
            return;
          }
          await Promise.all([
            this.#refreshFindings(campaignId, { loadSeq }),
            this.#refreshMemory(campaignId, { loadSeq }),
            this.#refreshItems(campaignId, { loadSeq }),
            this.#refreshRelationships(campaignId, { loadSeq }),
            this.#refreshRulings(campaignId, { loadSeq }),
          ]);
          if (
            pollToken !== this.#bookkeepingPollToken ||
            this.#activeCampaignId !== campaignId ||
            loadSeq !== this.#campaignLoadSeq
          ) {
            return;
          }
          this.#stopBookkeepingPoll();
          this.#requestBrainRefresh(campaignId);
          if (
            typeof status?.lastError === WorldsApp.#ValueType.String &&
            status.lastError.length > WorldsApp.#Zero
          ) {
            this.#composerBar.setAlert(status.lastError, { level: WorldsApp.#BannerLevel.Warning });
          }
        } catch {
          if (pollToken === this.#bookkeepingPollToken) {
            this.#stopBookkeepingPoll();
          }
        }
      }, this.#bookkeepingPollIntervalMs);
    };

    scheduleTick();
  }

  /**
   * @returns {void}
   */
  #cancelCampaignLoads() {
    this.#campaignLoadSeq += 1;
    this.#castRequestSeq += 1;
    this.#brainListSeq += 1;
    this.#stopBookkeepingPoll();
    this.#storeBrainStatus(null);
    if (this.#brainRefreshTimer !== null) {
      clearTimeout(this.#brainRefreshTimer);
      this.#brainRefreshTimer = null;
    }
    this.#glossaryLoadSeq += 1;
    this.#allGlossaryLoadSeq += WorldsApp.#One;
    this.#allCampaignGlossary = [];
    this.#allGlossaryLoadedCampaignId = null;
    this.#hooksLoadSeq += 1;
    this.#encountersLoadSeq += 1;
    this.#itemsRequestSeq += WorldsApp.#One;
    this.#relationshipsRequestSeq += WorldsApp.#One;
    this.#characterPopupRequestSeq += 1;
    this.#characterModal.close({ restoreFocus: false });
    this.#characterEditorView?.close();
    if (this.#activeWorkspaceView === WorldsApp.#WorkspaceView.CharacterEditor) {
      this.#characterEditorViewContainer?.classList.add(WorldsApp.#WorkspaceView.HiddenClass);
      this.#activeWorkspaceView = WorldsApp.#WorkspaceView.Play;
      this.#workspaceGrid?.classList.remove(WorldsApp.#WorkspaceView.HiddenClass);
    }
    this.#avatarEditorModal.close({ restoreFocus: false, runAfterClose: false });
    this.#sceneImageModal.close({ restoreFocus: false });
    if (this.#activeTurnController !== null) {
      const turnController = this.#activeTurnController;
      this.#activeTurnController = null;
      if (!turnController.signal.aborted) {
        turnController.abort();
      }
      if (this.#chatView.isRegeneratingBeat()) {
        this.#chatView.clearBeatRegenerating();
      }
      this.#chatView.clearStreaming();
      this.#composerBar.setStreaming(false);
      this.#storyReminderPanel?.setExternalBusy(false);
      this.#inspectorDrawer?.setExternalBusy(false);
      this.#composerBar.setPhase(null);
    }
    if (this.#castAbortController !== null) {
      this.#castAbortController.abort();
      this.#castAbortController = null;
    }
    this.#castQuery = '';
  }

  /**
   * @param {string} campaignId
   * @param {{loadSeq?: number | null}} [options]
   * @returns {Promise<Array<object>>}
   */
  async #loadAllCampaignGlossary(campaignId, { loadSeq = null } = {}) {
    if (
      typeof campaignId !== WorldsApp.#ValueType.String ||
      campaignId.length === WorldsApp.#Zero ||
      this.#activeCampaignId !== campaignId
    ) {
      return [];
    }
    this.#allGlossaryLoadSeq += WorldsApp.#One;
    const requestSeq = this.#allGlossaryLoadSeq;
    const collected = [];
    let afterCursor = null;
    try {
      while (true) {
        const page = await this.#api.listGlossary(campaignId, {
          limit: WorldsApp.#GlossaryFetchLimit,
          after: afterCursor,
        });
        if (
          this.#activeCampaignId !== campaignId ||
          requestSeq !== this.#allGlossaryLoadSeq ||
          (loadSeq !== null && loadSeq !== this.#campaignLoadSeq)
        ) {
          return [];
        }
        collected.push(...(page.items ?? []));
        if (page.nextCursor === null || page.nextCursor === undefined) {
          break;
        }
        afterCursor = page.nextCursor;
      }
      this.#allCampaignGlossary = collected;
      this.#allGlossaryLoadedCampaignId = campaignId;
      if (this.#characterEditorView?.isOpen()) {
        this.#characterEditorView.setGlossaryEntries(collected);
      }
      return collected;
    } catch (loadError) {
      if (
        this.#activeCampaignId === campaignId &&
        requestSeq === this.#allGlossaryLoadSeq &&
        (loadSeq === null || loadSeq === this.#campaignLoadSeq)
      ) {
        this.#setGlobalBanner(ErrorText.of(loadError), WorldsApp.#BannerLevel.Danger);
      }
      return [];
    }
  }

  /**
   * @param {string} campaignId
   * @returns {Promise<void>}
   * @throws {Error}
   */
  async #refreshAfterGlossaryChange(campaignId) {
    if (this.#activeCampaignId !== campaignId) {
      return;
    }
    await Promise.all([
      this.#loadGlossary(campaignId, {
        query: this.#inspectorDrawer.getGlossaryQuery(),
        category: this.#inspectorDrawer.getGlossaryCategory(),
      }),
      this.#loadAllCampaignGlossary(campaignId),
      this.#refreshCast({ includeArchived: this.#castIncludeArchived }),
    ]);
  }

  /**
   * @param {string} campaignId
   * @param {{signal?: AbortSignal | null}} [options]
   * @returns {Promise<Array<object>>}
   */
  async #loadAllActiveCharacters(campaignId, { signal = null } = {}) {
    const collected = [];
    let afterCursor = null;
    while (true) {
      const page = await this.#api.listCharacters(campaignId, {
        includeArchived: true,
        limit: 50,
        after: afterCursor,
        signal,
      });
      collected.push(...(page.items ?? []));
      if (page.nextCursor === null) {
        break;
      }
      afterCursor = page.nextCursor;
    }
    return collected;
  }

  /**
   * @returns {object | null}
   */
  #getActiveCampaign() {
    if (this.#activeCampaignId === null) {
      return null;
    }
    return this.#campaigns.find((entry) => entry.id === this.#activeCampaignId) ?? null;
  }

  /**
   * @param {object} updatedCampaign
   * @param {{resetDraft?: boolean, skipEncounterLoad?: boolean, forceSettingsHydrate?: boolean, forceProseDialsHydrate?: boolean}} [options]
   * @returns {void}
   */
  #applyUpdatedCampaign(
    updatedCampaign,
    {
      resetDraft = true,
      skipEncounterLoad = false,
      forceSettingsHydrate = false,
      forceProseDialsHydrate = false,
    } = {},
  ) {
    if (updatedCampaign === null || typeof updatedCampaign !== 'object') {
      return;
    }
    this.#campaigns = this.#campaigns.map((entry) => {
      return entry.id === updatedCampaign.id ? updatedCampaign : entry;
    });
    if (this.#activeCampaignId === updatedCampaign.id) {
      this.#inspectorDrawer.setCampaign(updatedCampaign, {
        resetDraft,
        skipEncounterLoad,
        forceSettingsHydrate,
        forceProseDialsHydrate,
      });
    }
    this.#renderTopBar();
  }

  /**
   * @returns {void}
   */
  #syncThemeToggleButton() {
    if (this.#themeToggleBtn === null) {
      return;
    }
    const isLight = this.#appearancePrefs.theme === AppearancePrefs.Theme.Light;
    this.#themeToggleBtn.textContent = isLight
      ? WorldsApp.#Appearance.DarkLabel
      : WorldsApp.#Appearance.LightLabel;
    this.#themeToggleBtn.setAttribute(
      WorldsApp.#Appearance.AriaPressedAttr,
      isLight ? WorldsApp.#Appearance.TrueValue : WorldsApp.#Appearance.FalseValue,
    );
    this.#themeToggleBtn.title = isLight
      ? WorldsApp.#Appearance.SwitchToDarkTitle
      : WorldsApp.#Appearance.SwitchToLightTitle;
  }

  /**
   * @param {string} view
   * @param {{tab?: string | null, templateId?: string | null, characterTemplateId?: string | null, draftId?: string | null, onEnteredPlay?: (() => void) | null}} [options]
   * @returns {Promise<void>}
   */
  async #setWorkspaceView(view, options = {}) {
    const viewSpec = WorldsApp.#WorkspaceView;
    if (this.#workspaceSwitchInFlight) {
      return;
    }
    if (view === this.#activeWorkspaceView) {
      if (view === viewSpec.Play && typeof options.onEnteredPlay === WorldsApp.#ValueType.Function) {
        options.onEnteredPlay();
      } else if (view === viewSpec.Library) {
        void this.#libraryView?.open(options);
      } else if (view === viewSpec.Builder) {
        void this.#builderView?.open(options);
      }
      return;
    }

    if (this.#activeWorkspaceView === viewSpec.Library) {
      if (this.#libraryView?.hasUnsavedChanges()) {
        this.#libraryView.requestDiscardIfDirty(() => {
          this.#libraryView?.close();
          this.#enterWorkspaceView(view, options);
        });
        return;
      }
      this.#libraryView?.close();
      this.#enterWorkspaceView(view, options);
      return;
    }

    if (this.#activeWorkspaceView === viewSpec.CampaignEditor) {
      if (this.#campaignEditorView !== null) {
        this.#campaignEditorView.requestDiscardIfDirty(() => {
          this.#campaignEditorView?.close();
          this.#enterWorkspaceView(view, options);
        });
        return;
      }
      this.#enterWorkspaceView(view, options);
      return;
    }

    if (this.#activeWorkspaceView === viewSpec.CharacterEditor) {
      if (this.#characterEditorView !== null) {
        this.#characterEditorView.requestDiscardIfDirty(async () => {
          this.#characterEditorView?.close();
          if (
            this.#characterEditorReturnView === viewSpec.Builder &&
            view !== viewSpec.Builder &&
            this.#builderView !== null
          ) {
            this.#workspaceSwitchInFlight = true;
            try {
              await this.#builderView.flushAndClose();
            } finally {
              this.#workspaceSwitchInFlight = false;
            }
            if (this.#destroyed) {
              return;
            }
          }
          if (
            this.#characterEditorReturnView === viewSpec.Library &&
            view !== viewSpec.Library
          ) {
            this.#libraryView?.close();
          }
          const isResumeReturn = view === this.#characterEditorReturnView &&
            (view === viewSpec.Builder || view === viewSpec.Library);
          this.#enterWorkspaceView(view, isResumeReturn ? { ...options, resume: true } : options);
        });
        return;
      }
      this.#enterWorkspaceView(view, options);
      return;
    }

    if (this.#activeWorkspaceView === viewSpec.Builder) {
      this.#workspaceSwitchInFlight = true;
      try {
        if (this.#builderView !== null) {
          await this.#builderView.flushAndClose();
        }
        if (this.#destroyed) {
          return;
        }
        this.#enterWorkspaceView(view, options);
      } finally {
        this.#workspaceSwitchInFlight = false;
      }
      return;
    }

    this.#enterWorkspaceView(view, options);
  }

  /**
   * @param {string} targetView
   * @param {{resume?: boolean, tab?: string | null, templateId?: string | null, characterTemplateId?: string | null, draftId?: string | null, onEnteredPlay?: (() => void) | null, campaign?: object | null, settings?: object | null, characters?: Array<object>, loadProtocol?: () => Promise<object>, loadDefaultProtocol?: (() => Promise<object>) | null, loadWorldDefaults?: (() => Promise<{sets: Array<object>}>) | null, sourceMode?: string, initialSection?: string, character?: object | null, castCharacters?: ReadonlyArray<object>, glossaryEntries?: ReadonlyArray<object>, presence?: string, showPresence?: boolean, bookHints?: Record<string, string> | null, modelCatalog?: object | null, modelCatalogLoading?: boolean, modelCatalogError?: string | null, onRefreshModels?: (() => Promise<void>) | null, onRelationshipsChanged?: (() => void) | null, draftTarget?: {kind: string, index: number | null, isNew: boolean}, characterDraft?: object | null, existingCast?: ReadonlyArray<object>, playerContext?: object | null, takenNames?: ReadonlyArray<string>, takenSlugs?: ReadonlyArray<string>, worldContext?: object | null, campaignTitle?: string, modelOverride?: string | null, template?: object | null, defaultRole?: string}} [options]
   * @returns {void}
   */
  #enterWorkspaceView(targetView, options = {}) {
    this.#setMobileMenuOpen(false);
    const { resume = false, ...viewOptions } = options;
    const viewSpec = WorldsApp.#WorkspaceView;
    if (targetView === viewSpec.Library) {
      this.#activeWorkspaceView = viewSpec.Library;
      this.#sceneImageModal.close({ restoreFocus: false });
      this.#storyReminderPanel?.setOpen(false);
      this.#inspectorDrawer.setOpen(false);
      this.#workspaceGrid?.classList.add(viewSpec.HiddenClass);
      this.#builderViewContainer?.classList.add(viewSpec.HiddenClass);
      this.#campaignEditorViewContainer?.classList.add(viewSpec.HiddenClass);
      this.#characterEditorViewContainer?.classList.add(viewSpec.HiddenClass);
      this.#libraryViewContainer?.classList.remove(viewSpec.HiddenClass);
      this.#renderTopBar();
      if (!resume) {
        void this.#libraryView?.open(viewOptions);
      }
      return;
    }

    if (targetView === viewSpec.Builder && this.#builderView !== null) {
      this.#activeWorkspaceView = viewSpec.Builder;
      this.#sceneImageModal.close({ restoreFocus: false });
      this.#storyReminderPanel?.setOpen(false);
      this.#inspectorDrawer.setOpen(false);
      this.#workspaceGrid?.classList.add(viewSpec.HiddenClass);
      this.#libraryViewContainer?.classList.add(viewSpec.HiddenClass);
      this.#campaignEditorViewContainer?.classList.add(viewSpec.HiddenClass);
      this.#characterEditorViewContainer?.classList.add(viewSpec.HiddenClass);
      this.#builderViewContainer?.classList.remove(viewSpec.HiddenClass);
      this.#renderTopBar();
      if (!resume) {
        void this.#builderView.open(viewOptions);
      }
      return;
    }

    if (targetView === viewSpec.CampaignEditor && this.#campaignEditorView !== null) {
      this.#activeWorkspaceView = viewSpec.CampaignEditor;
      this.#sceneImageModal.close({ restoreFocus: false });
      this.#storyReminderPanel?.setOpen(false);
      this.#inspectorDrawer.setOpen(false);
      this.#workspaceGrid?.classList.add(viewSpec.HiddenClass);
      this.#libraryViewContainer?.classList.add(viewSpec.HiddenClass);
      this.#builderViewContainer?.classList.add(viewSpec.HiddenClass);
      this.#characterEditorViewContainer?.classList.add(viewSpec.HiddenClass);
      this.#campaignEditorViewContainer?.classList.remove(viewSpec.HiddenClass);
      this.#campaignEditorView.open(viewOptions);
      this.#renderTopBar();
      return;
    }

    if (targetView === viewSpec.CharacterEditor && this.#characterEditorView !== null) {
      this.#activeWorkspaceView = viewSpec.CharacterEditor;
      this.#characterModal.close({ restoreFocus: false });
      this.#sceneImageModal.close({ restoreFocus: false });
      this.#storyReminderPanel?.setOpen(false);
      this.#inspectorDrawer.setOpen(false);
      this.#workspaceGrid?.classList.add(viewSpec.HiddenClass);
      this.#libraryViewContainer?.classList.add(viewSpec.HiddenClass);
      this.#builderViewContainer?.classList.add(viewSpec.HiddenClass);
      this.#campaignEditorViewContainer?.classList.add(viewSpec.HiddenClass);
      this.#characterEditorViewContainer?.classList.remove(viewSpec.HiddenClass);
      this.#characterEditorView.open(viewOptions);
      this.#renderTopBar();
      return;
    }

    this.#activeWorkspaceView = viewSpec.Play;
    this.#libraryViewContainer?.classList.add(viewSpec.HiddenClass);
    this.#builderViewContainer?.classList.add(viewSpec.HiddenClass);
    this.#campaignEditorViewContainer?.classList.add(viewSpec.HiddenClass);
    this.#characterEditorViewContainer?.classList.add(viewSpec.HiddenClass);
    this.#workspaceGrid?.classList.remove(viewSpec.HiddenClass);
    this.#syncInspectorLayout();
    this.#renderTopBar();
    if (typeof viewOptions.onEnteredPlay === WorldsApp.#ValueType.Function) {
      viewOptions.onEnteredPlay();
    }
  }

  /**
   * @param {object | null} activeCampaign
   * @returns {void}
   */
  #syncDocumentIdentity(activeCampaign) {
    const viewSpec = WorldsApp.#WorkspaceView;
    if (this.#activeWorkspaceView === viewSpec.Library || this.#activeWorkspaceView === viewSpec.Builder) {
      const workspaceTitle = this.#activeWorkspaceView === viewSpec.Builder
        ? viewSpec.BuilderTitle
        : viewSpec.LibraryTitle;
      if (
        this.#documentRef !== null &&
        (this.#lastDocumentTitle !== workspaceTitle || this.#documentRef.title !== workspaceTitle)
      ) {
        this.#documentRef.title = workspaceTitle;
        this.#lastDocumentTitle = workspaceTitle;
      }
      return;
    }
    if (this.#activeWorkspaceView === viewSpec.CampaignEditor) {
      const activeTitle = typeof activeCampaign?.title === WorldsApp.#ValueType.String
        ? activeCampaign.title.trim()
        : WorldsApp.#EmptyText;
      const editorTitle = activeTitle.length > WorldsApp.#Zero
        ? `${activeTitle}${viewSpec.EditCampaignTitleSuffix}`
        : viewSpec.EditCampaignFallbackTitle;
      if (
        this.#documentRef !== null &&
        (this.#lastDocumentTitle !== editorTitle || this.#documentRef.title !== editorTitle)
      ) {
        this.#documentRef.title = editorTitle;
        this.#lastDocumentTitle = editorTitle;
      }
      return;
    }
    if (this.#activeWorkspaceView === viewSpec.CharacterEditor) {
      const characterName = this.#characterEditorView?.getDisplayName() ?? WorldsApp.#EmptyText;
      const editorTitle = characterName.length > WorldsApp.#Zero
        ? `${characterName}${viewSpec.EditCharacterTitleSuffix}`
        : viewSpec.NewCharacterTitle;
      if (
        this.#documentRef !== null &&
        (this.#lastDocumentTitle !== editorTitle || this.#documentRef.title !== editorTitle)
      ) {
        this.#documentRef.title = editorTitle;
        this.#lastDocumentTitle = editorTitle;
      }
      return;
    }
    const nextTitle = CampaignIcon.resolveTitle(activeCampaign);
    const nextIconKey = JSON.stringify([
      typeof activeCampaign?.id === WorldsApp.#ValueType.String
        ? activeCampaign.id.trim()
        : WorldsApp.#EmptyText,
      typeof activeCampaign?.iconUrl === WorldsApp.#ValueType.String
        ? activeCampaign.iconUrl.trim()
        : WorldsApp.#EmptyText,
      this.#iconStyle,
    ]);
    if (nextTitle !== this.#lastDocumentTitle) {
      CampaignIcon.applyTitle(this.#documentRef, activeCampaign);
      this.#lastDocumentTitle = nextTitle;
    }
    if (nextIconKey !== this.#lastCampaignIconKey) {
      CampaignIcon.applyIcon({
        documentRef: this.#documentRef,
        windowRef: this.#windowRef,
        badgeElement: this.#campaignIconBadge,
        campaign: activeCampaign,
        style: this.#iconStyle,
      });
      this.#lastCampaignIconKey = nextIconKey;
    }
  }

  /**
   * @returns {void}
   */
  #renderTopBar() {
    const activeCampaign = this.#getActiveCampaign();
    this.#syncDocumentIdentity(activeCampaign);
    const viewSpec = WorldsApp.#WorkspaceView;
    const isTurnRunning = this.#activeTurnController !== null;
    const isPlayView = this.#activeWorkspaceView === viewSpec.Play;
    const isBuilderView = this.#activeWorkspaceView === viewSpec.Builder;
    const isLibraryView = this.#activeWorkspaceView === viewSpec.Library;
    const isCampaignEditorView = this.#activeWorkspaceView === viewSpec.CampaignEditor;

    const options = [];
    if (this.#campaigns.length === 0) {
      const emptyOption = this.#documentRef.createElement('option');
      emptyOption.value = '';
      emptyOption.textContent = 'No campaigns';
      options.push(emptyOption);
    } else {
      for (const campaign of this.#campaigns) {
        const option = this.#documentRef.createElement('option');
        option.value = campaign.id;
        option.textContent = campaign.title;
        options.push(option);
      }
    }
    this.#campaignSelect.replaceChildren(...options);
    this.#campaignSelect.value = activeCampaign?.id ?? '';
    this.#campaignSelect.disabled = isTurnRunning || !isPlayView || this.#campaigns.length === 0;

    if (this.#campaignsNextCursor !== null) {
      this.#loadMoreCampaignsBtn.className = this.#loadingMoreCampaigns
        ? 'btn btn-secondary btn-compact is-loading'
        : 'btn btn-secondary btn-compact';
      this.#loadMoreCampaignsBtn.disabled = this.#loadingMoreCampaigns || isTurnRunning || !isPlayView;
      this.#loadMoreCampaignsBtn.textContent = this.#loadingMoreCampaigns
        ? 'Loading...'
        : `More (${this.#campaigns.length}/${this.#campaignsTotal})`;
    } else {
      this.#loadMoreCampaignsBtn.className = 'btn btn-secondary btn-compact is-hidden';
      this.#loadMoreCampaignsBtn.disabled = !isPlayView;
    }

    this.#campaignBuilderBtn.disabled = isTurnRunning || (this.#builderView === null && !isPlayView);
    this.#campaignBuilderBtn.setAttribute(
      viewSpec.AriaPressedAttr,
      isBuilderView ? viewSpec.TrueValue : viewSpec.FalseValue,
    );
    this.#campaignBuilderBtn.className = isBuilderView
      ? viewSpec.LibraryBtnActiveClass
      : viewSpec.LibraryBtnInactiveClass;
    this.#campaignBuilderBtn.textContent = isBuilderView
      ? viewSpec.BackToPlayLabel
      : viewSpec.BuilderLabel;
    this.#editCampaignBtn.disabled = isTurnRunning || activeCampaign === null || (!isPlayView && !isCampaignEditorView);
    this.#editCampaignBtn.setAttribute(
      viewSpec.AriaPressedAttr,
      isCampaignEditorView ? viewSpec.TrueValue : viewSpec.FalseValue,
    );
    this.#editCampaignBtn.className = isCampaignEditorView
      ? viewSpec.LibraryBtnActiveClass
      : viewSpec.LibraryBtnInactiveClass;
    if (this.#topBar !== null) {
      if (!isPlayView) {
        this.#topBar.classList.add(WorldsApp.#MobileMenu.SecondaryViewClass);
      } else {
        this.#topBar.classList.remove(WorldsApp.#MobileMenu.SecondaryViewClass);
      }
    }
    if (this.#topBarBackBtn !== null) {
      this.#topBarBackBtn.className = isPlayView
        ? WorldsApp.#MobileMenu.BackBtnHiddenClass
        : WorldsApp.#MobileMenu.BackBtnVisibleClass;
      this.#topBarBackBtn.disabled = false;
      if (this.#activeWorkspaceView === viewSpec.CharacterEditor) {
        if (this.#characterEditorReturnView === viewSpec.Builder) {
          this.#topBarBackBtn.textContent = viewSpec.BackToBuilderLabel;
        } else if (this.#characterEditorReturnView === viewSpec.Library) {
          this.#topBarBackBtn.textContent = viewSpec.BackToLibraryLabel;
        } else {
          this.#topBarBackBtn.textContent = viewSpec.BackToPlayLabel;
        }
      } else {
        this.#topBarBackBtn.textContent = viewSpec.BackToPlayLabel;
      }
    }
    if (this.#inspectorToggleBtn !== null) {
      this.#inspectorToggleBtn.disabled = !isPlayView;
    }
    if (this.#libraryViewBtn !== null) {
      this.#libraryViewBtn.disabled = isTurnRunning;
      this.#libraryViewBtn.setAttribute(
        viewSpec.AriaPressedAttr,
        isLibraryView ? viewSpec.TrueValue : viewSpec.FalseValue,
      );
      this.#libraryViewBtn.className = isLibraryView
        ? viewSpec.LibraryBtnActiveClass
        : viewSpec.LibraryBtnInactiveClass;
      this.#libraryViewBtn.textContent = isLibraryView
        ? viewSpec.BackToPlayLabel
        : viewSpec.LibraryLabel;
    }

    this.#renderSceneRibbon();

    const totalUsd = Number(this.#health?.dailySpend?.totalUsd ?? 0);
    const unpricedCount = Number(this.#health?.dailySpend?.unpricedCount ?? 0);
    const formattedUsd = totalUsd === 0
      ? '$0.00'
      : totalUsd < 0.01
        ? `$${totalUsd.toFixed(4)}`
        : `$${totalUsd.toFixed(2)}`;
    const spendLabel = unpricedCount > 0 ? `${formattedUsd} (+${unpricedCount} unpriced)` : formattedUsd;
    const warnThreshold = this.#settings?.dailyWarnUsd;
    const overThreshold = typeof warnThreshold === 'number' && Number.isFinite(warnThreshold) && totalUsd >= warnThreshold;

    this.#spendBadge.textContent = spendLabel;
    this.#spendBadge.className = overThreshold ? 'status-pill is-warning' : 'status-pill';

    if (overThreshold) {
      const spendBannerKey = `${spendLabel}${WorldsApp.#SpendBanner.KeySeparator}${warnThreshold}`;
      if (this.#dismissedSpendBannerKey === spendBannerKey) {
        AlertBanner.populate({
          documentRef: this.#documentRef,
          container: this.#spendWarningBanner,
          message: null,
          baseClassName: AlertBanner.Css.AlertBanner,
        });
      } else {
        const spendMessage = `${WorldsApp.#SpendBanner.Prefix}${spendLabel}${WorldsApp.#SpendBanner.Middle}${warnThreshold.toFixed(WorldsApp.#Two)}${WorldsApp.#SpendBanner.Suffix}`;
        AlertBanner.populate({
          documentRef: this.#documentRef,
          container: this.#spendWarningBanner,
          message: spendMessage,
          baseClassName: AlertBanner.Css.AlertBanner,
          levelClass: AlertBanner.Css.IsWarning,
          onDismiss: () => {
            this.#dismissedSpendBannerKey = spendBannerKey;
            AlertBanner.populate({
              documentRef: this.#documentRef,
              container: this.#spendWarningBanner,
              message: null,
              baseClassName: AlertBanner.Css.AlertBanner,
            });
          },
        });
      }
    } else {
      this.#dismissedSpendBannerKey = null;
      AlertBanner.populate({
        documentRef: this.#documentRef,
        container: this.#spendWarningBanner,
        message: null,
        baseClassName: AlertBanner.Css.AlertBanner,
      });
    }

    const syncInfo = this.#health?.sync ?? null;
    const syncStatus = syncInfo?.status ?? WorldsApp.SyncUi.Statuses.LocalOnly;
    const syncMode = syncInfo?.mode ?? WorldsApp.SyncUi.Modes.LocalOnly;
    const isSaving =
      this.#syncSaving ||
      Boolean(syncInfo?.saving) ||
      syncStatus === WorldsApp.SyncUi.Statuses.Saving;
    const hasUnsavedChanges =
      Boolean(syncInfo?.unsavedChanges) ||
      syncStatus === WorldsApp.SyncUi.Statuses.Unsaved;
    const warningText = typeof syncInfo?.warning === WorldsApp.#ValueType.String
      ? syncInfo.warning.trim()
      : WorldsApp.#EmptyText;

    let syncText = WorldsApp.SyncUi.Labels.LocalOnly;
    let syncClass = WorldsApp.SyncUi.Classes.Pill;
    let syncTooltip = WorldsApp.SyncUi.Tooltips.LocalOnly;
    if (
      syncMode === WorldsApp.SyncUi.Modes.LocalOnly ||
      (syncMode === WorldsApp.SyncUi.Modes.Configured && syncStatus === WorldsApp.SyncUi.Statuses.LocalOnly)
    ) {
      syncText = WorldsApp.SyncUi.Labels.LocalOnly;
      syncClass = WorldsApp.SyncUi.Classes.Pill;
      syncTooltip = WorldsApp.SyncUi.Tooltips.LocalOnly;
    } else if (syncStatus === WorldsApp.SyncUi.Statuses.ForeignBucket) {
      syncText = WorldsApp.SyncUi.Labels.ForeignBucket;
      syncClass = WorldsApp.SyncUi.Classes.PillDanger;
      syncTooltip = warningText || WorldsApp.SyncUi.Tooltips.ForeignBucket;
    } else if (syncStatus === WorldsApp.SyncUi.Statuses.Conflict) {
      syncText = WorldsApp.SyncUi.Labels.Conflict;
      syncClass = WorldsApp.SyncUi.Classes.PillDanger;
      syncTooltip = warningText || WorldsApp.SyncUi.Tooltips.Conflict;
    } else if (isSaving) {
      syncText = WorldsApp.SyncUi.Labels.Saving;
      syncClass = WorldsApp.SyncUi.Classes.Pill;
      syncTooltip = WorldsApp.SyncUi.Tooltips.Saving;
    } else if (syncStatus === WorldsApp.SyncUi.Statuses.Error) {
      syncText = WorldsApp.SyncUi.Labels.Error;
      syncClass = WorldsApp.SyncUi.Classes.PillDanger;
      syncTooltip = warningText || WorldsApp.SyncUi.Tooltips.Error;
    } else if (syncStatus === WorldsApp.SyncUi.Statuses.ConflictBackedUp) {
      syncText = WorldsApp.SyncUi.Labels.ConflictBackedUp;
      syncClass = WorldsApp.SyncUi.Classes.PillWarning;
      syncTooltip = warningText || WorldsApp.SyncUi.Tooltips.ConflictBackedUp;
    } else if (syncStatus === WorldsApp.SyncUi.Statuses.Offline) {
      syncText = WorldsApp.SyncUi.Labels.Offline;
      syncClass = WorldsApp.SyncUi.Classes.PillWarning;
      syncTooltip = warningText || WorldsApp.SyncUi.Tooltips.Offline;
    } else if (hasUnsavedChanges) {
      syncText = WorldsApp.SyncUi.Labels.Unsaved;
      syncClass = WorldsApp.SyncUi.Classes.PillWarning;
      syncTooltip = syncInfo?.nextAutoSaveAt
        ? `${WorldsApp.SyncUi.Tooltips.UnsavedPrefix}${WorldsApp.SyncUi.Tooltips.NextAutoSavePrefix}${syncInfo.nextAutoSaveAt}${WorldsApp.SyncUi.Tooltips.NextAutoSaveSuffix}${WorldsApp.SyncUi.Tooltips.UnsavedSuffix}`
        : `${WorldsApp.SyncUi.Tooltips.UnsavedPrefix}${WorldsApp.SyncUi.Tooltips.UnsavedSuffix}`;
    } else if (WorldsApp.SyncUi.SyncedStatuses.includes(syncStatus)) {
      syncText = WorldsApp.SyncUi.Labels.Synced;
      syncClass = WorldsApp.SyncUi.Classes.PillSuccess;
      syncTooltip = syncInfo?.lastSavedAt
        ? `${WorldsApp.SyncUi.Tooltips.SyncedPrefix}${syncInfo.lastSavedAt}`
        : WorldsApp.SyncUi.Tooltips.SyncedReady;
    }
    this.#syncBadge.textContent = syncText;
    this.#syncBadge.className = syncClass;
    this.#syncBadge.title = syncTooltip;

    if (WorldsApp.SyncUi.BannerStatuses.includes(syncStatus) && warningText.length > WorldsApp.#Zero) {
      const bannerKey = `${syncStatus}${WorldsApp.SyncUi.BannerKeySeparator}${warningText}`;
      if (bannerKey !== this.#lastSyncBannerKey) {
        this.#lastSyncBannerKey = bannerKey;
        const bannerLevel = syncStatus === WorldsApp.SyncUi.Statuses.ConflictBackedUp
          ? WorldsApp.SyncUi.BannerLevels.Warning
          : WorldsApp.SyncUi.BannerLevels.Danger;
        this.#setGlobalBanner(warningText, bannerLevel);
      }
    } else if (!WorldsApp.SyncUi.BannerStatuses.includes(syncStatus)) {
      this.#lastSyncBannerKey = null;
    }

    this.#syncSaveBtn.disabled = isSaving || isTurnRunning;
    this.#syncSaveBtn.className = isSaving
      ? WorldsApp.SyncUi.Classes.SaveButtonLoading
      : WorldsApp.SyncUi.Classes.SaveButton;
    this.#syncSaveBtn.textContent = isSaving
      ? WorldsApp.SyncUi.Labels.Saving
      : WorldsApp.SyncUi.Labels.SaveToCloud;

    if (this.#openFindingsTotal > 0) {
      this.#findingsBadge.textContent = String(this.#openFindingsTotal);
      this.#findingsBadge.className = 'count-badge';
    } else {
      this.#findingsBadge.textContent = '0';
      this.#findingsBadge.className = 'count-badge is-hidden';
    }
  }

  /**
   * @param {string | null} message
   * @param {'info' | 'warning' | 'danger' | 'success'} [level]
   * @returns {void}
   */
  #setGlobalBanner(message, level = WorldsApp.SyncUi.BannerLevels.Info) {
    this.#cancelGlobalBannerAutoDismiss();
    if (typeof message !== WorldsApp.#ValueType.String || message.trim().length === WorldsApp.#Zero) {
      AlertBanner.populate({
        documentRef: this.#documentRef,
        container: this.#globalStatusBanner,
        message: null,
        baseClassName: AlertBanner.Css.AlertBanner,
      });
      return;
    }
    let levelClass = WorldsApp.#EmptyText;
    if (level === WorldsApp.SyncUi.BannerLevels.Warning) {
      levelClass = AlertBanner.Css.IsWarning;
    } else if (level === WorldsApp.SyncUi.BannerLevels.Danger) {
      levelClass = AlertBanner.Css.IsDanger;
    } else if (level === WorldsApp.SyncUi.BannerLevels.Success) {
      levelClass = AlertBanner.Css.IsSuccess;
    }
    AlertBanner.populate({
      documentRef: this.#documentRef,
      container: this.#globalStatusBanner,
      message,
      baseClassName: AlertBanner.Css.AlertBanner,
      levelClass,
      isAlertRole: level === WorldsApp.SyncUi.BannerLevels.Danger,
      onDismiss: () => {
        this.#setGlobalBanner(null);
      },
    });
    if (level === WorldsApp.SyncUi.BannerLevels.Success) {
      this.#globalBannerAutoDismissCancel = AlertBanner.scheduleAutoDismiss(() => {
        this.#globalBannerAutoDismissCancel = null;
        this.#setGlobalBanner(null);
      }, this.#successAutoDismissMs);
    }
  }

  /**
   * @returns {void}
   */
  #cancelGlobalBannerAutoDismiss() {
    if (this.#globalBannerAutoDismissCancel !== null) {
      this.#globalBannerAutoDismissCancel();
      this.#globalBannerAutoDismissCancel = null;
    }
  }

  /**
   * @param {{silent?: boolean}} [options]
   * @returns {Promise<void>}
   */
  async #refreshHealth(options = {}) {
    const { silent = false } = options ?? {};
    if (this.#healthRefreshing || this.#destroyed) {
      return;
    }
    this.#healthRefreshing = true;
    try {
      const nextHealth = await this.#api.getHealth();
      if (this.#destroyed) {
        return;
      }
      this.#health = nextHealth;
      this.#renderTopBar();
    } catch (healthError) {
      if (!silent && !this.#destroyed) {
        this.#setGlobalBanner(ErrorText.of(healthError), WorldsApp.SyncUi.BannerLevels.Warning);
      }
    } finally {
      this.#healthRefreshing = false;
    }
  }

  /**
   * @param {boolean} [refresh]
   * @returns {Promise<void>}
   */
  async #loadModels(refresh = false) {
    this.#modelLoadSeq += 1;
    const requestSeq = this.#modelLoadSeq;
    if (this.#modelAbortController !== null) {
      this.#modelAbortController.abort();
    }
    const controller = new AbortController();
    this.#modelAbortController = controller;

    this.#modelCatalogLoading = true;
    this.#modelCatalogError = '';
    this.#inspectorDrawer.setModelCatalogLoading(true);
    this.#characterEditorView?.setModelCatalogLoading(true);
    this.#avatarEditorModal.setCatalog(this.#modelCatalog, { loading: true });
    this.#sceneImageModal.setCatalog(this.#modelCatalog, { loading: true });

    try {
      const catalog = refresh
        ? await this.#api.refreshModels({ signal: controller.signal })
        : await this.#api.getModels({ signal: controller.signal });
      if (requestSeq !== this.#modelLoadSeq || controller.signal.aborted) {
        return;
      }
      this.#modelCatalog = catalog;
      this.#modelCatalogLoading = false;
      this.#modelCatalogError = '';
      this.#inspectorDrawer.setModelCatalog(catalog);
      this.#characterEditorView?.setModelCatalog(catalog);
      this.#avatarEditorModal.setCatalog(catalog, { loading: false });
      this.#sceneImageModal.setCatalog(catalog, { loading: false });
      this.#builderView?.setModelCatalog();
    } catch (loadError) {
      if (requestSeq !== this.#modelLoadSeq || controller.signal.aborted) {
        return;
      }
      const message = ErrorText.of(loadError);
      this.#modelCatalogLoading = false;
      this.#modelCatalogError = message;
      this.#inspectorDrawer.setModelCatalogError(message);
      this.#characterEditorView?.setModelCatalogError(message);
      this.#avatarEditorModal.setCatalog(this.#modelCatalog, { loading: false, errorMessage: message });
      this.#sceneImageModal.setCatalog(this.#modelCatalog, { loading: false, errorMessage: message });
    }
  }

  /**
   * @param {{existingImage?: object | null, triggerElement?: HTMLElement | null}} [options]
   * @returns {void}
   */
  #openSceneImageModal({ existingImage = null, triggerElement = null } = {}) {
    const activeCampaign = this.#getActiveCampaign();
    if (activeCampaign === null) {
      return;
    }
    const targetSceneNumber = Number.isInteger(existingImage?.sceneNumber)
      ? existingImage.sceneNumber
      : (Number.isInteger(activeCampaign.sceneState?.sceneNumber)
          ? activeCampaign.sceneState.sceneNumber
          : WorldsApp.#One);
    const previousSceneImage = this.#chatView.getLatestSceneImageForScene(targetSceneNumber, {
      beforeImage: existingImage,
    });
    this.#sceneImageModal.open({
      campaign: activeCampaign,
      characters: this.#activeCharacters,
      catalog: this.#modelCatalog,
      settings: this.#settings,
      existingImage,
      previousSceneImage,
      triggerElement,
    });
  }

  /**
   * @param {{includeArchived?: boolean, query?: string}} [options]
   * @returns {Promise<void>}
   * @throws {Error}
   */
  async #refreshCast({ includeArchived = this.#castIncludeArchived, query = this.#castQuery } = {}) {
    const campaignId = this.#activeCampaignId;
    if (campaignId === null) {
      return;
    }
    this.#castRequestSeq += 1;
    const requestSeq = this.#castRequestSeq;
    if (this.#castAbortController !== null) {
      this.#castAbortController.abort();
    }
    const controller = new AbortController();
    this.#castAbortController = controller;
    const { signal } = controller;

    /**
     * @returns {boolean}
     */
    const isStale = () => {
      return signal.aborted || requestSeq !== this.#castRequestSeq || this.#activeCampaignId !== campaignId;
    };

    let page;
    let allActiveCast;
    try {
      [page, allActiveCast] = await Promise.all([
        this.#api.listCharacters(campaignId, { includeArchived, limit: 25, query, signal }),
        this.#loadAllActiveCharacters(campaignId, { signal }),
      ]);
    } catch (refreshError) {
      if (isStale()) {
        return;
      }
      this.#inspectorDrawer.setSceneCastFailed();
      throw refreshError;
    }
    if (isStale()) {
      return;
    }
    this.#castIncludeArchived = includeArchived;
    this.#castQuery = query;
    this.#activeCharacters = allActiveCast;
    this.#chatView.setCharacters(allActiveCast);
    this.#inspectorDrawer.setSceneCast(allActiveCast.filter((character) => !character.archived));
    this.#inspectorDrawer.setCastPage(page, { includeArchived, query });
    this.#renderSceneRibbon();
    this.#syncComposerSuggestions();
    if (this.#characterModal.isOpen()) {
      for (const charEntry of allActiveCast) {
        this.#characterModal.updateCharacter(charEntry);
      }
    }
    if (this.#characterEditorView?.isOpen()) {
      const openCharId = this.#characterEditorView.getOpenCharacterId();
      const matchedChar = openCharId !== null
        ? allActiveCast.find((entry) => entry.id === openCharId) ?? null
        : null;
      this.#characterEditorView.updateLiveCharacter(matchedChar ?? {}, {
        castCharacters: allActiveCast,
        glossaryEntries: this.#allCampaignGlossary,
      });
    }
  }

  /**
   * @param {string} campaignId
   * @param {{section?: string, query?: string, after?: string | null, append?: boolean, loadSeq?: number | null}} [options]
   * @returns {Promise<void>}
   */
  async #refreshMemory(
    campaignId,
    { section = this.#memorySection, query = this.#memoryQuery, after = null, append = false, loadSeq = null } = {},
  ) {
    const campaign = this.#campaigns.find((entry) => entry.id === campaignId) ?? null;
    if (this.#activeCampaignId !== campaignId || this.#isSoloCampaign(campaign)) {
      return;
    }
    const page = await this.#api.getMemory(campaignId, {
      section,
      query,
      limit: 25,
      after,
    });
    const isStaleLoad = loadSeq !== null && loadSeq !== this.#campaignLoadSeq;
    const isLeftSection = section !== this.#memorySection || query !== this.#memoryQuery;
    if (this.#activeCampaignId !== campaignId || isStaleLoad || isLeftSection) {
      return;
    }
    this.#inspectorDrawer.setMemoryPage(page, { append });
  }

  /**
   * @param {string} campaignId
   * @param {{status?: string | null, holder?: string | null, query?: string | null, page?: number, pageSize?: number, loadSeq?: number | null}} [options]
   * @returns {Promise<void>}
   */
  async #refreshItems(campaignId, options = {}) {
    const campaign = this.#campaigns.find((entry) => entry.id === campaignId) ?? null;
    if (this.#activeCampaignId !== campaignId || this.#isSoloCampaign(campaign)) {
      return;
    }
    const { loadSeq = null, ...queryOverrides } = options;
    const currentParams = this.#inspectorDrawer.getItemsQueryParams();
    const requestParams = {
      status: queryOverrides.status !== undefined ? queryOverrides.status : currentParams.status,
      holder: queryOverrides.holder !== undefined ? queryOverrides.holder : currentParams.holder,
      query: queryOverrides.query !== undefined ? queryOverrides.query : currentParams.query,
      page: queryOverrides.page !== undefined ? queryOverrides.page : currentParams.page,
      pageSize: queryOverrides.pageSize !== undefined ? queryOverrides.pageSize : currentParams.pageSize,
    };
    this.#itemsRequestSeq += WorldsApp.#One;
    const requestSeq = this.#itemsRequestSeq;
    let page = await this.#api.listItems(campaignId, requestParams);
    const isStale = () => {
      const isStaleLoad = loadSeq !== null && loadSeq !== this.#campaignLoadSeq;
      return this.#activeCampaignId !== campaignId || isStaleLoad || requestSeq !== this.#itemsRequestSeq;
    };
    if (isStale()) {
      return;
    }
    if (
      Array.isArray(page.items) &&
      page.items.length === WorldsApp.#Zero &&
      Number.isInteger(page.total) &&
      page.total > WorldsApp.#Zero &&
      Number.isInteger(page.page) &&
      page.page > WorldsApp.#One
    ) {
      const effectivePageSize = Number.isInteger(page.pageSize) && page.pageSize > WorldsApp.#Zero
        ? page.pageSize
        : requestParams.pageSize;
      const clampedPage = Math.max(WorldsApp.#One, Math.ceil(page.total / effectivePageSize));
      if (clampedPage < page.page) {
        page = await this.#api.listItems(campaignId, { ...requestParams, page: clampedPage });
        if (isStale()) {
          return;
        }
      }
    }
    this.#inspectorDrawer.setItemsPage(page);
  }

  /**
   * @param {string} campaignId
   * @param {{query?: string | null, pactStatus?: string | null, page?: number, pactPage?: number | null, pageSize?: number, loadSeq?: number | null}} [options]
   * @returns {Promise<void>}
   */
  async #refreshRelationships(campaignId, options = {}) {
    const campaign = this.#campaigns.find((entry) => entry.id === campaignId) ?? null;
    if (this.#activeCampaignId !== campaignId || this.#isSoloCampaign(campaign)) {
      return;
    }
    const { loadSeq = null, ...queryOverrides } = options;
    const currentParams = this.#inspectorDrawer.getRelationshipsQueryParams();
    const requestParams = {
      query: queryOverrides.query !== undefined ? queryOverrides.query : currentParams.query,
      pactStatus: queryOverrides.pactStatus !== undefined ? queryOverrides.pactStatus : currentParams.pactStatus,
      page: queryOverrides.page !== undefined ? queryOverrides.page : currentParams.page,
      pactPage: queryOverrides.pactPage !== undefined ? queryOverrides.pactPage : currentParams.pactPage,
      pageSize: queryOverrides.pageSize !== undefined ? queryOverrides.pageSize : currentParams.pageSize,
    };
    this.#relationshipsRequestSeq += WorldsApp.#One;
    const requestSeq = this.#relationshipsRequestSeq;
    let data = await this.#api.listRelationships(campaignId, requestParams);
    const isStale = () => {
      const isStaleLoad = loadSeq !== null && loadSeq !== this.#campaignLoadSeq;
      return this.#activeCampaignId !== campaignId || isStaleLoad || requestSeq !== this.#relationshipsRequestSeq;
    };
    if (isStale()) {
      return;
    }
    const effectivePageSize = Number.isInteger(data.pageSize) && data.pageSize > WorldsApp.#Zero
      ? data.pageSize
      : requestParams.pageSize;
    const currentRelPage = Number.isInteger(data.page) ? data.page : requestParams.page;
    const currentPactPage = Number.isInteger(data.pactPage)
      ? data.pactPage
      : (requestParams.pactPage ?? WorldsApp.#One);
    const nextRelPage =
      Array.isArray(data.relationships) &&
      data.relationships.length === WorldsApp.#Zero &&
      Number.isInteger(data.relationshipsTotal) &&
      data.relationshipsTotal > WorldsApp.#Zero &&
      currentRelPage > WorldsApp.#One
        ? Math.max(WorldsApp.#One, Math.ceil(data.relationshipsTotal / effectivePageSize))
        : currentRelPage;
    const nextPactPage =
      Array.isArray(data.pacts) &&
      data.pacts.length === WorldsApp.#Zero &&
      Number.isInteger(data.pactsTotal) &&
      data.pactsTotal > WorldsApp.#Zero &&
      currentPactPage > WorldsApp.#One
        ? Math.max(WorldsApp.#One, Math.ceil(data.pactsTotal / effectivePageSize))
        : currentPactPage;
    if (nextRelPage < currentRelPage || nextPactPage < currentPactPage) {
      data = await this.#api.listRelationships(campaignId, {
        ...requestParams,
        page: nextRelPage,
        pactPage: nextPactPage,
      });
      if (isStale()) {
        return;
      }
    }
    this.#inspectorDrawer.setRelationshipsData(data);
  }

  /**
   * @param {string} campaignId
   * @param {{after?: string | null, append?: boolean, loadSeq?: number | null}} [options]
   * @returns {Promise<void>}
   */
  async #refreshFindings(campaignId, { after = null, append = false, loadSeq = null } = {}) {
    const campaign = this.#campaigns.find((entry) => entry.id === campaignId) ?? null;
    if (this.#activeCampaignId !== campaignId || this.#isSoloCampaign(campaign)) {
      return;
    }
    const page = await this.#api.listFindings(campaignId, {
      status: 'open',
      limit: 25,
      after,
    });
    if (this.#activeCampaignId !== campaignId || (loadSeq !== null && loadSeq !== this.#campaignLoadSeq)) {
      return;
    }
    this.#openFindingsTotal = Number.isInteger(page.total) ? page.total : (page.items?.length ?? 0);
    this.#inspectorDrawer.setFindingsPage(page, { append });
    this.#renderTopBar();
  }

  /**
   * @param {string} campaignId
   * @param {{after?: string | null, append?: boolean, loadSeq?: number | null}} [options]
   * @returns {Promise<void>}
   */
  async #refreshRulings(campaignId, { after = null, append = false, loadSeq = null } = {}) {
    const campaign = this.#campaigns.find((entry) => entry.id === campaignId) ?? null;
    if (this.#activeCampaignId !== campaignId || this.#isSoloCampaign(campaign)) {
      return;
    }
    const page = await this.#api.getMemory(campaignId, {
      section: 'rulings',
      limit: 25,
      after,
    });
    if (this.#activeCampaignId !== campaignId || (loadSeq !== null && loadSeq !== this.#campaignLoadSeq)) {
      return;
    }
    this.#inspectorDrawer.setRulingsPage(page, { append });
  }

  /**
   * @param {string} campaignId
   * @returns {void}
   */
  #requestBrainRefresh(campaignId) {
    if (this.#activeCampaignId !== campaignId || this.#isSoloCampaign()) {
      return;
    }
    if (this.#brainRefreshTimer !== null) {
      clearTimeout(this.#brainRefreshTimer);
    }
    this.#brainRefreshTimer = setTimeout(() => {
      this.#brainRefreshTimer = null;
      void this.#refreshBrain(campaignId);
    }, this.#brainRefreshDebounceMs);
  }

  /**
   * @param {{rows: number, complete: boolean}} shownList
   * @returns {number}
   */
  static #wantedListRows({ rows, complete }) {
    return complete ? Math.max(rows, WorldsApp.#BrainPageSize) : rows;
  }

  /**
   * @param {number} wanted
   * @param {(options: {limit: number, after: string | null}) => Promise<{items: Array<object>, total: number, nextCursor: string | null}>} readPage
   * @returns {Promise<{items: Array<object>, total: number, nextCursor: string | null}>}
   */
  async #readBrainRows(wanted, readPage) {
    const items = [];
    let after = null;
    let page;
    do {
      page = await readPage({ limit: Math.min(wanted - items.length, WorldsApp.#BrainRequestLimit), after });
      items.push(...page.items);
      after = page.nextCursor;
    } while (items.length < wanted && after !== null);
    return { items, total: page.total, nextCursor: page.nextCursor };
  }

  /**
   * @param {string} campaignId
   * @returns {Promise<void>}
   */
  async #refreshBrain(campaignId) {
    if (this.#inspectorDrawer.getActiveTab() !== WorldsApp.#BrainTabId) {
      try {
        await this.#readBrainCounts(campaignId);
      } catch (countsError) {
        this.#setGlobalBanner(
          ErrorText.of(countsError),
          WorldsApp.#BannerLevel.Warning,
        );
      }
      return;
    }
    this.#brainListSeq += 1;
    const listSeq = this.#brainListSeq;
    const shown = this.#inspectorDrawer.getBrainShownRows();
    const charactersWanted = Math.max(shown.characters, WorldsApp.#BrainPageSize);
    const proposalsWanted = WorldsApp.#wantedListRows(shown.proposals);
    const reviewWanted = WorldsApp.#wantedListRows(shown.review);
    this.#inspectorDrawer.setBrainListsRefreshing(true);
    try {
      const [status, charactersPage, proposalsPage, reviewPage] = await Promise.all([
        this.#api.getBrainStatus(campaignId),
        this.#readBrainRows(charactersWanted, (options) => this.#api.listBrainCharacters(campaignId, options)),
        proposalsWanted > WorldsApp.#Zero
          ? this.#readBrainRows(proposalsWanted, (options) => this.#api.listBrainProposals(campaignId, options))
          : null,
        reviewWanted > WorldsApp.#Zero
          ? this.#readBrainRows(reviewWanted, (options) => this.#api.listBrainReview(campaignId, options))
          : null,
      ]);
      if (this.#activeCampaignId !== campaignId || this.#brainListSeq !== listSeq) {
        return;
      }
      this.#storeBrainStatus(status);
      this.#inspectorDrawer.setBrainStatus(status);
      this.#inspectorDrawer.setBrainCharactersPage(charactersPage);
      if (proposalsPage !== null) {
        this.#inspectorDrawer.mergeBrainProposalsRefresh(proposalsPage);
      }
      if (reviewPage !== null) {
        this.#inspectorDrawer.mergeBrainReviewRefresh(reviewPage);
      }
    } catch (refreshError) {
      if (this.#activeCampaignId === campaignId && this.#brainListSeq === listSeq) {
        this.#inspectorDrawer.setBrainError(
          ErrorText.of(refreshError),
        );
      }
    } finally {
      this.#inspectorDrawer.setBrainListsRefreshing(false);
    }
  }

  /**
   * @param {{pending: number, needsReview: number} | null} status
   * @returns {void}
   */
  #storeBrainStatus(status) {
    this.#brainStatus = status;
    const waiting = status === null ? WorldsApp.#Zero : status.pending + status.needsReview;
    if (waiting === WorldsApp.#Zero) {
      this.#approvalBannerText.textContent = WorldsApp.#EmptyText;
      this.#approvalBanner.className = WorldsApp.#ApprovalNotice.HiddenClass;
      return;
    }
    this.#approvalBannerText.textContent = waiting === WorldsApp.#ApprovalNotice.SingularCount
      ? WorldsApp.#ApprovalNotice.SingularText
      : `${WorldsApp.#ApprovalNotice.PluralPrefix}${waiting}${WorldsApp.#ApprovalNotice.PluralSuffix}`;
    this.#approvalBanner.className = WorldsApp.#ApprovalNotice.ShownClass;
  }

  /**
   * @param {string} campaignId
   * @returns {Promise<void>}
   * @throws {Error}
   */
  async #readBrainCounts(campaignId) {
    this.#brainListSeq += 1;
    const listSeq = this.#brainListSeq;
    try {
      const status = await this.#api.getBrainStatus(campaignId);
      if (this.#activeCampaignId !== campaignId || this.#brainListSeq !== listSeq) {
        return;
      }
      this.#storeBrainStatus(status);
      this.#inspectorDrawer.setBrainWaitingCounts({ pending: status.pending, needsReview: status.needsReview });
    } catch (countsError) {
      if (this.#activeCampaignId === campaignId && this.#brainListSeq === listSeq) {
        throw countsError;
      }
    }
  }

  /**
   * @param {object | undefined} sceneState
   * @param {Array<object> | undefined} encounterNpcs
   * @param {Array<object> | undefined} [hooks]
   * @returns {void}
   */
  #applyTurnState(sceneState, encounterNpcs, hooks = null) {
    const activeCampaign = this.#getActiveCampaign();
    if (activeCampaign !== null && sceneState) {
      this.#applyUpdatedCampaign({ ...activeCampaign, sceneState });
    }
    if (Array.isArray(encounterNpcs)) {
      this.#activeEncounterNpcs = encounterNpcs;
      this.#inspectorDrawer.applyLiveEncounterNpcs(encounterNpcs);
      this.#renderSceneRibbon();
      this.#syncComposerSuggestions();
    }
    if (Array.isArray(hooks)) {
      this.#activeHooks = hooks;
      this.#inspectorDrawer.applyLiveHooks(hooks);
    }
  }

  /**
   * @returns {void}
   */
  #renderSceneRibbon() {
    const activeCampaign = this.#getActiveCampaign();
    const isEndingActiveFlashback =
      activeCampaign !== null && this.#endingFlashbackCampaignId === activeCampaign.id;
    if (this.#sceneRibbon !== null) {
      this.#sceneRibbon.setState({
        campaign: activeCampaign,
        characters: this.#activeCharacters,
        encounterNpcs: this.#activeEncounterNpcs,
        endingFlashback: isEndingActiveFlashback,
        busy: this.#activeTurnController !== null,
      });
    }
    this.#composerBar.setFlashbackContext({
      campaign: activeCampaign,
      characters: this.#activeCharacters,
      activeEncounterNpcs: this.#activeEncounterNpcs,
    });
    this.#composerBar.setFlashbackBusy(isEndingActiveFlashback);
    this.#chatView.setSceneContext({
      sceneState: activeCampaign?.sceneState ?? null,
      encounterNpcs: this.#activeEncounterNpcs,
    });
  }

  /**
   * @returns {boolean}
   */
  #isDesktopViewport() {
    const width = this.#windowRef?.innerWidth;
    return typeof width === WorldsApp.#ValueType.Number &&
      Number.isFinite(width) &&
      width >= WorldsApp.#Sidebar.DesktopMinWidth;
  }

  /**
   * @returns {void}
   */
  #syncInspectorLayout() {
    const isDesktop = this.#isDesktopViewport();
    if (isDesktop) {
      this.#workspaceGrid?.classList.toggle(WorldsApp.#Sidebar.CollapsedClass, this.#sidebarCollapsed);
      if (this.#drawerElement !== null) {
        this.#drawerElement.inert = this.#sidebarCollapsed;
      }
      this.#inspectorToggleBtn?.setAttribute(
        WorldsApp.#Sidebar.AriaExpanded,
        this.#sidebarCollapsed ? WorldsApp.#Sidebar.FalseValue : WorldsApp.#Sidebar.TrueValue,
      );
    } else {
      this.#workspaceGrid?.classList.remove(WorldsApp.#Sidebar.CollapsedClass);
      const isDrawerOpen = this.#inspectorDrawer.isOpen();
      if (this.#drawerElement !== null) {
        this.#drawerElement.inert = !isDrawerOpen;
      }
      this.#inspectorToggleBtn?.setAttribute(
        WorldsApp.#Sidebar.AriaExpanded,
        isDrawerOpen ? WorldsApp.#Sidebar.TrueValue : WorldsApp.#Sidebar.FalseValue,
      );
    }
    this.#chatView?.syncScrollIndicator();
  }

  /**
   * @returns {void}
   */
  #ensureInspectorVisible() {
    if (this.#isDesktopViewport()) {
      if (this.#sidebarCollapsed) {
        this.#sidebarCollapsed = false;
        try {
          this.#windowRef?.localStorage?.setItem(WorldsApp.#Sidebar.StorageKey, WorldsApp.#Sidebar.FalseValue);
        } catch {}
        this.#syncInspectorLayout();
      }
    } else {
      this.#inspectorDrawer.setOpen(true);
    }
  }

  /**
   * @param {string} characterId
   * @param {string} mode
   * @returns {Promise<void>}
   * @throws {Error}
   */
  async #setCharacterPresence(characterId, mode) {
    const campaign = this.#getActiveCampaign();
    if (campaign === null) {
      return;
    }
    const currentState = campaign.sceneState;
    const presentIds = (currentState.presentIds ?? []).filter((entryId) => entryId !== characterId);
    const remoteIds = (currentState.remoteIds ?? []).filter((entryId) => entryId !== characterId);
    if (mode === WorldsApp.#Presence.Present) {
      presentIds.push(characterId);
    } else if (mode === WorldsApp.#Presence.Remote) {
      remoteIds.push(characterId);
    }
    const updated = await this.#api.updateCampaign(campaign.id, {
      sceneState: {
        ...currentState,
        presentIds,
        remoteIds,
      },
    });
    this.#applyUpdatedCampaign(updated, { resetDraft: false });
    const matched = this.#activeCharacters.find((entry) => entry.id === characterId) ?? { id: characterId };
    if (this.#characterModal.isOpen()) {
      this.#characterModal.updateCharacter(matched, { presence: mode });
    }
    if (this.#characterEditorView?.isOpen()) {
      this.#characterEditorView.updateLiveCharacter(matched, { presence: mode });
    }
  }

  /**
   * @param {string} characterId
   * @returns {string}
   */
  #characterPresence(characterId) {
    const campaign = this.#getActiveCampaign();
    if (campaign === null) {
      return WorldsApp.#Presence.Absent;
    }
    const presentIds = Array.isArray(campaign.sceneState?.presentIds) ? campaign.sceneState.presentIds : [];
    const remoteIds = Array.isArray(campaign.sceneState?.remoteIds) ? campaign.sceneState.remoteIds : [];
    if (presentIds.includes(characterId)) {
      return WorldsApp.#Presence.Present;
    }
    if (remoteIds.includes(characterId)) {
      return WorldsApp.#Presence.Remote;
    }
    return WorldsApp.#Presence.Absent;
  }

  /**
   * @param {object} campaign
   * @param {object} character
   * @returns {boolean}
   */
  #showCharacterPresence(campaign, character) {
    return campaign.campaignType === WorldsApp.#CampaignType.Ensemble && character.archived !== true;
  }

  /**
   * @param {{character?: object | null, initialSection?: string}} [options]
   * @returns {void}
   */
  #openCharacterEditorPlay({ character = null, initialSection = CharacterEditorView.Section.Basics } = {}) {
    const campaign = this.#getActiveCampaign();
    if (campaign === null || this.#characterEditorView === null) {
      return;
    }
    this.#characterEditorReturnView = WorldsApp.#WorkspaceView.Play;
    this.#enterWorkspaceView(WorldsApp.#WorkspaceView.CharacterEditor, {
      sourceMode: CharacterEditorView.Mode.Play,
      initialSection,
      campaign,
      character,
      castCharacters: this.#activeCharacters,
      glossaryEntries: this.#allCampaignGlossary,
      presence: character !== null ? this.#characterPresence(character.id) : WorldsApp.#Presence.Absent,
      showPresence: character !== null ? this.#showCharacterPresence(campaign, character) : false,
      bookHints: character?.bookHints ?? null,
      modelCatalog: this.#modelCatalog,
      modelCatalogLoading: this.#modelCatalogLoading,
      modelCatalogError: this.#modelCatalogError,
      onRefreshModels: () => this.#loadModels(true),
      onRelationshipsChanged: () => {
        const campaignId = this.#activeCampaignId;
        if (campaignId !== null) {
          void this.#refreshRelationships(campaignId);
          this.#requestBrainRefresh(campaignId);
        }
      },
    });
    if (this.#allGlossaryLoadedCampaignId !== campaign.id) {
      void this.#loadAllCampaignGlossary(campaign.id);
    }
  }

  /**
   * @param {string} characterId
   * @param {HTMLElement | null} [triggerElement]
   * @param {{throwOnError?: boolean, directToEditor?: boolean}} [options]
   * @returns {Promise<void>}
   * @throws {Error}
   */
  async #openCharacterPopup(characterId, triggerElement = null, { throwOnError = false, directToEditor = false } = {}) {
    const campaignId = this.#activeCampaignId;
    if (
      campaignId === null ||
      typeof characterId !== WorldsApp.#ValueType.String ||
      characterId.length === WorldsApp.#Zero
    ) {
      return;
    }
    this.#characterPopupRequestSeq += WorldsApp.#One;
    const requestSeq = this.#characterPopupRequestSeq;
    try {
      const needsGlossary = this.#allGlossaryLoadedCampaignId !== campaignId;
      const [fullCharacter] = await Promise.all([
        this.#api.getCharacter(campaignId, characterId),
        needsGlossary ? this.#loadAllCampaignGlossary(campaignId) : Promise.resolve(this.#allCampaignGlossary),
      ]);
      if (this.#activeCampaignId !== campaignId || requestSeq !== this.#characterPopupRequestSeq) {
        return;
      }
      const campaign = this.#getActiveCampaign();
      if (campaign === null) {
        return;
      }
      if (directToEditor && this.#characterEditorView !== null) {
        this.#openCharacterEditorPlay({
          character: fullCharacter,
          initialSection: CharacterEditorView.Section.Basics,
        });
        return;
      }
      this.#characterModal.open({
        character: fullCharacter,
        campaignId,
        presence: this.#characterPresence(characterId),
        showPresence: this.#showCharacterPresence(campaign, fullCharacter),
        triggerElement,
      });
    } catch (loadError) {
      if (this.#activeCampaignId === campaignId && requestSeq === this.#characterPopupRequestSeq) {
        if (throwOnError) {
          throw loadError;
        }
        this.#setGlobalBanner(ErrorText.of(loadError), WorldsApp.#BannerLevel.Danger);
      }
    }
  }

  /**
   * @param {object} updatedCharacter
   * @returns {void}
   */
  #applyUpdatedCharacter(updatedCharacter) {
    if (
      updatedCharacter === null ||
      typeof updatedCharacter !== WorldsApp.#ValueType.Object ||
      typeof updatedCharacter.id !== WorldsApp.#ValueType.String
    ) {
      return;
    }
    const exists = this.#activeCharacters.some((entry) => entry.id === updatedCharacter.id);
    this.#activeCharacters = exists
      ? this.#activeCharacters.map((entry) => (entry.id === updatedCharacter.id ? updatedCharacter : entry))
      : [...this.#activeCharacters, updatedCharacter];
    this.#chatView.setCharacters(this.#activeCharacters);
    this.#inspectorDrawer.updateCharacter(updatedCharacter);
    this.#renderSceneRibbon();
    this.#syncComposerSuggestions();
    if (this.#characterModal.isOpen()) {
      this.#characterModal.updateCharacter(updatedCharacter);
    }
    if (this.#characterEditorView?.isOpen()) {
      this.#characterEditorView.updateLiveCharacter(updatedCharacter, {
        castCharacters: this.#activeCharacters,
      });
    }
  }

  /**
   * @param {string} campaignId
   * @param {() => Promise<object>} readPage
   * @param {(page: object) => void} showPage
   * @returns {Promise<void>}
   */
  async #readMoreBrainRows(campaignId, readPage, showPage) {
    const listSeq = this.#brainListSeq;
    try {
      const page = await readPage();
      if (this.#activeCampaignId !== campaignId || this.#brainListSeq !== listSeq) {
        return;
      }
      showPage(page);
    } catch (moreError) {
      if (this.#activeCampaignId === campaignId && this.#brainListSeq === listSeq) {
        this.#inspectorDrawer.setBrainError(ErrorText.of(moreError));
      }
    }
  }

  /**
   * @param {(campaignId: string) => Promise<object>} sendAction
   * @param {Array<string>} countFields
   * @returns {Promise<object>}
   * @throws {Error}
   */
  async #actOnBrainRow(sendAction, countFields) {
    const campaignId = this.#activeCampaignId;
    const answer = await sendAction(campaignId);
    if (this.#activeCampaignId !== campaignId) {
      return answer;
    }
    const lowered = { ...this.#brainStatus };
    for (const countField of countFields) {
      lowered[countField] -= WorldsApp.#BrainCount.Step;
    }
    this.#storeBrainStatus(lowered);
    this.#inspectorDrawer.setBrainWaitingCounts({ pending: lowered.pending, needsReview: lowered.needsReview });
    this.#brainListSeq += 1;
    this.#requestBrainRefresh(campaignId);
    return answer;
  }

  /**
   * @param {string} campaignId
   * @returns {Promise<void>}
   */
  async #loadBrain(campaignId) {
    const campaign = this.#campaigns.find((entry) => entry.id === campaignId) ?? null;
    if (this.#isSoloCampaign(campaign)) {
      return;
    }
    this.#brainListSeq += 1;
    const listSeq = this.#brainListSeq;
    try {
      const [status, charactersPage, proposalsPage, reviewPage] = await Promise.all([
        this.#api.getBrainStatus(campaignId),
        this.#api.listBrainCharacters(campaignId, { limit: WorldsApp.#BrainPageSize }),
        this.#api.listBrainProposals(campaignId, { limit: WorldsApp.#BrainPageSize }),
        this.#api.listBrainReview(campaignId, { limit: WorldsApp.#BrainPageSize }),
      ]);
      if (this.#activeCampaignId !== campaignId || this.#brainListSeq !== listSeq) {
        return;
      }
      this.#storeBrainStatus(status);
      this.#inspectorDrawer.setBrainStatus(status);
      this.#inspectorDrawer.setBrainCharactersPage(charactersPage);
      this.#inspectorDrawer.setBrainProposalsPage(proposalsPage, { append: false });
      this.#inspectorDrawer.setBrainReviewPage(reviewPage, { append: false });
    } catch (loadError) {
      if (this.#activeCampaignId === campaignId && this.#brainListSeq === listSeq) {
        this.#inspectorDrawer.setBrainError(ErrorText.of(loadError));
      }
    }
  }

  /**
   * @param {string} campaignId
   * @param {{query?: string, category?: string | null, after?: string | null, append?: boolean, loadSeq?: number | null}} [options]
   * @returns {Promise<void>}
   */
  async #loadGlossary(campaignId, { query = '', category = null, after = null, append = false, loadSeq = null } = {}) {
    this.#glossaryLoadSeq += 1;
    const glossarySeq = this.#glossaryLoadSeq;
    if (!append) {
      this.#inspectorDrawer.setGlossaryLoading(true);
    }
    try {
      const page = await this.#api.listGlossary(campaignId, {
        query,
        category,
        limit: WorldsApp.#GlossaryPageSize,
        after,
      });
      if (
        this.#activeCampaignId !== campaignId ||
        glossarySeq !== this.#glossaryLoadSeq ||
        (loadSeq !== null && loadSeq !== this.#campaignLoadSeq)
      ) {
        return;
      }
      this.#inspectorDrawer.setGlossaryPage(page, { append, query, category });
    } catch (loadError) {
      if (
        this.#activeCampaignId === campaignId &&
        glossarySeq === this.#glossaryLoadSeq &&
        (loadSeq === null || loadSeq === this.#campaignLoadSeq)
      ) {
        this.#inspectorDrawer.setGlossaryError(ErrorText.of(loadError));
      }
    }
  }

  /**
   * @param {string} campaignId
   * @param {{loadSeq?: number | null}} [options]
   * @returns {Promise<void>}
   */
  async #loadHooks(campaignId, { loadSeq = null } = {}) {
    this.#hooksLoadSeq += 1;
    const hooksSeq = this.#hooksLoadSeq;
    this.#inspectorDrawer.setHooksLoading(true);
    try {
      const result = await this.#api.listHooks(campaignId);
      if (
        this.#activeCampaignId !== campaignId ||
        hooksSeq !== this.#hooksLoadSeq ||
        (loadSeq !== null && loadSeq !== this.#campaignLoadSeq)
      ) {
        return;
      }
      const items = Array.isArray(result?.items) ? result.items : [];
      this.#activeHooks = items;
      this.#inspectorDrawer.setHooks(items);
    } catch (loadError) {
      if (
        this.#activeCampaignId === campaignId &&
        hooksSeq === this.#hooksLoadSeq &&
        (loadSeq === null || loadSeq === this.#campaignLoadSeq)
      ) {
        this.#inspectorDrawer.setHooksError(ErrorText.of(loadError));
      }
    }
  }

  /**
   * @param {string} campaignId
   * @param {object | null | undefined} created
   * @returns {Promise<void>}
   */
  async #syncCreatedHook(campaignId, created) {
    if (this.#activeCampaignId !== campaignId) {
      return;
    }
    if (created !== null && typeof created === 'object' && typeof created.id === 'string') {
      this.#activeHooks = [...this.#activeHooks, created];
      this.#inspectorDrawer.applyLiveHooks(this.#activeHooks);
      return;
    }
    await this.#loadHooks(campaignId);
  }

  /**
   * @param {string} campaignId
   * @param {object | null | undefined} updated
   * @returns {Promise<void>}
   */
  async #syncUpdatedHook(campaignId, updated) {
    if (this.#activeCampaignId !== campaignId) {
      return;
    }
    if (updated !== null && typeof updated === 'object' && typeof updated.id === 'string') {
      this.#activeHooks = this.#activeHooks.map((item) => (item.id === updated.id ? updated : item));
      this.#inspectorDrawer.applyLiveHooks(this.#activeHooks);
      return;
    }
    await this.#loadHooks(campaignId);
  }

  /**
   * @param {string} campaignId
   * @param {string} hookId
   * @returns {void}
   */
  #syncDeletedHook(campaignId, hookId) {
    if (this.#activeCampaignId !== campaignId) {
      return;
    }
    this.#activeHooks = this.#activeHooks.filter((item) => item.id !== hookId);
    this.#inspectorDrawer.applyLiveHooks(this.#activeHooks);
  }

  /**
   * @param {string} campaignId
   * @param {{loadSeq?: number | null}} [options]
   * @returns {Promise<void>}
   */
  async #loadEncounterNpcs(campaignId, { loadSeq = null } = {}) {
    this.#encountersLoadSeq += WorldsApp.#One;
    const encSeq = this.#encountersLoadSeq;
    /**
     * @returns {boolean}
     */
    const isStaleEncounterLoad = () => {
      return (
        this.#activeCampaignId !== campaignId ||
        encSeq !== this.#encountersLoadSeq ||
        (loadSeq !== null && loadSeq !== this.#campaignLoadSeq)
      );
    };
    this.#inspectorDrawer.setEncountersLoading({ active: true, remote: true, past: true });
    try {
      const [activePage, remotePage, pastPage] = await Promise.all([
        this.#api.listEncounterNpcs(campaignId, {
          presence: WorldsApp.#NpcPresence.Active,
          limit: WorldsApp.#EncountersPageSize,
        }),
        this.#api.listEncounterNpcs(campaignId, {
          presence: WorldsApp.#NpcPresence.Remote,
          limit: WorldsApp.#EncountersPageSize,
        }),
        this.#api.listEncounterNpcs(campaignId, {
          presence: WorldsApp.#NpcPresence.Departed,
          limit: WorldsApp.#EncountersPageSize,
        }),
      ]);
      if (isStaleEncounterLoad()) {
        return;
      }
      this.#inspectorDrawer.setEncounterNpcsPages({ activePage, remotePage, pastPage });
      const allLiveNpcs = [];
      const seenLiveIds = new Set();
      const liveBuckets = [
        [WorldsApp.#NpcPresence.Active, activePage],
        [WorldsApp.#NpcPresence.Remote, remotePage],
      ];
      for (const [presence, initialPage] of liveBuckets) {
        const initialItems = Array.isArray(initialPage.items) ? initialPage.items : [];
        for (const npc of initialItems) {
          if (npc !== null && typeof npc === 'object' && !seenLiveIds.has(npc.id)) {
            seenLiveIds.add(npc.id);
            allLiveNpcs.push(npc);
          }
        }
        let nextCursor = initialPage.nextCursor ?? null;
        while (nextCursor !== null) {
          const extraPage = await this.#api.listEncounterNpcs(campaignId, {
            presence,
            limit: WorldsApp.#EncountersPageSize,
            after: nextCursor,
          });
          if (isStaleEncounterLoad()) {
            return;
          }
          if (Array.isArray(extraPage.items)) {
            for (const npc of extraPage.items) {
              if (npc !== null && typeof npc === 'object' && !seenLiveIds.has(npc.id)) {
                seenLiveIds.add(npc.id);
                allLiveNpcs.push(npc);
              }
            }
          }
          nextCursor = extraPage.nextCursor ?? null;
        }
      }
      this.#activeEncounterNpcs = allLiveNpcs;
      this.#inspectorDrawer.setLiveActiveEncounterNpcs(allLiveNpcs);
      this.#renderSceneRibbon();
      this.#syncComposerSuggestions();
    } catch (loadError) {
      if (!isStaleEncounterLoad()) {
        this.#inspectorDrawer.setEncountersError(ErrorText.of(loadError));
      }
    }
  }

  /**
   * @returns {Promise<void>}
   * @throws {Error}
   */
  async #appendNextCampaignPage() {
    const nextPage = await this.#api.listCampaigns({
      limit: WorldsApp.#CampaignPinning.ListLimit,
      after: this.#campaignsNextCursor,
    });
    const existingIds = new Set(this.#campaigns.map((entry) => entry.id));
    const appended = (nextPage.items ?? []).filter((entry) => !existingIds.has(entry.id));
    this.#campaigns = [...this.#campaigns, ...appended];
    this.#campaignsTotal = Number.isInteger(nextPage.total) ? nextPage.total : this.#campaigns.length;
    this.#campaignsNextCursor = nextPage.nextCursor ?? null;
  }

  /**
   * @param {string | null} campaignId
   * @returns {void}
   */
  #writePinnedCampaignId(campaignId) {
    if (this.#windowRef === null) {
      return;
    }
    try {
      const storage = this.#windowRef.sessionStorage ?? null;
      if (storage !== null) {
        if (campaignId !== null) {
          storage.setItem(WorldsApp.#CampaignPinning.StorageKey, campaignId);
        } else {
          storage.removeItem(WorldsApp.#CampaignPinning.StorageKey);
        }
      }
    } catch {}
    try {
      const locationRef = this.#windowRef.location ?? null;
      const historyRef = this.#windowRef.history ?? null;
      if (locationRef !== null && historyRef !== null && typeof historyRef.replaceState === WorldsApp.#ValueType.Function) {
        const params = new URLSearchParams(
          typeof locationRef.search === WorldsApp.#ValueType.String ? locationRef.search : WorldsApp.#EmptyText,
        );
        if (campaignId !== null) {
          params.set(WorldsApp.#CampaignPinning.QueryParam, campaignId);
        } else {
          params.delete(WorldsApp.#CampaignPinning.QueryParam);
        }
        const queryText = params.toString();
        const pathname = typeof locationRef.pathname === WorldsApp.#ValueType.String
          ? locationRef.pathname
          : WorldsApp.#EmptyText;
        const hashText = typeof locationRef.hash === WorldsApp.#ValueType.String
          ? locationRef.hash
          : WorldsApp.#EmptyText;
        const nextUrl = `${pathname}${queryText ? `${WorldsApp.#CampaignPinning.QueryPrefix}${queryText}` : WorldsApp.#EmptyText}${hashText}`;
        historyRef.replaceState(historyRef.state ?? null, WorldsApp.#EmptyText, nextUrl);
      }
    } catch {}
  }

  /**
   * @param {object | null} [campaign]
   * @returns {boolean}
   */
  #isSoloCampaign(campaign = this.#getActiveCampaign()) {
    return campaign !== null && campaign.campaignType === WorldsApp.#CampaignType.Solo;
  }

  /**
   * @returns {void}
   */
  #syncComposerSuggestions() {
    if (this.#activeCampaignId === null) {
      this.#composerBar.setCastSuggestions([]);
      return;
    }

    const entries = [{
      label: WorldsApp.#Suggestion.NarratorLabel,
      prefix: WorldsApp.#Suggestion.NarratorPrefix,
    }];
    const seenNames = new Set([WorldsApp.#Suggestion.NarratorFolded]);

    for (const character of this.#activeCharacters) {
      if (character === null || typeof character !== 'object' || character.archived === true) {
        continue;
      }
      const trimmedName = typeof character.name === 'string' ? character.name.trim() : WorldsApp.#EmptyText;
      if (trimmedName.length === WorldsApp.#Zero) {
        continue;
      }
      const foldedName = trimmedName.toLowerCase();
      if (seenNames.has(foldedName)) {
        continue;
      }
      seenNames.add(foldedName);
      entries.push({
        label: `${WorldsApp.#Suggestion.AtPrefix}${trimmedName}`,
        prefix: `${WorldsApp.#Suggestion.AtPrefix}${trimmedName}${WorldsApp.#Suggestion.ColonSpace}`,
      });
    }

    for (const npc of this.#activeEncounterNpcs) {
      if (npc === null || typeof npc !== 'object') {
        continue;
      }
      const isLiveNpc =
        npc.presence === WorldsApp.#NpcPresence.Active ||
        npc.presence === WorldsApp.#NpcPresence.Remote ||
        (npc.presence === undefined && npc.active === true);
      if (!isLiveNpc) {
        continue;
      }
      const npcName = typeof npc.name === 'string' ? npc.name.trim() : WorldsApp.#EmptyText;
      const npcHandle = typeof npc.handle === 'string' ? npc.handle.trim() : WorldsApp.#EmptyText;
      const npcLabel = npcName.length > WorldsApp.#Zero ? npcName : npcHandle;
      if (npcLabel.length === WorldsApp.#Zero) {
        continue;
      }
      const foldedNpc = npcLabel.toLowerCase();
      if (seenNames.has(foldedNpc)) {
        continue;
      }
      seenNames.add(foldedNpc);
      entries.push({
        label: `${WorldsApp.#Suggestion.AtPrefix}${npcLabel}`,
        prefix: `${WorldsApp.#Suggestion.AtPrefix}${npcLabel}${WorldsApp.#Suggestion.ColonSpace}`,
      });
    }

    this.#composerBar.setCastSuggestions(entries);
  }

  /**
   * @param {string} beatId
   * @returns {Promise<void>}
   */
  async regenerateBeat(beatId) {
    const campaign = this.#getActiveCampaign();
    if (
      campaign === null ||
      this.#activeTurnController !== null ||
      this.#endingFlashbackCampaignId === campaign.id ||
      this.#chatView.isBusy()
    ) {
      return;
    }
    const target = this.#chatView.getRegenerableBeatTarget(beatId);
    if (target === null) {
      return;
    }
    await this.#runSseStreamLifecycle({
      campaignId: campaign.id,
      initialPhase: WorldsApp.#TurnPhaseBanner.Regenerating,
      startView: () => {
        this.#chatView.startBeatRegenerating(target.turnId, target.beatId, {
          speakerName: target.speakerName,
          isNarratorSegment: target.isNarratorSegment,
          replacingBeatIds: target.replacingBeatIds,
        });
      },
      runStream: async ({ onEvent, signal }) => {
        await this.#api.regenerateBeat(campaign.id, beatId, { onEvent, signal });
      },
      onPhase: (phaseLabel) => {
        if (phaseLabel !== null) {
          this.#chatView.updateBeatRegeneratingPhase(phaseLabel);
        }
      },
      onBeatDelta: (data) => {
        this.#chatView.appendBeatRegeneratingDelta(data);
      },
      onBeatReset: () => {
        this.#chatView.resetBeatRegenerating();
      },
      onCommitted: (data) => {
        this.#storyReminderPanel?.invalidateTurnQuote(target.turnId);
        if (data?.assistantTurn) {
          this.#chatView.commitBeatRegenerating(data.assistantTurn);
        } else {
          this.#chatView.clearBeatRegenerating();
        }
      },
      onClearView: () => {
        if (this.#chatView.isRegeneratingBeat()) {
          this.#chatView.clearBeatRegenerating();
        }
      },
      stoppedMessage: WorldsApp.#TurnAlert.BeatStopped,
      postCommitStoppedMessage: WorldsApp.#TurnAlert.BeatPostCommitStopped,
    });
  }

  /**
   * @param {{text?: string, mode?: 'normal' | 'narrator' | 'encounter', oocNudge?: string | null, continueScene?: boolean, includePlayer?: boolean, regenerating?: boolean}} options
   * @returns {Promise<void>}
   */
  async #executeSseTurn({
    text = WorldsApp.#EmptyText,
    mode = WorldsApp.#TurnMode.Normal,
    oocNudge = null,
    continueScene = false,
    includePlayer = false,
    regenerating = false,
  }) {
    const campaign = this.#getActiveCampaign();
    if (
      campaign === null ||
      this.#activeTurnController !== null ||
      this.#endingFlashbackCampaignId === campaign.id ||
      this.#chatView.isBusy()
    ) {
      return;
    }

    const campaignId = campaign.id;
    const playerCharacter = campaign.playerCharacterId
      ? this.#activeCharacters.find((character) => character.id === campaign.playerCharacterId && !character.archived) ?? null
      : null;
    const previewBeats = regenerating || continueScene ? null : this.#composerBar.getPreviewForText(text);
    const previousLastTurnId = regenerating ? this.#chatView.getLastTurnId() : null;

    await this.#runSseStreamLifecycle({
      campaignId,
      initialPhase: regenerating ? WorldsApp.#TurnPhaseBanner.Regenerating : WorldsApp.#TurnPhaseBanner.Starting,
      startView: () => {
        this.#chatView.startStreaming({
          regenerating,
          continueScene,
          userText: text,
          userSpeakerType: playerCharacter === null ? WorldsApp.#SpeakerType.Narrator : WorldsApp.#SpeakerType.Player,
          userCharacterId: playerCharacter === null ? null : playerCharacter.id,
          userSpeakerName: playerCharacter === null ? WorldsApp.#SpeakerType.NarratorLabel : playerCharacter.name,
          oocNudge,
          mode,
          previewBeats,
        });
      },
      runStream: async ({ onEvent, signal }) => {
        if (regenerating) {
          await this.#api.regenerateLastTurn(campaignId, { onEvent, signal });
        } else {
          await this.#api.runTurn(campaignId, { text, mode, oocNudge, continueScene, includePlayer }, {
            onEvent,
            signal,
          });
        }
      },
      onPhase: null,
      onBeatDelta: (data) => {
        this.#chatView.appendStreamDelta(data);
      },
      onBeatReset: (data) => {
        this.#chatView.resetStreamFromBeat(data?.beatIndex);
      },
      onCommitted: (data) => {
        if (regenerating && previousLastTurnId !== null) {
          this.#storyReminderPanel?.invalidateTurnQuote(previousLastTurnId);
        }
        if (data?.assistantTurn) {
          this.#chatView.commitStream({
            userTurn: data.userTurn ?? null,
            assistantTurn: data.assistantTurn,
          });
        }
        if (!regenerating) {
          if (continueScene) {
            this.#composerBar.clearOocNudge();
          } else {
            this.#composerBar.clearDraft();
          }
        }
      },
      onClearView: () => {
        this.#chatView.clearStreaming();
      },
      stoppedMessage: WorldsApp.#TurnAlert.TurnStopped,
      postCommitStoppedMessage: WorldsApp.#TurnAlert.TurnPostCommitStopped,
    });
  }

  /**
   * @param {{campaignId: string, initialPhase: string, startView: () => void, runStream: (params: {onEvent: (payload: {event: string, data: object | null}) => Promise<void>, signal: AbortSignal}) => Promise<void>, onPhase: ((phaseLabel: string | null) => void) | null, onBeatDelta: (data: object | null) => void, onBeatReset: (data: object | null) => void, onCommitted: (data: object | null) => void, onClearView: () => void, stoppedMessage: string, postCommitStoppedMessage: string}} options
   * @returns {Promise<void>}
   */
  async #runSseStreamLifecycle({
    campaignId,
    initialPhase,
    startView,
    runStream,
    onPhase,
    onBeatDelta,
    onBeatReset,
    onCommitted,
    onClearView,
    stoppedMessage,
    postCommitStoppedMessage,
  }) {
    const hadBookkeepingPoll = this.#bookkeepingPollTimer !== null;
    const turnLoadSeq = this.#campaignLoadSeq;
    this.#stopBookkeepingPoll();
    const controller = new AbortController();
    this.#activeTurnController = controller;
    this.#composerBar.clearPlayerSuggestions();
    this.#composerBar.clearEventSuggestion();
    this.#composerBar.setStreaming(true);
    this.#storyReminderPanel?.setExternalBusy(true);
    this.#inspectorDrawer?.setExternalBusy(true);
    this.#composerBar.setAlert(null);
    this.#composerBar.setPhase(initialPhase);
    this.#renderTopBar();

    startView();

    let turnCommitted = false;
    let turnFailed = false;
    try {
      /**
       * @param {{event: string, data: object | null}} streamEvent
       * @returns {Promise<void>}
       * @throws {Error}
       */
      const onEvent = async ({ event, data }) => {
        if (this.#activeCampaignId !== campaignId || turnLoadSeq !== this.#campaignLoadSeq) {
          return;
        }
        switch (event) {
          case WorldsApp.#SseEvent.Phase: {
            let phaseLabel = null;
            if (data !== null && typeof data === 'object') {
              if (data.phase === WorldsApp.#Phase.Directing) {
                phaseLabel = WorldsApp.#PhaseLabel.Directing;
              } else if (data.phase === WorldsApp.#Phase.DirectorDone) {
                phaseLabel = WorldsApp.#PhaseLabel.DirectorDone;
              } else if (data.phase === WorldsApp.#Phase.Narrating) {
                phaseLabel = WorldsApp.#PhaseLabel.Narrating;
              } else if (data.phase === WorldsApp.#Phase.Replying) {
                const speakerName = typeof data.name === 'string' ? data.name.trim() : WorldsApp.#EmptyText;
                phaseLabel = speakerName.length > WorldsApp.#Zero
                  ? `${speakerName}${WorldsApp.#TurnAlert.ReplySuffix}`
                  : WorldsApp.#PhaseLabel.Replying;
              } else if (data.phase === WorldsApp.#Phase.Bookkeeping) {
                phaseLabel = WorldsApp.#PhaseLabel.Bookkeeping;
              }
            }
            if (phaseLabel !== null) {
              this.#composerBar.setPhase(phaseLabel);
            }
            if (onPhase !== null) {
              onPhase(phaseLabel);
            }
            break;
          }
          case WorldsApp.#SseEvent.BeatDelta: {
            onBeatDelta(data);
            break;
          }
          case WorldsApp.#SseEvent.BeatReset: {
            onBeatReset(data);
            break;
          }
          case WorldsApp.#SseEvent.Committed: {
            turnCommitted = true;
            this.#applyTurnState(data?.sceneState, data?.encounterNpcs, data?.hooks);
            onCommitted(data);
            break;
          }
          case WorldsApp.#SseEvent.Findings: {
            if (!this.#isSoloCampaign()) {
              await this.#refreshFindings(campaignId);
            }
            break;
          }
          case WorldsApp.#SseEvent.MemoryUpdated: {
            if (!this.#isSoloCampaign()) {
              await Promise.all([
                this.#refreshMemory(campaignId),
                this.#refreshItems(campaignId),
                this.#refreshRelationships(campaignId),
                this.#refreshRulings(campaignId),
              ]);
            }
            break;
          }
          case WorldsApp.#SseEvent.Warning: {
            const stagePrefix =
              typeof data?.stage === 'string' && data.stage.length > WorldsApp.#Zero
                ? `${WorldsApp.#TurnAlert.StageOpen}${data.stage}${WorldsApp.#TurnAlert.StageClose}`
                : WorldsApp.#EmptyText;
            const warnText = `${stagePrefix}${typeof data?.message === 'string' ? data.message : WorldsApp.#TurnAlert.DefaultWarning}`;
            this.#composerBar.setAlert(warnText, { level: WorldsApp.#TurnAlert.WarningLevel });
            break;
          }
          case WorldsApp.#SseEvent.Done: {
            this.#applyTurnState(data?.sceneState, data?.encounterNpcs, data?.hooks);
            if (!this.#isSoloCampaign()) {
              if (data?.bookkeepingPending === true) {
                this.#startBookkeepingPoll(campaignId, this.#campaignLoadSeq);
              } else {
                await Promise.all([
                  this.#refreshFindings(campaignId),
                  this.#refreshMemory(campaignId),
                  this.#refreshItems(campaignId),
                  this.#refreshRelationships(campaignId),
                  this.#refreshRulings(campaignId),
                ]);
                this.#requestBrainRefresh(campaignId);
              }
            }
            break;
          }
        }
      };

      await runStream({ onEvent, signal: controller.signal });
    } catch (turnError) {
      if (this.#activeCampaignId === campaignId && turnLoadSeq === this.#campaignLoadSeq) {
        onClearView();
        if (turnError instanceof Error && turnError.name === WorldsApp.#AbortErrorName) {
          this.#composerBar.setAlert(
            turnCommitted ? postCommitStoppedMessage : stoppedMessage,
            { level: WorldsApp.#TurnAlert.InfoLevel },
          );
        } else {
          turnFailed = true;
          this.#composerBar.setAlert(
            ErrorText.of(turnError),
            { level: WorldsApp.#TurnAlert.ErrorLevel },
          );
        }
      }
    } finally {
      await this.#refreshHealth();
      if (this.#activeTurnController === controller) {
        this.#activeTurnController = null;
        this.#composerBar.setStreaming(false);
        this.#storyReminderPanel?.setExternalBusy(false);
        this.#inspectorDrawer?.setExternalBusy(false);
        this.#composerBar.setPhase(null);
      }
      this.#renderTopBar();
      if (
        !turnCommitted &&
        hadBookkeepingPoll &&
        !this.#isSoloCampaign() &&
        this.#activeCampaignId === campaignId &&
        turnLoadSeq === this.#campaignLoadSeq
      ) {
        void this.#attachOrRefreshBookkeeping(campaignId, turnLoadSeq, {
          refreshIfIdle: true,
          surfaceLastError: !turnFailed,
        });
      }
    }
  }
}

if (typeof document !== 'undefined') {
  const appRoot = document.getElementById('app');
  if (appRoot !== null) {
    const appInstance = new WorldsApp({
      api: new WorldsApi({ documentRef: document }),
      rootElement: appRoot,
      documentRef: document,
    });
    void appInstance.init();
  }
}
